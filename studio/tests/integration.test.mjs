import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { api } from "../server/api.js";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps } from "../server/core.js";
import { createInvite } from "../server/classrooms.js";
import { startTestProvider } from "./provider.mjs";
import { providers } from "../shared/providers.js";
import { reviewProposal } from "../server/file-proposal.js";

async function fixture(t, provider = false) {
  const dir = mkdtempSync(path.join(tmpdir(), "buatan-test-")),
    state = { current: localDatabase(dir) };
  const upstream = provider ? await startTestProvider() : null;
  t.after(async () => {
    state.current.close();
    if (upstream) await upstream.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const env = () => ({
    ...state.current,
    PROVIDER_ORIGINS: upstream?.origin || "https://api.openai.com",
  });
  const client = (language = "en") => {
    let cookie = "";
    const request = async (url, method = "GET", body = {}) => {
      const res = await api(
        new Request("http://studio.test/api/" + url, {
          method,
          headers: {
            cookie,
            "content-type": "application/json",
            "x-studio-request": "1",
            "x-studio-language": language,
            origin: "http://studio.test",
          },
          ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
        }),
        env(),
      );
      const c = res.headers.get("set-cookie");
      if (c) cookie = c.split(";")[0];
      return res;
    };
    return {
      request,
      async call(url, method = "GET", body = {}, status = 200) {
        const r = await request(url, method, body),
          d = await r.json();
        assert.equal(
          r.status,
          status,
          url + " " + JSON.stringify(d).slice(0, 180),
        );
        return d;
      },
    };
  };
  const sign = async (c, email, name = "Test User") =>
    c.call(
      "auth/register",
      "POST",
      { name, email, password: "test-password-12345" },
      201,
    );
  const grant = async (c, email, role, org = "personal") => {
    const inv = await createInvite(dbOps(state.current.DB), org, email, role);
    await c.call("invites/" + inv.token, "POST");
  };
  return {
    client,
    sign,
    grant,
    db: () => dbOps(state.current.DB),
    upstream,
    env,
    reopen: () => {
      state.current.close();
      state.current = localDatabase(dir);
    },
  };
}

test("Guest keys use each named provider's HTTP protocol for discovery, inference and approved files", async (t) => {
  const f = await fixture(t, true),
    guest = f.client("ms");
  const original = globalThis.fetch;
  const targets = Object.entries(providers).filter(([, p]) => p.endpoint);
  t.mock.method(globalThis, "fetch", (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const pair = targets.find(
      ([, p]) => new URL(p.endpoint).origin === url.origin,
    );
    assert(pair, "Test traffic must use the provider fixture");
    assert.equal(init.redirect, "error");
    return original(
      f.upstream.origin + "/" + pair[0] + url.pathname + url.search,
      init,
    );
  });
  await guest.call("auth/guest", "POST", {}, 201);
  const initial = await guest.call("overview");
  const path = "projects/" + initial.projects[0].id;
  for (const [kind, preset] of targets) {
    const apiKey = "fixture-" + kind;
    const rejected = await guest.call(
      "connections/discover",
      "POST",
      { kind, apiKey: "incorrect" },
      502,
    );
    assert.match(rejected.error, /key or its permissions/);
    const { available } = await guest.call("connections/discover", "POST", {
      kind,
      apiKey,
    });
    const model = available[0];
    const { id } = await guest.call(
      "connections",
      "POST",
      { kind, apiKey, model },
      201,
    );
    const info = await guest.call("overview");
    assert.equal(info.preferredConnection, id);
    assert.equal(
      info.connections.find((c) => c.id === id).endpoint,
      preset.endpoint,
    );
    assert(!JSON.stringify(info).includes(apiKey));
    assert(
      !(
        await f.db().one("SELECT secret FROM ai_connections WHERE id=?", id)
      ).secret.includes(apiKey),
    );
    await guest.call("connections/" + id + "/test", "POST");
    const r = await guest.call(
      path + "/runs",
      "POST",
      { connectionId: id, mode: "developer", model, prompt: "Bina pembilang" },
      201,
    );
    await guest.call(path + "/runs/" + r.id + "/execute", "POST");
    const state = (await guest.call(path)).runs.at(-1);
    assert.equal(state.state, "approval", kind + " " + state.message);
    const body = f.upstream.calls.at(-1);
    assert.match(JSON.stringify(body), /Bahasa Melayu/);
    if (kind === "openai") {
      assert.equal(body.max_output_tokens, 4096);
      assert.equal(body.store, false);
    }
    if (kind === "anthropic") {
      assert.equal(body.tools[0].name, "propose_files");
      assert.equal(body.tools[0].input_schema.type, "object");
      assert(
        f.upstream.requests.some(
          (r) => r.path === "/anthropic/v1/messages" && r.authenticated,
        ),
      );
    }
    await guest.call(path + "/runs/" + r.id + "/approve", "POST");
    assert.match(
      (await guest.call(path)).project.files["index.html"],
      /Project counter/,
    );
    assert.equal((await guest.call("overview")).usage.used, 0);
  }
  assert(
    f.upstream.requests.some(
      (r) => r.path === "/openrouter/api/v1/key" && !r.authenticated,
    ),
  );
  assert.equal(
    (await guest.call("connections")).connections.length,
    targets.length,
  );
});

test("The AI can read a large project in pages and propose a project-scoped schema without receiving live records or another guest's source", async (t) => {
  const f = await fixture(t);
  const current = f.client(), other = f.client();
  await current.call("auth/guest", "POST", {}, 201);
  await other.call("auth/guest", "POST", {}, 201);
  const make = async (client, name) => {
    const { id } = await client.call("projects", "POST", { name, template: "blank", deploy: false }, 201);
    return "projects/" + id;
  };
  const active = await make(current, "Merlimau");
  const foreign = await make(other, "Unrelated project");
  const source = { "index.html": "<h1>Merlimau</h1>", "reading.txt": "a".repeat(93000) + "local-course-code" };
  await current.call(active, "PATCH", { revision: 1, files: source });
  await other.call(foreign, "PATCH", { revision: 1, files: { "index.html": "<h1>Other</h1>", "private.txt": "other-project-private-content" } });
  await f.db().run(
    "INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) VALUES(?,?,'live',?,?,?,?,?)",
    "student-enquiry", active.split("/")[1], "Student", "student@example.test", "Kelas", "confidential-learner-enquiry", Date.now(),
  );
  const model = "deepseek-v4-pro";
  const { id: connectionId } = await current.call("connections", "POST", { kind: "deepseek", model, apiKey: "fixture-only-project-key" }, 201);
  const schema = { version: 1, tables: { attendance: { access: "private", fields: { day: { type: "date", required: true } } } } };
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    calls.push(JSON.parse(init.body));
    const sequence = [
      ["read_project_file", { path: "reading.txt", offset: 93000 }],
      ["read_project_file", { path: "private.txt" }],
      ["propose_files", { summary: "Add attendance", files: [{ name: "database/schema.json", content: JSON.stringify(schema) }] }],
    ];
    const [name, args] = sequence[calls.length - 1];
    return Response.json({
      id: "fixture", created: 1, model, object: "chat.completion",
      choices: [{ index: 0, finish_reason: "tool_calls", message: { role: "assistant", content: null, tool_calls: [{ id: "tool" + calls.length, type: "function", function: { name, arguments: JSON.stringify(args) } }] } }],
      usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
    });
  });
  const { id: run } = await current.call(active + "/runs", "POST", { mode: "developer", model, connectionId, prompt: "Read the course code and add attendance to this project." }, 201);
  await current.call(active + "/runs/" + run + "/execute", "POST");
  const review = await current.call(active);
  assert.equal(review.runs.at(-1).state, "approval", review.runs.at(-1).message);
  assert.equal(review.runs.at(-1).tokens, 60);
  assert.deepEqual(review.project.files, source);
  assert.equal(calls.length, 3);
  const input = JSON.parse(calls[0].messages.find(message => message.role === "user").content);
  assert.equal(input.project.name, "Merlimau");
  assert.equal(input.database.schemaFile, "database/schema.json");
  assert.deepEqual(input.fileIndex.map(file => file.path).sort(), Object.keys(source).sort());
  assert.equal(input.files["reading.txt"], undefined);
  assert.match(calls[1].messages.at(-1).content, /local-course-code/);
  assert.match(calls[2].messages.at(-1).content, /File is not in this project/);
  assert.doesNotMatch(JSON.stringify(calls), /other-project-private-content|confidential-learner-enquiry|fixture-only-project-key/);
  await other.call(active + "/runs/" + run + "/approve", "POST", {}, 404);
  await current.call(active + "/runs/" + run + "/approve", "POST");
  const approved = await current.call(active);
  assert.deepEqual(JSON.parse(approved.project.files["database/schema.json"]), schema);
  assert.equal((await other.call(foreign)).project.files["database/schema.json"], undefined);
});

