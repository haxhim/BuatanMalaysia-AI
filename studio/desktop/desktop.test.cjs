const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createServer } = require("node:http");
const {
  containers,
  describe,
  originFor,
  verify,
  createHost,
} = require("./host.cjs");
const { pairedProxy } = require("./mobile.cjs");
const id = "f".repeat(64);
const binding =
  id + "|buatanmalaysia-studio-local|/studio|running|127.0.0.1|4183";
const fixture = async (t, server) => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return server.address().port;
};
test("only valid local ports and Compose bindings", () => {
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
  assert.equal(describe(binding).port, 4183);
  assert.equal(describe(binding.replace("127.0.0.1", "0.0.0.0")), null);
  assert.equal(describe(binding.replace(id, "--flag")), null);
});
test("read-only discovery handles custom ports and rejects remote daemons", async () => {
  const run = async (_tool, [sub]) =>
    ({ context: "unix:///docker.sock", ps: id, inspect: binding })[sub];
  assert.deepEqual(await containers(run), [describe(binding)]);
  if (!process.env.DOCKER_HOST)
    await assert.rejects(
      containers(async () => "ssh://remote"),
      /remote/,
    );
  await assert.rejects(createHost(".", run), /exists/);
});
test("Docker CLI on Windows lists all CRLF-separated Studio hosts", async () => {
  const second = "a".repeat(64);
  const run = async (_tool, [command]) =>
    ({
      context: "npipe:////./pipe/docker_engine",
      ps: id + "\r\n" + second,
      inspect:
        binding + "\r\n" + binding.replace(id, second).replace("4183", "4173"),
    })[command];
  assert.deepEqual(
    (await containers(run)).map((h) => h.port),
    [4183, 4173],
  );
});
test("do not attach to orphaned data on first install", async () => {
  let start;
  const run = async (_tool, args) => {
    start = args;
    return {
      context: "unix:///docker.sock",
      ps: "",
      volume: "buatanmalaysia-studio_studio-state",
    }[args[0]];
  };
  await assert.rejects(createHost(".", run), /volume/);
  assert.equal(start[0], "volume");
  await createHost(".", async (t, args) =>
    args[0] === "volume" ? "" : run(t, args),
  );
  assert.ok(start.includes("--no-recreate"));
  assert.ok(!start.includes("--force-recreate"));
});
test("an unrelated HTTP server cannot be mistaken for Studio", async (t) => {
  let found = false;
  const port = await fixture(
    t,
    createServer((_req, res) => {
      res.setHeader("content-type", "text/html");
      res.end(
        found
          ? '<title>BuatanMalaysia AI</title><div id="root"></div><script src="/assets/studio.js"></script>'
          : "Welcome",
      );
    }),
  );
  assert.equal(await verify(port), false);
  found = true;
  assert.equal(await verify(port), true);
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
  const proxy = pairedProxy(port, host, () => time);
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
