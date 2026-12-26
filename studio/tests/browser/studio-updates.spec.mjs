import { expect, test } from "@playwright/test";

async function fixture(page, baseURL, options = {}) {
  const state = {
    operator: false,
    automatic: false,
    supported: true,
    currentVersion: "0.1.0",
    latestVersion: "0.2.0",
    error: null,
    checkedAt: Date.now(),
    attempts: [],
    checks: 0,
    polls: 0,
    manual: 0,
    unlocks: 0,
    ...options,
  };
  expect(
    (
      await page.request.post("/api/auth/guest", {
        headers: { origin: baseURL, "x-studio-request": "1" },
        data: {},
      })
    ).ok(),
  ).toBeTruthy();
  await page.route("**/api/system", (route) =>
    route.fulfill({
      json: {
        local: true,
        canShutdown: true,
        host: "docker",
        active: 0,
        operator: state.operator,
      },
    }),
  );
  await page.route("**/api/system/unlock", (route) => {
    state.unlocks++;
    const code = route.request().postDataJSON().code;
    if (code !== "temporary-operator-code")
      return route.fulfill({
        status: 403,
        json: {
          error:
            "The host code is invalid or expired. Generate a new code in your terminal.",
        },
      });
    state.operator = true;
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/system/updates**", async (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      if (new URL(req.url()).pathname.endsWith("/automatic")) {
        if (!state.operator) return route.fulfill({ status: 403, json: { error: "Locked" } });
        state.automatic = req.postDataJSON().enabled;
        return route.fulfill({ json: { automatic: state.automatic } });
      }
      state.attempts.push(req.postDataJSON());
      if (state.reject)
        return route.fulfill({
          status: 409,
          json: {
            error:
              "The available release has changed. Check the version and confirm again.",
          },
        });
      if (!state.operator)
        return route.fulfill({
          status: 403,
          json: {
            error: "Unlock host controls to manage the whole installation.",
          },
        });
      return route.fulfill({ status: 202, json: { accepted: true } });
    }
    const search = new URL(req.url()).searchParams;
    state.checks++;
    if (search.has("refresh")) state.manual++;
    if (search.has("poll")) {
      state.polls++;
      if (state.polls === 1 && state.offlineDuringRestart)
        return route.fulfill({ status: 503, json: {} });
      if (state.rollback)
        state.lastFailure = {
          version: state.latestVersion,
          at: Date.now(),
          reason: "startup",
        };
      else state.currentVersion = state.latestVersion;
    }
    return route.fulfill({
      json: {
        currentVersion: state.currentVersion,
        latestVersion: state.latestVersion,
        available: Boolean(
          state.latestVersion && state.currentVersion !== state.latestVersion,
        ),
        supported: state.supported,
        automatic: state.automatic,
        checkedAt: state.checkedAt,
        repository: "haxhim/BuatanMalaysia-AI",
        releaseUrl:
          state.releaseUrl ||
          "https://github.com/haxhim/BuatanMalaysia-AI/releases/tag/v" +
            state.latestVersion,
        error: state.error,
        lastFailure: state.lastFailure,
      },
    });
  });
  return state;
}

const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });

test("an operator can turn automatic updates on and off without triggering a manual install", async ({ page, baseURL }) => {
  const state = await fixture(page, baseURL);
  await page.goto("/?lang=en#/settings");
  const toggle = page.getByRole("switch", { name: "Automatic updates" });
  await button(page, "Unlock to change").click();
  await expect(toggle).toHaveCount(0);
  const dialog = page.getByRole("dialog", { name: "Unlock host controls" });
  await dialog.getByLabel("Host control code").fill("temporary-operator-code");
  await button(dialog, "Unlock controls").click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  expect(state.attempts).toEqual([]);
});

