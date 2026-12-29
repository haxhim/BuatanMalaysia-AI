import { uploadImageBytes } from "../shared/upload-image.js";
import http from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { publishedApp } from "../server/deployment.js";
import { publishOnline } from "../server/online-deployment.mjs";
import { createChatGPT } from "../server/chatgpt.mjs";
import { createMcp, loadMcpServers } from "../server/mcp.mjs";
import { createWorkflowScheduler } from "../server/automation-scheduler.mjs";
import { createFollowups } from "../server/business-followups.js";
import { createAutomation } from "../server/business-automation.mjs";
import { createBaileys } from "../server/business-baileys.mjs";
import { api } from "../server/api.js";
import { createBumaAuth } from "../server/buma-auth.mjs";
import { cookieHash } from "../server/auth.js";
import { stopActiveRuns } from "../server/agent.js";
import { check, dbOps, rate } from "../server/core.js";
import { isArtworkPath } from "../public/app-files.js";
import { localDatabase, root } from "../server/local-db.mjs";
import { prepareStarterDatabase } from "./export-database.mjs";
import { installationControl } from "./installation-control.mjs";
import { automaticIdleMs, createStudioUpdater, lockUpdates } from "./studio-updates.mjs";
const dataFolder = path.resolve(process.env.STUDIO_DATA_DIR || path.join(root, "data"));
const supervised = process.env.STUDIO_SUPERVISED === "1" && typeof process.send === "function";
// The renderer belongs to the desktop session. An ordinary browser cannot
// open Studio on loopback. Tests opt in explicitly on isolated data folders.
const desktopKey = process.env.BUMA_DESKTOP_KEY;
delete process.env.BUMA_DESKTOP_KEY;
if (!(supervised && /^[a-f0-9]{64}$/.test(desktopKey || "")) &&
    !(process.env.NODE_ENV === "test" && process.env.STUDIO_DATA_DIR))
  throw new Error("Open the Buma AI Studio desktop app.");
