import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { constants } from "node:fs";
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execute = promisify(execFile);
const original = fileURLToPath(new URL("../../install.sh", import.meta.url));
const double = fileURLToPath(
  new URL("./installer-posix.fixture.mjs", import.meta.url),
);
const quote = (v) => "'" + v.replaceAll("'", "'\\''") + "'";
const posix = process.platform === "win32" ? test.skip : test;

async function fixture(t, overrides = {}) {
  const folder = await realpath(
    await mkdtemp(path.join(tmpdir(), "buatan-installer-test-")),
  );
  t.after(() => rm(folder, { recursive: true, force: true }));
  const state = {
    os: "Linux",
    distribution: "ubuntu",
    codename: "noble",
    arch: "x86_64",
    uid: "501",
    engine: true,
    ready: true,
    compose: true,
    endpoint: "unix:///var/run/docker.sock",
    context: "default",
    binding: "127.0.0.1:43179",
    health: "healthy",
    service: "",
    startPossible: true,
    ...overrides,
  };
  const bin = path.join(folder, "bin");
  const project = path.join(folder, "Studio with spaces");
  const system = path.join(folder, "system");
  const command = path.join(project, "install.sh");
  const tmp = path.join(folder, "temp files");
  const release = path.join(system, "etc/os-release");
  await Promise.all(
    [
      bin,
      project,
      tmp,
      path.dirname(release),
      path.join(system, "run/systemd/system"),
    ].map((p) => mkdir(p, { recursive: true })),
  );
  await writeFile(
    release,
    "ID=" +
      state.distribution +
      '\nVERSION_CODENAME="' +
      state.codename +
      '"\n',
  );
  const substitutions =
    /\/Applications\/Docker\.app|\/(?:opt\/homebrew|usr\/local)\/bin\/brew|\/etc\/os-release|\/etc\/apt\/(?:keyrings|sources\.list\.d)|\/etc\/yum\.repos\.d|\/(?:usr\/)?lib\/systemd\/system\/docker\.service|\/etc\/init\.d\/docker|\/run\/systemd\/system/g;
  // Map only absolute OS inventory paths to the fixture. Privileged commands, all
  // package managers, HTTP, Docker and the macOS installer are isolated doubles.
  await writeFile(
    command,
    (await readFile(original, "utf8")).replace(
      substitutions,
      (p) => system + p,
    ),
    { mode: 0o755 },
  );
  await writeFile(
    path.join(project, "compose.yaml"),
    "services:\n  studio: {}\n",
  );
  await writeFile(path.join(folder, "fixture.json"), JSON.stringify(state));
  await writeFile(path.join(folder, "trace"), "");
  for (const util of [
    "awk",
    "cat",
    "chmod",
    "date",
    "dirname",
    "grep",
    "mkdir",
    "mktemp",
    "printenv",
    "readlink",
    "rm",
    "sleep",
  ]) {
    const absolute = execFileSync(
      "/bin/sh",
      ["-c", 'command -v "$1"', "installer-test", util],
      { encoding: "utf8" },
    ).trim();
    await symlink(absolute, path.join(bin, util));
  }
  for (const tool of [
    "uname",
    "id",
    "sudo",
    "apt-get",
    "apt-cache",
    "dpkg-query",
    "dpkg",
    "dnf",
    "rpm",
    "pacman",
    "apk",
    "gpg",
    "curl",
    "install",
    "systemctl",
    "open",
    "sysctl",
    "spctl",
    "codesign",
    "hdiutil",
    ...(state.engine ? ["docker"] : []),
    ...(state.daemon ? ["dockerd"] : []),
    ...(state.brew ? ["brew"] : []),
  ]) {
    await writeFile(
      path.join(bin, tool),
      "#!/bin/sh\nexec " +
        quote(process.execPath) +
        " " +
        quote(double) +
        " " +
        quote(tool) +
        ' "$@"\n',
      { mode: 0o755 },
    );
  }
  const link = path.join(folder, "installer link");
  await symlink(command, link);
  return {
    folder,
    command,
    project,
    state,
    async run(action, extra = {}) {
      const env = {
        PATH: bin,
        INSTALL_FIXTURE: folder,
        TMPDIR: tmp,
        COMPOSE_PROJECT_NAME: "test-isolated",
        STUDIO_PORT: "51234",
        AI_API_KEY: "private-test-value",
        BMAI_WAIT_SECONDS: "2",
        BMAI_NO_BROWSER: "1",
        ...extra,
      };
      try {
        const { stdout, stderr } = await execute(
          "/bin/sh",
          [link, ...(action ? [action] : [])],
          { env, cwd: folder, timeout: 20000 },
        );
        return { code: 0, out: stdout + stderr };
      } catch (e) {
        if (e.killed)
          throw Error("Installer did not complete within its time bound");
        return { code: e.code, out: e.stdout + e.stderr };
      }
    },
    async trace() {
      return (await readFile(path.join(folder, "trace"), "utf8"))
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((entry) => JSON.parse(entry));
    },
    async change(values) {
      const f = path.join(folder, "fixture.json");
      await writeFile(
        f,
        JSON.stringify({ ...JSON.parse(await readFile(f, "utf8")), ...values }),
      );
    },
  };
}
function success(r) {
  assert.equal(r.code, 0, r.out);
  return r.out;
}
function failed(r) {
  assert.notEqual(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /Studio is ready/);
  return r.out;
}
function invoked(trace, tool, ...parts) {
  return trace.some(
    (op) => op.tool === tool && parts.every((arg) => op.args.includes(arg)),
  );
}

