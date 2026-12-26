import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { strToU8, zipSync } from "fflate";
import { runStudioLauncher } from "../scripts/studio-launcher.mjs";
import {
  compareVersions,
  createStudioUpdater,
  extractStudioRelease,
  repository,
} from "../scripts/studio-updates.mjs";

const latest =
  "https://api.github.com/repos/" + repository + "/releases/latest";
const project = "https://github.com/" + repository;
const release = (version) => ({ version, repository });
const baseVersion = "0.1.0",
  targetVersion = "0.1.1";

// These small stand-in releases speak the same ready/serve/drain IPC protocol as
// the real local server. All data and failure injection stay in the test volume.
const serverScript = `
import fs from "node:fs";
import path from "node:path";
import {DatabaseSync} from "node:sqlite";
const data = process.env.STUDIO_DATA_DIR;
const { version, behavior } = JSON.parse(fs.readFileSync("release.json", "utf8"));
const db = new DatabaseSync(path.join(data, "studio.sqlite"));
db.exec("PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS notes(value TEXT)");
function mark(event) { fs.appendFileSync(path.join(data,"events"), JSON.stringify({version,event})+"\\n"); }
process.on("disconnect", () => { db.close(); process.exit(0); });
if (behavior === "fail" || behavior === "hang") {
  db.exec("DELETE FROM notes; CREATE TABLE candidate_only(value TEXT)");
  mark("candidate-migrated");
  if (behavior === "fail") { db.close(); process.exit(7); }
  setInterval(() => {}, 30000);
} else {
  process.on("message", message => {
    if (message?.type !== "studio:serve") return;
    mark("serving");
    const timer = setInterval(() => {
      const file = path.join(data, "command");
      if (!fs.existsSync(file)) return;
      let cmd; try { cmd = JSON.parse(fs.readFileSync(file, "utf8")); } catch { return; }
      if (cmd.current !== version) return;
      clearInterval(timer);
      fs.unlinkSync(file);
      db.close();
      if (cmd.update) process.send({type:"studio:update",version:cmd.update}, () => process.exit(0));
      else process.exit(0);
    }, 15);
  });
  process.send({type:"studio:ready"});
}
`;
function files(version = targetVersion, behavior = "ok") {
  return {
    "release.json": JSON.stringify({ ...release(version), behavior }),
    "scripts/local-server.mjs": serverScript,
    "package.json": JSON.stringify({
      name: "buatanmalaysia-ai-portable",
      type: "module",
    }),
    "local-dist/index.html": "<!doctype html><title>Studio fixture</title>",
    "drizzle/0000.sql": "-- fixture migration",
  };
}
function archive(version = targetVersion, options = {}) {
  const entries = {};
  for (const [name, content] of Object.entries(
    files(version, options.behavior),
  ))
    entries["BuatanMalaysia-AI/" + name] = strToU8(content);
  for (const [name, content] of Object.entries(options.extra || {}))
    entries[name] = content;
  return Buffer.from(zipSync(entries));
}
function github(bytes, version = targetVersion, changes = {}) {
  const requests = [];
  const url =
    project + "/releases/download/v" + version + "/BuatanMalaysia-AI.zip";
  const asset = {
    name: "BuatanMalaysia-AI.zip",
    browser_download_url: url,
    size: bytes.length,
    digest: "sha256:" + createHash("sha256").update(bytes).digest("hex"),
    ...changes.asset,
  };
  const meta = {
    tag_name: "v" + version,
    prerelease: false,
    draft: false,
    assets: [asset],
    ...changes.release,
  };
  const fetchImpl = async (address, opts) => {
    requests.push(address);
    assert.equal(opts.redirect, "manual");
    assert.equal(opts.credentials, "omit");
    assert.deepEqual(Object.keys(opts.headers).sort(), [
      "Accept",
      "User-Agent",
    ]);
    if (address === latest)
      return changes.apiStatus
        ? new Response(null, { status: changes.apiStatus })
        : Response.json(meta);
    if (address === url && changes.redirect)
      return Response.redirect(changes.redirect);
    if (address === url || address === changes.redirect)
      return new Response(bytes);
    throw Error("Unexpected fixture destination");
  };
  return { fetchImpl, requests };
}

