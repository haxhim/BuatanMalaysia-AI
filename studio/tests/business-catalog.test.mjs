import assert from "node:assert/strict";
import test from "node:test";
import {
  marketingDraft, productInput, productKey,
} from "../client/modules/business/catalog-data.js";

const one = { id: "A_1-x", name: "Kopi", priceSen: 1230, description: "Kopi ais" };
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
