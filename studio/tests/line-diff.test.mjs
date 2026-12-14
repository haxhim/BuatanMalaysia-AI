import assert from "node:assert/strict";
import test from "node:test";
import { lineDiff } from "../shared/line-diff.js";

test("a replacement shows both line numbers and keeps source text intact", () => {
  const before = "const a = 1;\r\n\told();\r\n∎";
  const after = "const a = 1;\r\n\tnewFn('é');\r\n\n∎";
  assert.deepEqual(lineDiff(before, after), {
    added: 2,
    removed: 1,
    pages: 1,
    coarse: false,
    rows: [
      { kind: "same", oldLine: 1, newLine: 1, text: "const a = 1;\r\n" },
      { kind: "remove", oldLine: 2, newLine: null, text: "\told();\r\n" },
      { kind: "add", oldLine: null, newLine: 2, text: "\tnewFn('é');\r\n" },
      { kind: "add", oldLine: null, newLine: 3, text: "\n" },
      { kind: "same", oldLine: 3, newLine: 4, text: "∎" },
    ],
  });
});

test("new files, emptied files and changes to line endings count real lines", () => {
  const source = "hi\r\n\n";
  assert.equal(lineDiff(undefined, source).added, 2);
  assert.equal(lineDiff(source, "").removed, 2);
  assert.equal(lineDiff(source, source).rows.length, 0);
  assert.equal(lineDiff(undefined, "").added, 0);
  for (const [before, after] of [["x", "x\n"], ["a\n", "a\r\n"], ["\r\n", "\r"]]) {
    const diff = lineDiff(before, after);
    assert.equal(diff.added, 1);
    assert.equal(diff.removed, 1);
    assert.deepEqual(diff.rows.map(row => row.text), [before, after]);
  }
});

test("repeated lines and reordered blocks round-trip through a shortest edit path", () => {
  // Enumerate small files independently of the algorithm under test.
  const inputs = [""];
  for (let bits = 2; bits < 64; bits++)
    inputs.push(bits.toString(2).slice(1).split("").map(x => x + "\n").join(""));
  for (const a of inputs) {
    for (const b of inputs) {
      if (a === b) continue;
      const { added, removed, rows } = lineDiff(a, b);
      const old = rows.filter(row => row.kind !== "add");
      const next = rows.filter(row => row.kind !== "remove");
      assert.equal(old.map(row => row.text).join(""), a);
      assert.equal(next.map(row => row.text).join(""), b);
      assert.ok(old.every((row, i) => row.oldLine === i + 1));
      assert.ok(next.every((row, i) => row.newLine === i + 1));
      // Use the simple LCS recurrence as a reference for minimal edit counts.
      const common = (i, j) => !i || !j ? 0
        : old[i - 1].text === next[j - 1].text ? 1 + common(i - 1, j - 1)
        : Math.max(common(i - 1, j), common(i, j - 1));
      const kept = common(old.length, next.length);
      assert.equal(removed, old.length - kept);
      assert.equal(added, next.length - kept);
    }
  }
});

test("sparse edits in long files keep context and correct offsets after folds", () => {
  const before = "\n".repeat(90_000);
  const after = "\n".repeat(9) + "a\n" + "\n".repeat(89_980) + "b\n" + "\n".repeat(11);
  const diff = lineDiff(before, after);
  assert.equal(diff.coarse, false);
  assert.equal(diff.pages, 1);
  assert.equal(diff.added, 2);
  assert.equal(diff.removed, 0);
  assert.deepEqual(diff.rows.filter(row => row.kind === "add").map(row => row.newLine), [10, 89_991]);
  assert.deepEqual(diff.rows.filter(row => row.kind === "gap").map(row => row.hidden), [6, 89_974, 8]);
  assert.ok(diff.rows.length < 30);
});

test("full rewrites have a bounded preview and retain the shared edges", () => {
  const before = "first\n" + "x\n".repeat(45_000) + "last\n";
  const after = "first\n" + "y\n".repeat(44_999) + "last\n";
  const diff = lineDiff(before, after);
  assert.equal(diff.pages, 376);
  assert.equal(diff.coarse, true);
  assert.equal(diff.added, 44_999);
  assert.equal(diff.removed, 45_000);
  assert.ok(diff.rows.length <= 240);
  assert.equal(diff.rows[0].text, "first\n");
  const inserted = lineDiff(undefined, after);
  assert.equal(inserted.coarse, false);
  assert.equal(inserted.added, 45_001);
  assert.equal(inserted.pages, 188);
  assert.ok(inserted.rows.length <= 240);
});

test("line numbers continue across review pages without skipping a change", () => {
  const before = "head\n" + "a\n".repeat(243) + "tail\n";
  const after = "head\n" + "b\n".repeat(350) + "tail\n";
  const pages = [0, 1, 2].map(page => lineDiff(before, after, page));
  assert.ok(pages.every(diff => diff.pages === 3 && diff.added === 350 && diff.removed === 243));
  assert.equal(pages[1].rows[0].oldLine, 241);
  const rows = pages.flatMap(diff => diff.rows);
  assert.equal(rows.filter(row => row.kind !== "add").map(row => row.text).join(""), before);
  assert.equal(rows.filter(row => row.kind !== "remove").map(row => row.text).join(""), after);
});
