import { testBuma } from "./buma-fixture.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { api } from "../server/api.js";
import { dbOps } from "../server/core.js";
import { publishedApp } from "../server/deployment.js";
import { localDatabase } from "../server/local-db.mjs";

export async function projectHost(t) {
  const folder = mkdtempSync(path.join(os.tmpdir(), "buatan-project-db-"));
  const env = localDatabase(folder);
  env.bumaAuth = testBuma();
  t.after(() => {
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  const db = dbOps(env.DB),
    origin = "https://projects.test";
  function browser() {
    const jar = new Map();
    async function request(route, method = "GET", body) {
      const req = new Request(origin + route, {
        method,
        headers: {
          origin,
          "content-type": "application/json",
          "x-studio-request": "1",
          "x-app-request": "1",
          cookie: [...jar.values()].join("; "),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const response = await (route.startsWith("/apps/") ? publishedApp : api)(req, env);
      const cookie = response.headers.get("set-cookie")?.split(";")[0];
      if (cookie) jar.set(cookie.split("=")[0], cookie);
      return response;
    }
    async function call(route, method, body, status = 200) {
      const response = await request(route, method, body);
      const data = await response.json();
      assert.equal(response.status, status, route + " " + (data.error || response.status));
      return data;
    }
    return {
      request,
      call,
      action: (base, action, payload = {}, status = 200) =>
        call(base + "_api", "POST", { action, payload }, status),
    };
  }
  const owner = browser();
  await owner.call("/api/auth/guest", "POST", {}, 201);
  async function project(template) {
    const { id } = await owner.call(
      "/api/projects",
      "POST",
      { name: template, template, deploy: true },
      201,
    );
    const route = "/api/projects/" + id,
      live = (await owner.call(route + "/deployment")).deployment.path;
    return { id, route, base: route + "/database", live };
  }
  return { browser, owner, project, db };
}
