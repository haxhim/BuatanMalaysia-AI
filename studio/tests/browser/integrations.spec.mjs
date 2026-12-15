import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";

const words = (ms, en) => ({ ms, en });
const manifest = {
  schema: 1,
  id: "space-club",
  version: "1.0.0",
  name: "Space Club",
  summary: words("Langit malam", "Night sky"),
  theme: "sun",
  workspace: "kids",
  templates: [
    {
      id: "sky",
      name: words("Sistem suria", "Solar system"),
      goal: words("Terokai dua objek", "Explore two objects"),
      activity: "cards",
      items: [
        { text: words("Matahari", "Sun"), detail: words("Bintang", "A star") },
        { text: words("Bumi", "Earth"), detail: words("Planet", "A planet") },
      ],
    },
  ],
};

const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
const heading = (scope, name) =>
  scope.getByRole("heading", { name, exact: true });

function catalog(listed) {
  return {
    modules: [
      {
        source: "haxhim/Buma-Marketplace",
        digest: createHash("sha256")
          .update(JSON.stringify(listed))
          .digest("hex"),
        manifest: listed,
      },
    ],
    skipped: 0,
  };
}

async function mockLists(page, baseURL) {
  const calls = { installed: 0, catalog: 0 };
  const external = [];
  const errors = {};
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) {
      external.push(url.href);
      return route.abort();
    }
    const key = {
      "/api/integrations": "installed",
      "/api/integrations/catalog": "catalog",
    }[url.pathname];
    if (!key) return route.continue();
    calls[key]++;
    if (errors[key]) {
      const { status, error } = errors[key];
      return route.fulfill({ status, json: { error } });
    }
    return route.fulfill({
      json: key === "installed" ? { installed: [] } : catalog(manifest),
    });
  });
  return { errors, calls, external };
}

const missingRoute = { status: 404, error: "Page unavailable." };
const restartMessage = "Restart or update the Studio server, then try again.";

for (const [lang, action, message] of [
  ["en", "Refresh", restartMessage],
  [
    "ms",
    "Cuba lagi",
    "Mulakan semula atau kemas kini pelayan Studio, kemudian cuba lagi.",
  ],
]) {
  test(`${action} recovers both module lists after the Studio server restarts`, async ({
    page,
    baseURL,
  }) => {
    const { errors, calls, external } = await mockLists(page, baseURL);
    errors.installed = errors.catalog = missingRoute;
    await page.goto("/?lang=" + lang + "#/integrations");
    await expect(page.getByRole("alert")).toHaveText(message);
    await expect.poll(() => calls).toEqual({ installed: 1, catalog: 1 });
    delete errors.installed;
    delete errors.catalog;
    await button(page, action).click();
    await expect(heading(page, manifest.name)).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(calls).toEqual({ installed: 2, catalog: 2 });
    expect(external).toEqual([]);
  });
}

