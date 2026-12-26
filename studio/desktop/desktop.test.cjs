const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createServer } = require("node:http");
const {
  originFor,
  hostSettings,
  startHost,
  controlCode,
} = require("./host.cjs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { mkdtemp, rm, writeFile } = require("node:fs/promises");
const {
  pairedProxy,
  networks,
  neighbor,
  localProxy,
  share,
} = require("./mobile.cjs");
const fixture = async (t, server) => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return server.address().port;
};
test("only valid local ports", () => {
  assert.equal(originFor(4183), "http://127.0.0.1:4183");
  for (const port of [
    "443",
    "0",
    "0000",
    65536,
    "4183/path",
    "a@remote",
    -1,
    null,
  ])
    assert.throws(() => originFor(port));
});
test("LAN choices are private IPv4 interfaces and only neighbors can connect", async () => {
  const entries = [
    "10.0.1.5",
    "127.0.0.1",
    "0.0.0.0",
    "192.168.5.3",
    "172.20.4.5",
    "172.33.1.7",
    "8.8.8.8",
    "100.84.44.23",
    "::1",
  ].map((address) => ({ address, netmask: "255.255.255.0" }));
  const allowed = networks({ test: entries });
  assert.deepEqual(
    allowed.map((n) => n.address),
    ["10.0.1.5", "192.168.5.3", "172.20.4.5"],
  );
  assert.ok(neighbor(allowed[0], "10.0.1.40"));
  assert.ok(!neighbor(allowed[0], "10.0.2.1"));
  assert.ok(!neighbor(allowed[0], "1.1.1.1"));
  await assert.rejects(
    share(4173, "key", "0.0.0.0", () => {}),
    /network/,
  );
  await assert.rejects(
    share(4173, "key", "example.com", () => {}),
    /network/,
  );
});
test("LAN certificate is bound to the selected address and an off-subnet connection is refused", async (t) => {
  const iface = { address: "192.168.1.2", netmask: "255.255.255.0" };
  const proxy = await localProxy(4173, "key", iface);
  const port = await fixture(t, proxy.server);
  const https = require("node:https");
  assert.equal(new URL(proxy.url).origin, "https://192.168.1.2:" + port);
  const res = await new Promise((resolve, reject) => {
    https
      .get(
        {
          hostname: "127.0.0.1",
          port,
          path: "/_buma_pair",
          headers: { host: "192.168.1.2:" + port },
          rejectUnauthorized: false,
        },
        resolve,
      )
      .on("error", reject);
  });
  const cert = res.socket.getPeerCertificate();
  assert.equal(cert.fingerprint256, proxy.fingerprint);
  assert.ok(cert.subjectaltname.includes(iface.address));
  assert.equal(res.statusCode, 403);
  res.resume();
});
test("private phone access requires one-time pairing, blocks cross-site posts, strips proxy secrets and preserves sessions", async (t) => {
  let headers,
    hits = 0;
  const port = await fixture(
    t,
    createServer((req, res) => {
      headers = req.headers;
      hits++;
      res.setHeader("Set-Cookie", "studio_session=fixture; HttpOnly; Path=/");
      res.end("workspace");
    }),
  );
  let time = 0;
  const host = "desktop.test.ts.net:16483";
  const origin = "https://" + host;
  const proxy = pairedProxy(port, host, () => time, { key: "private-desktop" });
  const local = await fixture(t, proxy.server);
  const get = (path, extra = {}, body) =>
    new Promise((resolve, reject) => {
      const r = require("node:http").request(
        {
          method: body ? "POST" : "GET",
          hostname: "127.0.0.1",
          port: local,
          path,
          headers: { host, ...extra },
        },
        (res) => {
          res.resume();
          res.on("end", () => resolve(res));
        },
      );
      r.on("error", reject);
      r.end(body);
    });
  const key = new URL(proxy.url).hash.slice(1);
  assert.equal((await get("/")).statusCode, 403);
  assert.equal(
    (await get("/_buma_pair", { origin: "https://bad.example" }, key))
      .statusCode,
    403,
  );
  assert.equal(
    (await get("/_buma_pair", { origin }, "a".repeat(43))).statusCode,
    403,
  );
  const ok = await get("/_buma_pair", { origin }, key);
  assert.equal(ok.statusCode, 204);
  assert.equal((await get("/_buma_pair", { origin }, key)).statusCode, 403);
  const cookie =
    ok.headers["set-cookie"][0].split(";")[0] + "; studio_session=test";
  assert.equal(
    (await get("/api/session", { cookie, origin: "https://bad.example" }, "{}"))
      .statusCode,
    403,
  );
  assert.equal((await get("/", { cookie, host: "127.0.0.1" })).statusCode, 403);
  const result = await get(
    "/api/session",
    {
      cookie,
      origin,
      "oai-authenticated-user-id": "attacker",
      "x-buma-desktop": "wrong",
      "x-studio-request": "1",
    },
    "{}",
  );
  assert.equal(result.statusCode, 200);
  assert.equal(headers.cookie, "studio_session=test");
  assert.equal(headers.host, host);
  assert.equal(headers["x-forwarded-proto"], "https");
  assert.equal(headers["oai-authenticated-user-id"], undefined);
  assert.equal(headers["x-studio-request"], "1");
  assert.match(result.headers["set-cookie"][0], /; Secure/);
  assert.equal(headers["x-buma-desktop"], "private-desktop");
  assert.equal(headers.origin, origin);
  time = 8 * 3600 * 1000 + 1;
  assert.equal((await get("/", { cookie })).statusCode, 403);
  assert.equal(hits, 1);
});
test("an unscanned QR expires after two minutes", async (t) => {
  const host = "desktop.test.ts.net:16483";
  let now = 0;
  const proxy = pairedProxy(4173, host, () => now);
  const port = await fixture(t, proxy.server);
  now = 120001;
  const status = await new Promise((resolve, reject) => {
    const req = require("node:http").request(
      {
        hostname: "127.0.0.1",
        port,
        method: "POST",
        path: "/_buma_pair",
        headers: { host, origin: "https://" + host },
      },
      (res) => {
        res.resume();
        resolve(res.statusCode);
      },
    );
    req.on("error", reject);
    req.end(new URL(proxy.url).hash.slice(1));
  });
  assert.equal(status, 403);
});

