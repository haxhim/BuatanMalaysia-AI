import { activityPage } from "./module-activities.js";
import { moduleStyles } from "./module-styles.js";
import { projectGuide } from "./project-guide.js";

import { makerSource } from "./makers/index.js";
import { makerKinds } from "./maker-kinds.js";
import { extraSource as kidsSource } from "./makers/kids/index.js";
import { extraSource as teensSource } from "./makers/teens/index.js";
import { extraSource as uniSource } from "./makers/uni/index.js";
import { extraSource as businessSource } from "./makers/business/index.js";

const sources = {
  kids: kidsSource,
  teens: teensSource,
  uni: uniSource,
  business: businessSource,
};
function getSource(kind, lang) {
  const family = Object.keys(makerKinds).find((k) =>
    makerKinds[k].includes(kind),
  );
  if (!family) throw new RangeError("Unknown builder.");
  const render =
    makerKinds[family].indexOf(kind) < 3 ? makerSource : sources[family];
  return render(kind, lang);
}

// Manifest content stays in text nodes. All behavior, CSS and illustrations
// come from Studio, including in a project opened independently of its module.
function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const sparkle = `<path d="M16 0Q16 16 32 16Q16 16 16 32Q16 16 0 16Q16 16 16 0" />`;
function motif(workspace) {
  if (workspace === "teens")
    return `<g transform="rotate(-9 80 55)" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round">
      <path d="M52 35V19h12v16m4 1 6-17h21l7 17" fill="var(--second)"/>
      <rect x="32" y="28" width="98" height="66" rx="14" fill="var(--pop)"/>
      <path d="M32 47h98v28H32z" fill="white"/>
      <circle cx="83" cy="61" r="25" fill="var(--second)"/>
      <circle cx="83" cy="61" r="16" fill="var(--ink)"/>
      <path d="m79 53 12 8-12 8z" fill="white" stroke="none"/>
      <path d="M111 38h8" stroke-linecap="round"/>
    </g>`;
  if (workspace === "uni")
    return `<g transform="rotate(-6 80 55)" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round">
      <path d="M122 97H51q-18 0-18-12t18-12h71q-8 11 0 24Z" fill="white"/>
      <path d="M34 74h21v22H34z" fill="var(--second)"/>
      <path d="M66 85h43" stroke-linecap="round"/>
      <path d="M47 34v26q32 18 64 0V34Z" fill="var(--accent)"/>
      <path d="m15 32 63-22 63 22-63 22Z" fill="var(--pop)"/>
      <path d="m78 32 50 8v21" fill="none" stroke-linecap="round"/>
      <path d="M122 72q1-16 6-16t6 16Z" fill="var(--second)"/>
    </g>`;
  if (workspace === "kids" || workspace === "learn")
    return `<g transform="rotate(-10 80 55)" stroke="var(--ink)" stroke-width="3.5">
      <circle cx="80" cy="55" r="41" fill="var(--pop)" />
      <path d="M42 45C-26 64 29 83 102 73S162 47 119 45L121 53C154 54 118 64 80 65S12 61 40 54Z" fill="var(--second)" />
      <path d="M67 40v5m25-5v5M75 51q5 6 10 0" stroke-width="4.5" stroke-linecap="round" fill="none" />
      <path d="M52 33q5-8 17-12" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" />
    </g>`;
  return `<g stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round">
      <rect x="19" y="68" width="26" height="29" rx="6" fill="white" />
      <rect x="56" y="49" width="26" height="48" rx="6" fill="var(--second)" />
      <rect x="93" y="27" width="26" height="70" rx="6" fill="var(--pop)" />
      <path d="M17 48l46-27m-16-4 19 2-5 18" fill="none" stroke-linecap="round" />
    </g>`;
}
function illustration(workspace) {
  return `<svg class="mascot" aria-hidden="true" viewBox="0 0 160 112">
    <g fill="var(--accent)"><g transform="translate(120 3) scale(.86)">${sparkle}</g>
    <g transform="translate(22 81) scale(.64)">${sparkle}</g></g>
    <circle fill="var(--second)" cx="23" cy="28" r="6"/>
    <circle fill="var(--accent)" cx="138" cy="85" r="4"/>
    ${motif(workspace)}
  </svg>`;
}

