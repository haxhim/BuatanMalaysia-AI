import { systemTemplate } from "./system-templates.js";
import { membershipTemplate, shopTemplate } from "./member-shop-templates.js";
import { projectGuide } from "./project-guide.js";
import {
  corporateTemplate,
  salesTemplate,
} from "./corporate-sales-templates.js";

function blankTemplate(ms) {
  const name = ms ? "Projek Kosong" : "Blank project",
    title = ms ? "Projek saya" : "My project";
  return {
    name,
    description: ms
      ? "Projek kosong yang menggunakan HTML, CSS dan JavaScript."
      : "An empty HTML, CSS, and JavaScript canvas.",
    files: {
      "index.html":
        '<!doctype html>\n<html lang="' +
        (ms ? "ms" : "en") +
        '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
        title +
        '</title><link rel="stylesheet" href="styles.css"></head><body><main><h1>' +
        title +
        "</h1><p>" +
        (ms
          ? "Sunting halaman ini untuk merealisasikan idea anda."
          : "Edit this page to bring your idea to life.") +
        '</p></main><script src="app.js"></script></body></html>\n',
      "styles.css":
        "* { box-sizing: border-box; }\nbody { margin: 0; background: #fafaf8; color: #162c42; font: 16px/1.55 system-ui, sans-serif; }\nmain { max-width: 44rem; padding: 4rem 1.5rem; margin: 0 auto; }\nh1 { font-size: clamp(2rem, 6vw, 3.5rem); letter-spacing: -0.05em; }\n",
      "app.js":
        "// " +
        (ms
          ? "Tambahkan interaksi projek anda di sini."
          : "Add your project's interactions here.") +
        "\n",
    },
  };
}
function starters(language) {
  const entries = {
    blank: blankTemplate(language === "ms"),
    membership: membershipTemplate(language),
    corporate: corporateTemplate(language),
    sales: salesTemplate(language),
    shop: shopTemplate(language),
    system: systemTemplate(language),
  };
  return Object.fromEntries(Object.entries(entries).map(([key, template]) =>
    [key, projectGuide(key, language, template)]));
}
export const TEMPLATES = starters("en");
const malay = starters("ms");
export const templatesFor = (language = "en") =>
  /^ms(?:[-_]|$)/i.test(language) ? malay : TEMPLATES;
