// Validate the shipping app, including its helper binaries. Test launch only
// on matching hardware so this check never depends on Rosetta.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const arch = process.argv[2] || process.arch;
assert.equal(process.platform, "darwin");
assert.ok(["arm64", "x64"].includes(arch));
const expected = arch === "arm64" ? "arm64" : "x86_64";
const app = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "dist",
  arch === "arm64" ? "mac-arm64" : "mac",
  "Buma AI Studio.app",
);
const executable = join(app, "Contents/MacOS/Buma AI Studio");
const run = (bin, ...args) =>
  execFileSync(bin, args, { encoding: "utf8" }).trim();
run("/usr/bin/codesign", "--verify", "--deep", "--strict", app);
const native = new Set();
for (const file of await readdir(app, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!file.isFile()) continue;
  const path = join(file.parentPath, file.name);
  if (!run("/usr/bin/file", "-b", path).includes("Mach-O")) continue;
  assert.equal(run("/usr/bin/lipo", "-archs", path), expected, path);
  native.add(path);
}
assert.ok(
  native.has(executable) &&
    native.has(join(app, "Contents/Resources/runtime/node")),
);
console.log("Verified", native.size, "native components for", arch);
const armHost = run("/usr/sbin/sysctl", "-in", "hw.optional.arm64") === "1";
if (armHost !== (arch === "arm64")) {
  if (process.env.CI)
    throw Error("Use a native Mac runner for the launch test.");
  console.log("Static checks only. Run the launch test on matching hardware.");
} else {
  const profile = await mkdtemp(join(tmpdir(), "buma-packaged-"));
  const child = spawn(executable, ["--user-data-dir=" + profile], {
    env: {
      ...process.env,
      PATH: profile,
      DOCKER_HOST: "ssh://disabled-for-tests",
    },
    stdio: "ignore",
  });
  const closed = once(child, "exit");
  try {
    let port;
    for (
      let i = 0;
      i < 300 && child.exitCode === null && !child.signalCode;
      i++
    ) {
      await delay(200);
      try {
        port = JSON.parse(
          await readFile(join(profile, "studio.json"), "utf8"),
        ).localPort;
      } catch {
        continue;
      }
      if (port) break;
    }
    assert.ok(
      Number.isInteger(port) && port >= 1024 && port <= 65535,
      "Desktop runtime failed to start",
    );
    const url = "http://127.0.0.1:" + port;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 403);
    assert.ok((await stat(join(profile, "workspace/studio.sqlite"))).size > 0);
    console.log(
      "Native desktop started with an isolated workspace and no system tools",
    );
  } finally {
    if (child.exitCode === null && !child.signalCode) child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), 12000);
    await closed;
    clearTimeout(timer);
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
