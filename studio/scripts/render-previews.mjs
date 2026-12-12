// Render the same isolated published app and SDK that the preview opens in Studio.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { projectHost } from "../tests/project-host-fixture.mjs";

const output = process.argv[2] || "public/art/previews";
const languages = process.argv[3] ? [process.argv[3]] : ["en", "ms"];
const templates = process.argv.slice(4);
if (!templates.length)
  templates.push("membership", "corporate", "sales", "shop", "system");
const cleanups = [];
const browser = await chromium.launch({
  channel: process.env.STUDIO_CHROMIUM_CHANNEL || "chrome",
});
try {
  await mkdir(output, { recursive: true });
  for (const language of languages) {
    const app = await projectHost({ after: (fn) => cleanups.push(fn) });
    for (const template of templates) {
      const { id } = await app.owner.call(
        "/api/projects?lang=" + language,
        "POST",
        { name: template, template, deploy: true },
        201,
      );
      const path = (await app.owner.call("/api/projects/" + id + "/deployment"))
        .deployment.path;
      const visitor = app.browser();
      const page = await browser.newPage({
        reducedMotion: "reduce",
        viewport: { width: 960, height: 640 },
      });
      page.setDefaultTimeout(9000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/*", async (route) => {
        const req = route.request(),
          url = new URL(req.url());
        assert.equal(url.origin, "https://projects.test");
        if (url.pathname.startsWith("/apps/")) {
          const res = await visitor.request(
            url.pathname + url.search,
            req.method(),
            req.postData() ? req.postDataJSON() : undefined,
          );
          const body = Buffer.from(await res.arrayBuffer());
          if (!res.ok) errors.push(url.pathname + " " + res.status);
          return route.fulfill({
            status: res.status,
            headers: Object.fromEntries(res.headers),
            body,
          });
        }
        if (
          !/^\/(app-(files|runtime)\.js|art\/[\w./-]+\.(webp|woff2))$/.test(
            url.pathname,
          )
        )
          return route.abort();
        return route.fulfill({ path: resolve("public", "." + url.pathname) });
      });
      await page.goto("https://projects.test" + path);
      const frame = page.frameLocator("iframe");
      await frame.locator("main h1").first().waitFor();
      if (template === "shop")
        await frame.locator(".product-pin").first().waitFor();
      if (template === "sales")
        await frame
          .locator("[data-starting-price]")
          .first()
          .filter({ hasText: /RM/ })
          .waitFor();
      const doc = frame.locator("html");
      assert.equal(await doc.getAttribute("lang"), language);
      for (const [device, width, height] of [
        ["desktop", 960, 640],
        ["mobile", 390, 844],
        ["small", 320, 700],
        ["tablet", 768, 1024],
        ["wide", 1440, 900],
      ]) {
        await page.setViewportSize({ width, height });
        const metrics = await doc.evaluate(async (root) => {
          const d = root.ownerDocument,
            w = d.defaultView;
          await d.fonts.ready;
          await Promise.all(
            [...d.images]
              .filter((im) => im.getAttribute("src"))
              .map(async (im) => {
                im.loading = "eager";
                try {
                  await im.decode();
                } catch {
                  if (!im.naturalWidth)
                    throw new Error(
                      "Missing image " + im.getAttribute("src").slice(0, 90),
                    );
                }
              }),
          );
          await new Promise((resolve) =>
            w.requestAnimationFrame(() => w.requestAnimationFrame(resolve)),
          );
          return {
            width: root.scrollWidth,
            viewport: w.innerWidth,
            title: d.querySelector("main h1").getBoundingClientRect().right,
          };
        });
        if (
          metrics.width > metrics.viewport + 1 ||
          metrics.title > metrics.viewport + 1
        )
          errors.push({ template, language, width, metrics });
        if (device === "desktop" || device === "mobile") {
          await sharp(await page.screenshot({ animations: "disabled" }))
            .webp({ quality: 91 })
            .toFile(resolve(output, `${template}-${language}-${device}.webp`));
        }
      }
      console.log(template, language, errors.length ? "Check" : "OK", errors);
      if (errors.length) process.exitCode = 1;
      await page.close();
    }
  }
} finally {
  await browser.close();
  for (const fn of cleanups.reverse()) await fn();
}
