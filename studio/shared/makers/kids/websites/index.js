import habits from "./habits.js";
import pet from "./pet.js";
import market from "./market.js";
import train from "./train.js";
import library from "./library.js";
import museum from "./museum.js";
import planes from "./instrument.js";
import post from "./post.js";
import village from "./village.js";
import radio from "./radio.js";

export const websites = [
  {
    id: "kids-amir-cloud-pet",
    name: { en: "Amir’s Cloud Cub", ms: "Si Gebu Kesayangan Amir" },
    goal: {
      en: "Care for Amir’s floating cloud cub. Feed, play, wash and rest to earn tiny outfits.",
      ms: "Jaga Si Gebu, anak awan Amir. Beri makan, ajak bermain, mandikan dan tidurkan untuk membuka aksesori."
    }
  },
  {
    id: "kids-sunshine-week",
    name: { en: "My Sunshine Week", ms: "Minggu Ceria Saya" },
    goal: {
      en: "Tick off simple everyday habits and grow a flower for each day of the week.",
      ms: "Tandakan amalan harian yang mudah dan kembangkan sekuntum bunga bagi setiap hari dalam seminggu."
    }
  },
  {
    id: "kids-kuih-market",
    name: { en: "Little Kuih Market", ms: "Pasar Kuih Mini" },
    goal: {
      en: "Choose local treats, fill a basket and work out your change using play money.",
      ms: "Pilih kuih tempatan, isi bakul dan kira baki wang menggunakan duit mainan."
    }
  },
  {
    id: "kids-island-rail",
    name: { en: "Island Rail Club", ms: "Kelab Rel Pulau" },
    goal: {
      en: "Plan a railway journey on an imaginary island and make a ticket for your route.",
      ms: "Rancang perjalanan kereta api di pulau rekaan dan sediakan tiket untuk laluan pilihan."
    }
  },
  {
    id: "kids-reading-tree",
    name: { en: "The Reading Tree", ms: "Pohon Bacaan" },
    goal: {
      en: "Explore a shelf of original stories, bookmark favourites and track reading progress.",
      ms: "Terokai rak cerita asli, tandakan bacaan kegemaran dan lihat kemajuan membaca."
    }
  },
  {
    id: "kids-fossil-museum",
    name: { en: "Tiny Fossil Museum", ms: "Muzium Fosil Mini" },
    goal: {
      en: "Tour illustrated exhibits, inspect fossils and collect stamps in your field journal.",
      ms: "Lawati pameran bergambar, perhatikan fosil dan kumpul cap dalam jurnal lapangan."
    }
  },
  {
    id: "kids-plane-hangar",
    name: { en: "Paper Plane Hangar", ms: "Hangar Kapal Terbang Kertas" },
    goal: {
      en: "Follow folding diagrams, try different paper planes and compare their flight distances.",
      ms: "Ikut gambar rajah lipatan, cuba pelbagai kapal terbang kertas dan bandingkan jarak penerbangan."
    }
  },
  {
    id: "kids-holiday-post",
    name: { en: "Holiday Post Office", ms: "Pejabat Pos Cuti" },
    goal: {
      en: "Make a holiday postcard with illustrated scenery, a stamp and a short greeting.",
      ms: "Cipta poskad cuti dengan pemandangan bergambar, setem dan ucapan ringkas."
    }
  },
  {
    id: "kids-village-planner",
    name: { en: "Build a Kampung", ms: "Bina Kampung" },
    goal: {
      en: "Design a miniature village with houses, rice fields and ponds. Try the neighbourhood challenges.",
      ms: "Susun rumah, sawah dan kolam di kampung mini. Cuba cabaran reka bentuk kejiranan."
    }
  },
  {
    id: "kids-rain-radio",
    name: { en: "Rainforest Radio", ms: "Radio Hutan Hujan" },
    goal: {
      en: "Blend sounds of rain, wind, waves and crickets. Set a timer for a reading or drawing session.",
      ms: "Gabungkan bunyi hujan, angin, ombak dan cengkerik. Tetapkan masa untuk membaca atau melukis."
    }
  }
];

const makers = {
  "kids-amir-cloud-pet": pet,
  "kids-sunshine-week": habits,
  "kids-kuih-market": market,
  "kids-island-rail": train,
  "kids-reading-tree": library,
  "kids-fossil-museum": museum,
  "kids-plane-hangar": planes,
  "kids-holiday-post": post,
  "kids-village-planner": village,
  "kids-rain-radio": radio
};

export function websiteSource(id,lang="en") {
  const entry = websites.find(site=>site.id===id);
  if(!entry) throw new RangeError("Unknown kids website.");
  const language = lang === "ms" ? "ms" : "en";
  const t=(en,ms)=>language==="ms"?ms:en;
  const {body,css,script}=makers[id](t);
  return {
    html: `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${entry.name[language]}</title>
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
    css: `* { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
body { margin: 0; font: 500 16px/1.5 ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif; overflow-wrap: anywhere; }
main { width: min(100%,1100px); margin: auto; padding: clamp(14px,3vw,36px); }
h1,h2,h3,p,figure { margin:0; }
svg { display: block; max-width:100%; }
button,input,select,textarea { font:inherit; color:inherit; }
button { cursor:pointer; border:0; padding:10px 14px; border-radius:12px; min-height:42px; font-size:.94rem; font-weight:720; touch-action:manipulation; }
button:disabled { opacity:.55; cursor:default; }
:focus-visible { outline:3px solid #3261f2; outline-offset:3px; box-shadow:0 0 0 3px #fff; }
${css.trim()}
@media (prefers-reduced-motion:reduce) {
  *, *::before, *::after { animation:none !important; transition:none !important; scroll-behavior:auto !important; }
}
`,
    script: `"use strict";

const $ = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));

${script.trim()}
`
  };
}
