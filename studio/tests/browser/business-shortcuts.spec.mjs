import { expect, test } from "@playwright/test";

test("Local guest bookmarks share one Business module and require an explicit QR request", async ({
  page,
  baseURL,
}) => {
  const writes = [];
  await page.route("**/business/baileys*", (route) => {
    if (route.request().method() !== "GET") {
      writes.push(route.request().method());
      return route.abort();
    }
    return route.continue();
  });
  await page.goto("/?lang=ms#/whatsapp");
  const qr = page.getByRole("button", { name: "Papar kod QR" });
  await expect(qr).toBeVisible();
  await page.reload();
  await expect(qr).toBeVisible();
  await page.goto("/?lang=ms#/business");
  await expect(page.locator(".bo-metrics")).toBeVisible();
  const installed = await page.request.get("/api/integrations");
  const matches = (await installed.json()).installed.filter(
    (p) => p.manifest.id === "buma-business",
  );
  expect(matches).toHaveLength(1);
  expect(matches[0].enabled).toBeTruthy();
  const channels = page.locator(".bm-perf-split");
  await expect(channels).toHaveAttribute("data-count", "0");
  await page.getByRole("button", { name: "Cuba demo kedai kuih" }).click();
  await expect(channels.locator(".bm-perf-legend")).toBeVisible();
  await page.getByRole("button", { name: "Kembali ke rekod saya" }).click();
  await expect(channels).toHaveAttribute("data-count", "0");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: "WhatsApp AI", exact: true }).click();
  await expect(qr).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const disabled = await page.request.patch("/api/integrations/" + matches[0].id, {
    headers: { origin: baseURL, "x-studio-request": "1" },
    data: { enabled: false },
  });
  expect(disabled.ok()).toBeTruthy();
  await page.goto("/?lang=ms#/whatsapp");
  await expect(page.getByText("Modul tidak tersedia.", { exact: true })).toBeVisible();
  await expect(qr).toHaveCount(0);
  expect(writes).toEqual([]);
});

test("A guest can review a direct message and confirm a manual reply once", async ({
  page,
}) => {
  const received = {
    id: "incoming-1",
    from: "60123456789",
    text: "Are you open?",
    received: Date.now(),
    status: "new",
  };
  const sends = [];
  await page.route("**/business/baileys", (route) =>
    route.fulfill({
      json: { status: "connected", revision: "paired-1", messages: [received] },
    }),
  );
  await page.route("**/business/baileys-reply", (route) => {
    const body = route.request().postDataJSON();
    sends.push(body);
    received.status = "accepted";
    received.reply = body.text;
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/?lang=en#/whatsapp");
  await page.locator(".bb-messages button").filter({ hasText: received.text }).click();
  const text = "Yes, we open at 9 am.";
  await page.getByLabel("Review reply").fill(text);
  const send = page.getByRole("button", { name: "Send via WhatsApp", exact: true });
  await send.click();
  const confirm = page.getByRole("button", { name: /^Confirm send to/ });
  await expect(confirm).toBeVisible();
  expect(sends).toHaveLength(0);
  await confirm.click();
  await expect(page.getByText("Accepted by WhatsApp", { exact: true })).toBeVisible();
  await expect(send).toHaveCount(0);
  expect(sends).toEqual([{ id: received.id, revision: "paired-1", text }]);
});
