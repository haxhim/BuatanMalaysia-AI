import { annotatedPng } from "./raster-fixture.mjs";
import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import { Miniflare } from "miniflare";
import { zipSync, unzipSync, strToU8 } from "fflate";

const built = path.resolve("dist/server");
const chunks = readdirSync(built, { recursive: true }).filter(
  (name) => name.endsWith(".js") && name !== "index.js",
);
const worker = new Miniflare({
  modulesRoot: built,
  modules: ["index.js", ...chunks].map((name) => ({
    type: "ESModule",
    path: path.join(built, name),
  })),
  compatibilityDate: "2026-05-15",
  compatibilityFlags: ["nodejs_compat"],
  d1Databases: ["DB"],
  serviceBindings: {
    ASSETS: async (req) => {
      const asset = new URL(req.url).pathname;
      return ["/app-kit.zip", "/automation/docker.zip"].includes(asset)
        ? new Response(readFileSync("public" + asset))
        : new Response(null, { status: 404 });
    },
  },
  bindings: {
    STUDIO_ADMIN_EMAIL: "operator@fixture.invalid",
    STUDIO_SECRET: "worker-fixture-encryption-key-for-tests-only",
  },
});
try {
  const db = await worker.getD1Database("DB");
  for (const file of readdirSync("drizzle")
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    for (const sql of readFileSync(path.join("drizzle", file), "utf8")
      .split("--> statement-breakpoint")
      .filter((s) => s.trim()))
      await db.prepare(sql.trim()).run();
  }
  async function call(user, route, method = "GET", body, status = 200) {
    const response = await worker.dispatchFetch(
      "https://studio.test/api/" + route,
      {
        method,
        headers: {
          "oai-authenticated-user-id": user,
          "oai-authenticated-user-email": user + "@fixture.invalid",
          "x-studio-request": "1",
          "x-studio-language": "ms",
          "content-type": "application/json",
          origin: "https://studio.test",
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      },
    );
    if (route === "automation/docker" && response.ok)
      return unzipSync(new Uint8Array(await response.arrayBuffer()));
    const data = await response.json();
    assert.equal(
      response.status,
      status,
      route + " " + JSON.stringify(data).slice(0, 150),
    );
    return data;
  }
  const identity = await call("operator", "auth/session");
  assert.equal(identity.user.role, "admin");
  assert.equal(identity.hosted, true);
  await call("operator", "admin/provider", "PUT", {
    provider: "https://api.openai.com/v1",
    apiKey: "fixture-key",
    models: ["fixture-model"],
  });
  const owner = (await call("learner", "overview")).user;
  await call("learner","mcp/servers","POST",{accountId:owner.id},403);
  const manifest = JSON.parse(readFileSync("shared/buma-business.json","utf8"));
  const {modules:[reviewed]} = await call("learner","integrations/review","POST",{manifest});
  const pack = await call("learner","integrations","POST",{...reviewed,moduleId:manifest.id},201);
  const business = "integrations/" + pack.id + "/business/";
  const {row:deal} = await call("learner",business+"records","POST",{
    kind:"deal",data:{name:"Pesanan kopi",stage:"won",amountSen:5000}
  });
  await call("operator",business+"records","GET",undefined,404);
  await call("learner",business+"records","PUT",{...deal,data:{...deal.data,amountSen:6000}});
  await call("learner",business+"records","DELETE",deal,409);
  assert.equal((await call("learner",business+"records")).rows[0].data.amountSen,6000);
  await call("learner",business+"delivery","POST",{confirmed:true},403);
  const workflow = await call("learner", "automation", "POST", {
    name: "Check Worker automation",
    nodes: [
      { id: "a", type: "manual", config: {}, x: 0, y: 0 },
      { id: "b", type: "inbox", config: {title:"Done"}, x: 300, y: 0 },
    ],
    edges: [{from:"a", to:"b", port:"next"}],
  }, 201);
  assert.equal((await call("learner", "automation")).automatic, false);
  const result = await call("learner", "automation/" + workflow.id + "/run", "POST",
    { revision: workflow.revision, input: "Sample" });
  assert.equal(result.output, "Sample");
  const preset = await call("learner", "automation/docker", "POST", { workflow });
  assert(preset["runner.mjs"]);
  assert.equal(JSON.parse(new TextDecoder().decode(preset["workflow.json"])).language,"ms");
  const connection = await call(
    "learner",
    "connections",
    "POST",
    {
      kind: "anthropic",
      apiKey: "worker-fixture-only",
      model: "claude-fixture",
    },
    201,
  );
  const overview = await call("learner", "overview");
  assert.equal(overview.chatGPT, false);
  await call("learner", "connections/chatgpt/start", "POST", {}, 403);
  assert.equal(overview.preferredConnection, connection.id);
  assert.equal(overview.connections[0].kind, "anthropic");
  assert(!JSON.stringify(overview).includes("worker-fixture-only"));
  await call(
    "other",
    "connections/" + connection.id + "/test",
    "POST",
    {},
    404,
  );
  const project = await call(
    "learner",
    "projects",
    "POST",
    { name: "Kelas saya", template: "corporate" },
    201,
  );
  const route = "projects/" + project.id;
  assert.match(
    (await call("learner", route)).project.files["index.html"],
    /lang="ms"/,
  );
  await call("other", route, "GET", null, 404);
  const own = await call(
    "learner",
    route + "/runs",
    "POST",
    {
      prompt: "Bina kuiz",
      mode: "developer",
      model: "claude-fixture",
      connectionId: connection.id,
    },
    201,
  );
  await call("learner", "connections/" + connection.id, "DELETE", {});
  assert.equal(
    (await call("learner", route)).runs.find((r) => r.id === own.id).state,
    "failed",
  );
  assert.equal((await call("learner", "overview")).usage.used, 0);
  await call("learner", "admin", "GET", null, 403);
  const q = await call(
    "learner",
    route + "/runs",
    "POST",
    { prompt: "Bina kuiz", mode: "developer", model: "fixture-model" },
    201,
  );
  const questionId = crypto.randomUUID();
  await db.prepare("UPDATE runs SET state='question',question=? WHERE id=?")
    .bind(JSON.stringify({ questionId, questions: [{ question: "Tajuk?", options: [] }] }), q.id).run();
  const answer = { questionId, answers: ["Kuiz"] };
  const answerRoute = route + "/runs/" + q.id + "/answer";
  await call("other", answerRoute, "POST", answer, 404);
  assert.equal((await call("learner", answerRoute, "POST", answer)).id, q.id);
  await call("learner", answerRoute, "POST", answer, 409);
  const resumed = (await call("learner", route)).runs.find(r => r.id === q.id);
  assert.equal(resumed.state, "queued");
  assert.deepEqual(resumed.clarifications, [{ question: "Tajuk?", answer: "Kuiz" }]);
  await db
    .prepare(
      "UPDATE runs SET state='approval', changes=? WHERE id=? AND user=?",
    )
    .bind(JSON.stringify({ "index.html": "<h1>Kuiz</h1>" }), q.id, owner.id)
    .run();
  await call("learner", route + "/runs/" + q.id + "/approve", "POST", {});
  const saved = await call("learner", route);
  assert.equal(saved.project.revision, 2);
  assert.equal(saved.runs.find((r) => r.id === q.id).state, "completed");
  assert.equal(saved.project.files["index.html"], "<h1>Kuiz</h1>");
  const published = await call("learner", route + "/deployment", "POST", {
    revision: 2,
  });
  const publicBase = "https://studio.test" + published.deployment.path;
  const contact = await worker.dispatchFetch(publicBase + "pages/contact");
  assert.equal(contact.status, 200);
  assert.match(await contact.text(), /published-app/);
  const bookmark = await worker.dispatchFetch(publicBase + "pages/contact.html?from=bookmark", { redirect: "manual" });
  assert.equal(bookmark.status, 308);
  assert.equal(new URL(bookmark.headers.get("location"), publicBase).href, publicBase + "pages/contact?from=bookmark");
  const liveBundle = await (
    await worker.dispatchFetch(publicBase + "_bundle")
  ).json();
  assert.equal(liveBundle.files["index.html"], "<h1>Kuiz</h1>");
  const signup = await worker.dispatchFetch(publicBase + "_api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-App-Request": "1",
      origin: "https://studio.test",
    },
    body: JSON.stringify({
      action: "signup",
      payload: {
        name: "App member",
        email: "app@fixture.invalid",
        password: "worker-app-password",
      },
    }),
  });
  assert.equal(signup.status, 200);
  assert.equal((await signup.json()).user.name, "App member");
  assert.equal((await call("learner", route + "/deployment")).members, 1);
  const archive = await worker.dispatchFetch(
    "https://studio.test/api/" + route + "/package",
    {
      headers: {
        "oai-authenticated-user-id": "learner",
        "oai-authenticated-user-email": "learner@fixture.invalid",
      },
    },
  );
  assert.equal(archive.status, 200);
  assert.equal(new Uint8Array(await archive.arrayBuffer())[0], 80);
  const png = new Uint8Array(readFileSync("public/brand/icon.png"));
  const rawTemplate = zipSync({
    "index.html": strToU8(
      '<html lang="ms"><title>Contoh</title><img src="images/icon.png"></html>',
    ),
    "images/icon.png": png,
  });
  const headers = {
    "oai-authenticated-user-id": "learner",
    "oai-authenticated-user-email": "learner@fixture.invalid",
  };
  const uploaded = await worker.dispatchFetch(
    "https://studio.test/api/templates/import",
    {
      method: "POST",
      headers: {
        ...headers,
        origin: "https://studio.test",
        "x-studio-request": "1",
        "content-type": "application/zip",
      },
      body: rawTemplate,
    },
  );
  const item = await uploaded.json();
  assert.equal(uploaded.status, 201, item.error);
  assert.equal(item.name, "Contoh");
  const copy = await call(
    "learner",
    "templates/" + item.id + "/create",
    "POST",
    { deploy: true },
    201,
  );
  // Exercise a direct visual upload large enough to span three D1 BLOBs.
  const captured = annotatedPng(png, 550000),
    projectRoute = "projects/" + copy.id;
  const upload = await worker.dispatchFetch(
    "https://studio.test/api/" +
      projectRoute +
      "/media-upload?revision=1&name=Canvas.png",
    {
      method: "POST",
      headers: {
        ...headers,
        origin: "https://studio.test",
        "x-studio-request": "1",
        "content-type": "image/png",
      },
      body: captured,
    },
  );
  const uploadedImage = await upload.json();
  assert.equal(upload.status, 201, uploadedImage.error);
  assert.equal(uploadedImage.revision, 2);
  const { project: visual } = await call("learner", projectRoute);
  assert.equal(visual.files[uploadedImage.path], uploadedImage.reference);
  const patch = await call("learner", projectRoute, "PATCH", {
    revision: 2,
    files: {
      ...visual.files,
      "index.html":
        '<html><link rel="stylesheet" href="styles.css"><main><img src="/' +
        uploadedImage.path +
        '"></main></html>',
      "styles.css": 'main{background-image:url("/' + uploadedImage.path + '")}',
    },
  });
  await call("learner", projectRoute + "/deployment", "POST", {
    revision: patch.revision,
  });
  const live = await call("learner", "projects/" + copy.id + "/deployment");
  const visualMedia = await worker.dispatchFetch(
    "https://studio.test" +
      live.deployment.path +
      "_media?file=" +
      encodeURIComponent(uploadedImage.path),
  );
  assert.equal(visualMedia.status, 200);
  assert.ok(Buffer.from(await visualMedia.arrayBuffer()).equals(captured));
  const media = await worker.dispatchFetch(
    "https://studio.test" +
      live.deployment.path +
      "_media?file=images%2Ficon.png",
  );
  assert.equal(media.status, 200);
  assert.deepEqual(new Uint8Array(await media.arrayBuffer()), png);
  const exportZip = await worker.dispatchFetch(
    "https://studio.test/api/templates/" + item.id + "/export",
    { headers },
  );
  assert.equal(exportZip.status, 200);
  assert.deepEqual(
    unzipSync(new Uint8Array(await exportZip.arrayBuffer()))[
      "source/images/icon.png"
    ],
    png,
  );
  // Restoring source must leave the published revision alone.
  const diagnostic = await call("learner", route + "/check", "POST", {
    files: { "index.html": "<h1>Kuiz</h1>", "app.js": "const value = ;" },
  });
  assert.equal(diagnostic.diagnostics[0].code, "js");
  await call("learner", route + "/runs/" + q.id + "/undo", "POST", {});
  const restored = await call("learner", route);
  assert.equal(restored.project.revision, 3);
  assert.match(restored.project.files["index.html"], /lang="ms"/);
  assert.equal((await call("learner", route + "/deployment")).deployment.revision, 2);
  await call("learner", route + "/runs/" + q.id + "/undo", "POST", {}, 409);
  console.log(
    "Hosted Worker and D1 passed migrations, business isolation, local-only MCP restrictions, identity, permissions, model configuration, Malay source, single-use question answers, and atomic proposal approval.",
  );
} finally {
  await worker.dispose();
}
