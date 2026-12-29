import { signAs, testBuma } from "./buma-fixture.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { api } from "../server/api.js";
import { publishedApp } from "../server/deployment.js";
import { localDatabase } from "../server/local-db.mjs";
import { templatesFor, TEMPLATES } from "../shared/templates.js";
import { safeFiles, dbOps } from "../server/core.js";
import { validateApp } from "../server/app-data.js";

async function setup(t) {
  const folder = mkdtempSync(path.join(tmpdir(), "studio-app-tests-"));
  const env = localDatabase(folder);
  env.bumaAuth = testBuma();
  t.after(() => {
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  function browser() {
    const cookies = new Map();
    async function request(route, method = "GET", body, extra = {}) {
      const isApp = route.startsWith("/apps/"),
        origin = "https://studio.test";
      const resp = await (isApp ? publishedApp : api)(
        new Request(origin + route, {
          method,
          headers: {
            origin,
            "content-type": "application/json",
            "x-app-request": "1",
            "x-studio-request": "1",
            cookie: [...cookies.values()].join("; "),
            ...extra,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        }),
        env,
      );
      const c = resp.headers.get("set-cookie")?.split(";")[0];
      if (c) cookies.set(c.split("=")[0], c);
      return resp;
    }
    async function call(route, method, body, status = 200) {
      const r = await request(route, method, body);
      const value = await r.json();
      assert.equal(
        r.status,
        status,
        route + " " + JSON.stringify(value).slice(0, 200),
      );
      return value;
    }
    return {
      call,
      request,
      action: (base, action, payload = {}, status = 200) =>
        call(base + "_api", "POST", { action, payload }, status),
    };
  }
  const owner = browser();
  await owner.call("/api/auth/guest", "POST", {}, 201);
  return { env, owner, browser };
}

test("all starter pages resolve directly at clean URLs and existing bookmarks keep their query", async (t) => {
  const { owner } = await setup(t);
  const query = "?id=test%2Freturn&tag=a%2Bb&tag=b";
  for (const template of Object.keys(TEMPLATES)) {
    const { id } = await owner.call("/api/projects", "POST", {
      name: "Routes " + template, template, deploy: true,
    }, 201);
    const { deployment } = await owner.call("/api/projects/" + id + "/deployment");
    const base = deployment.path;
    const { files } = await owner.call(base + "_bundle");
    for (const file of Object.keys(files).filter(name => name.endsWith(".html"))) {
      const route = file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
      const before = await owner.request(base + file + query);
      assert.equal(before.status, 308, template + " " + file);
      assert.equal(before.headers.get("location"), base + route + query);
      const opened = await owner.request(base + route + query);
      assert.equal(opened.status, 200, template + " " + route);
      assert.match(await opened.text(), /id="published-app"/);
    }
    for (const missing of ["pages/missing", "pages/missing.html", "database/schema.json", "data/resources", "%ZZ", "%2Findex.html"]) {
      assert.equal((await owner.request(base + missing)).status, 404);
    }
  }
});

test("nested indexes preserve their directory, bare deployment links preserve query and HEAD has an empty body", async (t) => {
  const { owner } = await setup(t);
  const { id } = await owner.call("/api/projects", "POST", { name: "Folders", template: "blank" }, 201);
  const route = "/api/projects/" + id;
  const { project } = await owner.call(route);
  const files = { ...project.files, "guide/index.html": "<main>Guide</main>",
    "guide/First visit.html": "<main>First visit</main>", "guide/chapter/index.html": "<main>Chapter</main>" };
  const { revision } = await owner.call(route, "PATCH", { revision: project.revision, files });
  const { deployment } = await owner.call(route + "/deployment", "POST", { revision });
  const base = deployment.path;
  for (const [legacy, canonical] of [
    [base.slice(0, -1), base],
    [base + "guide", base + "guide/"],
    [base + "guide/index.html", base + "guide/"],
    [base + "guide/First%20visit.html", base + "guide/First%20visit"],
    [base + "guide/chapter/index.html", base + "guide/chapter/"],
  ]) {
    const old = await owner.request(legacy + "?x=1", "HEAD");
    assert.equal(old.status, 308);
    assert.equal(old.headers.get("location"), canonical + "?x=1");
    const current = await owner.request(canonical, "HEAD");
    assert.equal(current.status, 200);
    assert.match(current.headers.get("content-type"), /text\/html/);
    assert.equal(await current.text(), "");
  }
});

test("Six template choices, safe nested source, persistent deployments and private app databases", async (t) => {
  assert.deepEqual(Object.keys(TEMPLATES).sort(), [
    "blank",
    "membership",
    "corporate",
    "sales",
    "shop",
    "system",
  ].sort());
  for (const lang of ["en", "ms"])
    for (const template of Object.values(templatesFor(lang)))
      validateApp(safeFiles(template.files));
  assert.throws(() => safeFiles({ "../outside.js": "" }));
  assert.throws(() => safeFiles({ "data/run.js": "" }));
  const { owner, browser } = await setup(t);
  await owner.call(
    "/api/projects",
    "POST",
    { name: "Retired", template: "quiz" },
    400,
  );
  const { id } = await owner.call(
    "/api/projects",
    "POST",
    { name: "Members", template: "membership", deploy: true },
    201,
  );
  const p = "/api/projects/" + id,
    dep = (await owner.call(p + "/deployment")).deployment,
    base = dep.path;
  assert.equal((await owner.request(base + "pages/login")).status, 200);
  const oldLogin = await owner.request(base + "pages/login.html?next=account%2Fme");
  assert.equal(oldLogin.status, 308);
  assert.equal(oldLogin.headers.get("location"), base + "pages/login?next=account%2Fme");
  assert.equal((await owner.request(base + "data/resources.json")).status, 404);
  const bundle = await owner.call(base + "_bundle");
  assert(!Object.keys(bundle.files).some((k) => k.startsWith("data/")));
  const reader = browser(),
    outsider = browser();
  await reader.action(base, "members.content", {}, 403);
  const person = {
    name: "Aina",
    email: "member@example.test",
    password: "member-password-123",
  };
  await reader.action(base, "signup", person);
  const content = await reader.action(base, "members.content");
  assert(content.resources[0].body.length > 60);
  assert(!JSON.stringify(bundle).includes(content.resources[0].body));
  const privateRecord = await reader.action(base, "records.save", {
    collection: "notes",
    data: { title: "My note" },
  });
  await outsider.action(base, "signup", {
    ...person,
    email: "else@example.test",
  });
  assert.equal(
    (await outsider.action(base, "records.list", { collection: "notes" }))
      .records.length,
    0,
  );
  await outsider.action(
    base,
    "records.remove",
    { collection: "notes", id: privateRecord.id },
    404,
  );
  await owner.call(
    p + "/runtime",
    "POST",
    { action: "members.content", payload: {} },
    403,
  );
  await owner.call(p + "/runtime", "POST", {
    action: "signup",
    payload: person,
  });
  await owner.call(p + "/runtime", "POST", {
    action: "enquiry",
    payload: {
      name: "Draft",
      email: "x@example.test",
      topic: "Draft",
      message: "Preview only",
    },
  });
  await reader.action(base, "enquiry", {
    name: "Live",
    email: "x@example.test",
    topic: "Reservation",
    message: "A real enquiry",
  });
  const manage = await owner.call(p + "/deployment");
  assert.equal(manage.members, 2);
  assert.deepEqual(
    manage.enquiries.map((e) => e.name),
    ["Live"],
  );
  const files = (await owner.call(p)).project.files;
  await owner.call(p, "PATCH", {
    revision: 1,
    files: { ...files, "pages/new.html": "<h1>New page</h1>" },
  });
  assert.equal((await reader.request(base + "pages/new.html")).status, 404);
  await owner.call(p + "/deployment", "POST", { revision: 1 }, 409);
  const updated = await owner.call(p + "/deployment", "POST", { revision: 2 });
  assert.equal(updated.deployment.path, base);
  assert.equal((await reader.request(base + "pages/new")).status, 200);
  await owner.call(p + "/deployment", "DELETE");
  assert.equal((await reader.request(base)).status, 404);
  await owner.call(p + "/deployment", "POST", { revision: 2 });
  assert.equal((await reader.action(base, "session")).user.email, person.email);
  const foreign = browser();
  await foreign.call("/api/auth/guest", "POST", {}, 201);
  await foreign.call(p + "/deployment", "GET", null, 404);
  assert.equal(
    (
      await reader.request(
        base + "_api",
        "POST",
        { action: "session" },
        { origin: "https://else.invalid" },
      )
    ).status,
    403,
  );
});
test("A previous membership deployment gains a billing page, real pass benefits and managed accounts without replacing its source", async (t) => {
  const { owner, browser } = await setup(t);
  const { id } = await owner.call("/api/projects", "POST", { name: "Existing club", template: "membership", deploy: true }, 201);
  const route = "/api/projects/" + id;
  const { project } = await owner.call(route);
  const files = { ...project.files };
  delete files["data/plans.json"];
  delete files["pages/plans.html"];
  const rules = JSON.parse(files["database/collections.json"]);
  delete rules.collections.plans;
  files["database/collections.json"] = JSON.stringify(rules);
  files["data/resources.json"] = JSON.stringify(JSON.parse(files["data/resources.json"]).filter(row => !row.access));
  files["index.html"] = files["index.html"].replaceAll("Ruang Reka", "My saved club");
  const { revision } = await owner.call(route, "PATCH", { revision: project.revision, files });
  const { deployment } = await owner.call(route + "/deployment", "POST", { revision });
  const base = deployment.path;
  assert.equal((await owner.request(base + "pages/billing-portal")).status, 200);
  assert.equal((await owner.call(base + "_bundle")).files["index.html"], files["index.html"]);
  const client = browser();
  assert.equal((await client.action(base, "billing.options")).plans[0].price, 3900);
  const initial = await owner.call(route + "/database/preset/reveal", "POST", {});
  await client.action(base, "login", { email: initial.preset.email, password: initial.password });
  assert.equal((await client.action(base, "members.content")).resources.length, 5);
  const dbRows = await owner.call(route + "/database/seed.resources");
  assert.equal(dbRows.rows.filter(row => row.data?.access === "pro").length, 2);
  assert.deepEqual((await owner.call(route)).project.files, files);
});

test("CHIP checkout calculates prices server-side and verifies payment directly with the merchant API", async (t) => {
  const { owner, browser, env } = await setup(t),
    buyer = browser();
  const { id } = await owner.call(
      "/api/projects",
      "POST",
      { name: "Store", template: "shop", deploy: true },
      201,
    ),
    p = "/api/projects/" + id;
  const brand = "00000000-0000-4000-8000-000000000001",
    key = "test-merchant-key";
  await owner.call(p + "/payments", "PUT", { brand, apiKey: key, cod: true });
  const state = await owner.call(p + "/deployment"),
    base = state.deployment.path;
  assert(!JSON.stringify(state).includes(key));
  assert(
    !(
      await dbOps(env.DB).one(
        "SELECT secret FROM app_payments WHERE project=?",
        id,
      )
    ).secret.includes(key),
  );
  const draftOptions = await owner.call(p + "/runtime", "POST", {
    action: "shop.options",
  });
  assert.equal(draftOptions.chip, false);
  const { products } = await buyer.action(base, "shop.catalog"),
    product = products[0];
  await buyer.action(base, "cart.set", {
    product: product.id,
    quantity: 2,
    price: 1,
  });
  const email = "buyer@example.test";
  await buyer.action(base, "signup", {
    name: "Buyer",
    email,
    password: "buyer-password-123",
  });
  const charge = {
    name: "Buyer",
    email,
    address: "Ampang, Selangor",
    requestId: "checkout-once",
    method: "chip",
    total: 1,
  };
  let created = 0,
    providerStatus = "created",
    amount = product.price * 2,
    orderId = "";
  t.mock.method(globalThis, "fetch", async (input, init) => {
    assert.equal(init.headers.Authorization, "Bearer " + key);
    assert.equal(init.redirect, "error");
    if (init.method === "POST") {
      assert.equal(
        String(input),
        "https://gate.chip-in.asia/api/v1/purchases/",
      );
      created++;
      const q = JSON.parse(init.body);
      assert.equal(q.brand_id, brand);
      assert.equal(q.purchase.currency, "MYR");
      assert.equal(q.purchase.products[0].price, product.price);
      assert.equal(q.purchase.products[0].quantity, 2);
      orderId = q.reference;
      for (const field of ["success_redirect", "failure_redirect", "cancel_redirect"])
        assert.equal(q[field], "https://studio.test" + base + "pages/confirmation?id=" + orderId);
      assert.equal(
        q.success_callback,
        "https://studio.test" + base + "_callback/" + orderId,
      );
      return Response.json({
        id: "purchase-for-test",
        checkout_url: "https://gate.chip-in.asia/p/test",
      });
    }
    assert.equal(
      String(input),
      "https://gate.chip-in.asia/api/v1/purchases/purchase-for-test/",
    );
    return Response.json({
      id: "purchase-for-test",
      brand_id: brand,
      reference: orderId,
      status: providerStatus,
      purchase: { currency: "MYR", total: amount },
    });
  });
  const record = await buyer.action(base, "shop.checkout", charge);
  assert.equal(record.order.total, amount);
  assert.equal(record.order.status, "pending");
  assert.equal(
    (await buyer.action(base, "shop.checkout", charge)).checkoutUrl,
    record.checkoutUrl,
  );
  assert.equal(created, 1);
  await owner.call(base + "_callback/" + orderId, "POST", { status: "paid" });
  assert.equal(
    (await buyer.action(base, "shop.order", { id: orderId })).order.status,
    "pending",
  );
  providerStatus = "paid";
  amount = 1;
  await owner.call(
    base + "_callback/" + orderId,
    "POST",
    { status: "paid" },
    502,
  );
  amount = product.price * 2;
  await owner.call(base + "_callback/" + orderId, "POST", {});
  assert.equal(
    (await buyer.action(base, "shop.order", { id: orderId })).order.status,
    "paid",
  );
  assert.equal((await owner.call(p + "/deployment")).orders.length, 1);
  assert.equal((await buyer.action(base, "cart.get")).total, 0);
});

test("Sales quotes use the published edition, preserve earlier reservations and write a single owner enquiry", async (t) => {
  const { owner, browser, env } = await setup(t);
  const { id } = await owner.call(
    "/api/projects",
    "POST",
    { name: "Fieldbook", template: "sales", deploy: true },
    201,
  );
  const route = "/api/projects/" + id;
  const { deployment } = await owner.call(route + "/deployment");
  const buyer = browser();
  const base = deployment.path;
  const original = (
    await buyer.action(base, "content.list", { collection: "editions" })
  ).items;
  const editions = original.map((edition, index) =>
    index === 0 ? { ...edition, price: 5200, initialsPrice: 800 } : edition,
  );
  const { project } = await owner.call(route);
  assert(project.files["AGENTS.md"].includes("sales.reserve"));
  assert(project.files["README.md"].includes("docker compose"));
  const publicFiles = (await buyer.call(base + "_bundle")).files;
  assert(
    !Object.keys(publicFiles).some(
      (file) => file.startsWith("database/") || /\.(md|sql)$/.test(file),
    ),
  );
  const { revision } = await owner.call(route, "PATCH", {
    revision: project.revision,
    files: { ...project.files, "data/editions.json": JSON.stringify(editions) },
  });
  const data = await owner.call(route + "/runtime", "POST", {
    action: "content.list",
    payload: { collection: "editions" },
  });
  assert.deepEqual(data.items, editions);
  assert.deepEqual(
    (await buyer.action(base, "content.list", { collection: "editions" }))
      .items,
    original,
  );
  const deployed = await owner.call(route + "/deployment", "POST", {
    revision,
  });
  assert.equal(deployed.deployment.path, base);
  const details = {
    edition: editions[0].id,
    quantity: 3,
    initials: "AR",
    note: "",
    quotedTotal: 18000,
    requestId: "fieldbook-order",
    name: "Nur",
    email: "nur@example.test",
  };
  await buyer.action(
    base,
    "sales.reserve",
    { ...details, quotedTotal: 4000 },
    409,
  );
  const reservation = await buyer.action(base, "sales.reserve", details);
  assert.equal(reservation.total, 18000);
  assert.deepEqual(
    await buyer.action(base, "sales.reserve", details),
    reservation,
  );
  await buyer.action(base, "sales.reserve", { ...details, quantity: 2 }, 409);
  const stored = await dbOps(env.DB).one(
    "SELECT price,initials_price,total FROM app_reservations WHERE id=? AND project=? AND stage='live'",
    reservation.id,
    id,
  );
  assert.deepEqual(
    [stored.price, stored.initials_price, stored.total],
    [5200, 800, 18000],
  );
  const inbox = (await owner.call(route + "/deployment")).enquiries;
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].id, reservation.id);
});

test("Guest templates and their independent projects move to the registered owner", async (t) => {
  const { owner, browser } = await setup(t);
  const { id: projectId } = await owner.call(
    "/api/projects",
    "POST",
    { name: "Starter", template: "blank" },
    201,
  );
  const saved = await owner.call(
    "/api/templates/from-project",
    "POST",
    { projectId, name: "Captured starter" },
    201,
  );
  await signAs((path, ...args) => owner.call("/api/" + path, ...args), "new-owner@example.test", "Aina");
  const mine = await owner.call("/api/templates");
  assert(mine.templates.some((item) => item.id === saved.id));
  const copy = await owner.call(
    "/api/templates/" + saved.id + "/create",
    "POST",
    {},
    201,
  );
  assert.deepEqual(
    (await owner.call("/api/projects/" + copy.id)).project.files,
    (await owner.call("/api/projects/" + projectId)).project.files,
  );
  const outsider = browser();
  await outsider.call("/api/auth/guest", "POST", {}, 201);
  assert.deepEqual((await outsider.call("/api/templates")).templates, []);
});
