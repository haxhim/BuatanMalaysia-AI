// Run after npm run build:local. No public listeners or external services.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { request } from "node:https";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { unzipSync } from "fflate";
import { dockerPreset } from "../server/automation-docker.js";
import { starters } from "../client/automation/flow.js";

const cwd = mkdtempSync(join(tmpdir(), "buma-docker-test-"));
const ctx = { env: { loadAutomationKit: () => readFileSync("public/automation/docker.zip") } };
const preset = await dockerPreset(ctx, starters((t) => t)[2].flow);
const files = unzipSync(new Uint8Array(await preset.arrayBuffer()));
const env = {
  ...process.env,
  COMPOSE_PROJECT_NAME: "buma-test-" + randomUUID().slice(0, 8),
  BUMA_PORT: "0",
  BUMA_DOMAIN: "localhost",
  BUMA_HTTPS_PORT: "127.0.0.1:0",
  BUMA_HTTP_PORT: "127.0.0.1:0",
};
const compose = (...args) =>
  execFileSync("docker", ["compose", "-f", "compose.yaml", "-f", "compose.live.yaml", ...args], {
    cwd,
    env,
    encoding: "utf8",
    timeout: 120000,
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
const cli = (...args) => compose("exec", "-T", "automation", "node", "runner.mjs", ...args);
try {
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(cwd, name), bytes);
  compose("up", "-d", "--build", "--wait", "--wait-timeout", "45");
  const port = Number(compose("port", "gateway", "443").split(":").at(-1));
  const token = cli("token");
  assert(token.length >= 40);
  let ca;
  for (let i = 0; i < 12; i++) {
    try {
      ca = compose("exec", "-T", "gateway", "cat", "/data/caddy/pki/authorities/local/root.crt");
      if (ca) break;
    } catch {
      await delay(400);
    }
  }
  assert(ca);
  function webhook(path, key) {
    return new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: "127.0.0.1",
          servername: "localhost",
          port,
          path,
          method: "POST",
          ca,
          headers: {
            host: "localhost",
            "content-type": "application/json",
            "idempotency-key": "event-1",
            authorization: "Bearer " + key,
          },
        },
        (response) => {
          let text = "";
          response.setEncoding("utf8");
          response.on("data", (chunk) => (text += chunk));
          response.on("end", () => resolve({ status: response.statusCode, text }));
        },
      );
      req.on("error", reject);
      req.setTimeout(12000, () => req.destroy(new Error("Webhook timeout")));
      req.end(JSON.stringify({ name: "Customer", total: "725.50" }));
    });
  }
  assert.equal((await webhook("/history", token)).status, 404);
  assert.equal((await webhook("/health", token)).status, 404);
  assert.equal((await webhook("/hook", "wrong")).status, 401);
  const received = await webhook("/hook", token);
  assert.equal(received.status, 200);
  assert.deepEqual(JSON.parse(received.text), { id: "event-1", status: "success" });
  assert(JSON.parse((await webhook("/hook", token)).text).duplicate);
  const results = JSON.parse(cli("history"));
  assert.equal(results.length, 1);
  assert.match(results[0].output, /725\.50/);
  compose("up", "-d", "--force-recreate", "--wait", "--wait-timeout", "45");
  assert.deepEqual(JSON.parse(cli("history")), results);
  assert(cli("token") === token);
  assert.equal(JSON.parse(cli("pause")).paused, true);
  assert.equal(JSON.parse(cli("resume")).paused, false);
  assert(cli("rotate-token") !== token);
  console.log(
    "Docker preset passed HTTPS, authentication, private history, replay, token rotation and persistent restart checks.",
  );
} finally {
  try {
    compose("down", "--volumes", "--rmi", "local");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
