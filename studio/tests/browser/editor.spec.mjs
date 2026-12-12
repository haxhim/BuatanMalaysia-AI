import { test, expect } from "@playwright/test";

const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const open = async (page, info, baseURL, lang = "en") => {
  const headers = { origin: baseURL, "x-studio-request": "1", "x-studio-language": lang };
  const provider = info.project.metadata.providerURL;
  expect(new URL(provider).hostname).toBe("127.0.0.1");
  async function request(path, data, method = "POST") {
    const r = await page.request.fetch("/api/" + path, { method, headers, data });
    expect(r.ok()).toBe(true);
    return r.json();
  }
  await request("auth/guest", {});
  await request("connections", {
    kind: "custom", endpoint: provider, apiKey: "fixture-key", model: "fixture-model",
  });
  const { id } = await request("projects", { name: "Studio editor", template: "blank", deploy: false });
  const files = {
    "index.html": "<h1>Example</h1>\n<p>Example</p>",
    "assets/a.js": "const a = 1;\nconst b = 2;",
    "assets/b.js": "const b = 3;",
  };
  await request("projects/" + id, { files, revision: 1 }, "PATCH");
  await page.goto("/?lang=" + lang + "#/project/" + id);
  await button(page, lang === "ms" ? "Kod" : "Code").click();
  const state = async () => (await (await page.request.get("/api/projects/" + id)).json());
  return { files, state };
};

test("Search, inline AI and undo target the selected occurrence across reloads", async ({ page, baseURL }, info) => {
  const { files, state } = await open(page, info, baseURL);
  const dialog = page.getByRole("dialog");
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("Control+p");
  const picker = page.getByRole("combobox", { name: "File name or path" });
  await picker.fill("assets");
  await picker.press("ArrowDown");
  await picker.press("Enter");
  await expect(editor).toHaveAttribute("aria-label", /assets\/b.js/);
  await page.keyboard.press("Control+Shift+f");
  const find = page.getByRole("combobox", { name: "Find text in all files" });
  await find.fill("example");
  await expect(dialog.getByRole("option")).toHaveCount(2);
  await button(dialog, "Match case").click();
  await expect(dialog.getByRole("option")).toHaveCount(0);
  await find.fill("Example");
  await find.press("ArrowDown");
  await find.press("Enter");
  await expect(editor).toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(page.getByText("Replace selection", { exact: true })).toBeVisible();
  await page.getByLabel("Inline instruction").fill("Rename only this occurrence");
  await button(page, "Suggest edit").click();
  await expect(dialog).toHaveAccessibleName("AI file changes");
  await expect(dialog.locator('[data-kind="add"] code')).toHaveText("<p>Updated title</p>");
  await expect(dialog.locator('[data-kind="remove"] code')).toHaveText("<p>Example</p>");
  expect((await state()).project.files).toEqual(files);
  await button(dialog, "Apply selected (1/1)").click();
  await expect(editor).toContainText("Updated title");
  expect((await state()).project.files["index.html"]).toBe("<h1>Example</h1>\n<p>Updated title</p>");
  await page.reload();
  page.once("dialog", dialog => dialog.accept());
  await button(page, "Undo AI changes").click();
  await expect(button(page, "Undo AI changes")).toHaveCount(0);
  expect((await state()).project.files).toEqual(files);
});

test("Plan to implementation, partial approval and local diagnostics on an unsaved file", async ({ page, baseURL }, info) => {
  const { files, state } = await open(page, info, baseURL);
  const dialog = page.getByRole("dialog");
  const instruction = page.getByLabel("Project instruction");
  await button(page, "Plan").click();
  await instruction.fill("Plan a counter");
  await button(page, "Send instruction").click();
  await button(page, "Use this plan").click();
  await expect(instruction).toHaveValue(/Implement this plan/);
  expect((await state()).project.files).toEqual(files);
  await button(page, "Send instruction").click();
  await page.getByRole("button", { name: /Inspect file changes/ }).click();
  await dialog.getByRole("checkbox", { name: "Include file index.html" }).uncheck();
  await button(dialog, "Apply selected (1/2)").click();
  await expect(dialog).toHaveCount(0);
  const after = await state();
  expect(after.project.files["index.html"]).toBe(files["index.html"]);
  expect(after.project.files["app.js"]).toContain("onclick");
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText('<a href="nowhere">missing</a>');
  await button(page, "Check code").click();
  await expect(dialog).toContainText("This local page was not found.");
  await button(dialog, "Draft a fix request").click();
  await expect(instruction).toHaveValue(/index.html:1:4/);
  expect((await state()).project.files["index.html"]).toBe(files["index.html"]);
  await button(page, "Check code").click();
  await dialog.getByRole("button", { name: /This local page was not found/ }).click();
  await expect(editor).toBeFocused();
});

test("Malay code controls fit a phone and search cancels without editing", async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width: 375, height: 760 });
  const { files, state } = await open(page, info, baseURL, "ms");
  await button(page, "Cari dalam projek").click();
  await page.getByLabel("Cari teks dalam semua fail").fill("Example");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, "Sunting dengan AI").click();
  await expect(page.getByLabel("Arahan suntingan")).toBeFocused();
  for (const selector of [".work-right", ".coding-bar", ".inline-prompt"])
    expect(await page.locator(selector).evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Arahan suntingan")).toHaveCount(0);
  expect((await state()).project.files).toEqual(files);
});

test("An explicit cursor completion is previewed, dismissed and accepted with Tab", async ({ page, baseURL }, info) => {
  const { files, state } = await open(page, info, baseURL);
  const editor = page.locator(".cm-content");
  await button(page, "Complete code").click();
  const ghost = editor.locator(".code-suggestion");
  await expect(ghost).toHaveText("Updated title");
  expect((await state()).project.files).toEqual(files);
  await page.keyboard.press("Escape");
  await expect(ghost).toHaveCount(0);
  expect((await state()).project.files).toEqual(files);
  await editor.press("Alt+Backslash");
  await expect(ghost).toHaveText("Updated title");
  await editor.press("Tab");
  await expect(ghost).toHaveCount(0);
  await expect(button(page, "Undo AI changes")).toBeVisible();
  expect((await state()).project.files["index.html"]).toBe("Updated title" + files["index.html"]);
});
