import { test, expect } from "@playwright/test";

test("Account settings keeps installation controls locked and confirms workspace deactivation separately", async ({
  page,
  baseURL,
}) => {
  const post = (route, data) =>
    page.request.post("/api/" + route, {
      headers: { origin: baseURL, "x-studio-request": "1" },
      data,
    });
  expect((await post("auth/guest", {})).ok()).toBeTruthy();
  const created = await post("projects", {
    template: "blank",
    name: "Temporary system controls app",
    deploy: true,
  });
  expect(created.ok()).toBeTruthy();
  const { id } = await created.json();
  const { deployment } = await (
    await page.request.get("/api/projects/" + id + "/deployment")
  ).json();
  await page.goto("/?lang=en#/settings");
  const card = page.getByRole("region", { name: "System settings" });
  await expect(
    card.getByText("Active deployments in your workspace"),
  ).toContainText("1");
  await card.getByRole("button", { name: "Unlock host controls" }).click();
  const unlock = page.getByRole("dialog", { name: "Unlock host controls" });
  await expect(
    unlock.getByText("npm run --silent system:code", { exact: true }),
  ).toBeVisible();
  await unlock.getByLabel("Host control code").fill("invalid");
  await unlock.getByRole("button", { name: "Unlock controls" }).click();
  await expect(unlock.getByRole("alert")).toBeVisible();
  await unlock.getByRole("button", { name: "Close" }).click();
  await expect(
    card.getByRole("button", { name: "Deactivate all apps" }),
  ).toHaveCount(0);
  await card.getByRole("button", { name: "Deactivate my apps" }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect((await page.request.get(deployment.path)).status()).toBe(200);
  await card.getByRole("button", { name: "Deactivate my apps" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Deactivate my apps" })
    .click();
  await expect(card.getByText("Apps deactivated · 1", { exact: true })).toBeVisible();
  expect((await page.request.get(deployment.path)).status()).toBe(404);
  await page.getByRole("button", { name: "Bahasa Melayu" }).click();
  await expect(
    page.getByRole("heading", { name: "Tetapan sistem" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Nyahaktifkan aplikasi saya" }),
  ).toBeDisabled();
});