test("DeepSeek V4 reports a token-limited run and retries a Membership edit for review in one call", async (t) => {
  const f = await fixture(t);
  const guest = f.client("ms");
  const model = "deepseek-v4-pro";
  const requests = [];
  const recoveredName = "Kelas Mengaji Merlimau";
  const edits = ["index.html", "pages/login.html"].map((name) => ({
    name,
    find: "Ruang Reka",
    replace: recoveredName,
    all: true,
  }));
  let finish = "length";
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(String(url), "https://api.deepseek.com/v1/chat/completions");
    const body = JSON.parse(init.body);
    requests.push(body);
    assert.equal(body.model, model);
    assert.deepEqual(body.thinking, { type: "disabled" });
    assert.equal(body.max_tokens, body.tools ? 16384 : 512);
    let message = { role: "assistant", content: "OK" };
    if (body.tools) {
      assert(body.tools[0].function.parameters.properties.edits);
      message =
        finish === "tool_calls"
          ? {
              role: "assistant",
              content: null,
              tool_calls: [
                {
                  id: "edit_1",
                  type: "function",
                  function: {
                    name: "propose_files",
                    arguments: JSON.stringify({
                      summary: "Kemas kini nama portal.",
                      edits,
                    }),
                  },
                },
              ],
            }
          : {
              role: "assistant",
              content: null,
              reasoning_content: "internal reasoning fixture",
            };
    }
    return Response.json({
      id: "fixture-deepseek",
      created: 1,
      object: "chat.completion",
      model,
      choices: [
        { index: 0, finish_reason: body.tools ? finish : "stop", message },
      ],
      usage: {
        prompt_tokens: 23925,
        completion_tokens: 4096,
        total_tokens: 28021,
      },
    });
  });
  await guest.call("auth/guest", "POST", {}, 201);
  const { id: connectionId } = await guest.call(
    "connections",
    "POST",
    { kind: "deepseek", apiKey: "fixture-only", model },
    201,
  );
  await guest.call("connections/" + connectionId + "/test", "POST");
  const { id: projectId } = await guest.call(
    "projects",
    "POST",
    { name: "Membership", template: "membership" },
    201,
  );
  const project = "projects/" + projectId;
  const original = (await guest.call(project)).project;
  const { id: failed } = await guest.call(
    project + "/runs",
    "POST",
    {
      mode: "developer",
      connectionId,
      model,
      prompt: "Sesuaikan portal untuk kelas mengaji di Merlimau.",
    },
    201,
  );
  await guest.call(project + "/runs/" + failed + "/execute", "POST");
  const first = (await guest.call(project)).runs.at(-1);
  assert.equal(first.state, "failed");
  assert.match(first.message, /response length limit/);
  assert.equal(first.tokens, 28021);
  assert.deepEqual(first.changes, {});
  assert(!JSON.stringify(first).includes("internal reasoning fixture"));
  assert.equal(
    requests.length,
    2,
    "The failed edit must not generate another billable call",
  );

  finish = "tool_calls";
  const { id: next } = await guest.call(
    project + "/runs/" + failed + "/retry",
    "POST",
    {},
    201,
  );
  await guest.call(project + "/runs/" + next + "/execute", "POST");
  assert.equal(requests.length, 3);
  assert.deepEqual(requests[2].messages, requests[1].messages);
  const pending = await guest.call(project);
  assert.equal(pending.runs.at(-1).state, "approval");
  assert.deepEqual(pending.project.files, original.files);
  const expected = { ...original.files };
  for (const { name, find, replace } of edits) {
    assert(expected[name].includes(find));
    expected[name] = expected[name].replaceAll(find, replace);
    assert.equal(pending.runs.at(-1).changes[name], expected[name]);
  }
  await guest.call(project + "/runs/" + next + "/approve", "POST");
  const approved = (await guest.call(project)).project;
  assert.deepEqual(approved.files, expected);
  assert.equal(approved.revision, original.revision + 1);

  finish = "stop";
  const { id: noAnswer } = await guest.call(
    project + "/runs",
    "POST",
    { mode: "developer", connectionId, model, prompt: "Satu lagi kemas kini." },
    201,
  );
  await guest.call(project + "/runs/" + noAnswer + "/execute", "POST");
  const noAnswerRun = (await guest.call(project)).runs.at(-1);
  assert.equal(noAnswerRun.state, "failed");
  assert.match(noAnswerRun.message, /finished reasoning without returning/);
  assert(!JSON.stringify(noAnswerRun).includes("internal reasoning fixture"));
});

