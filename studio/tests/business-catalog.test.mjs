import assert from "node:assert/strict";
import test from "node:test";
import { MAX_BYTES } from "../client/modules/business/model.js";
import {
  catalogChange, marketingDraft, productInput, productKey, readCatalog,
} from "../client/modules/business/catalog-data.js";

const one = { id: "A_1-x", name: "Kopi", priceSen: 1230, description: "Kopi ais" };
const two = { id: "2", name: "Teh", priceSen: 350, description: "" };
const value = {
  sales: [{ id: "s", title: "Coffee", date: "2026-12-12", status: "paid", amountSen: 250, channel: "In person" }],
  expenses: [], posts: [], productProjects: [{ id: "legacy" }], other: { untouched: true },
};

test("catalog input contains only product fields and exact sen", () => {
  const draft = { name: " Kopi ", description: "Kopi ais ", price: "12.30", private: "excluded" };
  assert.deepEqual(productInput(draft, one.id), { item: one });
  for (const price of ["", "0.00", "-2", "1.001", "1e5", "1,000,000.00", "99999999.99"])
    assert.ok(productInput({ ...draft, price }, "x").error);
  assert.equal(productInput({ ...draft, price: "999,999.99" }, "x").item.priceSen, 99999999);
  assert.equal(productInput({ ...draft, price: "0.01" }, "x").item.priceSen, 1);
  for (const change of [{ name: " " }, { name: "a".repeat(101) }, { description: "a".repeat(451) }])
    assert.ok(productInput({ ...draft, ...change }, "x").error);
});

test("mutations preserve other records, reject stale edits and pick the next product on deletion", () => {
  const first = catalogChange(value, null, one);
  assert.equal(first.selectedId, one.id);
  const both = catalogChange(first.next, null, two);
  assert.deepEqual(both.next, { ...value, catalog: [one, two] });
  const updated = { ...one, priceSen: 1950 };
  const edited = catalogChange(both.next, one, updated);
  assert.deepEqual(edited.next.catalog, [updated, two]);
  assert.deepEqual(both.next.catalog, [one, two]);
  assert.ok(catalogChange(edited.next, one, null).error);
  assert.ok(catalogChange(edited.next, one, updated).error);
  assert.ok(catalogChange(edited.next, updated, two).error);
  assert.ok(catalogChange(edited.next, null, two).error);
  const removed = catalogChange(edited.next, updated, null);
  assert.deepEqual(removed, { next: { ...value, catalog: [two] }, selectedId: two.id });
  assert.deepEqual(catalogChange(removed.next, two, null), { next: { ...value, catalog: [] }, selectedId: "" });
  assert.ok(!Object.hasOwn(value, "catalog"));
});

test("damaged or oversized catalogs are never silently replaced", () => {
  assert.deepEqual(readCatalog({}), []);
  const invalid = [{ id: "x/y" }, { id: "" }, { id: "x".repeat(65) }, { description: null },
    { name: "" }, { priceSen: 0 }, { priceSen: 2.6 }, { priceSen: 100000000 }, { extra: "private" }];
  for (const catalog of [null, {}, [null], [one, one], ...invalid.map((patch) => [{ ...one, ...patch }])]) {
    assert.equal(readCatalog({ catalog }), null);
    assert.ok(catalogChange({ catalog }, null, two).error);
  }
  assert.ok(catalogChange({ sales: [null] }, null, one).error);
  const catalog = Array.from({ length: 40 }, (_, i) => ({ ...one, id: "p" + i }));
  assert.ok(catalogChange({ catalog }, null, one).error);
  assert.ok(catalogChange({ catalog }, catalog[7], { ...catalog[7], name: "Edited" }).next);
  assert.equal(readCatalog({ catalog: [...catalog, two] }), null);
});

test("the 95 KiB guard counts the whole UTF-8 envelope including unrelated panel fields", () => {
  const panel = { ...value, notes: "" };
  const room = MAX_BYTES - Buffer.byteLength(JSON.stringify({ ...panel, catalog: [one] }));
  panel.notes = "x".repeat(room);
  assert.ok(catalogChange(panel, null, one).next);
  assert.ok(catalogChange({ ...panel, notes: panel.notes.slice(1) + "茶" }, null, one).error);
});

test("marketing drafts copy only public product details and notice edits on the same ID", () => {
  const draft = marketingDraft({ ...one, secret: "never copy" });
  assert.equal(draft.answers.name, one.name);
  assert.equal(draft.answers.offer, one.description);
  assert.equal(draft.answers.price, "RM 12.30");
  assert.ok(!JSON.stringify(draft).includes("never copy"));
  assert.equal(marketingDraft().answers.name, "");
  assert.equal(productKey({ ...one }), productKey(one));
  for (const patch of [{ id: "z" }, { priceSen: 1 }, { description: "new" }, { name: "new" }])
    assert.notEqual(productKey(one), productKey({ ...one, ...patch }));
});
