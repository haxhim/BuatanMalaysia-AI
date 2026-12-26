import assert from "node:assert/strict";
import test from "node:test";
import { checkProject, inspectSource, searchProject } from "../server/agent-tools.js";
import { templatesFor } from "../shared/templates.js";

const media = "asset:" + "a".repeat(64);
const files = Object.freeze({
  "index.html": '<script src="app.js"></script><img src="photo.png">',
  "app.js": "const text = '[a].*';\r\n  // [A].*",
  "photo.png": media,
  "notes.txt": "[a].*",
});

test("search uses literal source positions, an optional exact path and the saved file map", async () => {
  const search = searchProject(files);
  const query = "[a].*";
  const { matches, nextOffset } = await search.execute({ query });
  assert.equal(nextOffset, null);
  assert.deepEqual(
    matches.map(({ path, line, column }) => [path, line, column]),
    [["app.js", 1, 15], ["app.js", 2, 6], ["notes.txt", 1, 1]],
  );
  assert.equal(matches[1].offset, files["app.js"].indexOf("[A]"));
  const single = await search.execute({ query, path: "app.js", caseSensitive: true });
  assert.deepEqual(single.matches, matches.slice(0, 1));
  assert.equal((await search.execute({ query: "asset:" })).matches.length, 0);
  for (const path of ["photo.png", "constructor", "__proto__", "../app.js", "other.txt"])
    assert.match((await search.execute({ query, path })).error, /text file/);
  assert.equal(search.inputSchema.safeParse({ query: "" }).success, false);
  assert.equal(search.inputSchema.safeParse({ query: "x".repeat(161) }).success, false);
});

test("search pages have bounded snippets and resume without duplicates", async () => {
  const search = searchProject({ "one.js": "x".repeat(19), "two.js": "x".repeat(90000) });
  const first = await search.execute({ query: "x" });
  assert.equal(first.matches.length, 20);
  assert.equal(first.matches.at(-1).path, "two.js");
  assert.equal(first.nextOffset, first.matches.length);
  const second = await search.execute({ query: "x", offset: first.nextOffset });
  assert.equal(second.matches[0].offset, 1);
  assert.ok(second.matches.every(({ text }) => text.length <= 101));
  const tail = await search.execute({ query: "x", offset: 90018 });
  assert.equal(tail.matches.length, 1);
  assert.equal(tail.nextOffset, null);
  const escaped = await searchProject({ "data.txt": "\0".repeat(5000) }).execute({ query: "\0" });
  assert.ok(escaped.nextOffset > 0 && JSON.stringify(escaped).length < 10240);
});

test("syntax checks locate errors without executing source or reading CSS source maps", () => {
  const result = inspectSource({
    "app.js": "const ok = 1;\nconst x = ;",
    "style.css": "a {}\n.b {",
    "data/seed.json": '{\n"x": }',
    "index.html": '<img src="photo.png" src="photo.png">',
    "photo.png": media,
    "other.js": 'throw Error("must not run")',
    "maps.css": "body {} /*# sourceMappingURL=data:application/json;base64,invalid */",
    "README.md": "const = ;",
  });
  assert.equal(result.checked, 6);
  assert.equal(result.ok, false);
  assert.equal(result.truncated, false);
  assert.deepEqual(
    result.diagnostics.map(({ code, line }) => [code, line]),
    [["js", 2], ["css", 2], ["json", 2], ["html", 1]],
  );
  assert.equal(result.diagnostics[0].column, 11);
  assert.equal(result.diagnostics[0].path, "app.js");
  assert.ok(result.diagnostics.every((d) => d.column > 0 && d.message));
});

test("HTML checks use Studio clean routes and public assets, including inline scripts and styles", () => {
  const source = {
    "index.html": '<a href="pages/lesson?week=1#today">Lesson</a>',
    "pages/lesson.html": [
      '<a href="../">Home</a><img src="../images/first%20lesson.png">',
      '<a href="https://example.org/">Site</a><a href="#done">Done</a>',
      '<img src="/art/member-shop/tote.webp"><img src="data:image/png;base64,AAAA">',
      '<script type="application/ld+json">{}</script>',
      '<a href="missing">Next</a>',
      '<link rel="stylesheet" href="missing.css">',
      '<script src="../data/secret.json"></script>',
      '<img src="../missing.png">',
      '<script>let x = ;</script>',
      '<style>body {</style>',
    ].join("\n"),
    "data/secret.json": "{}",
    "images/first lesson.png": media,
  };
  const { diagnostics } = inspectSource(source);
  assert.deepEqual(
    diagnostics.map(({ code, line }) => [line, code]).sort(([a], [b]) => a - b),
    [[5, "link"], [6, "asset"], [7, "asset"], [8, "asset"], [9, "js"], [10, "css"]],
  );
  assert.ok(diagnostics.every((d) => d.path === "pages/lesson.html"));
  const many = inspectSource({ "index.html": '<a href="absent">Test</a>'.repeat(500) });
  assert.equal(many.diagnostics.length, 16);
  assert.equal(many.truncated, true);
});