test("File proposals resolve exact, literal edits together and reject ambiguous or incomplete changes", () => {
  const original = {
    "index.html": "<h1>Example</h1>\nExample",
    "styles.css": ".a{}",
  };
  const call = (input) => ({
    toolName: "propose_files",
    input: { summary: "Edit", ...input },
  });
  const edit = { name: "index.html", find: "Example", replace: "$& New" };
  const full = call({
    files: [{ name: "pages/new.html", content: "<h1>New</h1>" }],
  });
  assert.throws(
    () => reviewProposal(original, [full, call({ edits: [edit] })]),
    /did not match/,
  );
  assert.throws(
    () =>
      reviewProposal(original, [
        call({ edits: [{ ...edit, find: "missing" }] }),
      ]),
    /did not match/,
  );
  assert.throws(
    () => reviewProposal(original, [full, { ...call({}), invalid: true }]),
    /incomplete/,
  );
  assert.throws(
    () =>
      reviewProposal(original, [
        call({ edits: [{ ...edit, all: true, replace: "x".repeat(60000) }] }),
      ]),
    /size limit/,
  );
  const applied = reviewProposal(original, [
    full,
    call({
      edits: [
        { ...edit, all: true },
        { ...edit, find: "<h1>$& New</h1>", replace: "<h1>Title</h1>" },
      ],
    }),
  ]);
  assert.equal(applied.changes["index.html"], "<h1>Title</h1>\n$& New");
  assert.equal(applied.changes["pages/new.html"], "<h1>New</h1>");
  assert.equal(original["index.html"], "<h1>Example</h1>\nExample");
});

