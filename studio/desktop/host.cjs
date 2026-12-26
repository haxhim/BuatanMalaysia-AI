const { spawn, execFile } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { existsSync } = require("node:fs");
const { mkdir, readFile } = require("node:fs/promises");
const { join, delimiter, isAbsolute } = require("node:path");
const { parseEnv, promisify } = require("node:util");

function tailscale() {
  const windows = process.platform === "win32";
  const filename = windows ? "tailscale.exe" : "tailscale";
  const locations = windows
    ? [join(process.env.ProgramFiles || "C:\\Program Files", "Tailscale")]
    : [
        "/usr/local/bin",
        "/opt/homebrew/bin",
        "/usr/bin",
        "/Applications/Tailscale.app/Contents/MacOS",
      ];
  for (const folder of [
    ...locations,
    ...(process.env.PATH || "").split(delimiter),
  ]) {
    if (isAbsolute(folder) && existsSync(join(folder, filename)))
      return join(folder, filename);
  }
  throw new Error("tailscale");
}

function originFor(port) {
  if (
    !/^[1-9]\d{3,4}$/.test(String(port)) ||
    Number(port) < 1024 ||
    Number(port) > 65535
  )
    throw new Error("port");
  return "http://127.0.0.1:" + Number(port);
}

async function hostSettings(directory, data, executable) {
  if (!isAbsolute(executable) || !existsSync(executable))
    throw Error("runtime");
  await mkdir(data, { recursive: true, mode: 0o700 });
  const env = {};
  for (const key of [
    "PATH",
    "HOME",
    "TEMP",
    "TMP",
    "TMPDIR",
    "USERPROFILE",
    "SystemRoot",
    "WINDIR",
    "LOCALAPPDATA",
    "APPDATA",
    "LANG",
    "TZ",
  ])
    if (process.env[key]) env[key] = process.env[key];
  const allowed =
    /^(AI_(?:API_KEY|BASE_URL|MODELS)|MCP_[A-Z0-9_]+|PROVIDER_ORIGINS|STUDIO_SECRET|BUSINESS_[A-Z0-9_]+)$/;
  const config = await readFile(join(data, ".env"), "utf8").catch((e) => {
    if (e.code !== "ENOENT") throw e;
    return "";
  });
  for (const [key, value] of Object.entries({
    ...parseEnv(config),
    ...process.env,
  }))
    if (allowed.test(key)) env[key] = value;
  return {
    directory,
    executable,
    env: { ...env, STUDIO_DATA_DIR: data, NODE_ENV: "production" },
  };
}

// Control messages use a private IPC channel. Never discover or trust a server
// listening on a remembered port. The child chooses another port if it is busy.
function startHost({ directory, executable, env }, port, { onReady, onExit }) {
  originFor(port);
  const key = randomBytes(32).toString("hex");
  // Electron's runAsNode fuse is disabled in release builds. Use the
  // bundled executable directly and retain a private IPC descriptor.
  const child = spawn(
    executable,
    [join(directory, "scripts/studio-launcher.mjs")],
    {
      cwd: directory,
      env: { ...env, PORT: String(port), BUMA_DESKTOP_KEY: key },
      stdio: ["ignore", "ignore", "inherit", "ipc"],
      windowsHide: true,
    },
  );
  let stopped = false,
    done = false,
    finish,
    timer;
  const closed = new Promise((resolve) => {
    finish = resolve;
  });
  function stop() {
    if (!stopped && !done) {
      stopped = true;
      clearTimeout(timer);
      if (child.connected)
        child.send({ type: "studio:stop" }, (err) => {
          if (err && !done) child.kill();
        });
      timer = setTimeout(() => {
        if (!done) child.kill("SIGKILL");
      }, 10000);
      timer.unref();
    }
    return closed;
  }
  function exit(code) {
    if (done) return;
    done = true;
    clearTimeout(timer);
    finish(code);
    onExit(code);
  }
  timer = setTimeout(stop, 90000);
  timer.unref();
  child.once("error", () => exit(1));
  child.once("exit", exit);
  child.on("message", (msg) => {
    if (stopped || done || msg?.type !== "studio:listening") return;
    try {
      originFor(msg.port);
    } catch {
      void stop();
      return;
    }
    clearTimeout(timer);
    onReady({ port: msg.port, key });
  });
  return { stop, closed };
}

async function controlCode({ directory, executable, env }) {
  const { stdout } = await promisify(execFile)(
    executable,
    [join(directory, "scripts/system-code.mjs")],
    { cwd: directory, env, windowsHide: true, timeout: 10000 },
  );
  if (!/^[\w-]{32}$/.test(stdout.trim())) throw Error("code");
  return stdout.trim();
}
module.exports = { tailscale, originFor, hostSettings, startHost, controlCode };
