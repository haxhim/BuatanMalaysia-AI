import { cup } from "./cup.js";
import { festival } from "./festival.js";
import { canteen } from "./canteen.js";
import { debate } from "./debate.js";
import { stories } from "./stories.js";
import { trail } from "./trail.js";
import { swap } from "./swap.js";
import { nature } from "./nature.js";
import { repair } from "./repair.js";
import { futures } from "./futures.js";

export const websites = [
  {
    id: "teens-shuttle-cup",
    name: { en: "Court 15 · Badminton Cup", ms: "Gelanggang 15 · Piala Badminton" },
    goal: {
      en: "Follow the doubles draw, score rallies and see who wins the school badminton cup.",
      ms: "Ikuti undian beregu, catat mata setiap rali dan lihat siapa yang menjuarai piala badminton sekolah.",
    },
  },
  {
    id: "teens-arts-festival",
    name: { en: "GEMA! · School Arts Festival", ms: "GEMA! · Festival Seni Sekolah" },
    goal: {
      en: "Explore the programme, pick your favourite acts and plan a day across stages without clashes.",
      ms: "Terokai acara, pilih persembahan kegemaran dan susun jadual antara pentas tanpa pertindihan masa.",
    },
  },
  {
    id: "teens-kantin",
    name: { en: "Rehat · School Canteen", ms: "Rehat · Kantin Sekolah" },
    goal: {
      en: "Browse an illustrated local menu, build a meal within budget and check your recess order slip.",
      ms: "Lihat menu bergambar, pilih hidangan mengikut bajet dan semak slip pesanan waktu rehat.",
    },
  },
  {
    id: "teens-debate-floor",
    name: { en: "Dewan · Youth Debate", ms: "Dewan · Debat Remaja" },
    goal: {
      en: "Explore motions from both sides, test a rebuttal and build a speaking brief for your next debate.",
      ms: "Teliti usul dari kedua-dua pihak, cuba sanggah hujah dan sediakan nota untuk debat seterusnya.",
    },
  },
  {
    id: "teens-kisah-malam",
    name: { en: "Kisah Malam · Story Library", ms: "Kisah Malam · Pustaka Cerpen" },
    goal: {
      en: "Read illustrated short fiction and make choices that lead to different endings.",
      ms: "Baca cerpen bergambar dan tentukan jalan cerita melalui pilihan yang membawa kepada pengakhiran berbeza.",
    },
  },
  {
    id: "teens-art-trail",
    name: { en: "Jejak Rona · Town Art Trail", ms: "Jejak Rona · Jejak Seni Bandar" },
    goal: {
      en: "Follow an illustrated town map, uncover local stories and collect a stamp at each stop.",
      ms: "Ikuti peta bandar bergambar, terokai kisah setempat dan kumpul cop di setiap persinggahan.",
    },
  },
  {
    id: "teens-book-swap",
    name: { en: "Buku Balik · Book Exchange", ms: "Buku Balik · Pertukaran Buku" },
    goal: {
      en: "Find a new read on the community shelves and propose a swap using fictional books.",
      ms: "Cari bahan bacaan di rak komuniti dan cadangkan pertukaran menggunakan judul rekaan.",
    },
  },
  {
    id: "teens-nature-guide",
    name: { en: "Rimba · Wildlife Field Guide", ms: "Rimba · Panduan Hidupan Liar" },
    goal: {
      en: "Identify wildlife from illustrated clues and record what you spot in a field journal.",
      ms: "Kenal pasti hidupan liar melalui petunjuk bergambar dan catat pemerhatian dalam jurnal lapangan.",
    },
  },
  {
    id: "teens-reuse-lab",
    name: { en: "Lipat Lab · Creative Reuse", ms: "Lipat Lab · Bengkel Guna Semula" },
    goal: {
      en: "Choose materials you have and follow illustrated steps to turn them into something useful.",
      ms: "Pilih bahan yang ada dan ikuti panduan bergambar untuk menghasilkan barangan berguna.",
    },
  },
  {
    id: "teens-career-paths",
    name: { en: "Orbit · Discover Careers", ms: "Orbit · Teroka Kerjaya" },
    goal: {
      en: "Match interests to careers, compare a typical day and try a sample task at home.",
      ms: "Padankan minat dengan kerjaya, bandingkan rutin harian dan cuba tugasan contoh di rumah.",
    },
  },
];

const generators = {
  "teens-shuttle-cup": cup,
  "teens-arts-festival": festival,
  "teens-kantin": canteen,
  "teens-debate-floor": debate,
  "teens-kisah-malam": stories,
  "teens-art-trail": trail,
  "teens-book-swap": swap,
  "teens-nature-guide": nature,
  "teens-reuse-lab": repair,
  "teens-career-paths": futures,
};

const reset = `*,
*::before,
*::after { box-sizing: border-box; min-width: 0; }
[hidden] { display: none !important; }
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
h1, h2, h3, h4, p, figure { margin: 0; }
button, select, input, textarea { font: inherit; color: inherit; }
button, summary, select { cursor: pointer; }
button { overflow-wrap: anywhere; touch-action: manipulation; }
button:disabled { cursor: default; }
svg { display: block; max-width: 100%; }
:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
`;

export function websiteSource(id, lang = "en") {
  const info = websites.find((item) => item.id === id);
  if (!info) throw new RangeError("Unknown Buma Teens website.");
  lang = lang === "ms" ? "ms" : "en";
  const t = (en, ms) => lang === "ms" ? ms : en;
  const { body, css, script } = generators[id](t);
  return {
    html: `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${info.name[lang]}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
${body.trim()}
<script src="app.js"></script>
</body>
</html>
`,
    css: reset + "\n" + css.trim() + "\n",
    script: '"use strict";\n\n' + script.trim() + "\n",
  };
}