test("preparing the same volume is exclusive, a cached artifact remains pinned to its digest and Node prerequisites are checked", async (t) => {
  const dir = await temporary(t),
    bytes = archive();
  const remote = github(bytes);
  let unblock, entered;
  const started = new Promise((resolve) => {
    entered = resolve;
  });
  const held = new Promise((resolve) => {
    unblock = resolve;
  });
  const manager = updater(dir, {
    fetchImpl: async (url, opts) => {
      if (url !== latest) {
        entered();
        await held;
      }
      return remote.fetchImpl(url, opts);
    },
  });
  const first = manager.install(targetVersion);
  await started;
  try {
    await assert.rejects(
      manager.install(targetVersion),
      (error) => error.status === 409,
    );
    await assert.rejects(
      updater(dir, remote).install(targetVersion),
      (error) => error.status === 409,
    );
  } finally {
    unblock();
  }
  await first;
  const repacked = archive(targetVersion, {
    extra: { "BuatanMalaysia-AI/another.txt": strToU8("difference") },
  });
  await assert.rejects(
    updater(dir, github(repacked)).install(targetVersion),
    /changed the ZIP/,
  );
  const incompatible = archive("0.1.2", {
    extra: {
      "BuatanMalaysia-AI/package.json": strToU8(
        JSON.stringify({ engines: { node: ">=99" } }),
      ),
    },
  });
  await assert.rejects(
    updater(dir, github(incompatible, "0.1.2")).install("0.1.2"),
    /newer Node/,
  );
});
async function temporary(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "studio-update-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}
async function base(dir, version = baseVersion, behavior) {
  const folder = path.join(dir, "source");
  for (const [name, value] of Object.entries(files(version, behavior))) {
    const file = path.join(folder, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, value);
  }
  return folder;
}
function updater(dataDir, mock, opts = {}) {
  return createStudioUpdater({
    dataDir,
    release: release(baseVersion),
    supported: true,
    fetchImpl: mock.fetchImpl,
    ...opts,
  });
}
async function waitFor(check, message, timeout = 12_000) {
  const deadline = Date.now() + timeout;
  do {
    if (await check()) return;
    await delay(30);
  } while (Date.now() < deadline);
  assert.fail("Timed out waiting for " + message);
}
async function events(data) {
  try {
    return (await readFile(path.join(data, "events"), "utf8"))
      .trim()
      .split("\n")
      .filter(Boolean)
      .map(JSON.parse);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}
function waitEvent(data, version, event, count = 1) {
  return waitFor(
    async () =>
      (await events(data)).filter(
        (row) => row.version === version && row.event === event,
      ).length >= count,
    version + " " + event,
  );
}
async function command(data, current, update) {
  await writeFile(
    path.join(data, "command"),
    JSON.stringify({ current, update }),
  );
}
function notes(data, add) {
  const db = new DatabaseSync(path.join(data, "studio.sqlite"));
  try {
    if (add) db.prepare("INSERT INTO notes VALUES(?)").run(add);
    assert.equal(db.prepare("PRAGMA quick_check").get().quick_check, "ok");
    assert.equal(
      db
        .prepare(
          "SELECT COUNT(*) AS n FROM sqlite_master WHERE name='candidate_only'",
        )
        .get().n,
      0,
    );
    return db
      .prepare("SELECT value FROM notes ORDER BY rowid")
      .all()
      .map((row) => row.value);
  } finally {
    db.close();
  }
}
function supervise(t, options) {
  const controller = new AbortController(),
    done = runStudioLauncher({ ...options, signal: controller.signal });
  t.after(async () => {
    controller.abort();
    await done;
  });
  return done;
}

test("stable release checks are shared, throttled, locally pollable and support offline hosts", async (t) => {
  const dir = await temporary(t),
    mock = github(archive());
  let time = 1000;
  const manager = updater(dir, mock, { now: () => time });
  assert.equal((await manager.status({ localOnly: true })).checkedAt, null);
  const checks = await Promise.all([
    manager.status(),
    manager.status({ refresh: true }),
  ]);
  assert.equal(mock.requests.length, 1);
  assert.equal(checks[0].currentVersion, baseVersion);
  assert.equal(checks[0].latestVersion, targetVersion);
  assert.equal(
    checks[0].releaseUrl,
    project + "/releases/tag/v" + targetVersion,
  );
  assert.equal(checks[0].available, true);
  await manager.status({ refresh: true });
  time += 16_000;
  await manager.status();
  await manager.status({ refresh: true });
  assert.equal(mock.requests.length, 2);
  assert.equal(compareVersions("0.10.0", "0.9.99") > 0, true);
  assert.equal(
    (
      await updater(
        dir,
        github(archive(), targetVersion, { apiStatus: 404 }),
      ).status()
    ).error,
    null,
  );
  const offline = updater(dir, {
    fetchImpl: async () => {
      throw Error("private address in fetch exception");
    },
  });
  assert.match((await offline.status()).error, /GitHub/);
  assert.doesNotMatch((await offline.status()).error, /private/);
  const unsupported = updater(dir, mock, { supported: false });
  assert.equal((await unsupported.status()).supported, false);
  await assert.rejects(
    unsupported.install(targetVersion),
    (error) => error.status === 409,
  );
  assert.equal(mock.requests.length, 2);
});

test("installation verifies official identity, bounded transport and complete package before preparation", async (t) => {
  const dir = await temporary(t),
    zip = archive();
  const fixtures = [
    { release: { prerelease: true } },
    { release: { draft: true } },
    { release: { tag_name: "v01.0.0" } },
    { asset: { browser_download_url: "https://example.invalid/studio.zip" } },
    { asset: { size: 200 * 1024 * 1024 } },
    { asset: { size: zip.length - 1 } },
    { asset: { size: zip.length + 1 } },
    { asset: { digest: "sha256:" + "0".repeat(64) } },
    { asset: { digest: null } },
    {
      redirect:
        "https://release-assets.githubusercontent.com.example.invalid/github-production-release-asset/1/2",
    },
    {
      redirect:
        "https://github.com/another/other/releases/download/v0.1.1/BuatanMalaysia-AI.zip",
    },
    {
      redirect:
        "https://release-assets.githubusercontent.com@other.invalid/github-production-release-asset/1/x",
    },
    {
      redirect:
        "http://release-assets.githubusercontent.com/github-production-release-asset/1/x",
    },
  ];
  for (const changes of fixtures) {
    const mock = github(zip, targetVersion, changes);
    let prepared = false;
    await assert.rejects(
      updater(dir, mock, {
        onPrepared() {
          prepared = true;
        },
      }).install(targetVersion),
    );
    assert.equal(prepared, false);
    if (changes.redirect) assert.equal(mock.requests.length, 2);
  }
  await assert.rejects(
    updater(dir, github(archive("0.2.0"))).install(targetVersion),
    /does not match/,
  );
  await assert.rejects(
    updater(dir, github(zip)).install("0.1.9"),
    /has changed/,
  );
  await assert.rejects(updater(dir, github(zip)).install(baseVersion), /newer/);
  await assert.rejects(updater(dir, github(zip)).install("../1.2.3"), /newer/);
  const valid = github(zip, targetVersion, {
    redirect:
      "https://release-assets.githubusercontent.com/github-production-release-asset/123/abc?signature=fixture",
  });
  const seen = [],
    manager = updater(dir, valid, {
      onPrepared(entry) {
        seen.push(entry);
      },
    });
  assert.equal((await manager.install(targetVersion)).prepared, true);
  assert.deepEqual(seen, [{ version: targetVersion }]);
  assert.equal(valid.requests.length, 3);
  const stage = path.join(dir, "updates/versions", targetVersion, "runtime");
  assert.equal(
    await readFile(path.join(stage, "scripts/local-server.mjs"), "utf8"),
    serverScript,
  );
  assert.equal(
    (await manager.status({ localOnly: true })).currentVersion,
    baseVersion,
  );
  assert.deepEqual(await readdir(path.join(dir, "updates/versions")), [
    targetVersion,
  ]);
});

test("ZIP extraction refuses escaping names, file links, corrupt or underreported compressed payloads", async (t) => {
  const dir = await temporary(t),
    content = strToU8("fixture");
  for (const name of [
    "../outside",
    "/absolute",
    "C:/windows",
    "BuatanMalaysia-AI/a\\b",
    "BuatanMalaysia-AI/AUX.txt",
    "BuatanMalaysia-AI/s./x",
  ]) {
    await assert.rejects(
      extractStudioRelease(
        archive(targetVersion, { extra: { [name]: content } }),
        path.join(dir, "out"),
        targetVersion,
      ),
      /archive/,
    );
  }
  const linked = archive(targetVersion, {
    extra: {
      "BuatanMalaysia-AI/link": [content, { os: 3, attrs: 0o120777 * 65536 }],
    },
  });
  await assert.rejects(
    extractStudioRelease(linked, path.join(dir, "links"), targetVersion),
    /archive/,
  );
  const zip = archive(targetVersion, {
    extra: { "BuatanMalaysia-AI/test.bin": new Uint8Array(512 * 1024) },
  });
  const central = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  const local = zip.readUInt32LE(central + 42);
  const badCrc = Buffer.from(zip);
  badCrc.writeUInt32LE(0, central + 16);
  badCrc.writeUInt32LE(0, local + 14);
  await assert.rejects(
    extractStudioRelease(badCrc, path.join(dir, "crc"), targetVersion),
    /archive/,
  );
  zip.writeUInt32LE(8, central + 24);
  zip.writeUInt32LE(8, local + 22);
  await assert.rejects(
    extractStudioRelease(zip, path.join(dir, "bomb"), targetVersion),
    /archive/,
  );
  assert.equal(
    await readFile(path.join(dir, "outside")).catch(() => null),
    null,
  );
});

test("supervised releases preserve SQLite, normal off, container recreation and newer bundled installs", async (t) => {
  const dir = await temporary(t),
    baseDir = await base(dir),
    dataDir = path.join(dir, "data");
  const first = supervise(t, { baseDir, dataDir });
  await waitEvent(dataDir, baseVersion, "serving");
  await assert.rejects(
    runStudioLauncher({ baseDir, dataDir }),
    (error) => error.status === 409,
  );
  notes(dataDir, "published project");
  await writeFile(
    path.join(dataDir, "provider-encryption.key"),
    "fixture-bound-to-original-volume",
  );
  await updater(dataDir, github(archive())).install(targetVersion);
  await command(dataDir, baseVersion, targetVersion);
  await waitEvent(dataDir, targetVersion, "serving");
  assert.deepEqual(notes(dataDir, "new membership"), [
    "published project",
    "new membership",
  ]);
  await command(dataDir, targetVersion);
  assert.equal(await first, 0);
  const restarted = supervise(t, { baseDir, dataDir });
  await waitEvent(dataDir, targetVersion, "serving", 2);
  await command(dataDir, targetVersion);
  assert.equal(await restarted, 0);
  await base(dir, "0.2.0");
  const manual = supervise(t, { baseDir, dataDir });
  await waitEvent(dataDir, "0.2.0", "serving");
  assert.deepEqual(notes(dataDir), ["published project", "new membership"]);
  assert.equal(
    await readFile(path.join(dataDir, "provider-encryption.key"), "utf8"),
    "fixture-bound-to-original-volume",
  );
  await command(dataDir, "0.2.0");
  assert.equal(await manual, 0);
  const entries = await readdir(path.join(dataDir, "updates"));
  assert.equal(
    entries.includes("trial.json") ||
      entries.some((name) => name.startsWith("snapshot-")),
    false,
  );
});

test("a failed migration or readiness timeout restores the prior DB and serves the previous release", async (t) => {
  for (const behavior of ["fail", "hang"]) {
    await t.test(behavior, async (sub) => {
      const dir = await temporary(sub),
        baseDir = await base(dir),
        dataDir = path.join(dir, "data");
      const done = supervise(sub, {
        baseDir,
        dataDir,
        readyTimeout: behavior === "hang" ? 2000 : 12_000,
        stopTimeout: 300,
      });
      await waitEvent(dataDir, baseVersion, "serving");
      notes(dataDir, "customer order");
      const manager = updater(
        dataDir,
        github(archive(targetVersion, { behavior })),
      );
      await manager.install(targetVersion);
      await command(dataDir, baseVersion, targetVersion);
      await waitEvent(dataDir, targetVersion, "candidate-migrated");
      await waitEvent(dataDir, baseVersion, "serving", 2);
      assert.deepEqual(notes(dataDir), ["customer order"]);
      assert.equal(
        (await manager.status({ localOnly: true })).lastFailure.version,
        targetVersion,
      );
      await command(dataDir, baseVersion);
      assert.equal(await done, 0);
    });
  }
});

test("a broken newer manually installed portable falls back to the saved working bundle and its original data", async (t) => {
  const dir = await temporary(t),
    baseDir = await base(dir),
    dataDir = path.join(dir, "data");
  await writeFile(
    path.join(baseDir, ".env"),
    "test fixture operator credentials",
  );
  await writeFile(path.join(baseDir, "scripts/operator-local-only"), "fixture");
  const first = supervise(t, { baseDir, dataDir });
  await waitEvent(dataDir, baseVersion, "serving");
  notes(dataDir, "project before manual upgrade");
  await command(dataDir, baseVersion);
  assert.equal(await first, 0);
  const baseline = path.join(dataDir, "updates/baselines", baseVersion);
  assert.equal((await readdir(baseline)).includes(".env"), false);
  assert.deepEqual(await readdir(path.join(baseline, "scripts")), [
    "local-server.mjs",
  ]);
  await base(dir, "0.2.0", "fail");
  const replaced = supervise(t, { baseDir, dataDir });
  await waitEvent(dataDir, "0.2.0", "candidate-migrated");
  await waitEvent(dataDir, baseVersion, "serving", 2);
  assert.deepEqual(notes(dataDir), ["project before manual upgrade"]);
  await command(dataDir, baseVersion);
  assert.equal(await replaced, 0);
});

test("an interrupted activation rolls back on the next launcher before it serves any request", async (t) => {
  const dir = await temporary(t),
    baseDir = await base(dir),
    dataDir = path.join(dir, "data");
  const launcherUrl = new URL("../scripts/studio-launcher.mjs", import.meta.url)
    .href;
  const code =
    "import {runStudioLauncher} from " +
    JSON.stringify(launcherUrl) +
    "; process.exitCode=await runStudioLauncher(" +
    JSON.stringify({ baseDir, dataDir }) +
    ")";
  const child = spawn(process.execPath, ["--input-type=module", "-e", code], {
    stdio: "ignore",
  });
  const exited = once(child, "exit");
  t.after(async () => {
    child.kill();
    await exited;
  });
  await waitEvent(dataDir, baseVersion, "serving");
  notes(dataDir, "original");
  await updater(
    dataDir,
    github(archive(targetVersion, { behavior: "hang" })),
  ).install(targetVersion);
  await command(dataDir, baseVersion, targetVersion);
  await waitEvent(dataDir, targetVersion, "candidate-migrated");
  child.kill("SIGKILL");
  await exited;
  const resumed = supervise(t, { baseDir, dataDir });
  await waitEvent(dataDir, baseVersion, "serving", 2);
  assert.deepEqual(notes(dataDir), ["original"]);
  await command(dataDir, baseVersion);
  assert.equal(await resumed, 0);
});

test("automatic updates are opt-in, persistent and respect host activity, checks and exact version", async t => {
  const dir = await temporary(t);
  const remote = github(archive());
  let now = 1000;
  const first = updater(dir, remote, { now: () => now });
  const applied = [];
  const save = async version => applied.push(version);
  await first.tickAutomatic({ idle: () => true, activate: save });
  assert.equal(remote.requests.length, 0);
  assert.equal((await first.status({ localOnly: true })).automatic, false);
  await assert.rejects(first.setAutomatic("true"), /Choose whether/);
  await first.setAutomatic(true);
  const manager = updater(dir, remote, { now: () => now });
  assert.equal((await manager.status({ localOnly: true })).automatic, true);
  await manager.tickAutomatic({ idle: () => false, activate: save });
  assert.equal(remote.requests.length, 1);
  assert.deepEqual(applied, []);
  now += 60000;
  await manager.tickAutomatic({ idle: () => true, activate: async version => {
    const staged = await manager.install(version);
    assert.equal(staged.prepared, true);
    await save(version);
  } });
  assert.deepEqual(applied, [targetVersion]);
  assert.equal(remote.requests.filter(url => url === latest).length, 2);
  await manager.setAutomatic(false);
  assert.equal(await first.automaticEnabled(), false);
  await manager.tickAutomatic({ idle: () => true, activate: save });
  assert.equal(applied.length, 1);
});

test("automatic updates never downgrade, replace the same version or loop on rollback", async t => {
  const dir = await temporary(t);
  const remote = github(archive());
  const tasks = [];
  const opts = { idle: () => true, activate: version => tasks.push(version) };
  for (const version of [targetVersion, "9.1.0"]) {
    const current = updater(dir, remote, { release: release(version) });
    await current.setAutomatic(true);
    await current.tickAutomatic(opts);
  }
  const manager = updater(dir, remote);
  await writeFile(path.join(dir, "updates", "state.json"), JSON.stringify({ lastFailure: { version: targetVersion } }));
  await manager.tickAutomatic(opts);
  assert.deepEqual(tasks, []);
  await writeFile(path.join(dir, "updates", "state.json"), "{}");
  await manager.tickAutomatic({ ...opts, idle: async () => { await manager.setAutomatic(false); return true; } });
  assert.deepEqual(tasks, []);
  const unsupported = updater(dir, remote, { supported: false });
  await assert.rejects(unsupported.setAutomatic(true), /unavailable/);
});

test("automatic staging failures are retried only after cooldown and never reveal private details", async t => {
  const dir = await temporary(t);
  let now = 1000, attempts = 0;
  const manager = updater(dir, github(archive()), { now: () => now });
  await manager.setAutomatic(true);
  const opts = { idle: () => true, activate: () => { attempts++; throw Error("private failure"); } };
  await Promise.all([manager.tickAutomatic(opts), manager.tickAutomatic(opts)]);
  now += 3599000;
  await manager.tickAutomatic(opts);
  assert.equal(attempts, 1);
  const status = await manager.status({ localOnly: true });
  assert.match(status.automaticFailure, /retry/);
  assert.doesNotMatch(JSON.stringify(status), /private failure/);
  now += 2000;
  await manager.tickAutomatic(opts);
  assert.equal(attempts, 2);
});
