import { check, emailOf, hashPassword, id, json, now, string } from "./core.js";
import { validateApp } from "./app-data.js";
import { collectionRules, seedState } from "./template-data.js";
import {
  ensurePreset,
  ensurePresets,
  managePreset,
  projectLoginFile,
  resetMemberPassword,
} from "./project-presets.js";
import { billingKind } from "../shared/billing.js";
import { pageRoute } from "../public/app-files.js";
import { existingProjectSchema, parseProjectSchema } from "../shared/project-schema.js";
import { ownerTableCounts, ownerTableMutation, ownerTableRows } from "./project-tables.js";

const field = (key, type = "text", create = false, edit = false, required = false) => ({
  key,
  type,
  create,
  edit,
  required,
});
const primary = field("id"),
  created = field("created", "date");
const input = (key, type = "text") => field(key, type, true, true, true);
const role = { ...field("role", "text", true, true), options: ["user", "admin"] };
const definitions = {
  members: {
    sqlName: "app_members",
    order: "created",
    columns: [
      primary,
      input("name"),
      input("email", "email"),
      role,
      input("password", "password"),
      created,
    ],
  },
  enquiries: {
    sqlName: "app_enquiries",
    order: "created",
    columns: [
      primary,
      input("name"),
      input("email", "email"),
      input("topic"),
      input("message"),
      created,
    ],
  },
  records: {
    sqlName: "app_records",
    order: "updated",
    columns: [
      primary,
      field("member", "text", true, false, true),
      input("collection"),
      input("data", "json"),
      field("updated", "date"),
    ],
  },
  orders: {
    sqlName: "app_orders",
    order: "created",
    readOnly: true,
    columns: [
      primary,
      field("member"),
      field("name"),
      field("email", "email"),
      field("address"),
      field("items", "json"),
      field("total", "integer"),
      field("method"),
      field("status"),
      created,
    ],
  },
  reservations: {
    sqlName: "app_reservations",
    order: "created",
    readOnly: true,
    columns: [
      primary,
      field("edition"),
      field("quantity", "integer"),
      field("initials"),
      field("price", "integer"),
      field("initials_price", "integer"),
      field("total", "integer"),
      created,
    ],
  },
  billing: {
    sqlName: "app_billing",
    order: "created",
    readOnly: true,
    columns: [
      primary,
      field("kind"),
      field("item"),
      field("name"),
      field("email", "email"),
      field("total", "integer"),
      field("status"),
      field("reference"),
      created,
      field("paid_at", "date"),
    ],
  },
};
const has = (object, key) => Object.hasOwn(object, key);
function seedNames(ctx) {
  const names = new Set(Object.keys(collectionRules(ctx.files)));
  for (const key of ["resources", "catalog", "plans", "editions", "services"])
    if (has(ctx.files, "data/" + key + ".json")) names.add(key);
  return [...names];
}
function definition(ctx, key) {
  if (has(definitions, key)) return definitions[key];
  if (key.startsWith("table.")) {
    const name = key.slice(6);
    const tables = ctx.logicalTables || parseProjectSchema(ctx.files).tables;
    check(has(tables, name), 404, "Database table unavailable.");
    const { access, fields, label } = tables[name];
    return {
      logicalName: name,
      label: label || name,
      sqlName: "app_table_rows",
      access,
      columns: [
        primary,
        ...Object.entries(fields).map(([key, spec]) => ({
          ...field(key, spec.type, true, true, Boolean(spec.required)),
          authored: true,
          ...(spec.label ? { label: spec.label } : {}),
          ...(spec.choices ? { options: spec.choices } : {}),
        })),
        field("member", "text", true, false, access === "private"),
        created,
        field("updated", "date"),
        field("version", "integer"),
      ],
    };
  }
  const name = key.startsWith("seed.") && key.slice(5);
  check(name && seedNames(ctx).includes(name), 404, "Database table unavailable.");
  return {
    sqlName: "app_seed_rows",
    seed: name,
    columns: [field("id", "text", true, false), input("data", "json")],
  };
}
function schema(key, spec, count) {
  return {
    key,
    sqlName: spec.sqlName,
    columns: spec.columns,
    count,
    canCreate: !spec.readOnly,
    canEdit: !spec.readOnly,
    canDelete: !spec.readOnly,
    canReset: Boolean(spec.seed),
    ...(spec.logicalName
      ? { logicalName: spec.logicalName, label: spec.label, access: spec.access }
      : {}),
  };
}
function pagination(options = {}) {
  const limit = Number(options.limit ?? 40),
    offset = Number(options.offset ?? 0);
  check(
    Number.isSafeInteger(limit) &&
      limit >= 1 &&
      limit <= 100 &&
      Number.isSafeInteger(offset) &&
      offset >= 0,
    400,
    "Choose a valid page.",
  );
  return { limit, offset };
}
const scope = (key) => "project=? AND stage=?" + (key === "members" ? " AND deleted=0" : "");
async function tableCount(ctx, key, spec) {
  if (spec.seed) return (await seedState(ctx, spec.seed)).rows.length;
  return (
    await ctx.db.one(
      "SELECT count(*) n FROM " + spec.sqlName + " WHERE " + scope(key),
      ctx.pid,
      ctx.stage,
    )
  ).n;
}
async function stageRevision(ctx) {
  if (ctx.revision != null) return ctx.revision;
  const target =
    ctx.stage === "live" ? "deployments WHERE project=? AND published=1" : "projects WHERE id=?";
  const row = await ctx.db.one("SELECT revision FROM " + target, ctx.pid);
  check(row, 404, "Database stage unavailable.");
  return row.revision;
}
export async function tableRows(ctx, key, options = {}) {
  const { limit, offset } = pagination(options),
    spec = definition(ctx, key);
  let rows, total;
  if (spec.logicalName) {
    const result = await ownerTableRows(ctx, spec.logicalName, { limit, offset });
    total = result.total;
    rows = result.rows.map(({ id, member, created, updated, version, data }) => ({
      ...data,
      id,
      member,
      created,
      updated,
      version,
    }));
  } else if (spec.seed) {
    const [{ rows: all }, revision] = await Promise.all([
      seedState(ctx, spec.seed),
      stageRevision(ctx),
    ]);
    total = all.length;
    rows = all
      .slice(offset, offset + limit)
      .map((row) => ({ ...row, version: row.version || "source-" + revision }));
  } else {
    const readable = spec.columns.filter((c) => c.type !== "password");
    const columns = readable.map((c) => c.key).join(",") + (spec.readOnly ? "" : ",version");
    [rows, total] = await Promise.all([
      ctx.db.all(
        "SELECT " +
          columns +
          " FROM " +
          spec.sqlName +
          " WHERE " +
          scope(key) +
          " ORDER BY " +
          spec.order +
          " DESC,id LIMIT ? OFFSET ?",
        ctx.pid,
        ctx.stage,
        limit,
        offset,
      ),
      tableCount(ctx, key, spec),
    ]);
    for (const row of rows)
      for (const col of readable) if (col.type === "json") row[col.key] = JSON.parse(row[col.key]);
  }
  return { table: schema(key, spec, total), rows, total, offset, limit };
}
const conflict = "The record changed. Refresh the database.";
function checkedValues(body, spec, creating) {
  const values = body.values;
  check(
    values && typeof values === "object" && !Array.isArray(values),
    400,
    "Provide record fields.",
  );
  const allowed = spec.columns.filter((field) => (creating ? field.create : field.edit));
  check(
    (Object.keys(values).length || (spec.logicalName && creating)) &&
      Object.keys(values).every((key) => allowed.some((field) => field.key === key)),
    400,
    "Check the editable fields.",
  );
  if (creating)
    check(
      allowed.every((field) => !field.required || has(values, field.key)),
      400,
      "Complete the required fields.",
    );
  return values;
}
function jsonValue(obj) {
  check(
    obj && typeof obj === "object" && !Array.isArray(obj) && JSON.stringify(obj).length <= 16000,
    400,
    "Provide a JSON object under 16 KB.",
  );
  return JSON.stringify(obj);
}
async function writeSeed(ctx, spec, method, rid, body) {
  const { db, pid, stage } = ctx,
    name = spec.seed;
  const rev = await stageRevision(ctx);
  const state = await seedState(ctx, name);
  let data = null;
  if (method !== "DELETE") {
    const values = checkedValues(body, spec, method === "POST");
    const row = values.data;
    jsonValue(row);
    if (method === "POST") {
      rid = values.id || row.id || id();
      check(!row.id || !values.id || row.id === values.id, 400, "The row IDs must match.");
    }
    check(!row.id || row.id === rid, 400, "The row ID is immutable.");
    check(
      typeof rid === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(rid),
      400,
      "Use a short alphanumeric row ID.",
    );
    const entry = { ...row, id: rid };
    if (name === "resources") {
      string(entry.title, "guide title", 300);
      string(entry.body, "guide body", 15000);
    }
    const rules = collectionRules(ctx.files);
    validateApp({
      "index.html": "<main></main>",
      ["data/" + name + ".json"]: JSON.stringify([entry]),
      "database/collections.json": JSON.stringify({
        version: 1,
        collections: { [name]: rules[name] || (name === "catalog" ? "catalog" : "member") },
      }),
    });
    data = JSON.stringify(entry);
  }
  const original = state.rows.find((row) => row.id === rid),
    previous = state.overrides.find((row) => row.row_id === rid);
  if (method === "POST") check(!original, 409, "This row ID already exists.");
  else {
    check(original, 404, "Record unavailable.");
    check(body.version === (original.version || "source-" + rev), 409, conflict);
  }
  const source =
    stage === "live" ? "deployments WHERE project=? AND published=1" : "projects WHERE id=?";
  const old = previous?.version ?? null;
  const result = await db.run(
    "INSERT INTO app_seed_overrides(project,stage,collection,row_id,data,version,created) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM " +
      source +
      " AND revision=?) AND (? IS NULL OR EXISTS(SELECT 1 FROM app_seed_overrides WHERE project=? AND stage=? AND collection=? AND row_id=? AND version=?)) ON CONFLICT(project,stage,collection,row_id) DO UPDATE SET data=excluded.data,version=excluded.version WHERE app_seed_overrides.version=?",
    pid,
    stage,
    name,
    rid,
    data,
    id(),
    now(),
    pid,
    rev,
    old,
    pid,
    stage,
    name,
    rid,
    old,
    old,
  );
  check(result.meta.changes, 409, conflict);
}
async function normalized(ctx, values, creating) {
  const out = {};
  for (const [key, value] of Object.entries(values)) {
    if (key === "password") {
      if (!creating && value === "") continue;
      check(
        typeof value === "string" && value.length >= 10 && value.length <= 200,
        400,
        "Use a password with 10 to 200 characters.",
      );
      out.password = await hashPassword(value);
    } else if (key === "email") out.email = emailOf(value);
    else if (key === "role") {
      check(["admin", "user"].includes(value), 400, "Choose user or admin.");
      out.role = value;
    } else if (key === "data") out.data = jsonValue(value);
    else {
      const max = { name: 100, topic: 160, message: 4000, collection: 60, member: 80 }[key];
      out[key] = string(value, key, max);
    }
  }
  return out;
}
export async function mutateRow(ctx, key, method, rid, body = {}) {
  const { db, pid, stage } = ctx,
    spec = definition(ctx, key);
  check(!spec.readOnly, 405, "This history table is read-only.");
  if (method === "RESET") {
    if (key === "members" && rid) return resetMemberPassword(ctx, rid, body.version);
    check(spec.seed && !rid, 405, "Reset unavailable.");
    await db.run(
      "DELETE FROM app_seed_overrides WHERE project=? AND stage=? AND collection=?",
      pid,
      stage,
      spec.seed,
    );
    return { ok: true };
  }
  check(
    ["POST", "PATCH", "DELETE"].includes(method) && (method === "POST" ? !rid : Boolean(rid)),
    405,
    "Invalid row operation.",
  );
  if (spec.logicalName) {
    const input = { version: body.version };
    if (method !== "DELETE") {
      const { member, ...data } = checkedValues(body, spec, method === "POST");
      input.data = data;
      if (member != null) input.member = member;
    }
    return ownerTableMutation(ctx, spec.logicalName, method, rid, input);
  }
  if (spec.seed) {
    await writeSeed(ctx, spec, method, rid, body);
    return { ok: true };
  }
  if (method !== "POST") {
    string(rid, "record ID", 100);
    check(
      Number.isSafeInteger(body.version) && body.version > 0,
      400,
      "Provide the current record version.",
    );
  }
  const condition = " WHERE id=? AND " + scope(key) + " AND version=?";
  let result;
  if (method === "DELETE") {
    const sql =
      key === "members"
        ? "UPDATE app_members SET deleted=1,password='',email='deleted:'||id,name=''"
        : "DELETE FROM " + spec.sqlName;
    result = await db.run(sql + condition, rid, pid, stage, body.version);
  } else {
    const vals = await normalized(
      ctx,
      checkedValues(body, spec, method === "POST"),
      method === "POST",
    );
    if (key === "records") vals.updated = now();
    if (method === "POST") {
      if (key !== "records") vals.created = now();
      Object.assign(vals, { id: id(), project: pid, stage });
      const columns = Object.keys(vals),
        checks =
          key === "records"
            ? " WHERE EXISTS(SELECT 1 FROM app_members WHERE id=? AND project=? AND stage=? AND deleted=0)"
            : "";
      const extra = key === "records" ? [vals.member, pid, stage] : [];
      result = await db.run(
        "INSERT OR IGNORE INTO " +
          spec.sqlName +
          "(" +
          columns.join(",") +
          ") SELECT " +
          columns.map(() => "?").join(",") +
          checks,
        ...Object.values(vals),
        ...extra,
      );
      check(
        result.meta.changes,
        409,
        key === "members"
          ? "This email is already registered."
          : "The record or member is unavailable.",
      );
    } else {
      const entries = Object.entries(vals);
      check(entries.length, 400, "Provide a field to change.");
      result = await db.run(
        "UPDATE OR IGNORE " +
          spec.sqlName +
          " SET " +
          entries.map(([k]) => k + "=?").join(",") +
          condition,
        ...entries.map(([, v]) => v),
        rid,
        pid,
        stage,
        body.version,
      );
    }
  }
  check(result.meta.changes, 409, conflict);
  return { ok: true };
}
export async function projectDatabase(p, parts, body, ctx) {
  const query = new URL(ctx.req.url).searchParams,
    method = ctx.req.method;
  const deployment = await ctx.db.one(
    "SELECT id,files,revision,published FROM deployments WHERE project=?",
    p.id,
  );
  const availableStages = deployment?.published ? ["live", "preview"] : ["preview"];
  const stage = query.get("stage") || availableStages[0];
  check(availableStages.includes(stage), 404, "Database stage unavailable.");
  const source = stage === "live" ? deployment : p;
  const view = {
    ...ctx,
    pid: p.id,
    stage,
    files: JSON.parse(source.files),
    template: p.template,
    revision: source.revision,
  };
  const [key, encoded, action] = parts;
  let rowId;
  if (encoded)
    try {
      rowId = decodeURIComponent(encoded);
    } catch {
      check(false, 400, "Invalid row ID.");
    }
  if (!key && method === "GET") {
    view.logicalTables = existingProjectSchema(view.files)?.tables || {};
    const logicalNames = Object.keys(view.logicalTables);
    const counts = logicalNames.length ? await ownerTableCounts(view) : {};
    const presets = await ensurePresets(view);
    const preset = presets[0] || (await ensurePreset(view));
    const billingProject = Boolean(billingKind(view.files, p.template));
    const hasBilling =
      billingProject ||
      (await ctx.db.one(
        "SELECT id FROM app_billing WHERE project=? AND stage=? LIMIT 1",
        p.id,
        stage,
      ));
    const keys = [
      ...logicalNames.map((name) => "table." + name),
      ...Object.keys(definitions).filter((key) => key !== "billing" || hasBilling),
      ...seedNames(view).map((name) => "seed." + name),
    ];
    const tables = await Promise.all(
      keys.map(async (key) => {
        const spec = definition(view, key);
        return schema(
          key,
          spec,
          spec.logicalName ? counts[spec.logicalName] || 0 : await tableCount(view, key, spec),
        );
      }),
    );
    const file = projectLoginFile(view.files);
    return json({
      stage,
      availableStages,
      tables,
      preset,
      presets,
      loginPath: stage === "live" && file ? "/apps/" + deployment.id + "/" + pageRoute(file) : null,
    });
  }
  check(key && parts.length <= 3, 404, "Database operation unavailable.");
  if (key === "preset" && method === "POST" && !action)
    return json(await managePreset(view, rowId, body.version, body.slot));
  if (method === "GET" && !rowId)
    return json(await tableRows(view, key, Object.fromEntries(query)));
  if (method === "POST" && (action === "reset" || (rowId === "reset" && !action)))
    return json(await mutateRow(view, key, "RESET", action ? rowId : null, body));
  check(!action, 404, "Database operation unavailable.");
  return json(await mutateRow(view, key, method, rowId, body), method === "POST" ? 201 : 200);
}
