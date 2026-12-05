import { check, hashPassword, id, now, protect, token } from "./core.js";
import { existingProjectSchema } from "../shared/project-schema.js";

export function projectLoginFile(files) {
  if (Object.hasOwn(files, "pages/login.html")) return "pages/login.html";
  return (
    Object.keys(files).find((key) => /(?:^|\/)(?:login|sign-in|signin)\.html$/i.test(key)) || null
  );
}
export function isSystemProject(ctx) {
  return (
    ctx.template === "system" ||
    Boolean(
      ctx.files["pages/admin.html"]?.includes('data-laras-page="admin"') &&
        ctx.files["data/plans.json"],
    )
  );
}
function slots(ctx) {
  if (Object.keys(existingProjectSchema(ctx.files)?.tables || {}).length) return ["admin","user"];
  if (!projectLoginFile(ctx.files)) return [];
  return isSystemProject(ctx) || !["membership","shop"].includes(ctx.template) ? ["admin","user"] : ["user"];
}
function allowedSlot(ctx, slot) {
  const available = slots(ctx);
  const selected = slot || available[0];
  check(
    selected && available.includes(selected),
    404,
    "This project has no matching sign-in preset.",
  );
  return selected;
}
function label(ctx, slot) {
  if (slot === "admin" || isSystemProject(ctx) || !["membership","shop"].includes(ctx.template)) return slot;
  return ctx.template === "shop" || Object.hasOwn(ctx.files, "data/catalog.json")
    ? "customer"
    : "member";
}
function read(ctx, slot) {
  return ctx.db.one(
    "SELECT p.member,p.initial,m.id,m.name,m.email,m.version,m.role FROM app_project_presets p LEFT JOIN app_members m ON m.id=p.member AND m.project=p.project AND m.stage=p.stage AND m.deleted=0 WHERE p.project=? AND p.stage=? AND p.slot=?",
    ctx.pid,
    ctx.stage,
    slot,
  );
}
function describe(ctx, slot, row) {
  const details = row?.id
    ? { id: row.id, name: row.name, email: row.email, version: row.version, appRole: row.role }
    : {};
  return {
    supported: Boolean(slot),
    active: Boolean(row?.id),
    slot: slot || null,
    role: slot ? label(ctx, slot) : null,
    canReveal: Boolean(row?.id && row.initial),
    ...details,
  };
}
async function create(ctx, slot, restore) {
  const uid = id(),
    kind = label(ctx, slot),
    password = token().slice(0, 32);
  const ms = /<html\b[^>]+\blang=["']ms/i.test(ctx.files["index.html"] || "");
  const names = {
    customer: ["Sample customer", "Pelanggan contoh"],
    member: ["Sample member", "Ahli contoh"],
    user: ["Sample user", "Pengguna contoh"],
    admin: ["Application administrator", "Pentadbir aplikasi"],
  };
  const name = names[kind][ms ? 1 : 0],
    email = kind + "-" + uid.slice(0, 18) + "@example.invalid";
  const [hash, initial] = await Promise.all([
    hashPassword(password),
    protect(ctx.env.STUDIO_SECRET, password),
  ]);
  // Account and marker commit together. Explicit restore alone can reactivate a deliberately deleted slot.
  const [inserted] = await ctx.db.batch([
    [
      "INSERT OR IGNORE INTO app_members(id,project,stage,email,name,password,created,role) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM app_project_presets WHERE project=? AND stage=? AND slot=? AND (?=0 OR member IS NOT NULL))",
      uid,
      ctx.pid,
      ctx.stage,
      email,
      name,
      hash,
      now(),
      slot,
      ctx.pid,
      ctx.stage,
      slot,
      restore ? 1 : 0,
    ],
    [
      "INSERT INTO app_project_presets(project,stage,slot,member,initial) SELECT project,stage,?,id,? FROM app_members WHERE id=? AND project=? AND stage=? ON CONFLICT(project,stage,slot) DO UPDATE SET member=excluded.member,initial=excluded.initial WHERE app_project_presets.member IS NULL",
      slot,
      initial,
      uid,
      ctx.pid,
      ctx.stage,
    ],
  ]);
  return Boolean(inserted.meta.changes);
}
async function ensureSlot(ctx, slot) {
  let row = await read(ctx, slot);
  if (!row) {
    await create(ctx, slot, false);
    row = await read(ctx, slot);
  }
  return describe(ctx, slot, row);
}
export function ensurePresets(ctx) {
  return Promise.all(slots(ctx).map((slot) => ensureSlot(ctx, slot)));
}
export async function ensurePreset(ctx, slot) {
  if (slot) return ensureSlot(ctx, allowedSlot(ctx, slot));
  return (await ensurePresets(ctx))[0] || describe(ctx, null, null);
}
export async function resetMemberPassword(ctx, uid, version) {
  check(Number.isSafeInteger(version) && version > 0, 400, "Provide the current record version.");
  const password = token().slice(0, 32);
  const result = await ctx.db.run(
    "UPDATE app_members SET password=? WHERE id=? AND project=? AND stage=? AND version=? AND deleted=0",
    await hashPassword(password),
    uid,
    ctx.pid,
    ctx.stage,
    version,
  );
  check(result.meta.changes, 409, "The record changed. Refresh the database.");
  return { password };
}
export async function managePreset(ctx, action, version, selected) {
  const slot = allowedSlot(ctx, selected);
  check(["create", "reveal", "reset"].includes(action), 404, "Preset action unavailable.");
  if (action === "create") {
    check(await create(ctx, slot, true), 409, "This project already has a preset account.");
  } else await ensureSlot(ctx, slot);
  const row = await read(ctx, slot);
  check(row?.id, 404, "The preset account was deleted.");
  let password;
  if (action === "reset") {
    ({ password } = await resetMemberPassword(ctx, row.id, version));
  } else {
    check(
      row.initial,
      409,
      "The initial password has already been shown. Reset the password to generate another.",
    );
    password = await protect(ctx.env.STUDIO_SECRET, row.initial, true);
    const consumed = await ctx.db.run(
      "UPDATE app_project_presets SET initial=NULL WHERE project=? AND stage=? AND slot=? AND member=? AND initial=?",
      ctx.pid,
      ctx.stage,
      slot,
      row.id,
      row.initial,
    );
    check(consumed.meta.changes, 409, "The initial password changed or was already shown.");
  }
  return { preset: describe(ctx, slot, await read(ctx, slot)), password };
}
