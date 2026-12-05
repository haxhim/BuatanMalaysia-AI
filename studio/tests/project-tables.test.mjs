import assert from "node:assert/strict";
import test from "node:test";
import { projectHost } from "./project-host-fixture.mjs";
import {
  parseProjectSchema,
  schemaPath,
  validateSchemaChange,
  validateTableData,
} from "../shared/project-schema.js";
import {
  guardSchemaChange,
  ownerTableCounts,
  ownerTableMutation,
  ownerTableRows,
} from "../server/project-tables.js";

const attendance = {
  label: "Kehadiran",
  access: "private",
  fields: {
    student: { type: "text", required: true },
    day: { type: "date", required: true },
    status: { type: "enum", choices: ["present", "absent"] },
    count: { type: "integer" },
    score: { type: "number" },
    received: { type: "boolean" },
    clock: { type: "datetime" },
  },
};
const declared = (tables) => ({
  [schemaPath]: JSON.stringify({ version: 1, tables }),
});
const report = {
  student: "Alya",
  day: "2024-02-29",
  status: "present",
  received: false,
  count: 0,
  score: 0.5,
  clock: "2026-12-06T11:12+08:00",
};
const basic = { student: "Alya", day: "2024-02-29" };
const cases = (fn, status) =>
  assert.throws(fn, (error) => error.status === status);

test("Project schema validates identifiers, field definitions and strict dates without coercing member data", () => {
  assert.deepEqual(parseProjectSchema({}), { version: 1, tables: {} });
  assert.deepEqual(
    parseProjectSchema(declared({ attendance })).tables.attendance,
    attendance,
  );
  for (const input of [
    { [schemaPath]: "" },
    { [schemaPath]: "null" },
    { [schemaPath]: '{"version":"1","tables":{}}' },
    declared({ table: { ...attendance, fields: {} } }),
    declared({ "A name": attendance }),
    declared({ constructor: attendance }),
    declared({ t: { ...attendance, fields: { id: { type: "text" } } } }),
    declared({ t: { ...attendance, fields: { a: { type: "email" } } } }),
    declared({ t: { ...attendance, sql: "SELECT 1" } }),
    declared({ t: { access: "everyone", fields: { a: { type: "text" } } } }),
    declared({
      t: {
        ...attendance,
        fields: { a: { type: "enum", choices: ["x", "x"] } },
      },
    }),
    declared({
      t: { ...attendance, fields: { a: { type: "enum", choices: [1] } } },
    }),
    declared({
      t: { ...attendance, fields: { a: { type: "integer", required: 1 } } },
    }),
  ])
    cases(() => parseProjectSchema(input), 422);
  const expected = { ...report, clock: "2026-12-06T03:12:00.000Z" };
  assert.deepEqual(validateTableData(attendance, report), expected);
  assert.deepEqual(validateTableData(attendance, { status: null }, expected), {
    ...expected,
    status: null,
  });
  for (const values of [
    {},
    { student: " ", day: basic.day },
    { ...basic, student: null },
    { ...basic, day: "2025-02-29" },
    { ...basic, day: "2024-04-31" },
    { ...basic, count: 0.5 },
    { ...basic, count: "12" },
    { ...basic, score: Infinity },
    { ...basic, received: 1 },
    { ...basic, status: "other" },
    { ...basic, clock: "2024-02-30T11:12:42Z" },
    { ...basic, clock: "2024-02-29T11:12" },
    { ...basic, clock: "2024-02-29T24:05:00Z" },
    { ...basic, member: "another" },
    { ...basic, student: "a".repeat(4001) },
  ])
    cases(() => validateTableData(attendance, values), 400);
  const before = declared({ attendance });
  const added = declared({
    attendance: {
      ...attendance,
      label: "Attendance",
      fields: {
        ...attendance.fields,
        status: { type: "enum", choices: ["absent", "present", "late"] },
        note: { type: "text" },
      },
    },
  });
  validateSchemaChange(before, added, new Set(["attendance"]));
  validateSchemaChange(before, {}, new Set());
  cases(() => validateSchemaChange(before, {}, new Set(["attendance"])), 409);
  for (const changes of [
    { ...attendance, access: "public" },
    {
      ...attendance,
      fields: { ...attendance.fields, student: { type: "number" } },
    },
    {
      ...attendance,
      fields: {
        ...attendance.fields,
        status: { type: "enum", choices: ["present"] },
      },
    },
    {
      ...attendance,
      fields: {
        ...attendance.fields,
        status: { ...attendance.fields.status, required: true },
      },
    },
    {
      ...attendance,
      fields: {
        ...attendance.fields,
        teacher: { type: "text", required: true },
      },
    },
  ])
    cases(
      () =>
        validateSchemaChange(
          before,
          declared({ attendance: changes }),
          new Set(["attendance"]),
        ),
      409,
    );
});

