import { pageRoute } from "../public/app-files.js";
import { corporateDesign, salesDesign } from "./corporate-sales-styles.js";
import { corporateClient, salesClient } from "./corporate-sales-tools.js";
// These factories return the actual files shown in the studio editor and included in exports.
const escape = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const variant = (language) => (language === "ms" ? (en, ms) => ms : (en) => en);
function pageDocument(language, title, description, assetBase, body) {
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="stylesheet" href="${assetBase}assets/styles.css">
  <script defer src="${assetBase}assets/app.js"></script>
</head>
<body>
${body}
</body>
</html>
`;
}
const commonStyles = `@font-face { font-family:"DM Sans"; src:url("/art/fonts/dm-sans-variable.woff2") format("woff2"); font-weight:100 1000; font-style:normal; font-display:swap; }
* { box-sizing: border-box; }
html { color-scheme: light; scroll-behavior: smooth; }
body { margin: 0; }
img { display: block; max-width: 100%; }
input, select, textarea, button { font: inherit; }
input, select, textarea { min-width: 0; }
a { color: inherit; text-underline-offset: .22em; }
button, summary { cursor: pointer; }
button:disabled { cursor: progress; opacity: .65; }
:focus-visible { outline: 3px solid #cf8b32; outline-offset: 4px; }
[hidden] { display: none !important; }
.skip { position: absolute; left: .8rem; top: .8rem; z-index: 3; transform: translateY(-180%); background: white; color: #14251f; padding: .75rem; }
.skip:focus { transform: none; }
.wrap { width: min(100% - 2.6rem, 72rem); margin-inline: auto; }
h1, h2, h3, p { margin: 0; overflow-wrap: break-word; }
h1, h2, h3 { text-wrap: balance; }
form label { display: grid; gap: .32rem; }
input, textarea, select { width: 100%; border: 1px solid var(--line); border-radius: .3rem; background: white; color: #18241e; padding: .7rem .8rem; }
textarea { resize: vertical; min-height: 7rem; }
.fields { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 1rem; }
.fields > .full { grid-column: 1/-1; }
.fields > label { font-size: .88rem; font-weight: 600; }
.feedback { border-left: 3px solid var(--accent); padding: .65rem .9rem; margin-top: 1rem; font-size: .95rem; }
.feedback.error { border-color: #a13a32; color: #842a25; }
header .mobile-menu { display:none; }
@media (max-width: 800px) {
  header .wrap { position:relative; }
  header .desktop-nav { display:none !important; }
  header .mobile-menu { display:block; position:static; border:0; padding:0; }
  header .mobile-menu summary { list-style:none; padding:.45rem .8rem; min-height:2.55rem; display:flex; align-items:center; gap:.55rem; border:1px solid currentColor; border-radius:.25rem; }
  header .mobile-menu summary::after { content:"☰"; }
  header .mobile-menu summary::-webkit-details-marker { display:none; }
  header .mobile-menu nav { display:grid; min-width:min(19rem,100%); margin:0; gap:0; position:absolute; z-index:10; right:0; top:calc(100% - .25rem); background:#fcfcf5; border:1px solid var(--line); box-shadow:0 .65rem 1.5rem #142a2024; padding:.35rem; }
  header .mobile-menu nav a { display:block; padding:.6rem .7rem !important; min-height:2.5rem; text-decoration:none; }
}
@media (max-width: 550px) { .wrap { width: min(100% - 1.8rem, 72rem); } .fields { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }`;
const corporateCss = commonStyles + corporateDesign;

export function corporateTemplate(language = "en") {
  const lang = language === "ms" ? "ms" : "en";
  const t = variant(lang),
    brand = "Arus Rantau";
  const name = t("Corporate website", "Laman korporat");
  const description = t(
    "A Malaysian infrastructure company with service, company, careers, editorial and enquiry pages.",
    "Laman syarikat infrastruktur Malaysia dengan halaman perkhidmatan, profil, kerjaya, berita dan pertanyaan.",
  );
  const pages = {
    home: ["index.html", t("Home", "Utama")],
    about: ["about.html", t("Company", "Korporat")],
    services: ["services.html", t("Services", "Perkhidmatan")],
    sustainability: ["sustainability.html", t("Sustainability", "Kelestarian")],
    news: ["news.html", t("News & insights", "Berita dan pandangan")],
    careers: ["careers.html", t("Careers", "Kerjaya")],
    contact: ["contact.html", t("Contact", "Hubungi")],
    solar: [
      "solar-site-brief.html",
      t(
        "Before you plan a rooftop solar project",
        "Sebelum merancang projek solar atas bumbung",
      ),
    ],
    storage: [
      "storage-handover.html",
      t(
        "What belongs in a battery handover pack?",
        "Apa yang diperlukan semasa penyerahan sistem bateri?",
      ),
    ],
  };
  const services = [
    {
      id: "solar",
      name: t("Solar programmes", "Program solar"),
      short: t(
        "From a first roof assessment to a clear plan for generation and maintenance.",
        "Daripada penilaian awal bumbung hingga pelan penjanaan dan penyelenggaraan.",
      ),
      detail: t(
        "We work with facility teams to assess roof condition, review energy demand and compare installation layouts before design begins.",
        "Kami bekerjasama dengan pasukan fasiliti untuk menilai keadaan bumbung, menyemak permintaan tenaga dan membandingkan susun atur sebelum reka bentuk bermula.",
      ),
      scope: [
        t("Site and roof survey", "Tinjauan tapak dan bumbung"),
        t("Load profile review", "Semakan profil beban"),
        t("Design and handover brief", "Ringkasan reka bentuk dan penyerahan"),
      ],
    },
    {
      id: "storage",
      name: t("Energy storage", "Penyimpanan tenaga"),
      short: t(
        "Match storage capacity to the loads that matter most at your site.",
        "Padankan kapasiti simpanan dengan keperluan beban terpenting di tapak anda.",
      ),
      detail: t(
        "We start with the loads a facility must support during an interruption. That brief guides storage sizing, operating conditions and maintenance access.",
        "Kami bermula dengan keperluan beban ketika bekalan terganggu. Maklumat itu menentukan saiz storan, keadaan operasi dan akses penyelenggaraan.",
      ),
      scope: [
        t(
          "Critical loads and operating hours",
          "Beban kritikal dan tempoh operasi",
        ),
        t("Battery location and access", "Lokasi bateri dan akses"),
        t("Operator training plan", "Pelan latihan pengendali"),
      ],
    },
    {
      id: "operations",
      name: t("Site operations", "Operasi tapak"),
      short: t(
        "Give the people running a site practical records and maintenance routines.",
        "Sediakan rekod dan rutin penyelenggaraan yang praktikal untuk pengendali tapak.",
      ),
      detail: t(
        "We organise asset registers, inspection records and service schedules around the team that will use them day to day.",
        "Kami menyusun daftar aset, rekod pemeriksaan dan jadual servis mengikut keperluan pasukan yang menggunakannya setiap hari.",
      ),
      scope: [
        t("Asset and warranty registers", "Daftar aset dan waranti"),
        t("Planned maintenance schedules", "Jadual penyelenggaraan terancang"),
        t(
          "Incident escalation contacts",
          "Senarai hubungan untuk pelaporan insiden",
        ),
      ],
    },
  ];
  const notes = [
    {
      key: "solar",
      summary: t(
        "Bring these site details to your first design meeting.",
        "Sediakan butiran tapak ini untuk mesyuarat reka bentuk pertama.",
      ),
      paragraphs: [
        [
          t("Start with the building", "Mulakan dengan bangunan"),
          t(
            "Gather the roof plan, its age and the dates of any planned repairs. Share access restrictions and changes the facilities team already knows about.",
            "Kumpulkan pelan bumbung, usianya dan tarikh pembaikan yang dirancang. Maklumkan batasan akses serta perubahan yang diketahui oleh pasukan fasiliti.",
          ),
        ],
        [
          t("Read the demand profile", "Fahami profil permintaan"),
          t(
            "Monthly bills provide a starting point. Half-hourly meter readings, where available, show how daytime loads change between weekdays and weekends.",
            "Bil bulanan memberi gambaran awal. Bacaan meter setiap setengah jam, jika tersedia, menunjukkan perubahan penggunaan siang antara hari bekerja dengan hujung minggu.",
          ),
        ],
        [
          t(
            "Plan for the people who maintain it",
            "Rancang untuk pasukan penyelenggaraan",
          ),
          t(
            "Invite the site operator to review access routes and maintenance windows. Record the decisions in the project brief so the design team can work from the same information.",
            "Jemput pengendali tapak menyemak laluan akses dan tempoh penyelenggaraan. Rekodkan keputusan dalam ringkasan projek supaya pasukan reka bentuk menggunakan maklumat yang sama.",
          ),
        ],
      ],
    },
    {
      key: "storage",
      summary: t(
        "A checklist for the team taking over daily operations.",
        "Senarai semak untuk pasukan yang mengambil alih operasi harian.",
      ),
      paragraphs: [
        [
          t(
            "Identify the installed equipment",
            "Kenal pasti peralatan yang dipasang",
          ),
          t(
            "Keep a list of equipment identifiers, operating manuals and warranty contacts together. Label the location of the drawings and record who maintains the master copy.",
            "Simpan pengecam peralatan, manual operasi dan butiran waranti bersama-sama. Nyatakan lokasi lukisan serta pihak yang menguruskan salinan induk.",
          ),
        ],
        [
          t("Set the inspection routine", "Tetapkan rutin pemeriksaan"),
          t(
            "Agree which observations operators record each shift and which visits the service provider schedules. Keep the relevant manufacturer instructions with the checklist.",
            "Persetujui perkara yang perlu direkod setiap syif dan lawatan yang diatur oleh penyedia servis. Simpan arahan pengilang bersama senarai semak.",
          ),
        ],
        [
          t("Practise the handover", "Laksanakan sesi penyerahan"),
          t(
            "Walk through the records with the incoming team. Confirm their access, the support contact and the date of the first scheduled review.",
            "Semak rekod bersama pasukan penerima. Sahkan akses mereka, pegawai sokongan dan tarikh semakan berjadual pertama.",
          ),
        ],
      ],
    },
  ];

  const images = {
    solar: [
      "/art/corporate.webp",
      t(
        "Solar arrays in a green landscape",
        "Deretan panel solar di kawasan hijau",
      ),
    ],
    team: [
      "/art/corporate-sales/site-team.webp",
      t(
        "Engineers reviewing a site plan on a covered rooftop",
        "Jurutera menyemak pelan di tapak solar atas bumbung",
      ),
    ],
    storage: [
      "/art/corporate-sales/plant-room.webp",
      t(
        "A battery equipment room with rows of enclosed cabinets",
        "Bilik peralatan bateri dengan deretan kabinet tertutup",
      ),
    ],
  };
  const serviceData = services.map((service) => {
    const media =
      service.id === "operations" ? images.team : images[service.id];
    return {
      ...service,
      image: media[0],
      imageAlt: media[1],
      enquiryDraft: t(
        "I would like to discuss " +
          service.name.toLowerCase() +
          " for our site.",
        "Saya ingin berbincang tentang " +
          service.name.toLowerCase() +
          " untuk tapak kami.",
      ),
    };
  });
  const files = {
    "assets/styles.css": corporateCss,
    "data/services.json": JSON.stringify(serviceData, null, 2) + "\n",
  };
  function create(key, render) {
    const home = key === "home";
    const href = (target) =>
      target === "home"
        ? home
          ? "./"
          : "../"
        : (home ? "pages/" : "") + pageRoute(pages[target][0]);
    const link = (target, text, cls = "inline", suffix = "") =>
      `<a class="${cls}" href="${href(target)}${suffix}">${escape(text)}</a>`;
    const navItems = [
      "about",
      "services",
      "sustainability",
      "news",
      "careers",
      "contact",
    ]
      .map(
        (item) =>
          `<a href="${href(item)}"${key === item ? ' aria-current="page"' : ""}${item === "contact" ? ' class="contact"' : ""}>${escape(pages[item][1])}</a>`,
      )
      .join("\n");
    const reach =
      key === "contact"
        ? ""
        : `<section class="reach"><div class="wrap"><h2>${t("Have a site in mind?", "Ada tapak untuk dibincangkan?")}</h2>${link("contact", t("Discuss your project", "Bincangkan projek anda"), "action dark")}</div></section>`;
    const mainNav = t("Main navigation", "Navigasi utama");
    const body = `<a class="skip" href="#main">${t("Skip to content", "Langkau ke kandungan")}</a>
<header class="mast"><div class="wrap"><a class="brand" href="${href("home")}"><span class="brand-mark" aria-hidden="true"></span>${brand}</a>
<nav class="nav desktop-nav" aria-label="${mainNav}">${navItems}</nav>
<details class="mobile-menu"><summary>${t("Menu", "Menu")}</summary><nav class="nav" aria-label="${mainNav}">${navItems}</nav></details></div></header>
<main id="main" data-view="${key}">${render(href, link)}</main>
${reach}
<footer class="foot"><div class="wrap"><a class="foot-brand" href="${href("home")}">${brand}</a><nav class="foot-nav" aria-label="${t("Footer", "Navigasi bawah")}">${link("about", pages.about[1], "")} ${link("services", pages.services[1], "")} ${link("news", pages.news[1], "")} ${link("contact", pages.contact[1], "")}</nav></div></footer>`;
    files[home ? "index.html" : "pages/" + pages[key][0]] = pageDocument(
      lang,
      (home
        ? t("Clean infrastructure", "Infrastruktur lestari")
        : pages[key][1]) +
        " | " +
        brand,
      description,
      home ? "" : "../",
      body,
    );
  }
  function imageFor(kind, cls = "") {
    const [src, alt] = images[kind];
    return `<img class="${cls}" src="${src}" alt="${escape(alt)}" width="960" height="640">`;
  }
  const scenes = [
    ["solar", t("Solar power", "Tenaga solar")],
    ["storage", t("Battery storage", "Simpanan bateri")],
    ["team", t("Site operations", "Operasi tapak")],
  ];
  function intro(section, title, detail, kind = "team") {
    return `<section class="intro"><div class="wrap"><div class="intro-copy"><nav class="crumb" aria-label="${t("Breadcrumb", "Jejak navigasi")}"><a href="../">${pages.home[1]}</a><span aria-hidden="true">/</span><span>${escape(section)}</span></nav><h1>${escape(title)}</h1><p>${escape(detail)}</p></div>${imageFor(kind, "intro-media")}</div></section>`;
  }
  function cards(items) {
    return `<div class="grid">${items.map(([h, p]) => `<article class="card"><h3>${escape(h)}</h3><p>${escape(p)}</p></article>`).join("\n")}</div>`;
  }
  function serviceStatus() {
    return `<p data-services-status class="planner-state" role="status" aria-live="polite"><span>${t("Loading services…", "Memuatkan perkhidmatan…")}</span> <button type="button" class="inline" hidden>${t("Try again", "Cuba lagi")}</button></p>`;
  }
  function planner(href, full = false) {
    return `<section id="planner" class="wrap section"><div class="section-top"><h2>${t("Find your starting point.", "Pilih langkah pertama anda.")}</h2><p>${t("Select a service to see what to prepare. Carry the brief into an enquiry when you are ready.", "Pilih perkhidmatan untuk menyemak persediaan. Anda boleh membawa ringkasan ini terus ke borang pertanyaan.")}</p></div>
<div data-service-planner data-detail="${full ? "full" : "summary"}" data-contact="${href("contact")}" class="service-layout">
  <div data-service-choices class="service-choices" role="group" aria-label="${t("Choose a service", "Pilih perkhidmatan")}"></div>
  <article data-service-panel class="service-feature" hidden><div class="service-copy"><h3></h3><p data-overview></p><ul></ul><a class="action dark" href="${href("contact")}">${t("Prepare an enquiry", "Sediakan pertanyaan")}</a></div><img width="960" height="640" alt=""></article>
</div>${serviceStatus()}</section>`;
  }
  create(
    "home",
    (href, link) => `
<section class="hero" data-gallery>
${scenes.map(([key, caption], i) => `<div class="landscape" data-scene data-caption="${caption}"${i ? " hidden" : ""}>${imageFor(key, "hero-media")}</div>`).join("\n")}
<div class="wrap">
<div class="hero-copy"><div class="hero-label">${t("Clean energy in Malaysia", "Tenaga bersih di Malaysia")}</div><h1>${t("Energy systems for the places we share.", "Sistem tenaga untuk ruang bersama.")}</h1>
<p>${t("We design solar, storage and operations programmes around the buildings and communities they serve in Malaysia.", "Kami merancang program solar, penyimpanan tenaga dan operasi mengikut keperluan bangunan serta komuniti di Malaysia.")}</p>
<div class="hero-actions">${link("services", t("Explore our services", "Terokai perkhidmatan kami"), "action")}${link("about", t("Our company", "Kenali syarikat kami"))}</div></div>
<div class="hero-base">
  <a href="#planner" class="planner-jump"><span aria-hidden="true">↓</span>${t("Project planner", "Perancang projek")}</a>
  <div class="scene-picker" role="group" aria-label="${t("Project photos", "Foto projek")}">
    <span class="scene-label" aria-live="polite" aria-atomic="true"><b data-number>01</b><span data-caption-text>${scenes[0][1]}</span></span>
    ${[-1, 1].map(step => `<button type="button" data-shift="${step}" aria-label="${step < 0 ? t("Previous photo", "Foto sebelumnya") : t("Next photo", "Foto seterusnya")}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>`).join("")}
  </div>
</div></div></section>
${planner(href)}
<section class="edit-feature"><div class="wrap"><article class="story"><p class="genre">${t("Field notes", "Catatan lapangan")}</p><h2>${pages.storage[1]}</h2><p>${notes[1].summary}</p>${link("storage", t("Read the field note", "Baca catatan lapangan"))}</article>${imageFor("storage")}</div></section>`,
  );
  create(
    "about",
    (
      href,
      link,
    ) => `${intro(pages.about[1], t("Infrastructure, from the ground up.", "Infrastruktur bermula di tapak."), t("Arus Rantau brings designers, project coordinators and site operators around one project brief.", "Arus Rantau menghimpunkan pereka bentuk, penyelaras projek dan pengendali tapak dalam satu perancangan bersama."))}
<section class="wrap section split"><h2>${t("A Malaysian infrastructure practice", "Kepakaran infrastruktur tempatan")}</h2><div><p>${t("Our work starts on site. We speak with the people responsible for each building and learn how equipment, operating hours and future plans fit together.", "Kerja kami bermula di tapak. Kami berbincang dengan pasukan bangunan untuk memahami kaitan antara peralatan, waktu operasi dan rancangan masa hadapan.")}</p><p>${t("We agree the scope with asset owners, review the design with operators and document what the maintenance team will need at handover.", "Kami mempersetujui skop dengan pemilik aset, menyemak reka bentuk bersama pengendali dan merekodkan keperluan penyelenggaraan untuk penyerahan.")}</p>${link("careers", t("Explore our disciplines", "Kenali bidang kerja kami"))}</div></section>
<section class="band"><div class="wrap section"><h2>${t("How a project takes shape", "Perjalanan sesebuah projek")}</h2>${cards(
      [
        [
          t("Investigate", "Tinjau"),
          t(
            "Visit the site and agree on its priorities, limitations and operating needs.",
            "Lawati tapak dan persetujui keutamaan, kekangan serta keperluan operasinya.",
          ),
        ],
        [
          t("Design together", "Reka bersama"),
          t(
            "Compare options with asset owners and operators before selecting a design.",
            "Bandingkan pilihan bersama pemilik aset dan pengendali sebelum memilih reka bentuk.",
          ),
        ],
        [
          t("Hand over", "Serah urus"),
          t(
            "Review the final records with the team that will maintain the installation.",
            "Semak rekod akhir bersama pasukan yang akan menyelenggara pemasangan.",
          ),
        ],
      ],
    )}</div></section>`,
  );
  create(
    "services",
    (href) =>
      `${intro(pages.services[1], t("Infrastructure services", "Perkhidmatan infrastruktur"), t("Choose a discipline, review the scope and tell us about the site you have in mind.", "Pilih bidang, semak skop dan ceritakan tentang tapak yang anda rancangkan."), "storage")}${planner(href, true)}`,
  );
  create(
    "sustainability",
    (
      href,
      link,
    ) => `${intro(pages.sustainability[1], t("Design for the whole working life.", "Reka untuk sepanjang hayat operasi."), t("Decisions about siting, service life and access belong at the start of a project.", "Keputusan tentang lokasi, jangka hayat dan akses perlu dibuat sejak awal projek."), "solar")}
<section class="wrap section"><h2>${t("What we review", "Perkara yang kami semak")}</h2>${cards(
      [
        [
          t("Land and water", "Tanah dan air"),
          t(
            "Map drainage routes, existing vegetation and access requirements before choosing a layout.",
            "Petakan laluan saliran, tumbuhan sedia ada dan keperluan akses sebelum memilih susun atur.",
          ),
        ],
        [
          t("Equipment life", "Hayat peralatan"),
          t(
            "Compare repair access, replaceable parts and service support while choosing equipment.",
            "Bandingkan akses pembaikan, alat ganti dan sokongan servis semasa memilih peralatan.",
          ),
        ],
        [
          t("Local operations", "Operasi setempat"),
          t(
            "Ask the operating team which skills, records and training the installation will require.",
            "Kenal pasti kemahiran, rekod dan latihan yang diperlukan bersama pasukan operasi.",
          ),
        ],
      ],
    )}</section><section class="edit-feature"><div class="wrap"><article class="story"><h2>${t("Carry the plan into operation.", "Teruskan perancangan semasa operasi.")}</h2><p>${t("A handover pack records inspections, maintenance contacts and equipment responsibilities for the site team.", "Dokumen penyerahan merekodkan pemeriksaan, pegawai penyelenggaraan dan tanggungjawab peralatan untuk pasukan tapak.")}</p>${link("storage", pages.storage[1])}</article>${imageFor("storage")}</div></section>`,
  );
  create(
    "news",
    (
      href,
      link,
    ) => `${intro(pages.news[1], t("Notes from the field.", "Catatan dari lapangan."), t("Practical reading for teams planning a site or taking over its daily operation.", "Bacaan praktikal untuk pasukan yang merancang tapak atau mengambil alih operasi harian."), "solar")}
<section class="wrap section"><div class="search-row"><label>${t("Search field notes", "Cari catatan lapangan")}<input id="article-search" type="search" placeholder="${t("Search by topic or title", "Cari mengikut topik atau tajuk")}"></label><button id="clear-search" type="button" class="action dark" hidden>${t("Clear search", "Kosongkan carian")}</button><output id="article-count" aria-live="polite"></output></div>
<div class="note-grid">${notes.map((note) => `<article class="journal-card" data-article>${imageFor(note.key)}<div><small>${note.key === "solar" ? t("Site planning", "Perancangan tapak") : t("Battery operations", "Operasi bateri")}</small><h3>${pages[note.key][1]}</h3><p>${note.summary}</p>${link(note.key, t("Read article", "Baca artikel"))}</div></article>`).join("\n")}</div></section>`,
  );
  for (const note of notes)
    create(
      note.key,
      (href, link) =>
        `${intro(pages.news[1], pages[note.key][1], note.summary, note.key)}<article class="section article">${note.paragraphs.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join("\n")}<p>${link("news", t("All field notes", "Semua catatan lapangan"))}</p></article>`,
    );
  const disciplines = [
    [
      t("Design engineering", "Kejuruteraan reka bentuk"),
      t(
        "Develop site briefs, assess options and translate project requirements into coordinated drawings.",
        "Sediakan ringkasan tapak, nilai pilihan dan terjemahkan keperluan projek kepada lukisan yang selaras.",
      ),
    ],
    [
      t("Project delivery", "Pelaksanaan projek"),
      t(
        "Coordinate site teams, documentation and milestones with suppliers and clients.",
        "Selaraskan pasukan tapak, dokumentasi dan peringkat pencapaian bersama pembekal serta pelanggan.",
      ),
    ],
    [
      t("Operations", "Operasi"),
      t(
        "Maintain asset information and build inspection routines that operators can carry forward.",
        "Selenggara maklumat aset dan bangunkan rutin pemeriksaan untuk kegunaan pengendali.",
      ),
    ],
  ];
  create(
    "careers",
    (
      href,
      link,
    ) => `${intro(pages.careers[1], t("Work with Arus Rantau.", "Berkarya bersama Arus Rantau."), t("Explore the disciplines behind a project. Tell us about the experience you would like to bring.", "Terokai bidang di sebalik projek kami. Kongsikan pengalaman yang ingin anda sumbangkan."))}
<section class="wrap section split"><h2>${t("Explore our disciplines", "Terokai bidang kerja kami")}</h2><div class="role-list">${disciplines.map(([h, p], i) => `<details${i === 0 ? " open" : ""}><summary>${h}</summary><p>${p}</p>${link("contact", t("Register career interest", "Daftar minat kerjaya"), "inline", "?topic=careers&role=" + i)}</details>`).join("\n")}</div></section>`,
  );
  const inquiryTopics = [
    ["general", t("General enquiry", "Pertanyaan umum")],
    ["careers", t("Career interest", "Minat kerjaya")],
  ];
  create(
    "contact",
    () => `${intro(pages.contact[1], t("Contact Arus Rantau", "Hubungi Arus Rantau"), t("Tell us about your site, your question or the kind of work that interests you.", "Ceritakan tentang tapak anda, kemukakan soalan atau nyatakan bidang kerja yang anda minati."))}
<section class="wrap section split"><div><h2>${t("Send an enquiry", "Hantar pertanyaan")}</h2><p>${t("For a project enquiry, include the site location and intended timeline. The team can use your email to follow up.", "Untuk pertanyaan projek, nyatakan lokasi tapak dan jangka masa yang dirancang. Pasukan kami boleh menghubungi anda melalui e-mel yang diberikan.")}</p></div>
<form id="enquiry" class="form-panel"><div class="fields">
<label>${t("Your name", "Nama anda")}<input required name="name" maxlength="100" autocomplete="name"></label>
<label>${t("Email", "E-mel")}<input required name="email" maxlength="254" type="email" autocomplete="email"></label>
<label class="full">${t("Topic", "Topik")}<select name="topic">${inquiryTopics.map(([id, label]) => `<option value="${id}">${label}</option>`).join("")}</select></label>
<label class="full">${t("Message", "Mesej")}<textarea required name="message" maxlength="3000" rows="5"></textarea></label></div>
<button class="action dark" type="submit">${t("Send enquiry", "Hantar pertanyaan")}</button><p id="response" class="feedback" role="status" aria-live="polite" hidden></p>${serviceStatus()}</form></section>`,
  );
  files["assets/app.js"] =
    corporateClient(t) +
    `
if (contactForm) {
  const roleNames = ${JSON.stringify(disciplines.map(([n]) => n))};
  const role = query.get("role");
  if (query.get("topic") === "careers") {
    contactForm.elements.topic.value = "careers";
    if (role !== null && /^(0|1|2)$/.test(role)) {
      contactForm.elements.message.value = ${JSON.stringify(t("I would like to register my interest in ", "Saya ingin menyatakan minat dalam bidang "))} + roleNames[Number(role)] + ".";
    }
  }
  const feedback = document.querySelector("#response");
  contactForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = contactForm.querySelector("button[type=submit]");
    if (button.disabled || !contactForm.reportValidity()) return;
    button.disabled = true;
    feedback.hidden = false; feedback.classList.remove("error");
    feedback.textContent = ${JSON.stringify(t("Sending…", "Sedang menghantar…"))};
    try {
      const fields = new FormData(contactForm);
      const saved = await window.StudioApp.request("enquiry", {
        name: fields.get("name"), email: fields.get("email"),
        topic: contactForm.elements.topic.selectedOptions[0].textContent, message: fields.get("message")
      });
      if (!saved?.id) throw Error("Missing reference");
      feedback.textContent = ${JSON.stringify(t("Enquiry received. Your reference is ", "Pertanyaan diterima. Nombor rujukan anda ialah "))} + saved.id + ".";
      contactForm.reset();
    } catch {
      feedback.classList.add("error");
      feedback.textContent = ${JSON.stringify(t("Your enquiry could not be saved. Check your connection and try again.", "Pertanyaan anda gagal disimpan. Semak sambungan dan cuba lagi."))};
    } finally { button.disabled = false; }
  });
}
`;
  return { name, description, files };
}

const salesCss = commonStyles + salesDesign;

export function salesTemplate(language = "en") {
  const lang = language === "ms" ? "ms" : "en",
    t = variant(lang);
  const name = t("Sales landing page", "Halaman jualan");
  const description = t(
    "A complete single-page notebook offer with specifications, options, FAQs and a reservation form.",
    "Halaman jualan buku nota dengan spesifikasi, pilihan, soalan lazim dan borang tempahan.",
  );
  const product = "Larik Fieldbook";

  const editions = [
    {
      id: "dots",
      name: t("Dot grid", "Grid titik"),
      description: t(
        "A quiet 5 mm dot grid for diagrams, sketches and open-ended notes.",
        "Grid titik halus 5 mm untuk rajah, lakaran dan catatan bebas.",
      ),
      pattern: "dots",
      price: 4800,
      initialsPrice: 800,
    },
    {
      id: "ruled",
      name: t("Ruled", "Bergarisan"),
      description: t(
        "Soft horizontal lines for meeting minutes, lists and longer entries.",
        "Garisan melintang yang lembut untuk minit mesyuarat, senarai dan catatan panjang.",
      ),
      pattern: "ruled",
      price: 4800,
      initialsPrice: 800,
    },
  ];
  const features = [
    [
      t("A cloth cover that travels.", "Kulit kain untuk dibawa."),
      t(
        "Textured sandstone linen protects the cover. A forest-green elastic keeps the book closed while you move between places.",
        "Linen warna batu pasir melindungi kulit buku. Tali getah hijau rimba merapatkan halaman sepanjang perjalanan.",
      ),
    ],
    [
      t("Paper for daily writing.", "Kertas untuk tulisan harian."),
      t(
        "Cream 100 gsm paper gives pencils, ballpoints and everyday gel pens a smooth surface.",
        "Kertas krim 100 gsm memberikan permukaan yang licin untuk pensel, pen mata bulat dan pen gel harian.",
      ),
    ],
    [
      t("Make the copy yours.", "Jadikan naskhah ini milik anda."),
      t(
        "Choose a page layout and optionally add initials. Preview your selection before sending a reservation.",
        "Pilih susun atur halaman dan tambah parap jika dikehendaki. Semak pilihan anda sebelum menghantar tempahan.",
      ),
    ],
  ];
  const specs = [
    [t("Size", "Saiz"), "A5 · 148 × 210 mm"],
    [
      t("Inside", "Bahagian dalam"),
      t("144 pages, cream paper, 100 gsm", "144 halaman, kertas krim, 100 gsm"),
    ],
    [
      t("Binding", "Jilidan"),
      t(
        "Sandstone linen cover and forest-green elastic",
        "Kulit linen batu pasir dan tali getah hijau rimba",
      ),
    ],
    [t("Page editions", "Edisi halaman"), "<span data-edition-names>—</span>"],
    [
      t("Price per copy", "Harga setiap naskhah"),
      "<span data-starting-price>—</span>",
    ],
  ];
  const faq = [
    [
      t(
        "Can I personalise my notebook?",
        "Bolehkah saya menambah parap pada buku nota?",
      ),
      t(
        "Yes. Choose an edition and select the initials option. Enter up to three Latin letters. The reservation form shows the extra charge per copy before you send it.",
        "Ya. Pilih edisi dan tandakan pilihan parap. Masukkan sehingga tiga huruf Latin. Borang tempahan memaparkan caj tambahan setiap naskhah sebelum dihantar.",
      ),
    ],
    [
      t("When do I pay?", "Bilakah saya perlu membayar?"),
      t(
        "Send a reservation if you want the seller to confirm availability and delivery first. When online payment is available, choose Pay with CHIP to pay the displayed notebook subtotal and receive a payment reference.",
        "Hantar permintaan tempahan jika anda ingin penjual mengesahkan stok dan penghantaran dahulu. Apabila bayaran dalam talian tersedia, pilih Bayar melalui CHIP untuk membayar subjumlah buku nota dan menerima rujukan bayaran.",
      ),
    ],
    [
      t("How is delivery calculated?", "Bagaimanakah kos penghantaran dikira?"),
      t(
        "Add your town or postcode in the note field to request a delivery quote. The subtotal on this page covers your notebooks and selected personalisation.",
        "Masukkan bandar atau poskod dalam ruangan catatan untuk anggaran penghantaran. Subjumlah pada halaman ini meliputi buku nota dan pilihan parap anda.",
      ),
    ],
  ];
  const photos = [
    ["sales.webp", t("The sandstone Larik Fieldbook on a timber desk", "Larik Fieldbook warna batu pasir di atas meja kayu")],
    ["corporate-sales/linen-detail.webp", t("Close-up of the woven linen cover and green elastic", "Tekstur dekat kulit linen dan tali getah hijau")],
    ["corporate-sales/open-fieldbook.webp", t("Open cream pages of the Larik Fieldbook beside a pencil", "Halaman krim Larik Fieldbook yang terbuka di sebelah pensel")],
  ];
  const links = `<a href="#inside">${t("Materials", "Bahan")}</a><a href="#specs">${t("Specifications", "Spesifikasi")}</a><a href="#questions">${t("FAQ", "Soalan lazim")}</a><a class="buy" href="#reserve">${t("Reserve a copy", "Tempah naskhah")}</a>`;
  const navLabel = t("Main navigation", "Navigasi utama");
  const body = `<a class="skip" href="#main">${t("Skip to content", "Langkau ke kandungan")}</a>
<header id="top" class="mast"><div class="wrap"><a class="wordmark" href="#top" aria-label="${t("Larik Paper home", "Laman utama Larik Paper")}">Larik Paper</a>
<nav class="desktop-nav" aria-label="${navLabel}">${links}</nav><details class="mobile-menu"><summary>${t("Menu", "Menu")}</summary><nav aria-label="${navLabel}">${links}</nav></details></div></header>
<main id="main">
<section class="product-hero wrap"><div class="hero-words"><p class="product-name">${product}</p><h1>${t("Catch the thought <em>before it slips away.</em>", "Catat idea <em>sebelum ia berlalu.</em>")}</h1><p class="summary">${t("A linen-bound notebook for sketches, meeting notes and the good idea you have on the way home.", "Buku nota berjilid linen untuk lakaran, nota mesyuarat dan idea yang muncul dalam perjalanan pulang.")}</p>
<div class="offerline"><a class="button" href="#reserve">${t("Choose your fieldbook", "Pilih buku nota anda")} <span aria-hidden="true">↓</span></a><strong class="hero-price" data-starting-price>—</strong></div>
<div class="book-spec"><span>A5</span><span>${t("144 pages", "144 halaman")}</span><span>100 gsm</span></div>
</div>
<div class="cover-gallery" data-gallery role="group" aria-label="${t("Fieldbook photos", "Foto buku nota")}">
  ${photos.map(([src, alt], i) => `<img class="hero-photo" src="/art/${src}" alt="${escape(alt)}" width="960" height="640" data-scene${i ? " hidden" : ""}>`).join("\n")}
  <div class="swatches">
    ${photos.map(([src, alt], i) => `<button type="button" data-view="${i}" aria-pressed="${i === 0}" aria-label="${escape(alt)}"><img src="/art/${src}" width="66" height="50" alt=""></button>`).join("\n")}
  </div>
</div>
</section>
<section id="inside" class="wrap section"><div class="material-intro"><h2>${t("Inside the fieldbook.", "Di sebalik buku nota.")}</h2><a href="#specs">${t("View specifications", "Lihat spesifikasi")} ↓</a></div>
<div class="material-layout"><figure class="inside-photo"><img src="/art/corporate-sales/open-fieldbook.webp" width="1100" height="733" alt="${t("Open cream pages of the Larik Fieldbook beside a pencil", "Halaman krim Larik Fieldbook yang terbuka di sebelah sebatang pensel")}"><figcaption>${t("A5 format · 144 cream pages", "Format A5 · 144 halaman krim")}</figcaption></figure>
<div class="features">${features.map(([h, p]) => `<article class="feature"><h3>${h}</h3><p>${p}</p></article>`).join("\n")}</div></div></section>
<section id="specs" class="specs section"><div class="wrap"><h2>${t("The fieldbook, in detail.", "Butiran buku nota.")}</h2><table aria-label="${t("Notebook specifications", "Spesifikasi buku nota")}"><tbody>${specs.map(([h, v]) => `<tr><th scope="row">${h}</th><td>${v}</td></tr>`).join("\n")}</tbody></table></div></section>
<section id="reserve" class="wrap section"><div class="order-lead"><h2>${t("Reserve your fieldbook.", "Tempah buku nota anda.")}</h2><p>${t("Choose an edition, try its page layout and leave an email for the seller to confirm availability and delivery.", "Pilih edisi, cuba susun atur halaman dan berikan e-mel supaya penjual dapat mengesahkan stok serta penghantaran.")}</p></div>
<div class="reserve-layout"><aside class="preview-panel"><h3>${t("Your page preview", "Pratonton halaman anda")}</h3><div class="page-sample" id="page-sample" data-pattern="dots"><span class="sample-initials" aria-hidden="true" data-initials-preview></span>
<textarea class="sample-writing" aria-label="${t("Try writing on the page", "Cuba menulis pada halaman")}" maxlength="240" placeholder="${t("Try a line here…", "Cuba tulis sesuatu di sini…")}"></textarea></div>
<p class="preview-caption" data-edition-caption></p></aside>
<form id="reservation" class="order-form"><h3>${t("Your reservation", "Tempahan anda")}</h3><p id="catalog-state" class="catalog-state" role="status">${t("Loading editions…", "Memuatkan edisi…")}</p><button id="retry-editions" type="button" hidden>${t("Try again", "Cuba lagi")}</button>
<div class="fields"><label>${t("Page layout", "Susun atur halaman")}<select name="layout" disabled required><option value="">${t("Choose an edition", "Pilih edisi")}</option></select></label>
<label>${t("Quantity", "Kuantiti")}<input name="quantity" type="number" min="1" max="10" step="1" value="1" required inputmode="numeric"></label>
<div class="option-line full"><label><input name="personalize" type="checkbox">${t("Add debossed initials", "Tambah cetakan parap lekuk")}</label><small data-fee>—</small></div>
<label class="full" data-initials-field hidden>${t("Initials (1–3 letters)", "Parap (1–3 huruf)")}<input name="initials" type="text" maxlength="3" pattern="[A-Za-z]{1,3}" autocomplete="off" spellcheck="false" autocapitalize="characters" disabled></label>
<label>${t("Your name", "Nama anda")}<input name="name" required maxlength="100" autocomplete="name"></label><label>${t("Email", "E-mel")}<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
<label class="full">${t("Delivery area or note (optional)", "Kawasan penghantaran atau catatan (pilihan)")}<textarea name="note" maxlength="800" rows="3"></textarea></label></div>
<p class="form-summary"><span>${t("Notebook subtotal", "Subjumlah buku nota")}</span><output id="total" aria-live="polite">—</output></p><p class="order-note">${t("For a reservation, the seller will confirm delivery and payment details by email.", "Untuk tempahan, penjual akan mengesahkan butiran penghantaran dan pembayaran melalui e-mel.")}</p>
<div class="order-actions"><button type="submit" class="button" disabled>${t("Send reservation request", "Hantar permintaan tempahan")}</button><button type="button" class="button pay-chip" id="pay-chip" disabled>${t("Pay with CHIP","Bayar melalui CHIP")}</button></div><p class="order-note" id="pay-state" aria-live="polite"></p><p id="response" class="feedback" role="status" aria-live="polite" hidden></p></form></div></section>
<section id="questions" class="faq section"><div class="wrap questions"><h2>${t("Questions before you order?", "Soalan sebelum menempah?")}</h2><div>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("\n")}</div></div></section></main>
<footer class="foot"><div class="wrap"><a class="wordmark" href="#top">Larik Paper</a><nav aria-label="${t("Footer", "Pautan bawah")}"><a href="#reserve">${t("Reserve a fieldbook", "Tempah buku nota")}</a><a href="#top">${t("Back to top", "Kembali ke atas")} ↑</a></nav></div></footer>`;
  return {
    name,
    description,
    files: {
      "index.html": pageDocument(
        lang,
        product + " | Larik Paper",
        description,
        "",
        body,
      ),
      "assets/styles.css": salesCss,
      "assets/app.js": salesClient(t, lang),
      "data/editions.json": JSON.stringify(editions, null, 2) + "\n",
    },
  };
}
