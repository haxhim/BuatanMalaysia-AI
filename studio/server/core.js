import { validProjectPath, assetType, assetReference } from "../shared/project-paths.js";
import { parseProjectSchema } from "../shared/project-schema.js";
const utf8 = new TextEncoder();
export const id = () => crypto.randomUUID();
export const now = () => Date.now();
export const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const bytes = (s) =>
  Uint8Array.from(s.match(/../g) || [], (x) => parseInt(x, 16));
export const digest = async (s) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(s))));
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function check(test, status, message) {
  if (!test) fail(status, message);
}
export function string(value, label, max = 160, min = 1) {
  check(
    typeof value === "string" &&
      value.trim().length >= min &&
      value.trim().length <= max,
    400,
    "Check the " + label + " field.",
  );
  return value.trim();
}
export function emailOf(e) {
  const value = string(e, "email", 254).toLowerCase();
  check(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    400,
    "Enter a valid email address.",
  );
  return value;
}
export function numberOf(v, min = 0, max = 1000000) {
  check(
    Number.isSafeInteger(v) && v >= min && v <= max,
    400,
    "Enter a number between " + min + " and " + max + ".",
  );
  return v;
}
export const json = (value, status = 200, headers = {}) =>
  Response.json(value, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
export const dbOps = (db) => {
  const stmt = (sql, args) => db.prepare(sql).bind(...args);
  return {
    one: (sql, ...args) => stmt(sql, args).first(),
    all: async (sql, ...args) => (await stmt(sql, args).all()).results,
    run: (sql, ...args) => stmt(sql, args).run(),
    batch: (entries) =>
      db.batch(entries.map(([sql, ...args]) => stmt(sql, args))),
  };
};
export async function hashPassword(
  p,
  salt = hex(crypto.getRandomValues(new Uint8Array(16))),
) {
  const key = await crypto.subtle.importKey(
    "raw",
    utf8.encode(p),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes(salt), iterations: 100000 },
    key,
    256,
  );
  return salt + "." + hex(new Uint8Array(bits));
}
export async function protect(secret, value, decrypt = false) {
  check(
    secret && secret.length >= 32,
    503,
    "Configure STUDIO_SECRET on the server before storing provider credentials.",
  );
  const raw = await crypto.subtle.digest("SHA-256", utf8.encode(secret));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  if (decrypt) {
    const [iv, data] = value.split(".");
    return new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes(iv) },
        key,
        bytes(data),
      ),
    );
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return (
    hex(iv) +
    "." +
    hex(
      new Uint8Array(
        await crypto.subtle.encrypt(
          { name: "AES-GCM", iv },
          key,
          utf8.encode(value),
        ),
      ),
    )
  );
}
export function safeFiles(files) {
  check(
    files && typeof files === "object" && !Array.isArray(files),
    400,
    "Provide a file map.",
  );
  const entries = Object.entries(files);
  check(
    entries.length > 0 &&
      entries.length <= 64 &&
      utf8.encode(JSON.stringify(files)).byteLength <= 360000,
    400,
    "Projects support up to 64 files and 360 KB of source.",
  );
  for (const [name, content] of entries) {
    check(
      validProjectPath(name) &&
        typeof content === "string" &&
        (!assetType(name) || assetReference.test(content)) &&
        utf8.encode(content).byteLength <= 100000,
      400,
      "Use a supported project path. Store SQL in database/, upload images with the preview pencil, or import media in a template ZIP.",
    );
  }
  parseProjectSchema(files);
  return Object.fromEntries(entries);
}
export function allowedModes(policy) {
  if (policy === "none") return [];
  if (policy === "assessment" || policy === "learning") return [policy];
  return ["developer", "learning"];
}
export function requireRole(u, ...roles) {
  check(
    u && roles.includes(u.role),
    403,
    "Your role does not have access to this action.",
  );
}
export function requireAccount(u) {
  check(u && u.role !== "guest", 401, "Sign in to continue.");
}
export const PUBLIC_PROJECT =
  "id,name,description,template,updated,revision,sample,assignment";
export async function owned(db, u, id) {
  const p = await db.one(
    "SELECT p.*,a.policy FROM projects p LEFT JOIN assignments a ON a.id=p.assignment LEFT JOIN classrooms c ON c.id=a.classroom WHERE p.id=? AND p.owner=? AND (p.assignment IS NULL OR (c.institution=? AND EXISTS(SELECT 1 FROM members WHERE classroom=c.id AND user=?)))",
    id,
    u.id,
    u.institution,
    u.id,
  );
  check(p, 404, "Project unavailable. Return to Projects.");
  return p;
}
export async function room(db, u, id, manage = false) {
  const c = await db.one(
    "SELECT c.*,m.kind FROM classrooms c LEFT JOIN members m ON m.classroom=c.id AND m.user=? WHERE c.id=? AND c.institution=?",
    u.id,
    id,
    u.institution,
  );
  check(c && (c.kind || u.role === "admin"), 404, "Classroom unavailable.");
  if (manage)
    check(
      u.role === "admin" || (u.role === "lecturer" && c.kind === "lecturer"),
      403,
      "A classroom lecturer is required.",
    );
  return c;
}

export async function rate(db, key, limit, window) {
  const t = now();
  const row = await db.one(
    "INSERT INTO throttles(key,count,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END,until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING count",
    key,
    t + window,
    t,
    t,
  );
  check(row.count <= limit, 429, "Too many attempts. Try again later.");
}