async function install(host, template = "blank") {
  const project = await host.project(template);
  const shared = { fields: { title: { type: "text", required: true } } };
  const files = {
    ...(await host.owner.call(project.route)).project.files,
    ...declared({
      attendance,
      homework: { ...shared, access: "members" },
      bulletin: { ...shared, access: "public" },
      office: { ...shared, access: "admin" },
    }),
  };
  const { revision } = await host.owner.call(project.route, "PATCH", {
    files,
    revision: 1,
  });
  await host.owner.call(project.route + "/deployment", "POST", { revision });
  return { ...project, files };
}

test("Typed tables enforce signed app identities on all access modes and isolate projects and preview/live", async (t) => {
  const host = await projectHost(t),
    { owner, browser, db } = host;
  const project = await install(host),
    other = await install(host),
    a = browser(),
    b = browser(),
    admin = browser(),
    guest = browser();
  const base = project.live;
  const ctx = { db, pid: project.id, stage: "live", files: project.files };
  const auth = async (user, name) =>
    user.action(base, "signup", {
      name,
      email: name + "@example.test",
      password: "Testing-classroom-2026",
      role: "admin",
    });
  const alice = (await auth(a, "Alice")).user,
    bala = (await auth(b, "Bala")).user;
  assert.equal(alice.role, "user");
  const panel = await owner.call(project.base);
  assert.deepEqual(
    panel.presets.map((p) => p.slot),
    ["admin", "user"],
  );
  const revealed = await owner.call(project.base + "/preset/reveal", "POST", {
    slot: "admin",
  });
  const adminUser = (
    await admin.action(base, "login", {
      email: revealed.preset.email,
      password: revealed.password,
    })
  ).user;
  assert.equal(adminUser.role, "admin");
  const make = (user, table, data, status = 200) =>
    user.action(base, "tables.create", { table, data }, status);
  const list = (user, table, status = 200, options = {}) =>
    user.action(base, "tables.list", { table, ...options }, status);
  await list(guest, "attendance", 401);
  await list(guest, "homework", 401);
  await list(guest, "office", 401);
  assert.equal((await list(guest, "bulletin")).total, 0);
  await list(a, "office", 403);
  await make(guest, "bulletin", { title: "News" }, 401);
  for (const table of ["homework", "bulletin", "office"]) {
    await make(a, table, { title: "News" }, 403);
    const added = await make(admin, table, { title: "Jadual kelas" });
    assert.equal(added.row.version, 1);
  }
  assert.equal((await list(a, "homework")).rows[0].data.title, "Jadual kelas");
  assert.equal((await list(guest, "bulletin")).rows[0].member, undefined);
  assert.equal((await list(admin, "office")).total, 1);
  const { row } = await make(a, "attendance", report);
  assert.equal(row.data.clock, "2026-12-06T03:12:00.000Z");
  assert.equal(row.member, undefined);
  await make(b, "attendance", { ...basic, student: "Bala" });
  assert.deepEqual(
    (await list(a, "attendance")).rows.map((r) => r.id),
    [row.id],
  );
  const adminList = await list(admin, "attendance");
  assert.deepEqual(
    adminList.rows.map((r) => r.member).sort(),
    [alice.id, bala.id].sort(),
  );
  for (const user of [b, admin])
    await user.action(
      base,
      "tables.update",
      {
        table: "attendance",
        id: row.id,
        version: 1,
        data: { status: "absent" },
      },
      404,
    );
  await a.action(
    base,
    "tables.create",
    { table: "attendance", data: basic, role: "admin", member: bala.id },
    400,
  );
  const update = await a.action(base, "tables.update", {
    table: "attendance",
    id: row.id,
    version: 1,
    data: { status: "absent" },
  });
  assert.equal(update.row.version, 2);
  assert.equal(update.row.data.student, "Alya");
  await a.action(
    base,
    "tables.delete",
    { table: "attendance", id: row.id, version: 1 },
    409,
  );
  await b.action(
    base,
    "tables.delete",
    { table: "attendance", id: row.id, version: 2 },
    404,
  );
  assert.equal(
    (await a.action(other.live, "tables.list", { table: "bulletin" })).total,
    0,
  );
  await a.action(other.live, "tables.list", { table: "attendance" }, 401);
  assert.equal(
    (
      await owner.call(project.route + "/runtime", "POST", {
        action: "tables.list",
        payload: { table: "bulletin" },
      })
    ).total,
    0,
  );
  const counts = await ownerTableCounts(ctx);
  assert.deepEqual(counts, {
    attendance: 2,
    homework: 1,
    bulletin: 1,
    office: 1,
  });
  const beyond = await ownerTableRows(ctx, "attendance", {
    offset: 9,
    limit: 1,
  });
  assert.equal(beyond.total, 2);
  assert.deepEqual(beyond.rows, []);
  await assert.rejects(
    () => ownerTableMutation(ctx, "attendance", "POST", null, { data: basic }),
    (error) => error.status === 400,
  );
  await assert.rejects(
    () =>
      ownerTableMutation(
        { ...ctx, pid: other.id },
        "attendance",
        "POST",
        null,
        { data: basic, member: alice.id },
      ),
    (error) => error.status === 404,
  );
  const assigned = await ownerTableMutation(ctx, "attendance", "POST", null, {
    data: { ...basic, student: "Alya B." },
    member: alice.id,
  });
  assert.equal(assigned.row.member, alice.id);
  const results = await Promise.allSettled(
    [2, 3].map((n) =>
      ownerTableMutation(ctx, "attendance", "PATCH", assigned.row.id, {
        version: 1,
        data: { count: n },
      }),
    ),
  );
  assert.deepEqual(
    results
      .map((result) =>
        result.status === "fulfilled" ? 200 : result.reason.status,
      )
      .sort(),
    [200, 409],
  );
  await a.action(base, "tables.delete", {
    table: "attendance",
    id: row.id,
    version: 2,
  });
  assert.equal((await list(a, "attendance")).total, 1);
  const bundle = await guest.call(base + "_bundle");
  assert.equal(Object.hasOwn(bundle.files, schemaPath), false);
  assert.ok(!JSON.stringify(bundle).includes("Alya B."));
});

