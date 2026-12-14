import * as kids from "./makers/kids/websites/index.js";
import * as teens from "./makers/teens/websites/index.js";
import * as uni from "./makers/uni/websites/index.js";
import * as business from "./makers/business/websites/index.js";
import { websiteModules } from "./maker-kinds.js";
import { projectGuide } from "./project-guide.js";
import { inlineDocument } from "./module-project.js";

// Only reviewed, locally shipped code runs here. The browser receives the
// bilingual descriptions and loads the chosen preview on demand.
const packs = { kids, teens, uni, business };
export function websiteListing({ id, workspace }) {
  return Object.hasOwn(websiteModules, workspace) &&
    websiteModules[workspace] === id
    ? { websites: packs[workspace].websites }
    : {};
}

export function websiteStarter(manifest, id, language, preview = false) {
  const item = websiteListing(manifest).websites?.find(
    (entry) => entry.id === id,
  );
  if (!item) return null;
  const lang = /^ms(?:[-_]|$)/i.test(language) ? "ms" : "en";
  const source = packs[manifest.workspace].websiteSource(id, lang);
  if (preview) return { html: inlineDocument(source) };
  const name = item.name[lang],
    description = item.goal[lang];
  const { files } = projectGuide("blank", lang, {
    name,
    description,
    files: {
      "index.html": source.html,
      "styles.css": source.css,
      "app.js": source.script,
    },
  });
  const note =
    lang === "ms"
      ? "## Templat laman web\n\nSunting kandungan dalam `index.html`, rupa dalam `styles.css` dan interaksi dalam `app.js`. Cuba fungsi utama pada telefon dan komputer. Projek ini menggunakan data contoh dan boleh digunakan selepas modul dibuang."
      : "## Website template\n\nEdit the content in `index.html`, appearance in `styles.css` and interactions in `app.js`. Try the main features on a phone and desktop. This project uses sample data and works independently after you remove the module.";
  for (const path of ["README.md", "AGENTS.md"])
    files[path] += "\n" + note + "\n";
  return { name, description, files };
}
