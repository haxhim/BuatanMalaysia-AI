import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { appendFile, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { strToU8, unzipSync, zipSync } from "fflate";

const run = promisify(execFile);
const archive = process.argv[2] || fileURLToPath(new URL("../../BuatanMalaysia-AI.zip", import.meta.url));
const temporary = await mkdtemp(path.join(os.tmpdir(), "buatan update smoke-"));
const project = "bm-update-" + randomUUID().slice(0, 12);
const prefix = "BuatanMalaysia-AI/";
const updateRoute = "/api/system/updates";
const originalMessage = "A message saved before the Studio update.";
const projectName = "Local update regression";
let teardown = false;

async function compose(...args) {
  const { stdout } = await run("docker", [
    "compose", "--project-name", project, "--file", path.join(temporary, "compose.json"), ...args,
  ], { cwd: os.tmpdir(), timeout: 240_000, maxBuffer: 8 * 1024 * 1024 });
  return stdout.trim();
}

async function freePort() {
  const listener = net.createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

function client(origin) {
  const cookies = new Map();
  async function request(route, method = "GET", body) {
    const url = new URL(route, origin);
    assert.equal(url.origin, origin);
    const response = await fetch(url, { method, signal: AbortSignal.timeout(15_000),
      headers: { origin, "content-type": "application/json", "x-studio-request": "1", "x-app-request": "1",
        cookie: [...cookies].map(([key, value]) => key + "=" + value).join("; ") },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    for (const header of response.headers.getSetCookie()) {
      const pair = header.split(";", 1)[0], separator = pair.indexOf("=");
      if (separator > 0) cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
    }
    return response;
  }
  async function json(route, method, body) {
    const response = await request(route, method, body);
    assert(response.ok, (method || "GET") + " " + route + " returned " + response.status);
    return response.json();
  }
  return { request, json };
}

async function waitFor(label, condition) {
  const deadline = Date.now() + 90_000;
  let failure;
  while (Date.now() < deadline) {
    try {
      if (await condition()) return;
    } catch (error) {
      failure = error;
    }
    await delay(500);
  }
  throw Error("Timed out waiting for " + label, { cause: failure });
}

async function writeFixture() {
  const files = unzipSync(await readFile(archive));
  assert(files[prefix + "scripts/studio-launcher.mjs"], "Rebuild the portable archive with its update launcher");
  const release = JSON.parse(new TextDecoder().decode(files[prefix + "release.json"]));
  assert.match(release.version, /^\d+\.\d+\.\d+$/);
  const [major, minor, patch] = release.version.split(".").map(Number);
  const work = path.join(temporary, "bundle");
  for (const [key, bytes] of Object.entries(files)) {
    assert(key.startsWith(prefix) && !key.includes("\\") && !key.split("/").includes(".."));
    const destination = path.join(work, key.slice(prefix.length));
    if (key.endsWith("/")) await mkdir(destination, { recursive: true });
    else {
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, bytes);
    }
  }
  const folder = path.join(work, "fixture");
  await mkdir(folder);
  await copyFile(new URL("./update-fetch-fixture.mjs", import.meta.url), path.join(folder, "fetch.mjs"));
  const releases = {};
  for (const [kind, delta] of [["good", 1], ["broken", 2]]) {
    const version = [major, minor, patch + delta].join(".");
    const candidate = { ...files, [prefix + "release.json"]: strToU8(JSON.stringify({ ...release, version })),
      [prefix + "local-dist/update-smoke.txt"]: strToU8(version) };
    if (kind === "broken") {
      // This fully local candidate simulates an unsuccessful data migration before readiness.
      candidate[prefix + "scripts/local-server.mjs"] = strToU8([
        'import { DatabaseSync } from "node:sqlite";',
        'import { writeFileSync } from "node:fs";',
        'import path from "node:path";',
        'const db = new DatabaseSync(path.join(process.env.STUDIO_DATA_DIR, "studio.sqlite"));',
        'const changed = db.prepare("UPDATE app_enquiries SET message = ? WHERE message = ?").run("interrupted migration", ' + JSON.stringify(originalMessage) + ');',
        'db.close();',
        'writeFileSync("/tmp/update-smoke-trial", String(changed.changes));',
        'process.exit(1);',
      ].join("\n"));
    }
    const bytes = zipSync(candidate, { level: 6 }), file = kind + ".zip";
    await writeFile(path.join(folder, file), bytes);
    releases[kind] = { version, file, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  }
  await writeFile(path.join(folder, "releases.json"), JSON.stringify(releases));
  await appendFile(path.join(work, ".dockerignore"), "\n!fixture/\n!fixture/**\n");
  await appendFile(path.join(work, "Dockerfile"), "\nCOPY --chown=node:node fixture/ /opt/update-fixture/\n");
  return { current: release.version, ...releases };
}

async function unlock(operator) {
  const code = await compose("exec", "-T", "-w", "/tmp", "studio", "node", "/app/scripts/system-code.mjs");
  assert(/^[A-Za-z0-9_-]{32}$/.test(code), "The test container must issue a one-time host code");
  await operator.json("/api/system/unlock", "POST", { code });
}

async function mode(value) {
  await compose("exec", "-T", "studio", "node", "-e",
    'require("node:fs").writeFileSync("/tmp/fixture-update-mode", process.argv[1]);', value);
}

try {
  const release = await writeFixture();
  const port = await freePort(), origin = "http://127.0.0.1:" + port;
  // One fresh named volume and only a loopback binding. The test preload
  // intercepts release traffic and rejects any additional external fetch.
  await writeFile(path.join(temporary, "compose.json"), JSON.stringify({
    services: { studio: { build: "./bundle", init: true, working_dir: "/tmp",
      command: ["node", "/app/scripts/studio-launcher.mjs"],
      environment: { STUDIO_DATA_DIR: "/app/data/isolated-update", NODE_OPTIONS: "--import=/opt/update-fixture/fetch.mjs" },
      ports: ["127.0.0.1:" + port + ":4173"], volumes: ["state:/app/data"] } },
    volumes: { state: {} },
  }));
  assert.equal(await compose("ps", "--all", "--quiet"), "");
  teardown = true;
  await compose("up", "--build", "--detach", "studio");
  const operator = client(origin), stranger = client(origin), visitor = client(origin);
  await waitFor("base Studio", async () => (await operator.request("/")).ok);
  assert.equal(await compose("port", "studio", "4173"), "127.0.0.1:" + port);
  assert.equal((await stranger.request(updateRoute, "POST", { version: release.good.version })).status, 401);
  await operator.json("/api/auth/guest", "POST", {});
  await stranger.json("/api/auth/guest", "POST", {});
  const guest = (await operator.json("/api/auth/session")).user;
  assert.equal(guest.role, "guest");
  const created = await operator.json("/api/projects", "POST", { name: projectName, template: "corporate", deploy: true });
  const projectRoute = "/api/projects/" + created.id;
  const live = (await operator.json(projectRoute + "/deployment")).deployment.path;
  const contact = await visitor.json(live + "_api", "POST", {
    action: "enquiry", payload: { name: "Update fixture", email: "visitor@example.invalid", message: originalMessage },
  });
  async function assertRecords() {
    assert.equal((await operator.json("/api/auth/session")).user.id, guest.id);
    assert.equal((await operator.json(projectRoute)).project.name, projectName);
    const { deployment, enquiries } = await operator.json(projectRoute + "/deployment");
    assert.equal(deployment.path, live);
    assert.deepEqual(enquiries.map(({ id, message }) => ({ id, message })), [{ id: contact.id, message: originalMessage }]);
    assert((await visitor.request(live)).ok);
  }
  await assertRecords();
  const available = await operator.json(updateRoute + "?refresh=1");
  assert.equal(available.currentVersion, release.current);
  assert.equal(available.latestVersion, release.good.version);
  assert.equal(available.available, true);
  assert.equal(available.supported, true);
  assert.equal(available.automatic, false);
  const automaticRoute = updateRoute + "/automatic";
  assert.equal((await stranger.request(automaticRoute, "POST", { enabled: true })).status, 403);
  assert.equal((await stranger.request(updateRoute, "POST", { version: release.good.version })).status, 403);
  await unlock(operator);
  assert.equal((await operator.request(automaticRoute, "POST", { enabled: "true" })).status, 400);
  assert.equal((await operator.json(automaticRoute, "POST", { enabled: true })).automatic, true);
  assert.equal((await stranger.request(automaticRoute, "POST", { enabled: false })).status, 403);
  assert.equal((await stranger.request(updateRoute, "POST", { version: release.good.version })).status, 403);
  await mode("corrupt");
  const corrupt = await operator.request(updateRoute, "POST", { version: release.good.version });
  assert.equal(corrupt.status, 422, "The substituted release digest must fail");
  assert.match((await corrupt.json()).error, /digest|SHA-256/i);
  assert.equal((await operator.json(updateRoute + "?poll=1")).currentVersion, release.current);
  assert.equal((await visitor.request("/update-smoke.txt")).status, 404);
  await assertRecords();
  console.log("Operator access, digest rejection and original project data verified");

  await mode("good");
  assert.equal((await operator.request(updateRoute, "POST", { version: release.good.version })).status, 202);
  await waitFor("successful release", async () => (await operator.json(updateRoute + "?poll=1")).currentVersion === release.good.version);
  assert.equal(await (await visitor.request("/update-smoke.txt")).text(), release.good.version);
  await assertRecords();
  const equal = await operator.json(updateRoute + "?refresh=1");
  assert.equal(equal.automatic, true);
  assert.equal(equal.latestVersion, release.good.version);
  assert.equal(equal.available, false);
  const before = await compose("ps", "--quiet", "studio");
  await compose("up", "--detach", "--force-recreate", "--no-deps", "studio");
  assert.notEqual(await compose("ps", "--quiet", "studio"), before);
  await waitFor("replacement container using the selected release", async () =>
    (await operator.json(updateRoute + "?poll=1")).currentVersion === release.good.version);
  assert.equal(await compose("port", "studio", "4173"), "127.0.0.1:" + port);
  await assertRecords();
  console.log("Updated runtime, published address, guest session and saved data survived container recreation");

  await mode("broken");
  await unlock(operator);
  assert.equal((await operator.request(updateRoute, "POST", { version: release.broken.version })).status, 202);
  await waitFor("rollback from the failed trial", async () => {
    const state = await operator.json(updateRoute + "?poll=1");
    return state.currentVersion === release.good.version && state.lastFailure?.version === release.broken.version &&
      state.lastFailure.reason === "startup";
  });
  assert.equal(await compose("exec", "-T", "studio", "cat", "/tmp/update-smoke-trial"), "1");
  await assertRecords();
  assert.equal(await (await visitor.request("/update-smoke.txt")).text(), release.good.version);
  console.log("Failed trial rolled back the release and its SQLite change");
} finally {
  try {
    if (teardown) await compose("down", "--volumes", "--rmi", "local");
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
