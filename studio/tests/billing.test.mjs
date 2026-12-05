import assert from "node:assert/strict";
import test from "node:test";
import { projectHost } from "./project-host-fixture.mjs";

const origin = "https://projects.test";
const brand = "00000000-0000-4000-8000-000000000066";
const secret = "merchant-fixture-only";
const customer = {
  name: "Aina",
  email: "aina@billing.invalid",
  password: "billing-fixture-password",
};
const day = 86400000;

// The only outbound interface exercised by these tests is the CHIP merchant API.
function merchant(t) {
  const byId = new Map(),
    purchases = [];
  const mode = { next: "success" };
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin, "https://gate.chip-in.asia");
    assert.equal(init.headers.Authorization, "Bearer " + secret);
    assert.equal(init.redirect, "error");
    if (init.method === "POST") {
      assert.equal(url.pathname, "/api/v1/purchases/");
      const body = JSON.parse(init.body),
        next = mode.next;
      mode.next = "success";
      if (next === "declined") return Response.json({ error: "Declined" }, { status: 422 });
      assert.equal(body.brand_id, brand);
      assert.equal(body.purchase.currency, "MYR");
      const id = "fixture-" + (purchases.length + 1);
      const record = {
        id,
        body,
        status: "pending",
        overrides: {},
        total: body.purchase.products.reduce((sum, line) => sum + line.price * line.quantity, 0),
      };
      purchases.push(record);
      byId.set(id, record);
      if (next === "uncertain") throw Error("Network disconnected after purchase creation");
      return Response.json({ id, checkout_url: "https://gate.chip-in.asia/test/" + id });
    }
    assert.equal(init.method, "GET");
    const id = url.pathname.split("/").filter(Boolean).at(-1),
      r = byId.get(id);
    assert(r, "Unknown purchase ID");
    return Response.json({
      id,
      reference: r.body.reference,
      brand_id: brand,
      status: r.status,
      purchase: { currency: "MYR", total: r.total },
      ...r.overrides,
    });
  });
  return { purchases, mode };
}
async function enable(owner, p) {
  await owner.call(p.route + "/payments", "PUT", { brand, apiKey: secret, cod: true });
}
async function publishFiles(owner, p, additions) {
  const { project } = await owner.call(p.route);
  const { revision } = await owner.call(p.route, "PATCH", {
    revision: project.revision,
    files: { ...project.files, ...additions },
  });
  await owner.call(p.route + "/deployment", "POST", { revision });
}

