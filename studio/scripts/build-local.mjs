import "./build-export-kit.mjs";
import { build } from "esbuild";
import { cp, mkdir, writeFile } from "node:fs/promises";
await mkdir("local-dist", { recursive: true });
await cp("public", "local-dist", { recursive: true });
await build({
  entryPoints: ["client/entry.jsx"],
  external: ["/art/*", "/brand/*"],
  bundle: true,
  minify: true,
  outdir: "local-dist/assets",
  entryNames: "studio",
  assetNames: "[name]-[hash]",
  format: "esm",
  target: ["chrome105", "firefox115", "safari16.4"],
  jsx: "automatic",
  loader: { ".woff2": "file", ".woff": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
});
await writeFile(
  "local-dist/index.html",
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Build Locally. Innovate Globally. A browser-based AI project studio by HAX Venture."><title>BuatanMalaysia AI · Workspace</title><link rel="icon" type="image/png" sizes="64x64" href="/brand/icon.png"><link rel="stylesheet" href="/assets/studio.css"></head><body><div id="root"></div><script type="module" src="/assets/studio.js"></script></body></html>',
);
