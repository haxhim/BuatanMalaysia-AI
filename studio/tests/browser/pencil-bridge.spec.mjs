import { expect, test } from "@playwright/test";

test("The pencil requires a user gesture and commits the authored text including deliberate line breaks", async ({
  page,
  baseURL,
}) => {
  const headers = { origin: baseURL, "x-studio-request": "1" };
  expect(
    (await page.request.post("/api/auth/guest", { headers, data: {} })).ok(),
  ).toBe(true);
  const created = await page.request.post("/api/projects", {
    headers,
    data: {
      name: "Pencil source boundaries",
      template: "blank",
      deploy: false,
    },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json(),
    route = "/api/projects/" + id;
  const { project } = await (await page.request.get(route)).json();
  const source =
    '<!doctype html><html><body><main><h1>Teks <em>asal.</em></h1><form><label>Nama <input name="name"></label></form></main></body></html>';
  const saved = await page.request.patch(route, {
    headers,
    data: {
      files: { ...project.files, "index.html": source },
      revision: project.revision,
    },
  });
  expect(saved.ok()).toBe(true);
  await page.goto("/?lang=en#/project/" + id);
  const frame = page.frameLocator('iframe[title="Application preview"]');
  const pen = frame.getByRole("button", { name: "Edit element", exact: true });
  await expect(frame.locator("#bm-visual-tools")).toBeAttached();
  await expect(async () => {
    await page.mouse.move(1, 1);
    await frame.locator("h1 em").hover();
    await expect(pen).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 8000 });
  await pen.evaluate((el) => el.click());
  const inspector = page.getByRole("dialog", { name: "Visual inspector" });
  await expect(inspector).toHaveCount(0);
  await pen.click();
  await expect(inspector).toBeVisible();
  const inline = frame.getByRole("textbox", {
    name: "Edit text in preview",
    exact: true,
  });
  await inline.fill("  pagi\nmalam  \n");
  await inline.evaluate((el) =>
    el.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    ),
  );
  await expect(inspector).toBeVisible();
  await inline.press("Enter");
  await expect(inspector).toHaveCount(0);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(route)).json()).project.files[
          "index.html"
        ],
    )
    .toBe(source.replace("asal.", "  pagi\nmalam  \n"));
});
