import { signAs } from "./buma-fixture.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { projectHost } from "./project-host-fixture.mjs";

const route = "/api/integrations";
const marketplace = "haxhim/Buma-Marketplace";
const copy = (en, ms = en) => ({ ms, en });
function fixture(id = "space-club") {
  return {
    schema: 1,
    id,
    version: "1.0.0",
    name: "Space Club",
    summary: copy("Night sky", "Langit malam"),
    theme: "sun",
    workspace: "kids",
    templates: [
      {
        id: "sky",
        name: copy("Solar system", "Sistem suria"),
        goal: copy("Explore two objects", "Terokai dua objek"),
        activity: "cards",
        items: [
          { text: copy("Sun", "Matahari"), detail: copy("A star", "Bintang") },
          { text: copy("Earth", "Bumi"), detail: copy("A planet", "Planet") },
        ],
      },
    ],
  };
}

function builder(kind = "poster") {
  return {
    kind,
    name: copy("Star poster", "Poster bintang"),
    goal: copy("Design a poster for the astronomy club", "Reka poster untuk kelab astronomi"),
    prompt: copy(
      "Add a space for the next club meeting and a map of the stars.",
      "Tambah ruang untuk pertemuan kelab seterusnya dan peta bintang.",
    ),
    ideas: [
      copy("Add a date", "Tambah tarikh"),
      copy("Use a dark background", "Gunakan latar gelap"),
    ],
  };
}

async function review(client, manifest = fixture()) {
  const {
    modules: [candidate],
    skipped,
  } = await client.call(route + "/review", "POST", { manifest });
  assert.equal(skipped, 0);
  assert.equal(candidate.source, "local");
  assert.match(candidate.digest, /^[a-f0-9]{64}$/);
  assert.deepEqual(candidate.manifest, manifest);
  return { ...candidate, moduleId: candidate.manifest.id };
}

