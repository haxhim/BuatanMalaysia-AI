// Temporary HTTPS on a private tailnet or LAN. A one-use pairing challenge is independent
// of Studio login and never travels to the Studio server or any external QR service.
const { createServer, request } = require("node:http");
const { X509Certificate, randomBytes } = require("node:crypto");
const { createServer: createSecureServer } = require("node:https");
const { networkInterfaces } = require("node:os");
const { isIPv4 } = require("node:net");
const { promisify } = require("node:util");
const { once } = require("node:events");
const { spawn, execFile } = require("node:child_process");
const { tailscale, originFor } = require("./host.cjs");
const run = promisify(execFile);
const command = async (args) =>
  (
    await run(tailscale(), args, {
      windowsHide: true,
      timeout: 12000,
      maxBuffer: 4194304,
    })
  ).stdout;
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
const limit = 8 * 3600 * 1000;
const privateIp = (ip) =>
  isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const int = (ip) => ip.split(".").reduce((n, b) => (n << 8) | Number(b), 0);
function networks(interfaces = networkInterfaces()) {
  return Object.entries(interfaces).flatMap(([name, list]) =>
    (list || [])
      .filter(
        (n) =>
          !n.internal &&
          privateIp(n.address) &&
          isIPv4(n.netmask) &&
          int(n.netmask),
      )
      .map(({ address, netmask }) => ({ name, address, netmask })),
  );
}
const neighbor = (iface, peer) =>
  privateIp(peer) &&
  ((int(iface.address) ^ int(peer)) & int(iface.netmask)) === 0;

function pairedProxy(port, host, now = Date.now, { key, tls, iface } = {}) {
  const target = originFor(port);
  const authority = () =>
    iface ? iface.address + ":" + server.address().port : host;
  const proof = code(),
    ticket = code(),
    deadline = now() + 120000;
  let used = false,
    expires = deadline;
  const server = tls
    ? createSecureServer({ ...tls, minVersion: "TLSv1.2" })
    : createServer();
  server.on("request", async (req, res) => {
    const host = authority();
    const origin = "https://" + host;
    const h = req.headers;
    if (
      now() >= expires ||
      (iface && !neighbor(iface, req.socket.remoteAddress)) ||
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
      expires = now() + limit;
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
    if (key) headers["x-buma-desktop"] = key;
    if (h.origin) headers.origin = origin;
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
    get url() {
      return "https://" + authority() + gate + "#" + proof;
    },
    expired: () => now() >= expires,
    paired: () => used,
    deadline,
  };
}
async function localProxy(port, key, iface) {
  const { generate } = require("selfsigned");
  const { cert, private: privateKey } = await generate(
    [{ name: "commonName", value: "Buma AI Studio" }],
    {
      algorithm: "sha256",
      keyType: "ec",
      curve: "P-256",
      notBeforeDate: new Date(Date.now() - 60000),
      notAfterDate: new Date(Date.now() + limit + 180000),
      extensions: [
        { name: "basicConstraints", cA: false },
        { name: "keyUsage", digitalSignature: true },
        { name: "extKeyUsage", serverAuth: true },
        { name: "subjectAltName", altNames: [{ type: 7, ip: iface.address }] },
      ],
    },
  );
  const proxy = pairedProxy(port, null, Date.now, {
    key,
    iface,
    tls: { key: privateKey, cert },
  });
  proxy.fingerprint = new X509Certificate(cert).fingerprint256;
  return proxy;
}
async function share(port, key, choice, onStop) {
  if (choice === "tailscale") return shareTailnet(port, key, onStop);
  const iface = networks().find((n) => n.address === choice);
  if (!iface) throw Error("network");
  const proxy = await localProxy(port, key, iface);
  const { server } = proxy;
  let done = false,
    timer;
  function stop() {
    if (done) return;
    done = true;
    clearInterval(timer);
    server.close();
    server.closeAllConnections();
    onStop();
  }
  try {
    server.listen(0, iface.address);
    await once(server, "listening");
    const qr = await QRCode.toDataURL(proxy.url, { width: 320, margin: 3 });
    timer = setInterval(() => {
      if (
        proxy.expired() ||
        !networks().some(
          (n) =>
            n.name === iface.name &&
            n.address === iface.address &&
            n.netmask === iface.netmask,
        )
      )
        stop();
    }, 1000);
    return {
      stop,
      qr,
      fingerprint: proxy.fingerprint,
      paired: proxy.paired,
      closed: () => done,
    };
  } catch (error) {
    stop();
    throw error;
  }
}
async function shareTailnet(port, key, onStop) {
  const status = JSON.parse(await command(["status", "--json"]));
  const dns = status?.Self?.DNSName?.replace(/\.$/, "").toLowerCase();
  if (status.BackendState !== "Running" || !/^[a-z0-9.-]+\.ts\.net$/.test(dns))
    throw new Error("tailscale");
  const tcp = 16483;
  const host = dns + ":" + tcp;
  const current = JSON.parse(await command(["serve", "status", "--json"]));
  if (
    current?.TCP?.[tcp] ||
    current?.Web?.[host] ||
    current?.AllowFunnel?.[host]
  )
    throw new Error("occupied");
  const proxy = pairedProxy(port, host, Date.now, { key });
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
    child = spawn(tailscale(), ["serve", "--https=" + tcp, target], {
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
      if (proxy.expired()) stop();
    }, 1000);
    return { stop, qr, paired: proxy.paired, closed: () => done };
  } catch (e) {
    stop();
    throw e;
  }
}
module.exports = { pairedProxy, share, localProxy, networks, neighbor };
