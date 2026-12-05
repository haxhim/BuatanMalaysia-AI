import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readdirSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { localDatabase } from "../server/local-db.mjs";
import { api } from "../server/api.js";
import {
  installationControl,
  issueSystemCode,
} from "../scripts/installation-control.mjs";

test("Bulk deactivation respects the owner, host code, current session and deployment URLs", async (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "bm-system-"));
  const state = localDatabase(folder);
  t.after(() => {
    state.close();
    rmSync(folder, { recursive: true, force: true });
  });
  let stops = 0;
  const env = {
    ...state,
    installationControl: installationControl(folder),
    requestShutdown: () => {
      stops++;
    },
  };
  async function call(
    route,
    method = "GET",
    body = {},
    cookie = "",
    status = 200,
    runtime = env,
  ) {
    const reply = await api(
      new Request("http://studio.test/api/" + route, {
        method,
        headers: {
          cookie,
          "x-studio-request": "1",
          "content-type": "application/json",
        },
        ...(method !== "GET" && { body: JSON.stringify(body) }),
      }),
      runtime,
    );
    assert.equal(reply.status, status, method + " " + route);
    return {
      data: await reply.json(),
      cookie: reply.headers.get("set-cookie")?.split(";")[0],
    };
  }
  const first = (await call("auth/guest", "POST", {}, "", 201)).cookie;
  const second = (await call("auth/guest", "POST", {}, "", 201)).cookie;
  const emptyHost = (await call("system", "GET", {}, first)).data;
  assert.equal(emptyHost.active, 0);
  assert.equal(emptyHost.operator, false);
  assert.equal(emptyHost.canShutdown, true);
  assert.equal(
    (
      await call("system", "GET", {}, first, 200, {
        ...env,
        requestShutdown: undefined,
      })
    ).data.canShutdown,
    false,
  );
  const owned = (
    await call(
      "projects",
      "POST",
      { template: "blank", name: "First", deploy: true },
      first,
      201,
    )
  ).data;
  const other = (
    await call(
      "projects",
      "POST",
      { template: "blank", name: "Second", deploy: true },
      second,
      201,
    )
  ).data;
  const dep = (project, owner) =>
    call("projects/" + project.id + "/deployment", "GET", {}, owner).then(
      (r) => r.data.deployment,
    );
  const initial = await dep(owned, first);
  assert.equal((await call("system", "GET", {}, first)).data.active, 1);
  await call(
    "system/deactivate",
    "POST",
    { scope: "installation" },
    first,
    403,
  );
  await call("system/shutdown", "POST", {}, first, 403);
  assert.equal(stops, 0);
  const result = await call(
    "system/deactivate",
    "POST",
    { scope: "mine" },
    first,
  );
  assert.equal(result.data.changed, 1);
  assert.equal((await dep(other, second)).published, 1);
  assert.equal((await dep(owned, first)).published, 0);
  await call(
    "projects/" + owned.id + "/deployment",
    "POST",
    { revision: 1 },
    first,
  );
  assert.equal((await dep(owned, first)).path, initial.path);

  const expired = issueSystemCode(folder);
  const codes = path.join(folder, "system-codes");
  const past = new Date(Date.now() - 11 * 60_000);
  utimesSync(path.join(codes, readdirSync(codes)[0]), past, past);
  await call("system/unlock", "POST", { code: expired }, first, 403);
  const code = issueSystemCode(folder);
  await call("system/unlock", "POST", { code }, first);
  await call("system/unlock", "POST", { code }, second, 403);
  assert.equal((await call("system", "GET", {}, first)).data.active, 2);
  assert.equal((await call("system", "GET", {}, second)).data.operator, false);
  assert.equal(
    (await call("system/deactivate", "POST", { scope: "installation" }, first))
      .data.changed,
    2,
  );
  assert.equal((await dep(other, second)).published, 0);
  await call("system/shutdown", "POST", {}, first, 202);
  assert.equal(stops, 1);
  await call("system/lock", "POST", {}, first);
  await call("system/shutdown", "POST", {}, first, 403);
  const hosted = { ...state, HOSTED: true };
  assert.equal(
    (await call("system", "GET", {}, second, 200, hosted)).data.canShutdown,
    false,
  );
  assert.equal(
    (await call("system", "GET", {}, second, 200, hosted)).data.local,
    false,
  );
  await call("system/shutdown", "POST", {}, second, 403, hosted);
});
