import { DatabaseSync } from "node:sqlite";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  existsSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
export const root = fileURLToPath(new URL("../", import.meta.url));
export function localDatabase(folder) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const sqlite = new DatabaseSync(path.join(folder, "studio.sqlite"));
  const DB = prepareDatabase(sqlite);
  const file = path.join(folder, "provider-encryption.key");
  if (!existsSync(file)) {
    try {
      writeFileSync(file, randomBytes(32).toString("hex"), {
        mode: 0o600,
        flag: "wx",
      });
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
  }
  sqlite
    .prepare(
      "INSERT OR IGNORE INTO institutions(id,name,provider,models) VALUES('personal','Independent workspace',?,?)",
    )
    .run(
      process.env.AI_BASE_URL || "https://api.openai.com/v1",
      JSON.stringify(
        (process.env.AI_MODELS || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );
  return {
    DB,
    STUDIO_SECRET: process.env.STUDIO_SECRET || readFileSync(file, "utf8"),
    close: () => sqlite.close(),
  };
}

// Hosted applications reuse the exact schema and query adapter in memory.
// Only a desktop workspace provisions local credentials or AI connections.
export function prepareDatabase(sqlite) {
  sqlite.exec(
    "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS _migrations(name TEXT PRIMARY KEY)",
  );
  for (const n of readdirSync(path.join(root, "drizzle"))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (sqlite.prepare("SELECT name FROM _migrations WHERE name=?").get(n))
      continue;
    sqlite.exec("BEGIN IMMEDIATE");
    try {
      if (!sqlite.prepare("SELECT name FROM _migrations WHERE name=?").get(n)) {
        sqlite.exec(readFileSync(path.join(root, "drizzle", n), "utf8"));
        sqlite.prepare("INSERT INTO _migrations VALUES(?)").run(n);
      }
      sqlite.exec("COMMIT");
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  }
  const DB = {
    prepare(sql) {
      return {
        bind(...args) {
          args = args.map((arg) => arg instanceof ArrayBuffer ? new Uint8Array(arg) : arg);
          const stmt = sqlite.prepare(sql);
          return {
            first: () => stmt.get(...args) || null,
            all: () => ({ results: stmt.all(...args) }),
            run: () => ({ meta: { changes: stmt.run(...args).changes } }),
          };
        },
      };
    },
    batch(stmts) {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const out = stmts.map((s) => s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
  return DB;
}
