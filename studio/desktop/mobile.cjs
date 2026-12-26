// Temporary HTTPS on a private tailnet. A one-use pairing challenge is independent
// of Studio login and never travels to the Studio server or any external QR service.
const { createServer, request } = require("node:http");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const { spawn } = require("node:child_process");
const { binary, command, originFor } = require("./host.cjs");
const QRCode = require("qrcode");
const code = () => randomBytes(32).toString("base64url");
const cookie = "__Host-buma-pair";
const gate = "/_buma_pair";
const page =
  '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Buma AI Studio</title><h2>Buma AI Studio</h2><p>Connecting · Menyambung…</p><script src="/_buma_pair.js"></script>';
const client =
  "const proof=location.hash.slice(1); history.replaceState(null,'','/'); fetch('/_buma_pair',{method:'POST',body:proof}).then(r=>{if(!r.ok) throw Error();location.replace('/')}).catch(()=>document.querySelector('p').textContent='Scan a fresh QR code · Imbas kod QR baharu')";
const reject = (res, status = 403) => {
  res.writeHead(status, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(
    "Buma AI Studio · Pair again from your computer / Imbas semula kod QR pada komputer.",
  );
};
function pairedProxy(port, host, now = Date.now) {
  const target = originFor(port);
  const origin = "https://" + host;
  const proof = code(),
    ticket = code(),
    deadline = now() + 120000;
  let used = false;
  const server = createServer(async (req, res) => {
    const h = req.headers;
    if (
      h.host !== host ||
      !req.url.startsWith("/") ||
      req.url.startsWith("//") ||
      (h.origin && h.origin !== origin) ||
      (!["GET", "HEAD"].includes(req.method) && h.origin !== origin)
    )
      return reject(res);
    if (req.url === gate || req.url === gate + ".js") {
      res.setHeader("cache-control", "no-store");
      res.setHeader("referrer-policy", "no-referrer");
      res.setHeader(
        "content-security-policy",
        "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      );
      if (req.method === "GET") {
        res.setHeader(
          "content-type",
          req.url === gate
            ? "text/html; charset=utf-8"
            : "application/javascript; charset=utf-8",
        );
        return res.end(req.url === gate ? page : client);
      }
      if (
        req.method !== "POST" ||
        req.url !== gate ||
        h["content-length"] !== String(proof.length)
      )
        return reject(res);
      let value = "";
      try {
        for await (const part of req) value += part;
      } catch {
        return reject(res);
      }
      if (used || deadline < now() || value !== proof) return reject(res);
      used = true;
      res.writeHead(204, {
        "set-cookie":
          cookie +
          "=" +
          ticket +
          "; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800",
      });
      return res.end();
    }
    const cookies = (h.cookie || "").split(/;\s*/);
    if (!used || !cookies.includes(cookie + "=" + ticket)) return reject(res);
    const headers = {
      host: host,
      "x-forwarded-proto": "https",
      connection: "close",
    };
    for (const key of [
      "accept",
      "accept-language",
      "content-length",
      "content-type",
      "x-studio-language",
      "x-studio-request",
      "x-app-request",
      "sec-fetch-site",
      "if-none-match",
      "range",
    ]) {
      if (h[key] !== undefined) headers[key] = h[key];
    }
    if (h.origin) headers.origin = "http://" + host;
    headers.cookie = cookies
      .filter((c) => !c.startsWith(cookie + "="))
      .join("; ");
    const outgoing = request(
      target,
      { path: req.url, method: req.method, headers },
      (upstream) => {
        const copied = { ...upstream.headers };
        if (copied["set-cookie"])
          copied["set-cookie"] = copied["set-cookie"]
            .filter(
              (c) => !c.toLowerCase().startsWith(cookie.toLowerCase() + "="),
            )
            .map((c) => (/; *secure\b/i.test(c) ? c : c + "; Secure"));
        res.writeHead(upstream.statusCode, copied);
        upstream.on("error", () => res.destroy()).pipe(res);
      },
    );
    outgoing.on("error", () =>
      res.headersSent ? res.destroy() : reject(res, 502),
    );
    res.on("close", () => outgoing.destroy());
    req.on("error", () => outgoing.destroy()).pipe(outgoing);
  });
  return {
    server,
    url: origin + gate + "#" + proof,
    paired: () => used,
    deadline,
  };
}
async function share(port, onStop) {
  const status = JSON.parse(await command("tailscale", ["status", "--json"]));
  const dns = status?.Self?.DNSName?.replace(/\.$/, "").toLowerCase();
  if (status.BackendState !== "Running" || !/^[a-z0-9.-]+\.ts\.net$/.test(dns))
    throw new Error("tailscale");
  const tcp = 16483;
  const host = dns + ":" + tcp;
  const current = JSON.parse(
    await command("tailscale", ["serve", "status", "--json"]),
  );
  if (
    current?.TCP?.[tcp] ||
    current?.Web?.[host] ||
    current?.AllowFunnel?.[host]
  )
    throw new Error("occupied");
  const proxy = pairedProxy(port, host);
  const { server } = proxy;
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const target = "http://127.0.0.1:" + server.address().port;
  let child,
    timer,
    done = false;
  function stop() {
    if (done) return;
    done = true;
    clearInterval(timer);
    server.close();
    server.closeAllConnections();
    if (child && child.exitCode === null) child.kill("SIGINT");
    onStop();
  }
  try {
    child = spawn(binary("tailscale"), ["serve", "--https=" + tcp, target], {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.once("exit", stop);
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("timeout")), 16000);
      const fail = () => {
        clearTimeout(timeout);
        reject(new Error("serve"));
      };
      child.once("error", fail);
      child.once("exit", fail);
      let output = "";
      function check(chunk) {
        output = (output + chunk.toString()).slice(-4096);
        if (output.includes("https://" + host) && output.includes(target)) {
          clearTimeout(timeout);
          resolve();
        }
      }
      child.stdout.on("data", check);
      child.stderr.on("data", check);
    });
    const qr = await QRCode.toDataURL(proxy.url, { width: 320, margin: 3 });
    if (done) throw new Error("closed");
    timer = setInterval(() => {
      if (Date.now() > proxy.deadline + (proxy.paired() ? 28680000 : 0)) stop();
    }, 1000);
    return { stop, qr, paired: proxy.paired, deadline: proxy.deadline };
  } catch (e) {
    stop();
    throw e;
  }
}
module.exports = { pairedProxy, share };
