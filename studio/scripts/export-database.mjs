import { DatabaseSync } from "node:sqlite";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// Materialize only the supplied source into a fresh database from the clean build kit.
export async function prepareStarterDatabase(clean, sql) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "buatan-db-export-"));
  const file = path.join(dir, "starter.sqlite");
  try {
    await writeFile(file, clean, { mode: 0o600 });
    const db = new DatabaseSync(file);
    try {
      db.exec(sql);
    } finally {
      db.close();
    }
    return new Uint8Array(await readFile(file));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
