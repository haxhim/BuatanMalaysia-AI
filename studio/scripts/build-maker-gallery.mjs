import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { allMakerKinds } from "../shared/maker-kinds.js";
import { builderDocument } from "../shared/module-project.js";
import assert from "node:assert/strict";

// Render only the built-in, dependency-free sources. No repository URLs or
// private dashboard records are involved in gallery generation.
const kinds = process.argv.slice(2);
const selected = kinds.length ? kinds : allMakerKinds;
await mkdir("public/makers", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.STUDIO_CHROMIUM_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({
    viewport: { width: 900, height: 540 },
    deviceScaleFactor: 640 / 900,
    reducedMotion: "reduce",
    locale: "en-GB",
    timezoneId: "Asia/Kuala_Lumpur",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https?:/, (route) => {
    errors.push("Remote request");
    return route.abort();
  });
  for (const kind of selected) {
    assert(allMakerKinds.includes(kind));
    for (const lang of ["ms", "en"]) {
      await page.goto("about:blank");
      await page.setContent(builderDocument(kind, lang));
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      });
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.deepEqual(errors, [], kind + " " + lang + " " + errors.join(", "));
      const path = "public/makers/" + kind + "-" + lang + ".jpg";
      await page.screenshot({
        path,
        type: "jpeg",
        quality: 87,
        animations: "disabled",
      });
    }
    console.log("Rendered", kind);
  }
} finally {
  await browser.close();
}
