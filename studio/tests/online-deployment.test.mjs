import { signAs, testBuma } from "./buma-fixture.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { api } from "../server/api.js";
import { dbOps } from "../server/core.js";
import { localDatabase } from "../server/local-db.mjs";
import { publishOnline } from "../server/online-deployment.mjs";
import { storeAsset } from "../server/project-media.js";
import { installationControl } from "../scripts/installation-control.mjs";
import { templatesFor } from "../shared/templates.js";
import { uploadImageBytes } from "../shared/upload-image.js";
import { annotatedPng } from "./raster-fixture.mjs";

const icon = readFileSync(new URL("../public/brand/icon.png", import.meta.url));
const origin = "http://127.0.0.1:43001";
const receipt = ({ mode, revision, subdomain }) => ({
  id: "fixture_1", status: "queued", mode, revision, subdomain, url: "https://" + subdomain + ".haxlabs.cloud",
});

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "studio-online-"));
  const env = {
    bumaAuth: testBuma(),
    ...localDatabase(dir), CLIENT_IP: "127.0.0.1", onlineDeployment: publishOnline,
    installationControl: installationControl(dir),
  };
  t.after(() => {
    env.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = dbOps(env.DB), calls = [];
  const upstream = t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, ...init });
    return Response.json(receipt(JSON.parse(init.body)), { status: 202 });
  });
  async function account(guest = false) {
    let cookie = "";
    async function call(path, body, status = 200, extra = {}) {
      const response = await api(new Request(origin + "/api/" + path, {
        method: body ? "POST" : "GET",
        headers: {
          origin, host: new URL(origin).host, cookie, "x-studio-request": "1",
          "content-type": "application/json", ...extra,
        },
        body: body && JSON.stringify(body),
      }), env);
      cookie = response.headers.get("set-cookie")?.split(";")[0] || cookie;
      const result = await response.json();
      assert.equal(response.status, status, path + " " + result.error);
      return result;
    }
    if (guest) await call("auth/guest", {}, 201);
    else await signAs((path, method, body, status) => call(path, body, status), crypto.randomUUID() + "@fixture.invalid", "Test owner");
    const { user } = await call("overview");
    const code = randomBytes(32).toString("base64url");
    const confirm = {
      accountId: user.id, confirmed: true, mode: "serverless", revision: 1,
      subdomain: "kedai-rona", code,
    };
    const create = async (template = "blank", lang = "en") => (await call("projects", {
      name: "Fixture", template, description: "Private draft notes",
    }, 201, { "x-studio-language": lang })).id;
    const publish = (id, overrides = {}, status, headers) =>
      call("projects/" + id + "/online-deployment", { ...confirm, ...overrides }, status, headers);
    return { create, publish, confirm, call };
  }
  return { account, env, db, calls, upstream, ...await account() };
}

test("only saved project source and distinct referenced images leave the desktop", async t => {
  const { create, call, db, publish, confirm, calls } = await fixture(t);
  const id = await create("shop");
  await call("projects/" + id + "/deployment", { revision: 1 });
  const ref = await storeAsset(db, icon);
  const other = await storeAsset(db, Buffer.from("unrelated media"));
  const files = {
    "index.html": '<img src="assets/product.png">', "assets/product.png": ref, "logo.png": ref,
    "data/items.json": '[{"id":"abc"}]', "notes.md": "Example reference " + other,
  };
  await db.batch([
    ["UPDATE projects SET files=?,revision=2 WHERE id=?", JSON.stringify(files), id],
    ["INSERT INTO app_payments(project,brand,secret) VALUES(?,?,?)", id, "fixture", "private-chip-setting"],
    ["INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) VALUES('1',?,'live','Customer','a@fixture.invalid','Order','Private order',0)", id],
  ]);
  await publish(id, {}, 409);
  assert.equal(calls.length, 0);
  const result = await publish(id, { revision: 2, mode: "docker" });
  assert.equal(calls.length, 1);
  const request = calls[0];
  assert.equal(request.url, "https://platform.buma-ai.com/api/deployment/publish");
  assert.equal(request.method, "POST");
  assert.equal(request.redirect, "error");
  assert.equal(request.credentials, "omit");
  assert.deepEqual(request.headers, { Authorization: "Bearer " + confirm.code, "Content-Type": "application/json" });
  const payload = JSON.parse(request.body);
  assert.deepEqual(payload, {
    projectId: id, name: "Fixture", revision: 2, template: "shop", mode: "docker", subdomain: confirm.subdomain,
    files, assets: { [ref.slice(6)]: icon.toString("base64") },
  });
  assert.deepEqual(result, receipt(payload));
  assert.equal((await call("projects/" + id + "/deployment")).deployment.revision, 1);
});

test("both languages and every dynamic or blank starter use the saved version", async t => {
  const { create, publish, calls } = await fixture(t);
  for (const lang of ["en", "ms"]) {
    for (const [name, template] of Object.entries(templatesFor(lang))) {
      await publish(await create(name, lang), { subdomain: lang === "ms" ? "a".repeat(63) : "x" });
      const snapshot = JSON.parse(calls.at(-1).body);
      assert.equal(snapshot.mode, "serverless");
      assert.deepEqual(snapshot.files, template.files);
      assert.deepEqual(snapshot.assets, {});
    }
  }
});