test("Module state and editable starter projects are scoped to enabled owner installations", async (t) => {
  const { owner, browser } = await projectHost(t);
  const other = browser();
  await other.call(route, "GET", null, 401);
  await other.call("/api/auth/guest", "POST", {}, 201);
  const candidate = await review(owner);
  const { id } = await owner.call(route, "POST", candidate, 201);
  const path = route + "/" + id;
  const statePath = path + "/state";
  const project = { integration: id, moduleTemplate: "sky", deploy: false };
  const spec = { id, name: "Space Club", theme: "sun", workspace: "kids" };
  assert.deepEqual((await owner.call("/api/overview")).integrations, [spec]);
  assert.deepEqual(await other.call(route), { installed: [] });
  assert.deepEqual((await other.call("/api/overview")).integrations, []);
  const state = { notes: ["Private activity"], scores: { first: 5 } };
  assert.deepEqual(await owner.call(statePath), { state: {}, revision: 0 });
  const writes = await Promise.all(
    [0, 1].map(() => owner.request(statePath, "PUT", { state, revision: 0 })),
  );
  assert.deepEqual(writes.map((r) => r.status).sort(), [200, 409]);
  assert.deepEqual(await writes.find((r) => r.ok).json(), { revision: 1 });
  assert.deepEqual(await owner.call(statePath), { state, revision: 1 });
  assert.equal(JSON.stringify(await owner.call(route)).includes("Private activity"), false);
  await other.call(path, "PATCH", { enabled: false }, 404);
  await other.call(path, "DELETE", {}, 404);
  await other.call(statePath, "GET", null, 404);
  await other.call(statePath, "PUT", { state: {}, revision: 1 }, 404);
  await other.call("/api/projects", "POST", project, 404);
  await owner.call(path, "PATCH", { enabled: 0 }, 400);
  await owner.call(statePath, "PUT", { state: [], revision: 1 }, 400);
  await owner.call(statePath, "PUT", { state, revision: "1" }, 400);
  await owner.call(statePath, "PUT", { state: { notes: "🌎".repeat(32768) }, revision: 1 }, 413);
  await owner.call("/api/projects", "POST", { ...project, moduleTemplate: "missing" }, 400);
  const { id: pid } = await owner.call("/api/projects?lang=ms", "POST", project, 201);
  const { project: created } = await owner.call("/api/projects/" + pid);
  assert.equal(created.template, "blank");
  assert.equal(created.name, "Sistem suria");
  assert.equal(created.description, "Terokai dua objek");
  assert.match(created.files["index.html"], /lang="ms"/);
  assert.match(created.files["index.html"], /Matahari/);
  assert.equal(JSON.stringify(created.files).includes("Private activity"), false);
  assert.equal((await owner.call("/api/projects/" + pid + "/deployment")).deployment, null);
  const deployed = await owner.call(
    "/api/projects",
    "POST",
    {
      ...project,
      name: "Sky notebook",
      deploy: true,
    },
    201,
  );
  const { deployment } = await owner.call("/api/projects/" + deployed.id + "/deployment");

  await owner.call(path, "PATCH", { enabled: false });
  assert.equal((await owner.call(route)).installed[0].enabled, false);
  assert.deepEqual((await owner.call("/api/overview")).integrations, []);
  await owner.call("/api/projects", "POST", project, 404);
  await owner.call(statePath, "PUT", { state: {}, revision: 1 }, 404);
  await owner.call(statePath, "GET", null, 404);
  await owner.call(path, "PATCH", { enabled: true });
  assert.deepEqual(await owner.call(statePath), { state, revision: 1 });
  await owner.call(path, "DELETE", {});
  await owner.call(statePath, "GET", null, 404);
  assert.deepEqual(await owner.call(route), { installed: [] });
  assert.deepEqual((await owner.call("/api/projects/" + pid)).project.files, created.files);
  const publicApp = await other.call(deployment.path + "_bundle");
  assert.match(publicApp.files["index.html"], /Solar system/);
  assert.equal(JSON.stringify(publicApp).includes("Private activity"), false);
});

test("Builder and activity prompts are optional extensions with strict bilingual bounds", async (t) => {
  const { owner } = await projectHost(t);
  const manifest = fixture();
  const entry = builder();
  const prompt = copy("a".repeat(30), "b".repeat(420));
  manifest.templates[0].prompt = prompt;
  const groups = [
    "game cartoon animation music puzzle storybook paint space garden puppet",
    "poster chat portfolio beat film fashion arcade zine podcast club",
    "research study viva citations survey lab fyp campus revision internship",
    "sales pricing campaign invoice stock store crm cashflow brief booking",
  ];
  for (const kinds of groups)
    await review(owner, { ...manifest, builders: kinds.split(" ").map(builder) });
  const pack = { ...manifest, builders: groups.join(" ").split(" ").slice(0, 12).map(builder) };
  pack.builders[0].prompt = copy("a".repeat(500), "b".repeat(30));
  const reviewed = await review(owner, pack);
  const withoutBuilders = await review(owner, manifest);
  assert.notEqual(reviewed.digest, withoutBuilders.digest);
  await owner.call(route, "POST", { ...reviewed, manifest }, 409);

  for (const builders of [
    [],
    [entry, entry],
    [builder("external")],
    [...pack.builders, builder("booking")],
    [{ ...entry, script: "unsupported" }],
    [{ ...entry, name: copy("x") }],
    [{ ...entry, name: copy("x".repeat(56)) }],
    [{ ...entry, goal: copy("ok") }],
    [{ ...entry, goal: copy("x".repeat(161)) }],
    [{ ...entry, prompt: { en: entry.prompt.en } }],
    [{ ...entry, prompt: copy("x".repeat(29)) }],
    [{ ...entry, prompt: copy("x".repeat(501)) }],
    [{ ...entry, ideas: [entry.ideas[0]] }],
    [{ ...entry, ideas: [...entry.ideas, copy("Extra idea")] }],
    [{ ...entry, ideas: [entry.ideas[0], copy("tiny")] }],
    [{ ...entry, ideas: [entry.ideas[0], copy("x".repeat(201))] }],
    [{ ...entry, ideas: [entry.ideas[0], { ...entry.ideas[1], url: "unsupported" }] }],
  ])
    await owner.call(route + "/review", "POST", { manifest: { ...manifest, builders } }, 422);
  for (const invalid of [
    copy("x".repeat(29)),
    copy("x".repeat(421)),
    { ms: prompt.ms },
    { ...prompt, fr: "extra" },
    copy("<script>unsupported content here</script>"),
  ]) {
    manifest.templates[0].prompt = invalid;
    await owner.call(route + "/review", "POST", { manifest }, 422);
  }
});

