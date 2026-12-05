import { check, id, now } from "./core.js";
import {
  incompatibleSchemaTables,
  parseProjectSchema,
  schemaPath,
  validateSchemaChange,
  validateTableData,
} from "../shared/project-schema.js";

const columns = "id,member,data,version,created,updated";
const conflict =
  "The table or record changed. Refresh the database and try again.";

export async function guardSchemaChange(ctx, previousFiles, newFiles) {
  const changes = Object.keys(
    incompatibleSchemaTables(previousFiles, newFiles),
  );
  if (!changes.length) return { sql: "1", args: [] };
  const all = changes.includes("*");
  const matches =
    "project=? AND stage=?" +
    (all
      ? ""
      : " AND table_name IN (" + changes.map(() => "?").join(",") + ")");
  const args = [ctx.pid, ctx.stage, ...(all ? [] : changes)];
  const rows = await ctx.db.all(
    "SELECT DISTINCT table_name FROM app_table_rows WHERE " + matches,
    ...args,
  );
  if (rows.length)
    validateSchemaChange(
      previousFiles,
      newFiles,
      new Set(rows.map((row) => row.table_name)),
    );
  // The caller includes this predicate in the revision-guarded source write.
  return {
    sql: "NOT EXISTS(SELECT 1 FROM app_table_rows WHERE " + matches + ")",
    args,
  };
}

function schemaGuard(ctx) {
  check(
    ["preview", "live"].includes(ctx.stage),
    404,
    "Database stage unavailable.",
  );
  const source =
    ctx.stage === "live"
      ? "deployments WHERE project=? AND published=1"
      : "projects WHERE id=?";
  return {
    sql:
      "EXISTS(SELECT 1 FROM " +
      source +
      " AND json_extract(files,'$.\"database/schema.json\"')=?)",
    args: [ctx.pid, ctx.files[schemaPath]],
  };
}

