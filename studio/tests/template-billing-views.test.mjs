import test from "node:test";
import assert from "node:assert/strict";
import { Script } from "node:vm";
import { templatesFor } from "../shared/templates.js";
import { billingPortalFiles } from "../shared/billing-portal.js";
import { premiumWorkshopGuides } from "../shared/workshop-guides.js";

test("Membership offers five free guides and exactly two localized Pro guides shared with the legacy upgrade", () => {
  for (const lang of ["en", "ms"]) {
    const files = templatesFor(lang).membership.files,
      guides = JSON.parse(files["data/resources.json"]),
      premium = premiumWorkshopGuides(lang);
    assert.deepEqual(
      guides.filter((row) => !row.access).map((r) => r.id),
      [
        "workshop-plan",
        "peer-review",
        "material-record",
        "batik-sample",
        "prototype-photo",
      ],
    );
    assert.deepEqual(
      premium.map((row) => [row.id, row.access]),
      [
        ["edition-planning", "pro"],
        ["workshop-costs", "pro"],
      ],
    );
    assert.deepEqual(
      guides.filter((row) => row.access),
      premium,
    );
    assert.ok(files["pages/plans.html"].includes("assets/billing.js"));
    assert.ok(
      files["pages/dashboard.html"].includes('href="plans.html"') &&
        files["pages/library.html"].includes('href="plans.html"'),
    );
    const [plan] = JSON.parse(files["data/plans.json"]);
    assert.deepEqual([plan.id, plan.price, plan.days], ["pro", 3900, 30]);
    new Script(files["assets/billing.js"]);
  }
});

test("Virtual payment pages preserve custom source paths, support legacy layouts and keep sales as one editable page", () => {
  for (const lang of ["en", "ms"]) {
    const templates = templatesFor(lang);
    assert.equal(
      Object.keys(templates.sales.files).filter((p) => p.endsWith(".html"))
        .length,
      1,
    );
    assert.ok(templates.sales.files["index.html"].includes('id="pay-chip"'));
    assert.ok(
      templates.sales.files["assets/app.js"].includes('"sales.reserve"') &&
        templates.sales.files["assets/app.js"].includes('"billing.checkout"'),
    );
    const original = {
      "index.html":
        '<html lang="' +
        lang +
        '"><title>A workshop · ABC &amp; Co</title></html>',
      "assets/studio-billing.js": "custom",
    };
    for (const key of ["membership", "sales", "system"]) {
      const result = billingPortalFiles(original, key);
      assert.equal(result["assets/studio-billing.js"], "custom");
      assert.ok(
        result["pages/billing-portal.html"].includes('lang="' + lang + '"'),
      );
      assert.ok(result["pages/billing-portal.html"].includes("ABC &amp; Co"));
      assert.ok(
        result["pages/billing-portal.html"].includes("studio-billing-1.js"),
      );
      new Script(result["assets/studio-billing-1.js"]);
      assert.equal(billingPortalFiles(result, key), result);
    }
    const own = { ...original, "pages/billing-portal.html": "authored" };
    assert.equal(billingPortalFiles(own, "membership"), own);
    assert.equal(billingPortalFiles(original, "corporate"), original);
  }
});