test("Only a declared builder or activity starts an owner project, with no automatic AI request", async (t) => {
  const { owner, browser, db } = await projectHost(t);
  const other = browser();
  await other.call("/api/auth/guest", "POST", {}, 201);
  const network = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Project creation must stay offline");
  });
  const entry = builder();
  const manifest = { ...fixture(), workspace: "teens", builders: [entry] };
  manifest.templates[0].prompt = copy(
    "Add a third card describing the orbit of the Moon.",
    "Tambah kad ketiga yang menerangkan orbit Bulan.",
  );
  const { id: integration } = await owner.call(route, "POST", await review(owner, manifest), 201);
  const body = { name: "My poster", integration, moduleBuilder: entry.kind, deploy: false };
  const projects = "/api/projects";
  await other.call(projects, "POST", body, 404);
  await owner.call(projects, "POST", { name: body.name, moduleBuilder: entry.kind }, 400);
  await owner.call(projects, "POST", { name: body.name, moduleTemplate: "sky" }, 400);
  await owner.call(projects, "POST", { integration }, 400);
  await owner.call(projects, "POST", { ...body, moduleTemplate: "sky" }, 400);
  await owner.call(projects, "POST", { ...body, moduleTemplate: null }, 400);
  await owner.call(projects, "POST", { ...body, moduleBuilder: "game" }, 400);
  await owner.call(projects, "POST", { ...body, moduleBuilder: ["poster"] }, 400);
  const { id } = await owner.call(projects + "?lang=ms", "POST", body, 201);
  const { project, runs } = await owner.call(projects + "/" + id);
  assert.equal(project.template, "blank");
  assert.equal(project.name, body.name);
  assert.equal(project.description, entry.goal.ms);
  assert.match(project.files["index.html"], /lang="ms"/);
  const coach = JSON.parse(project.files["data/buma-builder.json"]);
  assert.deepEqual(coach.starter, entry.prompt);
  assert.deepEqual(coach.ideas, entry.ideas);
  assert.deepEqual(runs, []);
  assert.equal((await owner.call(projects + "/" + id + "/deployment")).deployment, null);
  const { deployment } = await owner.call(projects + "/" + id + "/deployment", "POST", {
    revision: project.revision,
  });
  const live = await other.call(deployment.path + "_bundle");
  assert.equal(live.files["data/buma-builder.json"], undefined);
  assert.equal(JSON.stringify(live).includes(entry.prompt.ms), false);
  const activity = await owner.call(
    projects,
    "POST",
    {
      integration,
      moduleTemplate: "sky",
      deploy: false,
    },
    201,
  );
  const { project: cards } = await owner.call(projects + "/" + activity.id);
  assert.equal(cards.name, manifest.templates[0].name.en);
  assert.deepEqual(
    JSON.parse(cards.files["data/buma-builder.json"]).starter,
    manifest.templates[0].prompt,
  );
  assert.notDeepEqual(project.files, cards.files);
  await owner.call(route + "/" + integration, "PATCH", { enabled: false });
  await owner.call(projects, "POST", body, 404);
  const legacy = await owner.call(route, "POST", await review(owner, fixture("sky-legacy")), 201);
  await owner.call(projects, "POST", { ...body, integration: legacy.id }, 400);
  assert.equal((await db.one("SELECT COUNT(*) AS n FROM runs")).n, 0);
  assert.equal(network.mock.callCount(), 0);
});

