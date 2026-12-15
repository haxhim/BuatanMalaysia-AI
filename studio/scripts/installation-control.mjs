import { createHash, randomBytes } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const codeLife = 10 * 60_000;
const grantLife = 60 * 60_000;
const fingerprint = (code) => createHash("sha256").update(code).digest("hex");

export function issueSystemCode(folder) {
  const directory = path.join(folder, "system-codes");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  for (const name of readdirSync(directory)) {
    if (!/^[0-9a-f]{64}$/.test(name)) continue;
    const file = path.join(directory, name);
    const entry = statSync(file, { throwIfNoEntry: false });
    if (entry && entry.mtimeMs + codeLife <= Date.now()) {
      try {
        unlinkSync(file);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  }
  const code = randomBytes(24).toString("base64url");
  writeFileSync(path.join(directory, fingerprint(code)), "", {
    mode: 0o600,
    flag: "wx",
  });
  return code;
}

// The bundled Compose file publishes Studio on loopback. Inside its Linux
// container, connections from that port arrive via the default bridge gateway.
function dockerGateway() {
  try {
    const routes = readFileSync("/proc/net/route", "utf8").split("\n");
    for (const line of routes) {
      const [, destination, gateway] = line.trim().split(/\s+/);
      if (
        destination === "00000000" &&
        /^[0-9a-f]{8}$/i.test(gateway) &&
        gateway !== "00000000"
      )
        return [...Buffer.from(gateway, "hex")].reverse().join(".");
    }
  } catch {
    // A nonstandard network can still use the explicit operator grant.
  }
  return null;
}

export function installationControl(folder, { docker = false } = {}) {
  const sessions = new Map();
  const gateway = docker ? dockerGateway() : null;
  // Resuming the local UI can consume a code without granting operator rights.
  function consumeCode(code) {
    if (typeof code !== "string" || !/^[A-Za-z0-9_-]{32}$/.test(code))
      return false;
    const file = path.join(folder, "system-codes", fingerprint(code));
    try {
      const { mtimeMs } = statSync(file);
      unlinkSync(file);
      return mtimeMs + codeLife > Date.now();
    } catch (error) {
      if (error.code === "ENOENT") return false;
      throw error;
    }
  }
  return {
    consumeCode,
    localRequest(req, address) {
      const peer = address?.replace(/^::ffff:/, "");
      if (!peer || !["127.0.0.1", "::1", gateway].includes(peer)) return false;
      const url = new URL(req.url);
      if (
        !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
        req.headers.get("host")?.toLowerCase() !== url.host
      )
        return false;
      for (const name of req.headers.keys())
        if (/^(forwarded$|x-forwarded-|x-real-ip$|via$)/.test(name)) return false;
      return req.method === "GET" || req.headers.get("origin") === url.origin;
    },
    authorized(session) {
      return (sessions.get(session) || 0) > Date.now();
    },
    unlock(session, code) {
      if (!session || !consumeCode(code)) return false;
      for (const [key, expires] of sessions)
        if (expires <= Date.now()) sessions.delete(key);
      sessions.set(session, Date.now() + grantLife);
      return true;
    },
    lock(session) {
      sessions.delete(session);
    },
  };
}
