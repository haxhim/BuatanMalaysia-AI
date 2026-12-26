import { test, expect } from "@playwright/test";

const button = (p, name) => p.getByRole("button", { name, exact: true });
const card = (p, id) => p.locator('[data-node="' + id + '"] .ba-node-body');
async function open(page, baseURL, provider, lang = "en") {
  const headers = { origin: baseURL, "x-studio-request": "1", "x-studio-language": lang };
  const post = async (route, data = {}) => {
    const res = await page.request.post("/api/" + route, { data, headers });
    expect(res.ok()).toBeTruthy();
    return res.json();
  };
  await post("auth/guest");
  if (provider) {
    expect(new URL(provider).hostname).toBe("127.0.0.1");
    await post("connections", {
      kind: "custom",
      endpoint: provider,
      apiKey: "fixture-key",
      model: "fixture-model",
    });
  }
  await page.goto("/?lang=" + lang + "#/automation");
  await expect(page.locator(".ba-node")).toHaveCount(4);
  return async () => (await page.request.get("/api/automation", { headers })).json();
}

test("Enquiry routing, example input, inbox, history and single-use revision", async ({
  page,
  baseURL,
}) => {
  const state = await open(page, baseURL);
  await expect(page.getByRole("link", { name: "Buma Automation" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.locator(".ba-choice")).toHaveCount(28);
  expect((await state()).workflows).toHaveLength(0);
  for (const [input, title] of [
    ["Quote for catering", "Priority enquiries"],
    ["Delivery to Ipoh?", "General enquiries"],
  ]) {
    await button(page, "Run").click();
    await page.getByLabel("Sample input").fill(input);
    await button(page, "Run now").click();
    const result = page.getByRole("dialog", { name: title });
    await expect(result.locator(".ba-output")).toHaveText(input);
    await button(result, "Done").click();
  }
  await button(page, "Inbox").click();
  await expect(page.locator(".ba-record")).toHaveCount(2);
  await button(page, "Runs").click();
  await page.locator(".ba-record").first().click();
  await page.getByText("Step results", { exact: false }).click();
  await expect(page.locator(".ba-result details")).toContainText("Condition · No");
  await button(page, "Done").click();
  await page.reload();
  await expect(page.locator(".ba-ran")).toHaveCount(3);
  expect((await state()).workflows).toHaveLength(1);
});

test("Drag, move, wire, undo, configure and save a custom workflow", async ({ page, baseURL }) => {
  const state = await open(page, baseURL);
  await button(page, "New workflow").click();
  await expect(page.locator(".ba-node")).toHaveCount(1);
  const canvas = page.locator(".ba-viewport");
  const start = card(page, "start");
  const [rect, space] = await Promise.all([start.boundingBox(), canvas.boundingBox()]);
  await page.mouse.move(rect.x + 30, rect.y + 35);
  await page.mouse.down();
  await page.mouse.move(rect.x - 170, rect.y - 15, { steps: 12 });
  await page.mouse.up();
  expect((await start.boundingBox()).x).toBeLessThan(rect.x - 155);
  await page.getByLabel("Search steps").fill("upper");
  await page
    .locator('[data-step="uppercase"]')
    .dragTo(canvas, { targetPosition: { x: space.width * 0.56, y: space.height * 0.5 } });
  await expect(page.locator(".ba-node")).toHaveCount(2);
  await expect(page.locator(".ba-edge")).toHaveCount(1);
  await button(page, "Done").click();
  await page.locator(".ba-edge").first().click();
  await expect(page.locator(".ba-edge")).toHaveCount(0);
  const socket = page.locator(".ba-out").first();
  const dest = page.locator(".ba-in").first();
  const [a, b] = await Promise.all([socket.boundingBox(), dest.boundingBox()]);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".ba-edge")).toHaveCount(1);
  await button(page, "Undo").click();
  await expect(page.locator(".ba-edge")).toHaveCount(0);
  await button(page, "Redo").click();
  await page.locator('[data-step="inbox"]').click();
  await page.getByLabel("Inbox title").fill("Ticket");
  await button(page, "Done").click();
  await button(page, "Save workflow").click();
  await expect(button(page, "Save workflow")).toBeDisabled();
  await expect.poll(async () => (await state()).workflows[0]?.nodes.length).toBe(3);
  await page.reload();
  await button(page, "Run").click();
  await page.getByLabel("Sample input").fill("one two");
  await button(page, "Run now").click();
  await expect(page.locator(".ba-output")).toHaveText("ONE TWO");
});

