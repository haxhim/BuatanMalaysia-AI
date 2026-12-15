import { expect, test } from "@playwright/test";

test("Business dashboard drafts with the preferred provider, exports a poster and rings up a sale", async ({
  page,
  baseURL,
}, info) => {
  const headers = { origin: baseURL, "x-studio-request": "1" };
  async function post(path, data) {
    const res = await page.request.post("/api/" + path, { data, headers });
    expect(res.ok(), await res.text()).toBeTruthy();
    return res.json();
  }
  await post("auth/guest", {});
  await post("connections", {
    kind: "custom",
    endpoint: info.project.metadata.providerURL,
    apiKey: "fixture-key",
    model: "fixture-model",
  });
  const words = { en: "Coffee", ms: "Kopi" };
  const manifest = {
    schema: 1,
    id: "buma-business",
    name: "Buma Business",
    version: "1.2.0",
    theme: "jade",
    workspace: "business",
    summary: words,
    templates: [
      {
        id: "sale",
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
  const { id } = await post("integrations", {
    ...candidate,
    moduleId: manifest.id,
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("/?lang=en#/module/" + id);
  const balance = page.locator(".bo-net strong");
  await expect(balance).toHaveText("RM 0.00");
  await button("Try kuih shop demo").click();
  await expect(balance).toHaveText("RM 442.00");
  await expect(page.locator(".bo-due strong")).toHaveText("RM 108.00");
  await button("Daily").click();
  await expect(button("Daily")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Awaiting payment/ }).click();
  await expect(page.locator(".bm-row")).toHaveCount(2);
  await button("Show all sales").click();
  await expect(page.locator(".bm-row")).toHaveCount(8);
  await button("Overview").click();
  await button("Back to my records").click();
  await expect(balance).toHaveText("RM 0.00");
  await button("More actions").click();
  await expect(button("Add expense")).toBeVisible();
  await button("More actions").press("Escape");
  await expect(button("Add expense")).toHaveCount(0);
  await button("Marketing studio").click();
  for (const name of [
    "Meta Ads",
    "Product & market",
    "Sales page",
    "Social planner",
  ]) {
    await button(name).click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  await page.route("**/business/search", (route) =>
    route.fulfill({
      json: {
        results: [
          {
            title: "Kopi panas",
            url: "https://data.gov.my/data-catalogue/lookup_item",
            snippet: "PriceCatcher · Minuman",
          },
        ],
      },
    }),
  );
  await button("Product & market").click();
  await button("Find sources").click();
  await page.locator(".bm-search input").fill("kopi");
  await button("Search").click();
  await button("Add source").click();
  await button("Draft product details with AI").click();
  await button("Apply product description").click();
  await expect(page.getByLabel("What are you selling?")).toHaveValue(
    "Kopi panas",
  );
  await expect(page.getByLabel("What does the customer get?")).toHaveValue(
    /Try tracing/,
  );
  await button("Review & generate").click();
  await button("Generate with AI").click();
  await expect(page.locator(".bm-answer")).toContainText("Try tracing");
  await page.getByRole("button", { name: /^Save project/ }).click();
  await expect(
    page.getByText("Product project saved.", { exact: true }),
  ).toBeVisible();
  await button("Overview").click();
  await button("Add product").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Product name").fill("Pandan cake");
  await dialog.getByLabel("Price (RM)").fill("12.50");
  await dialog.getByLabel("Description").fill("Made with coconut milk.");
  await button("Save product").click();
  await expect(dialog).not.toBeVisible();
  await page.reload();
  await button("Marketing studio").click();
  await button("Product & market").click();
  await expect(page.getByLabel("What are you selling?")).toHaveValue(
    "Pandan cake",
  );
  const nav = page.getByRole("navigation", { name: "Business tools" });
  const menu = await nav.getByRole("button").allTextContents();
  expect(menu).toEqual([
    "Overview",
    "Marketing studio",
    "WhatsApp AI",
    "POS",
    "Poster Generator",
    "Content calendar",
    "Business records",
  ]);
  await button("WhatsApp AI").click();
  await expect(button("Show QR code")).toBeVisible();
  await expect(page.getByLabel("Featured product")).toContainText(
    "Pandan cake",
  );
  const draft = page.waitForRequest((req) =>
    req.url().endsWith("/business/generate"),
  );
  await page.getByLabel("Customer message").fill("Are you open today?");
  await button("Draft reply").click();
  expect((await draft).postDataJSON().prompt).toContain(
    "Made with coconut milk.",
  );
  await expect(page.getByLabel("Review reply")).toHaveValue(/Try tracing/);
  await expect(button("Send via WhatsApp")).toHaveCount(0);
  await button("Poster Generator").click();
  await expect(
    page.locator(".bp-controls").getByLabel("Product name"),
  ).toHaveValue("Pandan cake");
  await expect(page.locator(".bp-layout canvas")).toHaveAttribute(
    "width",
    "1080",
  );
  const download = page.waitForEvent("download");
  await button("Download PNG").click();
  expect((await download).suggestedFilename()).toMatch(
    /^buma-poster-1080x\d+\.png$/,
  );
  await button("Generate image with AI").click();
  await expect(page.getByLabel("Image prompt")).toHaveValue(/Pandan cake/);
  await button("Generate image").click();
  await expect(
    page.getByRole("img", { name: "Generated image" }),
  ).toBeVisible();
  await button("Use in poster").click();
  await expect(page.locator(".bp-layout canvas")).toBeVisible();
  await button("POS").click();
  expect(await nav.getByRole("button").allTextContents()).toEqual(menu);
  await page.getByLabel("Counter name").fill("Melaka");
  await button("Create and publish POS").click();
  const link = page.getByRole("link", { name: "Open counter" });
  await expect(link).toBeVisible();
  const path = await link.getAttribute("href");
  const counter = await page.context().newPage();
  counter.on("pageerror", (err) => errors.push(err.message));
  await counter.goto(path);
  const app = counter.frameLocator("iframe");
  await app.locator("#switch").click();
  await app.locator("#store").fill("Melaka");
  await app.locator("#auth [name=email]").fill("cashier@fixture.invalid");
  await app.locator("#password").fill("counter-only-fixture");
  await app.locator("#enter").click();
  const shared = app.locator('[data-origin="shared"] .pick');
  await expect(shared).toContainText("12.50");
  await page.bringToFront();
  await button("Overview").click();
  await button("Edit product").click();
  await dialog.getByLabel("Price (RM)").fill("14.50");
  await button("Save product").click();
  await expect(dialog).not.toBeVisible();
  await counter.bringToFront();
  await app.locator("#refresh-catalog").click();
  await expect(shared).toContainText("14.50");
  await app.locator("#new-product").click();
  await app.locator("#product-name").fill("Kopi");
  await app.locator("#price").fill("3.10");
  await app.locator("#product-form .primary").click();
  await app.locator('[data-origin="private"] .pick').click();
  await app.locator('[data-origin="private"] .pick').click();
  await app.locator("#cash").fill("10.00");
  await expect(app.locator("#balance")).toContainText("3.80");
  await app.locator("#checkout").click();
  await expect(app.locator("#paper")).toContainText("6.20");
  await counter.reload();
  await app.locator("#history-tab").click();
  await expect(app.locator("#all-sales")).toContainText("6.20");
  await expect(app.locator("#sale-count")).toHaveText("1");
  await counter.reload();
  await shared.click();
  await app.locator("#cash").fill("20.00");
  await app.locator("#checkout").click();
  await expect(app.locator("#paper")).toContainText("14.50");
  expect(errors).toEqual([]);
});
