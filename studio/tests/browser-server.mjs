import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { localDatabase, root } from "../server/local-db.mjs";
import { dbOps, hashPassword, id } from "../server/core.js";
import { startTestProvider } from "./provider.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "buatan-browser-"));
const port = Number(process.argv[2] || 43819);
const provider = await startTestProvider(port + 1),
  s = localDatabase(dir),
  db = dbOps(s.DB);
await db.run(
  "UPDATE institutions SET provider=? WHERE id='personal'",
  provider.origin + "/v1",
);
for (const [role, name] of [
  ["admin", "Fixture Administrator"],
  ["lecturer", "Fixture Lecturer"],
]) {
  await db.run(
    "INSERT INTO users(id,email,name,institution,role,password,created,onboarded) VALUES(?,?,?,'personal',?,?,?,1)",
    id(),
    role + "@fixture.invalid",
    name,
    role,
    await hashPassword("browser-fixture-only"),
    Date.now(),
  );
}
// All Playwright contexts share this fixture's loopback address. Give each
// batch of guest sessions its own allowance in the disposable database.
await db.run(
  "CREATE TRIGGER fixture_guest_batch AFTER UPDATE ON throttles WHEN NEW.key LIKE 'guest:%' AND NEW.count=60 BEGIN DELETE FROM throttles WHERE key=NEW.key; END"
);
s.close();
const child = spawn(process.execPath, ["--import", "./tests/chatgpt-fixture.mjs", "--import", "./tests/buma-preload.mjs", "scripts/local-server.mjs"], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: String(port),
    NODE_ENV: "test", HOST: "127.0.0.1",
    PUBLIC_ORIGIN: "http://127.0.0.1:" + port,
    AI_API_KEY: "",
    AI_MODELS: "",
    AI_BASE_URL: provider.origin + "/v1",
    PROVIDER_ORIGINS: provider.origin,
    TEST_STUDIO_BROWSER: "1",
    STUDIO_DATA_DIR: dir,
  },
});
const stop = () => child.kill("SIGTERM");
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
child.once("exit", async (code) => {
  await provider.close();
  rmSync(dir, { recursive: true, force: true });
  process.exit(code || 0);
});