function scope(ctx, name, actor, writing) {
  const schema = parseProjectSchema(ctx.files);
  check(
    typeof name === "string" && Object.hasOwn(schema.tables, name),
    404,
    "Database table unavailable.",
  );
  const table = schema.tables[name];
  let where = "project=? AND stage=? AND table_name=?";
  const args = [ctx.pid, ctx.stage, name];
  const guard = schemaGuard(ctx);
  if (!actor.owner) {
    const member = actor.member;
    if (!member)
      check(
        !writing && table.access === "public",
        401,
        "Sign in to access this table.",
      );
    else {
      const admin = member.role === "admin";
      check(
        table.access !== "admin" || admin,
        403,
        "Application administrator access is required.",
      );
      if (writing && table.access !== "private")
        check(admin, 403, "Application administrator access is required.");
      if (table.access === "private" && (writing || !admin)) {
        where += " AND member=?";
        args.push(member.id);
      }
      // Recheck the actual session inside the SQL statement in case a role or a password just changed.
      guard.sql +=
        " AND EXISTS(SELECT 1 FROM app_members m JOIN app_visitors v ON v.member=m.id AND v.project=m.project AND v.stage=m.stage WHERE m.id=? AND m.project=? AND m.stage=? AND m.deleted=0 AND m.role=? AND v.hash=? AND v.expires>?)";
      guard.args.push(
        member.id,
        ctx.pid,
        ctx.stage,
        member.role,
        actor.sessionHash,
        now(),
      );
    }
  }
  return { table, where, args, guard };
}
function rowView(row, actor) {
  const view = {
    id: row.id,
    data: JSON.parse(row.data),
    version: row.version,
    created: row.created,
    updated: row.updated,
  };
  if (actor.owner || actor.member?.role === "admin") view.member = row.member;
  return view;
}
function pageNumber(value, fallback, min, max) {
  const number =
    value === undefined
      ? fallback
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : value;
  check(
    Number.isSafeInteger(number) && number >= min && number <= max,
    400,
    "Choose a valid page.",
  );
  return number;
}
async function list(ctx, name, options, actor) {
  const { where, args, guard } = scope(ctx, name, actor, false);
  const limit = pageNumber(options.limit, 40, 1, 200),
    offset = pageNumber(options.offset, 0, 0, Number.MAX_SAFE_INTEGER);
  // The count, page, and permissions use the same snapshot, even beyond the last row.
  const found = await ctx.db.all(
    "WITH matching AS (SELECT " +
      columns +
      " FROM app_table_rows WHERE " +
      where +
      "), page AS (SELECT * FROM matching ORDER BY updated DESC,id LIMIT ? OFFSET ?), tally AS (SELECT COUNT(*) AS total FROM matching) " +
      "SELECT page.*,tally.total FROM tally LEFT JOIN page ON 1 WHERE " +
      guard.sql +
      " ORDER BY page.updated DESC,page.id",
    ...args,
    limit,
    offset,
    ...guard.args,
  );
  check(found.length, 409, conflict);
  return {
    rows: found
      .filter((row) => row.id !== null)
      .map((row) => rowView(row, actor)),
    total: found[0].total,
    limit,
    offset,
  };
}
async function mutate(ctx, name, method, rid, body, actor) {
  const { where, args, guard, table } = scope(ctx, name, actor, true);
  if (method === "POST") {
    check(!rid, 400, "New table rows receive a generated ID.");
    const member = actor.owner ? (body.member ?? null) : actor.member.id;
    check(
      member === null ||
        (typeof member === "string" &&
          member.length > 0 &&
          member.length <= 100),
      400,
      "Choose an application member.",
    );
    check(
      member || table.access !== "private",
      400,
      "Choose the member who owns this private record.",
    );
    if (actor.owner && member) {
      const match =
        "SELECT 1 FROM app_members WHERE id=? AND project=? AND stage=? AND deleted=0";
      const params = [member, ctx.pid, ctx.stage];
      check(
        await ctx.db.one(match, ...params),
        404,
        "Application member unavailable.",
      );
      guard.sql += " AND EXISTS(" + match + ")";
      guard.args.push(...params);
    }
    const stamp = now(),
      data = validateTableData(table, body.data);
    const row = await ctx.db.one(
      "INSERT INTO app_table_rows(id,project,stage,table_name,member,data,created,updated) SELECT ?,?,?,?,?,?,?,? WHERE " +
        guard.sql +
        " RETURNING " +
        columns,
      id(),
      ctx.pid,
      ctx.stage,
      name,
      member,
      JSON.stringify(data),
      stamp,
      stamp,
      ...guard.args,
    );
    check(row, 409, conflict);
    return { row: rowView(row, actor) };
  }
  check(["PATCH", "DELETE"].includes(method), 405, "Invalid row operation.");
  check(
    typeof rid === "string" && rid.length > 0 && rid.length <= 100,
    400,
    "Provide a table row ID.",
  );
  check(
    Number.isSafeInteger(body.version) && body.version > 0,
    400,
    "Provide the current record version.",
  );
  const condition = where + " AND id=? AND (" + guard.sql + ")";
  const params = [...args, rid, ...guard.args];
  const saved = await ctx.db.one(
    "SELECT data,version FROM app_table_rows WHERE " + condition,
    ...params,
  );
  check(saved, 404, "Record unavailable.");
  check(saved.version === body.version, 409, conflict);
  if (method === "DELETE") {
    const result = await ctx.db.run(
      "DELETE FROM app_table_rows WHERE " + condition + " AND version=?",
      ...params,
      body.version,
    );
    check(result.meta.changes, 409, conflict);
    return { ok: true };
  }
  const data = validateTableData(table, body.data, JSON.parse(saved.data));
  const row = await ctx.db.one(
    "UPDATE app_table_rows SET data=?,version=version+1,updated=? WHERE " +
      condition +
      " AND version=? RETURNING " +
      columns,
    JSON.stringify(data),
    now(),
    ...params,
    body.version,
  );
  check(row, 409, conflict);
  return { row: rowView(row, actor) };
}

export function projectTableAction(ctx, action, body, member, sessionHash) {
  const allowed = {
    "tables.list": ["table", "limit", "offset"],
    "tables.create": ["table", "data"],
    "tables.update": ["table", "id", "data", "version"],
    "tables.delete": ["table", "id", "version"],
  };
  check(Object.hasOwn(allowed, action), 404, "App action unavailable.");
  check(
    body &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      Object.keys(body).every((key) => allowed[action].includes(key)),
    400,
    "Check the table request fields.",
  );
  const actor = { member, sessionHash };
  if (action === "tables.list") return list(ctx, body.table, body, actor);
  const method = {
    "tables.create": "POST",
    "tables.update": "PATCH",
    "tables.delete": "DELETE",
  }[action];
  return mutate(ctx, body.table, method, body.id, body, actor);
}

// Only the authenticated Studio owner routes and the local operator CLI call these functions.
export function ownerTableRows(ctx, name, options = {}) {
  return list(ctx, name, options, { owner: true });
}
export function ownerTableMutation(ctx, name, method, rid, body = {}) {
  return mutate(ctx, name, method, rid, body, { owner: true });
}
export async function ownerTableCounts(ctx) {
  const names = Object.keys(parseProjectSchema(ctx.files).tables);
  const counts = Object.fromEntries(names.map((name) => [name, 0]));
  if (!names.length) return counts;
  const rows = await ctx.db.all(
    "SELECT table_name,count(*) n FROM app_table_rows WHERE project=? AND stage=? GROUP BY table_name",
    ctx.pid,
    ctx.stage,
  );
  for (const row of rows)
    if (Object.hasOwn(counts, row.table_name)) counts[row.table_name] = row.n;
  return counts;
}
