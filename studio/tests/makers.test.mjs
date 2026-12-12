import assert from "node:assert/strict";
import test from "node:test";
import { Script } from "node:vm";
import { parse } from "parse5";
import postcss from "postcss";
import { makerSource } from "../shared/makers/index.js";
import { createVisualModel } from "../shared/visual-source.js";
import { safeFiles } from "../server/core.js";
import { validateApp } from "../server/app-data.js";

const packs = {
  kids: ["game", "cartoon", "animation"],
  teens: ["poster", "chat", "portfolio"],
  uni: ["research", "study", "viva"],
  business: ["sales", "pricing", "campaign"],
};

function elements(node) {
  return [node, ...(node.childNodes || []).flatMap(elements)].filter(item => item.tagName);
}

for (const [pack, kinds] of Object.entries(packs)) {
  test(pack + " makers generate distinct bilingual, editable projects with local resources", () => {
    const titles = new Set();
    for (const kind of kinds) {
      for (const lang of ["ms", "en"]) {
        const { html, css, script } = makerSource(kind, lang);
        const files = { "index.html": html, "styles.css": css, "app.js": script };
        safeFiles(files);
        validateApp(files);
        const page = elements(parse(html));
        const byTag = (tag) => page.filter(node => node.tagName === tag);
        const attr = (node, key) => node.attrs.find(a => a.name === key)?.value;
        assert.equal(attr(byTag("html")[0], "lang"), lang);
        assert.equal(byTag("script").length, 1);
        assert.equal(attr(byTag("script")[0], "src"), "app.js");
        assert.equal(byTag("script")[0].childNodes.length, 0);
        assert.equal(attr(byTag("link")[0], "href"), "styles.css");
        assert.ok(!page.some(node => node.attrs.some(a => /^on/.test(a.name))));
        const ids = page.map(node => attr(node, "id")).filter(Boolean);
        assert.equal(new Set(ids).size, ids.length, "duplicate ID in " + kind);
        assert.equal(byTag("h1").length, 1);
        titles.add(byTag("h1")[0].childNodes[0].value);
        assert.ok(byTag("button").length);
        new Script(script);
        postcss.parse(css);
        assert.doesNotMatch(html + script + css, /https?:\/\/|\.innerHTML|\.outerHTML|\blocalStorage\b|\bfetch\(|\beval\(|postMessage/);
        const model = createVisualModel(files, "index.html");
        const heading = model.nodes.find(node => node.tag === "h1");
        assert.ok(model.describe(heading.id).segments.length);
      }
    }
    assert.equal(titles.size, kinds.length * 2);
  });
}

test("only registered maker names can select a starter", () => {
  for (const name of ["constructor", "__proto__", "unknown"]) {
    assert.throws(() => makerSource(name, "ms"), RangeError);
  }
  assert.deepEqual(makerSource("game", "ms-MY"), makerSource("game", "ms"));
});