test("guests, other owners, assignments, sample previews, untrusted peers and stale confirmations cannot upload", async t => {
  const { account, create, publish, confirm, call, db, env, calls } = await fixture(t);
  const id = await create(), other = await account(), guest = await account(true);
  await guest.publish(await guest.create(), {}, 401);
  await other.publish(id, {}, 404);
  await publish(id, { accountId: other.confirm.accountId }, 403);
  await publish(id, { confirmed: false }, 400);
  await publish(id, { revision: 2 }, 409);
  await publish(id, { mode: "remote" }, 400);
  for (const extra of [{ files: {} }, { assets: {} }, { url: "https://fixture.invalid" }])
    await publish(id, extra, 400);
  for (const subdomain of ["", "Upper", "-abc", "abc-", "a.b", "x/y", "x".repeat(64)])
    await publish(id, { subdomain }, 400);
  for (const code of ["", "invalid", "x".repeat(42) + "\n"])
    await publish(id, { code }, 400);
  for (const headers of [{ origin: "" }, { origin: "https://fixture.invalid" }, { host: "fixture.invalid" },
    { "x-forwarded-proto": "https" }, { "x-real-ip": "127.0.0.1" }])
    await publish(id, {}, 403, headers);
  for (const [key, value] of [["onlineDeployment", null], ["HOSTED", true], ["CLIENT_IP", "192.0.2.1"]]) {
    const before = env[key];
    env[key] = value;
    await publish(id, {}, 403);
    env[key] = before;
  }
  assert.equal((await call("overview")).onlineDeployment, true);
  await db.run("UPDATE projects SET sample=1 WHERE id=?", id);
  await publish(id, {}, 409);
  await db.batch([
    ["INSERT INTO classrooms VALUES('room','personal',?,'Test','',0)", confirm.accountId],
    ["INSERT INTO members VALUES('room',?,'student')", confirm.accountId],
    ["INSERT INTO assignments VALUES('task','room','Test','',0,'none','blank','{}',0)"],
    ["UPDATE projects SET sample=0,assignment='task' WHERE id=?", id],
  ]);
  await publish(id, {}, 403);
  assert.equal(calls.length, 0);
});

test("private files, pasted credentials, malformed, missing or oversized media fail before fetch", async t => {
  const { db, create, publish, calls, confirm } = await fixture(t);
  const id = await create();
  const reject = async (files, status = 422) => {
    await db.run("UPDATE projects SET files=? WHERE id=?", JSON.stringify({ "index.html": "<main/>", ...files }), id);
    await publish(id, {}, status);
  };
  await reject({ "pairing/keys.json": "{}" });
  await reject({ "auth.json": "{}" });
  await reject({ "env.js": 'const apiKey = "fake-fixture-key"' });
  await reject({ "README.md": confirm.code });
  await db.run("UPDATE projects SET files=? WHERE id=?", JSON.stringify({ "index.html": "<main/>" }), id);
  await publish(id, { subdomain: "sk-" + "x".repeat(22) }, 422);
  await reject({ "logo.png": "asset:" + "1".repeat(64) }, 404);
  await reject({ "logo.png": await storeAsset(db, Buffer.from("bad")) });
  await reject({ "logo.jpg": await storeAsset(db, icon) });
  await reject({ "logo.png": await storeAsset(db, annotatedPng(icon, uploadImageBytes + 1)) }, 413);
  const media = {};
  for (let i = 0; i < 3; i++)
    media[i + ".png"] = await storeAsset(db, annotatedPng(icon, uploadImageBytes, i + 65));
  await reject({ ...media, "extra.png": await storeAsset(db, icon) }, 413);
  assert.equal(calls.length, 0);
  await db.run("UPDATE projects SET files=? WHERE id=?", JSON.stringify({ "index.html": "<main/>", ...media }), id);
  await publish(id);
  assert.equal(calls.length, 1);
});

test("Platform errors are actionable, replies are bound to the upload and a lost response is never retried", async t => {
  const { create, upstream, publish, confirm } = await fixture(t);
  const id = await create();
  let sent = 0;
  for (const [code, status, match] of [
    ["INVALID_CODE", 400, /new one-time/], ["SUBDOMAIN_TAKEN", 409, /address/],
    ["DEPLOYMENT_BINDING", 409, /original/], ["DEPLOYMENT_LIMIT", 409, /limit/],
    ["HOSTING_CREDITS", 409, /hosting credits/],
    ["DEPLOYMENT_UNAVAILABLE", 503, /unavailable/],
  ]) {
    upstream.mock.mockImplementationOnce(() => Response.json({ error: { code, message: confirm.code } }, { status: 403 }));
    const result = await publish(id, {}, status);
    assert.equal(upstream.mock.callCount(), ++sent);
    assert.match(result.error, match);
    assert.ok(!JSON.stringify(result).includes(confirm.code));
  }
  for (const response of [
    () => Response.redirect("https://fixture.invalid"),
    () => { throw Error(confirm.code); },
    () => Response.json({ ...receipt(confirm), url: "https://fixture.invalid" }),
    () => Response.json({ ...receipt(confirm), revision: 7 }),
    () => Response.json({ ...receipt(confirm), message: "x".repeat(20000) }),
  ]) {
    upstream.mock.mockImplementationOnce(response);
    assert.match((await publish(id, {}, 502)).error, /unconfirmed/);
    assert.equal(upstream.mock.callCount(), ++sent);
  }
});

test("a second confirmation cannot race an in-flight upload", async t => {
  const { create, upstream, publish, confirm } = await fixture(t);
  const id = await create(), started = Promise.withResolvers(), finish = Promise.withResolvers();
  upstream.mock.mockImplementationOnce(async () => {
    started.resolve();
    await finish.promise;
    return Response.json({ ...receipt(confirm), status: "live", secret: confirm.code });
  });
  const first = publish(id);
  await started.promise;
  await publish(id, {}, 409);
  finish.resolve();
  assert.deepEqual(await first, { ...receipt(confirm), status: "live" });
  assert.equal(upstream.mock.callCount(), 1);
});
