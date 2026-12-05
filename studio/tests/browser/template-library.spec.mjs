import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

test("A Malay template imports, exports and opens as an editable project", async ({
  page,
}, info) => {
  await page.goto("/?lang=ms#/templates");
  const button = (scope, name) =>
    scope.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  const title = "Bengkel seni";
  const html =
    '<!doctype html><html lang="ms"><head><meta charset="utf-8"><title>Bengkel seni</title><link rel="stylesheet" href="assets/reka.css"></head><body><main><h1>Bengkel seni</h1></main></body></html>';
  const css = "h1 { color: #194432; }\n";
  const files = {
    "projek/index.html": strToU8(html),
    "projek/assets/reka.css": strToU8(css),
  };

  async function submitZip(name, bytes) {
    await dialog.getByLabel("Fail ZIP templat").setInputFiles({
      name,
      mimeType: "application/zip",
      buffer: Buffer.from(bytes),
    });
    await button(dialog, "Import templat").click();
  }

  await button(page, "Import templat").click();
  await submitZip("rosak.zip", strToU8("arkib tidak lengkap"));
  await expect(dialog.getByRole("alert")).toContainText(
    "Pilih satu fail ZIP yang lengkap",
  );
  await submitZip("bengkel.zip", zipSync(files));
  await expect(page).toHaveURL(/#\/templates\/mine$/);
  const saved = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  await expect(saved).toBeVisible();

  const downloading = page.waitForEvent("download");
  await button(saved, "Eksport templat").click();
  const download = await downloading;
  const path = info.outputPath("bengkel-template.zip");
  await download.saveAs(path);
  const bytes = await readFile(path);
  const entries = unzipSync(bytes);
  expect(strFromU8(entries["source/index.html"])).toBe(html);
  expect(strFromU8(entries["source/assets/reka.css"])).toBe(css);
  expect(strFromU8(entries["database/starter.sqlite"].subarray(0, 15))).toBe(
    "SQLite format 3",
  );
  expect(entries["Dockerfile"].length).toBeGreaterThan(0);
  expect(entries["compose.yaml"].length).toBeGreaterThan(0);

  await button(page, "Import templat").click();
  await dialog.getByLabel("Nama templat (pilihan)").fill("Salinan bengkel");
  await submitZip(download.suggestedFilename(), bytes);
  await button(page, "Gunakan templat Salinan bengkel").click();
  await dialog.getByLabel("Nama projek").fill("Bengkel saya");
  await button(dialog, "Buka pembina").click();
  await expect(page).toHaveURL(/#\/project\//);
  await expect(
    page.frameLocator("iframe").getByRole("heading", { name: title }),
  ).toBeVisible();

  await page.goto("/#/projects");
  await button(page, "Tindakan projek · Bengkel saya").click();
  await button(dialog, "Simpan sebagai templat").click();
  await dialog.getByLabel("Nama templat").fill("Bengkel susulan");
  await button(dialog, "Simpan sebagai templat").click();
  await expect(
    page.getByRole("heading", { name: "Bengkel susulan" }),
  ).toBeVisible();
});