if (supervised) {
  const unlockRuntime = await lockUpdates(path.join(dataFolder, "updates"), "runtime");
  process.once("exit", unlockRuntime);
}
const state = localDatabase(dataFolder);
const mcp = createMcp({
  servers: loadMcpServers(path.join(dataFolder, "mcp.json")),
  example: path.join(root, "scripts/mcp-example.mjs"),
});
const chatGPT = createChatGPT(dataFolder);
const automation = createAutomation();
const baileys = createBaileys(dataFolder, {automation});
const release = JSON.parse(await readFile(path.join(root, "release.json"), "utf8"));
const studioUpdater = createStudioUpdater({ dataDir: dataFolder, release, supported: supervised });
const env = {
  ...process.env,
  ...state,
  HOSTED: false,
  bumaAuth: createBumaAuth(),
  businessFollowups: createFollowups(),
  automation,
  installationControl: installationControl(dataFolder),
  studioUpdater,
  prepareStarterDatabase,
  loadAppKit: () => readFile(path.join(root, "local-dist/app-kit.zip")),
  loadAutomationKit: () => readFile(path.join(root, "local-dist/automation/docker.zip")),
};
env.workflowScheduler = createWorkflowScheduler(env);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".zip": "application/zip",
  ".json": "application/json",
};
let stopping = false;
let draining = false;
let installing = false;
let nextVersion;
let ready = !supervised;
let lastActivity = Date.now();
let requestsInProgress = 0;
function observeActivity(incoming, out) {
  // Visible editors send a
  // heartbeat, and every app request stays active until its response closes.
  if (incoming.url === "/" && !incoming.headers["x-studio-active"] &&
      !incoming.headers.accept?.includes("text/html")) return;
  requestsInProgress++;
  lastActivity = Date.now();
  let ended = false;
  function done() {
    if (ended) return;
    ended = true;
    requestsInProgress--;
    lastActivity = Date.now();
  }
  out.once("finish", done);
  out.once("close", done);
}
function quietHost() {
  return ready && !paused && !stopping && !requestsInProgress && Date.now() - lastActivity >= automaticIdleMs;
}
// Persist only the initiating session's hash. A restart must not silently
// expose the Studio workspace. An operator can recover even after expiry.
const pauseFile = path.join(dataFolder, "studio-paused");
const pauseState = session => ({ session, csrf: randomBytes(32).toString("hex") });
let paused = null;
let studioRequests = new AbortController();
const workflowTimer = setInterval(() => {
  if (!ready || paused || stopping || installing) return;
  env.businessFollowups.tick();
  env.workflowScheduler.tick(studioRequests.signal)?.catch(() => {
    console.warn("Buma Automation could not check for new runs.");
  });
}, 5000);
workflowTimer.unref();
const updateTimer = supervised && setInterval(() => {
  if (!ready || paused || stopping || installing) return;
  void studioUpdater.tickAutomatic({
    idle: async () => quietHost() && !(await activeJobs()) && quietHost(),
    activate: version => requestUpdate(null, version),
  });
}, 60_000);
if (updateTimer) updateTimer.unref();
try {
  paused = pauseState(readFileSync(pauseFile, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
async function pauseStudio(session) {
  check(!paused && !stopping && !installing, 409, "A host operation is already in progress.");
  const pending = pauseState(session);
  writeFileSync(pauseFile, session, { flag: "wx", mode: 0o600 });
  paused = pending;
  try {
    await stopActiveRuns(dbOps(state.DB));
    studioRequests.abort();
    await mcp.close();
    await env.businessFollowups.close();
    studioRequests = new AbortController();
  } catch (error) {
    unlinkSync(pauseFile);
    paused = null;
    throw error;
  }
}
process.on("message", message => {
  if (!supervised) return;
  if (message?.type === "studio:stop") stopProcess();
  if (message?.type === "studio:serve") {
    ready = true;
    process.send({ type: "studio:listening", port: server.address().port });
  }
});
async function activeJobs() {
  return dbOps(state.DB).one("SELECT 1 FROM runs WHERE state IN ('queued','running') UNION ALL SELECT 1 FROM automation_runs WHERE status='running' LIMIT 1");
}
async function checkIdle() {
  const active = await activeJobs();
  check(!active, 409, "Finish the active AI request before updating Studio.");
}
async function requestUpdate(out, version) {
  check(supervised, 409, "Updates are unavailable on this host.");
  check(!paused && !stopping && !installing, 409, "A host operation is already in progress.");
  installing = true;
  try {
    await checkIdle();
    const result = await studioUpdater.install(version);
    // Work may have started, or an operator may have opted out, while
    // downloading. Leave the verified files staged until the next idle period.
    if (!out && (!(await studioUpdater.automaticEnabled()) || !quietHost())) return;
    await requestShutdown(out, version);
    return result;
  } finally {
    installing = false;
  }
}
async function requestShutdown(out, version) {
  check(!paused && !stopping && (!installing || version), 409, "A host operation is already in progress.");
  stopping = true;
  try {
    if (version) await checkIdle();
    else {
      await stopActiveRuns(dbOps(state.DB));
      studioRequests.abort();
    }
    nextVersion = version;
  } catch (error) {
    stopping = false;
    throw error;
  }
  if (!out) return drain();
  out.once("finish", drain);
  out.once("close", drain);
  if (out.destroyed) drain();
}
function drain() {
  if (draining) return;
  draining = true;
  clearInterval(workflowTimer);
  if (updateTimer) clearInterval(updateTimer);
  studioRequests.abort();
  const timer = setTimeout(() => server.closeAllConnections(), 5000);
  timer.unref();
  server.close(async () => {
    clearTimeout(timer);
    try {
      await env.workflowScheduler.close();
      await env.businessFollowups.close();
      await mcp.close();
      await baileys.close();
      await stopActiveRuns(dbOps(state.DB));
    } finally {
      state.close();
      if (nextVersion && process.connected) {
        process.send({type: "studio:update", version: nextVersion}, error => process.exit(error ? 1 : 0));
      } else process.exit(0);
    }
  });
}
// Application pages fetch these two modules and the host artwork directly.
// Keep the rest of local-dist (including the editor and export kit) private.
function availableWhilePaused(pathname, method) {
  if (pathname.startsWith("/apps/")) return true;
  // api.js dispatches this single path segment to the signed hook handler.
  if (/^\/api\/business-hook\/[^/]+\/?$/.test(pathname))
    return method === "GET" || method === "POST";
  return (method === "GET" || method === "HEAD") &&
    (pathname === "/app-runtime.js" || pathname === "/app-files.js" || isArtworkPath(pathname));
}

// The HTTP gate is authoritative. Replace already-open editor tabs as well,
// including a tab restored from the browser's back/forward cache.
const watchStudio = `<script>
  async function checkStudio() {
    if (document.hidden) return;
    try {
      const result = await fetch("/", { method: "HEAD", cache: "no-store", headers: { "X-Studio-Active": "1" } });
      if (result.headers.get("x-studio-paused") === "1")
        location.replace("/?lang=" + (document.documentElement.lang === "ms" ? "ms" : "en"));
    } catch {}
  }
  addEventListener("pageshow", checkStudio);
  document.addEventListener("visibilitychange", checkStudio);
  setInterval(checkStudio, 4000);
</script>`;

function pausedPage(ms, local, owner, csrf, failed) {
  const tr = (en, my) => ms ? my : en;
  const title = tr("Studio is off", "Studio ditutup");
  return `<!doctype html><html lang="${tr("en","ms")}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · BuatanMalaysia AI</title>
<style>
  *{box-sizing:border-box}body{margin:0;padding:20px;background:#f3f6fa;color:#14283f;font:16px/1.55 system-ui}
  main{max-width:490px;margin:10vh auto;padding:clamp(20px,5vw,36px);background:white;border:1px solid #dfe5ec;border-radius:18px}
  a{float:right;color:#21578d}h1{margin:28px 0 0;font-size:1.7rem}p{color:#465a73;margin:6px 0 20px}
  button,input,code{display:block;width:100%;margin:8px 0 16px;padding:12px;border-radius:8px;border:1px solid #becbd7;font-size:1rem}
  code{background:#f3f6fa;font-size:.87rem;overflow-wrap:anywhere;user-select:all}
  button{background:#14283f;color:white;font-weight:600;cursor:pointer;margin:18px 0 0}p[role=alert]{color:#982a23}
</style><main><a href="/?lang=${tr("ms","en")}">${tr("BM","EN")}</a><strong>BuatanMalaysia AI</strong>
<h1>${title}</h1><p>${tr("Published apps are still running.", "Aplikasi yang diterbitkan masih berjalan.")}</p>
${local ? `<form action="/_studio/resume?lang=${tr("en","ms")}" method="post">
<input type="hidden" name="csrf" value="${csrf}">
${failed ? `<p role="alert">${tr("Unable to resume. Refresh or generate a new host code.", "Studio gagal dibuka. Muat semula atau jana kod hos baharu.")}</p>` : ""}
${owner ? "" : `<p>${tr("Choose Studio → Host control code in the desktop menu. Enter the code within 10 minutes.", "Pilih Studio → Kod kawalan hos dalam menu desktop. Masukkan kod dalam masa 10 minit.")}</p>
<label>${tr("Host control code","Kod kawalan hos")}<input type="password" name="code" autocomplete="off" maxlength="32" required></label>`}
<button type="submit">${tr("Turn on Studio", "Hidupkan Studio")}</button></form>`
    : `<p>${tr("Open Studio on the host computer to turn it back on.", "Buka Studio pada komputer hos untuk menghidupkannya semula.")}</p>`}
</main></html>`;
}

function unavailable(out) {
  out.writeHead(503, {
    "content-type": "application/json",
    "cache-control": "no-store",
    "x-studio-paused": "1",
  });
  out.end(JSON.stringify({ error: "Studio is off." }));
}

async function servePaused(incoming, out, url) {
  const lock = paused;
  const rootPage = url.pathname === "/" || url.pathname === "/index.html";
  const resume = url.pathname === "/_studio/resume" && incoming.method === "POST";
  if (!resume && !(rootPage && ["GET", "HEAD"].includes(incoming.method)))
    return unavailable(out);
  out.setHeader("cache-control", "no-store");
  out.setHeader("x-studio-paused", "1");
  out.setHeader("content-type", "text/html; charset=utf-8");
  out.setHeader("x-frame-options", "DENY");
  out.setHeader("content-security-policy",
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  if (incoming.method === "HEAD") return out.end();
  // Use the direct listener even if PUBLIC_ORIGIN points to a reverse proxy.
  const request = new Request("http://" + incoming.headers.host + "/", {
    method: incoming.method, headers: incoming.headers,
  });
  const controls = env.installationControl;
  const local = controls.localRequest(request, incoming.socket.remoteAddress);
  const db = dbOps(state.DB);
  const language = url.searchParams.get("lang");
  const ms = language ? language === "ms" : /^ms\b/i.test(incoming.headers["accept-language"]);
  let params;
  if (resume) {
    if (!local || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(incoming.headers["content-type"]) ||
        (incoming.headers["sec-fetch-site"] && incoming.headers["sec-fetch-site"] !== "same-origin")) {
      out.writeHead(403);
      return out.end();
    }
    let raw = "";
    for await (const chunk of incoming) {
      if (raw.length + chunk.length > 512) {
        out.writeHead(413);
        return out.end();
      }
      raw += chunk.toString("latin1");
    }
    params = new URLSearchParams(raw);
    if (params.get("csrf") !== lock.csrf) {
      out.writeHead(403);
      return out.end();
    }
  }
  const session = local && await cookieHash(request);
  const owner = session && (session === lock.session || controls.authorized(session)) &&
    await db.one("SELECT 1 FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>? AND u.disabled=0", session, Date.now());
  if (resume) {
    if (!owner) {
      try {
        await rate(db, "studio-resume", 12, 600000);
      } catch (error) {
        if (error.status !== 429) throw error;
        out.writeHead(429);
        return out.end(pausedPage(ms, true, false, lock.csrf, true));
      }
    }
    if (lock === paused && (owner || controls.consumeCode(params.get("code")))) {
      unlinkSync(pauseFile);
      paused = null;
      out.removeHeader("x-studio-paused");
      out.writeHead(303, { location: ms ? "/?lang=ms" : "/?lang=en" });
      return out.end();
    }
    out.statusCode = 403;
  }
  out.end(pausedPage(ms, local, owner, lock.csrf, resume));
}

const server = http.createServer(async (incoming, out) => {
  if (stopping || !ready) {
    out.writeHead(503, {
      "content-type": "application/json",
      connection: "close",
    });
    out.end(JSON.stringify({ error: stopping ? "Studio is shutting down." : "Studio is starting." }));
    return;
  }
  observeActivity(incoming, out);
  try {
    const h = incoming.headers;
    const localHost = "127.0.0.1:" + server.address().port;
    const desktop = !!desktopKey && h["x-buma-desktop"] === desktopKey;
    delete h["x-buma-desktop"];
    // Only the QR proxy can supply the paired device's authority.
    const mobile = desktop && h["x-forwarded-proto"] === "https";
    if (!incoming.url.startsWith("/") || incoming.url.startsWith("//") ||
        (!mobile && h.host !== localHost && h.host !== "localhost:" + server.address().port)) {
      out.writeHead(403).end();
      return;
    }
    const base = (mobile ? "https://" : "http://") + h.host;
    const url = new URL(incoming.url, base);
    const appTraffic = availableWhilePaused(url.pathname, incoming.method);
    // The existing local CLI uses explicit JSON requests and its own session.
    const cli = url.pathname.startsWith("/api/") && h.origin === base &&
      h["x-studio-request"] === "1" && !h["sec-fetch-site"] && !h["sec-fetch-mode"];
    const publicForm = /^\/api\/lead-forms\/[^/]+\/?$/.test(url.pathname);
    if (url.origin !== base || (desktopKey && !desktop && !cli && !appTraffic && !publicForm)) {
      out.writeHead(403, { "cache-control": "no-store" }).end();
      return;
    }
    if (paused && !appTraffic) return await servePaused(incoming, out, url);
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/apps/")) {
      const chunks = [];
      const limit =
        url.pathname === "/api/templates/import" && incoming.method === "POST"
          ? 16 * 1024 * 1024
          : incoming.method === "POST" &&
              /^\/api\/projects\/[^/]+\/media-upload\/?$/.test(url.pathname)
            ? uploadImageBytes
            : 450000;
      let length = 0;
      for await (const chunk of incoming) {
        length += chunk.length;
        if (length > limit) {
          out.writeHead(413, { "content-type": "application/json" });
          out.end(JSON.stringify({ error: "This request is too large." }));
          return;
        }
        chunks.push(chunk);
      }
      if (paused && !appTraffic) return unavailable(out);
      const headers = new Headers();
      for (const [k, v] of Object.entries(incoming.headers))
        if (!k.startsWith("oai-") && !k.startsWith("cf-") && v != null)
          headers.set(k, String(v));
      const req = new Request(url, {
        method: incoming.method,
        headers,
        ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
      });
      const handler = url.pathname.startsWith("/apps/") ? publishedApp : api;
      let pausedHere = false;
      const res = await handler(req, {
        ...env,
        studioSignal: studioRequests.signal,
        // Neither CLI sessions nor the paired phone proxy may submit upload codes.
        onlineDeployment: handler === api && desktop && !mobile &&
          env.installationControl.localRequest(req, incoming.socket.remoteAddress)
          ? publishOnline : null,
        mcp: handler === api && env.installationControl.localRequest(req, incoming.socket.remoteAddress) ? mcp : null,
        baileys: env.installationControl.localRequest(req, incoming.socket.remoteAddress) ? baileys : null,
        dropWhatsApp: (key) => { automation.stop(key); return baileys.drop(key); },
        // OpenAI's public-client redirect requires the literal HTTP loopback host.
        chatGPT: url.protocol === "http:" && url.hostname === "127.0.0.1" &&
          env.installationControl.localRequest(req, incoming.socket.remoteAddress)
          ? chatGPT : null,
        requestShutdown: () => requestShutdown(out),
        pauseStudio: async session => {
          await pauseStudio(session);
          pausedHere = true;
        },
        requestUpdate: supervised ? version => requestUpdate(out, version) : undefined,
        CLIENT_IP: incoming.socket.remoteAddress,
      });
      const body = Buffer.from(await res.arrayBuffer());
      if (paused && !appTraffic && !pausedHere) return unavailable(out);
      out.writeHead(res.status, Object.fromEntries(res.headers));
      out.end(body);
      return;
    }
    if (incoming.method !== "GET" && incoming.method !== "HEAD") {
      out.writeHead(405);
      out.end();
      return;
    }
    const filename =
      url.pathname === "/"
        ? "index.html"
        : decodeURIComponent(url.pathname.slice(1));
    const folder = path.resolve(root, "local-dist"),
      file = path.resolve(folder, filename);
    if (!file.startsWith(folder + path.sep) || !(await stat(file)).isFile())
      throw new Error("missing");
    let body = incoming.method === "HEAD" ? undefined : await readFile(file);
    if (paused && !appTraffic) return await servePaused(incoming, out, url);
    if (body && file === path.join(folder, "index.html"))
      body = body.toString().replace("</body>", watchStudio + "</body>");
    out.writeHead(200, {
      "content-type": mime[path.extname(file)] || "application/octet-stream",
      "x-content-type-options": "nosniff",
      "referrer-policy": "same-origin",
      "x-frame-options": "SAMEORIGIN",
      "cache-control": "no-cache",
    });
    out.end(body);
  } catch {
    if (!out.headersSent) out.writeHead(404);
    out.end("Page unavailable");
  }
});
function listen(port) {
  const conflict = (error) => {
    if (desktopKey && port && ["EADDRINUSE", "EACCES"].includes(error.code)) {
      server.off("listening", listening);
      listen(0);
    } else throw error;
  };
  function listening() {
    server.off("error", conflict);
    if (supervised) process.send({ type: "studio:ready" });
    else console.log("Studio test fixture at http://127.0.0.1:" + server.address().port);
  }
  server.once("error", conflict);
  server.listen(port, "127.0.0.1", listening);
}
listen(Number(process.env.PORT || 4173));
function stopProcess() {
  stopping = true;
  drain();
}
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, stopProcess);
if (supervised) process.once("disconnect", stopProcess);
