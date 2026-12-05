import { defineConfig } from "@playwright/test";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import os from "node:os";
// macOS 27 resolves Firefox's Cocoa app-data directory before opening -profile.
// Keep this redirected home specific to the browser launched by these tests.
function firefoxOptions() {
  if (process.platform !== "darwin" || Number(os.release().split(".")[0]) < 26)
    return {};
  const scratch = mkdtempSync(path.join(os.tmpdir(), "studio-firefox-"));
  // Cocoa adds a deny-delete ACL when it creates Documents in a new home.
  // Create it first so the worker can remove the test home during shutdown.
  for (const folder of [
    "Documents",
    "Downloads",
    "Library/Application Support",
    "Library/Caches",
  ])
    mkdirSync(path.join(scratch, folder), { recursive: true, mode: 0o700 });
  process.once("exit", () => rmSync(scratch, { recursive: true, force: true }));
  return { env: { ...process.env, CFFIXED_USER_HOME: scratch } };
}
const origin = (port) => "http://127.0.0.1:" + port;
const engines = [
  {
    name: "Chrome",
    port: 43819,
    use: {
      browserName: "chromium",
      channel: process.env.STUDIO_CHROMIUM_CHANNEL || "chrome",
    },
  },
  {
    name: "Firefox",
    port: 43821,
    use: { browserName: "firefox", launchOptions: firefoxOptions() },
  },
  { name: "WebKit", port: 43823, use: { browserName: "webkit" } },
];
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000,
  workers: 1,
  reporter: "list",
  use: {
    viewport: { width: 1440, height: 960 },
    actionTimeout: 9000,
    trace: "retain-on-failure",
  },
  projects: engines.map(({ name, port, use }) => ({
    name,
    use: { ...use, baseURL: origin(port) },
    metadata: { providerURL: origin(port + 1) + "/v1" },
  })),
  webServer: engines.map(({ port }) => ({
    command: "node tests/browser-server.mjs " + port,
    url: origin(port),
    timeout: 30000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  })),
});
