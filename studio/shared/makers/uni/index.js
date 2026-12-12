import { citations } from "./citations.js";
import { survey } from "./survey.js";
import { lab } from "./lab.js";
import { fyp } from "./fyp.js";
import { campus } from "./campus.js";
import { revision } from "./revision.js";
import { internship } from "./internship.js";
import { baseStyle, browserTools } from "./shared.js";

const builders = { citations, survey, lab, fyp, campus, revision, internship };

export function extraSource(kind, lang) {
  if (!Object.hasOwn(builders, kind)) return null;
  const language = lang === "ms" ? "ms" : "en";
  const t = (en, ms) => language === "ms" ? ms : en;
  const { title, body, css, script } = builders[kind](t);
  const html = `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
<main>
${body.trim()}
  <footer>${t("Fictional examples. Changes last until you reload this page.", "Contoh rekaan. Perubahan kekal sehingga halaman dimuat semula.")}</footer>
</main>
<script src="app.js"></script>
</body>
</html>
`;
  return {
    html,
    css: baseStyle + "\n" + css.trim() + "\n",
    script: browserTools(t, kind) + "\n" + script.trim() + "\n",
  };
}