test("Personal connections stay private, survive restarts, respect school policy and never silently change a queued run's key", async (t) => {
  const f = await fixture(t, true),
    a = f.client(),
    b = f.client(),
    admin = f.client();
  await a.call("auth/guest", "POST", {}, 201);
  await b.call("auth/guest", "POST", {}, 201);
  await f.sign(admin, "op@fixture.invalid");
  await f.grant(admin, "op@fixture.invalid", "admin");
  const payload = {
    kind: "custom",
    endpoint: f.upstream.origin + "/v1",
    apiKey: "fixture-key",
    model: "fixture-model",
  };
  await admin.call("admin/provider", "PUT", {
    provider: payload.endpoint,
    apiKey: payload.apiKey,
    models: [payload.model],
  });
  await a.call(
    "connections",
    "POST",
    { ...payload, endpoint: "https://unknown.invalid/v1" },
    400,
  );
  const c = await a.call("connections", "POST", payload, 201);
  const p = (await a.call("overview")).projects[0],
    path = "projects/" + p.id;
  const send = {
    prompt: "Design a counter",
    mode: "developer",
    model: payload.model,
  };
  await a.call(path + "/runs", "POST", send, 403);
  await b.call("connections/" + c.id + "/test", "POST", {}, 404);
  await b.call("connections/discover", "POST", { id: c.id }, 404);
  await b.call("connections/default", "PUT", { connectionId: c.id }, 404);
  await b.call("connections/" + c.id, "DELETE", {}, 404);
  const otherProject = (await b.call("overview")).projects[0];
  await b.call(
    "projects/" + otherProject.id + "/runs",
    "POST",
    { ...send, connectionId: c.id },
    404,
  );
  f.reopen();
  await a.call("connections/" + c.id + "/test", "POST");
  const queued = await a.call(
    path + "/runs",
    "POST",
    { ...send, connectionId: c.id },
    201,
  );
  await a.call("connections/" + c.id, "PUT", {
    model: "fixture-model",
    apiKey: "wrong-key",
    revision: 1,
  });
  await a.call(
    "connections/" + c.id,
    "PUT",
    { model: "stale", revision: 1 },
    409,
  );
  await a.call(path + "/runs/" + queued.id + "/execute", "POST", {}, 409);
  assert.equal((await a.call(path)).runs.at(-1).state, "failed");
  await a.call("connections/" + c.id + "/test", "POST", {}, 502);
  await a.call("connections/" + c.id, "PUT", {
    model: payload.model,
    apiKey: payload.apiKey,
    revision: 2,
  });
  const other = await a.call("connections", "POST", payload, 201);
  const run = await a.call(
    path + "/runs",
    "POST",
    { ...send, connectionId: c.id },
    201,
  );
  await a.call("connections/default", "PUT", { connectionId: other.id });
  await a.call(path + "/runs/" + run.id + "/execute", "POST");
  assert.equal((await a.call(path)).runs.at(-1).state, "approval");
  await a.call("connections/" + c.id, "DELETE");
  await a.call(path + "/runs/" + run.id + "/approve", "POST");
  await a.call(
    "auth/register",
    "POST",
    {
      name: "Builder",
      email: "owner@fixture.invalid",
      password: "test-password-12345",
      keepConnections: true,
    },
    201,
  );
  const account = await a.call("overview");
  assert.equal(account.connections.length, 1);
  assert.equal(account.preferredConnection, other.id);
  assert(account.projects.some((v) => v.id === p.id));
  assert.equal((await a.call(path)).runs.at(-1).state, "completed");
  assert.equal(
    (await admin.call("admin")).users.find((v) => v.id === account.user.id)
      .used,
    0,
  );
  await admin.call("admin/users/" + account.user.id, "PATCH", {
    role: "student",
    quota: 0,
  });
  await a.call(path + "/runs", "POST", send, 409);
  const own = await a.call(
    path + "/runs",
    "POST",
    { ...send, connectionId: other.id },
    201,
  );
  await a.call(path + "/runs/" + own.id + "/stop", "POST");
  const invite = await admin.call("admin/institutions", "POST", {
    name: "Another school",
    allowance: 0,
    email: "owner@fixture.invalid",
  });
  await a.call("invites/" + invite.token, "POST");
  await a.call(
    path + "/runs",
    "POST",
    { ...send, connectionId: other.id },
    403,
  );
  await a.call("connections/" + other.id + "/test", "POST", {}, 403);
  await a.call("connections/" + other.id, "DELETE");
  assert.equal((await a.call("connections")).connections.length, 0);
});
test("Private projects, conflicts, recovery, export and disk persistence", async (t) => {
  const f = await fixture(t),
    a = f.client(),
    b = f.client();
  await a.call("auth/guest", "POST", {}, 201);
  const guest = await a.call("overview");
  assert.equal(guest.projects.length, 3);
  assert(guest.projects.every((p) => p.sample));
  const { recovery } = await f.sign(a, "a@example.test");
  await f.sign(b, "b@example.test");
  assert.equal((await a.call("overview")).projects.length, 0);
  const p = await a.call(
      "projects",
      "POST",
      {
        name: "Portfolio",
        template: "membership",
        description: "My home page",
      },
      201,
    ),
    url = "projects/" + p.id,
    orig = await a.call(url);
  assert.equal((await b.request(url)).status, 404);
  assert.equal((await b.request(url + "/export")).status, 404);
  const files = {
    ...orig.project.files,
    "index.html": "<h1>Persistent work</h1>",
  };
  await a.call(url, "PATCH", { files, revision: 1 });
  await a.call(url, "PATCH", { files, revision: 1 }, 409);
  f.reopen();
  assert.deepEqual((await a.call(url)).project.files, files);
  const exported = unzipSync(
    new Uint8Array(await (await a.request(url + "/export")).arrayBuffer()),
  );
  assert.equal(strFromU8(exported["index.html"]), files["index.html"]);
  await a.call(url, "PATCH", { name: "New title", revision: 2 });
  const clone = await a.call(url + "/duplicate", "POST", {}, 201);
  await a.call("projects/" + clone.id, "DELETE");
  await a.call("projects/" + clone.id, "GET", {}, 404);
  const otherDevice = f.client();
  await otherDevice.call("auth/login", "POST", {
    email: "a@example.test",
    password: "test-password-12345",
  });
  const reset = await a.call("auth/recover", "POST", {
    email: "a@example.test",
    code: recovery,
    password: "new-password-12345",
  });
  assert(reset.recovery !== recovery);
  await otherDevice.call("overview", "GET", {}, 401);
  await a.call("auth/login", "POST", {
    email: "a@example.test",
    password: "new-password-12345",
  });
  await a.call(
    "auth/recover",
    "POST",
    { email: "a@example.test", code: recovery, password: "new-password-12345" },
    403,
  );
  assert.equal((await a.call(url)).project.name, "New title");
  await a.call(
    url + "/runs",
    "POST",
    { mode: "developer", model: "any", prompt: "Build a site" },
    409,
  );
  await a.call("admin", "GET", {}, 403);
});
test("Institution provider, approval, atomic allowance, cancellation and recoverable failures", async (t) => {
  const f = await fixture(t, true),
    admin = f.client(),
    student = f.client();
  await f.sign(admin, "admin@example.test");
  await f.grant(admin, "admin@example.test", "admin");
  await f.sign(student, "builder@example.test");
  const user = (await student.call("overview")).user;
  await admin.call("admin/provider", "PUT", {
    provider: f.upstream.origin + "/v1",
    apiKey: "fixture-key",
    models: ["fixture-model"],
  });
  assert.deepEqual((await admin.call("admin/test", "POST")).available, [
    "fixture-model",
  ]);
  assert(!JSON.stringify(await admin.call("admin")).includes("fixture-key"));
  assert(
    !(
      await f.db().one("SELECT secret FROM institutions WHERE id='personal'")
    ).secret.includes("fixture-key"),
  );
  const p = await student.call("projects", "POST", { name: "Counter" }, 201),
    path = "projects/" + p.id,
    send = {
      prompt: "Build a counter",
      mode: "developer",
      model: "fixture-model",
      attachments: [{ name: "brief.txt", text: "Use a button." }],
    };
  await student.call(
    path + "/runs",
    "POST",
    { ...send, model: "unapproved" },
    403,
  );
  const run = await student.call(path + "/runs", "POST", send, 201);
  await student.call(path + "/runs/" + run.id + "/execute", "POST");
  let state = await student.call(path);
  assert.equal(state.runs[0].state, "approval");
  assert(!state.project.files["index.html"].includes("Project counter"));
  assert(f.upstream.calls[0].messages.at(-1).content.includes("Use a button."));
  await student.call(path + "/runs/" + run.id + "/approve", "POST");
  state = await student.call(path);
  assert.equal(state.runs[0].state, "completed");
  assert.match(state.project.files["index.html"], /Project counter/);
  await admin.call("admin/users/" + user.id, "PATCH", {
    role: "student",
    quota: 2,
  });
  const runs = await Promise.all([
    student.request(path + "/runs", "POST", { ...send, mode: "learning" }),
    student.request(path + "/runs", "POST", send),
  ]);
  assert.deepEqual(runs.map((r) => r.status).sort(), [201, 409]);
  const r = await runs.find((r) => r.status === 201).json();
  await student.call(path + "/runs/" + r.id + "/execute", "POST");
  if ((await student.call(path)).runs.at(-1).state === "approval")
    await student.call(path + "/runs/" + r.id + "/discard", "POST");
  await student.call(path + "/runs", "POST", send, 409);
  const report = await admin.call("admin");
  assert.equal(report.users.find((x) => x.id === user.id).tokens, 128);
  await admin.call("admin/users/" + user.id, "PATCH", {
    role: "student",
    quota: 9,
  });
  const failed = await student.call(
    path + "/runs",
    "POST",
    { ...send, prompt: "fixture-failure" },
    201,
  );
  await student.call(path + "/runs/" + failed.id + "/execute", "POST");
  assert.equal((await student.call(path)).runs.at(-1).state, "failed");
  const slow = await student.call(
    path + "/runs",
    "POST",
    { ...send, prompt: "fixture-slow" },
    201,
  );
  const executing = student.call(
    path + "/runs/" + slow.id + "/execute",
    "POST",
  );
  await new Promise((r) => setTimeout(r, 55));
  await student.call(path + "/runs/" + slow.id + "/stop", "POST");
  await executing;
  assert.equal((await student.call(path)).runs.at(-1).state, "stopped");
  const conflict = await student.call(path + "/runs", "POST", send, 201);
  await student.call(path + "/runs/" + conflict.id + "/execute", "POST");
  await student.call(path, "PATCH", { name: "Counter two", revision: 2 });
  await student.call(
    path + "/runs/" + conflict.id + "/approve",
    "POST",
    {},
    409,
  );
  await admin.call("admin/users/" + user.id, "PATCH", {
    role: "student",
    disabled: true,
  });
  assert([401, 403].includes((await student.request(path)).status));
});
test("Classroom invitation, role policy, immutable submission, feedback and tenant boundaries", async (t) => {
  const f = await fixture(t, true),
    owner = f.client(),
    teacher = f.client(),
    student = f.client(),
    other = f.client();
  await f.sign(owner, "root@example.test");
  await f.grant(owner, "root@example.test", "admin");
  const school = await owner.call("admin/institutions", "POST", {
    name: "Test School",
    allowance: 12,
    email: "school@example.test",
  });
  const admin = f.client();
  await f.sign(admin, "school@example.test");
  await admin.call("invites/" + school.token, "POST");
  await admin.call("admin/provider", "PUT", {
    provider: f.upstream.origin + "/v1",
    apiKey: "fixture-key",
    models: ["fixture-model"],
  });
  await f.sign(teacher, "teacher@example.test");
  const i = await admin.call("admin/invite", "POST", {
    email: "teacher@example.test",
    role: "lecturer",
  });
  await teacher.call("invites/" + i.token, "POST");
  const c = await teacher.call(
    "classrooms",
    "POST",
    { name: "Web lab", description: "Coursework" },
    201,
  );
  await f.sign(student, "student@example.test");
  await f.sign(other, "other@example.test");
  const invitation = await teacher.call(
    "classrooms/" + c.id + "/invite",
    "POST",
    { email: "student@example.test" },
  );
  await other.call("invites/" + invitation.token, "POST", {}, 403);
  await student.call("invites/" + invitation.token, "POST");
  const dashboard = await student.call("overview");
  assert.equal(dashboard.usage.limit, 12);
  assert.deepEqual(dashboard.models, ["fixture-model"]);
  const task = {
    title: "Quiz assignment",
    instructions: "Create a quiz.",
    policy: "assessment",
    deadline: Date.now() + 86400000,
    template: "corporate",
  };
  const a = await teacher.call(
    "classrooms/" + c.id + "/assignments",
    "POST",
    task,
    201,
  );
  const ap = "assignments/" + a.id;
  await other.call(ap, "GET", {}, 404);
  await owner.call(ap, "GET", {}, 404);
  await student.call(ap, "PUT", task, 403);
  await other.call("classrooms/" + c.id, "GET", {}, 404);
  await student.call(
    "classrooms/" + c.id + "/invite",
    "POST",
    { email: "x@example.test" },
    403,
  );
  const work = await student.call(ap + "/start", "POST");
  const p = "projects/" + work.id;
  const before = (await student.call(p)).project;
  await student.call(
    p + "/runs",
    "POST",
    { prompt: "Write this", model: "fixture-model", mode: "developer" },
    403,
  );
  const learning = await student.call(
    p + "/runs",
    "POST",
    { prompt: "Give me a hint", model: "fixture-model", mode: "assessment" },
    201,
  );
  await student.call(p + "/runs/" + learning.id + "/execute", "POST");
  assert.equal(f.upstream.calls.at(-1).tools, undefined);
  await student.call(ap + "/submit", "POST", {}, 201);
  await student.call(ap + "/submit", "POST", {}, 409);
  await student.call(p, "PATCH", {
    files: { "index.html": "changed after submission" },
    revision: 1,
  });
  const sub = (await teacher.call(ap)).submissions[0],
    review = ap + "/review/" + sub.id;
  assert.deepEqual((await teacher.call(review)).files, before.files);
  assert.equal((await teacher.call(review)).activity.length, 1);
  await teacher.call(review, "PATCH", { feedback: "Clear work.", grade: 91 });
  assert.equal((await student.call(ap)).submissions[0].grade, 91);
  await teacher.call(p, "GET", {}, 404);
  await student.call(review, "GET", {}, 403);
  await owner.call(review, "GET", {}, 404);
  await owner.call(
    "admin/users/" + dashboard.user.id,
    "PATCH",
    { role: "admin" },
    404,
  );
  assert(
    !(await owner.call("admin")).users.some((u) => u.id === dashboard.user.id),
  );
  const paused = await student.call(p + "/runs", "POST", {
    prompt: "fixture-question Give a hint", model: "fixture-model", mode: "assessment",
  }, 201);
  const waitingPath = p + "/runs/" + paused.id;
  await student.call(waitingPath + "/execute", "POST");
  const waiting = (await student.call(p)).runs.at(-1);
  assert.equal(waiting.state, "question");
  await teacher.call(ap, "PUT", {
    ...task,
    policy: "none",
    deadline: Date.now() - 2000,
    keepStarter: true,
  });
  assert.deepEqual((await student.call(p)).project.modes, []);
  await student.call(waitingPath + "/answer", "POST", {
    questionId: waiting.questionId, answers: ["A visual hint"],
  }, 403);
  await student.call(waitingPath + "/stop", "POST");
  await student.call(ap + "/submit", "POST", {}, 409);
});
test("Malay templates, ZIP source and provider language agree", async (t) => {
  const f = await fixture(t, true),
    op = f.client(),
    student = f.client("ms");
  await f.sign(op, "operator@fixture.invalid");
  await f.grant(op, "operator@fixture.invalid", "admin");
  await op.call("admin/provider", "PUT", {
    provider: f.upstream.origin + "/v1",
    apiKey: "fixture-key",
    models: ["fixture-model"],
  });
  await f.sign(student, "pelajar@fixture.invalid");
  const p = await student.call(
      "projects",
      "POST",
      { name: "Kuiz saya", template: "corporate" },
      201,
    ),
    url = "projects/" + p.id;
  const files = (await student.call(url)).project.files;
  assert.match(files["index.html"], /lang="ms"/);
  const zip = unzipSync(
    new Uint8Array(
      await (await student.request(url + "/export")).arrayBuffer(),
    ),
  );
  assert.equal(strFromU8(zip["index.html"]), files["index.html"]);
  const run = await student.call(
    url + "/runs",
    "POST",
    {
      prompt: "Terangkan aplikasi ini.",
      mode: "learning",
      model: "fixture-model",
    },
    201,
  );
  await student.call(url + "/runs/" + run.id + "/execute", "POST");
  assert.match(f.upstream.calls.at(-1).messages[0].content, /Bahasa Melayu/);
});