test("CHIP membership access is verified against the merchant, scoped, idempotent and time-limited", async (t) => {
  const { owner, project, browser, db } = await projectHost(t),
    p = await project("membership");
  const customerApp = browser(),
    anonymous = browser(),
    gateway = merchant(t);
  await publishFiles(owner, p, {
    "data/plans.json": JSON.stringify([{ id: "pro", name: "Studio pass", price: 3900, days: 30 }]),
    "data/resources.json": JSON.stringify([
      { id: "free", title: "Free guide", body: "Private free member guide" },
      {
        id: "pro-guide",
        title: "Studio guide",
        access: "pro",
        body: "A private premium fixture body.",
      },
      { id: "other-guide", title: "Other plan", access: "different", body: "Other plan only." },
    ]),
  });
  const intent = { kind: "plan", plan: "pro", requestId: "membership-intent", quotedTotal: 3900 };
  assert.equal((await anonymous.action(p.live, "billing.options")).chip, false);
  await anonymous.action(p.live, "billing.checkout", intent, 409);
  await enable(owner, p);
  const draft = await owner.call(p.route + "/runtime", "POST", { action: "billing.options" });
  assert.equal(draft.preview, true);
  assert.equal(draft.chip, false);
  await owner.call(
    p.route + "/runtime",
    "POST",
    { action: "billing.checkout", payload: intent },
    409,
  );
  await anonymous.action(p.live, "billing.checkout", intent, 403);
  await customerApp.action(p.live, "signup", customer);
  const guides = async () =>
    (await customerApp.action(p.live, "members.content")).resources.map((g) => g.id);
  assert.deepEqual(await guides(), ["free"]);
  await customerApp.action(p.live, "billing.checkout", { ...intent, quotedTotal: 1 }, 409);
  assert.equal(gateway.purchases.length, 0);
  const attempt = () =>
    customerApp.request(p.live + "_api", "POST", { action: "billing.checkout", payload: intent });
  const responses = await Promise.all([attempt(), attempt()]);
  assert(responses.some((r) => r.ok));
  assert(responses.every((r) => r.ok || r.status === 409));
  const first = await customerApp.action(p.live, "billing.checkout", intent);
  assert.equal(first.payment.status, "pending");
  assert.equal(first.payment.total, 3900);
  assert.equal(gateway.purchases.length, 1);
  const record = gateway.purchases[0],
    pid = first.payment.id;
  for (const field of ["success_redirect", "cancel_redirect", "failure_redirect"])
    assert.equal(record.body[field], origin + p.live + "pages/billing-portal.html?id=" + pid);
  assert.equal(record.body.success_callback, origin + p.live + "_callback/" + pid);
  assert.equal(
    (await anonymous.request(p.live + "pages/billing-portal.html?id=" + pid)).status,
    200,
  );
  const bundle = await anonymous.call(p.live + "_bundle");
  assert(!JSON.stringify(bundle).includes("A private premium fixture body."));
  assert(bundle.files["pages/billing-portal.html"]);
  assert(!JSON.stringify(bundle).includes(secret));
  const other = await customerApp.action(p.live, "billing.checkout", {
    ...intent,
    requestId: "second-tab",
  });
  assert.equal(other.payment.id, pid);
  assert.equal(gateway.purchases.length, 1);
  await anonymous.action(p.live, "billing.status", { id: pid }, 404);
  await anonymous.action(p.live, "signup", { ...customer, email: "someone@billing.invalid" });
  await anonymous.action(p.live, "billing.status", { id: pid }, 404);
  await owner.call(p.live + "_callback/" + pid, "POST", { status: "paid", amount: 3900 });
  assert.deepEqual(await guides(), ["free"]);
  record.status = "paid";
  for (const mismatch of [
    { id: "wrong" },
    { reference: "another-charge" },
    { brand_id: "another-brand" },
    { purchase: { currency: "USD", total: 3900 } },
    { purchase: { currency: "MYR", total: 1 } },
  ]) {
    record.overrides = mismatch;
    await owner.call(p.live + "_callback/" + pid, "POST", { id: record.id, status: "paid" }, 502);
    assert.deepEqual(await guides(), ["free"]);
  }
  record.overrides = {};
  await owner.call(p.live + "_callback/" + pid, "POST", {});
  const paid = await customerApp.action(p.live, "billing.status", { id: pid });
  assert.equal(paid.payment.status, "paid");
  assert.equal(paid.access.plan, "pro");
  assert.deepEqual(await guides(), ["free", "pro-guide"]);
  assert.deepEqual(
    (await anonymous.action(p.live, "members.content")).resources.map((r) => r.id),
    ["free"],
  );
  const stamp = (await db.one("SELECT paid_at FROM app_billing WHERE id=?", pid)).paid_at;
  await owner.call(p.live + "_callback/" + pid, "POST", { status: "paid" });
  assert.equal((await db.one("SELECT paid_at FROM app_billing WHERE id=?", pid)).paid_at, stamp);
  assert.equal((await customerApp.action(p.live, "billing.checkout", intent)).payment.id, pid);
  await customerApp.action(p.live, "billing.checkout", { ...intent, requestId: "buy-again" }, 409);
  const ledger = (await owner.call(p.base + "/billing")).rows;
  assert.equal(ledger[0].status, "paid");
  assert(!("payer" in ledger[0] || "purchase" in ledger[0] || "checkout" in ledger[0]));
  await db.run("UPDATE app_billing SET paid_at=? WHERE id=?", Date.now() - 31 * day, pid);
  assert.equal((await customerApp.action(p.live, "billing.options")).access, null);
  assert.deepEqual(await guides(), ["free"]);
  const renewal = await customerApp.action(p.live, "billing.checkout", {
    ...intent,
    requestId: "after-expiry",
  });
  assert.notEqual(renewal.payment.id, pid);
  assert.equal(gateway.purchases.length, 2);
});

