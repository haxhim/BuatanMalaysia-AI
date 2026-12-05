import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join, dirname, basename } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { build } from "esbuild";
import { zipSync, unzipSync, strToU8 } from "fflate";
import { localDatabase, root } from "../server/local-db.mjs";
import { projectArchive } from "../server/project-archive.js";
import { ensurePreset, managePreset } from "../server/project-presets.js";
import { prepareStarterDatabase } from "../scripts/export-database.mjs";
import { buildStarterDatabases } from "../scripts/build-starter-databases.mjs";
import { publishedApp } from "../server/deployment.js";
import { dbOps, hashPassword } from "../server/core.js";
import { templatesFor } from "../shared/templates.js";

async function kit() {
  const migrations = readdirSync(join(root, "drizzle"))
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((name) => [name, readFileSync(join(root, "drizzle", name), "utf8")]);
  const compiled = await build({
    entryPoints: {
      start: join(root, "scripts/app-host.mjs"),
      members: join(root, "scripts/app-members.mjs"),
    },
    bundle: true,
    platform: "node",
    target: "node24",
    format: "esm",
    write: false,
    outdir: "_host",
    outExtension: { ".js": ".mjs" },
  });
  const contents = Object.fromEntries(
    compiled.outputFiles.map((file) => [
      "_host/" + basename(file.path),
      file.contents,
    ]),
  );
  for (const [name, sql] of migrations)
    contents["drizzle/" + name] = strToU8(sql);
  Object.assign(contents, await buildStarterDatabases(migrations), {
    "compose.yaml": strToU8("services: {}"),
    "README.md": strToU8("App"),
    "package.json": strToU8('{"type":"module"}'),
    "_host/activity.mjs": new Uint8Array(
      readFileSync(join(root, "scripts/app-activity.mjs")),
    ),
    Dockerfile: strToU8("FROM node:24"),
  });
  return zipSync(contents, { level: 1 });
}

