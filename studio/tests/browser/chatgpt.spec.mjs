import { test, expect } from "@playwright/test";

test("ChatGPT plan connects in a popup, keeps the draft and separates usage from provider keys", async ({
  page,
  context,
  baseURL,
}) => {
  const button = (name) => page.getByRole("button", { name, exact: true });
  await context.route("**/api/connections/chatgpt/authorize?*", async (route) => {
    // Stop at the redirect. Simulate user consent without reaching a live account.
    const response = await route.fetch({ maxRedirects: 0 });
    expect(response.status()).toBe(303);
    const auth = new URL(response.headers().location);
    const params = auth.searchParams;
    expect(auth.origin).toBe("https://auth.openai.com");
    const callback = new URL(params.get("redirect_uri"));
    expect(callback.origin).toBe(baseURL);
    callback.search = new URLSearchParams({
      client_id: "oaiapp_browser",
      state: params.get("state"),
      code: params.get("nonce") + "." + params.get("code_challenge"),
    });
    await route.fulfill({
      contentType: "text/html",
      body: "<script>location.replace(" + JSON.stringify(callback.href) + ")</script>",
    });
  });
  await page.goto("/?lang=en");
  await button("Open project Corporate website").click();
  const draft = page.getByLabel("Project instruction");
  await draft.fill("Build a new heading");
  await button("Use my own API key").click();
  await expect(page.getByRole("dialog").getByLabel("API key", { exact: true })).toBeVisible();
  await expect(page.locator(".plan-intro")).toHaveCount(0);
  await button("Close").click();
  const [connections] = await Promise.all([
    page.waitForEvent("popup"),
    page.locator(".assist-note").getByRole("link", { name: "AI connections" }).click(),
  ]);
  const choose = (name) => connections.getByRole("button", { name, exact: true });
  await expect(connections.locator(".provider-catalog > .plan-intro")).toHaveCount(1);
  for (const provider of ["Buma AI", "OpenAI", "DeepSeek", "Other OpenAI-compatible API"]) {
    await choose(provider).click();
    await expect(connections.getByRole("dialog")).toBeVisible();
    await expect(connections.locator(".plan-intro")).toHaveCount(0);
    await expect(choose("Continue with ChatGPT")).toHaveCount(0);
    await choose("Close").click();
  }
  await choose("Continue with ChatGPT").click();
  await expect(connections.getByText("You’re using your ChatGPT plan")).toBeVisible({ timeout: 12000 });
  await choose("Got it").click();
  await connections.close();
  await expect(draft).toHaveValue("Build a new heading");
  await expect(page.getByText("Using ChatGPT plan")).toBeVisible();
  await expect(page.getByRole("link", { name: "Manage usage" }).first()).toHaveAttribute(
    "href",
    "https://chatgpt.com/settings/usage",
  );
  await button("Send instruction").click();
  await button("Apply changes").click();
  await expect(
    page.frameLocator("iframe[title='Application preview']").getByText("Studio plan test"),
  ).toBeVisible();
  await page.goto("/?lang=ms#/connections");
  await expect(page.getByText("Guna pelan ChatGPT saya")).toBeVisible();
  await expect(page.locator(".connection-row")).toContainText("builder@example.invalid");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(button("Sambungkan semula ChatGPT")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await button("Pilih model").click();
  const select = page.getByRole("dialog").getByRole("combobox");
  await select.selectOption({ label: "Astra" });
  await button("Simpan sambungan").click();
  await expect(page.locator(".connection-row code")).toHaveText("Astra");
  await button("Log keluar daripada ChatGPT").click();
  await expect(button("Log masuk dengan ChatGPT")).toBeVisible();
  await expect(button("Pilih model")).toHaveCount(0);
  const state = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(state).not.toMatch(/fixture-access|fixture-refresh|oaiapp_browser/);
});