test("Only a missing Studio route gets restart advice, and Installed stays offline", async ({
  page,
  baseURL,
}) => {
  const { errors, calls, external } = await mockLists(page, baseURL);
  const alert = page.getByRole("alert");
  errors.catalog = missingRoute;
  await page.goto("/?lang=en#/integrations");
  await expect(alert).toHaveText(restartMessage);

  const specific = "No Buma modules were found in this repository.";
  errors.catalog = { status: 404, error: specific };
  await button(page, "Try again").click();
  await expect(alert).toHaveText(specific);
  errors.installed = { status: 503, error: "Page unavailable." };
  delete errors.catalog;
  await button(page, "Refresh").click();
  await expect(alert).toHaveText("Page unavailable.");

  await page.getByRole("link", { name: /^Installed\b/ }).click();
  await expect(page).toHaveURL(/#\/integrations\/installed$/);
  const catalogCalls = calls.catalog;
  delete errors.installed;
  await button(page, "Try again").click();
  await expect(
    page.getByText("No installed modules", { exact: true }),
  ).toBeVisible();
  expect(calls.catalog).toBe(catalogCalls);
  expect(external).toEqual([]);
});

test("A local module saves its dashboard and progress, creates a project and can be disabled or removed", async ({
  page,
  baseURL,
}) => {
  const errors = [],
    external = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (
      /^https?:/.test(request.url()) &&
      new URL(request.url()).origin !== baseURL
    )
      external.push(request.url());
  });

  // Only the public directory is a fixture. All personal data goes through
  // Studio's actual guest session, module API and project database.
  const listed = { ...manifest, id: "sky-lab", name: "Sky Lab" };
  await page.route(/\/api\/integrations\/catalog(?:\?.*)?$/, (route) =>
    route.fulfill({ json: catalog(listed) }),
  );
  const sidebar = page.locator(".sidebar");
  const integrations = sidebar.getByRole("link", {
    name: "Integrations",
    exact: true,
  });
  const shortcut = sidebar.getByRole("link", {
    name: manifest.name,
    exact: true,
  });
  const card = page
    .getByRole("article")
    .filter({ has: heading(page, manifest.name) });
  const dialog = page.getByRole("dialog");

  await test.step("Review and install the local JSON file", async () => {
    await page.goto("/?lang=en");
    await integrations.click();
    await expect(heading(page, listed.name)).toBeVisible();
    await expect(shortcut).toHaveCount(0);
    await button(page, "Add from GitHub or file").click();
    await dialog.getByLabel("Or select a local file").setInputFiles({
      name: "buma.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(manifest)),
    });
    await expect(button(dialog, "buma.json")).toBeVisible();
    await button(dialog, "Review modules").click();
    await button(card, "Add module").click();
    await expect(dialog.getByText("Local file", { exact: true })).toBeVisible();
    await expect(
      dialog.getByText("Solar system", { exact: true }),
    ).toBeVisible();
    await button(dialog, "Install module").click();
    await expect(page).toHaveURL(/#\/module\/[a-f0-9-]{36}$/);
    await expect(shortcut).toBeVisible();
  });

  await test.step("Paint the dashboard kite and restore it from storage", async () => {
    await expect(heading(page, "My Wau Bulan")).toBeVisible();
    await expect(button(page, "Reset wau")).toBeDisabled();
    await button(page, "Rose pink").click();
    await button(page, "Paint both wings").press("Enter");
    await expect(button(page, "Reset wau")).toBeEnabled();
    await button(page, "Save").click();
    await expect(button(page, "Saved")).toBeDisabled();
    await page.reload();
    await expect(button(page, "Saved")).toBeDisabled();
    await expect(button(page, "Reset wau")).toBeEnabled();
  });

  await test.step("Open an activity and persist its completion", async () => {
    await page.getByRole("link", { name: /^Project templates/ }).click();
    await expect(heading(page, "Solar system")).toBeVisible();
    await button(page, "Try activity").click();
    await expect(dialog.locator("iframe")).toHaveAttribute(
      "sandbox",
      "allow-scripts",
    );
    await expect(
      heading(dialog.frameLocator("iframe"), "Solar system"),
    ).toBeVisible();
    await button(dialog, "Mark as complete").click();
    await expect(button(dialog, "Mark unfinished")).toBeEnabled();
    await button(dialog, "Close").click();
    await page.reload();
    await expect(
      page.getByText("1 / 1 completed", { exact: true }),
    ).toBeVisible();
  });

  const preview = page.frameLocator('iframe[title="Application preview"]');
  await test.step("Create an editable project from the installed template", async () => {
    await button(page, "Create project").click();
    await dialog.getByLabel("Project name").fill("Night notebook");
    await button(dialog, "Open builder").click();
    await expect(page).toHaveURL(/#\/project\//);
    await expect(heading(preview, "Solar system")).toBeVisible({
      timeout: 15000,
    });
    await page.getByRole("link", { name: "Back to dashboard" }).click();
  });

  await test.step("Disable and re-enable the module without losing its data", async () => {
    await integrations.click();
    await page.getByRole("link", { name: /^Installed\b/ }).click();
    await button(card, "Disable module").click();
    await expect(shortcut).toHaveCount(0);
    await button(card, "Enable").click();
    await expect(shortcut).toBeVisible();
    await shortcut.click();
    await expect(button(page, "Saved")).toBeDisabled();
    await expect(button(page, "Reset wau")).toBeEnabled();
    await page.getByRole("link", { name: /^Project templates/ }).click();
    await expect(
      page.getByText("1 / 1 completed", { exact: true }),
    ).toBeVisible();
  });

  await test.step("Remove the module and reopen its independent project", async () => {
    await page
      .getByRole("main")
      .getByRole("link", { name: "Integrations", exact: true })
      .click();
    await button(card, "Remove module").click();
    await button(dialog, "Remove module").click();
    await expect(
      page.getByText("No installed modules", { exact: true }),
    ).toBeVisible();
    await expect(shortcut).toHaveCount(0);
    await sidebar.getByRole("link", { name: /^My projects/ }).click();
    await button(page, "Open project Night notebook").click();
    await expect(heading(preview, "Solar system")).toBeVisible({
      timeout: 15000,
    });
  });
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test("A maker opens a private draft, sends it on request and applies reviewed code. Advice keeps the source intact", async ({
  page,
  baseURL,
}, info) => {
  const request = async (path, data) => {
    const response = await page.request.post("/api/" + path, {
      headers: {
        origin: baseURL,
        "x-studio-request": "1",
        "x-studio-language": "en",
      },
      data,
    });
    expect(response.ok(), await response.text()).toBeTruthy();
    return response.json();
  };
  await request("auth/guest", {});
  await request("connections", {
    kind: "custom",
    endpoint: info.project.metadata.providerURL,
    apiKey: "fixture-key",
    model: "fixture-model",
  });
  const maker = {
    kind: "game",
    name: words("Permainan wau", "Kite game"),
    goal: words("Terbangkan wau ini.", "Fly your kite."),
    prompt: words(
      "Tolong tambah pembilang bintang pada permainan wau saya.",
      "Please add a star counter to my kite game.",
    ),
    ideas: [
      words("Gunakan warna biru.", "Change the sky to blue."),
      words("Tunjukkan skor tertinggi.", "Show the highest score."),
    ],
  };
  const {
    modules: [pack],
  } = await request("integrations/review", {
    manifest: { ...manifest, builders: [maker] },
  });
  const { id } = await request("integrations", {
    ...pack,
    moduleId: manifest.id,
  });
  const runs = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/runs"))
      runs.push(r.postDataJSON());
  });
  await page.goto("/?lang=en#/module/" + id);
  await page.getByRole("link", { name: /^Build with AI/ }).click();
  await button(page, "Build with AI").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.frameLocator("iframe").locator("h1")).toBeVisible({
    timeout: 15000,
  });
  await expect(dialog.getByLabel("Your first message")).toHaveValue(
    maker.prompt.en,
  );
  await dialog.locator("summary").click();
  await button(dialog, maker.ideas[1].en).click();
  const message = "Add a score counter with one button.";
  await expect(dialog.getByLabel("Your first message")).toHaveValue(
    maker.ideas[1].en,
  );
  await dialog.getByLabel("Your first message").fill(message);
  await button(dialog, "Open AI workspace").click();
  await page.waitForURL(/#\/project\//);
  const draft = page.getByRole("textbox", { name: "Project instruction" });
  await expect(draft).toHaveValue(message);
  const preview = page.frameLocator('iframe[title="Application preview"]');
  await expect(preview.locator("h1")).toBeVisible({ timeout: 15000 });
  const original = await preview.locator("h1").first().innerText();
  expect(runs).toHaveLength(0);
  await button(page, "Send instruction").click();
  await expect(button(page, "Apply changes")).toBeVisible({ timeout: 15000 });
  expect(runs[0]).toMatchObject({ mode: "developer", prompt: message });
  await expect(preview.locator("h1").first()).toHaveText(original);
  await button(page, "Apply changes").click();
  await expect(heading(preview, "Project counter")).toBeVisible({
    timeout: 15000,
  });
  await preview.locator("#count").click();
  await expect(preview.locator("#count")).toHaveText("1");
  await button(page, "Ask Buma").click();
  await draft.fill("Explain the click handler.");
  await button(page, "Send instruction").click();
  await expect(
    page.getByText("Try tracing how the click handler updates the value."),
  ).toBeVisible({ timeout: 15000 });
  expect(runs[1].mode).toBe("learning");
  await expect(heading(preview, "Project counter")).toBeVisible();
  await expect(button(page, "Apply changes")).toHaveCount(0);
});
