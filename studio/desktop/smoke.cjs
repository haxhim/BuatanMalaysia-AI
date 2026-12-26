// Launch the real Electron shell twice with a disposable user profile and no
// external utilities. Even a listener on the remembered port must be ignored.
const { _electron } = require("playwright-core");
const { mkdtemp, writeFile, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { once } = require("node:events");
const { createServer } = require("node:http");
const assert = require("node:assert/strict");
async function smoke() {
  let hits = 0,
    app;
  const unrelated = createServer((req, res) => {
    hits++;
    res.end("unrelated");
  });
  unrelated.listen(0, "127.0.0.1");
  await once(unrelated, "listening");
  const dir = await mkdtemp(join(tmpdir(), "buma-desktop-"));
  const run = async (expression) =>
    app.evaluate(async ({ webContents }, source) => {
      const child = webContents
        .getAllWebContents()
        .find((w) => w.getURL().startsWith("http://127.0.0.1:"));
      if (!child) throw Error("No Studio renderer");
      return child.executeJavaScript(source);
    }, expression);
  try {
    const port = unrelated.address().port;
    await writeFile(
      join(dir, "studio.json"),
      JSON.stringify({ localPort: port, port, lang: "en" }),
    );
    let origin;
    for (let pass = 0; pass < 2; pass++) {
      app = await _electron.launch({
        executablePath: require("electron"),
        args: [__dirname, "--user-data-dir=" + dir],
        env: {
          ...process.env,
          PATH: dir,
          npm_node_execpath: process.execPath,
          DOCKER_HOST: "ssh://disabled-for-tests",
        },
      });
      const shell = await app.firstWindow();
      shell.setDefaultTimeout(18000);
      await shell.locator("main").waitFor({ state: "hidden" });
      const current = await run("location.origin");
      assert.notEqual(new URL(current).port, String(port));
      if (origin) assert.equal(current, origin);
      origin = current;
      assert.equal((await fetch(origin)).status, 403);
      assert.equal((await fetch(origin + "/assets/studio.js")).status, 403);
      assert.deepEqual(
        await run(
          "[document.title.startsWith('BuatanMalaysia AI'), typeof require, typeof desktop, typeof process, !!document.querySelector('#root > *')]",
        ),
        [true, "undefined", "undefined", "undefined", true],
      );
      assert.equal(
        await shell
          .locator("form, #port, #choose, [data-action=browser]")
          .count(),
        0,
      );
      const state = await run(
        "(async () => {" +
          "const call = async (name, body) => (await fetch('/api/'+name, {method:body?'POST':'GET', headers:{'x-studio-request':'1','content-type':'application/json'},body:body?JSON.stringify(body):undefined})).json();" +
          (pass
            ? ""
            : "await call('auth/guest',{}); await call('projects',{name:'Native workspace',template:'blank'});") +
          "const data = await call('overview'); return [data.desktop,data.mcp,data.projects?.some(p=>p.name==='Native workspace')]; })()",
      );
      assert.deepEqual(state, [true, true, true]);
      await shell.locator("[data-action=phone]").click();
      await shell.locator("#phone").waitFor();
      await shell.locator("[data-action=lang]").click();
      if (!pass)
        await shell.getByText("Sambung telefon", { exact: true }).waitFor();
      await shell.locator("[data-action=resume]").click();
      if (pass) {
        const ok = await run(
          "fetch('/api/system/shutdown',{method:'POST',headers:{'x-studio-request':'1','content-type':'application/json'},body:JSON.stringify({confirm:true})}).then(r=>r.ok)",
        );
        assert.ok(ok);
        await shell.locator("#stopped").waitFor();
        await shell.locator("[data-action=start]").click();
        await shell.locator("main").waitFor({ state: "hidden" });
      }
      await app.close();
      app = null;
      await assert.rejects(fetch(origin));
    }
    assert.equal(hits, 0);
    console.log(
      "Desktop passed · standalone start, port conflict, private renderer, phone, BM/EN, restart, retained session and saved project",
    );
  } finally {
    if (app) await app.close();
    unrelated.close();
    unrelated.closeAllConnections();
    await rm(dir, { recursive: true, force: true, maxRetries: 4 });
  }
}
smoke().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
