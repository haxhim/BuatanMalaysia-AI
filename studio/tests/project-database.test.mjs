import assert from "node:assert/strict";
import test from "node:test";
import { projectHost as setup } from "./project-host-fixture.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps, hashPassword } from "../server/core.js";
import { ensurePresets } from "../server/project-presets.js";

test("Existing application signups and a pending initial credential survive the role migration", async (t) => {
  const folder = mkdtempSync(path.join(os.tmpdir(), "buatan-db-upgrade-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const old = new DatabaseSync(path.join(folder, "studio.sqlite")),
    migrations = fileURLToPath(new URL("../drizzle/", import.meta.url));
  old.exec("PRAGMA foreign_keys=ON; CREATE TABLE _migrations(name TEXT PRIMARY KEY)");
  for (const file of readdirSync(migrations)
    .filter((v) => /^000[0-6]_.+\.sql$/.test(v))
    .sort()) {
    old.exec(readFileSync(path.join(migrations, file), "utf8"));
    old.prepare("INSERT INTO _migrations VALUES(?)").run(file);
  }
  const files = {
    "index.html": "<html lang='en'></html>",
    "pages/login.html": "<main>Sign in</main>",
  };
  const hash = await hashPassword("an-existing-test-credential");
  old.exec(
    "INSERT INTO institutions(id,name) VALUES('old','Previous install'); INSERT INTO users(id,institution,name,role,created) VALUES('owner','old','Owner','student',0)",
  );
  old
    .prepare(
      "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES('original','owner','Original','','membership',?,0)",
    )
    .run(JSON.stringify(files));
  old
    .prepare(
      "INSERT INTO app_members(id,project,stage,email,name,password,created) VALUES('actual','original','live','actual@example.test','Actual user',?,0),('existing-preset','original','live','initial@example.test','Preset',?,0)",
    )
    .run(hash, hash);
  old
    .prepare(
      "INSERT INTO app_project_presets(project,stage,member,initial) VALUES('original','live','existing-preset','previous-protected-material')",
    )
    .run();
  old.close();
  const env = localDatabase(folder);
  try {
    const db = dbOps(env.DB),
      ctx = { db, env, pid: "original", stage: "live", template: "membership", files };
    const [preset] = await ensurePresets(ctx);
    assert.equal(preset.id, "existing-preset");
    assert.equal(preset.slot, "user");
    assert(preset.canReveal);
    assert.deepEqual(
      { ...(await db.one("SELECT role,password,email FROM app_members WHERE id='actual'")) },
      { role: "user", password: hash, email: "actual@example.test" },
    );
    assert.equal((await db.one("SELECT count(*) n FROM app_members")).n, 2);
    assert.equal(
      (await db.one("SELECT initial FROM app_project_presets")).initial,
      "previous-protected-material",
    );
  } finally {
    env.close();
  }
});

test("Preset creation, one-time reveal, credential changes and deletion respect project and deployment stages", async (t) => {
  const { owner, project, browser, db } = await setup(t);
  const { id, route, base, live } = await project("membership");
  const other = await project("membership"),
    otherOwner = browser(),
    member = browser();
  await otherOwner.call("/api/auth/guest", "POST", {}, 201);
  await otherOwner.call(base, "GET", null, 404);
  const [a, b] = await Promise.all([owner.call(base), owner.call(base)]);
  assert.equal(a.stage, "live");
  assert.deepEqual(a.availableStages, ["live", "preview"]);
  assert.equal(a.loginPath, live + "pages/login.html");
  assert.equal(a.preset.id, b.preset.id);
  assert.equal(a.presets.length, 1);
  const { preset } = a;
  assert.equal(preset.canReveal, true);
  const revealed = await Promise.all([
    owner.request(base + "/preset/reveal", "POST", {}),
    owner.request(base + "/preset/reveal", "POST", {}),
  ]);
  assert.deepEqual(revealed.map((r) => r.status).sort(), [200, 409]);
  const { password } = await revealed.find((r) => r.ok).json();
  assert(!JSON.stringify(await owner.call(base)).includes(password));
  assert.equal(
    (await db.one("SELECT initial FROM app_project_presets WHERE project=? AND stage='live'", id))
      .initial,
    null,
  );
  assert.notEqual((await owner.call(base + "?stage=preview")).preset.id, preset.id);
  assert.notEqual((await owner.call(other.base)).preset.email, preset.email);
  await member.action(other.live, "login", { email: preset.email, password }, 403);
  await owner.call(
    route + "/runtime",
    "POST",
    { action: "login", payload: { email: preset.email, password } },
    403,
  );
  const signed = await member.action(live, "login", { email: preset.email, password });
  assert.equal(signed.user.id, preset.id);
  assert.equal(signed.user.role, "user");
  const listing = await owner.call(base + "/members");
  assert.equal(listing.total, 1);
  assert(!("password" in listing.rows[0]));
  const changed = await owner.call(base + "/preset/reset", "POST", { version: preset.version });
  assert.notEqual(changed.password, password);
  assert.equal((await member.action(live, "session")).user, null);
  await member.action(live, "login", { email: preset.email, password }, 403);
  await member.action(live, "login", { email: preset.email, password: changed.password });
  await owner.call(
    base + "/members/" + preset.id,
    "PATCH",
    { version: preset.version, values: { name: "Stale" } },
    409,
  );
  await owner.call(base + "/members/" + preset.id, "DELETE", { version: changed.preset.version });
  assert.equal((await owner.call(base)).preset.active, false);
  assert.equal((await member.action(live, "session")).user, null);
  const replacement = await member.action(live, "signup", {
    email: preset.email,
    name: "A different member",
    password: "different-password",
  });
  assert.notEqual(replacement.user.id, preset.id);
  assert.equal((await owner.call(base)).preset.active, false);
  const restored = await owner.call(base + "/preset/create", "POST", {});
  assert.notEqual(restored.preset.email, preset.email);
  assert.notEqual(restored.preset.id, preset.id);
  assert.equal((await member.action(live, "session")).user.id, replacement.user.id);
  assert.equal((await owner.call(route + "/deployment")).members, 1);
  assert.equal((await owner.call(base + "/members")).total, 2);
});

test("Owner edits affect runtime content, account login and private records immediately, keeping receipts intact", async (t) => {
  const { owner, project, browser } = await setup(t),
    shop = await project("shop"),
    buyer = browser();
  const { base, live, route } = shop;
  const people = base + "/members";
  const values = { name: "Nora", email: "nora@example.test", password: "my-first-test-password" };
  await owner.call(people, "POST", { values }, 201);
  const { user } = await buyer.action(live, "login", values);
  const link = people + "/" + user.id;
  let row = (await owner.call(people)).rows.find((r) => r.id === user.id);
  await owner.call(link, "PATCH", {
    version: row.version,
    values: { password: "second-test-password", name: "Nora K." },
  });
  assert.equal((await buyer.action(live, "session")).user, null);
  await buyer.action(live, "login", { email: values.email, password: "second-test-password" });
  const record = await buyer.action(live, "records.save", {
    collection: "shelf",
    data: { note: "original" },
  });
  const rec = (await owner.call(base + "/records")).rows.find((r) => r.id === record.id);
  await owner.call(base + "/records/" + rec.id, "PATCH", {
    version: rec.version,
    values: { data: { note: "new" } },
  });
  assert.deepEqual(
    (await buyer.action(live, "records.list", { collection: "shelf" })).records[0].data,
    { note: "new" },
  );
  const collection = base + "/seed.catalog",
    source = (await owner.call(collection)).rows;
  const cup = source[0];
  await owner.call(collection + "/" + cup.id, "PATCH", {
    version: cup.version,
    values: { data: { ...cup.data, name: "Studio cup", price: 5123 } },
  });
  assert.equal((await buyer.action(live, "shop.catalog")).products[0].price, 5123);
  assert.equal(
    (await owner.call(route + "/runtime", "POST", { action: "shop.catalog", payload: {} }))
      .products[0].price,
    cup.data.price,
  );
  await owner.call(
    collection + "/" + cup.id,
    "PATCH",
    { version: cup.version, values: { data: cup.data } },
    409,
  );
  const newProduct = { id: "edited-product", name: "New tray", description: "", price: 4000 };
  await owner.call(collection, "POST", { values: { data: newProduct } }, 201);
  const newRow = (await owner.call(collection)).rows.find((r) => r.id === newProduct.id);
  await owner.call(collection + "/" + newProduct.id, "DELETE", { version: newRow.version });
  assert(!(await buyer.action(live, "shop.catalog")).products.some((p) => p.id === newProduct.id));
  await buyer.action(live, "cart.set", { product: cup.id, quantity: 2 });
  const { order } = await buyer.action(live, "shop.checkout", {
    ...values,
    address: "Ipoh",
    method: "cod",
    requestId: "database-shop-order",
  });
  assert.equal(order.total, 10246);
  await owner.call(collection + "/reset", "POST", {});
  assert.equal((await buyer.action(live, "shop.catalog")).products[0].price, cup.data.price);
  row = (await owner.call(people)).rows.find((r) => r.id === user.id);
  await owner.call(link, "DELETE", { version: row.version });
  assert.equal((await buyer.action(live, "session")).user, null);
  assert.equal((await owner.call(base + "/records")).total, 0);
  assert.equal((await owner.call(base + "/orders")).rows[0].total, 10246);
  await owner.call(base + "/orders/" + order.id, "DELETE", { version: 1 }, 405);
  const later = await buyer.action(live, "signup", values);
  assert.notEqual(later.user.id, user.id);
  assert.deepEqual((await buyer.action(live, "shop.orders")).orders, []);
});

test("Physical tables expose sanitized schemas and support scoped enquiry and member-record changes", async (t) => {
  const { owner, project, browser } = await setup(t),
    p = await project("corporate"),
    other = await project("membership");
  const summary = await owner.call(p.base);
  assert.equal(summary.preset.supported, false);
  assert(!summary.tables.some((table) => table.key === "billing"));
  const schema = summary.tables.find((table) => table.key === "enquiries");
  assert.equal(schema.sqlName, "app_enquiries");
  assert(
    schema.canCreate &&
      schema.canDelete &&
      schema.columns.some((col) => col.key === "message" && col.edit),
  );
  await owner.call(p.base + "/app_visitors", "GET", null, 404);
  await owner.call(p.base + "/users", "GET", null, 404);
  await owner.call(p.base + "/members?offset=-1", "GET", null, 400);
  const input = {
    name: "Tan",
    email: "tan@example.test",
    topic: "Repair",
    message: "Can you restore the book?",
  };
  const arrived = await browser().action(p.live, "enquiry", input);
  await owner.call(p.base + "/enquiries", "POST", { values: { ...input, name: "Mira" } }, 201);
  assert.equal((await owner.call(p.base + "/enquiries?stage=preview")).total, 0);
  let result = await owner.call(p.base + "/enquiries?limit=1&offset=1");
  assert.equal(result.total, 2);
  assert.equal(result.rows.length, 1);
  const enquiry = (await owner.call(p.base + "/enquiries")).rows.find(
    (row) => row.id === arrived.id,
  );
  const url = p.base + "/enquiries/" + enquiry.id;
  await owner.call(url, "PATCH", {
    version: enquiry.version,
    values: { message: "Customer called back." },
  });
  await owner.call(url, "DELETE", { version: enquiry.version }, 409);
  result = await owner.call(p.route + "/deployment");
  assert.equal(
    result.enquiries.find((row) => row.id === enquiry.id).message,
    "Customer called back.",
  );
  const revised = (await owner.call(p.base + "/enquiries")).rows.find(
    (row) => row.id === enquiry.id,
  );
  await owner.call(url, "DELETE", { version: revised.version });
  assert.equal((await owner.call(p.base + "/enquiries")).total, 1);
  const stranger = (await owner.call(other.base)).preset.id;
  await owner.call(
    p.base + "/records",
    "POST",
    { values: { member: stranger, collection: "notes", data: { note: "other project" } } },
    409,
  );
  const user = browser(),
    { user: account } = await user.action(p.live, "signup", {
      name: "Writer",
      email: "writer@example.test",
      password: "writer-example-password",
    });
  await owner.call(
    p.base + "/records",
    "POST",
    { values: { member: account.id, collection: "notes", data: { note: "same project" } } },
    201,
  );
  assert.deepEqual(
    (await user.action(p.live, "records.list", { collection: "notes" })).records[0].data,
    { note: "same project" },
  );
  const row = (await owner.call(p.base + "/members")).rows.find((v) => v.id === account.id);
  const reset = await owner.call(p.base + "/members/" + account.id + "/reset", "POST", {
    version: row.version,
  });
  assert.equal((await user.action(p.live, "session")).user, null);
  await user.action(p.live, "login", { email: row.email, password: reset.password });
});

test("System presets, return role and monitoring are application scoped", async (t) => {
  const { owner, project, browser } = await setup(t),
    sys = await project("system"),
    foreign = await project("membership");
  const { base, live } = sys,
    admin = browser(),
    ordinary = browser();
  const summary = await owner.call(base);
  assert.deepEqual(
    summary.presets.map((p) => p.slot),
    ["admin", "user"],
  );
  const administrator = await owner.call(base + "/preset/reveal", "POST", { slot: "admin" });
  const sample = await owner.call(base + "/preset/reveal", "POST", { slot: "user" });
  assert.notEqual(administrator.password, sample.password);
  assert.equal(
    (
      await admin.action(live, "login", {
        email: administrator.preset.email,
        password: administrator.password,
      })
    ).user.role,
    "admin",
  );
  await ordinary.action(live, "signup", {
    name: "Member",
    email: "somebody@example.test",
    password: "public-signup-password",
    role: "admin",
  });
  assert.equal((await ordinary.action(live, "session")).user.role, "user");
  await ordinary.action(live, "system.overview", {}, 403);
  await admin.action(foreign.live, "system.overview", {}, 403);
  const stats = await admin.action(live, "system.overview", { limit: 2 });
  assert.equal(stats.users.length, 2);
  assert.equal(stats.metrics.users, 3);
  assert.equal(stats.metrics.admins, 1);
  assert(stats.metrics.activeMembers >= 2);
  assert(!JSON.stringify(stats).includes("password"));
  const normal = (await owner.call(base + "/members")).rows.find(
    (m) => m.email === "somebody@example.test",
  );
  await owner.call(base + "/members/" + normal.id, "PATCH", {
    version: normal.version,
    values: { role: "admin" },
  });
  assert.equal((await ordinary.action(live, "session")).user, null);
  await ordinary.action(live, "login", { email: normal.email, password: "public-signup-password" });
  assert.equal((await ordinary.action(live, "system.overview")).metrics.admins, 2);
});