// Exercise the complete editor HTTP workflow without opening a provider socket.
// Each queued response is either final text or [toolName, toolArguments].
async function editorFixture(t, files) {
  const f = await fixture(t), owner = f.client(), other = f.client();
  const model = "deepseek-v4-pro", calls = [], replies = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    calls.push(JSON.parse(init.body));
    const next = replies.shift();
    const message = { role: "assistant", content: null };
    if (typeof next === "string") message.content = next;
    else {
      const [name, args] = next;
      message.tool_calls = [{
        id: "step" + calls.length, type: "function",
        function: { name, arguments: JSON.stringify(args) },
      }];
    }
    return Response.json({
      id: "fixture", created: 1, object: "chat.completion", model,
      choices: [{ index: 0, finish_reason: message.tool_calls ? "tool_calls" : "stop", message }],
      usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
    });
  });
  for (const client of [owner, other]) await client.call("auth/guest", "POST", {}, 201);
  const { id } = await owner.call("projects", "POST", {
    name: "Editor", template: "blank", deploy: false,
  }, 201);
  const url = "projects/" + id;
  const { revision } = await owner.call(url, "PATCH", { revision: 1, files });
  const { id: connectionId } = await owner.call("connections", "POST", {
    kind: "deepseek", model, apiKey: "fixture-only-editor",
  }, 201);
  const request = { mode: "developer", prompt: "Inspect this project.", model, connectionId };
  async function execute(body, ...steps) {
    const { id } = await owner.call(url + "/runs", "POST", { ...request, ...body }, 201);
    replies.push(...steps);
    const run = url + "/runs/" + id;
    await owner.call(run + "/execute", "POST");
    const state = await owner.call(url);
    const result = state.runs.find(r => r.id === id);
    assert.notEqual(result.state, "failed", result.message);
    assert.equal(replies.length, 0, "The run must consume every scripted response");
    return { run, result, project: state.project };
  }
  return { owner, other, url, revision, request, calls, execute, replies, f };
}

