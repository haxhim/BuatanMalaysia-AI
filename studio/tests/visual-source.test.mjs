import assert from "node:assert/strict";
import test from "node:test";
import { membershipTemplate } from "../shared/member-shop-templates.js";
import {
  applyVisualEdits,
  createVisualModel,
  visualAssetPath,
  visualFrameData,
} from "../shared/visual-source.js";

const imagePath = "assets/uploads/kelas baru.webp";
const imageMarker = "asset:" + "a".repeat(64);
const page = "pages/lesson.html";
const heading =
  '<h1 id="title" class="amber">  Kelas &amp; <br><em lang="ms">Merlimau</em> <a href="./about.html?q=1&amp;x=2">di rumah</a>.</h1>';
const script = '<script>const source = "<em>Merlimau</em>";</script>';
const sheetFile = "styles/theme.css";
const sheet =
  '/* untouched */\n@media (min-width: 600px) { .hero::before { background: linear-gradient(45deg, #111, transparent), URL( "/art/shop.webp" ) center/cover no-repeat; } }\n.end{color:#222}\n';

function fixture(content) {
  return {
    [page]:
      '<!DOCTYPE html>\r\n<html><head><link rel="stylesheet" href="../styles/theme.css"></head><body><main data-bm-visual-ref="custom">' +
      content +
      "</main>" +
      script +
      "</body></html>\r\n",
    [sheetFile]: sheet,
    [imagePath]: imageMarker,
    "scripts/site.js": "/* <em>Merlimau</em> */\r\n",
    "data/resources.json": '[{"id":"private","body":"Private reading text"}]\n',
  };
}

function describe(model, tag, htmlId) {
  const node = model.nodes.find(
    (n) => n.tag === tag && (!htmlId || n.label.includes(" #" + htmlId)),
  );
  assert.ok(node, "Missing " + (htmlId || tag));
  return model.describe(node.id);
}

test("text is patched by literal source span across nested inline tags and entities", () => {
  const files = fixture(
    "<section>" + heading + "<p><em>Merlimau</em></p></section>",
  );
  const model = createVisualModel(files, page);
  const selected = describe(model, "h1");
  assert.deepEqual(
    selected.segments.map((s) => s.text),
    ["Kelas &", "Merlimau", "di rumah", "."],
  );
  const wire = visualFrameData(model);
  assert.notEqual(wire.wire.attribute, "data-bm-visual-ref");
  assert.ok(wire.html.includes(wire.wire.attribute + '="' + selected.id + '"'));
  const changes = { [selected.segments[1].id]: "Al-Quran & <Adab>" };
  const result = applyVisualEdits(files, model, {
    text: changes,
    selectionId: selected.id,
  });
  assert.equal(result.selectionId, selected.id);
  assert.deepEqual(result.files, {
    ...files,
    [page]: files[page].replace(
      '<em lang="ms">Merlimau</em>',
      '<em lang="ms">Al-Quran &amp; &lt;Adab&gt;</em>',
    ),
  });
  assert.ok(files[page].includes(heading));
  assert.equal(
    applyVisualEdits(files, model, {
      text: { [selected.segments[0].id]: "Kelas &" },
    }).files,
    files,
  );
});

test("replacing a picture updates each fallback URL and preserves media and density descriptors", () => {
  const original =
    '<picture><source media="(min-width:40em)" srcset="wide.webp 960w, high.webp 1600w"><img src="old.png" srcset="normal.webp 1x,  retina.webp 2x" alt=' +
    "'Sedia'" +
    " width=960 decoding=async></picture>";
  const files = fixture(original + "<img src=old.png>");
  const model = createVisualModel(files, page),
    img = describe(model, "picture").images[0];
  const url = "../assets/uploads/kelas%20baru.webp";
  const change = applyVisualEdits(files, model, {
    images: { [img.id]: imagePath },
    alts: { [img.id]: "John's <kelas> & meja" },
  });
  const expected = original
    .replaceAll("wide.webp", url)
    .replaceAll("high.webp", url)
    .replace("old.png", url)
    .replace("normal.webp", url)
    .replace("retina.webp", url)
    .replace("'Sedia'", "'John&#39;s &lt;kelas&gt; &amp; meja'");
  assert.equal(change.files[page], files[page].replace(original, expected));
  assert.equal(
    visualAssetPath(files, model, img.id, "/assets/uploads/kelas%20baru.webp"),
    "/" + imagePath,
  );
  assert.equal(change.files[imagePath], imageMarker);
  assert.ok(!change.files[page].includes("base64"));
});

