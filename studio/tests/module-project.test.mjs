import test from "node:test";
import assert from "node:assert/strict";
import { Script } from "node:vm";
import { parse } from "parse5";
import { moduleDocument, moduleProject } from "../shared/module-project.js";
import { createVisualModel, applyVisualEdits } from "../shared/visual-source.js";
import { safeFiles } from "../server/core.js";
import { validateApp } from "../server/app-data.js";
import { visibleSource } from "../public/app-files.js";

const kinds = ["quiz", "cards", "sequence", "board", "checklist", "budget"];
const words = (value) => ({ en: value + " EN", ms: value + " MS" });
const manifest = {
  schema: 1, id: "test-module", name: "Learning", version: "1.0.0",
  workspace: "kids", theme: "sun", summary: words("Summary"),
  templates: kinds.map((activity) => ({
    activity, id: activity, name: words(activity), goal: words("Goal"),
    items: [1, 2].map((i) => ({
      text: words("Prompt " + i), detail: words("Explanation " + i),
      ...(activity === "quiz" ? { answer: i-1, choices: [words("Yes"), words("No")] } : {}),
      ...(activity === "budget" ? { amount: i*100 } : {}),
    })),
  })),
};

function nodes(node) {
  return [node, ...(node.childNodes || []).flatMap(nodes)];
}

for (const { id, name, goal, items } of manifest.templates) {
  test(id + " produces a standalone preview and one localized, editable Studio project", () => {
    for (const lang of ["en", "ms"]) {
      const project = moduleProject(manifest, id, lang);
      const files = project.files;
      assert.equal(project.name, name[lang]);
      assert.equal(project.description, goal[lang]);
      safeFiles(files);
      validateApp(files);
      assert.deepEqual(Object.keys(visibleSource(files)).sort(), ["app.js", "index.html", "styles.css"]);
      assert.ok(files["README.md"].includes(lang === "ms" ? "Sunting aktiviti" : "Edit the activity"));
      assert.ok(files["AGENTS.md"].includes(lang === "ms" ? "Panduan ejen AI" : "Agent guide"));
      new Script(files["app.js"]);
      const preview = moduleDocument(manifest, id, lang);
      assert.ok(preview.includes('<html lang="' + lang + '">'));
      assert.ok(preview.includes("<style>" + files["styles.css"] + "</style>"));
      assert.ok(preview.includes("<script>" + files["app.js"] + "</script>"));
      assert.ok(preview.includes("default-src 'none'"));
      assert.doesNotMatch(preview, /<link\b|<script\s+src|\bfetch\s*\(|localStorage|postMessage|\.innerHTML/);
      for (const item of items) {
        assert.ok(preview.includes(item.text[lang]));
        assert.ok(preview.includes(item.detail[lang]));
        assert.ok(files["index.html"].includes(item.text[lang]));
        assert.ok(!preview.includes(item.text[lang === "ms" ? "en" : "ms"]));
      }
      const model = createVisualModel(files, "index.html");
      const title = model.nodes.find(node => node.tag === "h1");
      const part = model.describe(title.id).segments[0];
      const updated = applyVisualEdits(files, model, { text: { [part.id]: "New & improved" }, selectionId: title.id });
      assert.ok(updated.files["index.html"].includes("<h1>New &amp; improved</h1>"));
    }
  });
}

test("module text cannot add HTML, executable code or resource URLs", () => {
  const hostile = structuredClone(manifest);
  const text = '</title></script><img src="https://example.invalid"><script>alert(1)</script> & "';
  hostile.name = text;
  hostile.theme = text;
  for (const template of hostile.templates) {
    template.name.ms = template.goal.ms = text;
    template.items[0].text.ms = template.items[0].detail.ms = text;
    if (template.activity === "quiz") template.items[0].choices[0].ms = text;
    const html = moduleDocument(hostile, template.id, "ms-MY");
    const tree = nodes(parse(html));
    const scripts = tree.filter(node => node.tagName === "script");
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].childNodes[0].value, moduleProject(manifest, template.id, "ms").files["app.js"]);
    assert.ok(tree.some(node => node.nodeName === "#text" && node.value === text));
    assert.ok(!tree.some(node => node.attrs?.some(attr => /^(src|href|on.*)$/.test(attr.name))));
  }
});

test("unknown IDs and activity kinds never fall back to a different exercise", () => {
  assert.throws(() => moduleProject(manifest, "absent", "en"), RangeError);
  const unknown = structuredClone(manifest);
  unknown.templates[0].activity = "constructor";
  assert.throws(() => moduleDocument(unknown, "quiz", "ms"), RangeError);
});
