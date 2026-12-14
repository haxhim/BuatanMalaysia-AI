import { society, events, exchange } from "./community.js";
import { dining, shuttle, library } from "./services.js";
import { journal, gallery, volunteer } from "./culture.js";
import { theatre } from "./theatre.js";

const text = (en, ms) => ({ en, ms });
const catalogue = [
  {
    id: "uni-astronomy-society", build: society,
    name: text("Campus astronomy society", "Persatuan astronomi kampus"),
    goal: text("Meet the astronomy club and plan a night of stargazing on campus.",
      "Kenali kelab astronomi dan rancang sesi cerapan bintang di kampus."),
  },
  {
    id: "uni-event-guide", build: events,
    name: text("Campus weekend guide", "Panduan hujung minggu kampus"),
    goal: text("Explore student events, filter by interest and save a personal weekend itinerary.",
      "Terokai acara pelajar, tapis mengikut minat dan susun jadual hujung minggu sendiri."),
  },
  {
    id: "uni-hostel-exchange", build: exchange,
    name: text("Residence hall exchange", "Pertukaran barang kolej kediaman"),
    goal: text("Browse pre-loved room essentials and arrange a swap with another resident.",
      "Cari kelengkapan bilik terpakai dan rancang pertukaran dengan penghuni lain."),
  },
  {
    id: "uni-night-market", build: dining,
    name: text("Campus night market", "Pasar malam kampus"),
    goal: text("Explore food stalls, adjust portions and plan a pickup with an itemised total in ringgit.",
      "Terokai gerai makanan, ubah bilangan hidangan dan rancang pengambilan dengan jumlah terperinci dalam ringgit."),
  },
  {
    id: "uni-shuttle-map", build: shuttle,
    name: text("Campus shuttle routes", "Laluan bas kampus"),
    goal: text("Pick two stops on an illustrated route map, compare directions and find the next departure.",
      "Pilih dua hentian pada peta bergambar, bandingkan arah dan semak waktu bas seterusnya."),
  },
  {
    id: "uni-library-rooms", build: library,
    name: text("Library study rooms", "Bilik belajar perpustakaan"),
    goal: text("Explore study spaces, check available times and try booking a library room.",
      "Terokai ruang belajar, semak slot yang tersedia dan cuba tempah bilik perpustakaan."),
  },
  {
    id: "uni-student-press", build: journal,
    name: text("Student newspaper", "Akhbar mahasiswa"),
    goal: text("Read campus reporting by section and curate a personal reading list.",
      "Baca laporan kampus mengikut ruangan dan pilih artikel untuk senarai bacaan sendiri."),
  },
  {
    id: "uni-art-walk", build: gallery,
    name: text("Student art exhibition", "Pameran seni mahasiswa"),
    goal: text("Tour a student exhibition, view original prints up close and explore the stories behind them.",
      "Lawati pameran seni mahasiswa, perbesar karya cetakan dan selami kisah di sebaliknya."),
  },
  {
    id: "uni-volunteer-hub", build: volunteer,
    name: text("Campus volunteer hub", "Pusat sukarelawan kampus"),
    goal: text("Find community projects, plan volunteer shifts and check for time clashes.",
      "Cari projek komuniti, susun syif sukarelawan dan semak pertindihan waktu."),
  },
  {
    id: "uni-student-theatre", build: theatre,
    name: text("Student theatre season", "Musim teater mahasiswa"),
    goal: text("Discover three student productions, choose a performance and build a sample ticket from the seating plan.",
      "Terokai tiga pementasan mahasiswa, pilih waktu persembahan dan bina tiket contoh melalui pelan tempat duduk."),
  },
];

export const websites = catalogue.map(({id, name, goal}) => ({id, name, goal}));

const reset = `*,
*::before,
*::after { box-sizing: border-box; min-width: 0; }
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
h1, h2, h3, p, figure, ul, ol { margin: 0; padding: 0; }
input, select, textarea, button { color: inherit; font: inherit; max-width: 100%; }
button, select { cursor: pointer; }
button:disabled { cursor: not-allowed; }
svg { display: block; max-width: 100%; }
[hidden] { display: none !important; }
:focus-visible { outline: 3px solid #2e8eee; outline-offset: 3px; }
`;

// A fragment in a srcdoc frame can resolve against the parent URL.
const navigate = `
document.addEventListener("click", event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (!anchor || event.defaultPrevented) return;
  event.preventDefault();
  const fragment = anchor.getAttribute("href").slice(1);
  const destination = fragment ? document.getElementById(fragment) : document.body;
  if (destination) destination.scrollIntoView({block:"start"});
});
`;

export function websiteSource(id, lang) {
  const site = catalogue.find(entry => entry.id === id);
  if (!site) throw new RangeError("Unknown university website.");
  const language = /^ms(?:[-_]|$)/i.test(lang) ? "ms" : "en";
  const t = (en, ms) => language === "ms" ? ms : en;
  const { title, body, css, script } = site.build(t);
  return {
    html: `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
${body.trim()}
<script src="app.js"></script>
</body>
</html>
`,
    css: reset + "\n" + css.trim() + "\n",
    script: script.trim() + "\n" + (body.includes('href="#') ? navigate : ""),
  };
}