test(
  "bundled runtime boots with empty PATH, private Studio, API tools and an HTTPS phone session",
  { timeout: 60000 },
  async (t) => {
    const root = join(__dirname, "runtime");
    const workspace = await mkdtemp(join(tmpdir(), "buma-host-"));
    t.after(() =>
      rm(workspace, { recursive: true, force: true, maxRetries: 5 }),
    );
    await writeFile(
      join(workspace, ".env"),
      "PORT=2\nNODE_OPTIONS=wrong\nHOST=0.0.0.0\nMCP_EXAMPLE_TOKEN=local-only\n",
    );
    const opts = await hostSettings(
      root,
      workspace,
      join(root, process.platform === "win32" ? "node.exe" : "node"),
    );
    assert.equal(opts.env.NODE_OPTIONS, undefined);
    assert.equal(opts.env.HOST, undefined);
    assert.equal(opts.env.MCP_EXAMPLE_TOKEN, "local-only");
    opts.env.PATH = workspace;
    const occupied = await fixture(
      t,
      createServer((req, res) => res.end("busy")),
    );
    let runtime;
    const { port, key } = await new Promise((resolve, reject) => {
      runtime = startHost(opts, occupied, {
        onReady: resolve,
        onExit: (code) => reject(Error("Early exit " + code)),
      });
      t.after(() => runtime.stop());
    });
    assert.notEqual(port, occupied);
    const base = originFor(port);
    assert.equal((await fetch(base)).status, 403);
    assert.equal((await fetch(base + "/index.html")).status, 403);
    const headers = {
      "x-buma-desktop": key,
      "x-studio-request": "1",
      "content-type": "application/json",
      origin: base,
    };
    assert.match(
      await (await fetch(base, { headers })).text(),
      /BuatanMalaysia AI/,
    );
    const guest = await fetch(base + "/api/auth/guest", {
      method: "POST",
      headers,
      body: "{}",
    });
    assert.equal(guest.status, 201);
    headers.cookie = guest.headers.get("set-cookie").split(";")[0];
    const data = await (
      await fetch(base + "/api/overview", { headers })
    ).json();
    assert.ok(data.desktop && data.mcp && data.chatGPT);
    const connection = await fetch(base + "/api/mcp/connect", {
      method: "POST",
      headers,
      body: JSON.stringify({ accountId: data.user.id, server: "buma-local" }),
    });
    assert.ok(
      (await connection.json()).tools.some(
        (item) => item.name === "count_text",
      ),
    );
    const code = await controlCode(opts);
    assert.ok(
      (
        await fetch(base + "/api/system/unlock", {
          method: "POST",
          headers,
          body: JSON.stringify({ code }),
        })
      ).ok,
    );
    const phone = "test.ts.net:16483",
      origin = "https://" + phone;
    const pair = pairedProxy(port, phone, Date.now, { key });
    const bridge = await fixture(t, pair.server);
    const call = (path, cookie = "", body) =>
      new Promise((resolve, reject) => {
        const req = require("node:http").request(
          {
            hostname: "127.0.0.1",
            port: bridge,
            method: body ? "POST" : "GET",
            path,
            headers: {
              host: phone,
              origin,
              cookie,
              "x-studio-request": "1",
              "content-type": "application/json",
            },
          },
          (res) => {
            let payload = "";
            res
              .on("data", (b) => (payload += b))
              .on("end", () => resolve({ res, payload }));
          },
        );
        req.on("error", reject);
        req.end(body);
      });
    const ticket = (
      await call("/_buma_pair", "", new URL(pair.url).hash.slice(1))
    ).res.headers["set-cookie"][0].split(";")[0];
    assert.match((await call("/", ticket)).payload, /BuatanMalaysia AI/);
    const phoneGuest = await call("/api/auth/guest", ticket, "{}");
    assert.equal(phoneGuest.res.statusCode, 201);
    const session =
      ticket + "; " + phoneGuest.res.headers["set-cookie"][0].split(";")[0];
    const phoneData = JSON.parse(
      (await call("/api/overview", session)).payload,
    );
    assert.ok(phoneData.desktop);
    assert.notEqual(phoneData.user.id, data.user.id);
    assert.equal(phoneData.mcp, false);
    assert.equal(phoneData.chatGPT, false);
    assert.equal(
      JSON.parse((await call("/api/system", session)).payload).canShutdown,
      false,
    );
    assert.equal(await runtime.stop(), 0);
  },
);
