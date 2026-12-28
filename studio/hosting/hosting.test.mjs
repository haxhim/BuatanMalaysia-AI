import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { execFileSync } from "node:child_process";
import {
  openPrivate,
  privateIdentity,
  serviceFor,
} from "./private-database.mjs";
import { request } from "node:http";
import { once } from "node:events";
import { demo } from "./demo.mjs";
import {
  checkJob,
  endpoint,
  hostnameLabel,
  revisionProof,
  validLabel,
} from "./contract.mjs";
import { poolFor, transaction } from "./database.mjs";
import { deploymentKey, register, sharedKey } from "./registry.mjs";
import { specification, synchronize, verify } from "./dokploy.mjs";
import { runtime, assertIsolation } from "./runtime.mjs";
import { runOnce } from "./worker.mjs";

const master = randomBytes(32).toString("hex");
const base = {
  ...(await demo()),
  id: "id",
  action: "publish",
  ownerId: "account",
  lease: "fixture",
};
test("validate labels, source, browser-only media and reserved infrastructure", () => {
  checkJob(base);
  for (const label of [
    "mp01server",
    "www",
    "admin",
    "supabase",
    ".",
    "a.b",
    "*",
    "a/../b",
    "team_2",
    "xn--test",
    "-shop",
    "store-",
    "UPPER",
    "ab\n",
    "a".repeat(64),
  ]) {
    assert.equal(validLabel(label), false);
    assert.throws(() => checkJob({ ...base, subdomain: label }));
  }
  assert.equal(hostnameLabel("demo.haxlabs.cloud"), "demo");
  for (const host of [
    "demo.haxlabs.cloud.evil.test",
    "demo.haxlabs.cloud:80",
    "www.haxlabs.cloud",
    "evil.test",
  ])
    assert.equal(hostnameLabel(host), null);
  assert.throws(() =>
    checkJob({ ...base, files: { ...base.files, "../escape.js": "" } }),
  );
  assert.throws(() => checkJob({ ...base, assets: { unreferenced: "AQ==" } }));
  assert.throws(() =>
    checkJob({
      ...base,
      files: { ...base.files, "logo.png": "asset:" + "f".repeat(64) },
    }),
  );
});
test("Dokploy uses fixed images and exact TLS routes with independent service scopes", async () => {
  const spec = specification("shared", ["demo", "sports"]);
  const { app } = spec.services;
  assert.deepEqual(app.cap_drop, ["ALL"]);
  assert.equal(app.read_only, true);
  assert.equal(app.volumes, undefined);
  assert.equal(app.ports, undefined);
  assert.equal(app.environment.SITE_SCOPE, "*");
  assert.ok(Object.values(app.labels).includes("Host(`demo.haxlabs.cloud`)"));
  assert.throws(() => specification("shared", ["mp01server"]));
  assert.throws(() => specification("dedicated-" + "a".repeat(30), ["a", "b"]));
  const site = { ...base, release: "this-release" };
  await verify(
    site,
    async (url) => {
      assert.equal(url, "https://demo.haxlabs.cloud/_buma/ready");
      return new Response(revisionProof(site));
    },
    1,
  );
  await assert.rejects(verify(site, async () => new Response("wrong app"), 1));
  await assert.rejects(
    verify(
      site,
      async () => new Response(revisionProof(site), { status: 500 }),
      1,
    ),
  );
});

