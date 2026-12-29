import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { unzipSync } from "fflate";
import { startTestProvider } from "./provider.mjs";

const scratch = mkdtempSync(path.join(os.tmpdir(), "buatan-portable-test-"));
const provider = await startTestProvider();
let child;
try {
  const entries = unzipSync(
    readFileSync(process.argv[2] || "desktop/Buma-Studio.runtime"),
  );
  for (const [name, contents] of Object.entries(entries)) {
    assert(
      name.startsWith("BuatanMalaysia-AI/") && !name.split("/").includes(".."),
    );
    assert(
      !name.includes("node_modules/") &&
        !name.includes("/data/") &&
        !name.endsWith("/.env"),
    );
    const destination = path.join(scratch, name);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, contents);
  }
  const cwd = path.join(scratch, "BuatanMalaysia-AI"),
    env = {
      ...process.env,
      PORT: "0",
      NODE_ENV: "test", HOST: "127.0.0.1",
      PUBLIC_ORIGIN: "",
      STUDIO_DATA_DIR: path.join(scratch, "data"),
      PROVIDER_ORIGINS: provider.origin,
      AI_API_KEY: "",
      AI_MODELS: "",
    };
  for (const name of ["install.sh", "install.ps1", "install.cmd", "Dockerfile", "compose.yaml"])
    assert(!entries["BuatanMalaysia-AI/" + name]);
  assert(!JSON.parse(readFileSync(path.join(cwd,"package.json"))).scripts);
  assert.deepEqual(readFileSync(path.join(cwd, "LICENSE")), readFileSync(new URL("../../LICENSE", import.meta.url)));
  assert.match(readFileSync(path.join(cwd, "local-dist/brand/mascot-cli.txt"), "ascii"), /#{3,}/);
  child = spawn(process.execPath, ["--import", new URL("./buma-preload.mjs", import.meta.url).href, "scripts/local-server.mjs"], {
    cwd,
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  const origin = await new Promise((resolve, reject) => {
    child.stdout.on("data", (data) => {
      const url = String(data).match(/http:\/\/127\.0\.0\.1:\d+/);
      if (url) resolve(url[0]);
    });
    child.once("exit", (code) => reject(Error("Server exited " + code)));
    child.once("error", reject);
  });
  const ui = await fetch(origin + "/");
  assert.match(await ui.text(), /BuatanMalaysia AI/);
  assert.equal((await fetch(origin + "/assets/studio.js")).status, 200);
  for (const asset of [
    "logo-light.webp",
    "logo-dark.webp",
    "mark-light.webp",
    "mark-dark.webp",
    "icon.png",
    "mascot-pixel.png",
    "mascot-3d.png",
  ]) {
    const response = await fetch(origin + "/brand/" + asset);
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      asset.endsWith(".png") ? "image/png" : "image/webp",
    );
  }
  let cookie = "";
  async function call(route, body) {
    const res = await fetch(origin + "/api/" + route, {
      method: body ? "POST" : "GET",
      headers: {
        cookie,
        origin,
        "x-studio-language": "ms",
        "content-type": "application/json",
        "x-studio-request": "1",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    if (route === "automation/docker" && res.ok)
      return unzipSync(new Uint8Array(await res.arrayBuffer()));
    const result = await res.json();
    assert(res.ok, result.error);
    return result;
  }
  await call("auth/guest", {});
  const guest = await call("overview");
  // Four featured templates ship with the canvas. The rest load on demand.
  for (const language of ["en", "ms"]) {
    const library = await fetch(origin + "/automation/" + language + ".json");
    assert.equal(library.status, 200);
    assert.equal((await library.json()).length, 76);
  }
  const workflow = await call("automation", {
    name: "Portable inbox",
    nodes: [
      { id: "start", type: "manual", x: 0, y: 0, config: {} },
      { id: "end", type: "inbox", x: 300, y: 0, config: { title: "Sample" } },
    ],
    edges: [{ from: "start", to: "end", port: "next" }],
  });
  const sample = await call("automation/" + workflow.id + "/run", {
    revision: workflow.revision,
    input: "Local sample",
  });
  assert.equal(sample.status, "success");
  assert.equal(sample.output, "Local sample");
  assert.equal((await call("automation")).runs[0].id, sample.id);
  const preset = await call("automation/docker", {workflow});
  assert(preset["compose.yaml"] && preset["runner.mjs"] && preset["deploy.yml"]);
  assert.equal(JSON.parse(new TextDecoder().decode(preset["workflow.json"])).workflow.id,undefined);
  assert.equal(guest.mcp,true);
  const mcp = (action,payload) => call("mcp/"+action,{accountId:guest.user.id,...payload});
  const linked = await mcp("connect",{server:"buma-local"});
  assert(linked.tools.some(tool=>tool.name==="count_text"));
  const resultText = await mcp("call",{id:linked.id,tool:"count_text",args:{text:"Buma AI"},confirmed:true});
  assert.equal(JSON.parse(resultText.text).words,2);
  await mcp("disconnect",{id:linked.id});
  const manifest = JSON.parse(readFileSync("shared/buma-business.json","utf8"));
  const {modules:[reviewed]} = await call("integrations/review",{manifest});
  const pack = await call("integrations",{...reviewed,moduleId:manifest.id});
  const records = "integrations/"+pack.id+"/business/records";
  await call(records,{kind:"deal",data:{name:"Coffee",amountSen:6250,stage:"won"}});
  assert.equal((await call(records)).rows[0].data.amountSen,6250);
  assert.equal(guest.chatGPT, true);
  assert.equal((await fetch(origin + "/brand/chatgpt-white.svg")).status, 200);
  const attempt = await call("connections/chatgpt/start", {});
  assert.equal((await call("connections/chatgpt/cancel", attempt)).cancelled, true);
  const forwarded = await fetch(origin + "/api/overview", { headers: { cookie, "x-forwarded-for": "127.0.0.1" } });
  const forwardedState=await forwarded.json();
  assert.equal(forwardedState.chatGPT,false);
  assert.equal(forwardedState.mcp,false);
  const config = {
    kind: "custom",
    endpoint: provider.origin + "/v1",
    apiKey: "fixture-key",
    model: "fixture-model",
  };
  const personal = await call("connections", config);
  await call("connections/" + personal.id + "/test", {});
  const privateProject = "projects/" + guest.projects[0].id;
  const ownRun = await call(privateProject + "/runs", {
    prompt: "fixture-question Build a counter",
    mode: "developer",
    model: config.model,
    connectionId: personal.id,
  });
  await call(privateProject + "/runs/" + ownRun.id + "/execute", {});
  const pending = (await call(privateProject)).runs.find(r => r.id === ownRun.id);
  assert.equal(pending.state, "question");
  const continuation = await call(privateProject + "/runs/" + ownRun.id + "/answer", {
    questionId: pending.questionId, answers: ["Teachers", "Counter"],
  });
  await call(privateProject + "/runs/" + continuation.id + "/execute", {});
  assert.equal((await call(privateProject)).runs.at(-1).state, "approval");
  await call(privateProject + "/runs/" + continuation.id + "/approve", {});
  assert.match(
    (await call(privateProject)).project.files["index.html"],
    /Project counter/,
  );
  assert.equal((await call("overview")).usage.used, 0);
  const email = "operator@fixture.invalid";
  const { handle } = await call("auth/buma-start", {});
  await call("auth/buma-poll", { handle, confirm: true });
  const invite = execFileSync(
    process.execPath,
    ["scripts/admin-invite.mjs", email],
    { cwd, env, encoding: "utf8" },
  ).match(/#\/invite\/([a-f0-9]{64})/)[1];
  await call("invites/" + invite, {});
  const saved = await fetch(origin + "/api/admin/provider", {
    method: "PUT",
    headers: {
      cookie,
      origin,
      "content-type": "application/json",
      "x-studio-request": "1",
    },
    body: JSON.stringify({
      provider: provider.origin + "/v1",
      apiKey: "fixture-key",
      models: ["fixture-model"],
    }),
  });
  assert.equal(saved.status, 200);
  const p = await call("projects", { name: "Kuiz", template: "corporate" }),
    route = "projects/" + p.id;
  assert.match((await call(route)).project.files["index.html"], /lang="ms"/);
  const r = await call(route + "/runs", {
    prompt: "Build a counter",
    mode: "developer",
    model: "fixture-model",
  });
  await call(route + "/runs/" + r.id + "/execute", {});
  await call(route + "/runs/" + r.id + "/approve", {});
  assert.match(
    (await call(route)).project.files["index.html"],
    /Project counter/,
  );
  const shop = await call("projects", {
    name: "Portable Store",
    template: "shop",
  });
  const storeRoute = origin + "/api/projects/" + shop.id;
  const { project: sourceShop } = await call("projects/" + shop.id);
  const editedCatalog = JSON.parse(sourceShop.files["data/catalog.json"]);
  editedCatalog[0].price = 11300;
  const patch = await fetch(storeRoute, {
    method: "PATCH",
    headers: {
      cookie,
      origin,
      "content-type": "application/json",
      "x-studio-request": "1",
    },
    body: JSON.stringify({
      revision: sourceShop.revision,
      files: {
        ...sourceShop.files,
        "data/catalog.json": JSON.stringify(editedCatalog),
      },
    }),
  });
  assert.equal(patch.status, 200);
  const packed = await fetch(origin + "/api/projects/" + shop.id + "/package", {
    headers: { cookie },
  });
  assert.equal(packed.status, 200);
  const standalone = path.join(scratch, "standalone"),
    appFiles = unzipSync(new Uint8Array(await packed.arrayBuffer()));
  assert(appFiles["source/pages/checkout.html"]);
  assert(appFiles["_host/start.mjs"]);
  for (const filename of [
    "Dockerfile",
    "compose.yaml",
    "source/AGENTS.md",
    "AGENTS.md",
    "database/schema.sql",
    "database/seed.sql",
    "database/starter.sqlite",
  ])
    assert(appFiles[filename]?.length, filename);
  assert(!appFiles[".env"]);
  for (const [name, bytes] of Object.entries(appFiles)) {
    assert(!name.includes("..") && !name.startsWith("/"));
    const dest = path.join(standalone, name);
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, bytes);
  }
  const downloaded = await fetch(storeRoute + "/starter-database", {
    headers: { cookie },
  });
  assert.equal(downloaded.status, 200);
  const downloadedFile = path.join(scratch, "downloaded.sqlite");
  writeFileSync(downloadedFile, new Uint8Array(await downloaded.arrayBuffer()));
  for (const file of [
    downloadedFile,
    path.join(standalone, "database/starter.sqlite"),
  ]) {
    const seed = new DatabaseSync(file, { readOnly: true });
    try {
      const { price } = seed
        .prepare(
          "SELECT json_extract(data, '$.price') AS price FROM app_seed_rows WHERE project='application' AND stage='live' AND collection='catalog' ORDER BY position LIMIT 1",
        )
        .get();
      assert.equal(price, 11300);
      for (const table of [
        "app_members",
        "app_orders",
        "app_payments",
        "app_enquiries",
        "ai_connections",
        "sessions",
      ])
        assert.equal(
          seed.prepare("SELECT COUNT(*) AS n FROM " + table).get().n,
          0,
        );
    } finally {
      seed.close();
    }
  }
  execFileSync(process.execPath, ["_host/start.mjs", "--init-db"], {
    cwd: standalone,
  });
  const schema = JSON.parse(
    execFileSync(process.execPath, ["_host/activity.mjs", "--schema"], {
      cwd: standalone,
      encoding: "utf8",
    }),
  );
  assert.equal(
    schema.collections.find((item) => item.collection === "catalog").rows,
    editedCatalog.length,
  );
  const app = spawn(
    process.execPath,
    ["--env-file-if-exists=.env", "_host/start.mjs"],
    {
      cwd: standalone,
      env: {
        ...env,
        PORT: "0",
        APP_DATA_DIR: path.join(standalone, ".app-state"),
        CHIP_BRAND_ID: "",
        CHIP_SECRET_KEY: "",
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  try {
    const remote = await new Promise((resolve, reject) => {
      app.stdout.on("data", (d) => {
        const m = String(d).match(/http:\/\/127\.0\.0\.1:\d+/);
        if (m) resolve(m[0]);
      });
      app.once("exit", (c) => reject(Error("App exited " + c)));
      app.once("error", reject);
    });
    const doc = await fetch(remote + "/");
    assert.match(await doc.text(), /published-app/);
    const query = "?id=return%2F123&back=shop";
    for (const [old, current] of [
      ["/", "/apps/app/"],
      ["/pages/cart", "/apps/app/pages/cart"],
      ["/pages/confirmation.html", "/apps/app/pages/confirmation"],
      ["/apps/app/pages/confirmation.html", "/apps/app/pages/confirmation"],
    ]) {
      const response = await fetch(remote + old + query, { redirect: "manual" });
      assert.equal(response.status, 308);
      assert.equal(response.headers.get("location"), current + query);
    }
    const receipt = await fetch(remote + "/apps/app/pages/confirmation" + query);
    assert.equal(receipt.status, 200);
    assert.match(await receipt.text(), /published-app/);
    assert.equal((await fetch(remote + "/pages/missing")).status, 404);
    const bundle = await (await fetch(remote + "/apps/app/_bundle")).json();
    assert(bundle.files["pages/cart.html"]);
    assert(!bundle.files["data/catalog.json"]);
    let session = "";
    async function appCall(action, payload = {}) {
      const response = await fetch(remote + "/apps/app/_api", {
        method: "POST",
        headers: {
          cookie: session,
          origin: remote,
          "Content-Type": "application/json",
          "X-App-Request": "1",
        },
        body: JSON.stringify({ action, payload }),
      });
      if (response.headers.has("set-cookie"))
        session = response.headers.get("set-cookie").split(";")[0];
      const result = await response.json();
      assert(response.ok, result.error);
      return result;
    }
    const product = (await appCall("shop.catalog")).products[0];
    await appCall("cart.set", { product: product.id, quantity: 2 });
    await appCall("signup", {
      name: "Buyer",
      email: "buyer@fixture.invalid",
      password: "portable-test-password",
    });
    const received = await appCall("shop.checkout", {
      name: "Buyer",
      email: "buyer@fixture.invalid",
      address: "Ipoh",
      method: "cod",
      requestId: "bundle-order",
    });
    assert.equal(received.order.total, 2 * product.price);
    assert.equal((await appCall("shop.orders")).orders.length, 1);
    const report = JSON.parse(
      execFileSync(process.execPath, ["_host/activity.mjs"], {
        cwd: standalone,
        encoding: "utf8",
      }),
    );
    assert.equal(report.members, 1);
    assert.equal(report.orders[0].total, 2 * product.price);
  } finally {
    if (app.exitCode === null) {
      const stopped = once(app, "exit");
      app.kill("SIGTERM");
      await stopped;
    }
  }
  console.log(
    "Extracted ZIP passed guest key setup, model inference, explicit clarification, file approval, independent billing, administrator setup and the Malay project workflow. The separately exported store started from its ZIP, created its own database, placed an order and showed it in the host inbox.",
  );
} finally {
  if (child?.exitCode === null) {
    const stopped = once(child, "exit");
    child.kill("SIGTERM");
    await stopped;
  }
  await provider.close();
  rmSync(scratch, { recursive: true, force: true });
}
