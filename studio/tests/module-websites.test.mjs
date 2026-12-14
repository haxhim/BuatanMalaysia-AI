import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Script } from "node:vm";
import postcss from "postcss";
import { safeFiles } from "../server/core.js";
import { validateApp } from "../server/app-data.js";
import { inspectSource } from "../server/agent-tools.js";
import { visibleSource } from "../public/app-files.js";
import { websiteModules, allMakerKinds } from "../shared/maker-kinds.js";
import { websiteListing, websiteStarter } from "../shared/module-websites.js";
import { createVisualModel } from "../shared/visual-source.js";
import { projectHost } from "./project-host-fixture.mjs";

test("Each Buma pack has ten independent bilingual websites with local previews and editable source", () => {
  const ids = new Set(allMakerKinds);
  const scripts = { en: new Set(), ms: new Set() };
  for (const [workspace, id] of Object.entries(websiteModules)) {
    const pack = { workspace, id };
    const { websites } = websiteListing(pack);
    assert.equal(websites.length, 10);
    for (const site of websites) {
      assert.match(site.id, new RegExp("^" + workspace + "-[a-z0-9-]+$"));
      assert.ok(!ids.has(site.id) && site.id.length <= 48, site.id);
      ids.add(site.id);
      for (const lang of ["ms", "en"]) {
        const label = site.id + " " + lang;
        const { name, description, files } = websiteStarter(
          pack,
          site.id,
          lang,
        );
        assert.equal(name, site.name[lang]);
        assert.equal(description, site.goal[lang]);
        assert.ok(name.length >= 2 && name.length <= 55, label);
        assert.ok(description.length >= 3 && description.length <= 155, label);
        assert.doesNotMatch(name + description, /[<>]/);
        safeFiles(files);
        validateApp(files);
        const report = inspectSource(files);
        assert.ok(report.ok, label + " " + JSON.stringify(report));
        assert.deepEqual(Object.keys(visibleSource(files)).sort(), [
          "app.js",
          "index.html",
          "styles.css",
        ]);
        assert.match(
          files["index.html"],
          new RegExp("<html lang=[\"']" + lang + "[\"']"),
        );
        assert.ok(createVisualModel(files, "index.html").nodes.length, label);
        assert.match(files["AGENTS.md"], /styles\.css/);
        new Script(files["app.js"]);
        postcss.parse(files["styles.css"]);
        scripts[lang].add(files["app.js"]);
        const { html } = websiteStarter(pack, site.id, lang, true);
        assert.match(html, /Content-Security-Policy/);
        assert.ok(
          html.includes("<style>" + files["styles.css"] + "</style>"),
          label,
        );
        assert.ok(
          html.includes("<script>" + files["app.js"] + "</script>"),
          label,
        );
        assert.doesNotMatch(
          html,
          /<script[^>]+src=|\b(?:fetch|eval)\(|\.innerHTML\s*=|\blocalStorage\b|\bpostMessage\b/i,
        );
        const jpeg = readFileSync(
          new URL(
            "../public/makers/" + site.id + "-" + lang + ".jpg",
            import.meta.url,
          ),
        );
        assert.equal(jpeg.readUInt16BE(0), 0xffd8, label);
      }
    }
  }
  assert.equal(scripts.en.size, 40);
  assert.equal(scripts.ms.size, 40);
  assert.deepEqual(websiteListing({ id: "club", workspace: "kids" }), {});
  assert.deepEqual(websiteListing({ id: "buma-kids", workspace: "uni" }), {});
  assert.deepEqual(
    websiteListing({ id: "buma-uni", workspace: "constructor" }),
    {},
  );
});

const words = { ms: "Langit", en: "Sky" };
const manifest = {
  schema: 1,
  id: "buma-kids",
  version: "1.1.0",
  name: "Buma Kids",
  summary: words,
  theme: "sun",
  workspace: "kids",
  templates: [
    {
      id: "sky",
      name: words,
      goal: words,
      activity: "cards",
      items: [1, 2].map(() => ({ text: words, detail: words })),
    },
  ],
};

test("Only active owners can open a module website. Personal copies and deployments survive removal.", async (t) => {
  const { owner, browser } = await projectHost(t);
  const other = browser();
  await other.call("/api/auth/guest", "POST", {}, 201);
  const {
    modules: [review],
  } = await owner.call("/api/integrations/review", "POST", { manifest });
  assert.deepEqual(review.manifest, manifest);
  assert.equal(review.websites.length, 10);
  const { id } = await owner.call(
    "/api/integrations",
    "POST",
    { ...review, moduleId: manifest.id },
    201,
  );
  const moduleWebsite = review.websites[0].id;
  const params = { integration: id, moduleWebsite, deploy: false };
  const path = "/api/integrations/" + id;
  const preview = path + "/websites/" + moduleWebsite;
  const save = "/api/templates/from-website";
  const sites = (await owner.call("/api/overview")).integrations[0].websites;
  assert.deepEqual(sites, review.websites);
  assert.deepEqual(
    (await owner.call("/api/integrations")).installed[0].websites,
    sites,
  );
  await owner.call(
    "/api/projects",
    "POST",
    { ...params, moduleTemplate: "sky" },
    400,
  );
  await owner.call(
    "/api/projects",
    "POST",
    { ...params, moduleBuilder: "paint" },
    400,
  );
  await owner.call("/api/projects", "POST", { moduleWebsite }, 400);
  await owner.call(
    save,
    "POST",
    { integration: id, moduleTemplate: "sky" },
    400,
  );
  const foreign = websiteListing({ id: "buma-teens", workspace: "teens" })
    .websites[0].id;
  await owner.call(path + "/websites/" + foreign, "GET", null, 400);
  await owner.call(save, "POST", { ...params, moduleWebsite: foreign }, 400);
  for (const client of [other, owner]) {
    if (client === owner) await owner.call(path, "PATCH", { enabled: false });
    await client.call(preview, "GET", null, 404);
    await client.call(save, "POST", params, 404);
    await client.call("/api/projects", "POST", params, 404);
  }
  await owner.call(path, "PATCH", { enabled: true });
  const original = websiteStarter(manifest, moduleWebsite, "ms");
  assert.deepEqual(
    await owner.call(preview + "?lang=ms"),
    websiteStarter(manifest, moduleWebsite, "ms", true),
  );
  const snapshot = await owner.call(save + "?lang=ms", "POST", params, 201);
  assert.equal(snapshot.language, "ms");
  assert.equal(snapshot.name, original.name);
  const clone = "/api/templates/" + snapshot.id + "/create";
  await other.call(clone, "POST", {}, 404);
  const { id: project } = await owner.call(
    "/api/projects?lang=ms",
    "POST",
    { ...params, name: "Amir" },
    201,
  );
  const route = "/api/projects/" + project;
  const changed = { ...original.files, "index.html": "<h1>My edit</h1>" };
  await owner.call(route, "PATCH", { files: changed, revision: 1 });
  await owner.call(path, "DELETE", {});
  await owner.call(preview, "GET", null, 404);
  assert.equal(
    (await owner.call(route)).project.files["index.html"],
    changed["index.html"],
  );
  const { id: copied } = await owner.call(
    clone + "?lang=en",
    "POST",
    { deploy: true },
    201,
  );
  const copy = "/api/projects/" + copied;
  assert.deepEqual((await owner.call(copy)).project.files, original.files);
  const { deployment } = await owner.call(copy + "/deployment");
  assert.deepEqual(
    (await other.call(deployment.path + "_bundle")).files,
    visibleSource(original.files),
  );
});