test("A 20-template pack respects the guest project quota and remains usable after registration", async (t) => {
  const { owner } = await projectHost(t);
  const manifest = fixture();
  const [base] = manifest.templates;
  manifest.templates = Array.from({ length: 20 }, (_, index) => ({
    ...base,
    id: "sky-" + index,
    name: copy("Solar system " + index),
  }));
  await owner.call(
    route + "/review",
    "POST",
    {
      manifest: { ...manifest, templates: [...manifest.templates, base] },
    },
    422,
  );
  const { id } = await owner.call(route, "POST", await review(owner, manifest), 201);
  const create = (template) =>
    owner.request("/api/projects", "POST", {
      integration: id,
      moduleTemplate: template.id,
      deploy: false,
    });
  // The guest starts with three sample projects, leaving nine slots.
  const results = await Promise.all(manifest.templates.slice(0, 10).map(create));
  assert.equal(results.filter((r) => r.status === 201).length, 9);
  assert.equal(results.filter((r) => r.status === 409).length, 1);
  await signAs((path, ...args) => owner.call("/api/" + path, ...args), "builder@example.test", "Builder");
  for (const template of manifest.templates.slice(10)) {
    const response = await create(template);
    assert.equal(response.status, 201);
    const project = await owner.call("/api/projects/" + (await response.json()).id);
    assert.equal(project.project.name, template.name.en);
  }
});

test("Installing and updating require the reviewed contents and the current installation digest", async (t) => {
  const { owner } = await projectHost(t);
  const original = await review(owner);
  const update = await review(owner, { ...fixture(), version: "1.0.1" });
  await owner.call(route, "POST", { ...original, moduleId: "wrong-id" }, 409);
  await owner.call(route, "POST", { ...original, manifest: update.manifest }, 409);
  await owner.call(route, "POST", { ...update, previousDigest: original.digest }, 409);
  const { id } = await owner.call(route, "POST", original, 201);
  await owner.call(route, "POST", original, 409);
  await owner.call(route, "POST", update, 409);
  await owner.call(route, "POST", { ...update, previousDigest: update.digest }, 409);
  const path = route + "/" + id + "/state";
  const state = { budget: 120 };
  await owner.call(path, "PUT", { state, revision: 0 });
  const body = { ...update, previousDigest: original.digest };
  assert.deepEqual(await owner.call(route, "POST", body, 201), { id });
  await owner.call(route, "POST", body, 409);
  const [row] = (await owner.call(route)).installed;
  assert.equal(row.digest, update.digest);
  assert.equal(row.manifest.version, "1.0.1");
  assert.deepEqual(await owner.call(path), { state, revision: 2 });
  await owner.call(path, "PUT", { state: {}, revision: 1 }, 409);
});

test("Registering and signing in transfer guest modules without overwriting existing account data", async (t) => {
  const { owner, browser } = await projectHost(t);
  const credentials = {
    email: "member@example.test",
    name: "Member",
  };
  const { id } = await owner.call(route, "POST", await review(owner), 201);
  const path = route + "/" + id + "/state";
  const saved = { state: { records: [1] }, revision: 1 };
  await owner.call(path, "PUT", { ...saved, revision: 0 });
  await signAs((path, ...args) => owner.call("/api/" + path, ...args), credentials.email, credentials.name);
  assert.deepEqual(await owner.call(path), saved);
  const guest = browser();
  await guest.call("/api/auth/guest", "POST", {}, 201);
  await guest.call(route, "POST", await review(guest), 201);
  const unique = await guest.call(route, "POST", await review(guest, fixture("new-module")), 201);
  await guest.call(route + "/" + unique.id, "PATCH", { enabled: false });
  await signAs((path, ...args) => guest.call("/api/" + path, ...args), credentials.email, credentials.name);
  const { installed } = await guest.call(route);
  assert.equal(installed.length, 2);
  assert.equal(installed.find((entry) => entry.id === unique.id).enabled, false);
  assert.deepEqual(await guest.call(path), saved);
});

