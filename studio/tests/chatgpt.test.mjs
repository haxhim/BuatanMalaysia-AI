import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { api } from "../server/api.js";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps, protect } from "../server/core.js";
import { createAutomation } from "../server/business-automation.mjs";
import { createChatGPT } from "../server/chatgpt.mjs";
import { fixture, stream, completed } from "./chatgpt-fixture.mjs";

const origin = "http://127.0.0.1:4173";
const prefix = "connections/chatgpt/";
function studio(t) {
  Object.assign(fixture, {
    lifetime: 3600,
    denied: false,
    invalidGrant: false,
    refreshes: 0,
    subject: "fixture",
    calls: [],
    respond: null,
    revokeStatus: 200,
  });
  const folder = mkdtempSync(path.join(tmpdir(), "studio-plan-"));
  const env = { ...localDatabase(folder), chatGPT: createChatGPT(folder) };
  t.after(() => {
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  const client = () => {
    let cookie = "";
    return async function call(route, data, status = 200, method = data ? "POST" : "GET") {
      const req = new Request(origin + "/api/" + route, {
        method,
        headers: { cookie, origin, "x-studio-request": "1", "content-type": "application/json" },
        body: data ? JSON.stringify(data) : undefined,
      });
      const res = await api(req, env);
      if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
      if (res.status === 303) {
        assert.equal(status, 303);
        assert.equal(res.headers.get("referrer-policy"), "no-referrer");
        return new URL(res.headers.get("location"), origin);
      }
      const body = await res.json();
      assert.equal(res.status, status, route + " " + JSON.stringify(body).slice(0, 190));
      return body;
    };
  };
  const call = client();
  const begin = async (saved = {}) => {
    const { state } = await call(prefix + "start", saved);
    const url = await call(prefix + "authorize?state=" + state, null, 303);
    assert.equal(url.origin + url.pathname, "https://auth.openai.com/api/accounts/authorize");
    const q = url.searchParams;
    assert.equal(q.get("code_challenge_method"), "S256");
    assert.equal(q.get("state"), state);
    assert.equal(q.get("resource"), "https://api.openai.com/v1");
    assert(q.get("scope").includes("chatgpt.tokens.use.direct"));
    assert.match(q.get("ext_agent_host_id"), /^urn:uuid:/);
    const callback =
      prefix +
      "callback?state=" +
      state +
      "&code=" +
      q.get("nonce") +
      "." +
      q.get("code_challenge");
    const finish = (status) => call(prefix + "finish", { state }, status);
    return { q, state, callback, finish };
  };
  async function link() {
    await call("auth/guest", {}, 201);
    const attempt = await begin();
    await call(attempt.callback + "&client_id=oaiapp_test", null, 303);
    return attempt.finish();
  }
  return { env, client, call, begin, link, db: dbOps(env.DB), folder };
}

test("Plan sign-in binds the browser session, verifies PKCE, ID and consent, and reuses the registration after restart", async (t) => {
  const { call, client, db, env, folder, begin } = studio(t);
  await call("auth/guest", {}, 201);
  const alt = client();
  await alt("auth/guest", {}, 201);
  const first = await begin();
  assert.equal(first.q.get("client_id"), "dynamic_agent_client");
  assert.equal(first.q.get("agent_name_hint"), "Buma AI Studio");
  assert.equal((await first.finish()).pending, true);
  const callback = first.callback + "&client_id=oaiapp_test";
  await alt(callback, null, 400);
  await call(callback.replace(first.state, "wrong"), null, 400);
  await call(callback, null, 303);
  await call(callback, null, 400);
  const { id, welcome } = await first.finish();
  assert.equal(welcome, true);
  await first.finish(400);
  const overview = await call("overview");
  const saved = overview.connections[0];
  assert.equal(saved.kind, "chatgpt");
  assert.equal(saved.modelName, "Sol");
  assert.equal(overview.preferredConnection, id);
  assert(!JSON.stringify(overview).includes("fixture-access"));
  assert(!JSON.stringify(overview).includes("oaiapp_"));
  const { secret } = await db.one("SELECT secret FROM ai_connections WHERE id=?", id);
  assert(!secret.includes("fixture-refresh"));
  assert(!secret.includes("builder@"));
  await alt(prefix + "start", saved, 404);
  await alt("connections/discover", { id }, 404);
  await alt("connections/" + id + "/test", {}, 404);
  await alt("connections/" + id, {}, 404, "DELETE");
  env.chatGPT = createChatGPT(folder);
  const next = await begin(saved);
  assert.equal(next.q.get("client_id"), "oaiapp_test");
  assert.equal(next.q.get("id_token_hint"), fixture.idToken);
  assert.equal(next.q.has("agent_name_hint"), false);
  assert.equal(next.q.get("ext_agent_host_id"), first.q.get("ext_agent_host_id"));
  assert.notEqual(next.q.get("nonce"), first.q.get("nonce"));
  await call(next.callback + "&client_id=oaiapp_other", null, 303);
  await next.finish(400);
  const mismatch = await begin(saved);
  fixture.subject = "other-person";
  await call(mismatch.callback, null, 303);
  await mismatch.finish(400);
  assert.equal((await db.one("SELECT secret FROM ai_connections WHERE id=?", id)).secret, secret);
  fixture.subject = "fixture";
  const returning = await begin(saved);
  await call(returning.callback, null, 303);
  assert.equal((await returning.finish()).welcome, false);
  assert.equal((await call("connections")).connections.length, 1);
  const revoked = await call("connections/" + id + "/sign-out", {});
  assert.equal(revoked.revoked, true);
  const loggedOut = (await call("connections")).connections[0];
  assert.equal(loggedOut.status, "signedOut");
  assert(
    !JSON.stringify(
      await protect(
        env.STUDIO_SECRET,
        (await db.one("SELECT secret FROM ai_connections WHERE id=?", id)).secret,
        true,
      ),
    ).includes("fixture-refresh"),
  );
  await call("connections/" + id + "/test", {}, 409);
  const again = await begin(loggedOut);
  assert.equal(again.q.get("client_id"), "oaiapp_test");
  assert.equal(again.q.has("id_token_hint"), false);
  await call(prefix + "cancel", { state: again.state });
  await call(again.callback, null, 400);
});

test("Missing permission, refusal, invalid nonce, fake keys and non-local clients cannot spend the plan", async (t) => {
  const { call, begin, env } = studio(t);
  await call("auth/guest", {}, 201);
  await call("connections", { kind: "chatgpt", apiKey: "pretend", model: "x" }, 400);
  const denial = await begin();
  await call(denial.callback + "&error=access_denied", null, 303);
  await denial.finish(400);
  const bad = await begin();
  await call(
    bad.callback.replace(bad.q.get("nonce"), "wrong") + "&client_id=oaiapp_test",
    null,
    303,
  );
  await bad.finish(400);
  fixture.denied = true;
  const current = await begin();
  await call(current.callback + "&client_id=oaiapp_test", null, 303);
  const { id, disabled } = await current.finish();
  assert.equal(disabled, true);
  const overview = await call("overview");
  assert.equal(overview.preferredConnection, null);
  await call("connections/discover", { id, apiKey: "pretend" }, 409);
  await call("connections/" + id + "/test", {}, 409);
  await call("connections/default", { connectionId: id }, 409, "PUT");
  assert(!fixture.calls.some((p) => p.startsWith("/v1/")));
  const consent = await begin(overview.connections[0]);
  assert.equal(consent.q.get("prompt"), "consent");
  env.chatGPT = null;
  await call(prefix + "start", {}, 403);
  await call("connections/" + id + "/test", {}, 403);
  assert.equal((await call("overview")).chatGPT, false);
});

test("Plan requests use the account catalog and streaming tools, require approval and never fall back on a failed stream", async (t) => {
  const { call, link } = studio(t);
  const { id } = await link();
  const c = "connections/" + id;
  const { available } = await call("connections/discover", { id });
  assert.deepEqual(
    available.map((m) => m.name),
    ["Sol", "Astra"],
  );
  await call(c, { model: "hidden", revision: 1 }, 400, "PUT");
  await call(c, { model: "gpt-6.2-sol", revision: 1, apiKey: "fake" }, 400, "PUT");
  const model = available[1].id;
  await call(c, { model, revision: 1 }, 200, "PUT");
  await call(c + "/test", {});
  const project = await call("projects", { name: "Plan" }, 201);
  const path = "projects/" + project.id;
  const run = async (mode = "developer") => {
    const { id: rid } = await call(
      path + "/runs",
      { mode, prompt: "Change heading", connectionId: id, model },
      201,
    );
    await call(path + "/runs/" + rid + "/execute", {});
    return (await call(path)).runs.find((r) => r.id === rid);
  };
  const edit = await run();
  assert.equal(edit.state, "approval", edit.message);
  assert.equal(edit.tokens, 12);
  assert.equal(fixture.last.model, model);
  assert.equal(fixture.last.tools[0].type, "namespace");
  assert.equal(fixture.last.tools[0].tools[0].name, "propose_files");
  assert(fixture.last.input.some((item) => item.role === "developer"));
  assert(!(await call(path)).project.files["index.html"].includes("Studio plan test"));
  await call(path + "/runs/" + edit.id + "/approve", {});
  assert.match((await call(path)).project.files["index.html"], /Studio plan test/);
  assert.equal((await run("learning")).message, "OK");
  assert.equal(fixture.last.tools, undefined);
  fixture.respond = () => stream({ type: "response.output_text.delta", delta: "partial response" });
  assert.match((await run()).message, /interrupted/);
  fixture.respond = () =>
    stream({
      type: "response.failed",
      response: { error: { code: "subscription_sharing_usage_limit_exceeded" } },
    });
  const limited = await run();
  assert.equal(limited.state, "failed");
  assert.match(limited.message, /ChatGPT usage limit/);
  assert.equal((await call("overview")).preferredConnection, id);
  fixture.respond = () => Response.json({ detail: "sensitive" }, { status: 403 });
  assert.match((await run()).message, /does not allow/);
  assert.equal((await call("overview")).usage.used, 0);
  const deleted = await call(c, {}, 200, "DELETE");
  assert.equal(deleted.revoked, true);
  assert.equal((await call("connections")).connections.length, 0);
});

test("Concurrent requests rotate once. A terminal refresh failure stops future requests until reauthorization", async (t) => {
  const { call, link, db, env } = studio(t);
  fixture.lifetime = 1;
  const { id } = await link();
  const path = "connections/" + id + "/test";
  await Promise.all([call(path, {}), call(path, {})]);
  assert.equal(fixture.refreshes, 1);
  assert.equal(fixture.auth, "Bearer fixture-access-rotated");
  const row = await db.one("SELECT * FROM ai_connections WHERE id=?", id);
  const saved = JSON.parse(await protect(env.STUDIO_SECRET, row.secret, true));
  assert.equal(saved.refresh, "fixture-refresh-rotated");
  assert.equal(row.revision, 1);
  saved.expires = 0;
  await db.run(
    "UPDATE ai_connections SET secret=? WHERE id=?",
    await protect(env.STUDIO_SECRET, JSON.stringify(saved)),
    id,
  );
  fixture.invalidGrant = true;
  await call(path, {}, 409);
  await call(path, {}, 409);
  assert.equal(fixture.refreshes, 2);
  assert.equal((await call("connections")).connections[0].status, "signedOut");
});

test("Multi-step reads replay namespaced calls and only read the saved project", async (t) => {
  const { link, call } = studio(t);
  const { id: connectionId } = await link();
  const { id } = await call("projects", { name: "Large project" }, 201);
  const path = "projects/" + id;
  const { project } = await call(path);
  const files = { ...project.files, "assets/large.js": "/* omitted source */" + " ".repeat(94000) };
  await call(path, { files, revision: project.revision }, 200, "PATCH");
  const steps = [];
  fixture.respond = (request) => {
    steps.push(request);
    if (steps.length === 1)
      return completed({
        type: "function_call",
        namespace: "studio",
        name: "read_project_file",
        call_id: "call_read",
        id: "fc_read",
        arguments: JSON.stringify({ path: "assets/large.js" }),
      });
    return completed({
      type: "message",
      id: "msg_done",
      role: "assistant",
      content: [{ type: "output_text", text: "Read source", annotations: [] }],
    });
  };
  const { id: run } = await call(
    path + "/runs",
    {
      mode: "learning",
      prompt: "Explain the code",
      connectionId,
      model: "gpt-6.2-sol",
    },
    201,
  );
  await call(path + "/runs/" + run + "/execute", {});
  assert.equal((await call(path)).runs.at(-1).message, "Read source");
  assert.equal(steps.length, 2);
  assert.deepEqual(
    steps[0].tools[0].tools.map((t) => t.name),
    ["read_project_file"],
  );
  assert(!JSON.stringify(steps[0]).includes("omitted source"));
  assert.equal(steps[1].input.at(-2).namespace, "studio");
  assert.match(steps[1].input.at(-1).output, /omitted source/);
});

test("A temporary revocation failure never leaves access tokens on disk", async (t) => {
  const { link, call, db, env } = studio(t);
  const { id } = await link();
  fixture.revokeStatus = 503;
  assert.equal((await call("connections/" + id + "/sign-out", {})).revoked, false);
  assert.equal(fixture.calls.filter((path) => path.endsWith("/revoke")).length, 2);
  const { secret } = await db.one("SELECT secret FROM ai_connections WHERE id=?", id);
  const record = JSON.parse(await protect(env.STUDIO_SECRET, secret, true));
  assert.deepEqual(Object.keys(record).sort(), [
    "client",
    "email",
    "modelName",
    "signedOut",
    "subject",
    "welcomed",
  ]);
});

test("An unavailable encryption key does not prevent project access or local removal", async t => {
  const { call, link, env } = studio(t);
  const { id } = await link();
  env.STUDIO_SECRET = "different-encryption-secret-for-the-restored-backup";
  const overview = await call("overview");
  assert(overview.projects.length);
  assert.equal(overview.connections[0].status, "unreadable");
  const result = await call("connections/" + id, {}, 200, "DELETE");
  assert.equal(result.revoked, false);
  assert.deepEqual((await call("overview")).connections, []);
});

test("Business auto replies follow the selected ChatGPT plan and never retry with a provider key", async t => {
  const {call,link,env} = studio(t);
  const {id} = await link();
  const words = {ms:"Contoh", en:"Example"};
  const manifest = {
    schema:1, id:"buma-business", name:"Buma Business", workspace:"business", theme:"jade",
    version:"1.2.0", summary:words, templates:[{id:"shop",activity:"cards",name:words,goal:words,
      items:[1,2].map(()=>({text:words,detail:words}))}],
  };
  const {modules:[pack]} = await call("integrations/review",{manifest});
  const installed = await call("integrations",{...pack,moduleId:manifest.id},201);
  const path = "integrations/" + installed.id + "/business/generate";
  const {connections:[connection]} = await call("overview");
  const body = {connectionId:id,revision:connection.revision,task:"whatsapp",prompt:"Is the shop open today?"};
  env.automation=createAutomation();
  env.installationControl={localRequest:()=>true};
  env.baileys={account:()=>"linked"};
  const action=path.replace(/generate$/,"automation");
  const grant={enabled:true,channel:"baileys",connectionId:id,revision:connection.revision};
  const replies=[];
  const event={account:"linked",profile:"Tea shop",current:()=>true,markManual:()=>{},send:text=>replies.push(text),
    item:{from:"60112223333",text:body.prompt,received:Date.now()}};
  await call(action,grant);
  await env.automation.receive(installed.id,"baileys",event);
  assert.equal(replies.length,1);
  assert.match(replies[0],/^OK\s+AI assistant/);
  assert.match(JSON.stringify(fixture.last.input),/Is the shop open today/);
  assert(!fixture.last.tools);
  await call(path,{...body,task:"design",prompt:"Design a poster."});
  assert(!fixture.last.tools);
  const planCall = fixture.last;
  await call(path.replace(/generate$/, "image"),{...body,model:"gpt-image-2",size:"1024x1024"},422);
  assert.equal(fixture.last,planCall);
  await call(path,{...body, revision:body.revision+1},409);
  env.AI_API_KEY = "must-not-be-used";
  fixture.respond = () => Response.json({error:{code:"subscription_sharing_usage_limit_exceeded"}},{status:429});
  await env.automation.receive(installed.id,"baileys",event);
  assert.equal(replies.length,1);
  assert((await call(action)).error);
  const failed = await call(path,body,429);
  assert.match(failed.error,/ChatGPT usage limit/);
  env.chatGPT=null;
  await call(path,body,403);
});

test("ChatGPT project questions resume via the same plan, with explicit answers and separate approval", async t => {
  const { link, call } = studio(t);
  const { id: connectionId } = await link();
  const { id } = await call("projects", { name: "Plan clarification", deploy: false }, 201);
  const url = "projects/" + id;
  const calls = [];
  fixture.respond = request => {
    calls.push(request);
    return completed({
      type: "function_call", namespace: "studio", call_id: "call_" + calls.length, id: "fc_" + calls.length,
      name: calls.length === 1 ? "ask_user" : "propose_files",
      arguments: JSON.stringify(calls.length === 1
        ? {questions:[{question:"Which layout?",options:["Grid","List"]}]}
        : {summary:"Use a grid",files:[{name:"index.html",content:"<main>Grid</main>"}]}),
    });
  };
  const run = await call(url + "/runs", {mode:"developer", connectionId, model:"gpt-6.2-sol", prompt:"Change layout"}, 201);
  const path = url + "/runs/" + run.id;
  await call(path + "/execute", {});
  const [waiting] = (await call(url)).runs;
  assert.equal(waiting.state, "question", waiting.message);
  assert(calls[0].tools[0].tools.some(tool => tool.name === "ask_user"));
  const resumed = await call(path + "/answer", {questionId:waiting.questionId, answers:["Grid"]});
  await call(url + "/runs/" + resumed.id + "/execute", {});
  assert.equal(calls.length, 2);
  assert.match(JSON.stringify(calls[1].input), /clarifications/);
  assert.equal((await call(url)).runs[0].state, "approval");
});
