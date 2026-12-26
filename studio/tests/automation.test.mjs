import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { api } from "../server/api.js";
import { dbOps, id, now } from "../server/core.js";
import { localDatabase } from "../server/local-db.mjs";
import { createWorkflowScheduler } from "../server/automation-scheduler.mjs";
import { transformOperations, validateWorkflow } from "../shared/automation.js";

const node = (type, config = {}, id = type) => ({
  id,
  type,
  x: 20,
  y: 0,
  config,
});
const link = (from, to, port = "next") => ({ from, to, port });
function flow(...nodes) {
  return {
    name: "Test flow",
    nodes,
    edges: nodes.slice(1).map((n, i) => link(nodes[i].id, n.id)),
  };
}
const manual = node("manual"),
  inbox = node("inbox", { title: "Result {{name}}" }),
  format = node("format", { template: "{{input}} · {{text}} · {{topic}}" }),
  ai = node("ai", { prompt: "Summarise {{text}}" }),
  schedule = node("schedule", { minutes: 5 });
const path = (w) => "automation/" + w.id;

function client(env, additional = {}) {
  let cookie = "";
  return async (url = "automation", method = "GET", body = {}, status = 200) => {
    const r = await api(
      new Request("http://127.0.0.1/api/" + url, {
        method,
        headers: {
          "content-type": "application/json",
          "x-studio-request": "1",
          cookie,
          origin: "http://127.0.0.1",
          ...additional,
        },
        ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
      }),
      env,
    );
    const data = await r.json();
    assert.equal(r.status, status, url + " " + JSON.stringify(data).slice(0, 300));
    cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
    return data;
  };
}
async function fixture(t) {
  const folder = mkdtempSync(join(tmpdir(), "buma-automation-"));
  const env = {
    ...localDatabase(folder),
    installationControl: { localRequest: () => true },
  };
  const db = dbOps(env.DB);
  env.workflowScheduler = createWorkflowScheduler(env);
  t.after(async () => {
    await env.workflowScheduler.close();
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  const call = client(env);
  await call("auth/guest", "POST", {}, 201);
  const { projects, user } = await call("overview");
  const projectId = projects[0].id;
  const add = (...nodes) => call("automation", "POST", flow(...nodes), 201);
  const run = (w, input = "", b = {}, s = 200) =>
    call(path(w) + "/run", "POST", { revision: w.revision, input, ...b }, s);
  const enable = (w, b = {}, s = 200) =>
    call(path(w) + "/toggle", "POST", { revision: w.revision, enabled: true, ...b }, s);
  const due = (w) => db.run("UPDATE automation_workflows SET due=0 WHERE id=?", w.id);
  const event = (message, stage = "live", pid = projectId, at = now()) =>
    db.run(
      "INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) VALUES(?,?,?,'Aina','private@example.test','Quote',?,?)",
      id(),
      pid,
      stage,
      message,
      at,
    );
  return {
    db,
    env,
    user,
    call,
    projectId,
    add,
    run,
    enable,
    due,
    event,
    tick: () => env.workflowScheduler.tick(),
  };
}

test("Workflow validation rejects cycles even in drafts, invalid settings, duplicate inputs and unknown actions", () => {
  const draft = flow(manual, format, inbox);
  draft.edges = [];
  assert.deepEqual(validateWorkflow(draft), draft);
  assert.throws(() => validateWorkflow(draft, { runnable: true }));
  const broken = [
    { ...draft, edges: [link("format", "format")] },
    { ...draft, edges: [link("manual", "inbox"), link("format", "inbox")] },
    { ...draft, edges: [link("manual", "inbox"), link("manual", "format")] },
    { ...draft, edges: [link("inbox", "format")] },
    { ...draft, edges: [link("manual", "format", "no")] },
    { ...draft, edges: [link("format", "manual")] },
    flow(manual, manual),
    flow(manual, schedule),
    flow(manual, node("url")),
    flow(manual, { ...format, x: Infinity }),
    flow(manual, { ...format, id: "a.b" }),
    flow(node("schedule", { minutes: 4 })),
    flow(node("schedule", { minutes: 10081 })),
    flow(manual, node("ai", { prompt: "hi", code: "1" })),
    flow(format, inbox),
    flow(manual, { ...format, id: "manual" }),
    flow(manual, ...Array.from({ length: 20 }, (_, i) => ({ ...format, id: "a" + i }))),
  ];
  for (const item of broken) assert.throws(() => validateWorkflow(item), { status: 400 });
});

test("Private drafts, revision conflicts, case-insensitive branch outputs, and cascading deletion", async (t) => {
  const { call, env, add, run, enable } = await fixture(t);
  const other = client(env);
  await other("auth/guest", "POST", {}, 201);
  const otherPid = (await other("overview")).projects[0].id;
  await call("automation", "POST", flow(node("enquiry", { projectId: otherPid }), inbox), 404);
  const w = await add(manual);
  assert.equal(w.enabled, false);
  await run(w, "", {}, 400);
  const action = node("condition", { operator: "contains", value: "heLLo" });
  const draft = flow(manual, action, format, inbox);
  draft.edges[1].port = "yes";
  const saved = await call(path(w), "PATCH", {
    ...draft,
    enabled: true,
    revision: 1,
  });
  assert.equal(saved.enabled, false);
  await call(path(w), "PATCH", { ...draft, revision: 1 }, 409);
  await run(w, "hello", {}, 409);
  await run(saved, "x".repeat(4001), {}, 400);
  await enable(saved, {}, 400);
  const result = await run(saved, "Hello {{date}}");
  assert.equal(result.status, "success");
  assert.equal(result.inbox, true);
  assert.equal(result.output, "Hello {{date}} · Hello {{date}} · ");
  assert.equal(result.steps[1].port, "yes");
  assert.equal((await run(saved, "other")).inbox, false);
  assert.deepEqual((await other()).runs, []);
  await other(path(saved) + "/run", "POST", { revision: 2, input: "forged" }, 404);
  await other(path(saved), "DELETE", { revision: 2 }, 404);
  assert.equal((await call()).runs.length, 2);
  await call(path(saved), "DELETE", { revision: 2 });
  assert.deepEqual((await call()).runs, []);
});

test("Scheduled runs are durable and coalesced. Hosted Studio supports sample tests without a scheduler", async (t) => {
  const { call, env, add, run, enable, tick, due } = await fixture(t);
  const w = await add(schedule, format, inbox);
  assert.equal((await call()).automatic, true);
  await enable(w);
  await tick();
  assert.equal((await call()).runs.length, 0);
  await due(w);
  const other = createWorkflowScheduler(env);
  await Promise.all([tick(), tick(), other.tick()]);
  await other.close();
  const history = (await call()).runs;
  assert.equal(history.length, 1);
  assert.equal(history[0].automatic, true);
  assert.match(history[0].output, /^\d{4}-/);
  const saved = await call(path(w), "PATCH", {
    ...flow(node("order", { projectId: "" }), inbox),
    revision: 2,
  });
  assert.equal(saved.enabled, false);
  await enable(saved, {}, 400);
  assert.equal((await run(saved, "8.30")).output, "8.30");
  env.HOSTED = true;
  const hosted = await add(schedule, inbox);
  assert.equal((await call()).automatic, false);
  await enable(hosted, {}, 403);
  assert.equal((await run(hosted, "manual")).output, "manual");
});

test("Only fresh live enquiries from the bound owner are dispatched, once per event, including ties", async (t) => {
  const { env, db, call, projectId, event, add, enable, tick, due } = await fixture(t);
  await event("previous");
  const w = await enable(await add(node("enquiry", { projectId }), format, inbox));
  await event("preview", "preview");
  await event("elsewhere", "live", (await call("overview")).projects[1].id);
  const at = now();
  await event("one", "live", projectId, at);
  await event("two", "live", projectId, at);
  const other = createWorkflowScheduler(env);
  await Promise.all([tick(), other.tick()]);
  await other.close();
  await due(w);
  await tick();
  const { runs } = await call();
  assert.deepEqual(runs.map((r) => r.output).sort(), ["one · one · Quote", "two · two · Quote"]);
  assert(runs.every((r) => r.title === "Result Aina" && r.inbox));
  assert(!JSON.stringify(runs).includes("private@"));
  await call(path(w) + "/toggle", "POST", { revision: 2, enabled: false });
  await event("while off");
  await enable({ ...w, revision: 3 });
  await tick();
  assert.equal((await call()).runs.length, 2);
  await db.run("DELETE FROM projects WHERE id=?", projectId);
  await due(w);
  await tick();
  assert.equal((await call()).workflows[0].enabled, false);
});

test("Orders compare RM values, take the matching branch and exclude customer contact fields", async (t) => {
  const { db, call, projectId, enable, tick } = await fixture(t);
  const draft = flow(
    node("order", { projectId }),
    node("condition", { operator: "greater", value: "500" }),
    node("format", { template: "{{total}}={{input}}" }),
    inbox,
  );
  draft.edges[1].port = "yes";
  await enable(await call("automation", "POST", draft, 201));
  await db.run(
    "INSERT INTO app_members(id,project,stage,email,name,password,created) VALUES('m',?,'live','buyer@example.test','Buyer','unused',0)",
    projectId,
  );
  for (const total of [39999, 50100])
    await db.run(
      "INSERT INTO app_orders(id,project,stage,member,request,name,email,address,items,total,method,status,created) VALUES(?,?,'live','m',?,'Buyer','buyer@example.test','private address','[]',?,'cod','placed',?)",
      id(),
      projectId,
      id(),
      total,
      now(),
    );
  await tick();
  const { runs } = await call();
  assert.equal(runs.length, 2);
  assert.equal(runs.find((r) => r.inbox).output, "501.00=501.00");
  assert.equal(runs.find((r) => !r.inbox).output, "399.99");
  assert(!JSON.stringify(runs).includes("buyer@"));
});

async function connect(t, f) {
  const { id: connectionId } = await f.call(
    "connections",
    "POST",
    { kind: "deepseek", model: "deepseek-v4-pro", apiKey: "fixture-key" },
    201,
  );
  const calls = [];
  let text = "Example answer";
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(String(url), /^https:\/\/api.deepseek.com\//);
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer fixture-key");
    const body = JSON.parse(init.body);
    calls.push(body);
    const content = typeof text === "function" ? await text() : text;
    return Response.json({
      id: "fixture",
      model: body.model,
      created: 10,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content },
          finish_reason: "stop",
        },
      ],
    });
  });
  return {
    binding: { connectionId, connectionRevision: 1 },
    calls,
    set: (v) => {
      text = v;
    },
  };
}

