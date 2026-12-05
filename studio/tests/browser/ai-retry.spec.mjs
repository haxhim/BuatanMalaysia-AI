import { test, expect } from "@playwright/test";

test("A limited AI edit explains token usage and can update a membership preview after review", async ({
  page,
  baseURL,
}, info) => {
  async function post(path, data) {
    const res = await page.request.post("/api/" + path, {
      headers: {
        origin: baseURL,
        "x-studio-request": "1",
        "x-studio-language": "en",
      },
      data,
    });
    expect(res.ok()).toBeTruthy();
    return res.json();
  }
  await post("auth/guest", {});
  await post("connections", {
    kind: "custom",
    endpoint: info.project.metadata.providerURL,
    apiKey: "fixture-key",
    model: "fixture-limited-editor",
  });
  const { id } = await post("projects", {
    name: "Membership " + info.project.name,
    template: "membership",
    deploy: false,
  });
  await page.goto("/?lang=en#/project/" + id);
  const preview = page.frameLocator('iframe[title="Application preview"]');
  const oldBrand = preview.getByText("Ruang Reka", { exact: true }).first();
  await expect(oldBrand).toBeVisible();
  await page
    .getByLabel("Project instruction")
    .fill("Adapt the membership portal for Kelas Mengaji Merlimau.");
  let resume;
  const paused = new Promise((resolve) => {
    resume = resolve;
  });
  await page.route(
    "**/runs/*/execute",
    async (route) => {
      await paused;
      await route.continue();
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Send instruction" }).click();
  const robot = page.locator(".thinking-robot");
  try {
    await expect(robot).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(robot.locator(".robot-head")).toHaveCSS(
      "animation-name",
      "none",
    );
  } finally {
    resume();
  }
  await expect(
    page.getByText(/reached the response length limit/),
  ).toBeVisible();
  await expect(robot).toHaveCount(0);
  await page.locator("summary").filter({ hasText: "Failed" }).click();
  await expect(
    page.getByText("Provider-reported tokens · 28,021"),
  ).toBeVisible();
  await expect(oldBrand).toBeVisible();
  await page.getByRole("button", { name: "Retry instruction" }).click();
  const apply = page.getByRole("button", { name: "Apply changes" });
  await expect(apply).toBeVisible();
  await expect(oldBrand).toBeVisible();
  await apply.click();
  await expect(
    preview.getByText("Kelas Mengaji Merlimau", { exact: true }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(
    preview.getByText("Kelas Mengaji Merlimau", { exact: true }).first(),
  ).toBeVisible();
});
