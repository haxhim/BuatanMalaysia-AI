import test from "node:test";
import assert from "node:assert/strict";
import { digest, hashPassword, id, now, token } from "../server/core.js";
import { createBumaAuth } from "../server/buma-auth.mjs";
import { projectHost } from "./project-host-fixture.mjs";
import { approveSignIn } from "./buma-fixture.mjs";

const start = "/api/auth/buma-start";
const poll = "/api/auth/buma-poll";
const profile = {
  uid: "a".repeat(32),
  email: "owner@fixture.invalid",
  name: "Aina",
};
const user = async (client) => (await client.call("/api/auth/session")).user;

test("Only the initiating Studio session can consume the matching Platform approval", async (t) => {
  const { browser, owner } = await projectHost(t);
  const other = browser();
  await other.call("/api/auth/guest", "POST", {}, 201);
  const flow = await owner.call(start, "POST", { intent: "register" });
  assert.deepEqual(Object.keys(flow).sort(), ["expires", "handle", "url"]);
  assert.equal(
    flow.url,
    "https://platform.buma-ai.com/?view=studio&intent=register#studio=" +
      flow.handle,
  );
  const key = { handle: flow.handle };
  assert.equal(
    (await owner.call(poll, "POST", { ...key, ...profile, role: "admin" }))
      .status,
    "pending",
  );
  approveSignIn(flow.handle, { ...profile, role: "admin" });
  await other.call(poll, "POST", key, 410);
  const response = await owner.request(poll, "POST", key);
  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("set-cookie"),
    /HttpOnly; Path=\/; SameSite=Lax; Max-Age=\d+; Secure/,
  );
  const linked = await user(owner);
  assert.equal(linked.role, "student");
  assert.equal(linked.name, "Aina");
  assert.equal(linked.buma, true);
  await owner.call(poll, "POST", key, 410);
  assert.equal((await user(other)).role, "guest");
  const second = await other.call(start, "POST", {});
  approveSignIn(second.handle, { ...profile, uid: "b".repeat(32) });
  await other.call(poll, "POST", { handle: second.handle }, 403);
  const fresh = await other.call(start, "POST", {});
  approveSignIn(fresh.handle, {
    ...profile,
    name: "Nur Aina",
    email: "updated@fixture.invalid",
  });
  await other.call(poll, "POST", { handle: fresh.handle });
  assert.equal((await user(other)).id, linked.id);
  assert.equal((await user(other)).name, "Nur Aina");
  assert.equal((await user(other)).email, "updated@fixture.invalid");
});

for (const method of ["password", "recovery"]) {
  test(
    "Legacy linking needs one-time local proof via " +
      method +
      " and preserves projects",
    async (t) => {
      const { owner, db } = await projectHost(t);
      const local = id(),
        proof = { password: "ten-letters", recovery: token().slice(0, 32) };
      await db.run(
        "INSERT INTO users(id,name,email,institution,password,recovery,created) VALUES(?,?,?,'personal',?,?,?)",
        local,
        "Local user",
        profile.email,
        await hashPassword(proof.password),
        await digest(proof.recovery),
        now(),
      );
      await db.run(
        "INSERT INTO sessions(hash,user,expires) VALUES(?,?,?)",
        token(),
        local,
        now() + 60000,
      );
      const { id: project } = await owner.call(
        "/api/projects",
        "POST",
        { name: "My work", template: "blank" },
        201,
      );
      const { handle } = await owner.call(start, "POST", {});
      approveSignIn(handle, profile);
      const pending = await owner.call(poll, "POST", { handle }, 202);
      assert.equal(pending.proofNeeded, true);
      assert.equal(pending.importing, true);
      await owner.call(
        poll,
        "POST",
        { handle, confirm: true, proof: "wrong" },
        403,
      );
      assert.equal((await user(owner)).role, "guest");
      await owner.call(poll, "POST", {
        handle,
        confirm: true,
        proof: proof[method],
      });
      assert.equal((await user(owner)).id, local);
      const row = await db.one("SELECT * FROM users WHERE id=?", local);
      assert.equal(row.password, null);
      assert.equal(row.recovery, null);
      assert.equal(
        (await db.one("SELECT count(*) n FROM sessions WHERE user=?", local)).n,
        1,
      );
      assert.equal(
        (await db.one("SELECT owner FROM projects WHERE id=?", project)).owner,
        local,
      );
    },
  );
}

test("A cancelled or superseded sign-in cannot be resumed or redirected", async (t) => {
  const { owner } = await projectHost(t);
  await owner.call(start, "POST", { intent: "https://example.com" }, 400);
  const one = await owner.call(start, "POST", {});
  const two = await owner.call(start, "POST", {});
  await owner.call(poll, "POST", { handle: one.handle }, 410);
  await owner.call("/api/auth/buma-cancel", "POST", { handle: two.handle });
  await owner.call(poll, "POST", { handle: two.handle }, 410);
  assert.equal((await user(owner)).role, "guest");
});

test("Studio never forwards passwords, cookies or approval secrets to an untrusted URL", async (t) => {
  const handle = token(),
    device = token(),
    raw = token();
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.redirect, "error");
    assert.deepEqual(init.headers, { "content-type": "application/json" });
    const action = url.split("/").at(-1);
    assert.equal(url, "https://platform.buma-ai.com/api/studio/" + action);
    calls.push(action);
    const body = JSON.parse(init.body);
    if (action === "start")
      return Response.json({ handle, device, expires_in: 300 });
    assert(!init.body.includes(raw));
    if (action === "status") return new Response("", { status: 401 });
    assert.equal(body.device, device);
    return Response.json({ ...profile, status: "approved", expires_in: 300 });
  });
  const auth = createBumaAuth();
  const flow = await auth.start(raw, "recover");
  assert(!JSON.stringify(flow).includes(device));
  let session;
  await auth.poll(raw, flow.handle, async (account, cookie) => {
    session = cookie;
    return new Response();
  });
  const owner = { external: "buma:" + profile.uid };
  const sessionHash = await digest(session);
  assert(await auth.valid(sessionHash, session, owner));
  assert(!(await createBumaAuth().valid(sessionHash, session, owner)));
  assert.deepEqual(calls, ["start", "exchange", "status"]);
});
