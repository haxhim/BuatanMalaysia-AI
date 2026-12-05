// Host included in exported applications. Editable files never execute on the server.
import http from "node:http";
import path from "node:path";
import {
  readFile,
  readdir,
  mkdir,
  mkdtemp,
  copyFile,
  link,
  rm,
  access,
} from "node:fs/promises";
import { isArtworkPath } from "../public/app-files.js";
import { localDatabase, root } from "../server/local-db.mjs";
import { check, dbOps, safeFiles, protect } from "../server/core.js";
import { guardSchemaChange } from "../server/project-tables.js";
import { validateApp } from "../server/app-data.js";
import { deploymentPagePath, publishedApp } from "../server/deployment.js";
import { validProjectPath, assetType } from "../shared/project-paths.js";
import { storeAsset } from "../server/project-media.js";
import { ensurePreset } from "../server/project-presets.js";

const dataDir = process.env.APP_DATA_DIR || path.join(root, ".app-state");
await mkdir(dataDir, { recursive: true, mode: 0o700 });
const dbPath = path.join(dataDir, "studio.sqlite");
if (
  !(await access(dbPath).then(
    () => true,
    () => false,
  ))
) {
  const scratch = await mkdtemp(path.join(dataDir, ".init-"));
  try {
    const candidate = path.join(scratch, "starter.sqlite");
    await copyFile(path.join(root, "database/starter.sqlite"), candidate);
    // Atomic installation also permits two processes to start using the same data directory.
    await link(candidate, dbPath);
  } catch (error) {
    // Older exports and filesystems without hard links can bootstrap from the same SQL migrations.
    if (
      !["ENOENT", "EEXIST", "ENOTSUP", "EPERM", "EACCES", "EXDEV"].includes(
        error.code,
      )
    )
      throw error;
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
const state = localDatabase(dataDir);
const db = dbOps(state.DB),
  files = {};
async function load(dir, prefix = "") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const key = prefix + entry.name,
      target = path.join(dir, entry.name);
    if (entry.isDirectory() && /^[a-zA-Z0-9][\w-]*$/.test(entry.name))
      await load(target, key + "/");
    if (entry.isFile() && validProjectPath(key))
      files[key] = assetType(key)
        ? await storeAsset(db, await readFile(target))
        : await readFile(target, "utf8");
  }
}
await load(path.join(root, "source"));
safeFiles(files);
validateApp(files);
const metadata = JSON.parse(
  await readFile(path.join(root, "app.json"), "utf8"),
);
const source = JSON.stringify(files),
  time = Date.now();
// A new deployment must preserve rows from the existing mounted volume. Guard both copies
// together so a second host or an in-flight app request cannot introduce an incompatible row.
const preview = await db.one(
  "SELECT files FROM projects WHERE id='application'",
);
const live = await db.one(
  "SELECT files FROM deployments WHERE project='application'",
);
const guards = await Promise.all(
  [
    ["preview", preview],
    ["live", live],
  ].map(([stage, snapshot]) =>
    guardSchemaChange(
      { db, pid: "application", stage },
      JSON.parse(snapshot?.files || "{}"),
      files,
    ),
  ),
);
const compatible = guards
  .map((guard) => "(" + guard.sql + ")")
  .concat([
    "NOT EXISTS(SELECT 1 FROM projects WHERE id='application' AND files<>? AND files<>?)",
    "NOT EXISTS(SELECT 1 FROM deployments WHERE project='application' AND files<>? AND files<>?)",
  ])
  .join(" AND ");
const expected = [
  ...guards.flatMap((guard) => guard.args),
  preview?.files || "",
  source,
  live?.files || "",
  source,
];
await db.batch([
  [
    "INSERT OR IGNORE INTO users(id,name,institution,role,created) VALUES('host','App host','personal','admin',?)",
    time,
  ],
  [
    "INSERT INTO projects(id,owner,name,description,template,files,updated) SELECT 'application','host',?,'',?,?,? WHERE " +
      compatible +
      " ON CONFLICT(id) DO UPDATE SET name=excluded.name,template=excluded.template,files=excluded.files,revision=revision+1,updated=excluded.updated WHERE name<>excluded.name OR files<>excluded.files OR template<>excluded.template",
    metadata.name,
    metadata.template || "blank",
    source,
    time,
    ...expected,
  ],
  [
    "INSERT INTO deployments(project,id,files,revision,updated) SELECT 'application','app',?,1,? WHERE " +
      compatible +
      " ON CONFLICT(project) DO UPDATE SET files=excluded.files,revision=revision+1,published=1,updated=excluded.updated WHERE files<>excluded.files OR published=0",
    source,
    time,
    ...expected,
  ],
]);
check(
  await db.one(
    "SELECT 1 FROM projects p JOIN deployments d ON d.project=p.id WHERE p.id='application' AND p.files=? AND d.files=? AND d.published=1",
    source,
    source,
  ),
  409,
  "The project database changed during startup. Retry with the latest source.",
);
// Each independent installation provisions a real login in its own live database.
await ensurePreset({
  db,
  env: state,
  pid: "application",
  stage: "live",
  files,
  template: metadata.template || "blank",
});
if (process.env.CHIP_BRAND_ID && process.env.CHIP_SECRET_KEY) {
  const secret = await protect(
    state.STUDIO_SECRET,
    process.env.CHIP_SECRET_KEY,
  );
  await db.run(
    "INSERT INTO app_payments(project,brand,secret,cod) VALUES('application',?,?,?) ON CONFLICT(project) DO UPDATE SET brand=excluded.brand,secret=excluded.secret,cod=excluded.cod",
    process.env.CHIP_BRAND_ID,
    secret,
    process.env.APP_COD === "false" ? 0 : 1,
  );
}
const host = process.env.HOST || "127.0.0.1";
const server = http.createServer(async (req, out) => {
  try {
    const url = new URL(
      req.url,
      process.env.PUBLIC_ORIGIN || "http://" + req.headers.host,
    );
    if (
      url.pathname === "/app-runtime.js" ||
      url.pathname === "/app-files.js" ||
      isArtworkPath(url.pathname)
    ) {
      const content = await readFile(
        path.join(root, "_host", url.pathname.slice(1)),
      );
      out.writeHead(200, {
        "content-type": url.pathname.endsWith(".js")
          ? "text/javascript;charset=utf-8"
          : url.pathname.endsWith(".woff2")
            ? "font/woff2"
            : "image/webp",
        "x-content-type-options": "nosniff",
      });
      out.end(content);
      return;
    }
    if (!url.pathname.startsWith("/apps/")) {
      const page = (req.method === "GET" || req.method === "HEAD")
        ? deploymentPagePath(files, metadata.template, "/apps/app/", url.pathname.slice(1))
        : null;
      if (page !== null) out.writeHead(308, { location: page + url.search });
      else out.writeHead(404);
      out.end();
      return;
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 50000) {
        out.writeHead(413);
        out.end();
        return;
      }
      chunks.push(chunk);
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers))
      if (v != null && !k.startsWith("cf-")) headers.set(k, String(v));
    const response = await publishedApp(
      new Request(url, {
        method: req.method,
        headers,
        ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
      }),
      { ...state, CLIENT_IP: req.socket.remoteAddress },
    );
    out.writeHead(response.status, Object.fromEntries(response.headers));
    out.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    out.writeHead(500);
    out.end("App unavailable.");
  }
});
if (process.argv.includes("--init-db")) {
  state.close();
  console.log("SQLite ready: " + dbPath);
} else
  server.listen(Number(process.env.PORT || 4174), host, () =>
    console.log("App running at http://" + host + ":" + server.address().port),
  );
