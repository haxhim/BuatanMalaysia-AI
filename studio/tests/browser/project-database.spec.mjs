import { expect, test } from "@playwright/test";

const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
async function createProject(page, template, name, deploy = false) {
  await page.goto("/?lang=en#/templates");
  await button(page, "Use template " + template).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Project name").fill(name);
  await form.getByLabel("Deploy this project when created").setChecked(deploy);
  await button(form, "Open builder").click();
  await expect(page).toHaveURL(/#\/project\//);
  if (deploy)
    await button(
      page.getByRole("dialog", { name: "Deploy app" }),
      "Close",
    ).click();
  return new URL(page.url()).hash.split("/")[2];
}

test("The workspace manages real membership logins in the selected database", async ({
  page,
  context,
}) => {
  await createProject(
    page,
    "Membership portal",
    "Temporary membership accounts",
    true,
  );
  await button(page, "Project navigation").click();
  await button(page, "Project database").click();
  const panel = page.getByRole("main", { name: "Project database" }),
    dialog = page.getByRole("dialog");
  await expect(panel.getByLabel("Database environment")).toHaveValue("live");
  const preset = panel.getByRole("region", {
    name: "Preset login",
    exact: true,
  });
  const login = await preset
    .getByRole("link", { name: "Open app login" })
    .getAttribute("href");
  await button(preset, "Reveal preset password").click();
  await button(dialog, "Reveal preset password").click();
  const details = page.getByRole("dialog", { name: "App sign-in details" });
  const email = await details.getByLabel("Email", { exact: true }).inputValue();
  const password = await details.getByLabel("Generated password").inputValue();
  await button(details, "Done").click();
  const visitor = await context.newPage();
  await visitor.goto(login);
  const frame = visitor.frameLocator("#published-app");
  await frame.locator('input[name="email"]').fill(email);
  await frame.locator('input[name="password"]').fill(password);
  await frame.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(visitor).toHaveURL(/\/pages\/dashboard$/);
  await visitor.close();

  const sections = panel.getByRole("navigation", { name: "Database sections" });
  await sections.getByRole("button", { name: /^App users/ }).click();
  await button(panel, "Structure").click();
  await expect(
    panel.getByRole("row", { name: /password.*Write only/i }),
  ).toBeVisible();
  await button(panel, "Rows").click();
  await button(panel, "Create app user").click();
  await dialog.getByLabel("Name", { exact: true }).fill("QA member");
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("member-db@example.invalid");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("temporary-account-pass");
  await dialog.getByLabel("Confirm password").fill("temporary-mismatch");
  await button(dialog, "Create app user").click();
  await expect(dialog.getByRole("alert")).toContainText(
    "The passwords do not match.",
  );
  await dialog.getByLabel("Confirm password").fill("temporary-account-pass");
  await button(dialog, "Create app user").click();
  await button(panel, "View row · QA member").click();
  await button(dialog, "Edit app user").click();
  await dialog.getByLabel("Name", { exact: true }).fill("QA updated member");
  await button(dialog, "Save changes").click();
  await button(panel, "View row · QA updated member").click();
  await button(dialog, "Set password").click();
  await dialog.getByLabel("New password").fill("temporary-changed-pass");
  await dialog.getByLabel("Confirm password").fill("temporary-changed-pass");
  await button(dialog, "Set password").click();
  await button(panel, "View row · QA updated member").click();
  await button(dialog, "Generate password").click();
  await button(dialog, "Generate password").click();
  await expect(details.getByLabel("Generated password")).not.toHaveValue("");
  await button(details, "Done").click();
  await panel.getByLabel("Database environment").selectOption("preview");
  await expect(panel.getByLabel("Database environment")).toHaveValue("preview");
  await expect(button(panel, "View row · QA updated member")).toHaveCount(0);
  await panel.getByLabel("Database environment").selectOption("live");
  await button(panel, "View row · QA updated member").click();
  await button(dialog, "Delete app user").click();
  await button(dialog, "Delete app user").click();
  await expect(dialog).toHaveCount(0);
  await expect(button(panel, "View row · QA updated member")).toHaveCount(0);
});

test("Database pagination and editable enquiries work in the Malay mobile workspace", async ({
  page,
}) => {
  const pid = await createProject(
    page,
    "Corporate website",
    "Temporary table browser",
  );
  const origin = new URL(page.url()).origin;
  for (let index = 1; index <= 21; index++) {
    const response = await page.request.post(
      "/api/projects/" + pid + "/runtime",
      {
        headers: { "x-studio-request": "1", origin },
        data: {
          action: "enquiry",
          payload: {
            name: "Row " + index,
            email: "rows@example.invalid",
            topic: "QA",
            message: "Sample enquiry",
          },
        },
      },
    );
    expect(response.ok()).toBe(true);
  }
  await button(page, "Bahasa Melayu").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Pangkalan data").click();
  const panel = page.getByRole("main", { name: "Pangkalan data projek" }),
    dialog = page.getByRole("dialog");
  const tables = panel.getByRole("complementary", {
    name: "Jadual pangkalan data",
  });
  await tables.getByRole("button", { name: /^Pertanyaan/ }).click();
  await expect(panel.getByText("1–20 daripada 21 baris")).toBeVisible();
  await button(panel, "Seterusnya").click();
  await expect(panel.getByText("21–21 daripada 21 baris")).toBeVisible();
  await panel.getByRole("button", { name: /^Lihat baris · / }).click();
  await button(dialog, "Sunting baris").click();
  await dialog
    .getByLabel("Mesej", { exact: true })
    .fill("Pertanyaan yang dikemas kini.");
  await button(dialog, "Simpan perubahan").click();
  await panel.getByRole("button", { name: /^Lihat baris · / }).click();
  await expect(
    dialog.getByText("Pertanyaan yang dikemas kini.", { exact: true }),
  ).toBeVisible();
  await button(dialog, "Padam baris").click();
  await button(dialog, "Padam baris").click();
  await expect(dialog).toHaveCount(0);
  await expect(panel.getByText("1–20 daripada 20 baris")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