test("dry-run validates the proposed snapshot, supports repair and reports each result before returning", async () => {
  const logs = [];
  const check = checkProject(files, async (result) => {
    await Promise.resolve();
    logs.push(result);
  });
  const edit = { name: "app.js", find: "'[a].*'", replace: "" };
  const invalid = await check.execute({ edits: [edit] });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.diagnostics[0].code, "js");
  const repaired = await check.execute(check.inputSchema.parse({
    files: [{ name: "new.js", content: "let count = 0;" }],
    edits: [
      { ...edit, replace: "'fixed'" },
      { name: "index.html", find: "app.js", replace: "new.js" },
    ],
  }));
  assert.deepEqual(repaired, { ok: true, checked: 3, diagnostics: [], truncated: false });
  assert.deepEqual(logs, [invalid, repaired]);
  assert.equal((await check.execute({})).checked, 2);
  assert.match(files["app.js"], /'\[a\]\.\*'/);
  assert.equal(Object.hasOwn(files, "new.js"), false);
});

test("dry-run enforces exact edits, schema limits, supported paths and the project's own media", async () => {
  const check = checkProject(files);
  const target = { name: "app.js", find: "absent", replace: "fixed" };
  for (const change of [
    { edits: [target] },
    { edits: [{ ...target, find: "." }] },
    { files: [{ name: "../oops.js", content: "let x" }] },
    { files: [{ name: "database/schema.json", content: "[]" }] },
    { files: [{ name: "other.png", content: "asset:" + "b".repeat(64) }] },
  ]) {
    const result = await check.execute(change);
    assert.equal(result.ok, false);
    assert.equal(result.checked, 0);
    assert.ok(result.error && result.error.length <= 400);
  }
  assert.equal(check.inputSchema.safeParse({ edits: Array(129).fill(target) }).success, false);
});

test("all English and Malay starters and valid assignment targets pass checks", () => {
  for (const lang of ["en", "ms"])
    for (const project of Object.values(templatesFor(lang)))
      assert.deepEqual(inspectSource(project.files).diagnostics, [], project.name);
  // The fashion project assigns each palette to several fields in one statement.
  assert.equal(inspectSource({ "app.js": '[id("base").value,id("ink").value] = palettes[i];' }).ok, true);
});

test("Clarifications reject secrets, permission prompts, duplicate options and mixed proposals", async () => {
  const { pendingQuestion } = await import("../server/agent-questions.js");
  const call = (question, options = []) => ({toolName:"ask_user", input:{questions:[{question,options}]}});
  const interpret = (...toolCalls) => pendingQuestion({steps:[{toolCalls}], toolCalls, text:""}, []);
  for (const prompt of ["Enter your PIN", "Kata laluan?", "Share your API key", "May I run the tests?",
    "Please approve this change", "Boleh saya jalankan arahan ini?", "Sila luluskan", "  "])
    assert.throws(() => interpret(call(prompt)), /invalid or unsafe/);
  const valid = call("Which colour?", ["Orange","Green"]);
  assert.equal(interpret(valid).questions[0].question, "Which colour?");
  for (const options of [["X", " x "], ["x","y","z","1","2"], ["password"], [""], ["x".repeat(121)]])
    assert.throws(() => interpret(call("Which?", options)), /invalid or unsafe/);
  for (const other of [valid, {toolName:"propose_files"}, {toolName:"replace_selection"}])
    assert.throws(() => interpret(valid, other), /invalid or unsafe/);
  for (const questions of [[], Array(4).fill(valid.input.questions[0])])
    assert.throws(() => interpret({toolName:"ask_user", input:{questions}}), /invalid or unsafe/);
});