test("an official offer opens the settings row and only an unlocked, freshly confirmed release can restart Studio", async ({
  page,
  baseURL,
}) => {
  const state = await fixture(page, baseURL, { offlineDuringRestart: true });
  await page.goto("/?lang=en#/dashboard");
  await button(page, "Studio update available").click();
  const updates = page.getByRole("region", { name: "Studio updates" });
  await expect(updates).toContainText("Version 0.2.0 is available.");
  const offered = button(updates, "Update Studio");
  await offered.click();
  const unlock = page.getByRole("dialog", { name: "Unlock to update Studio" });
  await expect(
    unlock.getByText("docker compose exec studio npm run --silent system:code"),
  ).toBeVisible();
  await button(unlock, "Cancel").click();
  expect(state.attempts).toEqual([]);
  await offered.click();
  await unlock.getByLabel("Host control code").fill("temporary-operator-code");
  await button(unlock, "Continue to confirmation").click();
  const confirm = page.getByRole("dialog", { name: "Install Studio update" });
  await expect(confirm).toContainText("0.2.0");
  expect(state.attempts).toEqual([]);
  await button(confirm, "Cancel").click();
  await offered.click();
  await button(confirm, "Install update").click();
  await expect(updates).toContainText("Waiting for Studio 0.2.0 to restart");
  await expect(page).toHaveURL(/studio-version=0\.2\.0.*#\/settings\/updates/, {
    timeout: 18000,
  });
  await expect(updates).toContainText("Studio is now running version 0.2.0.");
  await expect(button(page, "Studio update available")).toHaveCount(0);
  expect(state.attempts).toEqual([{ version: "0.2.0" }]);
  expect(state.polls).toBeGreaterThanOrEqual(2);
  expect(state.unlocks).toBe(1);
});

test("manual checks recover from offline and unpublished releases and explain a managed host in Malay", async ({
  page,
  baseURL,
}) => {
  const state = await fixture(page, baseURL, {
    latestVersion: null,
    supported: false,
  });
  await page.goto("/?lang=ms#/settings");
  const updates = page.getByRole("region", { name: "Kemas kini Studio" });
  await expect(updates).toContainText(
    "Belum ada keluaran yang diterbitkan untuk umum.",
  );
  const check = button(updates, "Semak kemas kini");
  state.error = "Offline";
  await check.click();
  await expect(updates).toContainText(
    "Maklumat keluaran GitHub tidak dapat diperoleh",
  );
  state.error = null;
  state.latestVersion = "0.2.1";
  state.releaseUrl = "https://unrelated.example.invalid/release";
  await check.click();
  await expect(updates).toContainText("Versi 0.2.1 tersedia.");
  await expect(updates).toContainText("pemasangan kemas kini secara manual");
  await expect(
    updates.getByRole("link", { name: "Keluaran rasmi" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/haxhim/BuatanMalaysia-AI/releases",
  );
  await expect(button(updates, "Kemas kini Studio sekarang")).toHaveCount(0);
  expect(state.manual).toBe(2);
});

test("a stale offer, revoked host grant and a superseded install remain recoverable", async ({
  page,
  baseURL,
}) => {
  const state = await fixture(page, baseURL, {
    operator: true,
    reject: true,
    rollback: true,
  });
  await page.goto("/?lang=en#/settings");
  const row = page.getByRole("region", { name: "Studio updates" });
  const offered = button(row, "Update Studio");
  const confirmation = page.getByRole("dialog", {
    name: "Install Studio update",
  });
  await offered.click();
  await button(confirmation, "Install update").click();
  await expect(row.getByRole("alert")).toContainText(
    "The available release has changed.",
  );
  await expect.poll(() => state.manual).toBeGreaterThan(0);
  state.reject = false;
  state.operator = false;
  await offered.click();
  await button(confirmation, "Install update").click();
  const unlock = page.getByRole("dialog", { name: "Unlock to update Studio" });
  await expect(unlock).toBeVisible();
  await unlock.getByLabel("Host control code").fill("temporary-operator-code");
  await button(unlock, "Continue to confirmation").click();
  await button(confirmation, "Install update").click();
  await expect(row.getByRole("alert")).toContainText(
    "Studio restored the previous version.",
  );
  await expect(offered).toBeEnabled();
  await expect(page).not.toHaveURL(/studio-version=/);
});

test("a returning dashboard discovers a newer official release on its periodic check", async ({
  page,
  baseURL,
}) => {
  const state = await fixture(page, baseURL, { latestVersion: "0.1.0" });
  await page.clock.install();
  await page.goto("/?lang=en#/dashboard");
  const offer = button(page, "Studio update available");
  await expect.poll(() => state.checks).toBeGreaterThan(0);
  await expect(
    page.getByRole("button", { name: "Account settings", exact: true }),
  ).toBeVisible();
  await expect(offer).toHaveCount(0);
  state.latestVersion = "0.1.1";
  await page.clock.fastForward(15 * 60 * 1000 + 5000);
  await expect(offer).toBeVisible();
  expect(state.attempts).toHaveLength(0);
});