test("only the selected background URL changes inside layered CSS, pseudo elements and inline styles", () => {
  const inline =
    'style="background-image: linear-gradient(to top,#123, transparent), url(&quot;old.webp&quot;); color: red"';
  const files = fixture(
    '<section class="hero" id="inline" ' +
      inline +
      '></section><aside id="bare" style=background:url(old.webp)></aside>',
  );
  const model = createVisualModel(files, page),
    data = visualFrameData(model);
  const hero = describe(model, "section", "inline");
  const [inlineImage] = hero.images;
  const external = data.wire.images.find((i) =>
    i.selectors?.some((s) => s.selector === ".hero" && s.pseudo === "::before"),
  );
  assert.deepEqual(external.conditions, [
    { kind: "media", query: "(min-width: 600px)" },
  ]);
  assert.equal(
    model
      .describe(hero.id, [external.id])
      .images.find((i) => i.id === external.id).sourceFile,
    sheetFile,
  );
  const bare = describe(model, "aside", "bare").images[0];
  const result = applyVisualEdits(files, model, {
    images: {
      [inlineImage.id]: imagePath,
      [bare.id]: imagePath,
      [external.id]: imagePath,
    },
  });
  const relative = "../assets/uploads/kelas%20baru.webp";
  assert.deepEqual(result.files, {
    ...files,
    [page]: files[page]
      .replace("url(&quot;old.webp&quot;)", "url(&quot;" + relative + "&quot;)")
      .replace(
        "style=background:url(old.webp)",
        "style=background:url(&quot;" + relative + "&quot;)",
      ),
    [sheetFile]: sheet.replace(
      'URL( "/art/shop.webp" )',
      'url("' + relative + '")',
    ),
  });
});

test("moving authored siblings preserves intervening markup and reselects the original nested element", () => {
  const a = '<section id="a"><h2>Pertama</h2></section>';
  const b =
    '<section id="b" class="untouched"><article><h3>Bengkel</h3></article></section>';
  const c = '<section id="c"><h2 id="end">Ketiga</h2><p>Last.</p></section>';
  const contents =
    a + "\r\n<!-- tetap di sini -->\r\n" + b + script + "\r\n" + c;
  const files = fixture(contents),
    model = createVisualModel(files, page);
  const first = describe(model, "section", "a"),
    last = describe(model, "section", "c"),
    end = describe(model, "h2", "end");
  const movement = { id: last.id, target: first.id, position: "before" };
  const result = applyVisualEdits(files, model, {
    move: movement,
    selectionId: end.id,
  });
  assert.deepEqual(result.files, {
    ...files,
    [page]: files[page].replace(
      contents,
      c + "\r\n<!-- tetap di sini -->\r\n" + a + script + "\r\n" + b,
    ),
  });
  const next = createVisualModel(result.files, page);
  assert.equal(next.describe(result.selectionId).segments[0].text, "Ketiga");
  const restore = applyVisualEdits(result.files, next, {
    move: {
      id: describe(next, "section", "c").id,
      target: describe(next, "section", "b").id,
      position: "after",
    },
  });
  assert.deepEqual(restore.files, files);
  assert.equal(
    applyVisualEdits(files, model, {
      move: { id: first.id, target: first.id, position: "after" },
    }).files,
    files,
  );
  assert.throws(() =>
    applyVisualEdits(files, model, { move: { id: first.id, direction: "up" } }),
  );
  assert.throws(() =>
    applyVisualEdits(files, model, {
      move: {
        id: first.id,
        target: describe(model, "article").id,
        position: "before",
      },
    }),
  );
});

test("stale source handles cannot write a different page or changed stylesheet", () => {
  const files = fixture(
      '<section class="hero"><img alt="" src="old.webp"></section>',
    ),
    model = createVisualModel(files, page);
  const image = describe(model, "img").images[0],
    bg = visualFrameData(model).wire.images.find(
      (i) => i.kind === "background",
    );
  const htmlConflict = {
    ...files,
    [page]: files[page].replace("old.webp", "recent.webp"),
  };
  assert.throws(
    () =>
      applyVisualEdits(htmlConflict, model, { alts: { [image.id]: "new" } }),
    /source changed/,
  );
  const cssConflict = { ...files, [sheetFile]: sheet + "/* new */" };
  assert.throws(
    () =>
      applyVisualEdits(cssConflict, model, { images: { [bg.id]: imagePath } }),
    /source changed/,
  );
  const independent = {
    ...files,
    "pages/other.html": "<p>Independent edit.</p>",
  };
  assert.equal(
    applyVisualEdits(independent, model, { alts: { [image.id]: "A class" } })
      .files["pages/other.html"],
    independent["pages/other.html"],
  );
  for (const ref of [
    "https://other.invalid/a.webp",
    "data:image/png;base64,aaaa",
    "missing.png",
    "../data/private.png",
    "/assets/uploads/kelas baru.webp?rewrite",
  ]) {
    assert.throws(
      () =>
        applyVisualEdits({ ...files, "data/private.png": imageMarker }, model, {
          images: { [image.id]: ref },
        }),
      /Choose a project image/,
    );
  }
  assert.throws(
    () => applyVisualEdits(files, model, { text: { e123: "Unknown" } }),
    /source changed/,
  );
});

for (const lang of ["en", "ms"]) {
  test(
    "the " +
      lang +
      " membership heading exposes the hero photograph without changing its gradient or member-only content",
    () => {
      const { files } = membershipTemplate(lang),
        model = createVisualModel(files, "index.html");
      const title = describe(model, "h1"),
        original = files["index.html"],
        picture = title.images.find((i) => i.src === "/art/membership.webp");
      assert.ok(picture);
      assert.match(
        files["assets/site.css"],
        /\.club-hero::before\s*\{[^}]+linear-gradient/s,
      );
      const photo = "/art/member-shop/batik.webp";
      const result = applyVisualEdits(files, model, {
        images: { [picture.id]: photo },
      });
      assert.deepEqual(result.files, {
        ...files,
        "index.html": original.replace(
          'src="/art/membership.webp"',
          'src="' + photo + '"',
        ),
      });
    },
  );
}