test("Editor workflows keep plan and review read-only across search, static checks and a final answer", async (t) => {
  const files = { "index.html": "<h1>Studio</h1>", "assets/main.js": "const n = 0;\nrender(n);" };
  const { owner, url, revision, calls, execute } = await editorFixture(t, files);
  for (const workflow of ["plan", "review"]) {
    const first = calls.length;
    const answer = "Review render in assets/main.js at line 2.";
    const { run, result, project } = await execute(
      { workflow }, ["search_project", { query: "render" }], ["check_project", {}], answer,
    );
    assert.equal(result.workflow, workflow);
    assert.equal(result.state, "completed");
    assert.equal(result.message, answer);
    assert.equal(result.tokens, 60);
    assert.deepEqual(result.changes, {});
    assert.ok(result.events.includes("Static checks passed"));
    assert.equal(project.revision, revision);
    assert.deepEqual(project.files, files);
    assert.equal(calls.length, first + 3);
    const [search, check, final] = calls.slice(first);
    for (const call of [search, check, final])
      assert.deepEqual(call.tools.map(tool => tool.function.name).sort(),
        ["ask_user", "check_project", "read_project_file", "search_project"]);
    assert.match(search.messages[0].content, workflow === "plan" ? /Plan only/ : /Review only/);
    const hits = JSON.parse(check.messages.at(-1).content);
    assert.equal(hits.matches[0].path, "assets/main.js");
    assert.equal(hits.matches[0].line, 2);
    assert.equal(JSON.parse(final.messages.at(-1).content).ok, true);
    await owner.call(run + "/approve", "POST", {}, 409);
    await owner.call(run + "/undo", "POST", {}, 409);
  }
  assert.equal((await owner.call(url)).project.revision, revision);
});

test("Editor inline replacement respects CRLF, Unicode, duplicate selections, ownership and revision", async (t) => {
  const path = "notes.txt", text = "😀 badge\r\nbadge\r\nkeep";
  const files = { "index.html": "<h1>Example</h1>", [path]: text };
  const { owner, other, url, revision, request, calls, execute } = await editorFixture(t, files);
  const { id } = await other.call("projects", "POST", {
    name: "Foreign", template: "blank", deploy: false,
  }, 201);
  await other.call("projects/" + id, "PATCH", {
    revision: 1, files: { "index.html": "Other", "private.txt": "other-user-source" },
  });
  const doc = text.replaceAll("\r\n", "\n");
  const from = doc.lastIndexOf("badge"), to = from + "badge".length;
  const target = { path, from, to };
  const submit = { ...request, workflow: "inline", target, revision };
  await other.call(url + "/runs", "POST", submit, 404);
  await owner.call(url + "/runs", "POST", { ...submit, revision: revision - 1 }, 409);
  await owner.call(url + "/runs", "POST", { ...submit, mode: "learning" }, 400);
  for (const invalid of [
    null, { ...target, path: "private.txt" }, { ...target, path: "constructor" },
    { ...target, from: -1 }, { ...target, from: 0.5 }, { ...target, to: from - 1 },
    { ...target, to: doc.length + 1 }, { path, from: 1, to: 2 }, { path, from: 0, to: 1 },
  ]) await owner.call(url + "/runs", "POST", { ...submit, target: invalid }, 400);
  assert.equal(calls.length, 0);
  assert.deepEqual((await owner.call(url)).runs, []);

  const { run, result, project } = await execute(
    submit, ["replace_selection", { summary: "Update label", replacement: "new\nlabel" }],
  );
  const expected = "😀 badge\r\nnew\r\nlabel\r\nkeep";
  assert.equal(result.workflow, "inline");
  assert.equal(result.state, "approval");
  assert.deepEqual(result.changes, { [path]: expected });
  assert.equal(project.revision, revision);
  assert.deepEqual(project.files, files);
  assert.equal(calls.length, 1);
  const tools = calls[0].tools.map(t => t.function.name);
  assert.ok(tools.includes("replace_selection") && !tools.includes("propose_files"));
  const { selection } = JSON.parse(calls[0].messages.at(-1).content);
  assert.equal(selection.selected, "badge");
  assert.equal(selection.line, 2);
  assert.equal(selection.before, "😀 badge\r\n");
  assert.equal(selection.after, "\r\nkeep");
  assert.doesNotMatch(JSON.stringify(calls), /other-user-source|fixture-only-editor/);
  await other.call(run + "/approve", "POST", {}, 404);
  await owner.call(run + "/approve", "POST");
  const approved = await owner.call(url);
  assert.equal(approved.project.revision, revision + 1);
  assert.deepEqual(approved.project.files, { ...files, [path]: expected });
  await owner.call(url + "/runs", "POST", submit, 409);
  await owner.call(run + "/undo", "POST");
  assert.deepEqual((await owner.call(url)).project.files, files);
});

