import { test } from "node:test";
import assert from "node:assert/strict";
import { Script } from "node:vm";
import { parse } from "parse5";
import postcss from "postcss";
import { allMakerKinds, makerKinds } from "../shared/maker-kinds.js";
import { builderDocument, builderProject } from "../shared/module-project.js";
import { safeFiles } from "../server/core.js";
import { validateApp } from "../server/app-data.js";
import { visibleSource } from "../public/app-files.js";
import { createVisualModel } from "../shared/visual-source.js";

const text = (en, ms) => ({ en, ms });
const prompt = text(
  "Tell me how to add an extra option to this project.",
  "Terangkan cara menambah pilihan baharu dalam projek ini.",
);
function tags(node) {
  return [node, ...(node.childNodes || []).flatMap(tags)].filter(
    (n) => n.tagName,
  );
}

test("Every official maker has a unique route and unsupported kinds cannot select a template", () => {
  assert.equal(new Set(allMakerKinds).size, 40);
  for (const kind of ["constructor", "__proto__", "outside"])
    assert.throws(() => builderDocument(kind, "en"), RangeError);
  assert.throws(
    () => builderProject({ builders: [] }, "game", "ms"),
    RangeError,
  );
});

for (const [workspace, kinds] of Object.entries(makerKinds))
  test(
    workspace + " has ten independent, editable AI starters in both languages",
    () => {
      assert.equal(kinds.length, 10);
      const manifest = {
        workspace,
        name: "Buma " + workspace,
        theme: "sun",
        builders: kinds.map((kind) => ({
          kind,
          name: text(kind, "Projek " + kind),
          goal: text("Try the controls.", "Cuba kawalan."),
          prompt,
          ideas: [
            text("Change the style.", "Ubah gaya."),
            text("Add a chart.", "Tambah carta."),
          ],
        })),
      };
      for (const lang of ["ms", "en"]) {
        const scripts = new Set();
        for (const kind of kinds) {
          const { files } = builderProject(manifest, kind, lang);
          safeFiles(files);
          validateApp(files);
          assert.deepEqual(Object.keys(visibleSource(files)).sort(), [
            "app.js",
            "index.html",
            "styles.css",
          ]);
          assert.equal(
            JSON.parse(files["data/buma-builder.json"]).starter[lang],
            prompt[lang],
          );
          assert.doesNotMatch(
            files["index.html"],
            /Tell me how to add|Terangkan cara menambah/,
          );
          assert.ok(
            createVisualModel(files, "index.html").nodes.length > 0,
            kind,
          );
          postcss.parse(files["styles.css"]);
          const script = files["app.js"];
          new Script(script);
          assert.ok(script.length > 160, kind);
          scripts.add(script);
          const preview = builderDocument(kind, lang);
          const dom = tags(parse(preview));
          const code = dom.filter((el) => el.tagName === "script");
          assert.equal(code.length, 1, kind);
          assert.equal(code[0].childNodes[0].value, script, kind);
          assert.ok(
            preview.includes("<style>" + files["styles.css"] + "</style>"),
            kind,
          );
          assert.ok(preview.includes("default-src 'none'"));
          assert.ok(preview.includes('<html lang="' + lang + '">'), kind);
          assert.ok(
            !dom.some(
              (el) =>
                el.tagName === "link" ||
                el.attrs.some((a) => /^on/i.test(a.name)),
            ),
            kind,
          );
          assert.doesNotMatch(
            script,
            /\bfetch\s*\(|\.innerHTML|\beval\s*\(|\blocalStorage\b|postMessage/,
          );
        }
        assert.equal(scripts.size, 10);
      }
    },
  );
