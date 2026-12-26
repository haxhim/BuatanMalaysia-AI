import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { issueSystemCode } from "../scripts/installation-control.mjs";
import { dbOps, digest, protect } from "../server/core.js";
import { localDatabase, root } from "../server/local-db.mjs";
import { businessPos } from "../shared/business-pos.js";

// Never connect to the developer's Studio. Every child gets a fresh port and
// only the temporary database path, test secret and explicit host settings.
async function host(t) {
  const folder = await mkdtemp(path.join(tmpdir(), "studio-host-"));
  const secret = randomBytes(32).toString("hex");
  let child, exited, origin;
  async function stop() {
    if (child?.exitCode === null) child.kill("SIGTERM");
    await exited;
  }
  t.after(async () => {
    await stop();
    await rm(folder, { recursive: true, force: true });
  });
  async function start() {
    child = spawn(process.execPath, ["scripts/local-server.mjs"], {
      cwd: root,
      env: { NODE_ENV: "test", HOST: "127.0.0.1", PORT: "0", STUDIO_DATA_DIR: folder, STUDIO_SECRET: secret },
      stdio: ["ignore", "pipe", "inherit"],
    });
    exited = once(child, "exit");
    origin = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", () => reject(Error("Isolated Studio exited during startup")));
      let log = "";
      child.stdout.on("data", chunk => {
        log += chunk;
        const address = log.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (address) resolve(address[0]);
      });
    });
  }
  await start();
  function client() {
    let cookie = "";
    const request = (route, opts = {}) => fetch(origin + route, {
      ...opts, redirect: "manual", headers: { cookie, origin, ...opts.headers },
    });
    async function call(route, body, status = 200, method = body ? "POST" : "GET", headers = {}) {
      const res = await request(route, {
        method,
        headers: { "content-type": "application/json",
          [route.startsWith("/apps/") ? "x-app-request" : "x-studio-request"]: "1", ...headers },
        body: body && JSON.stringify(body),
      });
      assert.equal(res.status, status, method + " " + route + " returned " + res.status);
      cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
      return res.json();
    }
    return { request, call };
  }
  async function guest() {
    const user = client();
    await user.call("/api/auth/guest", {}, 201);
    return user;
  }
  return { folder, secret, guest, client, start, stop, exit: () => exited };
}

test("App controls use only the owner's last deployment, even for unlocked operators", async t => {
  const server = await host(t);
  const a = await server.guest(), b = await server.guest();
  const make = (user, name, deploy) => user.call("/api/projects", { name, template: "blank", deploy }, 201);
  const project = await make(a, "First", true);
  const draft = await make(a, "Never deployed", false);
  await make(b, "Second", true);
  const list = async user => (await user.call("/api/system")).apps;
  const toggle = (user, item, expected) => user.call("/api/system/app",
    { ...item, published: !item.published }, expected);
  const [first] = await list(a), [second] = await list(b);
  assert.deepEqual((await list(a)).map(app => app.name), ["First"]);
  assert.equal(first.published, true);
  await toggle(b, first, 409);
  await a.call("/api/system/unlock", { code: issueSystemCode(server.folder) });
  assert.equal((await a.call("/api/system")).active, 2);
  assert.deepEqual(await list(a), [first]);
  await toggle(a, second, 409);
  await toggle(a, { ...first, id: draft.id, published: false }, 409);
  assert.equal((await a.call("/api/projects/" + draft.id + "/deployment")).deployment, null);
  await a.call("/api/system/app", { ...first, published: "false" }, 400);
  await a.call("/api/system/app", { ...first, published: false }, 403, "POST", { origin: "https://invalid.test" });
  const original = await a.call(first.path + "_bundle");
  await toggle(a, first);
  await toggle(a, first, 409);
  assert.equal((await a.request(first.path)).status, 404);
  assert.equal((await b.request(second.path)).status, 200);
  const [off] = await list(a);
  assert.equal(off.published, false);
  await toggle(b, off, 409);
  await a.call("/api/projects/" + project.id, {
    revision: 1, files: { "index.html": "<h1>Unpublished draft</h1>" },
  }, 200, "PATCH");
  await toggle(a, off);
  assert.deepEqual(await a.call(first.path + "_bundle"), original);
  const [on] = await list(a);
  assert.equal(on.revision, 1);
  assert.equal(on.path, first.path);
  assert.equal(on.published, true);
  await toggle(a, first, 409);
  await a.call("/api/system/deactivate", { scope: "mine" });
  await toggle(a, (await list(a))[0]);
  assert.deepEqual(await a.call(first.path + "_bundle"), original);
});

const confirm = { confirm: true };
const pause = "/api/system/pause";
async function lockPage(user) {
  const res = await user.request("/?lang=ms");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("x-frame-options"), "DENY");
  const html = await res.text();
  assert.match(html, /Studio ditutup/);
  assert.doesNotMatch(html, /studio\.js/);
  return { html, csrf: html.match(/name="csrf" value="([a-f0-9]+)"/)?.[1] };
}
const resume = async (user, csrf, code = "", headers = {}) =>
  (await user.request("/_studio/resume", {
    method: "POST", body: new URLSearchParams({ csrf, code }), headers,
  })).status;

