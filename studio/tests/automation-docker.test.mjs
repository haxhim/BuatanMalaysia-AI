import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { unzipSync, strFromU8 } from "fflate";
import { starters } from "../client/automation/flow.js";
import { dockerPreset } from "../server/automation-docker.js";

const ctx = {
  language: "ms",
  env: { loadAutomationKit: () => readFileSync("public/automation/docker.zip") },
};
const examples = starters((t) => t);
async function unpack(flow) {
  const response = await dockerPreset(ctx, flow);
  assert.match(response.headers.get("cache-control"), /no-store/);
  return unzipSync(new Uint8Array(await response.arrayBuffer()));
}
async function installation(t, flow, provider) {
  const dir = mkdtempSync(join(tmpdir(), "buma-standalone-"));
  const env = {
    ...process.env,
    BUMA_STATE: join(dir, "state"),
    BUMA_LISTEN_PORT: "0",
    BUMA_BIND: "127.0.0.1",
    BUMA_AI_FILE: "",
  };
  let child, port;
  const stop = async () => {
    if (!child || child.exitCode !== null || child.signalCode) return;
    const done = once(child, "exit");
    child.kill("SIGTERM");
    await done;
  };
  t.after(async () => {
    await stop();
    rmSync(dir, { recursive: true, force: true });
  });
  for (const [name, bytes] of Object.entries(await unpack(flow))) writeFileSync(join(dir, name), bytes);
  if (provider) {
    env.BUMA_AI_FILE = join(dir, "provider.json");
    writeFileSync(env.BUMA_AI_FILE, JSON.stringify(provider), { mode: 0o600 });
  }
  const cli = (...args) =>
    execFileSync(process.execPath, ["runner.mjs", ...args], {
      cwd: dir,
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  const start = async () => {
    child = spawn(process.execPath, ["runner.mjs"], {
      cwd: dir,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const ready = await Promise.race([
      once(child.stdout, "data").then(([bytes]) => JSON.parse(bytes.toString().split("\n")[0])),
      once(child, "exit").then(() => {
        throw Error("Runner exited before it was ready");
      }),
    ]);
    port = ready.port;
    assert(ready.ready);
  };
  const post = async (data, key, token) =>
    fetch("http://127.0.0.1:" + port + "/hook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": key,
        authorization: "Bearer " + token,
      },
      body: JSON.stringify(data),
    });
  return { start, stop, cli, post, dir, state: env.BUMA_STATE };
}

test("Docker export strips owner, customer and project bindings and includes data only", async () => {
  const input = structuredClone(examples[1].flow);
  Object.assign(input, {
    id: "private",
    owner: "person",
    connectionId: "sensitive",
    apiKey: "do-not-export",
    input: "private test",
  });
  input.nodes[0].config.projectId = "private-project";
  const files = await unpack(input);
  const serialized = strFromU8(files["workflow.json"]);
  assert.doesNotMatch(serialized, /private|sensitive|do-not-export/);
  assert.equal(JSON.parse(serialized).workflow.nodes[0].config.projectId, "");
  assert.equal(input.nodes[0].config.projectId, "private-project");
  assert.equal(Object.keys(files).length, 11);
  assert.equal(files["provider.json"], undefined);
  assert(!strFromU8(files["runner.mjs"]).includes("ai_connections"));
  await assert.rejects(() => unpack({ ...input, edges: [] }), /Connect every/);
  await assert.rejects(
    () => unpack({ ...input, nodes: [...input.nodes, { id: "exec", type: "shell", config: {} }] }),
    /Check/,
  );
});

test("A standalone schedule coalesces missed intervals and saves its results across restarts", async (t) => {
  const host = await installation(t, examples[3].flow);
  assert.equal(JSON.parse(host.cli("check")).trigger, "schedule");
  await host.start();
  await host.stop();
  const db = new DatabaseSync(join(host.state, "runner.sqlite"));
  db.prepare("UPDATE settings SET value='1' WHERE key='due'").run();
  db.close();
  await host.start();
  const results = JSON.parse(host.cli("history"));
  assert.equal(results.length, 1);
  assert.equal(results[0].status, "success");
  assert.equal(JSON.parse(host.cli("pause")).paused, true);
  await host.stop();
  await host.start();
  assert.deepEqual(JSON.parse(host.cli("history")), results);
  assert.equal(JSON.parse(host.cli("status")).paused, true);
  assert.equal(JSON.parse(host.cli("resume")).paused, false);
});

test("Standalone AI needs explicit host approval, deduplicates events and pauses on provider failure", async (t) => {
  let calls = 0;
  const provider = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    calls++;
    assert.equal(req.headers.authorization, "Bearer test-fixture-only");
    assert.match(body, /Fridays/);
    assert.match(body, /Bahasa Melayu/);
    res.writeHead(calls > 1 ? 500 : 200, { "content-type": "application/json" });
    res.end(JSON.stringify({ choices: [{ message: { content: "Example response" } }] }));
  }).listen(0, "127.0.0.1");
  await once(provider, "listening");
  t.after(() => provider.close());
  const host = await installation(t, examples[1].flow, {
    endpoint: "http://127.0.0.1:" + provider.address().port + "/v1/chat/completions",
    model: "test",
    apiKey: "test-fixture-only",
  });
  await host.start();
  const token = host.cli("token");
  const send = (id) => host.post({ message: "Open on Fridays?" }, id, token);
  assert.equal((await send("a")).status, 503);
  assert.equal(calls, 0);
  assert.equal(JSON.parse(host.cli("approve-ai")).requiresAIApproval, false);
  assert.equal((await send("a")).status, 200);
  assert.equal((await (await send("a")).json()).duplicate, true);
  assert.equal(calls, 1);
  assert.equal(JSON.parse(host.cli("history"))[0].output, "Example response");
  await host.stop();
  await host.start();
  assert.equal((await send("b")).status, 502);
  assert.equal((await send("c")).status, 503);
  assert.equal(calls, 2);
  assert.equal(JSON.parse(host.cli("status")).paused, true);
  assert.equal(JSON.parse(host.cli("revoke-ai")).requiresAIApproval, true);
});