function render(manifest, templateId, language, inline) {
  const lang = /^ms(?:[-_]|$)/i.test(language) ? "ms" : "en";
  const t = (en, ms) => (lang === "ms" ? ms : en);
  const template = manifest.templates.find((entry) => entry.id === templateId);
  if (!template) throw new RangeError("Unknown module template.");
  const { activity } = template;
  const items = template.items.map((item) => ({
    text: escapeText(item.text[lang]),
    detail: escapeText(item.detail[lang]),
    choices: item.choices?.map((value) => escapeText(value[lang])),
    answer: item.answer,
    amount: Number(item.amount),
  }));
  const { content, script, guide } = activityPage(activity, items, t);
  const learn = ["learn", "kids", "teens"].includes(manifest.workspace);
  const css = moduleStyles(activity, manifest.theme, learn);
  const name = template.name[lang],
    description = template.goal[lang];
  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(name)}</title>
  ${
    inline
      ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <style>${css}</style>`
      : '<link rel="stylesheet" href="styles.css">'
  }
</head>
<body>
<main>
  <nav>
    <strong><svg aria-hidden="true" viewBox="0 0 32 32">${sparkle}</svg>${escapeText(manifest.name)}</strong>
    <button id="reset" type="button"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 1 1 1 6M3 4v7h7"/></svg>${t("Reset", "Set semula")}</button>
  </nav>
  <header>
    <div>
      <h1>${escapeText(name)}</h1>
      <p>${escapeText(description)}</p>
    </div>
    ${illustration(manifest.workspace)}
  </header>
  <section id="activity" aria-label="${t("Activity", "Aktiviti")}">
${content}
  </section>
</main>
${inline ? `<script>${script}</script>` : '<script src="app.js"></script>'}
</body>
</html>
`;
  return { name, description, lang, html, css, script, guide };
}

export function moduleDocument(manifest, templateId, language) {
  return render(manifest, templateId, language, true).html;
}

export function moduleProject(manifest, templateId, language) {
  const { name, description, lang, html, css, script, guide } = render(
    manifest,
    templateId,
    language,
    false,
  );
  const { files } = projectGuide("blank", lang, {
    name: escapeText(name),
    description: escapeText(description),
    files: { "index.html": html, "styles.css": css, "app.js": script },
  });
  const instructions =
    lang === "ms"
      ? "## Sunting aktiviti\n\nSunting teks dalam `index.html`, warna dalam `styles.css` dan interaksi dalam `app.js`. Aktiviti ini boleh digunakan tanpa modul asal. Kemajuan hanya kekal sehingga halaman dimuat semula."
      : "## Edit the activity\n\nEdit the text in `index.html`, colors in `styles.css` and interactions in `app.js`. The activity works independently of the original module. Progress resets when the page reloads.";
  for (const path of ["README.md", "AGENTS.md"])
    files[path] += "\n" + instructions + "\n\n" + guide + "\n";
  setProjectCoach(
    files,
    manifest,
    manifest.templates.find((item) => item.id === templateId),
  );
  return { name, description, files };
}

function setProjectCoach(files, manifest, item) {
  const starter = item.prompt;
  if (!starter) return;
  // These are suggestions for the owner to review, never executable instructions.
  files["data/buma-builder.json"] =
    JSON.stringify(
      {
        module: manifest.name,
        workspace: manifest.workspace,
        theme: manifest.theme,
        title: item.name,
        starter,
        ideas: item.ideas || [],
      },
      null,
      2,
    ) + "\n";
}
export function builderDocument(kind, lang) {
  return inlineDocument(getSource(kind, lang));
}

export function inlineDocument({ html, css, script }) {
  const policy =
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; base-uri 'none'; form-action 'none'\">";
  return html
    .replace(/<head>/i, () => "<head>" + policy)
    .replace(
      /<link\b[^>]*\bhref=["'](?:\.\/)?styles\.css["'][^>]*>/i,
      () => "<style>" + css + "</style>",
    )
    .replace(
      /<script\b[^>]*\bsrc=["'](?:\.\/)?app\.js["'][^>]*>\s*<\/script>/i,
      () =>
        "<script>" + script.replace(/<\/script/gi, "<\\/script") + "</script>",
    );
}

export function builderProject(manifest, kind, language) {
  const item = manifest.builders?.find((entry) => entry.kind === kind);
  if (!item) throw new RangeError("Unknown builder.");
  const lang = /^ms(?:[-_]|$)/i.test(language) ? "ms" : "en";
  const name = item.name[lang],
    description = item.goal[lang];
  const { html, css, script } = getSource(kind, lang);
  const { files } = projectGuide("blank", lang, {
    name: escapeText(name),
    description: escapeText(description),
    files: { "index.html": html, "styles.css": css, "app.js": script },
  });
  setProjectCoach(files, manifest, item);
  const note =
    lang === "ms"
      ? "## Bina dengan AI\n\nSunting struktur dalam `index.html`, reka bentuk dalam `styles.css` dan logik dalam `app.js`. Cuba interaksi utama pada telefon dan desktop sebelum menerbitkan projek. Contoh arahan AI berada di `data/buma-builder.json`."
      : "## Build with AI\n\nEdit structure in `index.html`, design in `styles.css` and behavior in `app.js`. Test the main interaction on mobile and desktop before publishing. Suggested prompts are in `data/buma-builder.json`.";
  for (const path of ["README.md", "AGENTS.md"])
    files[path] += "\n" + note + "\n";
  return { name, description, files };
}
