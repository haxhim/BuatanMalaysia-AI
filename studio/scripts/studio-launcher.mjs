import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  copyFile,
  cp,
  lstat,
  mkdir,
  open,
  readdir,
  rename,
  rm,
} from "node:fs/promises";
import path from "node:path";
import * as sqlite from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  compareVersions,
  installedRuntime,
  isStudioVersion,
  lockUpdates,
  readJson,
  syncDirectory,
  verifyRelease,
  writeAtomic,
} from "./studio-updates.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const { DatabaseSync } = sqlite;
const sameRuntime = (a, b) =>
  a && b && a.version === b.version && a.source === b.source;
const validRuntime = (value) =>
  value &&
  isStudioVersion(value.version) &&
  ["bundle", "release"].includes(value.source);
const idPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

async function exists(file) {
  try {
    await lstat(file);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
async function removeDatabaseSidecars(file) {
  for (const suffix of ["-wal", "-shm", "-journal"])
    await rm(file + suffix, { force: true });
}
function checkDatabase(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare("PRAGMA quick_check").all();
    if (rows.length !== 1 || rows[0].quick_check !== "ok")
      throw new Error("The Studio SQLite integrity check failed.");
  } finally {
    db.close();
  }
}
async function snapshot(dataDir, updates, from, to) {
  const id = randomUUID(),
    file = path.join(dataDir, "studio.sqlite");
  const backup = path.join(updates, "snapshot-" + id + ".sqlite");
  const hadDatabase = await exists(file);
  const trial = { id, from, to, hadDatabase };
  if (hadDatabase) {
    const db = new DatabaseSync(file);
    try {
      // Both SQLite mechanisms include transactions still in the WAL. Native
      // backup also preserves physical row IDs and is available on Node 24.
      if (typeof sqlite.backup === "function") await sqlite.backup(db, backup);
      else db.prepare("VACUUM INTO ?").run(backup);
    } finally {
      db.close();
    }
    checkDatabase(backup);
    const handle = await open(backup, "r+");
    try {
      await handle.chmod(0o600);
      await handle.sync();
    } finally {
      await handle.close();
    }
  }
  await writeAtomic(path.join(updates, "trial.json"), JSON.stringify(trial));
  return trial;
}
async function restore(dataDir, updates, trial) {
  const source = path.join(updates, "snapshot-" + trial.id + ".sqlite");
  const target = path.join(dataDir, "studio.sqlite");
  if (trial.hadDatabase) {
    checkDatabase(source);
    const temporary = target + "." + trial.id + ".restoring";
    await copyFile(source, temporary);
    const handle = await open(temporary, "r+");
    try {
      await handle.chmod(0o600);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await removeDatabaseSidecars(target);
    await rename(temporary, target);
  } else {
    await removeDatabaseSidecars(target);
    await rm(target, { force: true });
  }
  await syncDirectory(dataDir);
}
async function finishTrial(updates, trial) {
  await rm(path.join(updates, "trial.json"), { force: true });
  await syncDirectory(updates);
  // If disk cleanup is interrupted, the next launcher removes this unused snapshot.
  const backup = path.join(updates, "snapshot-" + trial.id + ".sqlite");
  await rm(backup, { force: true });
  await removeDatabaseSidecars(backup);
}
function assertTrial(trial) {
  if (
    !idPattern.test(trial?.id) ||
    typeof trial.hadDatabase !== "boolean" ||
    (trial.from !== null && !validRuntime(trial.from)) ||
    !validRuntime(trial.to)
  )
    throw new Error("The Studio update transaction is unreadable.");
}
async function recordFailure(updates, state, target, reason) {
  const next = {
    ...state,
    lastFailure: {
      version: target.version,
      at: new Date().toISOString(),
      reason,
    },
  };
  await writeAtomic(path.join(updates, "state.json"), JSON.stringify(next));
  return next;
}
async function recoverOnStartup(dataDir, updates, state) {
  const trial = await readJson(path.join(updates, "trial.json"), null);
  if (trial) {
    assertTrial(trial);
    // The activation and its generation were persisted together before the
    // new child was allowed to serve its first request.
    if (state.activation !== trial.id || !sameRuntime(state.active, trial.to)) {
      await restore(dataDir, updates, trial);
      state = await recordFailure(
        updates,
        { ...state, active: trial.from },
        trial.to,
        "startup",
      );
    }
    await finishTrial(updates, trial);
  }
  for (const name of await readdir(updates)) {
    if (/^snapshot-[a-f0-9-]{36}\.sqlite(?:-wal|-shm|-journal)?$/.test(name))
      await rm(path.join(updates, name), { force: true });
  }
  return state;
}

async function cachePortableBaseline(base, updates, version) {
  const pkg = await readJson(path.join(base, "package.json"));
  if (pkg.name !== "buma-studio-runtime") return;
  // Keep a fallback for a desktop upgrade. Never copy local configuration.
  const parent = path.join(updates, "baselines");
  const destination = path.join(parent, version);
  if (await exists(destination)) return;
  await mkdir(parent, { recursive: true, mode: 0o700 });
  const temp = path.join(parent, ".baseline-" + randomUUID());
  await mkdir(temp, { mode: 0o700 });
  try {
    for (const entry of [
      "release.json",
      "package.json",
      "local-dist",
      "drizzle",
    ])
      await cp(path.join(base, entry), path.join(temp, entry), {
        recursive: true,
        errorOnExist: true,
        force: false,
      });
    await mkdir(path.join(temp, "scripts"), { mode: 0o700 });
    for (const name of ["local-server.mjs","mcp-example.mjs","wasm/simd.wasm","wasm/nosimd.wasm"]) {
      const file = path.join(base, "scripts", name);
      if (name !== "local-server.mjs" && !(await exists(file))) continue;
      const target = path.join(temp, "scripts", name);
      await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
      await copyFile(file, target);
    }
    await rename(temp, destination);
    await syncDirectory(parent);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
async function runtimeDirectory(base, baseVersion, updates, candidate) {
  if (!validRuntime(candidate)) throw new Error("Unrecognised Studio runtime.");
  if (candidate.source === "release")
    return (await installedRuntime(updates, candidate.version)).runtime;
  const folder =
    candidate.version === baseVersion
      ? base
      : path.join(updates, "baselines", candidate.version);
  if (
    verifyRelease(await readJson(path.join(folder, "release.json"))) !==
    candidate.version
  )
    throw new Error(
      "This Studio bundle does not contain the expected release.",
    );
  return folder;
}

async function launchRuntime({
  directory,
  dataDir,
  readyTimeout,
  stopTimeout,
  signal,
  onReady,
  onServing,
}) {
  let child;
  try {
    child = fork(path.join(directory, "scripts/local-server.mjs"), [], {
      cwd: directory,
      stdio: ["inherit", "inherit", "inherit", "ipc"],
      execArgv: [],
      env: { ...process.env, STUDIO_DATA_DIR: dataDir, STUDIO_SUPERVISED: "1" },
    });
  } catch {
    return { ready: false, code: 1 };
  }
  let ready = false,
    boot,
    update = null,
    killer,
    closed = false,
    stopping = false;
  function stop() {
    if (closed || stopping) return;
    stopping = true;
    if (child.connected) child.send({ type: "studio:stop" }, (err) => {
      if (err && !closed) child.kill("SIGTERM");
    });
    else child.kill("SIGTERM");
    killer = setTimeout(() => child.kill("SIGKILL"), stopTimeout);
    killer.unref();
  }
  const timedOut = setTimeout(stop, readyTimeout);
  timedOut.unref();
  function onMessage(message) {
    if (message?.type === "studio:listening" && process.connected && !stopping) {
      process.send({ type: "studio:listening", port: message.port });
    }
    if (
      message?.type === "studio:update" &&
      ready &&
      isStudioVersion(message.version)
    )
      update = message.version;
    if (message?.type !== "studio:ready" || boot || stopping || closed) return;
    boot = (async () => {
      try {
        if (signal?.aborted) return stop();
        await onReady();
        if (stopping || closed) return;
        await new Promise((resolve, reject) => {
          child.send({ type: "studio:serve" }, (error) =>
            error ? reject(error) : resolve(),
          );
        });
        ready = true;
        clearTimeout(timedOut);
        // The active pointer is already durable. A cleanup failure can safely
        // be retried on the next launch without interrupting an accepted update.
        await onServing().catch(() => {});
      } catch {
        stop();
      }
    })();
  }
  child.on("message", onMessage);
  signal?.addEventListener("abort", stop, { once: true });
  if (signal?.aborted) stop();
  try {
    const result = await new Promise((resolve) => {
      child.once("error", () => resolve({ code: 1 }));
      child.once("exit", (code, childSignal) =>
        resolve({ code: code ?? (childSignal ? 1 : 0) }),
      );
    });
    closed = true;
    if (boot) await boot;
    return { ...result, ready, update };
  } finally {
    closed = true;
    clearTimeout(timedOut);
    clearTimeout(killer);
    signal?.removeEventListener("abort", stop);
    child.off("message", onMessage);
  }
}
async function waitForOrphan(updates) {
  // A killed supervisor can leave a child briefly handling its IPC disconnect.
  // The supervised server holds this OS lock until its SQLite connection closes.
  const deadline = Date.now() + 12_000;
  while (true) {
    try {
      const unlock = await lockUpdates(updates, "runtime");
      unlock();
      return;
    } catch (error) {
      if (error.status !== 409 || Date.now() >= deadline) throw error;
      await delay(125);
    }
  }
}

export async function runStudioLauncher({
  baseDir = path.join(scriptDir, ".."),
  dataDir = process.env.STUDIO_DATA_DIR || path.join(baseDir, "data"),
  readyTimeout = 45_000,
  stopTimeout = 4_000,
  signal,
} = {}) {
  const base = path.resolve(baseDir),
    data = path.resolve(dataDir);
  const baseVersion = verifyRelease(
    await readJson(path.join(base, "release.json")),
  );
  const bundled = { version: baseVersion, source: "bundle" };
  const updates = path.join(data, "updates");
  const unlock = await lockUpdates(updates, "launcher");
  try {
    await waitForOrphan(updates);
    const stateFile = path.join(updates, "state.json");
    let state = await readJson(stateFile, { active: null });
    if (state.active !== null && !validRuntime(state.active))
      throw new Error("Invalid Studio update state.");
    state = await recoverOnStartup(data, updates, state);
    await cachePortableBaseline(base, updates, baseVersion);
    let next = state.active ?? bundled;
    if (
      compareVersions(baseVersion, next.version) > 0 &&
      state.lastFailure?.version !== baseVersion
    )
      next = bundled;
    while (!signal?.aborted) {
      const previous = state,
        upgrading = !sameRuntime(state.active, next);
      let trial = null,
        directory;
      try {
        directory = await runtimeDirectory(base, baseVersion, updates, next);
        if (upgrading)
          trial = await snapshot(data, updates, state.active, next);
      } catch {
        // No child has touched the DB or accepted traffic yet.
        if (!state.active || sameRuntime(state.active, next))
          throw new Error(
            "The Studio runtime or SQLite backup could not be prepared.",
          );
        state = await recordFailure(updates, state, next, "integrity");
        next = state.active;
        continue;
      }
      const result = await launchRuntime({
        directory,
        dataDir: data,
        readyTimeout,
        stopTimeout,
        signal,
        onReady: async () => {
          if (!trial) return;
          // Check the post-migration DB as well as the pre-migration snapshot.
          const dbFile = path.join(data, "studio.sqlite");
          if (await exists(dbFile)) checkDatabase(dbFile);
          const committed = {
            active: next,
            activation: trial.id,
            lastFailure: null,
          };
          await writeAtomic(stateFile, JSON.stringify(committed));
          state = committed;
        },
        onServing: async () => {
          if (trial) {
            await finishTrial(updates, trial);
            trial = null;
          }
        },
      });
      if (!result.ready && trial) {
        await restore(data, updates, trial);
        state = await recordFailure(updates, previous, next, "startup");
        await finishTrial(updates, trial);
        if (signal?.aborted) return 0;
        if (!previous.active || sameRuntime(previous.active, next)) return 1;
        next = previous.active;
        continue;
      }
      if (trial) await finishTrial(updates, trial);
      if (signal?.aborted) return 0;
      if (!result.ready) return 1;
      if (result.code !== 0 || !result.update) return result.code;
      if (compareVersions(result.update, next.version) <= 0) return 1;
      next = { version: result.update, source: "release" };
    }
    return 0;
  } finally {
    unlock();
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  if (!process.connected || !process.env.BUMA_DESKTOP_KEY)
    throw new Error("Start Buma AI Studio from the desktop app.");
  const stop = new AbortController();
  const abort = () => stop.abort();
  process.once("disconnect", abort);
  process.on("message", (msg) => { if (msg?.type === "studio:stop") abort(); });
  process.once("SIGINT", abort);
  process.once("SIGTERM", abort);
  try {
    process.exitCode = await runStudioLauncher({ signal: stop.signal });
  } catch (error) {
    // Paths, URLs with signed queries and environment values don't belong in operator logs.
    console.error(
      error.status === 409
        ? error.message
        : "Studio could not start safely. Check the installation and its data volume.",
    );
    process.exitCode = 1;
  } finally {
    if (process.connected) process.disconnect();
    process.off("SIGINT", abort);
    process.off("SIGTERM", abort);
  }
}
