import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { poolFor } from "./database.mjs";
import { register, rollback } from "./registry.mjs";
import { synchronize, verify } from "./dokploy.mjs";
import { required } from "./contract.mjs";
import { boundedBytes } from "../server/binary-body.js";

async function platform(method, body) {
  const reply = await fetch(
    "https://platform.buma-ai.com/api/deployment/worker/" + method,
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(60000),
      headers: {
        authorization: "Bearer " + required("DEPLOY_WORKER_TOKEN", 32),
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  if (!reply.ok) throw new Error("Deployment queue unavailable");
  const bytes = await boundedBytes(
    reply,
    25 * 1024 * 1024,
    "Oversized response",
    "Empty response",
  );
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Claim only while elected. Keep one route writer even during rolling updates.
export async function runOnce(
  pool,
  master,
  { queue = platform, sync = synchronize, probe = verify } = {},
) {
  const { job } = await queue("claim", {});
  if (!job) return false;
  if (typeof job.lease !== "string" || !job.lease || typeof job.id !== "string")
    throw new Error("Invalid claim");
  const result = { id: job.id, lease: job.lease, ok: false };
  let change;
  try {
    change = await register(pool, job, master);
    const target = await sync(pool, job, master);
    if (change.site) await probe(change.site);
    if (target?.dokployProject) {
      result.dokployProject = target.dokployProject;
      result.dokployService = target.dokployService;
    }
    result.ok = true;
  } catch (error) {
    if (change?.site) {
      await rollback(pool, change);
      await sync(pool, job, master).catch(() => {});
    }
    result.error = "Deployment could not be verified.";
    console.error("Release failed", error.code || error.name);
  }
  // If delivery fails, leave the lease to expire. Reconciliation is idempotent.
  await queue("result", result);
  return true;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const pool = poolFor("buma_control"),
    master = required("HOST_KEY", 32);
  for (const name of [
    "BUMA_TENANT_KEY",
    "DOKPLOY_ENVIRONMENT_ID",
    "DOKPLOY_API_KEY",
    "DEPLOY_WORKER_TOKEN",
  ])
    required(name);
  const leader = await pool.connect();
  leader.on("error", () => process.exit(1));
  const {
    rows: [{ won }],
  } = await leader.query("SELECT pg_try_advisory_lock(671784310183) AS won");
  if (!won) process.exit(1);
  let stop = false;
  process.on("SIGTERM", () => {
    stop = true;
  });
  while (!stop) {
    try {
      if (await runOnce(pool, master)) continue;
      await delay(4000);
    } catch {
      console.error("Cannot reach the deployment service. Retrying.");
      await delay(15000);
    }
  }
  leader.release(true);
  await pool.end();
}
