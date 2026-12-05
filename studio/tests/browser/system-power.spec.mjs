import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { issueSystemCode } from "../../scripts/installation-control.mjs";

const studioRoot = fileURLToPath(new URL("../../", import.meta.url));
const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });

// Every process and its database belong to this test, including the instance that actually exits.
async function launch(folder, processes, port = 0, target = "node") {
  const child = spawn(process.execPath, ["scripts/local-server.mjs"], {
    cwd: studioRoot,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      PUBLIC_ORIGIN: "",
      STUDIO_DATA_DIR: folder,
      STUDIO_DEPLOY_TARGET: target,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const exited = once(child, "exit");
  processes.push({ child, exited });
  let output = "";
  const origin = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", () =>
      reject(Error("The isolated Studio exited before startup.")),
    );
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
      const found =
        /BuatanMalaysia AI is running at (http:\/\/127\.0\.0\.1:\d+)\s/.exec(
          output,
        );
      if (found) resolve(found[1]);
    });
  });
  return { origin, exited };
}
test("Turn off Studio unlocks a zero-deployment host, confirms, shuts down and reconnects to its saved data", async ({
  page,
  browserName,
}) => {
  const scratch = await mkdtemp(path.join(tmpdir(), "buatan-power-browser-")),
    processes = [];
  try {
    const dockerCommands = browserName === "webkit";
    const { origin, exited } = await launch(
      scratch,
      processes,
      0,
      dockerCommands ? "docker" : "node",
    );
    const post = (route, data = {}) =>
      page.request.post(origin + "/api/" + route, {
        headers: { origin, "x-studio-request": "1" },
        data,
      });
    const get = (route) => page.request.get(origin + "/api/" + route);
    expect((await post("auth/guest")).status()).toBe(201);
    const { id } = await (
      await post("projects", {
        template: "blank",
        name: "Kept through restart",
        deploy: false,
      })
    ).json();
    await page.goto(origin + "/?lang=en#/settings");
    const card = page.getByRole("region", { name: "System settings" });
    const off = button(card, "Turn off Studio");
    await expect(off).toBeEnabled();
    await expect(button(card, "Deactivate my apps")).toBeDisabled();
    await off.click();
    const unlock = page.getByRole("dialog", {
      name: "Unlock to turn off Studio",
    });
    await expect(
      unlock.getByText(
        dockerCommands
          ? "docker compose exec studio npm run --silent system:code"
          : "npm run --silent system:code",
        { exact: true },
      ),
    ).toBeVisible();
    await button(unlock, "Cancel").click();
    expect((await (await get("system")).json()).operator).toBe(false);
    await off.click();
    const code = issueSystemCode(scratch);
    await unlock.getByLabel("Host control code").fill(code);
    await button(unlock, "Continue to confirmation").click();
    const confirm = page.getByRole("dialog", { name: "Turn off Studio" });
    await expect(confirm).toBeVisible();
    expect((await post("system/unlock", { code })).status()).toBe(403);
    await button(confirm, "Cancel").click();
    await expect(button(card, "Lock controls")).toBeEnabled();
    expect((await (await get("system")).json()).active).toBe(0);
    await off.click();
    await expect(confirm).toBeVisible();
    // Revoking this test's grant while confirmation is open simulates an expired operator session.
    expect((await post("system/lock")).ok()).toBe(true);
    await button(confirm, "Turn off Studio").click();
    await expect(unlock).toBeVisible();
    await expect(unlock.getByRole("alert")).toHaveText(
      "Host controls are locked. Get a new code to continue.",
    );
    await unlock.getByLabel("Host control code").fill(issueSystemCode(scratch));
    await button(unlock, "Continue to confirmation").click();
    if (dockerCommands) {
      await expect(
        confirm.getByText("sh ./install.sh start", { exact: true }),
      ).toBeVisible();
      await expect(
        confirm.getByText("install.cmd start", { exact: true }),
      ).toBeVisible();
    } else
      await expect(
        confirm.getByText("npm start", { exact: true }),
      ).toBeVisible();
    await button(confirm, "Turn off Studio").click();
    await expect(
      card.getByRole("heading", { name: "Studio is shutting down." }),
    ).toBeVisible();
    const [codeAfterStop, signal] = await exited;
    expect([codeAfterStop, signal]).toEqual([0, null]);
    const reconnect = button(card, "Reconnect to Studio");
    await reconnect.click();
    await expect(card.getByRole("alert")).toHaveText(
      "Studio is still offline.",
    );
    await launch(
      scratch,
      processes,
      Number(new URL(origin).port),
      dockerCommands ? "docker" : "node",
    );
    await reconnect.click();
    await expect(off).toBeEnabled();
    await expect(button(card, "Unlock host controls")).toBeVisible();
    expect((await (await get("projects/" + id)).json()).project.name).toBe(
      "Kept through restart",
    );
    await button(page, "Bahasa Melayu").click();
    await expect(button(page, "Matikan Studio")).toBeEnabled();
    await button(page, "Matikan Studio").click();
    await expect(
      page.getByRole("dialog", { name: "Buka kunci untuk matikan Studio" }),
    ).toBeVisible();
  } finally {
    for (const { child, exited } of processes) {
      if (child.exitCode === null && child.signalCode === null)
        child.kill("SIGTERM");
      await exited;
    }
    await rm(scratch, { recursive: true, force: true });
  }
});

test("Hosted system settings display the service capability while leaving deployment controls available", async ({
  page,
  baseURL,
}) => {
  await page.request.post("/api/auth/guest", {
    headers: { origin: baseURL, "x-studio-request": "1" },
    data: {},
  });
  await page.route("**/api/system", (route) =>
    route.fulfill({
      json: {
        host: "hosted",
        local: false,
        operator: false,
        canShutdown: false,
        active: 1,
      },
    }),
  );
  await page.goto("/?lang=en#/settings");
  const card = page.getByRole("region", { name: "System settings" });
  await expect(button(card, "Turn off Studio")).toBeDisabled();
  await expect(card.getByText(/The hosting provider manages/)).toBeVisible();
  await expect(button(card, "Unlock host controls")).toHaveCount(0);
  await expect(button(card, "Deactivate my apps")).toBeEnabled();
});
