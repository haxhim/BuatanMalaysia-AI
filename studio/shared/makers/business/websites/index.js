import { cafe } from "./cafe.js";
import { tailor } from "./tailor.js";
import { cleaning } from "./cleaning.js";
import { rattan } from "./rattan.js";
import { stay } from "./stay.js";
import { nursery } from "./nursery.js";
import { cycle } from "./cycle.js";
import { photo } from "./photo.js";
import { florist } from "./florist.js";
import { printStudio } from "./print.js";

const sites = {
  "business-batu-kopi": cafe,
  "business-suri-tailor": tailor,
  "business-embun-cleaning": cleaning,
  "business-lilit-rattan": rattan,
  "business-teluk-lima": stay,
  "business-teduh-nursery": nursery,
  "business-roda-kecil": cycle,
  "business-ruang-dua": photo,
  "business-kuntum-florist": florist,
  "business-cap-ombak": printStudio,
};

export const websites = [
  {
    id: "business-batu-kopi",
    name: { en: "Batu Kopi · Ipoh coffee house", ms: "Batu Kopi · Kopitiam Ipoh" },
    goal: {
      en: "Browse breakfast favourites, explore hot and iced drinks and learn how to order local coffee.",
      ms: "Terokai menu sarapan, pilih minuman panas atau sejuk dan pelajari cara memesan kopi tempatan.",
    },
  },
  {
    id: "business-suri-tailor",
    name: { en: "Suri · Bespoke baju kurung", ms: "Suri · Tempahan baju kurung" },
    goal: {
      en: "Preview kurung silhouettes and fabric colours, compare sizes and explore the tailoring process.",
      ms: "Padankan potongan kurung dan warna kain, bandingkan saiz serta kenali proses jahitan.",
    },
  },
  {
    id: "business-embun-cleaning",
    name: { en: "Embun · Home cleaning services", ms: "Embun · Khidmat cuci rumah" },
    goal: {
      en: "Check coverage by postcode, compare cleaning plans and see what the crew covers in each room.",
      ms: "Semak liputan mengikut poskod, bandingkan pakej cucian dan lihat senarai kerja bagi setiap ruang.",
    },
  },
  {
    id: "business-lilit-rattan",
    name: { en: "Lilit · Handwoven rattan furniture", ms: "Lilit · Perabot anyaman rotan" },
    goal: {
      en: "Explore a craft workshop, compare furniture designs and try different finishes on each piece.",
      ms: "Kenali bengkel anyaman, bandingkan reka bentuk perabot dan cuba kemasan berbeza pada setiap perabot.",
    },
  },
  {
    id: "business-teluk-lima",
    name: { en: "Teluk Lima · Island retreat", ms: "Teluk Lima · Penginapan pulau" },
    goal: {
      en: "Find a cottage for your group and explore the island activities at a Terengganu retreat.",
      ms: "Cari chalet mengikut saiz kumpulan dan terokai aktiviti di sebuah pulau di Terengganu.",
    },
  },
  {
    id: "business-teduh-nursery",
    name: { en: "Teduh · Plant nursery", ms: "Teduh · Nurseri tanaman" },
    goal: {
      en: "Match indoor plants to your light and care routine, then explore each plant’s growing needs.",
      ms: "Pilih pokok mengikut cahaya dan rutin penjagaan di rumah serta semak keperluan setiap tanaman.",
    },
  },
  {
    id: "business-roda-kecil",
    name: { en: "Roda Kecil · Bicycle shop", ms: "Roda Kecil · Kedai basikal" },
    goal: {
      en: "Discover a neighbourhood bicycle shop, its bikes and local rides for different cycling styles.",
      ms: "Kenali kedai basikal kejiranan, pilihan basikal dan kayuhan setempat mengikut gaya berbasikal.",
    },
  },
  {
    id: "business-ruang-dua",
    name: { en: "Ruang Dua · Photography studio", ms: "Ruang Dua · Studio fotografi" },
    goal: {
      en: "Explore a photographic portfolio, compare visual treatments and discover the studio’s services.",
      ms: "Terokai portfolio fotografi, bandingkan gaya visual dan lihat perkhidmatan yang ditawarkan oleh studio.",
    },
  },
  {
    id: "business-kuntum-florist",
    name: { en: "Kuntum · Flower atelier", ms: "Kuntum · Kedai bunga" },
    goal: {
      en: "Explore bouquets for different occasions, preview a personal gift card and learn how to care for the flowers.",
      ms: "Pilih jambangan mengikut acara, pratonton kad ucapan sendiri dan pelajari cara menjaga bunga.",
    },
  },
  {
    id: "business-cap-ombak",
    name: { en: "Cap Ombak · Risograph print studio", ms: "Cap Ombak · Studio cetakan risograf" },
    goal: {
      en: "Experiment with two-colour printing, explore paper options and see how a risograph studio makes a poster.",
      ms: "Cuba cetakan dua warna, terokai pilihan kertas dan lihat cara studio risograf menghasilkan poster.",
    },
  },
];

const base = `* { box-sizing: border-box; min-width: 0; }
body { margin: 0; overflow-wrap: anywhere; }
button, input, select, textarea { font: inherit; color: inherit; }
button, select, summary { cursor: pointer; }
svg { display: block; max-width: 100%; }
[hidden] { display: none !important; }
h1, h2, h3, p, figure { margin: 0; }
:focus-visible { outline: 3px solid currentColor; outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; animation: none !important; }
}`;

// In an opaque srcdoc frame a relative hash can resolve to the containing page.
// Keep section links inside the website, including when previewed without Studio.
const anchors = `document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented) return;
  event.preventDefault();
  const target = document.getElementById(link.getAttribute("href").slice(1));
  if (!target) return;
  target.scrollIntoView({ block: "start" });
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
});`;

export function websiteSource(id, lang) {
  if (!Object.hasOwn(sites, id)) throw new RangeError("Unknown business website.");
  const language = lang === "ms" ? "ms" : "en";
  const t = (en, ms) => language === "ms" ? ms : en;
  const site = websites.find(item => item.id === id);
  const { body, css, script } = sites[id](t);
  const html = `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${site.name[language]}</title>
  <meta name="description" content="${site.goal[language]}">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
${body.trim()}
<script src="app.js"></script>
</body>
</html>
`;
  return {
    html,
    css: base + "\n\n" + css.trim() + "\n",
    script: '"use strict";\n\n' + anchors + "\n\n" + script.trim() + "\n",
  };
}