async function start(pool, scope, key) {
  const server = runtime(pool, scope, key);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

function client(
  server,
  label,
  action,
  choice,
  cookie = "",
  origin = endpoint(label),
) {
  return new Promise((resolve, reject) => {
    const path = action.startsWith("/") ? action : "/apps/app/_api";
    const q = request(
      {
        hostname: "127.0.0.1",
        port: typeof server === "number" ? server : server.address().port,
        path,
        method: action === path ? "GET" : "POST",
        headers: {
          host: label + ".haxlabs.cloud",
          origin,
          cookie,
          "content-type": "application/json",
          "x-app-request": "1",
        },
      },
      (r) => {
        let response = "";
        r.on("data", (bytes) => (response += bytes));
        r.on("end", () =>
          resolve({
            status: r.statusCode,
            cookie: r.headers["set-cookie"]?.[0]?.split(";")[0] || cookie,
            body: r.headers["content-type"]?.includes("application/json")
              ? JSON.parse(response)
              : response,
          }),
        );
      },
    );
    q.on("error", reject);
    q.end(
      action === path
        ? null
        : JSON.stringify({
            action,
            payload: action.startsWith("qr.") ? choice : { choice },
          }),
    );
  });
}

test(
  "shared Supabase isolation, deploy, concurrent votes, restart, rollback and unpublish",
  { skip: process.env.BUMA_TEST_DATABASE !== "isolated" },
  async (t) => {
    assert.equal(process.env.PGHOST, "127.0.0.1");
    const control = poolFor("buma_control"),
      pool = poolFor("buma_runtime");
    const suffix = randomBytes(6).toString("hex");
    const poll = {
      ...base,
      ownerId: "first-" + suffix,
      id: "poll-" + suffix,
      subdomain: "kopi-" + suffix,
    };
    const other = {
      ...poll,
      id: "other-" + suffix,
      subdomain: "milo-" + suffix,
      ownerId: "other-" + suffix,
    };
    const dedicated = {
      ...poll,
      id: "box-" + suffix,
      projectId: "different",
      mode: "docker",
      subdomain: "teh-" + suffix,
    };
    await assertIsolation(pool);
    let server = await start(pool, "*", sharedKey(master, poll.ownerId));
    const second = await start(pool, "*", sharedKey(master, other.ownerId));
    await assert.rejects(register(control, dedicated, master), {
      constraint: "buma_storage_scope",
    });
    await assert.rejects(
      assertIsolation(
        pool,
        dedicated.subdomain,
        privateIdentity(dedicated, master).binding,
      ),
    );
    t.after(async () => {
      server.close();
      second.close();

      await control.end();
      await pool.end();
    });
    const sent = [],
      calls = [];
    const mock = async (method, body) => {
      calls.push(method);
      if (method === "project.all") return [];
      if (method === "project.create")
        return {
          project: { projectId: "p-" + suffix + calls.length },
          environment: { environmentId: "e-" + suffix + calls.length },
        };
      return method === "compose.create"
        ? { composeId: "compose-" + suffix + "-" + calls.length }
        : {};
    };
    process.env.DOKPLOY_ENVIRONMENT_ID = "test-environment";
    const sync = (db, job, master) => synchronize(db, job, master, mock);
    const queue = (job) => async (method, body) => {
      if (method === "claim") return { job };
      assert.equal(method, "result");
      sent.push(body);
      return { ok: true };
    };
    const probe = async (site) => {
      const res = await client(
        site.subdomain === other.subdomain ? second : server,
        site.subdomain,
        "/_buma/ready",
      );
      assert.equal(res.status, 200);
      assert.equal(res.body, revisionProof(site));
    };
    for (const job of [poll, other]) {
      await runOnce(control, master, { queue: queue(job), sync, probe });
      assert.equal(sent.at(-1).ok, true);
    }
    assert.ok(calls.includes("compose.deploy"));
    assert.equal(calls.filter((x) => x === "project.create").length, 2);
    assert.notEqual(sent[0].dokployProject, sent[1].dokployProject);
    assert.equal((await client(server, other.subdomain, "/")).status, 404);
    assert.equal((await client(second, poll.subdomain, "/")).status, 404);
    assert.equal((await client(server, dedicated.subdomain, "/")).status, 404);
    assert.equal((await client(server, "unknown", "/")).status, 404);
    assert.equal(
      (
        await client(
          server,
          poll.subdomain,
          "poll.vote",
          "milo",
          "",
          "https://other.haxlabs.cloud",
        )
      ).status,
      403,
    );
    const { body: bundle } = await client(
      server,
      poll.subdomain,
      "/apps/app/_bundle",
    );
    assert.deepEqual(Object.keys(bundle.files).sort(), [
      "app.js",
      "index.html",
      "style.css",
    ]);
    const a = await client(server, poll.subdomain, "poll.vote", "kopi");
    assert.deepEqual(a.body.totals, { teh: 0, kopi: 1, milo: 0 });
    const switched = await client(
      server,
      poll.subdomain,
      "poll.vote",
      "milo",
      a.cookie,
    );
    assert.deepEqual(switched.body.totals, { teh: 0, kopi: 0, milo: 1 });
    const b = await client(
      second,
      other.subdomain,
      "poll.results",
      undefined,
      a.cookie,
    );
    assert.deepEqual(b.body.totals, { teh: 0, kopi: 0, milo: 0 });
    assert.equal(b.body.choice, null);
    await transaction(pool, poll.subdomain, async (c) => {
      await c.query(
        "SELECT set_config('buma.label',$1,true),set_config('buma.grant',$2,true)",
        [poll.subdomain, deploymentKey(master, poll)],
      );
      assert.deepEqual((await c.query("SELECT id FROM buma_host.sites")).rows, [
        { id: poll.id },
      ]);
      assert.equal(
        (
          await c.query("SELECT * FROM buma_host.app_rows WHERE site_id<>$1", [
            poll.id,
          ])
        ).rowCount,
        0,
      );
      await c.query("SELECT set_config('buma.label',$1,true)", [
        other.subdomain,
      ]);
      assert.equal(
        (await c.query("SELECT * FROM buma_host.app_rows")).rowCount,
        0,
      );
    });
    await assert.rejects(
      register(control, { ...poll, ownerId: "outsider" }, master),
    );
    await assert.rejects(
      register(control, { ...poll, id: "collision-" + suffix }, master),
    );
    const votes = await Promise.all(
      Array.from({ length: 8 }, () =>
        client(server, poll.subdomain, "poll.vote", "teh"),
      ),
    );
    assert.ok(votes.every((x) => x.status === 200));
    await new Promise((resolve) => server.close(resolve));
    server = await start(pool, "*", sharedKey(master, poll.ownerId));
    let state = await client(server, poll.subdomain, "poll.results");
    assert.deepEqual(state.body.totals, { teh: 8, kopi: 0, milo: 1 });
    const update = { ...poll, revision: 2, name: "New name" };
    await runOnce(control, master, {
      queue: queue(update),
      sync,
      probe: async () => {
        throw new Error("bad TLS");
      },
    });
    assert.equal(sent.at(-1).ok, false);
    assert.equal(
      (await client(server, poll.subdomain, "/apps/app/_bundle")).body.name,
      poll.name,
    );
    await runOnce(control, master, { queue: queue(update), sync, probe });
    assert.equal(
      (await client(server, poll.subdomain, "/apps/app/_bundle")).body.name,
      update.name,
    );
    state = await client(server, poll.subdomain, "poll.results");
    assert.deepEqual(state.body.totals, { teh: 8, kopi: 0, milo: 1 });
    for (const job of [poll, other]) {
      await runOnce(control, master, {
        queue: queue({ ...job, action: "remove" }),
        sync,
        probe,
      });
      assert.equal(sent.at(-1).ok, true);
    }
    assert.equal((await client(server, poll.subdomain, "/")).status, 404);
    assert.ok(calls.includes("compose.stop"));
  },
);

test(
  "QRMenu validates checkout and persists one receipt per order across restarts",
  { skip: process.env.BUMA_TEST_DATABASE !== "isolated" },
  async (t) => {
    assert.equal(process.env.PGHOST, "127.0.0.1");
    const control = poolFor("buma_control"),
      pool = poolFor("buma_runtime");
    const label = "qr-" + randomBytes(5).toString("hex");
    const files = {};
    for (const name of [
      "index.html",
      "style.css",
      "app.js",
      "assets/art.js",
      "assets/tables.js",
      "data/qrmenu.json",
    ])
      files[name] = await readFile(
        new URL("./qrmenu/" + name, import.meta.url),
        "utf8",
      );
    const menu = {
      ...base,
      id: label,
      ownerId: "menu-owner",
      projectId: label,
      subdomain: label,
      files,
      template: "blank",
    };
    let server = await start(pool, "*", sharedKey(master, menu.ownerId));
    t.after(async () => {
      server.close();
      await control.end();
      await pool.end();
    });
    await register(control, menu, master);
    let cookie = "";
    const request = async (action, payload = {}, status = 200) => {
      const r = await client(
        server,
        label,
        "qr." + action,
        { seat: 3, ...payload },
        cookie,
      );
      assert.equal(r.status, status, JSON.stringify(r.body).slice(0, 120));
      cookie = r.cookie;
      return r.body;
    };
    const init = await request("state");
    assert.equal(init.menu.length, 12);
    const lines = [{ id: "lemak", option: "egg", quantity: 2, price: 1 }];
    const cart = await request("cart", { lines, rev: 0 });
    assert.equal(cart.cart.total, 3260);
    await request("cart", { lines, rev: 0 }, 409);
    await request(
      "cart",
      { lines: [{ ...lines[0], quantity: -1 }], rev: 1 },
      422,
    );
    const payload = {
      requestId: randomBytes(16).toString("hex"),
      total: 3260,
      method: "online",
      rev: 1,
      note: "No peanuts",
    };
    await request("order", { ...payload, total: 1 }, 409);
    const [first, retry] = await Promise.all([
      request("order", payload),
      request("order", payload),
    ]);
    assert.equal(first.changed, retry.changed);
    assert.equal(retry.orders.length, 1);
    const pay = {
      order: first.changed,
      total: 3260,
      method: "online",
      simulation: true,
    };
    await request("pay", { ...pay, simulation: false }, 422);
    await request("prepare", pay, 409);
    await request("pay", { ...pay, seat: 4 }, 404);
    const stranger = await client(server, label, "qr.pay", { ...pay, seat: 3 });
    assert.equal(stranger.status, 404);
    assert.equal((await request("decline", pay)).orders[0].state, "declined");
    const [a, b] = await Promise.all([
      request("pay", pay),
      request("pay", pay),
    ]);
    assert.match(a.orders[0].receipt, /^TEST-/);
    assert.equal(a.orders[0].receipt, b.orders[0].receipt);
    await request("cancel", pay, 409);
    for (const step of ["prepare", "ready", "serve"]) await request(step, pay);
    await new Promise((resolve) => server.close(resolve));
    server = await start(pool, "*", sharedKey(master, menu.ownerId));
    const last = await request("state");
    assert.equal(last.orders[0].receipt, a.orders[0].receipt);
    assert.deepEqual(
      last.orders[0].events.map((e) => e.state),
      ["pending", "declined", "paid", "preparing", "ready", "served"],
    );
    assert.equal(last.cart.total, 0);
    assert.equal((await request("state", { seat: 4 })).orders.length, 0);
    await request("cart", { lines, rev: last.cart.rev });
    const counter = await request("order", {
      ...payload,
      requestId: randomBytes(16).toString("hex"),
      method: "counter",
      rev: last.cart.rev + 1,
    });
    await request(
      "decline",
      { ...pay, order: counter.changed, method: "counter" },
      422,
    );
    assert.equal(
      (await request("cancel", { order: counter.changed })).orders[0].state,
      "cancelled",
    );
  },
);

test("Dedicated services keep credentials, persistent volumes and data networks separate", async () => {
  const job = {
    ...base,
    mode: "docker",
    subdomain: "app-one",
    projectId: "project1",
  };
  const other = { ...job, id: "other", projectId: "project2" };
  const spec = specification(serviceFor(job), [job.subdomain]);
  const next = specification(serviceFor(other), ["app-two"]);
  const { app, postgres } = spec.services;
  assert.equal(spec.networks.data.internal, true);
  assert.equal(spec.networks["buma-app-data"], undefined);
  assert.equal(
    specification("shared", ["app-one"]).services.postgres,
    undefined,
  );
  assert.deepEqual(app.networks, ["data", "dokploy-network"]);
  assert.equal(app.environment.PRIVATE_DB_PASSWORD, undefined);
  assert.equal(app.environment.CONTROL_PASSWORD, undefined);
  assert.equal(app.environment.PGHOST, postgres.networks.data.aliases[0]);
  assert.equal(
    postgres.networks.provisioning.aliases[0],
    privateIdentity(job, master).host,
  );
  assert.equal(postgres.ports, undefined);
  assert.equal(postgres.labels["traefik.enable"], "false");
  assert.ok(!Object.hasOwn(postgres.networks, "dokploy-network"));
  assert.notEqual(spec.volumes.records.name, next.volumes.records.name);
  assert.notEqual(
    privateIdentity(job, master).runtime,
    privateIdentity(other, master).runtime,
  );
  assert.notEqual(
    privateIdentity(job, master).admin,
    privateIdentity(job, master).runtime,
  );
  assert.deepEqual(
    privateIdentity(job, master),
    privateIdentity({ ...job, subdomain: "renamed" }, master),
  );
  const wrong = async () => ({ rows: [{ private_binding: "different" }] });
  await assert.rejects(
    synchronize({ query: wrong }, job, master, () =>
      assert.fail("Dokploy called"),
    ),
    /binding/,
  );
});

// Exercise actual Postgres, the real app image, and the worker. Only the
// Dokploy transport and public DNS/TLS are replaced by isolated local Compose.
test(
  "Docker provisions two private stores, retains data across redeploy, rollback and removal",
  {
    skip:
      process.env.BUMA_TEST_DATABASE !== "isolated" ||
      !process.env.BUMA_TEST_IMAGE,
  },
  async (t) => {
    assert.equal(process.env.PGHOST, "127.0.0.1");
    const id = "pgtest" + randomBytes(6).toString("hex");
    const control = poolFor("buma_control");
    const dir = await mkdtemp(join(tmpdir(), "buma-private-"));
    const a = {
      ...base,
      mode: "docker",
      id: id + "a",
      subdomain: id + "a",
      ownerId: id,
      projectId: "one",
    };
    const b = { ...a, id: id + "b", subdomain: id + "b", projectId: "two" };
    const compose = (name, ...args) => {
      assert.ok([a.id, b.id].includes(name));
      return execFileSync(
        "docker",
        [
          "compose",
          "-p",
          name,
          "--env-file",
          name + ".env",
          "-f",
          name + ".json",
          ...args,
        ],
        {
          cwd: dir,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
          timeout: 95000,
        },
      ).trim();
    };
    const port = (j, service) =>
      Number(
        compose(j.id, "port", service, service === "app" ? "8080" : "5432")
          .split(":")
          .at(-1),
      );
    const active = new Set();
    t.after(async () => {
      await control.end();
      for (const name of active)
        compose(name, "down", "--volumes", "--timeout", "4");
      await rm(dir, { recursive: true, force: true });
    });
    const send = async (job, fail = false) => {
      const remote = async (method, body) => {
        if (method === "project.all") return [];
        if (method === "project.create")
          return {
            project: { projectId: id },
            environment: { environmentId: id },
          };
        if (method === "compose.stop") {
          compose(job.id, "stop", "--timeout", "4");
          return {};
        }
        if (method === "compose.create" || method === "compose.update") {
          const spec = JSON.parse(body.composeFile);
          assert.equal(spec.services.postgres.ports, undefined);
          // Test-only loopback bindings. No real proxy or customer networks.
          spec.networks.provisioning = {};
          spec.networks["dokploy-network"] = {};
          const { app, postgres } = spec.services;
          app.image = process.env.BUMA_TEST_IMAGE;
          app.labels = { "traefik.enable": "false" };
          app.ports = ["127.0.0.1::8080"];
          postgres.ports = ["127.0.0.1::5432"];
          await writeFile(join(dir, job.id + ".json"), JSON.stringify(spec));
          return { composeId: job.id };
        }
        if (method === "compose.saveEnvironment") {
          assert.ok(!body.env.includes(process.env.RUNTIME_PASSWORD));
          await writeFile(join(dir, job.id + ".env"), body.env, {
            mode: 0o600,
          });
          return {};
        }
        assert.equal(method, "compose.deploy");
        active.add(job.id);
        compose(job.id, "up", "-d", "--wait", "--wait-timeout", "65");
        return {};
      };
      let result;
      const sync = (pool, entry, key) => synchronize(pool, entry, key, remote);
      const connectPrivate = (entry, key, initialized) =>
        openPrivate(entry, key, initialized, {
          host: "127.0.0.1",
          port: port(entry, "postgres"),
        });
      const queue = async (method, body) => {
        if (method === "claim") return { job };
        result = body;
        return {};
      };
      const probe = async (site) => {
        if (fail) throw new Error("TLS fixture failed");
        const p = port(job, "app");
        for (let i = 0; i < 35; i++) {
          const r = await client(p, job.subdomain, "/_buma/ready").catch(
            () => null,
          );
          if (r?.body === revisionProof(site)) return;
          await delay(500);
        }
        throw new Error("Local Docker probe failed");
      };
      await runOnce(control, master, { queue, sync, probe, connectPrivate });
      assert.equal(result.ok, !fail);
      return result;
    };
    const first = await send(a),
      second = await send(b);
    assert.equal(first.dokployProject, second.dokployProject);
    assert.notEqual(first.dokployService, second.dokployService);
    const hit = (j, action, choice) =>
      client(port(j, "app"), j.subdomain, action, choice);
    assert.equal((await hit(a, "poll.vote", "milo")).body.totals.milo, 1);
    assert.equal((await hit(b, "poll.results")).body.totals.milo, 0);
    assert.equal((await hit(b, "poll.vote", "teh")).body.totals.teh, 1);
    assert.equal((await client(port(a, "app"), b.subdomain, "/")).status, 404);
    await assert.rejects(
      openPrivate(a, master, true, {
        host: "127.0.0.1",
        port: port(b, "postgres"),
      }),
      { code: "28P01" },
    );
    const db = await openPrivate(a, master, true, {
      host: "127.0.0.1",
      port: port(a, "postgres"),
    });
    try {
      assert.equal(
        (
          await db.query(
            "SELECT 1 FROM buma_host.app_rows WHERE collection='host_votes'",
          )
        ).rowCount,
        1,
      );
      await assert.rejects(register(db, b, master), {
        constraint: "buma_storage_scope",
      });
    } finally {
      await db.end();
    }
    assert.equal(
      (
        await control.query("SELECT 1 FROM buma_host.sites WHERE owner_id=$1", [
          id,
        ])
      ).rowCount,
      0,
    );
    assert.equal(
      (
        await control.query(
          "SELECT 1 FROM buma_host.app_rows WHERE owner_id=$1",
          [id],
        )
      ).rowCount,
      0,
    );
    const update = { ...a, name: "Updated", revision: 2 };
    await send(update, true);
    assert.equal((await hit(a, "/apps/app/_bundle")).body.name, a.name);
    await send(update);
    assert.equal((await hit(a, "/apps/app/_bundle")).body.name, "Updated");
    await send({ ...update, action: "remove" });
    await send(update);
    assert.equal((await hit(a, "poll.results")).body.totals.milo, 1);
    assert.equal((await hit(b, "poll.results")).body.totals.milo, 0);
    assert.equal((await hit(b, "poll.results")).body.totals.teh, 1);
  },
);
