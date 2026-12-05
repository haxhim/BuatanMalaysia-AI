import { test, expect } from "@playwright/test";

test("The template catalog, Deploy panel and corporate contact inbox work end to end", async ({
  page,
  context,
}, info) => {
  await page.goto("/#/templates");
  const main = page.getByRole("main");
  await expect(
    main.getByRole("button", { name: /^Use template / }),
  ).toHaveCount(6);
  for (const label of [
    "Blank project",
    "Membership portal",
    "Corporate website",
    "Sales landing page",
    "E-commerce store",
    "System (SaaS)",
  ])
    await expect(
      main.getByRole("button", { name: "Use template " + label, exact: true }),
    ).toBeVisible();
  if (info.project.name === "Chrome")
    await page.screenshot({
      path: "docs/screenshots/templates.png",
      fullPage: true,
    });
  await main
    .getByRole("button", {
      name: "Use template Corporate website",
      exact: true,
    })
    .click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Project name").fill("Merdeka Energy");
  await dialog.getByRole("button", { name: "Open builder" }).click();
  await page.getByRole("button", { name: "Deploy", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Deploy project", exact: true })
    .click();
  const link = dialog.getByRole("link", { name: "Open deployed app" });
  await expect(link).toBeVisible();
  if (info.project.name === "Chrome")
    await page.screenshot({
      path: "docs/screenshots/deploy.png",
      fullPage: true,
      style: '.deployment-link a {font-size: 0} .deployment-link a::after {content: "http://127.0.0.1:4173/apps/example/"; font-size: 14px}',
    });
  const url = await link.getAttribute("href");
  const live = await context.newPage();
  await live.goto(url);
  const frame = live.frameLocator("#published-app");
  await expect(
    frame.getByRole("heading", {
      name: "Energy systems for the places we share.",
    }),
  ).toBeVisible();
  await frame.locator('a[href="pages/contact.html"]').first().click();
  await expect(live).toHaveURL(/pages\/contact\.html$/);
  await frame.locator('input[name="name"]').fill("Aina");
  await frame.locator('input[name="email"]').fill("aina@example.test");
  await frame
    .locator('[name="message"]')
    .fill("Please quote a solar installation.");
  await frame.getByRole("button", { name: "Send enquiry" }).click();
  await expect(frame.locator("#response")).toContainText(/reference/i);
  await live.reload();
  await expect(
    frame.getByRole("button", { name: "Send enquiry" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Live data" }).click();
  await dialog.getByRole("button", { name: "Refresh", exact: true }).click();
  await dialog.getByText(/· Aina/).click();
  await expect(
    dialog.getByText("Please quote a solar installation."),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Deployment", exact: true }).click();
  await dialog.getByRole("button", { name: "Unpublish app" }).click();
  await dialog.getByRole("button", { name: "Unpublish app" }).click();
  await expect(dialog.getByText("Draft", { exact: true })).toBeVisible();
  expect((await live.goto(url)).status()).toBe(404);
});
