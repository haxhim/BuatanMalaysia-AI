// Disposable command doubles for installer-posix.test.mjs. The PATH contains only
// these tools and a small allowlist of standard local file utilities.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const fixtureScript = fileURLToPath(import.meta.url);

const [tool, ...args] = process.argv.slice(2);
const base = process.env.INSTALL_FIXTURE;
if (!base || !fs.existsSync(path.join(base, "fixture.json")))
  throw Error("Missing disposable installer fixture");
const file = (key) => path.join(base, key);
const state = JSON.parse(fs.readFileSync(file("fixture.json"), "utf8"));
const save = () =>
  fs.writeFileSync(file("fixture.json"), JSON.stringify(state));
const exit = (n = 1) => process.exit(n);
const print = (s) => process.stdout.write(s + "\n");
const quote = (v) => "'" + v.replaceAll("'", "'\\''") + "'";
const elevated = process.env.FIXTURE_SUDO === "1";
fs.appendFileSync(
  file("trace"),
  JSON.stringify({
    tool,
    args,
    elevated,
    cwd: process.cwd(),
    project: process.env.COMPOSE_PROJECT_NAME,
  }) + "\n",
);
function shim(name, location = file("bin/" + name)) {
  fs.mkdirSync(path.dirname(location), { recursive: true });
  fs.writeFileSync(
    location,
    "#!/bin/sh\nexec " +
      quote(process.execPath) +
      " " +
      quote(fixtureScript) +
      " " +
      quote(name) +
      ' "$@"\n',
    { mode: 0o755 },
  );
}
function packages() {
  if (state.rejectPackages) exit(34);
  if (args.some((v) => ["docker-ce", "docker"].includes(v))) {
    shim("docker");
    shim("dockerd");
  }
  if (
    args.some((v) =>
      [
        "docker-compose",
        "docker-compose-v2",
        "docker-compose-plugin",
        "docker-cli-compose",
      ].includes(v),
    )
  )
    state.compose = true;
  save();
}
function desktop() {
  shim(
    "docker",
    file("system/Applications/Docker.app/Contents/Resources/bin/docker"),
  );
  shim("docker");
  state.compose = true;
  save();
}
function compose(commands) {
  if (!state.compose) exit();
  if (commands[0] === "version") {
    print("v2.39.1");
    return;
  }
  if (
    commands[0] !== "-f" ||
    commands[1] !== file("Studio with spaces/compose.yaml")
  )
    exit(36);
  const [cmd, ...flags] = commands.slice(2);
  switch (cmd) {
    case "config":
      print("name: test-isolated");
      return;
    case "up":
      if (state.failUp) exit(45);
      state.service = "running";
      save();
      return;
    case "stop":
      state.service = "exited";
      save();
      return;
    case "ps":
      if (flags.includes("--quiet")) {
        if (state.service) print("832a595b");
      } else
        print(
          state.service ? "studio  " + state.service : "SERVICE STATE HEALTH",
        );
      return;
    case "port":
      print(state.binding);
      return;
    case "logs":
      print("Studio sample log");
      return;
    default:
      exit(37);
  }
}
switch (tool) {
  case "uname":
    print(args[0] === "-m" ? state.arch : state.os);
    break;
  case "id":
    print(state.uid);
    break;
  case "docker": {
    const a = args[0] === "--host" ? args.slice(2) : args;
    switch (a[0]) {
      case "context":
        print(a[1] === "show" ? state.context : state.endpoint);
        break;
      case "info":
        if (!state.ready || (state.onlyRoot && !elevated)) exit();
        break;
      case "compose":
        compose(a.slice(1));
        break;
      case "ps":
        if (
          !a.includes("label=com.docker.compose.project=test-isolated") ||
          !a.includes("label=com.docker.compose.service=studio") ||
          !a.includes("label=com.docker.compose.oneoff=False")
        )
          exit(38);
        print(state.matchingContainers ?? "832a595b");
        break;
      case "start":
        if (a[1] !== "832a595b") exit(38);
        state.service = "running";
        save();
        break;
      case "port":
        if (a[1] !== "832a595b" || a[2] !== "4173/tcp") exit(38);
        print(state.binding);
        break;
      case "inspect":
        if (state.hangInspect) setInterval(() => {}, 60000);
        else print(state.service + " " + state.health);
        break;
      default:
        exit(38);
    }
    break;
  }
  case "docker-compose":
    compose(args);
    break;
  case "sudo": {
    if (state.denyAdmin) exit(41);
    if (args.includes("-v")) break;
    const first = args.indexOf("--");
    if (first < 0) exit(39);
    const [cmd, ...rest] = args.slice(first + 1);
    if (path.isAbsolute(cmd) && !cmd.startsWith(base + path.sep)) exit(73);
    const response = spawnSync(cmd, rest, {
      env: { ...process.env, FIXTURE_SUDO: "1" },
      stdio: "inherit",
    });
    exit(response.status ?? 1);
    break;
  }
  case "apt-get":
    if (args.includes("install")) packages();
    break;
  case "apt-cache":
    if (args.at(-1) === "docker-compose-v2" && state.distroCompose)
      print("Package: docker-compose-v2");
    else if (
      fs.existsSync(file("system/etc/apt/sources.list.d/docker.sources"))
    )
      print("Package: " + args.at(-1));
    else exit(100);
    break;
  case "dpkg-query":
    if (state.distroCompose) print("installed");
    else exit();
    break;
  case "dpkg":
    print("amd64");
    break;
  case "rpm":
    break;
  case "dnf":
  case "pacman":
  case "apk":
    packages();
    break;
  case "gpg":
    print(
      "pub:::::::::\nfpr:::::::::" +
        (state.badKey
          ? "0000"
          : args.at(-1).endsWith(".asc")
            ? "9DC858229FC7DD38854AE2D88D81803C0EBFCD88"
            : "060A61C51B558A7F742B77AAC52FEB6B621E9F35") +
        ":",
    );
    break;
  case "install": {
    const dest = args.at(-1);
    if (!dest.startsWith(base + path.sep)) exit(73);
    if (args.includes("-d")) fs.mkdirSync(dest, { recursive: true });
    else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(args.at(-2), dest);
    }
    break;
  }
  case "curl": {
    if (args.includes("--output")) {
      const dest = args[args.indexOf("--output") + 1];
      if (!dest.startsWith(base + path.sep)) exit(73);
      fs.writeFileSync(dest, args.at(-1));
    }
    break;
  }
  case "systemctl":
  case "rc-service":
  case "service":
    if (args.includes("start") && state.startPossible) state.ready = true;
    save();
    break;
  case "brew":
  case "DesktopInstall":
    desktop();
    break;
  case "hdiutil": {
    if (args[0] === "attach") {
      const mount = args[args.indexOf("-mountpoint") + 1];
      if (!mount.startsWith(base + path.sep)) exit(73);
      shim(
        "DesktopInstall",
        path.join(mount, "Docker.app/Contents/MacOS/install"),
      );
    }
    break;
  }
  case "sysctl":
    print(state.translated ? "1" : "0");
    break;
  case "spctl":
  case "codesign":
    if (state.badSignature) exit(22);
    break;
  case "open":
    if (args[0] === "-a" && state.startPossible) {
      state.ready = true;
      save();
    }
    break;
  default:
    exit(47);
}
