import { DatabaseSync } from "node:sqlite";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { templatesFor } from "../shared/templates.js";

// Only canonical template sources enter this database. A build never opens the Studio's runtime database.
export async function buildStarterDatabases(migrations) {
  const scratch = await mkdtemp(path.join(os.tmpdir(), "buatan-starters-"));
  const files = {};
  try {
    for (const language of ["en", "ms"]) {
      for (const [key, template] of Object.entries(templatesFor(language))) {
        const name = key + "-" + language + ".sqlite";
        const file = path.join(scratch, name);
        const db = new DatabaseSync(file);
        try {
          db.exec(
            "PRAGMA foreign_keys=ON; BEGIN; CREATE TABLE _migrations(name TEXT PRIMARY KEY)",
          );
          for (const [migration, sql] of migrations) {
            db.exec(sql);
            db.prepare("INSERT INTO _migrations VALUES(?)").run(migration);
          }
          db.exec(
            "INSERT INTO institutions(id,name) VALUES('personal','Independent workspace'); INSERT INTO users(id,name,institution,role,created) VALUES('host','App host','personal','admin',0)",
          );
          const source = JSON.stringify(template.files);
          db.prepare(
            "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('application','host',?,?,?,?,0)",
          ).run(template.name, template.description, key, source);
          db.prepare(
            "INSERT INTO deployments(project,id,files,revision,updated) VALUES('application','app',?,1,0)",
          ).run(source);
          db.exec("COMMIT");
        } finally {
          db.close();
        }
        files["starters/" + name] = new Uint8Array(await readFile(file));
      }
    }
    return files;
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
