import { setTimeout as delay } from "node:timers/promises";
import pg from "pg";
import { derive, digest } from "./contract.mjs";
import { poolFor } from "./database.mjs";
import { install } from "./migrate.mjs";

export const serviceFor = (job) => "dedicated-" + digest(job.id).slice(0, 30);
export function privateIdentity(job, master) {
  const binding = digest(JSON.stringify([job.id, job.ownerId, job.projectId]));
  const password = (role) => derive(master, "postgres:" + binding + ":" + role);
  return {
    binding,
    host: "db-" + serviceFor(job),
    admin: password("bootstrap"),
    control: password("control"),
    runtime: password("runtime"),
  };
}

// The worker and private Postgres services share the provisioning network.
// The app only joins its local database network and the HTTP proxy network.
export async function openPrivate(job, master, initialized, options = {}) {
  const identity = privateIdentity(job, master);
  const config = {
    host: identity.host,
    database: "postgres",
    port: 5432,
    connectionTimeoutMillis: 2500,
    statement_timeout: 20000,
    idle_in_transaction_session_timeout: 30000,
    max: 2,
    ...options,
  };
  const control = {
    ...config,
    user: "buma_control",
    password: identity.control,
  };
  const login = initialized
    ? control
    : { ...config, user: "postgres", password: identity.admin };
  const until = Date.now() + 120000;
  for (;;) {
    const client = new pg.Client(login);
    try {
      await client.connect();
    } catch (err) {
      await client.end().catch(() => {});
      if (
        Date.now() >= until ||
        !(
          [
            "ENOTFOUND",
            "EAI_AGAIN",
            "ECONNREFUSED",
            "ECONNRESET",
            "ETIMEDOUT",
            "57P03",
            "EHOSTUNREACH",
            "ENETUNREACH",
          ].includes(err.code) || err.message === "timeout expired"
        )
      )
        throw err;
      await delay(1500);
      continue;
    }
    try {
      // Never initialize a replacement volume after a successful first
      // binding. Missing, empty and misrouted databases fail closed.
      if (!initialized)
        await install(client, identity, { ...job, binding: identity.binding });
      const match = await client.query(
        "SELECT 1 FROM buma_host.storage WHERE kind='docker' AND binding=$1",
        [identity.binding],
      );
      if (match.rowCount !== 1) throw new Error("Private storage mismatch");
    } finally {
      await client.end();
    }
    return poolFor("buma_control", control);
  }
}
