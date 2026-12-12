export const baseStyle = `:root {
  --ink:#1a2935; --paper:#f1f5f7; --surface:#fff; --soft:#edf2f6;
  --line:#d6dde2; --accent:#13596e; --muted:#526171; --radius:16px;
  --mono:ui-monospace, "SFMono-Regular", Consolas, monospace;
  --serif:Georgia, "Times New Roman", serif;
}
* { box-sizing:border-box; min-width:0 }
[hidden] { display:none!important }
body { margin:0; background:var(--paper); color:var(--ink); font:15px/1.5 system-ui,sans-serif; overflow-wrap:anywhere; font-variant-numeric:tabular-nums }
main { max-width:1180px; margin:auto; padding:clamp(12px,3.2vw,42px) }
footer { color:var(--muted); font-size:12px; padding:20px 0 4px; text-align:center }
h1,h2,h3,p,figure,ul,ol,fieldset { margin:0; padding:0 }
h1,h2,h3 { letter-spacing:-.04em; line-height:1.12; text-wrap:balance }
h1 { font-size:clamp(1.85rem,5vw,3.8rem) }
h2 { font-size:clamp(1.2rem,2.4vw,1.65rem) }
h3 { font-size:1.05rem }
small,.muted { color:var(--muted); font-size:13px }
.kicker { font:600 11px/1.4 var(--mono); text-transform:uppercase; letter-spacing:.11em }
.row { display:flex; flex-wrap:wrap; align-items:center; gap:9px }
.split { justify-content:space-between }
.stack { display:grid; align-content:start; gap:15px }
.grid { display:grid; gap:13px; grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr)) }
.card { background:var(--surface); border:1px solid var(--line); border-radius:var(--radius); padding:clamp(14px,2vw,26px) }
.duo { display:grid; gap:20px; grid-template-columns:minmax(0,1fr) minmax(0,1.18fr); align-items:start }
label { display:grid; gap:5px; font-size:13px; font-weight:650 }
input,select,textarea,button { font:inherit; line-height:1.35; background:var(--surface); color:var(--ink); border:1px solid var(--line); border-radius:9px; padding:9px 11px; min-height:41px; max-width:100% }
input,select,textarea { display:block; width:100%; font-size:16px; font-weight:430; accent-color:var(--accent) }
textarea { resize:vertical; min-height:70px }
input[type=checkbox],input[type=radio] { width:18px; height:18px; min-height:0; margin:0; flex:none }
input[type=range] { padding:0; margin:0; border:0; cursor:pointer }
button,select { cursor:pointer }
button { font-size:14px; font-weight:670; overflow-wrap:anywhere }
button:hover:enabled { border-color:var(--accent); filter:brightness(.96) }
button:disabled { opacity:.5; cursor:default }
.primary,button[aria-pressed=true] { background:var(--accent); border-color:var(--accent); color:white }
.quiet { background:transparent; border-color:transparent; color:var(--accent); font-size:13px; padding:6px 8px; min-height:34px }
:focus-visible { outline:3px solid #288bdd; outline-offset:2px }
svg { display:block; max-width:100%; height:auto }
.error { color:#ab351f; font-size:14px; font-weight:620 }
.error:empty { display:none }
@media(max-width:740px) {
  .duo { grid-template-columns:100%; gap:14px }
  .grid { gap:10px }
}
`;

export function browserTools(t, kind) {
  const base = `"use strict";

const $ = selector => document.querySelector(selector);
function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value != null) node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}
function action(text, onClick, style = "quiet") {
  const button = el("button", { type: "button", class: style }, text);
  button.addEventListener("click", onClick);
  return button;
}
`;
  const form = `
// The Studio preview allows scripts but blocks native form submission.
function bindForm(selector, control, apply) {
  const form = $(selector);
  const button = $(control);
  button.addEventListener("click", () => {
    if (form.reportValidity()) apply(form);
  });
  form.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing || event.repeat) return;
    if (event.target.tagName === "INPUT" ||
        (event.target.tagName === "TEXTAREA" && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      button.click();
    }
  });
}
`;
  const dates = `
// UTC day numbers keep date-only intervals independent of clock changes.
const dayMs = 86400000;
const dateKey = day => new Date(day * dayMs).toISOString().slice(0, 10);
const dayOf = value => Date.parse(value + "T00:00:00Z") / dayMs;
const now = new Date();
const today = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / dayMs);
function dateLabel(day, year = false) {
  return new Date(day * dayMs).toLocaleDateString("${t("en-GB","ms-MY")}", {
    timeZone: "UTC", day: "numeric", month: "short", year: year ? "numeric" : undefined
  });
}
`;
  const copy = `
// Keep a selectable plain-text version for previews that block copying.
function copyText(text) {
  const output = $("#copy-area");
  output.hidden = false;
  output.value = text;
  output.focus();
  output.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  $("#copy-status").textContent = ok ? "${t("Copied.", "Disalin.")}" :
    "${t("Copy the selected text manually.", "Salin teks yang dipilih secara manual.")}";
  output.hidden = ok;
}
function clearCopy() {
  $("#copy-area").hidden = true;
  $("#copy-status").textContent = "";
}
`;
  return base + (["citations", "revision", "survey", "fyp"].includes(kind) ? form : "") +
    (["fyp", "revision"].includes(kind) ? dates : "") +
    (["citations", "internship"].includes(kind) ? copy : "");
}

export function copyBox(t) {
  return `<p id="copy-status" role="status"></p>
    <textarea id="copy-area" aria-label="${t("Text to copy","Teks untuk disalin")}" readonly hidden></textarea>`;
}
