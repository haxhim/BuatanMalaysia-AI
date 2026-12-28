import pg from "pg";
import { required } from "./contract.mjs";

export function connection(user) {
  return {
    host: process.env.PGHOST || "buma-supabase-db",
    database: process.env.PGDATABASE || "postgres",
    port: Number(process.env.PGPORT || 5432),
    user,
    password: required(
      user === "buma_runtime"
        ? "RUNTIME_PASSWORD"
        : user === "buma_control"
          ? "CONTROL_PASSWORD"
          : "POSTGRES_PASSWORD",
      32,
    ),
    connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
    idle_in_transaction_session_timeout: 30000,
    max: 6,
  };
}
export function poolFor(user, config = connection(user)) {
  const pool = new pg.Pool(config);
  pool.on("error", () => console.error("Hosting database connection lost"));
  return pool;
}
export async function transaction(pool, label, fn) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    // Serialize the app's mutations across processes, cold starts and republishing.
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      label,
    ]);
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (error) {
    await c.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    c.release();
  }
}
