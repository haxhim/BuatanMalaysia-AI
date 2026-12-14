import { assetType } from "./project-paths.js";

const limit = 100;
export const queryLimit = 256;

// A basename hit should precede a hit in an unrelated directory name.
function quickOpen(paths, query, matchCase) {
  const key = (s) => matchCase ? s : s.toLowerCase();
  const needle = key(query);
  const matches = [];
  for (const path of paths) {
    const name = key(path);
    if (!name.includes(needle)) continue;
    const base = name.slice(name.lastIndexOf("/") + 1);
    const rank = base === needle ? 0 : base.startsWith(needle) ? 1 :
      base.includes(needle) ? 2 : 3;
    matches.push({ path, from: 0, to: 0, rank });
  }
  matches.sort((a, b) => a.rank - b.rank);
  return { results: matches.slice(0, limit), truncated: matches.length > limit };
}

export function searchProject(files, mode, query, matchCase = false) {
  const results = [];
  if (query.length > queryLimit || /[\r\n]/.test(query))
    return { results, truncated: false };
  const paths = Object.keys(files).filter(path => !assetType(path)).sort();
  if (mode === "file") return quickOpen(paths, query, matchCase);
  if (!query) return { results, truncated: false };

  // Capture offsets in the original casing. Unicode case conversion can
  // change the length of text before a match, e.g. a dotted capital I.
  const literal = query.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
  const pattern = new RegExp(literal, matchCase ? "gu" : "giu");
  for (const path of paths) {
    // CodeMirror counts one UTF-16 position for each line break.
    const source = files[path].replace(/\r\n?/g, "\n");
    let line = 1, start = 0, end = source.indexOf("\n");
    for (const match of source.matchAll(pattern)) {
      if (results.length === limit) return { results, truncated: true };
      const from = match.index, to = from + match[0].length;
      while (end !== -1 && end < from) {
        line++;
        start = end + 1;
        end = source.indexOf("\n", start);
      }
      const lineEnd = end === -1 ? source.length : end;
      results.push({
        path, from, to, line, column: from - start + 1,
        before: (from - start > 30 ? "…" : "") + source.slice(Math.max(start, from - 30), from),
        hit: match[0],
        after: source.slice(to, Math.min(lineEnd, to + 65)) + (lineEnd - to > 65 ? "…" : ""),
      });
    }
  }
  return { results, truncated: false };
}
