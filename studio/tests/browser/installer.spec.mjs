import { expect, test } from "@playwright/test";
import { copyFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

async function openInstaller(page, info, filename = "index.html") {
  const index = info.outputPath(filename);
  const update = (step, url = "") =>
    writeFile(
      info.outputPath("status.css"),
      `:root{--stage:${step};--studio:"${url}"}`,
    );
  await copyFile("scripts/buma-setup.html", index);
  await copyFile("scripts/buma.png", info.outputPath("buma.png"));
  await update("docker");
  await page.goto(pathToFileURL(index).href);
  await expect(page.locator("li.active")).toContainText("Docker");
  await expect(page.locator("aside img")).toHaveJSProperty("complete", true);
  expect(
    await page.locator("aside img").evaluate((el) => el.naturalWidth),
  ).toBeGreaterThan(0);
  return update;
}

test("Buma follows the installer and opens the ready local Studio", async ({
  page,
  baseURL,
}, info) => {
  const update = await openInstaller(page, info);
  await page.getByRole("button", { name: "English" }).click();
  await update("build");
  await expect(page.locator("li.active")).toContainText("Build");
  await update("health");
  await expect(page.locator("li.active")).toContainText("connection");
  await update("ready", baseURL + "/");
  await expect(page.locator("#open")).toHaveAttribute("href", baseURL + "/");
  await expect(page.locator("li.done")).toHaveCount(4);
  await page.waitForURL(baseURL + "/", { waitUntil: "commit" });
});

test("Desktop launch opens a healthy Studio and explains startup failures", async ({
  page,
  baseURL,
}, info) => {
  let update = await openInstaller(page, info, "launch.html");
  await expect(page.locator("#title")).toHaveText("Buma sedang membuka Studio");
  await update("failed");
  await expect(page.locator("body")).toHaveClass("failed");
  await expect(page.locator("#tip")).toContainText("start");
  await page.goto("about:blank");
  update = await openInstaller(page, info, "launch.html");
  await update("ready", baseURL + "/");
  await page.waitForURL(baseURL + "/", { waitUntil: "commit" });
});

test("Buma ignores remote redirects and shows a stopped installation", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const update = await openInstaller(page, info);
  await update("ready", "https://example.invalid/");
  // Allow a full file polling interval for the rejected status.
  await expect(page.locator("#open")).toBeHidden();
  await page.waitForTimeout(1200);
  await expect(page.locator("#open")).not.toHaveAttribute("href");
  await update("failed");
  await expect(page.locator("body")).toHaveClass("failed");
  await expect(page.locator("#title")).toHaveText("Semak terminal anda");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