test("AI creates and revises a preview with no execution before confirmation", async ({
  page,
  baseURL,
}, info) => {
  const state = await open(page, baseURL, info.project.metadata.providerURL);
  const studio = page.locator(".ba");
  await button(studio, "Build with AI").click();
  await page.getByLabel("Describe your workflow").fill("Summarise our enquiry and save a draft");
  await button(page, "Generate draft").click();
  await expect(button(page, "Use draft")).toBeVisible();
  expect((await state()).workflows).toHaveLength(0);
  await button(page, "Discard").click();
  await expect(page.locator(".ba-node")).toHaveCount(4);
  await page.getByLabel("Design mode").selectOption("edit");
  await button(page, "Generate draft").click();
  await expect(page.locator(".ba-identity")).toContainText("Updated request sorter");
  await button(page, "Use draft").click();
  expect((await state()).runs).toHaveLength(0);
  await button(page, "Run").click();
  await expect(page.getByRole("dialog")).toContainText("Usage may cost money");
  await page.getByLabel("Sample input").fill("Please call about my order");
  await button(page, "Run now").click();
  await expect(page.locator(".ba-output")).toHaveText("Summary of the sample request.");
  expect((await state()).runs).toHaveLength(1);
});

test("Preset catalog loads on demand, activation and pausing keep unsaved edits", async ({
  page,
  baseURL,
}) => {
  let fetched = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/automation/en.json")) fetched++;
  });
  const state = await open(page, baseURL);
  expect(fetched).toBe(0);
  await button(page, "Templates").click();
  await expect(page.locator(".ba-catalog .ba-record")).toHaveCount(80);
  await page.getByLabel("AI usage").selectOption("local");
  await expect(page.locator(".ba-catalog .ba-record")).toHaveCount(55);
  await page.getByLabel("Search workflows").fill("Daily checklist");
  await page.locator(".ba-catalog .ba-record").first().click();
  await button(page, "Activate").click();
  await button(page.getByRole("dialog"), "Activate").click();
  await expect(button(page, "Pause")).toBeEnabled();
  expect((await state()).workflows[0].enabled).toBe(true);
  await card(page, "start").click();
  await page.getByLabel("Interval in minutes").fill("15");
  await button(page, "Pause").click();
  await expect(button(page, "Activate")).toBeEnabled();
  await expect(page.getByLabel("Interval in minutes")).toHaveValue("15");
  expect((await state()).workflows[0].enabled).toBe(false);
});

test("On a Malay phone, filter the catalog and run a local sales workflow", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, baseURL, null, "ms");
  await page.locator(".ba-templates").click();
  const catalog = page.locator(".ba-catalog .ba-record");
  await expect(catalog).toHaveCount(80);
  await page.getByLabel("Cari aliran kerja").fill("Jumlah jualan");
  await catalog.first().click();
  await button(page, "Jalankan").click();
  await page.getByLabel("Input contoh").fill("1, 2, 3");
  await button(page, "Jalankan sekarang").click();
  await expect(page.locator(".ba-output")).toContainText("RM 6.00");
  await button(page.getByRole("dialog"), "Selesai").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("Idle editing does not poll the history, active timers refresh it", async ({ page, baseURL }) => {
  await page.clock.install();
  const isHistory = (request) =>
    request.method() === "GET" && new URL(request.url()).pathname === "/api/automation";
  let reads = 0;
  page.on("request", (request) => {
    if (isHistory(request)) reads++;
  });
  await open(page, baseURL);
  const initial = reads;
  expect(initial).toBeGreaterThan(0);
  await page.clock.fastForward(31000);
  await button(page, "Templates").click();
  await expect(page.locator(".ba-catalog .ba-record")).toHaveCount(80);
  expect(reads).toBe(initial);
  await page.getByLabel("Search workflows").fill("Daily checklist");
  await page.locator(".ba-catalog .ba-record").first().click();
  await button(page, "Activate").click();
  await button(page.getByRole("dialog"), "Activate").click();
  await expect(button(page, "Pause")).toBeEnabled();
  const history = page.waitForRequest(isHistory);
  await page.clock.fastForward(16000);
  await history;
});

test("A VPS preset exports only the reviewed graph and a standalone runner", async ({
  page,
  baseURL,
}) => {
  const state = await open(page, baseURL);
  await button(page, "Export Docker preset").click();
  const modal = page.getByRole("dialog", { name: "Export Docker preset" });
  await expect(modal.locator("code")).toHaveText("docker compose up -d --build --wait");
  await button(modal, "VPS · Always on").click();
  await modal.getByLabel("Accept HTTPS webhooks").check();
  await expect(modal.locator("code")).toContainText("compose.live.yaml");
  const started = page.waitForEvent("download");
  await button(modal, "Download Docker ZIP").click();
  const download = await started;
  const { readFileSync } = await import("node:fs");
  const { unzipSync, strFromU8 } = await import("fflate");
  const files = unzipSync(readFileSync(await download.path()));
  const data = JSON.parse(strFromU8(files["workflow.json"]));
  expect(data.workflow.name).toBe("Enquiry routing");
  expect(data.workflow.nodes).toHaveLength(4);
  expect(files["runner.mjs"]).toBeTruthy();
  expect(files["deploy.yml"]).toBeTruthy();
  expect((await state()).workflows).toHaveLength(0);
  await button(modal, "Close").click();
  await button(page, "New workflow").click();
  await button(page, "Export Docker preset").click();
  await expect(button(modal, "Download Docker ZIP")).toBeDisabled();
});