test("The AI designer returns only a validated draft, preserves reviewed project bindings and refuses arbitrary actions", async (t) => {
  const f = await fixture(t);
  const { call, projectId, run, add, db } = f;
  const { binding, calls, set } = await connect(t, f);
  const design = (body = {}, status = 200) =>
    call("automation/design", "POST", { ...binding, prompt: "Create a workflow", ...body }, status);
  const initial = flow(node("enquiry", { projectId }), inbox);
  await design({ connectionRevision: 42 }, 409);
  await design({ connectionId: "someone-else" }, 409);
  assert.equal(calls.length, 0);
  set(JSON.stringify(flow(node("enquiry", { projectId: "fabricated" }), ai, inbox)));
  const draft = await design();
  assert.equal(draft.nodes[0].config.projectId, "");
  assert(draft.nodes[1].x > draft.nodes[0].x);
  assert.equal((await design({ workflow: initial })).nodes[0].config.projectId, projectId);
  assert(!JSON.stringify(calls).includes(projectId));
  assert.equal((await call()).workflows.length, 0);
  set(JSON.stringify(flow(manual, node("webhook", { url: "https://example.invalid" }))));
  await design({}, 502);
  set("not JSON");
  await design({}, 502);
  const w = await add(manual, ai, inbox);
  set("A draft");
  assert.equal((await run(w, "hello", binding)).output, "A draft");
  assert.equal(calls.at(-1).messages.at(-1).content, "Summarise hello");
  assert(!calls.at(-1).tools);
  await db.run("UPDATE institutions SET enabled=0 WHERE id='personal'");
  await run(w, "hi", binding, 403);
  assert.equal(calls.length, 5);
  assert(!JSON.stringify(await call()).includes("fixture-key"));
});

