import { starterStyles } from "./styles.js";

export function renderStarter(makers, kind, language = "en") {
  if (!Object.hasOwn(makers, kind)) throw new RangeError("Unknown maker.");
  const lang = /^ms(?:[-_]|$)/i.test(language) ? "ms" : "en";
  const t = (en, ms) => lang === "ms" ? ms : en;
  const { title, intro, label, body, script, css } = makers[kind](t);
  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
<main>
  <header>
    <div class="eyebrow"><span aria-hidden="true"></span>${label}</div>
    <h1>${title}</h1>
    <p>${intro}</p>
  </header>
${body}
</main>
<script src="app.js"></script>
</body>
</html>
`;
  const helpers = `"use strict";

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
`;
  const make = `function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}
`;
  // A scripts-only iframe blocks native form submission, even when the
  // caller intends to prevent navigation. Use local buttons and Enter.
  const forms = `function bindForm(form, save) {
  const commit = () => { if (form.reportValidity()) save(form); };
  form.querySelector("[data-save]").onclick = commit;
  form.onkeydown = event => {
    if (!event.isComposing && event.key === "Enter" && event.target.matches("input")) {
      event.preventDefault();
      commit();
    }
  };
  form.onsubmit = event => { event.preventDefault(); commit(); };
}
`;
  return {
    html,
    css: starterStyles(kind) + "\n" + css.trim() + "\n",
    script: helpers + (script.includes("node(") ? make : "") +
      (body.includes("<form") ? forms : "") + "\n" + script.trim() + "\n",
  };
}
