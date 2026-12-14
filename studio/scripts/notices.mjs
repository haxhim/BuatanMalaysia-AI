import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";
const roots = [
  "react",
  "react-dom",
  "next",
  "vinext",
  "lucide-react",
  "codemirror",
  "@codemirror/lang-html",
  "@codemirror/lang-css",
  "@codemirror/lang-javascript",
  "@codemirror/lang-json",
  "@codemirror/theme-one-dark",
  "@fontsource-variable/dm-sans",
  "@fontsource/ibm-plex-mono",
  "fflate",
  "parse5",
  "postcss",
  "postcss-value-parser",
  "ai",
  "@ai-sdk/openai-compatible",
  "@ai-sdk/openai",
  "@ai-sdk/anthropic",
  "zod",
  "drizzle-orm",
  "jose",
];
const groups = new Map(),
  seen = new Set();
function include(dir) {
  if (seen.has(dir)) return;
  seen.add(dir);
  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const name = pkg.name + " " + pkg.version;
  let found = false;
  for (const file of readdirSync(dir, { withFileTypes: true }))
    if (
      file.isFile() &&
      /^(licen[sc]e|copying|notice)([.-].*)?$/i.test(file.name)
    ) {
      const contents = readFileSync(path.join(dir, file.name), "utf8").trim();
      if (contents) {
        if (!groups.has(contents)) groups.set(contents, new Set());
        groups.get(contents).add(name);
        found = true;
      }
    }
  if (!found) {
    const label =
      "License declared in package metadata: " +
      (typeof pkg.license === "string"
        ? pkg.license
        : "See upstream distribution");
    if (!groups.has(label)) groups.set(label, new Set());
    groups.get(label).add(name);
  }
  for (const dep of Object.keys(pkg.dependencies || {})) {
    let parent = dir;
    while (parent !== path.dirname(parent)) {
      const candidate = path.join(parent, "node_modules", dep);
      if (existsSync(path.join(candidate, "package.json"))) {
        include(candidate);
        break;
      }
      parent = path.dirname(parent);
    }
  }
}
for (const name of roots) include(path.resolve("node_modules", name));
const chunks = [
  "BuatanMalaysia AI · By HAX Venture\n\nUpstream software and typeface notices",
];
for (const [body, names] of groups)
  chunks.push([...names].sort().join("\n") + "\n\n" + body);
const nextCompiled = path.resolve("node_modules/next/dist/compiled");
if (existsSync(nextCompiled))
  for (const dir of readdirSync(nextCompiled, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    for (const file of readdirSync(path.join(nextCompiled, dir.name)))
      if (/^license(?:\.txt|\.md)?$/i.test(file))
        chunks.push(
          "Next.js bundled component — " +
            dir.name +
            "\n\n" +
            readFileSync(path.join(nextCompiled, dir.name, file), "utf8"),
        );
  }
writeFileSync(
  "public/notices.txt",
  chunks.join("\n\n----------------------------------------\n\n") + "\n",
);