test("A portable app independently issues its first login, accepts live owner edits and retains account choices on an upgrade", async (t) => {
  const temp = mkdtempSync(join(tmpdir(), "studio-app-logins-")),
    source = localDatabase(join(temp, "original"));
  let actual;
  t.after(() => {
    actual?.close();
    source.close();
    rmSync(temp, { recursive: true, force: true });
  });
  const db = dbOps(source.DB),
    files = templatesFor("en").membership.files;
  await db.run(
    "INSERT INTO users(id,name,institution,role,created) VALUES('owner','Owner','personal','student',0)",
  );
  await db.run(
    "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('p','owner','Workshop','','membership',?,0)",
    JSON.stringify(files),
  );
  await db.run(
    "INSERT INTO deployments(project,id,files,revision,updated) VALUES('p','d',?,1,0)",
    JSON.stringify(files),
  );
  const original = {
    db,
    env: source,
    pid: "p",
    stage: "live",
    files,
    template: "membership",
  };
  const first = await ensurePreset(original),
    originalInitial = await managePreset(original, "reveal", first.version);
  const stamp = randomUUID() + "@example.invalid";
  await db.run(
    "INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) VALUES('private','p','live','Private',?,'private','private test note',0)",
    stamp,
  );
  const bytes = await kit(),
    response = await projectArchive(
      files,
      {
        id: "stable-id",
        name: "Workshop",
        template: "membership",
        language: "en",
      },
      {
        db,
        env: { loadAppKit: async () => bytes, prepareStarterDatabase },
        language: "en",
      },
    );
  const archive = unzipSync(new Uint8Array(await response.arrayBuffer()));
  for (const candidate of Object.values(archive)) {
    assert.ok(
      !Buffer.from(candidate).includes(originalInitial.password),
      "The source login appeared in a reusable file",
    );
    assert.ok(
      !Buffer.from(candidate).includes(originalInitial.preset.email),
      "The source account appeared in a reusable file",
    );
    assert.ok(
      !Buffer.from(candidate).includes(stamp),
      "Private activity appeared in a reusable file",
    );
  }
  const app = join(temp, "app"),
    volume = join(temp, "volume"),
    other = join(temp, "second-volume");
  for (const [path, data] of Object.entries(archive)) {
    const out = join(app, path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, data);
  }
  const clean = new DatabaseSync(join(app, "database/starter.sqlite"), {
    readOnly: true,
  });
  try {
    for (const table of [
      "app_members",
      "app_project_presets",
      "app_enquiries",
      "app_billing",
      "app_visitors",
    ])
      assert.equal(clean.prepare("SELECT COUNT(*) n FROM " + table).get().n, 0);
  } finally {
    clean.close();
  }
  const env = {
    ...process.env,
    APP_DATA_DIR: volume,
    CHIP_SECRET_KEY: "",
    CHIP_BRAND_ID: "",
    STUDIO_SECRET: "",
  };
  const boot = (dir = volume) =>
    execFileSync(process.execPath, ["_host/start.mjs", "--init-db"], {
      cwd: app,
      env: { ...env, APP_DATA_DIR: dir },
      stdio: ["ignore", "pipe", "pipe"],
    });
  function operator(args, { dir = volume, input, success = true } = {}) {
    const r = spawnSync(process.execPath, ["_host/members.mjs", ...args], {
      cwd: app,
      env: { ...env, APP_DATA_DIR: dir },
      input,
      encoding: "utf8",
    });
    assert.equal(
      r.status === 0,
      success,
      "Operator command status for " + args[0],
    );
    return success ? JSON.parse(r.stdout) : null;
  }
  // Upgrade an actual pre-credentials SQLite file, including a previously registered customer.
  const legacyVolume = join(temp, "previous-installation");
  mkdirSync(legacyVolume);
  const before = new DatabaseSync(join(legacyVolume, "studio.sqlite"));
  const legacyEmail = randomUUID() + "@example.invalid",
    legacyPass = "Legacy-" + randomUUID(),
    legacyHash = await hashPassword(legacyPass);
  try {
    before.exec(
      "PRAGMA foreign_keys=ON; CREATE TABLE _migrations(name TEXT PRIMARY KEY)",
    );
    for (const migration of readdirSync(join(root, "drizzle"))
      .filter((n) => /^000[0-5]_.*\.sql$/.test(n))
      .sort()) {
      before.exec(readFileSync(join(root, "drizzle", migration), "utf8"));
      before.prepare("INSERT INTO _migrations VALUES(?)").run(migration);
    }
    before.exec(
      "INSERT INTO institutions(id,name) VALUES('personal','Host'); INSERT INTO users(id,name,institution,role,created) VALUES('host','Host','personal','admin',0)",
    );
    before
      .prepare(
        "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('application','host','Legacy','','membership',?,0)",
      )
      .run(JSON.stringify(files));
    before
      .prepare(
        "INSERT INTO deployments(project,id,files,revision,updated) VALUES('application','app',?,1,0)",
      )
      .run(JSON.stringify(files));
    before
      .prepare(
        "INSERT INTO app_members(id,project,stage,email,name,password,created) VALUES('prior','application','live',?,'Prior Member',?,0)",
      )
      .run(legacyEmail, legacyHash);
    before.exec(
      "INSERT INTO app_records(id,project,stage,member,collection,data,updated) VALUES('bookmark','application','live','prior','shelf','{}',0)",
    );
  } finally {
    before.close();
  }
  boot(legacyVolume);
  const afterRows = operator(["list"], { dir: legacyVolume });
  assert.equal(afterRows.total, 2);
  assert.ok(afterRows.rows.some((r) => r.id === "prior" && !r.preset));
  const upgraded = localDatabase(legacyVolume);
  try {
    assert.equal(
      (
        await dbOps(upgraded.DB).one(
          "SELECT COUNT(*) n FROM app_records WHERE id='bookmark'",
        )
      ).n,
      1,
    );
    const response = await publishedApp(
      new Request("https://app.test/apps/app/_api", {
        method: "POST",
        headers: { "content-type": "application/json", "x-app-request": "1" },
        body: JSON.stringify({
          action: "login",
          payload: { email: legacyEmail, password: legacyPass },
        }),
      }),
      upgraded,
    );
    assert.equal(response.status, 200, "Pre-upgrade account still signs in");
  } finally {
    upgraded.close();
  }
  boot();
  boot(other);
  const account = operator(["preset"]),
    second = operator(["preset"], { dir: other });
  assert.ok(
    account.email !== second.email &&
      account.password !== second.password &&
      account.email !== originalInitial.preset.email,
  );
  operator(["preset"], { success: false });
  actual = localDatabase(volume);
  let cookie = "";
  const action = async (name, payload = {}, status = 200) => {
    const response = await publishedApp(
      new Request("https://app.test/apps/app/_api", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-app-request": "1",
          origin: "https://app.test",
          cookie,
        },
        body: JSON.stringify({ action: name, payload }),
      }),
      actual,
    );
    assert.equal(
      response.status,
      status,
      name + " returned an unexpected status",
    );
    const c = response.headers.get("set-cookie");
    if (c) cookie = c.split(";")[0];
    return response.json();
  };
  await action("login", { email: account.email, password: account.password });
  const changed = "Changed-" + randomUUID();
  operator(["password", account.id], { input: changed + "\n" });
  assert.equal((await action("session")).user, null);
  await action(
    "login",
    { email: account.email, password: account.password },
    403,
  );
  await action("login", { email: account.email, password: changed });
  const visitor = "visitor-" + randomUUID() + "@example.invalid",
    visitorPass = "Only-" + randomUUID();
  operator(["add", visitor, "Visitor"], { input: visitorPass + "\n" });
  const rows = operator(["list"]);
  let visitorId = rows.rows.find((item) => item.email === visitor)?.id;
  assert.ok(visitorId);
  operator(["edit", visitorId, "--name", "Visitor Renamed"]);
  assert.equal(
    (await action("login", { email: visitor, password: visitorPass })).user
      .name,
    "Visitor Renamed",
  );
  operator(["remove", account.id]);
  boot();
  assert.equal(operator(["presets"])[0].active, false);
  const restored = operator(["restore-preset"]);
  assert.ok(restored.id !== account.id);
  const rotated = operator(["rotate-preset"]);
  await action("login", { email: rotated.email, password: rotated.password });
  operator(["remove", visitorId]);
  await action("login", { email: visitor, password: visitorPass }, 403);
  const report = JSON.parse(
    execFileSync(process.execPath, ["_host/activity.mjs"], {
      cwd: app,
      env,
      encoding: "utf8",
    }),
  );
  assert.equal(report.presetMembers, 1);
  assert.equal(report.members, 0);
  const systemVolume = join(temp, "system-volume");
  const meta = JSON.parse(readFileSync(join(app, "app.json"), "utf8"));
  writeFileSync(
    join(app, "app.json"),
    JSON.stringify({ ...meta, template: "system" }),
  );
  boot(systemVolume);
  const slots = operator(["presets"], { dir: systemVolume });
  assert.deepEqual(slots.map((p) => p.slot).sort(), ["admin", "user"]);
  const admin = operator(["preset", "--slot", "admin"], { dir: systemVolume }),
    normal = operator(["preset", "--slot", "user"], { dir: systemVolume });
  assert.ok(admin.id !== normal.id && admin.password !== normal.password);
  const roles = operator(["list"], { dir: systemVolume });
  assert.equal(roles.rows.find((r) => r.id === admin.id).role, "admin");
  assert.equal(roles.rows.find((r) => r.id === normal.id).role, "user");
  operator(["edit", normal.id, "--role", "admin"], { dir: systemVolume });
  assert.equal(
    operator(["list"], { dir: systemVolume }).rows.find(
      (r) => r.id === normal.id,
    ).role,
    "admin",
  );
});