test("Automatic AI checks the original local session, owner, model, revision and preferred connection before dispatch", async (t) => {
  const f = await fixture(t);
  const { call, db, projectId, add, enable, event, tick, due } = f;
  const { binding, calls } = await connect(t, f);
  const w = await add(node("enquiry", { projectId }), ai, inbox);
  await enable(w, {}, 409);
  const active = await enable(w, binding);
  await event("hello");
  await Promise.all([tick(), tick()]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].messages.at(-1).content, "Summarise hello");
  assert.equal((await call()).runs[0].output, "Example answer");
  await call("connections/" + binding.connectionId, "PUT", {
    model: "replaced",
    revision: 1,
  });
  await event("no longer approved");
  await due(w);
  await tick();
  const disabled = (await call()).workflows[0];
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.revision, active.revision + 1);
  await enable(disabled, { ...binding, connectionRevision: 2 });
  await db.run("DELETE FROM sessions");
  await event("revoked");
  await tick();
  assert.equal((await db.one("SELECT enabled FROM automation_workflows")).enabled, 0);
  assert.equal(calls.length, 1);
});

test("Concurrent manual requests, workflow changes during inference and lost host consent never publish late responses", async (t) => {
  const f = await fixture(t);
  const { call, env, add, enable, run, tick } = f;
  const { binding, calls, set } = await connect(t, f);
  const w = await add(schedule, ai, inbox);
  const started = Promise.withResolvers(),
    pending = Promise.withResolvers();
  set(() => {
    started.resolve();
    return pending.promise;
  });
  const running = run(w, "x", binding, 409);
  await started.promise;
  await run(w, "second", binding, 409);
  await call(path(w), "PATCH", { ...flow(schedule, ai, inbox), revision: 1 });
  pending.resolve("must be discarded");
  await running;
  assert.equal(calls.length, 1);
  const after = await call();
  assert.equal(after.runs[0].status, "skipped");
  assert(!after.runs[0].output && !after.runs[0].inbox);
  await enable(after.workflows[0], binding);
  await env.workflowScheduler.close();
  env.workflowScheduler = createWorkflowScheduler(env);
  await tick();
  assert.equal((await call()).workflows[0].enabled, false);
});

