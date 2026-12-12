import assert from "node:assert/strict";
import test from "node:test";
import { EditorState } from "@codemirror/state";
import { queryLimit, searchProject } from "../shared/project-search.js";

test("quick open prioritizes names, accepts directory paths and excludes all media", () => {
  const files = Object.freeze({
    "index/guide.md": "index",
    "z/Index.html": "",
    "a/myindex.js": "",
    "assets/Index.PNG": "asset:foobar",
    "assets/fonts.woff2": "asset:foobar",
    "assets/logo.svg": "index",
  });
  const all = searchProject(files, "file", "index").results;
  assert.deepEqual(all.map(m => m.path), ["z/Index.html", "a/myindex.js", "index/guide.md"]);
  assert.ok(all.every(m => m.from === 0 && m.to === 0));
  assert.equal(searchProject(files, "file", "").results.length, 3);
  assert.equal(searchProject(files, "file", "z/Index", true).results[0].path, "z/Index.html");
  assert.equal(searchProject(files, "file", "z/index", true).results.length, 0);
  assert.equal(searchProject(files, "text", "index").results.length, 1);
  assert.equal(searchProject(files, "text", "asset:").results.length, 0);
});

test("text matches the current draft literally with original casing and no regular expressions", () => {
  const files = Object.assign(Object.create({ "outside.txt": "draft" }), {
    "README.md": "draft Draft\nDRAFT",
    "assets/main.js": "draft [a-z]+.*?\\^$(){}|",
    "database/schema.json": '{"draft":{}}',
  });
  const { results } = searchProject(files, "text", "draft");
  assert.deepEqual(results.map(m => [m.path, m.line, m.column, m.hit]), [
    ["README.md", 1, 1, "draft"],
    ["README.md", 1, 7, "Draft"],
    ["README.md", 2, 1, "DRAFT"],
    ["assets/main.js", 1, 1, "draft"],
    ["database/schema.json", 1, 3, "draft"],
  ]);
  assert.equal(results[1].before, "draft ");
  assert.equal(results[1].after, "");
  assert.equal(searchProject(files, "text", "draft", true).results.length, 3);
  assert.equal(searchProject(files, "text", "[a-z]+.*?\\^$(){}|").results.length, 1);
  files["assets/main.js"] = "unsaved changes";
  assert.equal(searchProject(files, "text", "unsaved").results[0].path, "assets/main.js");
});

test("offsets select exactly the matched text in CodeMirror even after Unicode and mixed line endings", () => {
  const files = { "index.html": "İ😀abc\r\n\r\nabc\r😀abc\n" };
  const { doc } = EditorState.create({ doc: files["index.html"] });
  const { results } = searchProject(files, "text", "abc");
  assert.deepEqual(results.map(m => m.line), [1, 3, 4]);
  for (const m of results) {
    assert.equal(doc.sliceString(m.from, m.to), "abc");
    assert.equal(doc.lineAt(m.from).number, m.line);
  }
});

test("empty queries do not match source, results are capped and snippets stay short", () => {
  const files = { "assets/style.css": "x".repeat(100) };
  for (const value of ["", "\n", "\r", "x".repeat(queryLimit + 1)])
    assert.deepEqual(searchProject(files, "text", value), { results: [], truncated: false });
  assert.equal(searchProject(files, "text", "x").truncated, false);
  files["assets/style.css"] = "x".repeat(100000);
  const { results, truncated } = searchProject(files, "text", "x");
  assert.equal(truncated, true);
  assert.equal(results.length, 100);
  assert.equal(results[99].from, 99);
  assert.equal(results[99].before, "…" + "x".repeat(30));
  assert.equal(results[99].after, "x".repeat(65) + "…");
});
