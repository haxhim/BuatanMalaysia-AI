import { DatabaseSync } from "node:sqlite";
import { prepareDatabase } from "../server/local-db.mjs";
import { check, dbOps } from "../server/core.js";
import { assetStatements } from "../server/project-media.js";
import { derive } from "./contract.mjs";
import { hostedMenu, qrSchema } from "./qrmenu.mjs";

// All identifiers below are fixed by the trusted host, never read from a project.
// The in-memory projection preserves SQLite behaviour (triggers, changes(), JSON,
// session checks) while the selected Postgres store owns the durable rows.
const collections = [
  "app_members",
  "app_project_presets",
  "app_visitors",
  "app_records",
  "app_reservations",
  "app_orders",
  "app_enquiries",
  "app_billing",
  "app_seed_overrides",
  "app_table_rows",
  "throttles",
  "host_votes",
  "qr_carts",
  "qr_orders",
  "qr_events",
];

async function hostedPoll(ctx, action, body, visitor) {
  const raw = ctx.files["data/poll.json"];
  check(raw, 404, "No poll is configured.");
  const options = JSON.parse(raw);
  check(
    Array.isArray(options) &&
      options.length >= 2 &&
      options.length <= 12 &&
      options.every(
        (x) => typeof x === "string" && /^[a-z0-9_-]{1,32}$/.test(x),
      ) &&
      new Set(options).size === options.length,
    422,
    "Invalid poll.",
  );
  if (action === "poll.vote") {
    check(
      options.includes(body.choice),
      422,
      "Choose one of the poll options.",
    );
    await ctx.db.run(
      `INSERT INTO host_votes(visitor,choice) VALUES(?,?)
      ON CONFLICT(visitor) DO UPDATE SET choice=excluded.choice`,
      visitor,
      body.choice,
    );
  }
  const counts = await ctx.db.all(
    "SELECT choice, count(*) n FROM host_votes GROUP BY choice",
  );
  const mine = await ctx.db.one(
    "SELECT choice FROM host_votes WHERE visitor=?",
    visitor,
  );
  return {
    choice: options.includes(mine?.choice) ? mine.choice : null,
    totals: Object.fromEntries(
      options.map((k) => [k, counts.find((x) => x.choice === k)?.n || 0]),
    ),
  };
}

export async function loadApp(c, site, secret) {
  const sqlite = new DatabaseSync(":memory:");
  try {
    const DB = prepareDatabase(sqlite),
      db = dbOps(DB);
    const {
      rows: [snapshot],
    } = await c.query("SELECT source FROM buma_host.sites WHERE id=$1", [
      site.id,
    ]);
    const { files, assets } = snapshot.source;
    const source = JSON.stringify(files),
      now = Date.now();
    await db.batch([
      [
        "INSERT INTO institutions(id,name) VALUES('personal','Hosted workspace')",
      ],
      [
        "INSERT INTO users(id,name,institution,role,created) VALUES('host','App host','personal','admin',?)",
        now,
      ],
      [
        "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('application','host',?,'',?,?,?)",
        site.name,
        site.template,
        source,
        now,
      ],
      [
        "INSERT INTO deployments(project,id,files,revision,updated) VALUES('application','app',?,?,?)",
        source,
        site.revision,
        now,
      ],
      ...Object.entries(assets).flatMap(([hash, b64]) =>
        assetStatements(hash, Buffer.from(b64, "base64")),
      ),
    ]);
    sqlite.exec(qrSchema);
    sqlite.exec(`CREATE TABLE host_votes(visitor TEXT PRIMARY KEY,choice TEXT NOT NULL);
      CREATE TEMP TABLE modified(collection TEXT, n INTEGER, PRIMARY KEY(collection,n));`);
    const { rows } = await c.query(
      `SELECT collection,row_num,contents FROM buma_host.app_rows
      WHERE site_id=$1 AND owner_id=$2 AND project_id=$3 ORDER BY row_num`,
      [site.id, site.owner_id, site.project_id],
    );
    const readers = new Map();
    for (const table of collections) {
      const columns = sqlite
        .prepare(`PRAGMA table_info(${table})`)
        .all()
        .map((col) => col.name);
      const insert =
        sqlite.prepare(`INSERT INTO ${table}(rowid,${columns.map((name) => '"' + name + '"').join(",")})
        VALUES(?,${columns.map(() => "?").join(",")})`);
      for (const row of rows) {
        if (row.collection === table)
          insert.run(
            Number(row.row_num),
            ...columns.map((col) => row.contents[col]),
          );
      }
      readers.set(
        table,
        sqlite.prepare(`SELECT * FROM ${table} WHERE rowid=?`),
      );
      for (const action of ["INSERT", "UPDATE", "DELETE"]) {
        const scope = action === "DELETE" ? "OLD" : "NEW";
        sqlite.exec(`CREATE TEMP TRIGGER track_${table}_${action} AFTER ${action} ON ${table}
          BEGIN INSERT INTO modified VALUES ('${table}',${scope}.rowid)
            ON CONFLICT(collection,n) DO NOTHING; END;`);
      }
    }
    return {
      env: {
        DB,
        hostedPoll,
        hostedMenu,
        STUDIO_SECRET: derive(secret, "app:" + site.id),
      },
      files,
      close: () => sqlite.close(),
      async flush(client) {
        const touched = sqlite.prepare("SELECT * FROM modified").all();
        if (!touched.length) return false;
        const changes = touched.map(({ collection, n }) => ({
          collection,
          n,
          value: readers.get(collection).get(n) ?? null,
        }));
        const args = [
          site.id,
          site.owner_id,
          site.project_id,
          JSON.stringify(changes),
        ];
        await client.query(
          `WITH changes AS (
          SELECT * FROM jsonb_to_recordset($4::jsonb) AS x(collection text,n bigint,value jsonb)
        ), removed AS (
          DELETE FROM buma_host.app_rows a USING changes b
          WHERE a.site_id=$1 AND a.owner_id=$2 AND a.project_id=$3 AND a.collection=b.collection
            AND a.row_num=b.n AND b.value IS NULL
        ) INSERT INTO buma_host.app_rows(site_id,owner_id,project_id,collection,row_num,contents)
          SELECT $1,$2,$3,collection,n,value FROM changes WHERE value IS NOT NULL
          ON CONFLICT (site_id,collection,row_num) DO UPDATE SET contents=excluded.contents`,
          args,
        );
        await client.query(
          "UPDATE buma_host.sites SET version=version+1 WHERE id=$1",
          [site.id],
        );
        sqlite.exec("DELETE FROM modified");
        return true;
      },
    };
  } catch (e) {
    sqlite.close();
    throw e;
  }
}