test("Manual ChatGPT calls use the local plan adapter. Background use and fallback are refused", async (t) => {
  const f = await fixture(t);
  const { call, db, user, env, add, enable, run } = f;
  const { chatGPTSettings } = await import("../server/chatgpt-inference.mjs");
  const { fixture: mock, completed } = await import("./chatgpt-fixture.mjs");
  const binding = { connectionId: "plan", connectionRevision: 1 };
  await db.run(
    "INSERT INTO ai_connections(id,owner,kind,endpoint,model,secret,created) VALUES('plan',?,'chatgpt','','gpt-6.2-sol','unused',0)",
    user.id,
  );
  await db.run("UPDATE users SET preferred_connection='plan' WHERE id=?", user.id);
  env.chatGPT = {
    settings: async (ctx, row) => chatGPTSettings("fixture-access", row.model),
  };
  const w = await add(schedule, ai, inbox);
  await enable(w, binding, 403);
  assert.equal((await run(w, "hello", binding)).output, "OK");
  mock.respond = () =>
    completed({
      type: "message",
      role: "assistant",
      id: "msg1",
      content: [
        {
          type: "output_text",
          text: JSON.stringify(flow(manual, inbox)),
          annotations: [],
        },
      ],
    });
  const draft = await call("automation/design", "POST", {
    ...binding,
    prompt: "A local inbox",
  });
  assert.equal(draft.nodes[1].type, "inbox");
  env.chatGPT = null;
  await run(w, "hello", binding, 403);
  assert.equal(mock.calls.filter((x) => x === "/v1/responses").length, 2);
});

test("Per-owner run throttles and the recent inbox cap do not remove another owner's results", async (t) => {
  const { env, user, db, call, add, run } = await fixture(t);
  const other = client(env);
  await other("auth/guest", "POST", {}, 201);
  const theirs = await other("automation", "POST", flow(manual, inbox), 201);
  await other(path(theirs) + "/run", "POST", { revision: 1, input: "theirs" });
  const w = await add(manual, inbox);
  for (let i = 0; i < 30; i++) await run(w, String(i));
  await run(w, "blocked", {}, 429);
  await db.run("UPDATE throttles SET until=0 WHERE key=?", "automation-run:" + user.id);
  for (let i = 30; i < 51; i++) await run(w, String(i));
  const { runs } = await call();
  assert.equal(runs.length, 50);
  assert.equal(runs.at(-1).output, "1");
  assert.equal((await db.one("SELECT count(*) n FROM automation_runs")).n, 51);
  assert.equal((await other()).runs[0].output, "theirs");
});