test("Sales checkout preserves its guest, reserved price and initials through CHIP cancellation and a separate paid order", async (t) => {
  const { owner, project, browser, db } = await projectHost(t),
    p = await project("sales");
  const guest = browser(),
    stranger = browser(),
    gateway = merchant(t);
  const edition = (await guest.action(p.live, "content.list", { collection: "editions" })).items[0];
  const total = (edition.price + edition.initialsPrice) * 2;
  const request = {
    kind: "sale",
    name: "Nora",
    email: "nora@billing.invalid",
    edition: edition.id,
    initials: "NR",
    quantity: 2,
    requestId: "sales-intent",
    quotedTotal: total,
    note: "Gift order",
  };
  await guest.action(p.live, "billing.checkout", request, 409);
  await enable(owner, p);
  await guest.action(p.live, "billing.checkout", { ...request, initials: "bad!" }, 400);
  await guest.action(p.live, "billing.checkout", { ...request, quotedTotal: 1 }, 409);
  assert.equal(gateway.purchases.length, 0);
  const first = await guest.action(p.live, "billing.checkout", request);
  const record = gateway.purchases[0],
    receipt = first.payment;
  assert.equal(receipt.kind, "sale");
  assert.equal(receipt.total, total);
  assert.match(record.body.purchase.products[0].name, /NR$/);
  assert.equal(record.body.purchase.products[0].price, edition.price + edition.initialsPrice);
  assert.equal(record.body.purchase.products[0].quantity, 2);
  assert.equal(record.body.client.email, request.email);
  assert.equal(
    record.body.success_redirect,
    origin + p.live + "pages/billing-portal.html?id=" + receipt.id,
  );
  assert.equal(
    (await guest.action(p.live, "billing.checkout", request)).payment.reference,
    receipt.reference,
  );
  await guest.action(p.live, "billing.checkout", { ...request, quantity: 1 }, 409);
  assert.equal(
    (await owner.call(p.route + "/deployment")).enquiries.filter((v) => v.id === receipt.reference)
      .length,
    1,
  );
  assert.equal(
    (await db.one("SELECT count(*) n FROM app_reservations WHERE project=?", p.id)).n,
    1,
  );
  await stranger.action(p.live, "billing.status", { id: receipt.id }, 404);
  record.status = "cancelled";
  assert.equal(
    (await guest.action(p.live, "billing.status", { id: receipt.id })).payment.status,
    "cancelled",
  );
  const next = await guest.action(p.live, "billing.checkout", {
    ...request,
    requestId: "fresh-reservation",
    initials: "",
    quantity: 1,
    quotedTotal: edition.price,
  });
  const second = gateway.purchases[1];
  assert.equal(second.body.purchase.products[0].price, edition.price);
  assert.equal(next.payment.total, edition.price);
  assert.notEqual(next.payment.reference, receipt.reference);
  second.status = "paid";
  await owner.call(p.live + "_callback/" + next.payment.id, "POST", {});
  const verified = await guest.action(p.live, "billing.status", { id: next.payment.id });
  assert.equal(verified.payment.status, "paid");
  assert.equal(verified.payment.reference, next.payment.reference);
  assert.equal(verified.access, null);
  await stranger.action(p.live, "billing.status", { id: next.payment.id }, 404);
});

