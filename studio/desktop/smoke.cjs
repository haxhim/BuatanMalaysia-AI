// Developer-only smoke test against a temporary local fixture. Never connect to a user's Studio.
const { _electron } = require("playwright-core");
const { mkdtemp, writeFile, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { once } = require("node:events");
const { createServer } = require("node:http");
const assert = require("node:assert/strict");
async function smoke() {
  const server = createServer((req, res) => {
    res.setHeader(
      "Content-Type",
      req.url === "/" ? "text/html" : "text/javascript",
    );
    res.end(
      req.url === "/"
        ? '<title>BuatanMalaysia AI</title><div id="root">Studio fixture</div><script src="/assets/studio.js"></script>'
        : "",
    );
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  const dir = await mkdtemp(join(tmpdir(), "buma-desktop-"));
  let app;
  try {
    await writeFile(
      join(dir, "studio.json"),
      JSON.stringify({ port, lang: "en" }),
    );
    app = await _electron.launch({
      executablePath: require("electron"),
      args: [__dirname, "--user-data-dir=" + dir],
      env: { ...process.env, DOCKER_HOST: "ssh://disabled-for-tests" },
    });
    const shell = await app.firstWindow();
    shell.setDefaultTimeout(12000);
    await shell
      .locator("#status")
      .getByText("127.0.0.1:" + port)
      .waitFor();
    await app.evaluate(async ({ webContents }) => {
      const child = webContents
        .getAllWebContents()
        .find(
          (w) =>
            w.getType() === "webview" ||
            (w.getType() === "window" && !w.getURL().startsWith("file:")),
        );
      if (child?.isLoading())
        await new Promise((resolve) => child.once("did-finish-load", resolve));
    });
    const info = await app.evaluate(async ({ webContents }) => {
      const contents = webContents
        .getAllWebContents()
        .find((w) => w.getURL().startsWith("http://127.0.0.1:"));
      return await contents.executeJavaScript(
        "[document.title,typeof require,typeof desktop,typeof process]",
      );
    });
    assert.deepEqual(info, [
      "BuatanMalaysia AI",
      "undefined",
      "undefined",
      "undefined",
    ]);
    await shell.locator("[data-action=phone]").click();
    await shell.locator("#phone").waitFor();
    await shell.locator("[data-action=lang]").click();
    await shell.getByText("Sambung telefon", { exact: true }).waitFor();
    await shell.locator("[data-action=resume]").click();
    await shell.locator("header [data-action=choose]").click();
    await shell.locator("#choose").waitFor();
    await shell.locator("form button").click();
    await shell.locator("main").waitFor({ state: "hidden" });
    console.log(
      "Desktop passed · isolated Studio, toolbar, phone, BM/EN, reconnect",
    );
  } finally {
    if (app) await app.close();
    server.close();
    server.closeAllConnections();
    await rm(dir, { recursive: true, force: true });
  }
}
smoke().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