test("A failed automatic provider call records a failed step and pauses before another event can spend", async (t) => {
  const f = await fixture(t);
  const { call, projectId, add, enable, event, tick } = f;
  const { binding, calls, set } = await connect(t, f);
  set("");
  await enable(await add(node("enquiry", { projectId }), ai, inbox), binding);
  await event("one");
  await event("two");
  await tick();
  await tick();
  const { runs, workflows } = await call();
  assert.equal(calls.length, 1);
  assert.equal(runs[0].status, "failed");
  assert.equal(runs[0].steps.at(-1).status, "failed");
  assert.equal(runs[0].inbox, false);
  assert.equal(workflows[0].enabled, false);
});

test("Claiming a guest workspace retains the workflow as a paused draft without inheriting automation consent", async (t) => {
  const { call, add, enable, run } = await fixture(t);
  const active = await enable(await add(schedule, format, inbox));
  await run(active, "before");
  await call(
    "auth/register",
    "POST",
    { name: "Owner", email: "auto@fixture.test", password: "test-guest-only" },
    201,
  );
  const { workflows, runs } = await call();
  assert.equal(workflows[0].enabled, false);
  assert.equal(workflows[0].revision, active.revision + 1);
  assert.equal(runs[0].workflow, active.id);
});

const transform = (operation, value, key = operation) =>
  node("transform", value === undefined ? { operation } : { operation, value }, key);

test("Every bundled transform runs locally, returns text and records its result in the inbox", async (t) => {
  const { add, run } = await fixture(t);
  const requests = t.mock.method(globalThis, "fetch", () => assert.fail("Unexpected network call"));
  const list = "  bunga  \r\n  air\n\n bunga  ";
  const cases = [
    ["trim", list, "bunga\nair\n\nbunga"],
    ["uppercase", "Kuala Lumpur", "KUALA LUMPUR"],
    ["lowercase", "KELAS Mengaji", "kelas mengaji"],
    ["slug", "  Café / Melaka #3! ", "cafe-melaka-3"],
    ["unique", list, "bunga\nair"],
    ["sort", list, "air\nbunga\nbunga"],
    ["lines", list, "3"],
    ["words", "  Satu dua\n tiga\t empat   ", "4"],
    ["emails", "Email A+sales@shop.test, or b@domain.com.", "A+sales@shop.test\nb@domain.com"],
    [
      "urls",
      "See https://one.test/a?q=two, (http://b.test). Skip ftp://c.test",
      "https://one.test/a?q=two\nhttp://b.test",
    ],
    ["sum", "0.1, 0.2\n-1", "-0.7"],
    ["average", "1,\r\n2,3", "2"],
    ["min", "1\n-7\n10", "-7"],
    ["max", "1, -7, 10", "10"],
    ["myr", "10", "RM 10.00"],
    ["json", '{"x":true}', '{\n  "x": true\n}'],
    ["keys", '{"code":"MY","state":"Melaka"}', "code\nstate"],
    ["field", '{"items":[{"price":0}]}', "0", "items.0.price"],
    ["bullets", list, "• bunga\n• air\n• bunga"],
    ["numbered", list, "1. bunga\n2. air\n3. bunga"],
  ];
  assert.deepEqual(
    cases.map(([operation]) => operation),
    transformOperations,
  );
  for (const [operation, input, expected, value] of cases) {
    const saved = await add(manual, transform(operation, value), inbox);
    const result = await run(saved, input);
    assert.equal(result.status, "success", operation + " " + result.error);
    assert.equal(result.output, expected, operation);
    assert.equal(result.steps[1].output, expected);
    assert.equal(result.inbox, true);
  }
  assert.equal(requests.mock.callCount(), 0);
});

