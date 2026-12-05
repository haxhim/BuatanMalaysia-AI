import assert from "node:assert/strict";
import test from "node:test";
import { projectHost } from "./project-host-fixture.mjs";

const attendance = {
  label: "Kehadiran",
  access: "private",
  fields: {
    lesson: { type: "text", label: "Kelas", required: true },
    present: { type: "boolean", label: "Hadir", required: true },
    day: { type: "date", required: true },
  },
};
const sessions = {
  label: "Class sessions",
  access: "public",
  fields: {
    title: { type: "text", label: "Class name", required: true },
    seats: { type: "integer", required: true },
    fee: { type: "number" },
    online: { type: "boolean" },
    day: { type: "date" },
    starts: { type: "datetime" },
    status: { type: "enum", choices: ["Open", "Full"], required: true },
  },
};

async function saveSchema(owner, route, tables, publish = false) {
  const { project } = await owner.call(route);
  const files = {
    ...project.files,
    "database/schema.json": JSON.stringify({ version: 1, tables }),
  };
  const { revision } = await owner.call(route, "PATCH", {
    revision: project.revision,
    files,
  });
  if (publish) await owner.call(route + "/deployment", "POST", { revision });
}

test("owner table schemas, rows, typed values and optimistic edits use the selected deployment stage", async (t) => {
  const { owner, project, browser } = await projectHost(t);
  const app = await project("blank"),
    base = app.base + "/table.sessions";
  await saveSchema(owner, app.route, { sessions }, true);
  await saveSchema(owner, app.route, { sessions, attendance });
  const live = await owner.call(app.base),
    preview = await owner.call(app.base + "?stage=preview");
  assert.deepEqual(
    live.tables.filter((x) => x.logicalName).map((x) => x.logicalName),
    ["sessions"],
  );
  assert.deepEqual(
    preview.tables.filter((x) => x.logicalName).map((x) => x.logicalName),
    ["sessions", "attendance"],
  );
  await owner.call(app.base + "/table.attendance?stage=live", "GET", null, 404);
  const table = live.tables.find((x) => x.key === "table.sessions");
  assert.equal(table.label, "Class sessions");
  assert.equal(table.access, "public");
  assert.equal(
    table.columns.find((x) => x.key === "title").label,
    "Class name",
  );
  assert.equal(table.columns.find((x) => x.key === "seats").required, true);
  assert.equal(table.columns.find((x) => x.key === "fee").required, false);
  assert.equal(table.columns.find((x) => x.key === "online").type, "boolean");
  assert.deepEqual(table.columns.find((x) => x.key === "status").options, [
    "Open",
    "Full",
  ]);
  const values = {
    title: "Batik",
    seats: 3,
    fee: 12.5,
    online: false,
    day: "2028-02-29",
    starts: "2028-02-29T09:00:15.125+08:00",
    status: "Open",
  };
  await owner.call(base + "?stage=live", "POST", { values }, 201);
  const page = await owner.call(base + "?limit=1&offset=0");
  assert.equal(page.table.count, 1);
  assert.equal(page.limit, 1);
  assert.equal(page.total, 1);
  assert.equal((await owner.call(base + "?stage=preview")).total, 0);
  const row = page.rows[0];
  assert.equal(row.fee, 12.5);
  assert.equal(row.online, false);
  assert.equal(row.starts, "2028-02-29T01:00:15.125Z");
  assert.equal(row.member, null);
  assert.equal(row.version, 1);
  for (const changes of [
    { seats: 1.2 },
    { fee: "1.20" },
    { online: 0 },
    { day: "2027-02-29" },
    { status: "hidden" },
    { id: "forged" },
  ]) {
    await owner.call(base, "POST", { values: { ...values, ...changes } }, 400);
  }
  await owner.call(base, "POST", { values: { seats: 3 } }, 400);
  const path = base + "/" + row.id;
  const writes = await Promise.all(
    ["First edit", "Second edit"].map((title) =>
      owner.request(path, "PATCH", {
        version: row.version,
        values: { title, fee: null },
      }),
    ),
  );
  assert.deepEqual(writes.map((x) => x.status).sort(), [200, 409]);
  const [changed] = (await owner.call(base)).rows;
  assert.equal(changed.version, 2);
  assert.equal(changed.fee, null);
  assert.equal(changed.online, false);
  assert.equal(changed.day, values.day);
  await owner.call(path, "DELETE", { version: row.version }, 409);
  const stranger = browser();
  await stranger.call("/api/auth/guest", "POST", {}, 201);
  await stranger.call(base, "GET", null, 404);
  await stranger.call(path, "DELETE", { version: changed.version }, 404);
  await owner.call(path, "DELETE", { version: changed.version });
  assert.equal((await owner.call(base)).total, 0);
});

test("private owner rows bind to an active member in the same project and environment", async (t) => {
  const { owner, project } = await projectHost(t);
  const app = await project("membership"),
    other = await project("membership");
  await saveSchema(owner, app.route, { attendance }, true);
  const schema = await owner.call(app.base);
  const member = schema.presets.find((p) => p.role !== "admin")?.id;
  assert.ok(member);
  const values = { lesson: "Merlimau", day: "2029-04-18", present: false };
  const base = app.base + "/table.attendance";
  assert.equal(
    schema.tables
      .find((x) => x.key === "table.attendance")
      .columns.find((x) => x.key === "member").required,
    true,
  );
  await owner.call(base, "POST", { values }, 400);
  const foreign = (await owner.call(other.base)).preset.id;
  const previewMember = (await owner.call(app.base + "?stage=preview")).preset
    .id;
  for (const invalid of [foreign, previewMember]) {
    const res = await owner.request(base, "POST", {
      values: { ...values, member: invalid },
    });
    assert.equal(res.status, 404);
  }
  await owner.call(base, "POST", { values: { ...values, member } }, 201);
  const [row] = (await owner.call(base)).rows;
  assert.equal(row.member, member);
  assert.equal(row.present, false);
  await owner.call(
    base + "/" + row.id,
    "PATCH",
    { version: row.version, values: { member: foreign } },
    400,
  );
  assert.equal((await owner.call(base + "?stage=preview")).total, 0);
});
