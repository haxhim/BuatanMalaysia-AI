import pg from "pg";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { connection } from "./database.mjs";
import { required } from "./contract.mjs";

// Called by the migration container for Serverless and by the elected worker
// on each new private store. A database can never change its identity here.
export async function install(db, passwords, target = null) {
  const kind = target ? "docker" : "serverless";
  const binding = target?.binding || "shared";
  await db.query("BEGIN");
  try {
    for (const [role, password] of [
      ["buma_control", passwords.control],
      ["buma_runtime", passwords.runtime],
    ]) {
      if (typeof password !== "string" || !/^[\w-]{32,128}$/.test(password))
        throw new Error("Invalid database password format");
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
    await db.query(
      "INSERT INTO buma_host.storage(kind,binding) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [kind, binding],
    );
    const match = await db.query(
      "SELECT 1 FROM buma_host.storage WHERE kind=$1 AND binding=$2",
      [kind, binding],
    );
    if (match.rowCount !== 1) throw new Error("Unexpected hosting database");
    const rule = target
      ? "mode='docker' AND id=" +
        pg.escapeLiteral(target.id) +
        " AND owner_id=" +
        pg.escapeLiteral(target.ownerId) +
        " AND project_id=" +
        pg.escapeLiteral(target.projectId)
      : "mode='serverless'";
    // A legacy Docker row in Supabase aborts this whole transaction. Never
    // replace an existing customer's data with an empty database.
    await db.query(
      "ALTER TABLE buma_host.sites DROP CONSTRAINT IF EXISTS buma_storage_scope, ADD CONSTRAINT buma_storage_scope CHECK (" +
        rule +
        ")",
    );
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const db = new pg.Client(connection(process.env.PGADMIN || "postgres"));
  try {
    await db.connect();
    await install(db, {
      control: required("CONTROL_PASSWORD", 32),
      runtime: required("RUNTIME_PASSWORD", 32),
    });
    console.log("Serverless Supabase schema installed. Docker rows excluded.");
  } catch (error) {
    console.error(
      "Database setup failed",
      error.constraint === "buma_storage_scope"
        ? "Existing Docker data requires migration"
        : error.code || "configuration",
    );
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