test("An ambiguous merchant response enters review and a declined attempt can be retried without duplicate charges", async (t) => {
  const { owner, project, browser, db } = await projectHost(t),
    p = await project("membership"),
    buyer = browser(),
    gateway = merchant(t);
  await enable(owner, p);
  await buyer.action(p.live, "signup", customer);
  const plan = (await buyer.action(p.live, "billing.options")).plans[0];
  const intent = { kind: "plan", plan: plan.id, quotedTotal: plan.price, requestId: "review-me" };
  gateway.mode.next = "declined";
  await buyer.action(p.live, "billing.checkout", intent, 502);
  const pending = await db.one("SELECT id,status FROM app_billing WHERE project=?", p.id);
  assert.equal(pending.status, "new");
  gateway.mode.next = "uncertain";
  await buyer.action(p.live, "billing.checkout", intent, 502);
  const retry = await buyer.action(p.live, "billing.checkout", intent);
  assert.equal(retry.payment.id, pending.id);
  assert.equal(retry.payment.status, "payment_review");
  assert(!retry.checkoutUrl);
  assert.equal(gateway.purchases.length, 1);
  const record = gateway.purchases[0];
  record.status = "paid";
  await owner.call(p.route + "/payment-check", "POST", {
    orderId: pending.id,
    purchaseId: record.id,
  });
  assert.equal(
    (await buyer.action(p.live, "billing.status", { id: pending.id })).payment.status,
    "paid",
  );
});

test("SaaS editors own their free documents, Pro revisions and cascade deletion across entitlement changes", async (t) => {
  const { owner, project, browser, db } = await projectHost(t),
    p = await project("system");
  const writer = browser(),
    other = browser(),
    gateway = merchant(t);
  await enable(owner, p);
  await writer.action(p.live, "signup", customer);
  await other.action(p.live, "signup", { ...customer, email: "colleague@billing.invalid" });
  const documents = "laras-documents",
    revisions = "laras-revisions";
  const { id: doc } = await writer.action(p.live, "records.save", {
    collection: documents,
    data: { title: "First draft", body: "Version one." },
  });
  const { id: foreignDoc } = await other.action(p.live, "records.save", {
    collection: documents,
    data: { title: "Different document" },
  });
  await writer.action(p.live, "records.save", {
    collection: documents,
    id: doc,
    data: { title: "Edited free draft" },
  });
  const note = {
    collection: revisions,
    data: { documentId: doc, title: "Before trim", body: "Version 1" },
  };
  await writer.action(p.live, "records.list", { collection: revisions }, 403);
  await writer.action(p.live, "records.save", note, 403);
  const pro = (await writer.action(p.live, "billing.options")).plans.find(
    (plan) => plan.id === "pro",
  );
  assert(pro);
  const bill = await writer.action(p.live, "billing.checkout", {
    kind: "plan",
    plan: "pro",
    quotedTotal: pro.price,
    requestId: "enable-history",
  });
  await writer.action(p.live, "records.save", note, 403);
  gateway.purchases[0].status = "paid";
  assert.equal(
    (await writer.action(p.live, "billing.status", { id: bill.payment.id })).access.plan,
    "pro",
  );
  await writer.action(p.live, "records.save", { ...note, data: { documentId: foreignDoc } }, 404);
  await writer.action(p.live, "records.save", note);
  assert.equal(
    (await writer.action(p.live, "records.list", { collection: revisions })).records.length,
    1,
  );
  await other.action(p.live, "records.list", { collection: revisions }, 403);
  await other.action(p.live, "records.remove", { collection: documents, id: doc }, 404);
  await db.run(
    "UPDATE app_billing SET paid_at=? WHERE id=?",
    Date.now() - (pro.days + 1) * day,
    bill.payment.id,
  );
  await writer.action(p.live, "records.list", { collection: revisions }, 403);
  await writer.action(p.live, "records.remove", { collection: documents, id: doc });
  assert.equal(
    (
      await db.one(
        "SELECT count(*) n FROM app_records WHERE project=? AND collection=?",
        p.id,
        revisions,
      )
    ).n,
    0,
  );
  assert.equal(
    (await other.action(p.live, "records.list", { collection: documents })).records[0].id,
    foreignDoc,
  );
});
