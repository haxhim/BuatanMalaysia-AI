import { invoice } from "./invoice.js";
import { stock } from "./stock.js";
import { store } from "./store.js";
import { crm } from "./crm.js";
import { cashflow } from "./cashflow.js";
import { brief } from "./brief.js";
import { booking } from "./booking.js";

const apps = { invoice, stock, store, crm, cashflow, brief, booking };

// Each project gets its own editable, dependency-free copies of the utilities it uses.
const base = `* { box-sizing: border-box; min-width: 0; }
body { margin: 0; color: var(--ink); background: var(--paper); font: 15px/1.48 system-ui,sans-serif; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
main { max-width: 1210px; margin: auto; padding: clamp(14px, 3.6vw, 44px); }
h1,h2,h3,p,figure { margin: 0; }
h1,h2,h3 { line-height: 1.12; letter-spacing: -.04em; }
h1 { font-size: clamp(2rem,5vw,3.5rem); }
h2 { font-size: 1.28rem; }
h3 { font-size: 1.04rem; }
small { font-size: .82rem; }
svg { display:block; max-width:100%; }
button,input,select,textarea { color: inherit; background: var(--card); border: 1px solid var(--line); border-radius: var(--r,9px); font: inherit; padding: 9px 12px; min-height: 42px; max-width: 100%; }
button,select { cursor: pointer; }
button { font-weight: 680; font-size: .88rem; line-height: 1.22; }
button.primary { background: var(--action); border-color: var(--action); color: var(--on,#fff); }
button:enabled:hover { border-color: currentColor; filter: brightness(.95); }
button:disabled { cursor: default; opacity: .55; }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 3px solid #2284e2; outline-offset: 2px; }
label { display: grid; gap: 6px; align-content: start; font-size: .82rem; font-weight: 650; }
input,select,textarea { width: 100%; font-size: 1rem; font-weight: 450; }
textarea { resize: vertical; }
[hidden] { display: none !important; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.between { justify-content: space-between; }
.stack { display: grid; gap: 15px; align-content: start; }
.box { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius,18px); padding: clamp(15px,2.2vw,26px); }
.kicker { font-size: .73rem; font-weight: 750; text-transform: uppercase; letter-spacing: .13em; }
.muted,footer { color: var(--muted); }
footer { font-size: .8rem; text-align: center; margin: 25px auto 0; }
[role=alert] { color: var(--err,#a43126); font-weight: 650; }
[role=alert]:empty { display:none; }
`;

function runtime(script) {
  const tools = [
    ["el(", `function el(tag, text, cls) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}`],
    ["button(", `function button(label, click, cls) {
  const b = el("button", label, cls);
  b.type = "button";
  b.addEventListener("click", click);
  return b;
}`],
    ["rm(", `function rm(sen) {
  return (sen < 0 ? "−" : "") + "RM " + (Math.abs(sen) / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}`],
    ["inSen(", String.raw`function inSen(value) {
  const parts = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(value.trim());
  return parts ? Number(parts[1]) * 100 + Number((parts[2] || "").padEnd(2, "0")) : null;
}`],
    ["localDay(", `function localDay(offset = 0) {
  return new Date(Date.now() + 8 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
}`],
  ];
  return '"use strict";\n\nconst $ = id => document.getElementById(id);\n'
    + tools.filter(([key]) => script.includes(key)).map(([, code]) => code).join("\n")
    + "\n\n" + script.trim() + "\n";
}

export function extraSource(kind, lang) {
  if (!Object.hasOwn(apps, kind)) throw new RangeError("Unknown business project.");
  const code = /^ms(?:[-_]|$)/i.test(lang) ? "ms" : "en";
  const t = (en, ms) => code === "ms" ? ms : en;
  const { title, body, css, script } = apps[kind](t);
  const html = `<!doctype html>
<html lang="${code}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
<main>
${body.trim()}
  <footer>${t("Fictional examples · Changes last until you reload the page.", "Contoh rekaan · Perubahan kekal sehingga halaman dimuat semula.")}</footer>
</main>
<script src="app.js"></script>
</body>
</html>
`;
  return { html, css: base + "\n" + css.trim() + "\n", script: runtime(script) };
}
