import { expect, test } from "@playwright/test";

test("Typed project fields round-trip through the database editor in both interface languages", async ({
  page,
  baseURL,
}) => {
  const headers = { origin: baseURL, "x-studio-request": "1" };
  expect(
    (await page.request.post("/api/auth/guest", { headers, data: {} })).ok(),
  ).toBe(true);
  const create = await page.request.post("/api/projects", {
    headers,
    data: { name: "Classes", template: "blank", deploy: false },
  });
  expect(create.status()).toBe(201);
  const { id } = await create.json(),
    route = "/api/projects/" + id;
  const { project } = await (await page.request.get(route)).json();
  const fields = {
    title: { type: "text", label: "Class title", required: true },
    day: { type: "date", label: "Class day", required: true },
    starts: { type: "datetime", label: "Start time" },
    first: { type: "boolean", label: "First visit", required: true },
    fee: { type: "number", label: "Fee" },
    seats: { type: "integer", label: "Seats", required: true },
    status: {
      type: "enum",
      label: "Registration",
      choices: ["Open", "Closed"],
    },
  };
  const schema = {
    version: 1,
    tables: {
      sessions: { access: "members", label: "Class sessions", fields },
    },
  };
  const saved = await page.request.patch(route, {
    headers,
    data: {
      files: {
        ...project.files,
        "database/schema.json": JSON.stringify(schema),
      },
      revision: project.revision,
    },
  });
  expect(saved.ok()).toBe(true);
  await page.goto("/?lang=en#/project/" + id);
  await page
    .getByRole("button", { name: "Project navigation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Project database", exact: true })
    .click();
  const button = (scope, name) =>
      scope.getByRole("button", { name, exact: true }),
    panel = page.getByRole("main", { name: "Project database" });
  await expect(
    panel.getByRole("heading", { name: "Class sessions" }),
  ).toBeVisible();
  await button(panel, "Structure").click();
  await expect(
    panel.getByRole("row", { name: /Class day day Date Yes Editable/ }),
  ).toBeVisible();
  await expect(
    panel.getByRole("row", {
      name: /Registration status Choice.*Open, Closed.*No/,
    }),
  ).toBeVisible();
  await button(panel, "Rows").click();
  await button(panel, "Add row").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Class title").fill("Batik atelier");
  await dialog.getByLabel("Class day").fill("2028-02-29");
  await dialog.getByLabel("Start time").fill("2028-02-29T14:35");
  await dialog.getByLabel("First visit").selectOption("false");
  await dialog.getByLabel("Fee").fill("12.75");
  await dialog.getByLabel("Seats").fill("2");
  await dialog.getByLabel("Registration").selectOption("Open");
  await button(dialog, "Add row").click();
  await expect(dialog).toHaveCount(0);
  const source = async () =>
    (
      await (
        await page.request.get(route + "/database/table.sessions?stage=preview")
      ).json()
    ).rows[0];
  const original = await source();
  expect(original).toMatchObject({
    fee: 12.75,
    seats: 2,
    first: false,
    day: "2028-02-29",
    status: "Open",
    version: 1,
  });
  expect(original.starts).toBe(
    await page.evaluate(() => new Date("2028-02-29T14:35").toISOString()),
  );
  await button(panel, "View row · Batik atelier").click();
  await button(dialog, "Edit row").click();
  await expect(dialog.getByLabel("Start time")).toHaveValue("2028-02-29T14:35");
  await dialog.getByLabel("Fee").fill("");
  await dialog.getByLabel("Registration").selectOption("");
  await button(dialog, "Save changes").click();
  await expect(dialog).toHaveCount(0);
  expect(await source()).toMatchObject({
    fee: null,
    status: null,
    starts: original.starts,
    version: 2,
  });
  await button(page, "Bahasa Melayu").click();
  const ms = page.getByRole("main", { name: "Pangkalan data projek" });
  await button(ms, "Struktur").click();
  await expect(ms.getByRole("columnheader", { name: "Wajib" })).toBeVisible();
  await expect(
    ms.getByRole("row", { name: /Class day day Tarikh Ya/ }),
  ).toBeVisible();
  await button(ms, "Baris").click();
  await button(ms, "Lihat baris · Batik atelier").click();
  await button(dialog, "Padam baris").click();
  await button(dialog, "Padam baris").click();
  await expect(ms.getByText("Belum ada baris untuk dipaparkan")).toBeVisible();
});