test("Review accepts all six activities and rejects unknown fields, markup, invalid answers and oversized manifests", async (t) => {
  const { owner } = await projectHost(t);
  const manifest = fixture();
  const [base] = manifest.templates;
  const activities = ["quiz", "budget", "board", "checklist", "cards", "sequence"];
  manifest.templates = activities.map((activity) => ({
    ...base,
    id: activity,
    activity,
    items: base.items.map((item) => ({
      ...item,
      ...(activity === "quiz"
        ? { choices: [copy("One"), copy("Two")], answer: 1 }
        : activity === "budget"
          ? { amount: 1000000 }
          : {}),
    })),
  }));
  for (const workspace of ["learn", "kids", "teens", "uni", "accounting", "marketing", "business"])
    await review(owner, { ...manifest, workspace });
  for (const change of [
    (m) => {
      m.script = "not supported";
    },
    (m) => {
      m.summary.fr = "extra";
    },
    (m) => {
      m.workspace = "external";
    },
    (m) => {
      m.id = "../other";
    },
    (m) => {
      m.name = "<button>Run</button>";
    },
    (m) => {
      m.templates[0].id = m.templates[1].id;
    },
    (m) => {
      m.templates[0].items[0].answer = 2;
    },
    (m) => {
      m.templates[0].items[1].choices[0].ms = "";
    },
    (m) => {
      m.templates[1].items[1].amount = 1000001;
    },
    (m) => {
      m.templates[2].items[1].amount = 1;
    },
    (m) => {
      m.templates[3].items[0].text.en = "x".repeat(141);
    },
    (m) => {
      m.templates[4].items.pop();
    },
    (m) => {
      m.templates[5].activity = "other";
    },
  ]) {
    const invalid = structuredClone(manifest);
    change(invalid);
    await owner.call(route + "/review", "POST", { manifest: invalid }, 422);
  }
  await owner.call(
    route + "/review",
    "POST",
    { manifest: { ...manifest, name: "🌎".repeat(16384) } },
    413,
  );
});

