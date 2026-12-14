import { uploadImageBytes } from "../shared/upload-image.js";
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { publishedApp } from "../server/deployment.js";
import { createChatGPT } from "../server/chatgpt.mjs";
import { api } from "../server/api.js";
import { stopActiveRuns } from "../server/agent.js";
import { check, dbOps } from "../server/core.js";
import { localDatabase, root } from "../server/local-db.mjs";
import { prepareStarterDatabase } from "./export-database.mjs";
import { installationControl } from "./installation-control.mjs";
import { createStudioUpdater, lockUpdates } from "./studio-updates.mjs";
const dataFolder = path.resolve(process.env.STUDIO_DATA_DIR || path.join(root, "data"));
const supervised = process.env.STUDIO_SUPERVISED === "1" && typeof process.send === "function";
if (supervised) {
  const unlockRuntime = await lockUpdates(path.join(dataFolder, "updates"), "runtime");
  process.once("exit", unlockRuntime);
}
const state = localDatabase(dataFolder);
const chatGPT = createChatGPT(dataFolder);
const release = JSON.parse(await readFile(path.join(root, "release.json"), "utf8"));
const studioUpdater = createStudioUpdater({ dataDir: dataFolder, release, supported: supervised });
const env = {
  ...process.env,
  ...state,
  HOSTED: false,
  installationControl: installationControl(dataFolder, {
    docker: process.env.STUDIO_DEPLOY_TARGET === "docker",
  }),
  studioUpdater,
  prepareStarterDatabase,
  loadAppKit: () => readFile(path.join(root, "local-dist/app-kit.zip")),
};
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
process.on("message", message => {
  if (supervised && message?.type === "studio:serve") ready = true;
});
async function checkIdle() {
  const active = await dbOps(state.DB).one("SELECT 1 FROM runs WHERE state IN ('queued','running') LIMIT 1");
  check(!active, 409, "Finish the active AI request before updating Studio.");
}
async function requestUpdate(out, version) {
  check(supervised, 409, "Updates are unavailable on this host.");
  check(!stopping && !installing, 409, "A host operation is already in progress.");
  installing = true;
  try {
    await checkIdle();
    const result = await studioUpdater.install(version);
    await requestShutdown(out, version);
    return result;
  } finally {
    installing = false;
  }
}
async function requestShutdown(out, version) {
  check(!stopping && (!installing || version), 409, "A host operation is already in progress.");
  stopping = true;
  try {
    if (version) await checkIdle();
    else await stopActiveRuns(dbOps(state.DB));
    nextVersion = version;
  } catch (error) {
    stopping = false;
    throw error;
  }
  out.once("finish", drain);
  out.once("close", drain);
  if (out.destroyed) drain();
}
function drain() {
  if (draining) return;
  draining = true;
  const timer = setTimeout(() => server.closeAllConnections(), 5000);
  timer.unref();
  server.close(async () => {
    clearTimeout(timer);
    try {
      await stopActiveRuns(dbOps(state.DB));
    } finally {
      state.close();
      if (nextVersion && process.connected) {
        process.send({type: "studio:update", version: nextVersion}, error => process.exit(error ? 1 : 0));
      } else process.exit(0);
    }
  });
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
  try {
    const base = process.env.PUBLIC_ORIGIN || "http://" + incoming.headers.host;
    const url = new URL(incoming.url, base);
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
      const res = await handler(req, {
        ...env,
        // OpenAI's public-client redirect requires the literal HTTP loopback host.
        chatGPT: url.protocol === "http:" && url.hostname === "127.0.0.1" &&
          env.installationControl.localRequest(req, incoming.socket.remoteAddress)
          ? chatGPT : null,
        requestShutdown: () => requestShutdown(out),
        requestUpdate: supervised ? version => requestUpdate(out, version) : undefined,
        CLIENT_IP: incoming.socket.remoteAddress,
      });
      out.writeHead(res.status, Object.fromEntries(res.headers));
      out.end(Buffer.from(await res.arrayBuffer()));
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
    out.writeHead(200, {
      "content-type": mime[path.extname(file)] || "application/octet-stream",
      "x-content-type-options": "nosniff",
      "referrer-policy": "same-origin",
      "x-frame-options": "SAMEORIGIN",
      "cache-control": "no-cache",
    });
    out.end(incoming.method === "HEAD" ? undefined : await readFile(file));
  } catch {
    if (!out.headersSent) out.writeHead(404);
    out.end("Page unavailable");
  }
});
server.listen(
  Number(process.env.PORT || 4173),
  process.env.HOST || "127.0.0.1",
  () => {
    console.log(
      "BuatanMalaysia AI is running at http://" +
        (process.env.HOST || "127.0.0.1") +
        ":" +
        server.address().port,
    );
    if (supervised) process.send({type: "studio:ready"});
  },
);
function stopProcess() {
  stopping = true;
  drain();
}
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, stopProcess);
if (supervised) process.once("disconnect", stopProcess);
