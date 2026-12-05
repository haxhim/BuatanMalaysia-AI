import { expect, test } from "@playwright/test";
const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });

test("Laras Studio separates admin and user workspaces and persists document edits", async ({
  page,
  browser,
}) => {
  await page.goto("/?lang=en#/templates");
  await button(page, "Use template System (SaaS)").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Project name").fill("Temporary Laras Studio");
  await form.getByLabel("Deploy this project when created").check();
  await button(form, "Open builder").click();
  await button(
    page.getByRole("dialog", { name: "Deploy app" }),
    "Close",
  ).click();
  await button(page, "Database").click();
  const panel = page.getByRole("main", { name: "Project database" });
  await expect(panel.getByLabel("Database environment")).toHaveValue("live");
  async function preset(role) {
    const card = panel.getByRole("region", {
      name: role + " · Preset login",
      exact: true,
    });
    const login = new URL(
      await card
        .getByRole("link", { name: "Open app login" })
        .getAttribute("href"),
      page.url(),
    ).href;
    await button(card, "Reveal preset password").click();
    await button(form, "Reveal preset password").click();
    const details = page.getByRole("dialog", { name: "App sign-in details" });
    const email = await details.getByLabel("Email").inputValue(),
      password = await details.getByLabel("Generated password").inputValue();
    await button(details, "Done").click();
    return { email, password, login };
  }
  const member = await preset("App user"),
    administrator = await preset("App administrator");
  const memberBrowser = await browser.newContext(),
    adminBrowser = await browser.newContext();
  try {
    async function login(context, account) {
      const tab = await context.newPage();
      await tab.goto(account.login);
      const frame = tab.frameLocator("#published-app");
      await frame.getByLabel("Email", { exact: true }).fill(account.email);
      await frame
        .getByLabel("Password", { exact: true })
        .fill(account.password);
      await button(frame, "Log in").click();
      return { tab, frame };
    }
    const { tab, frame } = await login(memberBrowser, member);
    await expect(tab).toHaveURL(/\/pages\/workspace$/);
    await expect(
      frame.getByText("You have not written a document yet.", { exact: true }),
    ).toBeVisible();
    await frame.getByRole("link", { name: "New document" }).click();
    await frame.getByLabel("Document title").fill("Catatan kedai kopi");
    await frame
      .getByLabel("Document text")
      .fill("Words saved from the private workspace.");
    await frame.getByLabel("Document status").selectOption("review");
    await button(frame, "Save document").click();
    await expect(tab).toHaveURL(/\/pages\/editor\?id=/);
    const docUrl = tab.url();
    await tab.reload();
    await expect(frame.getByLabel("Document text")).toHaveValue(
      "Words saved from the private workspace.",
    );
    await expect(frame.getByLabel("Document status")).toHaveValue("review");
    await expect(
      frame.getByRole("link", { name: "View Pro pass" }),
    ).toBeVisible();
    await frame.getByRole("link", { name: "View Pro pass" }).click();
    await expect(frame.getByText(/RM\s*49\.00/)).toBeVisible();
    await expect(button(frame, "Pay with CHIP")).toBeDisabled();
    await tab.goto(new URL("admin.html", member.login).href);
    await expect(frame.getByRole("alert")).toHaveText(
      "An app administrator account is required to view this page.",
    );
    await expect(frame.locator("#admin-content")).toBeHidden();
    const { tab: admin, frame: adminFrame } = await login(
      adminBrowser,
      administrator,
    );
    await expect(admin).toHaveURL(/\/pages\/admin$/);
    await expect(
      adminFrame.locator("#users").getByText(member.email, { exact: true }),
    ).toBeVisible();
    await expect(
      adminFrame
        .locator("#collections")
        .getByText("Documents", { exact: true }),
    ).toBeVisible();
    await admin.goto(docUrl);
    await expect(adminFrame.getByRole("alert")).toHaveText(
      "This document is unavailable in your workspace.",
    );
    await tab.goto(docUrl);
    await frame.getByLabel("Document text").fill("Updated and final.");
    await button(frame, "Save document").click();
    await expect(
      frame.getByText("Document saved.", { exact: true }),
    ).toBeVisible();
    await button(frame, "Delete document").click();
    await button(frame.getByRole("dialog"), "Delete document").click();
    await expect(tab).toHaveURL(/\/pages\/workspace$/);
    await expect(
      frame.getByText("You have not written a document yet.", { exact: true }),
    ).toBeVisible();
  } finally {
    await Promise.all([memberBrowser.close(), adminBrowser.close()]);
  }
});
