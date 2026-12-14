import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
const pencil = (frame) => button(frame, "Edit element");
async function editElement(frame, target) {
  await target.hover();
  await pencil(frame).click();
}
const editorTab = (inspector, name) =>
  inspector.getByRole("tab", { name, exact: true });

test("The Malay element picker can edit and cancel on a narrow canvas using the keyboard", async ({ page }) => {
  await page.goto("/?lang=en#/templates");
  await button(page, "Use template Membership portal").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Project name").fill("Kelas mengaji mudah alih");
  await form.getByLabel("Deploy this project when created").uncheck();
  await button(form, "Open builder").click();
  await button(page, "Bahasa Melayu").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Pratonton").click();
  const canvas = page.locator('iframe[title="Pratonton aplikasi"]');
  const frame = page.frameLocator('iframe[title="Pratonton aplikasi"]');
  const title = frame.locator(".club-hero h1");
  const original = await title.textContent();
  const baseline = await canvas.boundingBox();
  const keyboardEntry = button(page, "Pilih elemen untuk disunting");
  await keyboardEntry.focus();
  await keyboardEntry.press("Enter");
  const inspector = page.getByRole("dialog", { name: "Pemeriksa visual" });
  const picker = inspector.getByRole("combobox", { name: "Elemen dipilih" });
  const heading = picker.locator("option").filter({ hasText: /^h1\b/ }).first();
  await picker.selectOption(await heading.getAttribute("value"));
  const field = inspector.getByRole("textbox", { name: "Kandungan teks" });
  await field.fill("Perubahan sementara");
  await field.press("Escape");
  await expect(inspector).toHaveCount(0);
  await expect(title).toHaveText(original.replace(/\s+/g, " "));
  const after = await canvas.boundingBox();
  expect(Math.abs(after.height - baseline.height)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("The Merlimau example supports direct edits, media and reordering through save, publication and export", async ({
  page,
  context,
}, info) => {
  await page.goto("/?lang=en#/templates/mine");
  await button(page, "Import template").click();
  await button(page.getByRole("dialog"), "Import Merlimau example").click();
  await button(page, "Use template Kelas Mengaji Merlimau").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Project name").fill("Kelas Mengaji Merlimau");
  await form.getByLabel("Deploy this project when created").check();
  await button(form, "Open builder").click();
  const deploy = page.getByRole("dialog", { name: "Deploy app" });
  const url = await deploy
    .getByRole("link", { name: "Open deployed app" })
    .getAttribute("href");
  await button(deploy, "Close").click();
  const projectPath =
    "/api/projects/" + page.url().split("#/project/")[1].split("/")[0];
  const getProject = async () =>
    (await (await page.request.get(projectPath)).json()).project;
  const original = await getProject();
  const live = await context.newPage();
  await live.goto(url);
  const published = live.frameLocator("#published-app");
  await expect(published.locator("h1 em")).toHaveText("bersama.");
  await expect(button(page, "Visual edit")).toHaveCount(0);
  const canvas = page.locator('iframe[title="Application preview"]');
  const frame = page.frameLocator('iframe[title="Application preview"]');
  const inspector = page.getByRole("dialog", { name: "Visual inspector" });
  await expect(inspector).toHaveCount(0);
  // Navigation and form fields work on the same canvas before the first edit.
  await frame.locator(".hero .button").click();
  await frame.getByLabel("Nama", { exact: true }).fill("Draf pelajar");
  const initialFrame = await canvas.elementHandle();
  await editElement(frame, frame.locator("h1 em"));
  await button(inspector, "Close editor").click();
  expect(
    await canvas.evaluate(
      (current, initial) => current === initial,
      initialFrame,
    ),
  ).toBe(true);
  await expect(frame.getByLabel("Nama", { exact: true })).toHaveValue(
    "Draf pelajar",
  );
  await frame.locator("nav a").first().click();
  await expect(frame.locator("#utama h1 em")).toBeVisible();
  const fullSize = await canvas.boundingBox();
  if (info.project.name === "Chrome") {
    await frame.locator("#utama h1 em").hover();
    await expect(pencil(frame)).toBeVisible();
    await canvas.screenshot({ path: "docs/screenshots/visual-pencil.png" });
  }
  await editElement(frame, frame.locator("#utama h1 em"));
  const editingSize = await canvas.boundingBox();
  expect(Math.abs(editingSize.height - fullSize.height)).toBeLessThan(2);
  expect(Math.abs(editingSize.width - fullSize.width)).toBeLessThan(2);
  const text = inspector.getByRole("textbox", {
    name: "Text content",
    exact: true,
  });
  await expect(text).toHaveValue("bersama.");
  if (info.project.name === "Chrome") {
    await expect(
      page.getByText("Template imported.", { exact: true }),
    ).toBeHidden();
    await page.screenshot({ path: "docs/screenshots/visual-editor.png" });
  }
  await text.fill("di Merlimau.");
  await button(inspector, "Apply").click();
  await expect(frame.locator("#utama h1 em")).toHaveText("di Merlimau.");
  await expect(frame.locator("#utama h1 br")).toHaveCount(1);
  await button(page, "Undo visual change").click();
  await expect(frame.locator("#utama h1 em")).toHaveText("bersama.");
  await editElement(frame, frame.locator("#utama h1 em"));
  const inlineText = frame.getByRole("textbox", {
    name: "Edit text in preview",
    exact: true,
  });
  await inlineText.fill("di Merlimau.");
  await inlineText.press("Enter");
  await expect(inspector).toHaveCount(0);
  await expect(frame.locator("#utama h1 em")).toHaveText("di Merlimau.");
  await editElement(frame, frame.locator("#utama h1 em"));
  await editorTab(inspector, "Image").click();
  const image = await readFile("public/brand/icon.png");
  await inspector
    .getByLabel("Upload image")
    .setInputFiles({
      name: "merlimau-cover-test.png",
      mimeType: "image/png",
      buffer: image,
    });
  await button(inspector, "Apply").click();
  await expect
    .poll(() =>
      frame
        .locator("#utama")
        .evaluate((node) => getComputedStyle(node).backgroundImage),
    )
    .toContain("data:image/png");
  await expect
    .poll(() =>
      frame
        .locator("#utama")
        .evaluate((node) => getComputedStyle(node).backgroundImage),
    )
    .toContain("linear-gradient");
  const afterUpload = await getProject();
  expect(afterUpload.files["index.html"]).toBe(original.files["index.html"]);
  expect(
    Object.keys(afterUpload.files).some(
      (path) => path.endsWith(".png") && !(path in original.files),
    ),
  ).toBe(true);
  await expect(frame.locator("#utama h1 em")).toHaveText("di Merlimau.");
  await editElement(frame, frame.locator("#langkah-seterusnya h2"));
  await editorTab(inspector, "Section").click();
  await frame
    .getByRole("button", { name: "Drag block" })
    .dragTo(frame.locator("#program"), { targetPosition: { x: 22, y: 16 } });
  await expect(frame.locator("main > section").nth(1)).toHaveAttribute(
    "id",
    "langkah-seterusnya",
  );
  const pagePicker = page.getByLabel("Preview page", { exact: true });
  await expect(pagePicker.locator("option", { hasText: "/pages/daftar" })).toHaveText("/pages/daftar");
  await pagePicker.selectOption("pages/daftar");
  await editElement(frame, frame.locator("h1 em"));
  await text.fill("kelas.");
  await button(inspector, "Apply").click();
  await expect(frame.locator("h1 em")).toHaveText("kelas.");
  await button(page, "Save").click();
  await expect
    .poll(async () => (await getProject()).files["pages/daftar.html"])
    .toContain("kelas.</em>");
  const saved = await getProject();
  expect(saved.files["index.html"]).toContain("di Merlimau.</em>");
  expect(saved.files["kelas.js"]).toBe(original.files["kelas.js"]);
  expect(
    Object.values(saved.files).some((src) =>
      src.includes("data:image/png;base64,"),
    ),
  ).toBe(false);
  await live.reload();
  await expect(published.locator("h1 em")).toHaveText("bersama.");
  await page.reload();
  await expect(pagePicker).toHaveValue("pages/daftar");
  await pagePicker.selectOption("");
  await expect(frame.locator("#utama h1 em")).toHaveText("di Merlimau.");
  await button(page, "Deploy").click();
  await button(deploy, "Deploy latest revision").click();
  await expect(
    deploy.getByText(new RegExp("Published revision\\s+" + saved.revision)),
  ).toBeVisible();
  await live.reload();
  await expect(published.locator("#utama h1 em")).toHaveText("di Merlimau.");
  await expect(published.locator("#bm-visual-tools")).toHaveCount(0);
  await published.locator("#utama h1 em").hover();
  await expect(pencil(published)).toHaveCount(0);
  await expect(published.locator("main > section").nth(1)).toHaveAttribute(
    "id",
    "langkah-seterusnya",
  );
  await expect
    .poll(() =>
      published
        .locator("#utama")
        .evaluate((node) => getComputedStyle(node).backgroundImage),
    )
    .toContain("data:image/png");
  await published.locator(".hero .button").click();
  await expect(published.locator("h1 em")).toHaveText("kelas.");
  await published.getByLabel("Nama", { exact: true }).fill("Murid contoh");
  await published
    .getByLabel("E-mel", { exact: true })
    .fill("murid@example.test");
  await published
    .getByLabel("Apakah yang anda ingin pelajari?")
    .fill("Asas bacaan.");
  await button(published, "Hantar minat").click();
  await expect(published.getByRole("status")).toContainText(
    "Minat anda telah direkodkan.",
  );
  const response = await page.request.get(projectPath + "/package");
  expect(response.ok()).toBeTruthy();
  const entries = unzipSync(await response.body());
  expect(strFromU8(entries["source/index.html"])).toBe(
    saved.files["index.html"],
  );
  const uploaded = Object.keys(saved.files).find(
    (path) => path.endsWith(".png") && !(path in original.files),
  );
  expect(Buffer.from(entries["source/" + uploaded])).toEqual(image);
});

test("A membership hero photograph can be edited from its title beneath the decorative overlay", async ({
  page,
}) => {
  await page.goto("/?lang=en#/templates");
  await button(page, "Use template Membership portal").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Project name").fill("Merlimau membership");
  await form.getByLabel("Deploy this project when created").uncheck();
  await button(form, "Open builder").click();
  const frame = page.frameLocator('iframe[title="Application preview"]');
  const inspector = page.getByRole("dialog", { name: "Visual inspector" });
  await editElement(frame, frame.locator(".club-hero h1 em"));
  await editorTab(inspector, "Image").click();
  const description = inspector.getByRole("textbox", {
    name: "Image description",
  });
  const originalAlt = await description.inputValue();
  const overlay = () =>
    frame
      .locator(".club-hero")
      .evaluate((node) => getComputedStyle(node, "::before").backgroundImage);
  const originalOverlay = await overlay();
  expect(originalOverlay).toContain("linear-gradient");
  await description.fill("Pelajar mengaji bersama guru di Merlimau");
  const image = await readFile("public/brand/icon.png");
  await inspector
    .getByLabel("Upload image")
    .setInputFiles({
      name: "kelas-merlimau.png",
      mimeType: "image/png",
      buffer: image,
    });
  await expect(
    inspector.getByRole("combobox", { name: "Project image" }),
  ).toHaveValue(/assets\/uploads\//);
  await button(inspector, "Apply").click();
  await expect(inspector).toHaveCount(0);
  await expect(button(page, "Undo visual change")).toBeEnabled();
  const heroPhoto = frame.locator(".club-hero > img");
  await expect(heroPhoto).toHaveAttribute(
    "alt",
    "Pelajar mengaji bersama guru di Merlimau",
  );
  await expect(heroPhoto).toHaveAttribute("src", /^data:image\/png/);
  expect(await overlay()).toBe(originalOverlay);
  await button(page, "Undo visual change").click();
  await expect(heroPhoto).toHaveAttribute("alt", originalAlt);
  await expect(heroPhoto).toHaveAttribute("src", /^data:image\/webp/);
});
