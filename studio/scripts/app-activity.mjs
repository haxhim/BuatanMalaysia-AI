// Run on the exported app's host to read the shop and enquiry inbox.
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const db = new DatabaseSync(
  path.join(
    process.env.APP_DATA_DIR || path.join(root, ".app-state"),
    "studio.sqlite",
  ),
  { readOnly: true },
);
try {
  if (process.argv.includes("--schema")) {
    const tables = db
      .prepare(
        "SELECT name,type FROM sqlite_schema WHERE name GLOB 'app_*' AND type IN ('table','view') ORDER BY name",
      )
      .all();
    const collections = db
      .prepare(
        "SELECT collection,count(*) AS rows FROM app_seed_rows WHERE project='application' AND stage='live' GROUP BY collection ORDER BY collection",
      )
      .all();
    const deployed = db
      .prepare(
        "SELECT files FROM deployments WHERE project='application' AND published=1",
      )
      .get();
    let definitions = {};
    try {
      const source = JSON.parse(deployed?.files || "{}")[
        "database/schema.json"
      ];
      const schema = source && JSON.parse(source);
      if (
        schema?.version === 1 &&
        schema.tables &&
        typeof schema.tables === "object"
      )
        definitions = schema.tables;
    } catch {
      // Older installations may have an unrelated JSON document using this filename.
    }
    const projectTables = [];
    if (tables.some((table) => table.name === "app_table_rows")) {
      const countRows = db.prepare(
        "SELECT COUNT(*) AS n FROM app_table_rows WHERE project='application' AND stage='live' AND table_name=?",
      );
      for (const [name, definition] of Object.entries(definitions))
        projectTables.push({
          name,
          ...definition,
          rows: countRows.get(name).n,
        });
    }
    console.log(
      JSON.stringify({ tables, collections, projectTables }, null, 2),
    );
  } else {
    const scope = " WHERE project='application' AND stage='live'";
    const counts = db
      .prepare(
        "SELECT COUNT(*) AS total, COUNT(p.member) AS presets FROM app_members m LEFT JOIN app_project_presets p ON p.project=m.project AND p.stage=m.stage AND p.member=m.id WHERE m.project='application' AND m.stage='live' AND m.deleted=0",
      )
      .get();
    const members = counts.total - counts.presets;
    const orders = db
      .prepare(
        "SELECT id,name,email,address,total,method,status,items,created FROM app_orders" +
          scope +
          " ORDER BY created DESC LIMIT 100",
      )
      .all()
      .map((o) => ({ ...o, items: JSON.parse(o.items) }));
    const enquiries = db
      .prepare(
        "SELECT id,name,email,topic,message,created FROM app_enquiries" +
          scope +
          " ORDER BY created DESC LIMIT 100",
      )
      .all();
    console.log(
      JSON.stringify(
        { members, presetMembers: counts.presets, orders, enquiries },
        null,
        2,
      ),
    );
  }
} finally {
  db.close();
}