posix(
  "POSIX help, syntax and unknown commands require no Docker or escalation",
  async (t) => {
    await access(original, constants.X_OK);
    await execute("/bin/sh", ["-n", original]);
    const f = await fixture(t, { engine: false });
    const help = success(await f.run("help"));
    assert.match(help, /BuatanMalaysia AI by Hex/);
    assert.match(help, /stop.*off/);
    assert.doesNotMatch(help, /\x1b/);
    assert.equal((await f.run("unrecognized")).code, 2);
    assert.deepEqual(await f.trace(), []);
  },
);

posix(
  "healthy local context reuses Docker, volumes and actual port from any working directory",
  async (t) => {
    const f = await fixture(t, {
      context: "existing context",
      endpoint: "unix:///tmp/my-engine.sock",
    });
    const first = success(await f.run());
    assert.match(first, /http:\/\/127\.0\.0\.1:43179\//);
    assert.doesNotMatch(first, /51234|private-test-value/);
    for (const action of [
      "status",
      "off",
      "start",
      "stop",
      "restart",
      "logs",
      "install",
    ])
      success(await f.run(action));
    const ops = await f.trace();
    assert.ok(invoked(ops, "docker", "--build", "up", "studio"));
    assert.ok(invoked(ops, "docker", "logs", "--tail", "100"));
    const compose = ops.filter(
      (op) => op.args[0] === "compose" && op.args.includes("-f"),
    );
    assert.ok(
      compose.every(
        (op) =>
          op.cwd === f.project &&
          op.project === "test-isolated" &&
          op.args.includes(path.join(f.project, "compose.yaml")),
      ),
    );
    assert.ok(
      !ops.some(
        (op) =>
          ["sudo", "curl", "brew", "open", "apt-get", "dnf"].includes(
            op.tool,
          ) ||
          ["down", "-v", "--volumes", "use"].some((v) => op.args.includes(v)),
      ),
    );
  },
);

posix(
  "remote Docker settings and unavailable custom engines never redirect a local install",
  async (t) => {
    const f = await fixture(t, { engine: false });
    for (const host of [
      "ssh://sensitive@example.invalid",
      "tcp://localhost:80@private.invalid:2375",
    ]) {
      const result = failed(await f.run("install", { DOCKER_HOST: host }));
      assert.match(result, /local Docker/);
      assert.doesNotMatch(result, /private.invalid|sensitive/);
    }
    assert.ok(!invoked(await f.trace(), "sudo"));
    const existing = await fixture(t, {
      ready: false,
      endpoint: "unix:///tmp/my-context.sock",
    });
    assert.match(
      failed(await existing.run("start")),
      /selected local Docker context/,
    );
    assert.ok(!invoked(await existing.trace(), "systemctl"));
    await existing.change({ endpoint: "ssh://sensitive@example.invalid" });
    assert.match(failed(await existing.run("install")), /endpoint is remote/);
  },
);

posix(
  "macOS installs the native verified DMG or the Homebrew cask and waits for Desktop",
  async (t) => {
    for (const [arch, translated, brew, suffix] of [
      ["arm64", false, false, "arm64"],
      ["x86_64", false, false, "amd64"],
      ["x86_64", true, false, "arm64"],
      ["arm64", false, true, ""],
    ]) {
      await t.test(
        brew ? "Homebrew" : arch + (translated ? " via Rosetta" : ""),
        async (sub) => {
          const f = await fixture(sub, {
            os: "Darwin",
            arch,
            translated,
            brew,
            engine: false,
            compose: false,
            ready: false,
          });
          const out = success(await f.run());
          assert.match(out, /http:\/\/127\.0\.0\.1:43179\//);
          const ops = await f.trace();
          if (brew) {
            assert.ok(invoked(ops, "brew", "--cask", "docker-desktop"));
            assert.ok(!invoked(ops, "curl"));
          } else {
            assert.ok(
              invoked(
                ops,
                "curl",
                "https://desktop.docker.com/mac/main/" + suffix + "/Docker.dmg",
                "--proto-redir",
                "=https",
              ),
            );
            assert.ok(invoked(ops, "codesign", "--strict"));
            assert.ok(invoked(ops, "spctl", "--assess"));
            assert.ok(invoked(ops, "DesktopInstall"));
            assert.ok(invoked(ops, "hdiutil", "detach"));
          }
          assert.ok(invoked(ops, "open", "-a"));
          assert.ok(!ops.some((op) => op.args.includes("--accept-license")));
        },
      );
    }
  },
);

posix(
  "macOS rejects an untrusted publisher and preserves first-run consent",
  async (t) => {
    const bad = await fixture(t, {
      os: "Darwin",
      engine: false,
      ready: false,
      badSignature: true,
    });
    assert.match(failed(await bad.run()), /verify Docker Inc/);
    assert.ok(!invoked(await bad.trace(), "DesktopInstall"));
    assert.ok(invoked(await bad.trace(), "hdiutil", "detach"));
    const waiting = await fixture(t, {
      os: "Darwin",
      brew: true,
      engine: false,
      ready: false,
      startPossible: false,
    });
    assert.match(
      failed(await waiting.run("install", { BMAI_WAIT_SECONDS: "1" })),
      /Finish Desktop setup/,
    );
  },
);

posix(
  "Linux installs Engine and Compose from signed packages for supported distributions",
  async (t) => {
    for (const [distribution, packageManager, repo] of [
      ["ubuntu", "apt-get", "ubuntu"],
      ["debian", "apt-get", "debian"],
      ["fedora", "dnf", "fedora"],
      ["rocky", "dnf", "rhel"],
      ["almalinux", "dnf", "alma"],
      ["arch", "pacman", ""],
      ["alpine", "apk", ""],
    ]) {
      await t.test(distribution, async (sub) => {
        const f = await fixture(sub, {
          distribution,
          engine: false,
          ready: false,
          compose: false,
        });
        assert.match(success(await f.run()), /Studio is ready/);
        const ops = await f.trace();
        assert.ok(
          invoked(
            ops,
            packageManager,
            ...{
              "apt-get": ["--no-remove", "docker-ce", "docker-compose-plugin"],
              dnf: ["--setopt=gpgcheck=1", "docker-compose-plugin"],
              pacman: ["docker", "docker-compose"],
              apk: ["docker", "docker-cli-compose"],
            }[packageManager],
          ),
        );
        if (repo) {
          assert.ok(
            invoked(
              ops,
              "curl",
              "https://download.docker.com/linux/" + repo + "/gpg",
            ),
          );
          assert.ok(invoked(ops, "gpg", "--show-keys"));
        }
        if (packageManager === "apt-get") {
          const data = await readFile(
            path.join(f.folder, "system/etc/apt/sources.list.d/docker.sources"),
            "utf8",
          );
          assert.match(data, /Signed-By: .*keyrings\/docker\.asc/);
          assert.match(data, /Architectures: amd64/);
        }
        assert.ok(invoked(ops, "systemctl", "start", "docker"));
      });
    }
  },
);

posix(
  "missing Compose alone, system socket privileges and first-run package errors are handled separately",
  async (t) => {
    const plugin = await fixture(t, { compose: false, distroCompose: true });
    success(await plugin.run("start"));
    const ops = await plugin.trace();
    assert.ok(invoked(ops, "apt-get", "install", "docker-compose-v2"));
    assert.ok(!invoked(ops, "apt-get", "docker-ce"));
    const privileged = await fixture(t, {
      daemon: true,
      ready: false,
      onlyRoot: true,
    });
    success(await privileged.run());
    const calls = await privileged.trace();
    assert.ok(
      calls.some(
        (op) =>
          op.tool === "sudo" &&
          op.args.includes("compose") &&
          op.args.some(
            (v) =>
              v.startsWith("--preserve-env=") &&
              v.includes("COMPOSE_PROJECT_NAME") &&
              v.includes("STUDIO_PORT"),
          ),
      ),
    );
    assert.ok(!JSON.stringify(calls).includes("private-test-value"));
    const badKey = await fixture(t, {
      engine: false,
      ready: false,
      badKey: true,
    });
    assert.match(failed(await badKey.run()), /unexpected fingerprint/);
    assert.ok(!invoked(await badKey.trace(), "apt-get", "docker-ce"));
    const deny = await fixture(t, { engine: false, denyAdmin: true });
    assert.notEqual((await deny.run()).code, 0);
    assert.ok(!invoked(await deny.trace(), "apt-get"));
    const unsupported = await fixture(t, {
      engine: false,
      distribution: "unknown",
    });
    assert.match(
      failed(await unsupported.run()),
      /https:\/\/docs\.docker\.com\/engine\/install/,
    );
  },
);

posix(
  "never reports success for failed builds, unhealthy processes or unavailable port bindings",
  async (t) => {
    const f = await fixture(t, { failUp: true });
    assert.equal((await f.run()).code, 45);
    await f.change({ failUp: false, health: "unhealthy" });
    assert.match(failed(await f.run("start")), /failed its health check/);
    await f.change({ health: "starting" });
    assert.match(
      failed(await f.run("start", { BMAI_WAIT_SECONDS: "1" })),
      /not become ready/,
    );
    await f.change({ health: "healthy", binding: "192.168.10.30:8080" });
    assert.match(failed(await f.run("start")), /port mapping is unavailable/);
    await f.change({ binding: "[::1]:61780" });
    assert.match(success(await f.run("start")), /http:\/\/\[::1\]:61780\//);
    await f.change({ hangInspect: true });
    assert.match(
      failed(await f.run("start", { BMAI_WAIT_SECONDS: "1" })),
      /not become ready/,
    );
  },
);
