import { beat } from "./beat.js";
import { film } from "./film.js";
import { fashion } from "./fashion.js";
import { arcade } from "./arcade.js";
import { zine } from "./zine.js";
import { podcast } from "./podcast.js";
import { club } from "./club.js";

const makers = { beat, film, fashion, arcade, zine, podcast, club };

const base = `* { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
body { margin: 0; font: 16px/1.45 system-ui, sans-serif; background: var(--bg); color: var(--ink); overflow-wrap: anywhere; }
main { width: min(1140px, 100%); margin: auto; padding: clamp(12px, 3.5vw, 44px); }
h1, h2, h3, p, figure { margin: 0; }
h1, h2, h3 { line-height: 1.04; letter-spacing: -.04em; }
h1 { font-size: clamp(1.85rem, 5.2vw, 4.5rem); }
h2 { font-size: clamp(1.25rem, 2.8vw, 2rem); }
button, input, select, textarea { border: 1px solid var(--line); background: transparent; color: inherit; border-radius: 9px; padding: 10px 12px; font: inherit; min-height: 40px; }
button { cursor: pointer; font-weight: 720; font-size: 14px; line-height: 1.25; touch-action: manipulation; overflow-wrap: anywhere; }
button:disabled { opacity: .45; cursor: default; }
button:enabled:hover { border-color: currentColor; filter: brightness(1.08); }
button:enabled:active { transform: translateY(1px); }
:focus-visible { outline: 3px solid var(--focus, var(--accent)); outline-offset: 3px; }
label { display: grid; gap: 6px; font-weight: 650; font-size: 13px; }
input, textarea, select { width: 100%; font-size: 16px; font-weight: 470; }
textarea { resize: vertical; line-height: 1.5; }
select, input[type=range] { cursor: pointer; }
input[type=range] { padding: 0; margin: 0; min-height: 26px; accent-color: var(--accent); }
svg, canvas { display: block; width: 100%; }
.row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.split { justify-content: space-between; }
.stack { display: grid; gap: 15px; align-content: start; }
.grow { flex: 1 1 120px; }
.mono { font: 700 12px/1.4 ui-monospace, monospace; letter-spacing: .08em; text-transform: uppercase; }
`;

const common = `"use strict";
const id = name => document.getElementById(name);
`;
const dom = `function el(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function button(text, run, label) {
  const item = el("button", text);
  item.type = "button";
  if (label) {
    item.title = label;
    item.setAttribute("aria-label", label);
  }
  item.addEventListener("click", run);
  return item;
}
`;

export function extraSource(kind, lang) {
  if (!Object.hasOwn(makers, kind)) throw new RangeError("Unknown teen project.");
  lang = /^ms(?:[-_]|$)/i.test(lang) ? "ms" : "en";
  const t = (en, ms) => lang === "ms" ? ms : en;
  const { title, body, css, script } = makers[kind](t);
  return {
    html: `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
<main>
${body.trim()}
</main>
<script src="app.js"></script>
</body>
</html>
`,
    css: base + "\n" + css.trim() + "\n",
    script: common + (script.includes("button(") ? dom : "") + "\n" + script.trim() + "\n",
  };
}
