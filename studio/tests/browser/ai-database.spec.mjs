import { expect, test } from "@playwright/test";
import { attendancePrompt, attendanceSchema } from "../attendance-proposal.mjs";

const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
const link = (scope, name) => scope.getByRole("link", { name, exact: true });
const displayDay = (day) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(day + "T00:00:00Z"));

test("A reviewed AI schema persists private attendance and shared assignments in the deployed project", async ({
  page,
  browser,
  baseURL,
}, info) => {
  const headers = {
    origin: baseURL,
    "x-studio-request": "1",
    "x-studio-language": "en",
  };
  const endpoint =
    process.env.STUDIO_TEST_PROVIDER_URL || info.project.metadata.providerURL;
  expect(new URL(endpoint).hostname).toBe("127.0.0.1");
  for (const [path, data] of [
    ["auth/guest", {}],
    [
      "connections",
      {
        kind: "custom",
        endpoint,
        apiKey: "fixture-key",
        model: "fixture-model",
      },
    ],
  ]) {
    const response = await page.request.post("/api/" + path, { headers, data });
    expect(response.ok()).toBe(true);
  }

  await page.goto("/?lang=en#/templates");
  await button(page, "Use template Membership portal").click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Project name")
    .fill("Kelas Mengaji Merlimau " + info.project.name);
  await dialog.getByLabel("Deploy this project when created").uncheck();
  await button(dialog, "Open builder").click();
  await expect(page).toHaveURL(/#\/project\//);
  const id = new URL(page.url()).hash.split("/")[2];
  const project = async () =>
    (await (await page.request.get("/api/projects/" + id)).json()).project;
  const original = await project();
  const frame = page.frameLocator('iframe[title="Application preview"]');
  await page.getByLabel("Project instruction").fill(attendancePrompt);
  await button(page, "Send instruction").click();
  await expect(button(page, "Apply changes")).toBeVisible();
  await page.getByRole("button", { name: /Inspect file changes/ }).click();
  const changes = page.getByRole("dialog", { name: "AI file changes" });
  for (const file of [
    "database/schema.json",
    "pages/kehadiran.html",
    "assets/kehadiran.js",
  ]) {
    const heading = changes.getByText(file, { exact: true });
    await heading.click();
    const proposed = await heading
      .locator("..")
      .locator(":scope > pre")
      .textContent();
    if (file.endsWith("schema.json"))
      expect(JSON.parse(proposed)).toEqual(attendanceSchema);
    else
      expect(proposed).toContain(
        file.endsWith(".js") ? 'app.request("tables.create"' : "Kehadiran ahli",
      );
  }
  await button(changes, "Close").click();
  expect((await project()).files).toEqual(original.files);
  await expect(link(frame, "Buka kehadiran")).toHaveCount(0);

  await button(page, "Apply changes").click();
  await expect(link(frame, "Buka kehadiran")).toBeVisible();
  expect(JSON.parse((await project()).files["database/schema.json"])).toEqual(
    attendanceSchema,
  );

  async function register(scope, stage) {
    await link(scope, "Buka kehadiran").click();
    await expect(
      scope.getByRole("heading", { name: "Kehadiran ahli", exact: true }),
    ).toBeVisible();
    await link(scope, "Daftar ahli").click();
    await scope.getByLabel("Name", { exact: true }).fill("Murid " + stage);
    await scope
      .getByLabel("Email address", { exact: true })
      .fill(stage + "@example.invalid");
    await scope
      .getByLabel("Password", { exact: true })
      .fill("class-test-password");
    await button(scope, "Create account").click();
    await expect(
      scope.getByRole("heading", { name: "Member dashboard" }),
    ).toBeVisible();
    await link(scope, "Buka kehadiran").click();
    await expect(
      scope.getByRole("list", { name: "Rekod kehadiran" }),
    ).toContainText("Belum ada rekod kehadiran.");
  }
  async function mark(scope, day, status) {
    await scope.getByLabel("Tarikh kehadiran").fill(day);
    await scope.getByLabel("Status kehadiran").selectOption(status);
    await button(scope, "Simpan kehadiran").click();
    await expect(scope.getByRole("status")).toHaveText("Kehadiran disimpan.");
    await expect(
      scope.getByRole("list", { name: "Rekod kehadiran" }),
    ).toContainText(day);
  }
  const previewDay = "2026-05-04",
    liveDay = "2026-05-11";
  await register(frame, "preview");
  await mark(frame, previewDay, "tidak_hadir");

  await button(page, "Deploy").click();
  const deploy = page.getByRole("dialog", { name: "Deploy app" });
  await button(deploy, "Deploy project").click();
  const appLink = link(deploy, "Open deployed app");
  await expect(appLink).toBeVisible();
  const appUrl = new URL(await appLink.getAttribute("href"), page.url()).href;
  await button(deploy, "Close").click();

  const visitor = await browser.newContext();
  try {
    const live = await visitor.newPage();
    await live.goto(appUrl);
    const published = live.frameLocator("#published-app");
    await register(published, "published");
    await mark(published, liveDay, "hadir");
    await live.reload();
    const rows = published.getByRole("list", { name: "Rekod kehadiran" });
    await expect(rows.getByRole("listitem")).toHaveCount(1);
    await expect(rows).toHaveText(liveDay + " · Hadir");
    await expect(rows).not.toContainText(previewDay);

    await button(page, "Database").click();
    const panel = page.getByRole("main", { name: "Project database" });
    await expect(panel.getByLabel("Database environment")).toHaveValue("live");
    const tables = panel.getByRole("complementary", {
      name: "Database tables",
    });
    await tables.getByRole("button", { name: /^Kehadiran\b/ }).click();
    await expect(
      panel.getByRole("row").filter({ hasText: "hadir" }),
    ).toContainText(displayDay(liveDay));
    await button(panel, "Structure").click();
    await expect(
      panel.getByRole("row").filter({ hasText: /status/i }),
    ).toContainText("tidak_hadir");
    await button(panel, "Rows").click();

    await tables.getByRole("button", { name: /^Tugasan\b/ }).click();
    await button(panel, "Add row").click();
    await dialog.getByLabel("Tajuk tugasan").fill("Baca Surah Al-Fatihah");
    await button(dialog, "Add row").click();
    await expect(
      panel.getByRole("row").filter({ hasText: "Baca Surah Al-Fatihah" }),
    ).toBeVisible();
    await live.reload();
    await expect(
      published.getByRole("list", { name: "Tugasan kelas" }),
    ).toHaveText("Baca Surah Al-Fatihah");

    await panel.getByLabel("Database environment").selectOption("preview");
    await tables.getByRole("button", { name: /^Kehadiran\b/ }).click();
    await expect(
      panel.getByRole("row").filter({ hasText: "tidak_hadir" }),
    ).toContainText(displayDay(previewDay));
    await expect(
      panel.getByText(displayDay(liveDay), { exact: true }),
    ).toHaveCount(0);
  } finally {
    await visitor.close();
  }
});
