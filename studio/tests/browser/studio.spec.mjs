import { test, expect } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";

const pw = "browser-fixture-only";
const ms = JSON.parse(
  readFileSync(
    new URL("../../client/locales/ms.json", import.meta.url),
    "utf8",
  ),
);
const button = (p, name) => p.getByRole("button", { name, exact: true });
const heading = (p, name) => p.getByRole("heading", { name, exact: true });
async function shot(page, name, info) {
  if (info.project.name !== "Chrome") return;
  await page.evaluate(() => document.fonts.ready);
  mkdirSync("docs/screenshots", { recursive: true });
  await page.screenshot({
    path: "docs/screenshots/" + name + ".png",
    fullPage: true,
    animations: "disabled",
  });
}
async function approve(page, email, name) {
  const link = page.getByRole("link", { name: "Open Buma in browser" });
  await expect(link).toBeVisible();
  const url = new URL(await link.getAttribute("href"));
  expect(url.origin).toBe("https://platform.buma-ai.com");
  expect(url.searchParams.get("view")).toBe("studio");
  const handle = new URLSearchParams(url.hash.slice(1)).get("studio");
  const fixture = new URL(page.url());
  fixture.port = String(Number(fixture.port) + 1);
  await page.request.post(fixture.origin + "/studio-fixture/" + handle, { data: { email, name } });
}
async function login(page, role) {
  await page.goto("/#/login");
  await expect(page.locator("input[type=password]")).toHaveCount(0);
  await approve(page, role + "@fixture.invalid", role);
  await page.getByLabel("Previous Studio password or recovery code").fill(pw);
  await button(page, "Continue to Studio").click();
  await expect(heading(page, "Workspace overview")).toBeVisible();
}
test("A guest connects an API in Malay, switches sources in the builder and runs an approved project", async ({
  page,
  baseURL,
}, info) => {
  const providerURL = info.project.metadata.providerURL;
  const errors = [],
    external = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== baseURL)
      external.push(r.url());
  });
  await page.goto("/?lang=ms");
  await page
    .getByRole("main")
    .getByRole("link", { name: ms["Connect ChatGPT or an API key"] })
    .click();
  await expect(heading(page, ms["AI connections"])).toBeVisible();
  for (const name of [
    "OpenAI",
    "DeepSeek",
    "Anthropic (Claude)",
    "OpenRouter",
    "Groq",
    "Mistral AI",
  ])
    await expect(button(page, name)).toBeVisible();
  await shot(page, "ai-connections-malay", info);
  await button(page, ms["Other OpenAI-compatible API"]).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel(ms["Provider base URL"], { exact: true })
    .fill(providerURL);
  await dialog.getByLabel(ms["API key"], { exact: true }).fill("invalid-key");
  await button(dialog, ms["Load models"]).click();
  await expect(
    dialog.getByText(
      ms[
        "The provider rejected this API key or its permissions. Check the key and model access."
      ],
    ),
  ).toBeVisible();
  await dialog.getByLabel(ms["API key"], { exact: true }).fill("fixture-key");
  await button(dialog, ms["Load models"]).click();
  await expect(dialog.getByLabel(ms["AI model"], { exact: true })).toHaveValue(
    "fixture-model",
  );
  await button(dialog, ms["Save connection"]).click();
  await expect(dialog).toHaveCount(0);
  await button(page, ms["Test model"]).click();
  await expect(page.getByText(ms["Model replied successfully"])).toBeVisible();
  await button(page, "English").click();
  await page.reload();
  await expect(page.getByText("Selected for projects")).toBeVisible();
  await shot(page, "ai-connections", info);
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await button(page, "Open project Corporate website").click();
  await page.getByLabel("Project instruction").fill("Build a working counter");
  await button(page, "Model and mode").first().click();
  await button(dialog, "Use my own API key").click();
  await expect(dialog.locator(".plan-intro")).toHaveCount(0);
  await dialog
    .getByLabel("AI provider", { exact: true })
    .selectOption("custom");
  await dialog
    .getByLabel("Provider base URL")
    .fill(providerURL);
  await dialog.getByLabel("API key", { exact: true }).fill("fixture-key");
  await dialog.getByLabel("Model ID").fill("fixture-chat");
  await button(dialog, "Save connection").click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel("Project instruction")).toHaveValue(
    "Build a working counter",
  );
  await expect(page.getByLabel("AI model", { exact: true })).toHaveValue(
    "fixture-chat",
  );
  await button(page, "Model and mode").first().click();
  const source = dialog.getByLabel("AI connection", { exact: true });
  await source.selectOption({ label: new URL(providerURL).host + " · fixture-model" });
  await expect(dialog.getByLabel("AI model", { exact: true })).toHaveValue(
    "fixture-model",
  );
  await button(dialog, "Close").click();
  await button(page, "Send instruction").click();
  await button(page, "Apply changes").click();
  const preview = page.frameLocator('iframe[title="Application preview"]');
  await expect(preview.getByText("Project counter")).toBeVisible();
  await preview.locator("#count").click();
  await expect(preview.locator("#count")).toHaveText("1");
  await page.reload();
  await expect(preview.getByText("Project counter")).toBeVisible();
  await page.goto("/#/connections");
  const first = page
    .locator(".connection-row")
    .filter({ has: page.getByText("fixture-model", { exact: true }) });
  await button(first, "Edit").click();
  await expect(dialog.getByLabel("API key", { exact: true })).toHaveValue("");
  await button(dialog, "Close").click();
  await button(first, "Remove").click();
  await button(dialog, "Remove connection").click();
  await expect(first).toHaveCount(0);
  const state = await page.evaluate(async () => ({
    role: (await (await fetch("/api/auth/session")).json()).user.role,
    storage: JSON.stringify(localStorage) + JSON.stringify(sessionStorage),
    connections: await (await fetch("/api/connections")).text(),
  }));
  expect(state.role).toBe("guest");
  expect(state.storage + state.connections).not.toContain("fixture-key");
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});
test("Responsive dashboard, template interaction, theme and Bahasa Melayu", async ({
  page,
  baseURL,
}, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(heading(page, "Workspace overview")).toBeVisible();
  const sidebarLogo = page
    .locator(".sidebar")
    .getByRole("img", { name: "BuatanMalaysia AI" });
  await expect(sidebarLogo).toHaveJSProperty(
    "currentSrc",
    baseURL + "/brand/logo-light.webp",
  );
  await expect(sidebarLogo).toHaveJSProperty("naturalWidth", 1200);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    "/brand/icon.png",
  );
  await shot(page, "dashboard", info);
  await page
    .getByRole("button", {
      name: "Open project Corporate website",
      exact: true,
    })
    .click();
  const iframe = page.frameLocator('iframe[title="Application preview"]');
  await expect(
    iframe.getByText("Energy systems for the places we share.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(await page.locator("iframe").getAttribute("sandbox")).toBe(
    "allow-scripts allow-forms",
  );
  await shot(page, "builder", info);
  await button(page, "Project navigation").click();
  await button(page, "assets/styles.css").click();
  await button(page, "assets/app.js").click();
  await button(page, "Console and build output").click();
  await shot(page, "code", info);
  await button(page, "Build").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Preview").click();
  await expect(page.locator(".builder-brand img")).toHaveJSProperty(
    "currentSrc",
    baseURL + "/brand/mark-light.webp",
  );
  await expect(
    iframe.getByText("Energy systems for the places we share.", {
      exact: true,
    }),
  ).toBeVisible();
  await shot(page, "mobile-builder", info);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await button(page, "Code").click();
  await expect(
    page.getByRole("textbox", { name: /Source editor/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(heading(page, "Workspace overview")).toBeVisible();
  await shot(page, "mobile-dashboard", info);
  await button(page, "Switch theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const mobileLogo = page.locator(".topbar-brand img");
  await expect(mobileLogo).toHaveJSProperty(
    "currentSrc",
    baseURL + "/brand/logo-dark.webp",
  );
  await page.setViewportSize({ width: 350, height: 800 });
  await expect(mobileLogo).toHaveJSProperty(
    "currentSrc",
    baseURL + "/brand/mark-dark.webp",
  );
  await page.setViewportSize({ width: 1440, height: 960 });
  await expect(sidebarLogo).toHaveJSProperty(
    "currentSrc",
    baseURL + "/brand/logo-dark.webp",
  );
  await expect(sidebarLogo).toHaveJSProperty("naturalWidth", 1200);
  await shot(page, "dark-dashboard", info);
  await page
    .getByRole("link", { name: "Account settings", exact: true })
    .click();
  await page.getByLabel("Language", { exact: true }).selectOption("ms");
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});
test("Administrator, lecturer and student complete the browser workflows", async ({
  browser,
  baseURL,
}, info) => {
  const contexts = [];
  const errors = [];
  async function client() {
    const ctx = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 960 },
      acceptDownloads: true,
    });
    await ctx.route("https://platform.buma-ai.com/**", r => r.fulfill({ body: "Test Platform" }));
    contexts.push(ctx);
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    return p;
  }
  try {
    const admin = await client();
    await login(admin, "admin");
    await admin
      .getByRole("link", { name: "Administration", exact: true })
      .click();
    await expect(heading(admin, "Provider connection")).toBeVisible();
    await admin.getByLabel("API key", { exact: true }).fill("fixture-key");
    await admin.getByLabel("Approved models").fill("fixture-model");
    await button(admin, "Save connection").click();
    await expect(admin.getByText("Configured", { exact: true })).toBeVisible();
    await button(admin, "Test connection").click();
    await expect(
      admin.getByText("Connected. Available models", { exact: false }),
    ).toBeVisible();
    await shot(admin, "admin-provider", info);
    const teacher = await client();
    await login(teacher, "lecturer");
    await teacher
      .getByRole("link", { name: "Account settings", exact: true })
      .click();
    await button(teacher, "Create classroom").click();
    const unique =
      info.project.name +
      (info.repeatEachIndex ? "-" + info.repeatEachIndex : "");
    const className = "Web Design Lab · " + unique,
      studentEmail = "learner." + unique.toLowerCase() + "@fixture.invalid";
    const dialog = teacher.getByRole("dialog");
    await dialog.getByLabel("Classroom name").fill(className);
    await dialog
      .getByLabel("Description")
      .fill("Browser-based projects for the web design class.");
    await dialog.getByRole("button", { name: "Create classroom" }).click();
    await expect(heading(teacher, className)).toBeVisible();
    await button(teacher, "Invite student").click();
    await dialog.getByLabel("Student email").fill(studentEmail);
    await dialog.getByRole("button", { name: "Create invitation" }).click();
    const invite = await dialog
      .getByLabel("Invitation link", { exact: true })
      .inputValue();
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await button(teacher, "Create assignment").click();
    await dialog.getByLabel("Assignment title").fill("Design a class quiz");
    await dialog
      .getByLabel("Instructions")
      .fill("Create a short web quiz for a classmate.");
    await dialog.getByLabel("AI assistance policy").selectOption("assessment");
    await dialog.getByLabel("Starter project").selectOption("corporate");
    await dialog.getByRole("button", { name: "Create assignment" }).click();
    await expect(heading(teacher, "Design a class quiz")).toBeVisible();
    const taskUrl = teacher.url();
    const student = await client();
    await student.goto(invite);
    await expect(heading(student, "You’re invited")).toBeVisible();
    await student
      .getByRole("link", { name: "Create account", exact: true })
      .click();
    await approve(student, studentEmail, "Aina Rahman");
    await button(student, "Accept invitation").click();
    await expect(heading(student, className)).toBeVisible();
    await student.getByRole("link", { name: "Dashboard", exact: true }).click();
    await button(student, "Create project").first().click();
    const form = student.getByRole("dialog");
    await form.getByLabel("Project name").fill("Project counter");
    await form.getByLabel("Project goal").fill("Build a clickable counter.");
    await shot(student, "create-project", info);
    await form.getByRole("button", { name: "Open builder" }).click();
    await expect(heading(student, "AI assistant")).toBeVisible();
    await student
      .getByLabel("Project instruction")
      .fill("Build a counter with a button.");
    await button(student, "Send instruction").click();
    await expect(button(student, "Apply changes")).toBeVisible();
    await shot(student, "file-proposal", info);
    await button(student, "Apply changes").click();
    const preview = student.frameLocator("iframe");
    await expect(
      preview.getByRole("heading", { name: "Project counter" }),
    ).toBeVisible();
    await preview.getByRole("button", { name: "0", exact: true }).click();
    await expect(
      preview.getByRole("button", { name: "1", exact: true }),
    ).toBeVisible();
    await button(student, "Code").first().click();
    const editor = student.getByRole("textbox", { name: /Source editor/ });
    await editor.fill(
      '<!doctype html><html lang="en"><head><title>My counter</title></head><body><h1>My saved counter</h1></body></html>',
    );
    await button(student, "Save").click();
    await expect(
      student.getByText("Saved", { exact: true }).first(),
    ).toBeVisible();
    await student.getByRole("link", { name: "Back to dashboard" }).click();
    await student
      .getByRole("button", {
        name: "Open project Project counter",
        exact: true,
      })
      .click();
    await expect(
      student
        .frameLocator("iframe")
        .getByRole("heading", { name: "My saved counter" }),
    ).toBeVisible();
    const downloading = student.waitForEvent("download");
    await button(student, "Export").click();
    const zip = await downloading;
    const bundle = unzipSync(readFileSync(await zip.path()));
    expect(strFromU8(bundle["index.html"])).toContain("My saved counter");
    await student.goto(taskUrl);
    await button(student, "Start assignment").click();
    await expect(
      student.getByLabel("Operating mode", { exact: true }),
    ).toHaveValue("assessment");
    await student.goto(taskUrl);
    await button(student, "Submit snapshot").click();
    await student
      .getByRole("dialog")
      .getByRole("button", { name: "Submit snapshot" })
      .click();
    await expect(
      student.getByText("Aina Rahman", { exact: true }).first(),
    ).toBeVisible();
    await teacher.reload();
    await button(teacher, "Review").click();
    await expect(
      teacher
        .frameLocator("iframe")
        .getByText("Energy systems for the places we share.", { exact: true }),
    ).toBeVisible();
    await teacher
      .getByLabel("Feedback", { exact: true })
      .fill("Your quiz is clear and easy to use.");
    await teacher.getByLabel("Grade (0–100)").fill("92");
    await shot(teacher, "submission-review", info);
    await button(teacher, "Save feedback").click();
    await expect(teacher.getByRole("dialog")).toHaveCount(0);
    await student.reload();
    await expect(
      student.getByText("Your quiz is clear and easy to use."),
    ).toBeVisible();
    await shot(student, "assignment-feedback", info);
    await button(student, "Bahasa Melayu").click();
    await expect(heading(student, ms["My submission"])).toBeVisible();
    await expect(
      student.getByText("Your quiz is clear and easy to use."),
    ).toBeVisible();
    await teacher.getByRole("link", { name: className, exact: true }).click();
    await expect(heading(teacher, "Classroom roster and usage")).toBeVisible();
    await shot(teacher, "classroom", info);
    await button(teacher, "Bahasa Melayu").click();
    await expect(button(teacher, ms["Create assignment"])).toBeVisible();
    await button(teacher, ms["Create assignment"]).click();
    await expect(teacher.getByLabel(ms["AI assistance policy"])).toBeVisible();
    await shot(teacher, "classroom-malay", info);
    const welcome = await client();
    await welcome.goto("/#/welcome");
    await expect(
      heading(welcome, "Build your ideas with BuatanMalaysia AI."),
    ).toBeVisible();
    await shot(welcome, "welcome", info);
    await welcome.goto("/#/login");
    await expect(heading(welcome, "Sign in")).toBeVisible();
    await shot(welcome, "sign-in", info);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
  }
});
test("Bahasa Melayu project creation, starter preview and safe language switching", async ({
  browser,
  baseURL,
}, info) => {
  const context = await browser.newContext({
    baseURL,
    locale: "ms-MY",
    viewport: { width: 1440, height: 960 },
  });
  try {
    const p = await context.newPage();
    await p.goto("/");
    await expect(heading(p, ms["Workspace overview"])).toBeVisible();
    await expect(
      p.getByRole("button", {
        name: ms["Open project"] + " Portal keahlian",
        exact: true,
      }),
    ).toBeVisible();
    await shot(p, "dashboard-malay", info);
    await button(p, ms["Create project"]).first().click();
    const dialog = p.getByRole("dialog");
    await dialog.getByLabel(ms["Project name"]).fill("Kuiz sains");
    await dialog.getByRole("button", { name: "Laman web korporat" }).click();
    await dialog
      .getByLabel(ms["Project goal"])
      .fill("Bina kuiz untuk kelas saya.");
    await dialog.getByRole("button", { name: ms["Open builder"] }).click();
    await expect(heading(p, ms["AI assistant"])).toBeVisible();
    const frame = p.frameLocator("iframe");
    await expect(frame.locator("html")).toHaveAttribute("lang", "ms");
    await expect(
      frame.getByRole("heading", {
        name: "Sistem tenaga untuk ruang bersama.",
        exact: true,
      }),
    ).toBeVisible();
    await shot(p, "builder-malay", info);
    await button(p, ms["Code"]).first().click();
    const editor = p.getByRole("textbox", { name: /index\.html/ });
    await editor.fill('<html lang="ms"><h1>Hasil kerja saya</h1></html>');
    await button(p, "English").click();
    await expect(heading(p, "Code editor")).toBeVisible();
    await expect(
      p.getByRole("textbox", { name: /Source editor/ }),
    ).toContainText("Hasil kerja saya");
    await button(p, "Save").click();
    await expect(p.getByText("Saved", { exact: true }).first()).toBeVisible();
    await p.reload();
    await expect(p.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      p
        .frameLocator("iframe")
        .getByRole("heading", { name: "Hasil kerja saya" }),
    ).toBeVisible();
    await p.setViewportSize({ width: 375, height: 800 });
    await button(p, "Bahasa Melayu").click();
    await expect(p.locator("html")).toHaveAttribute("lang", "ms");
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await context.close();
  }
});

test("A home prompt survives connection setup and opens exactly one private starter with an unsent draft", async ({ page }) => {
  const writes = [];
  page.on("request", req => {
    const url = new URL(req.url());
    if (req.method() === "POST" && url.pathname.startsWith("/api/projects"))
      writes.push([url.pathname, req.postDataJSON()]);
  });
  await page.goto("/?lang=en#/dashboard");
  await button(page, "Online store").click();
  const brief = page.getByRole("textbox", { name: "Project idea" });
  await expect(brief).toHaveValue(/catalogue/);
  await brief.fill("Build a book shop in Melaka.");
  await page.locator(".start-provider").click();
  await expect(heading(page, "AI connections")).toBeVisible();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(brief).toHaveValue("Build a book shop in Melaka.");
  await expect(page.locator(".start-picker select")).toHaveValue("shop");
  await brief.focus();
  await brief.evaluate((field) =>
    field.setSelectionRange(field.value.length, field.value.length),
  );
  await brief.press("Shift+Enter");
  await brief.pressSequentially("Use prices in RM.");
  await brief.press("Enter");
  await expect(page.getByLabel("Project instruction", { exact: true })).toHaveValue(
    "Build a book shop in Melaka.\nUse prices in RM.",
  );
  expect(writes).toHaveLength(1);
  expect(writes[0][0]).toBe("/api/projects");
  expect(writes[0][1]).toEqual({name: expect.any(String), template: "shop", deploy: false});
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(brief).toHaveValue("");
});

test("retired workspace pages return to Dashboard and stay out of navigation and search", async ({page}) => {
  for (const route of ["help","assignments","classrooms"]) {
    await page.goto("/?lang=en#/" + route);
    await expect(page).toHaveURL(/#\/dashboard$/);
    await expect(page.locator('a[href="#/' + route + '"]')).toHaveCount(0);
  }
  await page.locator(".search-button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByText(/^(My classrooms|Assignments|Learning resources)$/)).toHaveCount(0);
});