test("Marketplace discovers validated directories only, caches a catalog, and rechecks GitHub on install", async (t) => {
  const { owner } = await projectHost(t);
  const calls = [];
  let latest = fixture();
  const raw = "https://raw.githubusercontent.com/" + marketplace + "/HEAD/modules/";
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    if (url === "https://api.github.com/repos/" + marketplace + "/contents/modules")
      return Response.json([
        ...["buma-kids", "buma-teens", "buma-uni"].map(name => ({type: "dir", name})),
        { type: "file", name: "readme" },
        { type: "dir", name: "../bad" },
        { type: "dir", name: "space-club", download_url: "https://example.test/" },
        { type: "dir", name: "wrong-id" },
        { type: "dir", name: "broken" },
        { type: "dir", name: "oversize" },
      ]);
    if (url === raw + "space-club/buma.json") return Response.json(latest);
    if (url === raw + "wrong-id/buma.json") return Response.json(fixture("mismatch"));
    if (url === raw + "oversize/buma.json") return new Response("x".repeat(65537));
    return new Response("invalid json");
  });
  const catalog = await owner.call(route + "/catalog");
  assert.equal(catalog.skipped, 8);
  assert.equal(catalog.modules.length, 1);
  assert.equal(catalog.modules[0].source, marketplace);
  assert.deepEqual(await owner.call(route + "/catalog"), catalog);
  assert.equal(calls.length, 5);
  for (const { url, options } of calls) {
    assert.ok(url.startsWith(raw) || url.startsWith("https://api.github.com/"));
    assert.equal(options.redirect, "error");
    assert.ok(options.headers["User-Agent"]);
    assert.ok(options.signal instanceof AbortSignal);
  }
  const candidate = { ...catalog.modules[0], moduleId: latest.id };
  latest = { ...latest, version: "1.1.0" };
  await owner.call(route, "POST", candidate, 409);
  const fresh = (await owner.call(route + "/catalog")).modules[0];
  assert.equal(fresh.manifest.version, latest.version);
  const fake = await review(owner, { ...latest, name: "Impostor" });
  await owner.call(route, "POST", { ...fake, source: marketplace }, 409);
  await owner.call(route, "POST", { ...fresh, moduleId: latest.id }, 201);
  assert.equal(calls.length, 13);
  await owner.call(route, "POST", { ...fake, previousDigest: fresh.digest }, 409);
  latest = { ...latest, version: "1.2.0" };
  assert.equal((await owner.call(route + "/catalog")).modules[0].digest, fresh.digest);
  const refreshed = await owner.call(route + "/catalog?refresh=1");
  assert.equal(refreshed.modules[0].manifest.version, latest.version);
  assert.deepEqual(await owner.call(route + "/catalog"), refreshed);
});

test("GitHub reviews support root manifests and refuse unsafe URLs or remote redirects", async (t) => {
  const { owner } = await projectHost(t);
  const source = "artist/club";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    if (url === "https://raw.githubusercontent.com/" + source + "/HEAD/buma.json")
      return Response.json(fixture());
    if (url.includes("other")) return Response.redirect("https://example.test/");
    return new Response(null, { status: 404 });
  });
  const reviewUrl = route + "/review";
  for (const repository of [
    "https://github.com.evil.test/artist/club",
    "https://github.com@evil.test/artist/club",
    "https://github.com/artist/..",
    "http://github.com/artist/club",
    "https://github.com/artist/club?x=1",
  ])
    await owner.call(reviewUrl, "POST", { repository }, 400);
  assert.equal(calls.length, 0);
  const {
    modules: [candidate],
  } = await owner.call(reviewUrl, "POST", {
    repository: "https://github.com/artist/club.git",
  });
  assert.equal(candidate.source, source);
  await owner.call(route, "POST", { ...candidate, moduleId: "space-club" }, 201);
  assert.equal(calls.filter((url) => url.endsWith("/HEAD/buma.json")).length, 2);
  await owner.call(reviewUrl, "POST", { repository: "https://github.com/artist/other" }, 502);
  assert.ok(calls.every((url) => new URL(url).hostname === "raw.githubusercontent.com"));
});

test("Third-party module directories only use validated folder names and never replace another source", async (t) => {
  const { owner } = await projectHost(t);
  const source = "artist/modules";
  const raw = "https://raw.githubusercontent.com/" + source + "/HEAD/";
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url === raw + "buma.json") return new Response(null, { status: 404 });
    if (url === "https://api.github.com/repos/" + source + "/contents/modules")
      return Response.json([{ name: "space-club", type: "dir" }]);
    if (url === raw + "modules/space-club/buma.json") return Response.json(fixture());
    throw new Error("Unexpected GitHub URL");
  });
  const local = await review(owner);
  await owner.call(route, "POST", local, 201);
  const {
    modules: [candidate],
  } = await owner.call(route + "/review", "POST", {
    repository: source,
  });
  assert.equal(candidate.source, source);
  assert.equal(candidate.digest, local.digest);
  await owner.call(
    route,
    "POST",
    {
      ...candidate,
      moduleId: local.moduleId,
      previousDigest: local.digest,
    },
    409,
  );
  assert.equal((await owner.call(route)).installed[0].source, "local");
});