test("Paused Studio blocks current and new sessions, survives restart and requires a local owner or one-use OS code", async t => {
  const server = await host(t);
  const owner = await server.guest(), second = await server.guest(), anon = server.client();
  const { call } = owner;
  assert.equal((await call("/api/system")).canPause, true);
  await anon.call(pause, confirm, 401);
  await call(pause, {}, 400);
  for (const headers of [{ origin: "" }, { origin: "https://invalid.test" }, { "x-forwarded-for": "127.0.0.1" }])
    await call(pause, confirm, 403, "POST", headers);
  await call(pause, confirm, 415, "POST", { "x-studio-request": "" });
  assert.deepEqual(await call(pause, confirm), { paused: true });
  for (const user of [owner, second, anon]) {
    for (const route of ["/api/auth/session", "/api/system", "/api/projects", "/api/system/updates", "/api/admin", "/assets/studio.js", "/assets/studio.css", "/app-kit.zip", "/%61ssets/studio.js", "/apps/../api/system"])
      assert.equal((await user.request(route)).status, 503, route);
    await user.call("/api/auth/guest", {}, 503);
    await user.call("/api/system/shutdown", confirm, 503);
  }
  const health = await anon.request("/", { method: "HEAD" });
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("x-studio-paused"), "1");
  const { csrf, html } = await lockPage(owner);
  assert.ok(csrf);
  assert.doesNotMatch(html, /name="code"/);
  assert.match((await lockPage(second)).html, /name="code"/);
  const via = await owner.request("/", { headers: { via: "proxy" } });
  assert.doesNotMatch(await via.text(), /<form|csrf/);
  await Promise.all([{ origin: "" }, { origin: "https://invalid.test" }, { "sec-fetch-site": "cross-site" }, { via: "proxy" }].map(async headers =>
    assert.equal(await resume(owner, csrf, "", headers), 403)));
  assert.equal(await resume(owner, "invalid"), 403);
  assert.equal(await resume(second, csrf), 403);
  assert.equal(await resume(anon, csrf), 403);
  assert.equal(await resume(owner, csrf), 303);
  assert.equal((await call("/api/system")).operator, false);
  await call(pause, confirm);
  assert.equal(await resume(owner, csrf), 403);
  await server.stop();
  await server.start();
  await call("/api/system", null, 503);
  const recovered = await lockPage(anon);
  const code = issueSystemCode(server.folder);
  assert.equal(await resume(anon, recovered.csrf, code), 303);
  await second.call("/api/system/unlock", { code }, 403);
  assert.equal((await second.call("/api/system")).operator, false);
  await anon.call("/api/system", null, 401);
  await call("/api/system/shutdown", confirm, 202);
  assert.deepEqual(await server.exit(), [0, null]);
});

test("Pause stops active AI jobs and an expired owner session cannot reopen Studio", async t => {
  const server = await host(t);
  const owner = await server.guest();
  const state = localDatabase(server.folder);
  try {
    const db = dbOps(state.DB);
    for (const status of ["queued", "running", "approval"]) {
      await db.run("INSERT INTO runs(id,user,institution,mode,model,prompt,attachments,state,events,revision,created,updated) SELECT ?,id,institution,'developer','test','test','[]',?,'[]',1,0,0 FROM users LIMIT 1",
        status, status);
    }
    await owner.call(pause, confirm);
    const rows = await db.all("SELECT state,charged FROM runs ORDER BY id");
    assert.deepEqual(rows.map(row => [row.state, row.charged]),
      [["approval", 1], ["stopped", 0], ["stopped", 0]]);
    const { csrf } = await lockPage(owner);
    await db.run("UPDATE sessions SET expires=0");
    assert.equal(await resume(owner, csrf), 403);
    assert.match((await lockPage(owner)).html, /name="code"/);
    assert.equal(await resume(owner, csrf, issueSystemCode(server.folder)), 303);
    await owner.call("/api/system", null, 401);
  } finally {
    state.close();
  }
});