test("Editor approvals apply only selected paths and undo restores the private checkpoint once", async (t) => {
  const files = { "index.html": "<h1>original-before-edit</h1>", "a.css": "body{}" };
  const { owner, other, url, revision, execute } = await editorFixture(t, files);
  const changes = { "index.html": "<h1>New</h1>", "new.txt": "New note" };
  const offered = { ...changes, "a.css": "body{color:red}" };
  const { run, result } = await execute({}, ["propose_files", {
    summary: "Update three files",
    files: Object.entries(offered).map(([name, content]) => ({ name, content })),
  }]);
  assert.deepEqual(result.changes, offered);
  const selected = Object.keys(changes);
  for (const paths of [[], null, "new.txt", ["new.txt", "new.txt"], ["unknown.js"], ["constructor"], [...selected, "../path"]])
    await owner.call(run + "/approve", "POST", { paths }, 400);
  const pending = await owner.call(url);
  assert.equal(pending.project.revision, revision);
  assert.deepEqual(pending.project.files, files);
  assert.equal(pending.runs[0].state, "approval");
  await owner.call(run + "/approve", "POST", {
    paths: selected, changes: { "index.html": "client-supplied" },
  });
  const approved = await owner.call(url);
  assert.equal(approved.project.revision, revision + 1);
  assert.deepEqual(approved.project.files, { ...files, ...changes });
  assert.equal(approved.runs[0].state, "completed");
  assert.deepEqual(approved.runs[0].changes, changes);
  assert.ok(approved.runs[0].canUndo);
  assert.doesNotMatch(JSON.stringify(approved), /checkpoint|original-before-edit|client-supplied/);
  await other.call(run + "/undo", "POST", {}, 404);
  await owner.call(run + "/undo", "POST", { checkpoint: { "a.css": "untrusted" } });
  const restored = await owner.call(url);
  assert.equal(restored.project.revision, revision + 2);
  assert.deepEqual(restored.project.files, files);
  assert.ok(!restored.runs[0].canUndo);
  assert.ok(restored.runs[0].events.includes("AI changes undone"));
  await owner.call(run + "/undo", "POST", {}, 409);
  await owner.call(run + "/approve", "POST", {}, 409);
});

test("Editor undo rejects a superseded edit and preserves a later manual save", async (t) => {
  const files = { "index.html": "Original" };
  const { owner, url, revision, execute } = await editorFixture(t, files);
  const propose = content => execute({}, ["propose_files", {
    summary: "Update file", files: [{ name: "index.html", content }],
  }]);
  const first = await propose("First");
  await owner.call(first.run + "/approve", "POST");
  const second = await propose("Second");
  await owner.call(first.run + "/undo", "POST", {}, 409);
  await owner.call(second.run + "/approve", "POST");
  await owner.call(first.run + "/undo", "POST", {}, 409);
  const current = await owner.call(url);
  assert.deepEqual(current.runs.filter(r => r.canUndo).map(r => r.id), [second.result.id]);
  assert.equal(current.project.revision, revision + 2);
  const manual = { "index.html": "Manual edit" };
  await owner.call(url, "PATCH", { revision: current.project.revision, files: manual });
  await owner.call(second.run + "/undo", "POST", {}, 409);
  const saved = await owner.call(url);
  assert.deepEqual(saved.project.files, manual);
  assert.equal(saved.runs.some(run => run.canUndo), false);
  assert.equal(saved.project.revision, revision + 3);
});

test("Editor draft checks return local diagnostics without saving, running AI or crossing users", async (t) => {
  const files = { "index.html": "<h1>Saved</h1>" };
  const { owner, other, url, revision, calls } = await editorFixture(t, files);
  const draft = {
    files: { "index.html": '<a href="missing">Draft</a>', "assets/main.js": "const = ;" },
  };
  await other.call(url + "/check", "POST", draft, 404);
  await owner.call(url + "/check", "POST", { files: { "../outside.js": "x" } }, 400);
  const report = await owner.call(url + "/check", "POST", draft);
  assert.equal(report.ok, false);
  assert.equal(report.checked, 2);
  assert.deepEqual(report.diagnostics.map(d => [d.path, d.code]), [
    ["index.html", "link"], ["assets/main.js", "js"],
  ]);
  assert.equal((await owner.call(url + "/check", "POST", { files })).ok, true);
  assert.equal(calls.length, 0);
  const saved = await owner.call(url);
  assert.equal(saved.project.revision, revision);
  assert.deepEqual(saved.project.files, files);
  assert.deepEqual(saved.runs, []);
});

const audience = { question: "Who can see it?", options: ["Staff", "Members"] };
const ask = (...questions) => ["ask_user", { questions }];

test("A question survives restart and concurrent answers only resume the original selection once", async t => {
  const files = { "index.html": "<h1>Shop</h1>" };
  const { owner, other, request, url, revision, calls, execute, replies, f } = await editorFixture(t, files);
  const attachments = [{ name: "brief.txt", text: "Use green." }];
  const { result, run } = await execute({
    workflow: "inline", target: { path: "index.html", from: 4, to: 8 }, revision, attachments,
  }, ask(audience, { question: "Which title?", options: [] }));
  assert.equal(result.state, "question");
  assert.equal(result.message, "");
  assert.deepEqual(result.changes, {});
  assert.equal(result.questions.length, 2);
  assert.equal(calls.length, 1);
  const { questionId } = result;
  assert.ok(questionId);
  assert(!JSON.stringify(result).includes(attachments[0].text));
  await f.db().run("UPDATE runs SET updated=1 WHERE id=?", result.id);
  f.reopen();
  assert.deepEqual((await owner.call(url)).runs[0], result);
  await owner.call(run + "/execute", "POST", {}, 409);
  await owner.call(run + "/approve", "POST", {}, 409);
  await owner.call(url + "/runs", "POST", request, 409);
  const valid = { questionId, answers: ["Staff", "My school"] };
  await other.call(run + "/answer", "POST", valid, 404);
  await owner.call(run + "/answer", "POST", { ...valid, questionId: "old" }, 409);
  for (const answers of [null, ["x"], [1, "a"], ["a", "  "], ["a", "b", "c"], ["a", "z".repeat(2001)]])
    await owner.call(run + "/answer", "POST", { questionId, answers }, 400);
  await owner.call(run + "/answer", "POST", { ...valid, mode: "learning" }, 400);
  const race = await Promise.all([1, 2].map(() => owner.request(run + "/answer", "POST", valid)));
  assert.deepEqual(race.map(r => r.status).sort(), [200,409]);
  const { id } = await race.find(r => r.ok).json();
  const queued = (await owner.call(url)).runs[0];
  assert.equal(queued.state, "queued");
  assert(!queued.questionId && !queued.questions);
  assert.equal(calls.length, 1);
  replies.push(["replace_selection", { summary: "Edited.", replacement: "My school" }]);
  await owner.call(url + "/runs/" + id + "/execute", "POST");
  const proposal = await owner.call(url);
  assert.equal(proposal.runs[0].state, "approval");
  assert.equal(proposal.runs[0].tokens, 40);
  assert.deepEqual(proposal.project.files, files);
  const supplied = JSON.parse(calls[1].messages.at(-1).content);
  const original = JSON.parse(calls[0].messages.at(-1).content);
  const clarifications = result.questions.map(({question}, i) => ({question, answer: valid.answers[i]}));
  assert.deepEqual(supplied, { ...original, clarifications });
  assert.deepEqual(proposal.runs[0].clarifications, clarifications);
  await owner.call(run + "/approve", "POST");
  assert.equal((await owner.call(url)).project.files["index.html"], "<h1>My school</h1>");
  await execute({ mode: "learning" }, "Read the heading.");
  assert.equal(calls.at(-1).tools, undefined);
  assert.match(calls.at(-1).messages[1].content, /My school/);
});

