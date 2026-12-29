import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";

const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const platform = "https://platform.buma-ai.com/?view=deployment";

async function open(page, baseURL, lang, guest = false) {
  const headers = { origin: baseURL, "x-studio-request": "1", "x-studio-language": lang };
  async function post(route, data) {
    const response = await page.request.post("/api/" + route, { headers, data });
    expect(response.ok()).toBe(true);
    return response.json();
  }
  await post("auth/guest", {});
  if (!guest) {
    const { handle } = await post("auth/buma-start", {});
    const provider = new URL(baseURL);
    provider.port = String(Number(provider.port) + 1);
    await page.request.post(provider.origin + "/studio-fixture/" + handle, {
      data: { email: crypto.randomUUID() + "@fixture.invalid", name: "Online fixture" },
    });
    await post("auth/buma-poll", { handle });
  }
  const { id } = await post("projects", { name: "Rona", template: "shop" });
  const path = "/api/projects/" + id;
  const { user, onlineDeployment } = await (await page.request.get("/api/overview")).json();
  expect(onlineDeployment).toBe(false);
  // Supply only the desktop capability in the isolated renderer. Intercept the
  // local API before submitting a fixture code, with no external service calls.
  await page.route("**/api/overview", async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), onlineDeployment: true } });
  });
  const uploads = [], external = [];
  await page.route("https://**/*", route => {
    external.push(route.request().url());
    return route.abort();
  });
  await page.route("**" + path + "/online-deployment", route => {
    const body = route.request().postDataJSON();
    uploads.push(body);
    if (body.subdomain === "taken")
      return route.fulfill({ status: 409, json: { error: "This address is taken. Choose a different subdomain." } });
    return route.fulfill({ json: {
      id: "fixture", url: "https://" + body.subdomain + ".haxlabs.cloud",
      status: lang === "en" ? "queued" : "live",
      mode: body.mode, revision: body.revision, subdomain: body.subdomain,
    } });
  });
  await page.goto("/?lang=" + lang + "#/project/" + id + "/deploy");
  const dialog = page.getByRole("dialog");
  await button(dialog, lang === "en" ? "Online" : "Dalam talian").click();
  return { id, user, dialog, uploads, external };
}

for (const lang of ["en", "ms"]) {
  test("Desktop online deploy reviews the address and saved revision in " + lang, async ({ page, baseURL }) => {
    const ms = lang === "ms";
    await page.setViewportSize(ms ? { width: 390, height: 844 } : { width: 1280, height: 850 });
    if (ms) await page.addInitScript(() => localStorage.setItem("studio-theme", "dark"));
    const { dialog, uploads, external, user } = await open(page, baseURL, lang);
    const review = button(dialog, ms ? "Semak penerbitan" : "Review deployment");
    const confirm = button(dialog, ms ? "Sahkan dan terbitkan" : "Confirm and deploy");
    const address = dialog.getByLabel(ms ? "Alamat awam" : "Public address");
    const code = dialog.getByLabel(ms ? "Kod muat naik sekali guna" : "One-time upload code");
    await expect(dialog.getByRole("radio", { name: "Serverless" })).toBeChecked();
    await expect(dialog.getByText(/Supabase Postgres/)).toBeVisible();
    await expect(dialog.getByText(ms ? /pangkalan data PostgreSQL khusus/ : /private PostgreSQL database/)).toBeVisible();
    if (!ms) await dialog.getByRole("radio", { name: "Docker" }).check();
    await address.fill("bad.name");
    await expect(review).toBeDisabled();
    await address.fill("taken");
    await review.click();
    await expect(dialog.getByRole("link")).toHaveAttribute("href", platform);
    await expect(dialog.getByText((ms ? "Versi tersimpan" : "Saved revision") + " 1")).toBeVisible();
    await expect(code).toHaveAttribute("type", "password");
    await expect(dialog.getByText(ms ? /Supabase Postgres dikongsi/ : /private PostgreSQL database/)).toBeVisible();
    expect(uploads).toHaveLength(0);
    const secret = randomBytes(32).toString("base64url");
    await code.fill(secret);
    await confirm.click();
    await expect(dialog.getByRole("alert")).toContainText(ms ? "Alamat ini sudah digunakan." : "This address is taken.");
    await expect(code).toHaveValue("");
    await button(dialog, ms ? "Kembali" : "Back").click();
    await address.fill("Kedai-Rona");
    await expect(address).toHaveValue("kedai-rona");
    await review.click();
    await expect(code).toHaveValue("");
    await expect(dialog.getByText("kedai-rona.haxlabs.cloud")).toBeVisible();
    await code.fill(secret);
    await confirm.click();
    await expect(dialog.getByRole("status")).toContainText(ms ? "Aplikasi anda sudah dalam talian" : "Deployment queued");
    expect(uploads).toHaveLength(2);
    expect(uploads.at(-1)).toEqual({
      accountId: user.id, confirmed: true, revision: 1, subdomain: "kedai-rona",
      mode: ms ? "serverless" : "docker", code: secret,
    });
    expect(external).toHaveLength(0);
    await expect(dialog.locator('a[href="https://kedai-rona.haxlabs.cloud"]')).toHaveCount(ms ? 1 : 0);
    await expect(dialog.locator('a[href="' + platform + '"]')).toHaveCount(1);
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, location.href]))).not.toContain(secret);
    await button(dialog, ms ? "Penerbitan" : "Deployment").click();
    await expect(dialog.locator('a[download]')).toBeVisible();
  });
}

test("Guests can publish locally while online deployment requires sign in", async ({ page, baseURL }) => {
  const { dialog, uploads } = await open(page, baseURL, "en", true);
  await expect(button(dialog, "Sign in")).toBeVisible();
  await expect(dialog.locator("input")).toHaveCount(0);
  await button(dialog, "Deployment").click();
  await button(dialog, "Deploy project").click();
  await expect(dialog.getByText("Application URL")).toBeVisible();
  expect(uploads).toHaveLength(0);
});

test("Unsaved code must be saved explicitly before review", async ({ page, baseURL }) => {
  const { id, dialog, uploads } = await open(page, baseURL, "en");
  await button(dialog, "Close").click();
  await button(page, "Code").click();
  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("Control+Home");
  await page.keyboard.insertText("<!-- Unsaved -->");
  await button(page, "Deploy").click();
  await button(dialog, "Online").click();
  await expect(dialog.getByText("Save your project before deploying.")).toBeVisible();
  await expect(dialog.locator("input")).toHaveCount(0);
  await button(dialog, "Save changes").click();
  await dialog.getByLabel("Public address").fill("kedai");
  await button(dialog, "Review deployment").click();
  await expect(dialog.getByText("Saved revision 2")).toBeVisible();
  expect((await (await page.request.get("/api/projects/" + id)).json()).project.revision).toBe(2);
  expect(uploads).toHaveLength(0);
});
