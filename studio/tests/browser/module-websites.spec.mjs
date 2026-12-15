import { expect, test } from "@playwright/test";
import { makerKinds, websiteModules } from "../../shared/maker-kinds.js";
import {
  websiteListing,
  websiteStarter,
} from "../../shared/module-websites.js";

const packs = Object.entries(websiteModules).map(([workspace, id]) => ({
  id,
  workspace,
}));

test("All 40 websites run in both languages inside the Studio host without external requests", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/website-test", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><body></body>",
    }),
  );
  await page.goto("/website-test");
  await page.evaluate(async () => {
    window.mount = (await import("/app-runtime.js")).mountProject;
  });
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  await page.context().setOffline(true);
  for (const pack of packs) {
    for (const site of websiteListing(pack).websites) {
      for (const [lang, width] of [
        ["en", 1024],
        ["ms", 320],
      ]) {
        await test.step(site.id + " " + lang, async () => {
          const { files } = websiteStarter(pack, site.id, lang);
          await page.evaluate(
            ({ files, width }) => {
              window.closeSite?.();
              document.body.replaceChildren();
              const frame = document.createElement("iframe");
              frame.sandbox = "allow-scripts";
              frame.width = width;
              frame.height = 720;
              document.body.append(frame);
              window.hostErrors = [];
              window.closeSite = window.mount(frame, {
                files,
                log: (type, message) => {
                  if (type === "error") window.hostErrors.push(message);
                },
              });
            },
            { files, width },
          );
          const frame = page.frameLocator("iframe");
          await expect(frame.locator("html")).toHaveAttribute("lang", lang);
          await expect(frame.locator("h1").first()).toBeVisible();
          await expect(
            frame.locator("button, input, select").first(),
          ).toBeAttached();
          const overflow = await frame
            .locator("html")
            .evaluate((el) => el.scrollWidth - el.clientWidth);
          expect.soft(overflow, site.id + " " + lang).toBeLessThanOrEqual(1);
          expect(await page.evaluate(() => window.hostErrors)).toEqual([]);
          expect(errors).toEqual([]);
        });
      }
    }
  }
});

test("Modules, library and project form share the same website. Saving keeps its original language.", async ({
  page,
  baseURL,
}) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const headers = { origin: baseURL, "x-studio-request": "1" };
  async function post(path, data) {
    const res = await page.request.post("/api/" + path, { headers, data });
    expect(res.ok(), path).toBeTruthy();
    return res.json();
  }
  await post("auth/guest", {});
  const words = { ms: "Langit", en: "Sky" };
  const installed = {};
  for (const pack of packs) {
    const manifest = {
      ...pack,
      schema: 1,
      version: "1.1.0",
      theme: "sun",
      summary: words,
      name: "Buma " + pack.workspace[0].toUpperCase() + pack.workspace.slice(1),
      builders: makerKinds[pack.workspace].map((kind) => ({
        kind, name: words, goal: words,
        prompt: { ms: "Tukar warna langit kepada warna biru muda.", en: "Change the colour of the sky to light blue." },
        ideas: [{ms:"Langit cerah",en:"Clear sky"}, { ms: "Cahaya bulan", en: "Moonlight" }],
      })),
      templates: [
        {
          id: "sky",
          name: words,
          goal: words,
          activity: "cards",
          items: [1, 2].map(() => ({ text: words, detail: words })),
        },
      ],
    };
    const {
      modules: [candidate],
    } = await post("integrations/review", { manifest });
    installed[pack.workspace] = (
      await post("integrations", { ...candidate, moduleId: pack.id })
    ).id;
    const base = "/?lang=en#/module/" + installed[pack.workspace];
    await page.goto(base);
    const tabs = page.locator(".mx-tabs a");
    await expect(tabs).toHaveText(["Dashboard", /Build with AI\s*10/, /Activities\s*1$/, /Website templates\s*10/]);
    await expect(tabs.first()).toHaveAttribute("aria-current", "page");
    for (const [index, route] of [[1, "/build"], [2, "/projects"], [3, "/websites"], [0, ""]]) {
      await tabs.nth(index).click();
      await expect(page).toHaveURL(url => url.hash === "#/module/" + installed[pack.workspace] + route);
      await expect(tabs.nth(index)).toHaveAttribute("aria-current", "page");
    }
    await page.goto(base + "/dashboard");
    await expect(tabs.first()).toHaveAttribute("aria-current", "page");
  }
  const button = (scope, name) =>
    scope.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  const cards = page.locator(".web-grid .library-card");
  const title = "My Sunshine Week";
  await page.goto("/?lang=en#/module/" + installed.kids);
  await page.getByRole("link", { name: /Website templates.*10/ }).click();
  await expect(cards).toHaveCount(10);
  await page
    .getByRole("searchbox", { name: "Search website templates" })
    .fill("Minggu Ceria");
  await expect(cards).toHaveCount(1);
  await button(page, "Preview " + title).click();
  await button(dialog, "Mobile").click();
  const frame = dialog.frameLocator("iframe");
  await frame.locator("#list button").first().click();
  await expect(frame.locator("#score")).toHaveText("1 / 5");
  await button(dialog, "Save to My templates").click();
  await expect(page).toHaveURL(/#\/templates\/mine$/);
  await expect(page.locator(".library-saved h2")).toHaveText(title);
  await page.getByRole("link", { name: /Module templates.*40/ }).click();
  await expect(cards).toHaveCount(40);
  await page.getByLabel("Filter by module").selectOption(installed.kids);
  await expect(cards).toHaveCount(10);
  await button(page, "Use template " + title).click();
  const select = dialog.getByLabel("Website templates");
  await expect(select).toHaveValue("kids-sunshine-week");
  await expect(dialog.getByLabel("Project name")).toHaveValue(title);
  await dialog.getByLabel("Project name").fill("My daily goals");
  await dialog.getByLabel("Project goal").fill("A personal goal");
  await select.selectOption("uni-shuttle-map");
  await expect(dialog.getByLabel("Project name")).toHaveValue("My daily goals");
  await expect(dialog.getByLabel("Project goal")).toHaveValue(
    "A personal goal",
  );
  await select.selectOption("kids-sunshine-week");
  await button(dialog, "Open builder").click();
  await expect(
    page.frameLocator("iframe[title='Application preview']").locator("#score"),
  ).toHaveText("0 / 5");
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto("/?lang=ms#/templates/modules");
  await expect(cards).toHaveCount(40);
  await expect(
    page.getByRole("heading", { name: "Minggu Ceria Saya" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: /Templat saya/ }).click();
  await expect(page.locator(".library-saved h2")).toHaveText(title);
  await page.goto("/?lang=ms#/projects");
  await button(page, "Cipta projek").click();
  await dialog
    .getByLabel("Templat laman web")
    .selectOption("kids-sunshine-week");
  await expect(dialog.getByLabel("Nama projek")).toHaveValue(
    "Minggu Ceria Saya",
  );
  await button(dialog, "Buka pembina").click();
  await expect(
    page.frameLocator("iframe[title='Pratonton aplikasi']").locator("h1"),
  ).toHaveText("Minggu Ceria Saya");
  expect(errors).toEqual([]);
});