test("Text-only questions, stop, retry after failure, stale project, changed connection and project deletion", async t => {
  const files = { "index.html": "<p>Before</p>" };
  const { owner, request, url, revision, execute, calls, replies, f } = await editorFixture(t, files);
  const { run, result } = await execute({ mode: "learning" }, JSON.stringify({ ask_user: { questions: [audience] } }));
  assert.equal(result.state, "question");
  assert.equal(calls[0].tools, undefined);
  await owner.call(run + "/answer", "POST", { questionId: result.questionId, answers: ["My class"] });
  replies.push("");
  await owner.call(run + "/execute", "POST");
  assert.equal((await owner.call(url)).runs.at(-1).state, "failed");
  const retry = await owner.call(run + "/retry", "POST", {}, 201);
  replies.push("A hint.");
  await owner.call(url + "/runs/" + retry.id + "/execute", "POST");
  assert.equal(JSON.parse(calls.at(-1).messages.at(-1).content).clarifications[0].answer, "My class");
  const second = await execute({workflow:"plan"}, ask(audience));
  await owner.call(url, "PATCH", { files, revision });
  const stale = { questionId: second.result.questionId, answers: ["Staff"] };
  await owner.call(second.run + "/answer", "POST", stale, 409);
  await owner.call(second.run + "/stop", "POST");
  await owner.call(second.run + "/answer", "POST", stale, 409);
  const third = await execute({}, ask(audience));
  await owner.call("connections/" + request.connectionId, "PUT", {model: "deepseek-chat", revision:1});
  await owner.call(third.run + "/answer", "POST", { ...stale, questionId: third.result.questionId }, 409);
  const invalidated = (await owner.call(url)).runs.at(-1);
  assert.equal(invalidated.state, "failed");
  assert(!invalidated.questions);
  const last = await execute({model:"deepseek-chat"}, ask(audience));
  await owner.call(url, "DELETE");
  await owner.call(last.run + "/answer", "POST", { ...stale, questionId: last.result.questionId }, 404);
  for (const id of [result.id, last.result.id]) {
    const saved = await f.db().one("SELECT question,clarifications,prompt FROM runs WHERE id=?", id);
    assert.equal(saved.question, null);
    assert.equal(saved.clarifications, "[]");
    assert.equal(saved.prompt, "");
  }
});

test("Questions reserve one institutional request, respect policy and release the slot on cancellation", async t => {
  const f = await fixture(t, true), student = f.client();
  await f.sign(student, "clarify@example.test");
  const db = f.db();
  await db.run("UPDATE institutions SET provider=?,models=?,allowance=1 WHERE id='personal'",
    f.upstream.origin + "/v1", '["fixture-model"]');
  const admin = f.client();
  await f.sign(admin, "clarify-admin@example.test");
  await f.grant(admin, "clarify-admin@example.test", "admin");
  await admin.call("admin/provider","PUT",{ provider: f.upstream.origin + "/v1", models:["fixture-model"], apiKey:"fixture-key" });
  const create = async () => "projects/" + (await student.call("projects","POST",{name:"Class",deploy:false},201)).id;
  const url = await create(), other = await create();
  const body = { prompt: "fixture-question", mode: "developer", model: "fixture-model" };
  const begin = async () => {
    const {id} = await student.call(url + "/runs","POST",body,201);
    const run = url + "/runs/" + id;
    await student.call(run + "/execute","POST");
    const r = (await student.call(url)).runs.at(-1);
    assert.equal(r.state,"question");
    return { run, answers: { questionId:r.questionId, answers:["Staff","Heading"] } };
  };
  const first = await begin();
  await student.call(other + "/runs","POST",body,409);
  await student.call(first.run + "/stop","POST");
  const obsolete = await begin();
  await admin.call("admin/provider","PUT",{
    provider: f.upstream.origin + "/v1", models:["fixture-model"], apiKey:"fixture-key",
  });
  await student.call(obsolete.run + "/answer", "POST", obsolete.answers, 409);
  assert.equal((await student.call("overview")).usage.used, 0);
  const {run, answers} = await begin();
  await db.run("UPDATE institutions SET enabled=0");
  await student.call(run + "/answer","POST",answers,403);
  await db.run("UPDATE institutions SET enabled=1,allowance=0");
  await student.call(run + "/answer","POST",answers,409);
  await db.run("UPDATE institutions SET allowance=1");
  await student.call(run + "/answer","POST",answers);
  await student.call(run + "/execute","POST");
  assert.equal((await student.call(url)).runs.at(-1).state,"approval");
  await student.call(run + "/discard","POST");
  assert.equal((await student.call("overview")).usage.used,1);
});

test("A batch ID is single-use across rounds and three answered batches are the limit", async t => {
  const { owner, url, execute, replies } = await editorFixture(t, {"index.html":"<h1>Hi</h1>"});
  const { run, result } = await execute({}, ask(audience));
  const original = {questionId:result.questionId, answers:["Staff"]};
  const seen = new Set();
  for (let i = 1; i <= 3; i++) {
    const item = (await owner.call(url)).runs[0];
    assert.equal(item.state, "question");
    assert(!seen.has(item.questionId));
    seen.add(item.questionId);
    if (i > 1) await owner.call(run + "/answer", "POST", original, 409);
    await owner.call(run + "/answer", "POST", {questionId:item.questionId, answers:["Staff"]});
    replies.push(ask({question:"Next decision " + i + "?", options:[]}));
    await owner.call(run + "/execute","POST");
  }
  const end = (await owner.call(url)).runs[0];
  assert.equal(end.state, "failed");
  assert.equal(end.clarifications.length, 3);
  assert(!end.questions);
  assert.deepEqual(end.changes, {});
});