test("POS, its sign-in, assets and sales work with Studio off and survive stopping the individual app", async t => {
  const server = await host(t);
  const owner = await server.guest(), till = server.client();
  const pos = businessPos("ms");
  const { id } = await owner.call("/api/projects", { name: pos.name, template: "blank", deploy: false }, 201);
  const route = "/api/projects/" + id;
  const draft = await owner.call(route, { files: pos.files, revision: 1 }, 200, "PATCH");
  const image = await readFile(path.join(root, "public/brand/icon.png"));
  const upload = await owner.request(route + "/media-upload?revision=" + draft.revision + "&name=shop.png", {
    method: "POST", headers: { "content-type": "image/png", "x-studio-request": "1" }, body: image,
  });
  assert.equal(upload.status, 201);
  const media = await upload.json();
  const { deployment } = await owner.call(route + "/deployment", { revision: media.revision });
  const base = deployment.path;
  const action = (action, payload, status) => till.call(base + "_api", { action, payload }, status);
  await owner.call(pause, confirm);
  assert.equal((await till.request(base)).status, 200);
  const bundle = await till.call(base + "_bundle");
  assert.equal(bundle.files["app.js"], pos.files["app.js"]);
  const bytes = await till.request(base + "_media?file=" + encodeURIComponent(media.path));
  assert.deepEqual(Buffer.from(await bytes.arrayBuffer()), image);
  for (const asset of ["/app-runtime.js", "/app-files.js", "/art/membership.webp", "/art/fonts/dm-sans-variable.woff2"]) {
    // Before the local build the files do not exist yet. The pause gate must
    // still send the request to the static handler in a source-only checkout.
    const expected = existsSync(path.join(root, "local-dist", asset)) ? 200 : 404;
    assert.equal((await till.request(asset)).status, expected, asset);
  }
  await action("signup", { name: "Test shop", email: "pos@shop.invalid", password: randomUUID() });
  const sale = { collection: "pos-sales", data: { total: 620, cash: 1000, change: 380 } };
  const saved = await action("records.save", sale);
  const receipt = async () => {
    const { records } = await action("records.list", { collection: sale.collection });
    assert.equal(records[0].id, saved.id);
    assert.deepEqual(records[0].data, sale.data);
  };
  await receipt();
  assert.equal(await resume(owner, (await lockPage(owner)).csrf), 303);
  async function setApp(published) {
    const [item] = (await owner.call("/api/system")).apps;
    assert.equal(item.path, base);
    await owner.call("/api/system/app", { ...item, published });
  }
  await setApp(false);
  await action("session", {}, 404);
  assert.equal((await till.request(base + "_bundle")).status, 404);
  await setApp(true);
  await receipt();
});

test("Only the verified business callback remains available under /api while paused", async t => {
  const server = await host(t);
  const owner = await server.guest(), external = server.client();
  const hook = randomUUID(), verify = randomUUID(), appSecret = randomUUID();
  const state = localDatabase(server.folder);
  try {
    const db = dbOps(state.DB);
    await db.run("INSERT INTO user_integrations(id,owner,module_id,source,digest,manifest,updated) SELECT 'i',id,'buma-business','fixture','test',?,0 FROM users LIMIT 1",
      JSON.stringify({ workspace: "business" }));
    await db.run("INSERT INTO business_channels(integration,hook,verify,secret) VALUES('i',?,?,?)",
      hook, await digest(verify), await protect(server.secret, JSON.stringify({ appSecret, phone: "12345678" })));
  } finally {
    state.close();
  }
  const route = "/api/business-hook/" + hook;
  await owner.call(pause, confirm);
  assert.equal((await external.request(route + "/../../system")).status, 503);
  assert.equal((await external.request(route + "/extra")).status, 503);
  assert.equal((await external.request(route)).status, 403);
  const query = "?hub.mode=subscribe&hub.challenge=42&hub.verify_token=" + verify;
  assert.equal(await (await external.request(route + query)).text(), "42");
  const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
  const signed = "sha256=" + createHmac("sha256", appSecret).update(body).digest("hex");
  const send = signature => external.request(route, {
    method: "POST", headers: { "x-hub-signature-256": signature }, body,
  });
  assert.equal((await send("invalid")).status, 403);
  assert.equal((await send(signed)).status, 200);
  await owner.call("/api/system", null, 503);
});

test("The local Automation timer receives a published enquiry with no browser or polling client", async t => {
  const isolated = await host(t);
  const owner = await isolated.guest();
  const visitor = isolated.client();
  const {id:projectId} = await owner.call("/api/projects", {name:"Agency", template:"corporate", deploy:true}, 201);
  const [app] = (await owner.call("/api/system")).apps;
  const draft = await owner.call("/api/automation", {
    name:"Agency inbox",
    nodes:[
      {id:"start", type:"enquiry", x:0, y:0, config:{projectId}},
      {id:"save", type:"inbox", x:280, y:0, config:{title:"{{topic}} from {{name}}"}},
    ],
    edges:[{from:"start", to:"save", port:"next"}],
  }, 201);
  const route = "/api/automation/" + draft.id + "/toggle";
  const consent = {enabled:true, revision:draft.revision};
  await owner.call(route, consent, 403, "POST", {"x-forwarded-for":"192.0.2.1"});
  await owner.call(route, consent);
  await visitor.call(app.path + "_api", {action:"enquiry",payload:{
    name:"Aina",topic:"Quote",message:"Need 30 boxes",email:"buyer@example.invalid",
  }});
  // Let the real host clock advance without any Studio requests, then
  // inspect persisted results only after the original process has exited.
  await new Promise(resolve => setTimeout(resolve, 5600));
  await isolated.stop();
  const state = localDatabase(isolated.folder);
  try {
    const result = await dbOps(state.DB).all("SELECT title,output,status,inbox FROM automation_runs");
    assert.equal(result.length, 1);
    assert.deepEqual({...result[0]}, {title:"Quote from Aina", output:"Need 30 boxes", status:"success", inbox:1});
  } finally {
    state.close();
  }
});
