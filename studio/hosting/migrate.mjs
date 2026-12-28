import pg from "pg";
import { readFile } from "node:fs/promises";
import { connection } from "./database.mjs";
import { required } from "./contract.mjs";

const db = new pg.Client(connection(process.env.PGADMIN || "postgres"));
await db.connect();
try {
  await db.query("BEGIN");
  for (const [role, variable] of [
    ["buma_control", "CONTROL_PASSWORD"],
    ["buma_runtime", "RUNTIME_PASSWORD"],
  ]) {
    const password = required(variable, 32);
    if (!/^[\w-]{32,128}$/.test(password))
      throw new Error("Invalid " + variable + " format");
    const found = await db.query("SELECT 1 FROM pg_roles WHERE rolname=$1", [
      role,
    ]);
    if (!found.rowCount)
      await db.query(
        "CREATE ROLE " +
          role +
          " LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE",
      );
    const safe = await db.query(
      "SELECT 1 FROM pg_roles WHERE rolname=$1 AND rolcanlogin AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)",
      [role],
    );
    if (!safe.rowCount) throw new Error("Overprivileged role");
    await db.query(
      "ALTER ROLE " + role + " PASSWORD " + pg.escapeLiteral(password),
    );
  }
  await db.query(
    await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
  );
  await db.query("COMMIT");
  console.log("Private Buma schema installed");
} catch (error) {
  await db.query("ROLLBACK").catch(() => {});
  console.error("Database setup failed", error.code || "configuration");
  process.exitCode = 1;
} finally {
  await db.end();
}
