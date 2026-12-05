import { createHash, randomBytes } from "node:crypto";
import {
  mkdirSync,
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

export function installationControl(folder) {
  const sessions = new Map();
  return {
    authorized(session) {
      return (sessions.get(session) || 0) > Date.now();
    },
    unlock(session, code) {
      if (
        !session ||
        typeof code !== "string" ||
        !/^[A-Za-z0-9_-]{32}$/.test(code)
      )
        return false;
      const file = path.join(folder, "system-codes", fingerprint(code));
      try {
        const { mtimeMs } = statSync(file);
        unlinkSync(file); // Only the request that consumes this code can acquire the grant.
        if (mtimeMs + codeLife <= Date.now()) return false;
      } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
      }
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
