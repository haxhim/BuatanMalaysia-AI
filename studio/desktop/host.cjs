const { execFile } = require("node:child_process");
const { existsSync } = require("node:fs");
const { join, delimiter, isAbsolute } = require("node:path");
const { homedir } = require("node:os");
const { promisify } = require("node:util");
const { setTimeout: wait } = require("node:timers/promises");

function binary(tool) {
  const windows = process.platform === "win32";
  const filename = tool + (windows ? ".exe" : "");
  const folders = windows
    ? [
        join(
          process.env.ProgramFiles || "C:\\Program Files",
          "Docker",
          "Docker",
          "resources",
          "bin",
        ),
        join(
          process.env.LOCALAPPDATA || "",
          "Programs",
          "DockerDesktop",
          "resources",
          "bin",
        ),
        join(process.env.ProgramFiles || "C:\\Program Files", "Tailscale"),
      ]
    : [
        "/Applications/Tailscale.app/Contents/MacOS",
        "/usr/local/bin",
        "/usr/bin",
        "/opt/homebrew/bin",
        join(homedir(), ".docker", "bin"),
        "/Applications/Docker.app/Contents/Resources/bin",
      ];
  const candidates = [...folders, ...(process.env.PATH || "").split(delimiter)];
  const found = candidates
    .filter((dir) => isAbsolute(dir))
    .map((dir) => join(dir, filename))
    .find((p) => existsSync(p));
  if (!found) throw new Error(tool + "-missing");
  return found;
}

async function command(tool, args, options = {}) {
  const exe = binary(tool);
  const env = { ...process.env };
  env.PATH = [require("node:path").dirname(exe), env.PATH].join(delimiter);
  for (const key of Object.keys(env)) {
    if (
      /^(COMPOSE_|STUDIO_|BUSINESS_|PUBLIC_ORIGIN$|PROVIDER_ORIGINS$|AI_)/i.test(
        key,
      )
    )
      delete env[key];
  }
  const { stdout } = await promisify(execFile)(exe, args, {
    env,
    windowsHide: true,
    timeout: 12000,
    maxBuffer: 1024 * 1024,
    ...options,
  });
  return stdout.trim();
}

function originFor(port) {
  const number = Number(port);
  if (!/^[1-9]\d{3,4}$/.test(String(port)) || number < 1024 || number > 65535)
    throw new Error("port");
  return "http://127.0.0.1:" + number;
}
async function verify(port) {
  const reply = await fetch(originFor(port) + "/", {
    redirect: "error",
    signal: AbortSignal.timeout(2000),
  });
  if (!reply.ok || !reply.headers.get("content-type")?.startsWith("text/html"))
    return false;
  if (reply.headers.get("x-studio-paused") === "1") return true;
  const reader = reply.body.getReader();
  const bytes = [];
  for (let n = 0; n < 16384; ) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes.push(chunk.value);
    n += chunk.value.length;
  }
  await reader.cancel();
  const page = Buffer.concat(bytes).toString();
  return (
    page.includes("BuatanMalaysia AI") &&
    page.includes("/assets/studio.js") &&
    page.includes('id="root"')
  );
}

function describe(line) {
  const [id, project, name, status, ip, port] = line.split("|");
  if (
    !/^[a-f0-9]{64}$/.test(id) ||
    !/^[a-z0-9][a-z0-9._-]*$/.test(project) ||
    !/^\/[a-zA-Z0-9._-]+$/.test(name) ||
    ip !== "127.0.0.1"
  )
    return null;
  try {
    originFor(port);
  } catch {
    return null;
  }
  return { id, project, port: Number(port), running: status === "running" };
}

// Inspect only the Compose service labels and published loopback binding.
// Never read a container's environment, mount Docker's socket, or load a checkout's scripts.
async function containers(run = command) {
  const docker = (...args) => run("docker", args);
  const endpoint =
    process.env.DOCKER_HOST ||
    (await docker(
      "context",
      "inspect",
      "--format",
      "{{.Endpoints.docker.Host}}",
    ));
  if (!/^(unix:\/\/\/|npipe:\/\/\/)/.test(endpoint)) throw new Error("remote");
  const ids = (
    await docker(
      "ps",
      "-aq",
      "--no-trunc",
      "--filter",
      "label=com.docker.compose.service=studio",
    )
  )
    .split(/\r?\n/)
    .filter(Boolean);
  if (!ids.length) return [];
  if (ids.some((id) => !/^[a-f0-9]{64}$/.test(id))) throw new Error("invalid");
  const format =
    '{{.Id}}|{{index .Config.Labels "com.docker.compose.project"}}|{{.Name}}|{{.State.Status}}|{{with index .HostConfig.PortBindings "4173/tcp"}}{{(index . 0).HostIp}}|{{(index . 0).HostPort}}{{end}}';
  const rows = await docker(
    "inspect",
    "--type",
    "container",
    "--format",
    format,
    ...ids,
  );
  return rows.split(/\r?\n/).map(describe).filter(Boolean);
}

async function waitForStudio(port) {
  for (let tries = 0; tries < 60; tries++) {
    if (await verify(port).catch(() => false)) return;
    await wait(1000);
  }
  throw new Error("unavailable");
}
async function createHost(folder, run = command) {
  if ((await containers(run)).length) throw new Error("exists");
  // An orphaned volume can contain a newer installation. Never attach or replace it implicitly.
  const names = await run("docker", ["volume", "ls", "-q"]);
  if (
    names.split(/\r?\n/).some((n) => n === "buatanmalaysia-studio_studio-state")
  )
    throw new Error("volume");
  await run(
    "docker",
    [
      "compose",
      "--project-name",
      "buatanmalaysia-studio",
      "--file",
      join(folder, "compose.yaml"),
      "up",
      "--no-recreate",
      "--build",
      "--detach",
      "--wait",
      "--wait-timeout",
      "100",
      "studio",
    ],
    { cwd: folder, timeout: 900000, maxBuffer: 8388608 },
  );
}

module.exports = {
  binary,
  command,
  containers,
  describe,
  originFor,
  verify,
  waitForStudio,
  createHost,
};
