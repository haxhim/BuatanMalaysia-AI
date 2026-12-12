import { music } from "./music.js";
import { puzzle } from "./puzzle.js";
import { storybook } from "./storybook.js";
import { paint } from "./paint.js";
import { space } from "./space.js";
import { garden } from "./garden.js";
import { puppet } from "./puppet.js";

const studios = { music, puzzle, storybook, paint, space, garden, puppet };

export function extraSource(kind, lang = "en") {
  if (!Object.hasOwn(studios, kind)) throw new RangeError("Unknown kids project.");
  const locale = /^ms(?:[-_]|$)/i.test(lang) ? "ms" : "en";
  const t = (en, ms) => locale === "ms" ? ms : en;
  const { title, body, css, script } = studios[kind](t);
  return {
    html: `<!doctype html>
<html lang="${locale}">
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
    script: `"use strict";

const byId = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));

${script.trim()}
`,
    css: `* { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
body {
  margin: 0;
  font: 500 16px/1.5 ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif;
  overflow-wrap: anywhere;
}
main { width: min(100%, 1060px); margin: auto; padding: clamp(13px, 3.6vw, 38px); }
h1,h2,h3,p,figure { margin: 0; }
h1,h2,h3 { line-height: 1.07; text-wrap: balance; }
h1 { font-size: clamp(1.9rem, 5vw, 3.5rem); letter-spacing: -.055em; font-weight: 900; }
h2 { font-size: clamp(1.25rem,3vw,1.8rem); letter-spacing: -.035em; }
p { text-wrap: pretty; }
small { font-size: .83rem; }
button,input,select { font: inherit; color: inherit; }
button,select {
  cursor: pointer;
  background: transparent;
  border: 1px solid;
  font-size: .93rem;
  font-weight: 750;
  line-height: 1.25;
  min-height: 43px;
  padding: 9px 14px;
  border-radius: 13px;
  touch-action: manipulation;
}
button:disabled { opacity: .5; cursor: default; }
button:enabled:hover { filter: brightness(1.09); }
button:focus-visible, input:focus-visible, select:focus-visible, [tabindex]:focus-visible {
  outline: 3px solid #1171f1; outline-offset: 3px; box-shadow: 0 0 0 3px white;
}
input[type=range] { padding: 0; margin: 0; min-height: 34px; cursor: pointer; }
svg,canvas { display: block; width: 100%; }
.row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.spread { justify-content: space-between; }
.kicker { font-size: .75rem; text-transform: uppercase; letter-spacing: .14em; font-weight: 850; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
${css.trim()}
`,
  };
}