test("Empty tables can be redesigned; an atomic guard protects rows created during a schema edit", async (t) => {
  const host = await projectHost(t),
    { owner, db, browser } = host,
    p = await install(host);
  const ctx = { db, pid: p.id, stage: "live", files: p.files };
  const without = { ...p.files };
  delete without[schemaPath];
  const guard = await guardSchemaChange(ctx, p.files, without);
  const person = browser();
  await person.action(p.live, "signup", {
    name: "Learner",
    email: "draft@example.test",
    password: "Testing-classroom-2026",
  });
  await person.action(p.live, "tables.create", {
    table: "attendance",
    data: basic,
  });
  const changed = await db.run(
    "UPDATE deployments SET files=? WHERE project=? AND (" + guard.sql + ")",
    JSON.stringify(without),
    p.id,
    ...guard.args,
  );
  assert.equal(changed.meta.changes, 0);
  await assert.rejects(
    () => guardSchemaChange(ctx, p.files, without),
    (error) => error.status === 409 && error.message.includes("attendance"),
  );
  const draft = await guardSchemaChange(
    { ...ctx, stage: "preview" },
    p.files,
    without,
  );
  const saved = await db.run(
    "UPDATE projects SET files=? WHERE id=? AND (" + draft.sql + ")",
    JSON.stringify(without),
    p.id,
    ...draft.args,
  );
  assert.equal(saved.meta.changes, 1);
  await assert.rejects(
    () =>
      ownerTableMutation(
        { ...ctx, stage: "preview" },
        "bulletin",
        "POST",
        null,
        { data: { title: "stale" } },
      ),
    (error) => error.status === 409,
  );
  const original = JSON.parse(p.files[schemaPath]);
  original.tables.attendance.fields.room = { type: "text" };
  const additive = { ...p.files, [schemaPath]: JSON.stringify(original) };
  assert.equal((await guardSchemaChange(ctx, p.files, additive)).sql, "1");
  await db.run(
    "UPDATE deployments SET files=? WHERE project=?",
    JSON.stringify(additive),
    p.id,
  );
  const list = await person.action(p.live, "tables.list", {
    table: "attendance",
  });
  assert.equal(list.total, 1);
  const extended = await person.action(p.live, "tables.update", {
    table: "attendance",
    id: list.rows[0].id,
    version: 1,
    data: { room: "B1" },
  });
  assert.equal(extended.row.data.room, "B1");
  assert.equal(
    (await owner.call(p.route)).project.files[schemaPath],
    undefined,
  );
});
