import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { poolFor } from "./database.mjs";
import { register, rollback } from "./registry.mjs";
import { synchronize, verify } from "./dokploy.mjs";
import { required, checkJob } from "./contract.mjs";
import {
  openPrivate,
  privateIdentity,
  serviceFor,
} from "./private-database.mjs";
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
        "x-buma-storage": "private-postgres-v1",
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
  {
    queue = platform,
    sync = synchronize,
    probe = verify,
    connectPrivate = openPrivate,
  } = {},
) {
  const { job } = await queue("claim", {});
  if (!job) return false;
  if (typeof job.lease !== "string" || !job.lease || typeof job.id !== "string")
    throw new Error("Invalid claim");
  const result = { id: job.id, lease: job.lease, ok: false };
  let change,
    target,
    privatePool,
    stopOnFailure = false;
  try {
    checkJob(job);
    if (job.mode === "docker") {
      const service = serviceFor(job);
      const { binding } = privateIdentity(job, master);
      const {
        rows: [previous],
      } = await pool.query(
        "SELECT private_binding,private_ready,applied FROM buma_host.services WHERE service=$1",
        [service],
      );
      if (previous && previous.private_binding !== binding)
        throw new Error("Private deployment identity mismatch");
      if (job.action === "publish") {
        stopOnFailure = !previous?.applied || previous.applied === "off";
        target = await sync(pool, job, master);
        privatePool = await connectPrivate(
          job,
          master,
          Boolean(previous?.private_ready),
        );
        if (!previous?.private_ready) {
          const updated = await pool.query(
            "UPDATE buma_host.services SET private_ready=true WHERE service=$1 AND private_binding=$2",
            [service, binding],
          );
          if (updated.rowCount !== 1)
            throw new Error("Missing dedicated service");
        }
        change = await register(privatePool, job, master);
        stopOnFailure = !change.old?.active;
      } else {
        if (previous?.private_ready && previous.applied !== "off") {
          privatePool = await connectPrivate(job, master, true);
          await register(privatePool, job, master);
          await privatePool.end();
          privatePool = null;
        }
        await sync(pool, job, master);
      }
    } else {
      change = await register(pool, job, master);
      target = await sync(pool, job, master);
    }
    if (change?.site) await probe(change.site);
    if (target?.dokployProject) {
      result.dokployProject = target.dokployProject;
      result.dokployService = target.dokployService;
    }
    result.ok = true;
  } catch (error) {
    if (change?.site) await rollback(privatePool || pool, change);
    if (stopOnFailure) {
      await sync(pool, { ...job, action: "remove" }, master);
    } else if (change?.site && job.mode === "serverless") {
      await sync(pool, job, master);
    }
    result.error = "Deployment could not be verified.";
    console.error("Release failed", error.code || error.name);
  } finally {
    if (privatePool) await privatePool.end();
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
  const preflight = await leader.query(
    "SELECT 1 FROM buma_host.storage WHERE kind='serverless' AND binding='shared' AND NOT EXISTS (SELECT 1 FROM buma_host.sites WHERE mode='docker')",
  );
  if (preflight.rowCount !== 1)
    throw new Error("Hosting storage preflight failed");
  let connected = false;
  let stop = false;
  process.on("SIGTERM", () => {
    stop = true;
  });
  while (!stop) {
    try {
      const claimed = await runOnce(pool, master);
      if (!connected)
        console.log(
          "MP01 worker connected. Serverless uses Supabase. Docker uses private Postgres v1.",
        );
      connected = true;
      if (claimed) continue;
      await delay(4000);
    } catch {
      console.error("Cannot reach the deployment service. Retrying.");
      await delay(15000);
    }
  }
  leader.release(true);
  await pool.end();
}