test("Transforms reject invalid numbers, unsafe paths, missing own keys and oversized output with a step error", async (t) => {
  const { call, add, run } = await fixture(t);
  for (const config of [
    { operation: "execute" },
    { operation: "field", value: "user.__proto__.name" },
    { operation: "field", value: "constructor" },
    { operation: "field", value: "a.prototype" },
    { operation: "field", value: "a..b" },
    { operation: "field", value: "user[key]" },
    { operation: "trim", code: "ignored" },
    { operation: "json", value: {} },
  ])
    await call("automation", "POST", flow(manual, node("transform", config)), 400);
  const draft = await add(manual, transform("field"));
  await run(draft, "{}", {}, 400);
  for (const [operation, input, value] of [
    ["sum", "1,invalid,2"],
    ["sum", "1,,2"],
    ["min", ""],
    ["average", "4x"],
    ["max", "1e600"],
    ["sum", "1e308,1e308"],
    ["myr", "1,2"],
    ["myr", "RM 19.90"],
    ["json", "{oops}"],
    ["json", "[".repeat(500) + "]".repeat(500)],
    ["keys", "[]"],
    ["field", "{}", "toString"],
    ["field", '{"x":"value"}', "x.length"],
    ["field", "[]", "length"],
    ["field", '{"user":null}', "user.key"],
    ["numbered", "x\n".repeat(1950)],
  ]) {
    const saved = await add(manual, transform(operation, value), inbox);
    const result = await run(saved, input);
    assert.equal(result.status, "failed", operation);
    assert.equal(result.inbox, false);
    assert.equal(result.steps.at(-1).status, "failed");
    assert.equal(result.steps.at(-1).error, result.error);
    assert(result.error);
  }
});

test("The designer knows all transforms and a reviewed draft chains them without an AI binding", async (t) => {
  const f = await fixture(t);
  const { binding, calls, set } = await connect(t, f);
  const design = (status = 200) =>
    f.call("automation/design", "POST", { ...binding, prompt: "Total prices in ringgit" }, status);
  set(
    JSON.stringify(
      flow(manual, transform("field", "prices"), transform("sum"), transform("myr"), inbox),
    ),
  );
  const draft = await design();
  for (const op of transformOperations) assert(calls[0].messages[0].content.includes(op));
  assert.equal((await f.call()).workflows.length, 0);
  const saved = await f.call("automation", "POST", draft, 201);
  assert.equal((await f.run(saved, JSON.stringify({ prices: "2.45,3.55" }))).output, "RM 6.00");
  assert.equal(calls.length, 1);
  set(JSON.stringify(flow(manual, transform("field", "__proto__.value"))));
  await design(502);
  set(JSON.stringify(flow(manual, transform("request"))));
  await design(502);
});

test("All 80 bundled workflows run with their own samples in both languages", async (t) => {
  const { readFileSync } = await import("node:fs");
  const { starters, presetFrom, presetCount, isAI, insert, labels, actions, triggers } =
    await import("../client/automation/flow.js");
  const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  for (const lang of ["en", "ms"]) {
    const dictionary = read("../client/locales/" + lang + ".json");
    const tr = (s) => dictionary[s] ?? s;
    const catalog = read("../public/automation/" + lang + ".json");
    const all = [...starters(tr).slice(0, -1), ...catalog.map((c) => presetFrom(c, tr))];
    assert.equal(all.length, presetCount);
    assert.equal(new Set(all.map((i) => i.flow.name)).size, presetCount);
    assert.equal(all.filter((i) => !isAI(i.flow)).length, 55);
    const blank = starters(tr).at(-1).flow;
    for (const type of [...triggers, ...actions, ...transformOperations]) {
      const { flow } = insert(blank, type, tr, "test_node");
      assert.ok(validateWorkflow(flow));
      assert.ok(labels[flow.nodes.at(-1).type]);
    }
    for (const ai of [false, true]) {
      const items = all.filter((item) => isAI(item.flow) === ai);
      // Separate workspaces stay below per-owner rate limits. Local workflows
      // have no AI connection. Only AI presets get the loopback test double.
      for (let start = 0; start < items.length; start += ai ? 10 : 24) {
        const f = await fixture(t);
        const provider = ai ? await connect(t, f) : null;
        const batch = items.slice(start, start + (ai ? 10 : 24));
        for (const { flow, input } of batch) {
          const saved = await f.call("automation", "POST", flow, 201);
          assert.equal(saved.enabled, false);
          const run = await f.run(saved, input, provider?.binding);
          assert.equal(run.status, "success", flow.name + " " + run.error);
          assert.ok(run.inbox && run.output, flow.name + " must produce an inbox example");
        }
        if (provider) assert.equal(provider.calls.length, batch.length);
      }
    }
  }
});
