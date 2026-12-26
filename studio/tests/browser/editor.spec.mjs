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

test("A clarification survives reload, accepts only explicit answers and still waits for approval", async ({ page, baseURL }, info) => {
  const { files, state } = await open(page, info, baseURL);
  const answers = [];
  page.on("request", request => {
    if (request.url().endsWith("/answer")) answers.push(request.postDataJSON());
  });
  await page.getByLabel("Project instruction").fill("fixture-question Build attendance");
  await button(page, "Send instruction").click();
  const panel = page.getByRole("region", { name: "Who can view attendance?" });
  await expect(panel).toBeVisible();
  const waiting = (await state()).runs[0];
  expect(waiting.state).toBe("question");
  await page.reload();
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(button(page, "Next")).toBeDisabled();
  await expect(button(page, "Apply changes")).toHaveCount(0);
  await panel.getByLabel("Teachers").check();
  await button(page, "Next").click();
  const text = page.getByLabel("Your answer", { exact: true });
  await text.fill("  ");
  await expect(button(page, "Send answers")).toBeDisabled();
  await text.fill("Attendance");
  await text.press("Control+Enter");
  await button(page, "Back").click();
  await expect(panel.getByLabel("Teachers")).toBeChecked();
  await panel.getByLabel("Write my own answer").check();
  await text.fill("School staff");
  await button(page, "Next").click();
  await expect(text).toHaveValue(/Attendance/);
  await button(page.getByRole("banner"), "Model and mode").click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(answers).toHaveLength(0);
  await button(page, "Send answers").click();
  await expect(button(page, "Apply changes")).toBeVisible();
  expect(answers).toEqual([{questionId:waiting.questionId, answers:["School staff","Attendance"]}]);
  await expect(page.getByText("School staff", { exact:true })).toBeVisible();
  expect((await state()).project.files).toEqual(files);
  await button(page, "Apply changes").click();
  await expect(button(page, "Undo AI changes")).toBeVisible();
  expect((await state()).project.files["index.html"]).toContain("Project counter");
});

test("A Malay mobile inline request can be cancelled without sending an answer", async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width: 375, height: 740 });
  const { files, state } = await open(page, info, baseURL, "ms");
  await button(page, "Sunting dengan AI").click();
  await page.getByLabel("Arahan suntingan").fill("fixture-question");
  await page.locator(".inline-prompt [type=submit]").click();
  await expect(button(page, "Seterusnya")).toBeVisible();
  await expect(page.getByText("Pilihan anda", {exact:true})).toBeVisible();
  expect(await page.locator(".agent-question").evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await button(page, "Batalkan permintaan").click();
  await expect(button(page, "Hantar arahan")).toBeVisible();
  const current = await state();
  expect(current.project.files).toEqual(files);
  expect(current.runs[0].state).toBe("stopped");
  expect(current.runs[0].clarifications).toEqual([]);
});

test("An outside answer or stop refreshes the open question without replacing local drafts", async ({page, baseURL}, info) => {
  const { files, state } = await open(page, info, baseURL);
  const begin = async () => {
    await page.getByLabel("Project instruction").fill("fixture-question");
    await button(page, "Send instruction").click();
    await expect(page.locator(".agent-question")).toBeVisible();
    const snapshot = await state();
    const run = snapshot.runs.at(-1);
    const send = async (action, data = {}) => {
      const res = await page.request.post("/api/projects/" + snapshot.project.id + "/runs/" + run.id + "/" + action, {
        headers: { origin: baseURL, "x-studio-request":"1" }, data,
      });
      expect(res.ok()).toBeTruthy();
    };
    return { run, send };
  };
  const first = await begin();
  await first.send("stop");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".agent-question")).toHaveCount(0);
  const second = await begin();
  await page.getByLabel("Write my own answer").check();
  const input = page.getByLabel("Your answer", { exact:true });
  await input.fill("My local answer");
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText("Unsaved heading");
  const polled = page.waitForResponse(res => res.request().method() === "GET" && /\/api\/projects\/[^/]+$/.test(res.url()));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await polled;
  await expect(input).toHaveValue("My local answer");
  await expect(editor).toContainText("Unsaved heading");
  await second.send("answer", { questionId:second.run.questionId, answers:["Everyone", "CLI heading"] });
  await second.send("execute");
  await expect(page.locator(".agent-answers")).toContainText("CLI heading", { timeout: 9000 });
  await expect(page.locator(".agent-question")).toHaveCount(0);
  await expect(editor).toContainText("Unsaved heading");
  expect((await state()).project.files).toEqual(files);
});
