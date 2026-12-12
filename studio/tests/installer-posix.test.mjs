import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { constants } from "node:fs";
import {
  access,
  copyFile,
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
    "base64",
    "cat",
    "chmod",
    "cp",
    "date",
    "dirname",
    "grep",
    "mkdir",
    "mktemp",
    "mv",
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
    async run(action, extra = {}, tty = false, entry = link) {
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
        const args = [entry, ...(action ? [action] : [])];
        let flags = args;
        if (tty) {
          const recorderArgs =
            process.platform === "linux"
              ? [
                  "-q",
                  "-e",
                  "-c",
                  "exec /bin/sh " + args.map(quote).join(" "),
                  "/dev/null",
                ]
              : ["-q", "/dev/null", "/bin/sh", ...args];
          // BSD script cannot configure the socket used by Node for piped stdin.
          flags = [
            "-c",
            'exec /usr/bin/script "$@" </dev/null',
            "terminal-test",
            ...recorderArgs,
          ];
        }
        const { stdout, stderr } = await execute("/bin/sh", flags, {
          env,
          cwd: folder,
          timeout: 20000,
          maxBuffer: 4 * 1024 * 1024,
        });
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

const brand = new URL("../public/brand/", import.meta.url);
async function launcherFiles(f, layout) {
  const assets = path.join(f.project, layout);
  await mkdir(assets, { recursive: true });
  for (const name of [
    "buma-setup.html",
    "buma-shortcut.sh",
    "buma.png",
    "buma.icns",
  ])
    await copyFile(
      new URL("../scripts/" + name, import.meta.url),
      path.join(assets, name),
    );
  await mkdir(path.join(f.folder, "Desktop"));
  return { HOME: f.folder, XDG_DATA_HOME: path.join(f.folder, "User data") };
}

posix(
  "Linux installs both shortcuts without overwriting a user's desktop file",
  async (t) => {
    const f = await fixture(t);
    const env = await launcherFiles(f, "scripts");
    const desktop = path.join(f.folder, "Desktop/buma-ai.desktop");
    const menu = path.join(env.XDG_DATA_HOME, "applications/buma-ai.desktop");
    success(await f.run("shortcut", env));
    const entry = await readFile(menu, "utf8");
    assert.ok(entry.includes('Exec=/bin/sh "' + f.command + '" launch'));
    assert.ok(entry.includes("Icon=" + f.project + "/scripts/buma.png"));
    assert.equal(await readFile(desktop, "utf8"), entry);
    await access(menu, constants.X_OK);
    await writeFile(desktop, "custom");
    success(await f.run("shortcut", env));
    assert.equal(await readFile(desktop, "utf8"), "custom");
    assert.ok(!invoked(await f.trace(), "docker"));
    success(await f.run("launch", env));
    assert.ok(invoked(await f.trace(), "docker", "up", "--no-recreate"));
  },
);

posix(
  "macOS launches without a terminal and keeps the existing service",
  async (t) => {
    const f = await fixture(t, { os: "Darwin" });
    const env = await launcherFiles(f, "studio/scripts");
    success(await f.run("shortcut", env));
    const contents = path.join(f.folder, "Desktop/Buma AI.app/Contents");
    await access(path.join(contents, "MacOS/Buma"), constants.X_OK);
    assert.equal(
      await readFile(path.join(contents, "Resources/studio-project"), "utf8"),
      "test-isolated\n",
    );
    const entry = path.join(contents, "Resources/install.sh");
    success(
      await f.run("launch", { ...env, BMAI_NO_BROWSER: "0" }, false, entry),
    );
    const trace = await f.trace();
    assert.ok(invoked(trace, "docker", "start", "832a595b"));
    assert.ok(!invoked(trace, "docker", "--build"));
    const page = trace.find(
      (call) => call.tool === "open" && call.args[0].endsWith("/launch.html"),
    );
    assert.ok(page);
    const css = await readFile(
      path.join(path.dirname(page.args[0]), "status.css"),
      "utf8",
    );
    assert.match(css, /--stage:ready/);
    assert.ok(css.includes("http://127.0.0.1:43179/"));
    await f.change({ matchingContainers: "832a595b\nabc672df" });
    failed(await f.run("launch", env, false, entry));
    assert.equal(
      (await f.trace()).filter(
        (op) => op.tool === "docker" && op.args[0] === "start",
      ).length,
      1,
    );
  },
);

posix("a desktop click cannot install missing system software", async (t) => {
  const f = await fixture(t, { engine: false });
  failed(await f.run("launch"));
  const trace = await f.trace();
  for (const name of ["sudo", "apt-get", "brew", "curl"])
    assert.ok(!invoked(trace, name));
});

async function copyMascot(project, layout) {
  const destination = path.join(project, layout);
  await mkdir(destination, { recursive: true });
  for (const name of ["mascot-cli.txt", "mascot-pixel.png"])
    await copyFile(new URL(name, brand), path.join(destination, name));
  return destination;
}

posix(
  "install shows the supplied mascot before Docker in both source and portable paths",
  async (t) => {
    const art = (
      await readFile(new URL("mascot-cli.txt", brand), "utf8")
    ).trimEnd();
    const terminal = {
      TERM: "xterm-256color",
      TERM_PROGRAM: "iTerm.app",
      TERM_PROGRAM_VERSION: "3.5",
    };
    for (const [folder, action] of [
      ["studio/public/brand", undefined],
      ["local-dist/brand", "install"],
    ]) {
      const f = await fixture(t);
      await copyMascot(f.project, folder);
      const output = success(await f.run(action, terminal));
      assert.ok(output.includes(art));
      assert.ok(
        output.indexOf(art) < output.indexOf("Building and starting Studio."),
      );
      assert.doesNotMatch(output, /\x1b|iVBORw0KGgo/);
      for (const short of ["status", "off", "help"])
        assert.ok(!success(await f.run(short, terminal)).includes(art));
    }
    const missing = await fixture(t);
    assert.match(success(await missing.run()), /Studio is ready/);
  },
);

posix(
  "interactive terminals render the mascot in colour or transfer the original PNG in bounded frames",
  async (t) => {
    try {
      await access("/usr/bin/script", constants.X_OK);
    } catch {
      t.skip("The optional terminal test requires the system script utility");
      return;
    }
    const f = await fixture(t);
    const destination = await copyMascot(f.project, "local-dist/brand");
    const png = await readFile(path.join(destination, "mascot-pixel.png"));
    const art = (
      await readFile(path.join(destination, "mascot-cli.txt"), "utf8")
    ).trimEnd();
    const terminal = {
      TERM: "xterm-256color",
      TERM_PROGRAM: "iTerm.app",
      TERM_PROGRAM_VERSION: "3.5",
      LANG: "C.UTF-8",
    };
    const native = await f.run("install", terminal, true);
    assert.equal(
      native.code,
      0,
      "The simulated graphical installation must finish",
    );
    assert.ok(native.out.includes("\x1b]1337;MultipartFile=inline=1;"));
    assert.ok(native.out.includes("\x1b]1337;FileEnd\x07"));
    const chunks = [
      ...native.out.matchAll(/\x1b\]1337;FilePart=([A-Za-z0-9+/=]+)\x07/g),
    ].map((match) => match[1]);
    assert.ok(chunks.length > 1 && chunks.every((v) => v.length <= 32768));
    assert.ok(
      Buffer.from(chunks.join(""), "base64").equals(png),
      "The terminal must receive the supplied PNG unchanged",
    );
    const monochrome = await f.run(
      "install",
      { ...terminal, NO_COLOR: "" },
      true,
    );
    assert.ok(monochrome.out.replaceAll("\r", "").includes(art));
    assert.ok(
      !monochrome.out.includes("\x1b") &&
        !monochrome.out.includes("iVBORw0KGgo"),
    );
    const dumb = await f.run("install", { ...terminal, TERM: "dumb" }, true);
    assert.ok(dumb.out.replaceAll("\r", "").includes(art));
    const text = await f.run(
      "install",
      { ...terminal, TERM_PROGRAM: "Apple_Terminal" },
      true,
    );
    assert.ok(text.out.includes("\x1b[33m") && text.out.includes("█"));
    assert.ok(!text.out.includes("FilePart="));
    await writeFile(
      path.join(f.folder, "bin/wezterm"),
      '#!/bin/sh\nprintf "Native WezTerm <%s>\\n" "$@"\n',
      { mode: 0o755 },
    );
    const wez = await f.run(
      "install",
      { ...terminal, TERM_PROGRAM: "WezTerm" },
      true,
    );
    assert.ok(
      wez.out.includes("Native WezTerm <imgcat>") &&
        wez.out.includes(path.join(destination, "mascot-pixel.png")),
    );
    const pipe = await f.run("install", {
      ...terminal,
      TERM_PROGRAM: "WezTerm",
    });
    assert.ok(pipe.out.includes(art) && !pipe.out.includes("Native WezTerm"));
  },
);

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
