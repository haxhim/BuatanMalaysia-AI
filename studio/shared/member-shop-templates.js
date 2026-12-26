import { premiumWorkshopGuides } from "./workshop-guides.js";
import { billingScript, billingSection, billingStyles } from "./billing-portal.js";
import { icon, layout, pagePath } from "./member-shop-layout.js";
import { stylesFor } from "./member-shop-style.js";
import { templateClient } from "./member-shop-client.js";

export function membershipTemplate(language = "en") {
  const { t, document, field, note, authPage, art, artAlt } = layout(language, "membership");
  const loading = t("Opening your member area…", "Sedang membuka ruang ahli anda…");
  const memberPage = (page, title, content) =>
    document(
      page,
      title,
      `
    <div class="wrap section">
      <p id="member-loading" data-loading role="status">${loading}</p>
      <section id="member-area" hidden>${content}</section>
    </div>`,
    );
  const resources = [
    {
      id: "workshop-plan",
      topic: t("Workshop practice", "Amalan bengkel"),
      photo: "clay",
      summary: t(
        "Set a realistic pace for a small group making together.",
        "Susun rentak yang sesuai untuk sekumpulan kecil peserta berkarya bersama.",
      ),
      title: t("Plan a 45-minute makers’ session", "Rancang sesi reka cipta selama 45 minit"),
      body: t(
        "Before the session, choose one thing each person can finish and take home. Lay out a sample, the tools and enough materials for a second attempt.\n\nUse the first five minutes to introduce the task. Demonstrate one technique in ten minutes, then leave twenty minutes for making. Spend the final ten minutes sharing one thing each person would try differently.\n\nAfterwards, note which step took longest and which supplies ran low. Adjust the next session while the details are fresh.",
        "Sebelum sesi bermula, pilih satu hasil yang boleh disiapkan dan dibawa pulang oleh setiap peserta. Sediakan contoh, peralatan dan bahan yang mencukupi untuk percubaan kedua.\n\nGunakan lima minit pertama untuk menerangkan tugasan. Tunjukkan satu teknik dalam sepuluh minit, kemudian beri dua puluh minit untuk berkarya. Dalam sepuluh minit terakhir, minta setiap peserta berkongsi satu perkara yang ingin dicuba dengan cara lain.\n\nSelepas sesi, catat langkah yang mengambil masa paling lama dan bahan yang hampir habis. Gunakan catatan tersebut untuk merancang sesi seterusnya.",
      ),
    },
    {
      id: "peer-review",
      topic: t("Peer critique", "Kritik rakan"),
      photo: "critique",
      summary: t(
        "Look closely at an unfinished piece and agree on one useful experiment.",
        "Perhatikan karya yang belum siap dan pilih satu percubaan yang berguna.",
      ),
      title: t(
        "Give feedback on a work in progress",
        "Beri maklum balas tentang karya yang sedang diusahakan",
      ),
      body: t(
        "Ask the maker what they would like your eyes on. It might be the grip on a handle, the spacing on a poster or the way a lid sits on a pot.\n\nDescribe one detail you noticed and what happened when you tried it. Invite the maker to explain their choice before offering a suggestion.\n\nFinish by agreeing on a small experiment. Photograph or sketch the current version so you can compare the result at the next review.",
        "Tanya pembuat karya tentang perkara yang ingin disemak. Contohnya, cara memegang pemegang, jarak tulisan pada poster atau kedudukan penutup bekas.\n\nNyatakan satu butiran yang anda perhatikan dan perkara yang berlaku apabila anda mencubanya. Beri peluang kepada pembuat untuk menerangkan pilihannya sebelum anda menyampaikan cadangan.\n\nAkhiri sesi dengan satu percubaan kecil yang dipersetujui bersama. Ambil gambar atau lakar versi semasa supaya anda dapat membandingkan hasilnya pada sesi semakan seterusnya.",
      ),
    },
    {
      id: "material-record",
      topic: t("Material studies", "Kajian bahan"),
      photo: "batik",
      summary: t(
        "Build a repeatable record for swatches, offcuts and glaze samples.",
        "Bina rekod yang boleh diulang untuk cebisan kain, potongan bahan dan sampel glasir.",
      ),
      title: t("Keep a useful material record", "Sediakan rekod bahan yang mudah dirujuk"),
      body: t(
        "Give each sample a short reference number. Write down the material, its source, the date and the dimensions you tested.\n\nRecord the process in order, including tools and drying time where relevant. Add the result in plain words and attach a small offcut or photograph.\n\nUse the same record format each time. When a sample succeeds, you will have the information needed to repeat it.",
        "Berikan nombor rujukan ringkas kepada setiap sampel. Catat bahan, sumber, tarikh dan ukuran yang anda uji.\n\nRekodkan proses mengikut turutan, termasuk peralatan dan tempoh pengeringan jika berkaitan. Terangkan hasilnya dengan jelas dan sertakan cebisan bahan atau gambar.\n\nGunakan format rekod yang sama setiap kali. Apabila sampel berjaya, anda sudah mempunyai maklumat untuk mengulang proses tersebut.",
      ),
    },
  ];
  resources.push(
    {
      id: "batik-sample",
      topic: t("Material studies", "Kajian bahan"),
      photo: "batik",
      title: t("Read a batik sample", "Teliti sampel batik"),
      summary: t(
        "Compare wax lines, colour coverage and the feel of the cloth.",
        "Bandingkan garisan lilin, liputan warna dan tekstur kain.",
      ),
      body: t(
        "Place two finished swatches from the same cloth side by side in daylight. Note the date, cloth type and colour on a card beside each. Look at the edges of the motifs first. A clear photograph of the front and reverse is a useful starting point.\n\nTrace a line with your eye from beginning to end. Mark where it widens, skips or changes direction. Compare how the colour settles near the lines on each swatch. Describe only what you see before discussing possible causes with the maker.\n\nAttach both swatches to the same page with a loose stitch. Leave the backs accessible and record which detail you want to study in your next sample.",
        "Letakkan dua sampel siap daripada kain yang sama bersebelahan di bawah cahaya siang. Catat tarikh, jenis kain dan warna pada kad di sisi setiap sampel. Perhatikan tepi motif terlebih dahulu. Ambil gambar muka dan belakang sebagai rujukan.\n\nIkuti satu garisan dengan mata dari awal hingga akhir. Tandakan bahagian yang melebar, terputus atau berubah arah. Bandingkan taburan warna berhampiran garisan pada kedua-dua sampel. Huraikan pemerhatian sebelum membincangkan kemungkinan puncanya dengan pembuat.\n\nJahit kedua-dua sampel secara longgar pada halaman yang sama. Pastikan bahagian belakang mudah dilihat dan catat butiran yang ingin anda kaji pada sampel seterusnya.",
      ),
    },
    {
      id: "prototype-photo",
      topic: t("Peer critique", "Kritik rakan"),
      photo: "critique",
      title: t(
        "Photograph a prototype for review",
        "Ambil gambar prototaip untuk semakan",
      ),
      summary: t(
        "Use three views to make a working piece easier to discuss.",
        "Gunakan tiga sudut pandang untuk memudahkan perbincangan tentang karya.",
      ),
      body: t(
        "Set the work on plain paper beside a window. Turn the piece until the shadow shows its form clearly. Keep the camera position and the distance to the window the same for each view.\n\nMake one frame of the whole object, one of the detail under discussion and one that shows its scale beside a ruler or a hand. Include a short description of anything that is difficult to see, such as an edge that catches against the skin.\n\nName the files with the project, version and view. Share the three images with one specific question, and keep the earlier set for the next time you review the piece.",
        "Letakkan karya di atas kertas kosong berhampiran tingkap. Putarkan sehingga bayang menampakkan bentuknya dengan jelas. Kekalkan kedudukan kamera dan jaraknya dari tingkap untuk setiap sudut.\n\nAmbil satu gambar keseluruhan, satu perincian yang ingin dibincangkan dan satu gambar yang menunjukkan skala di sebelah pembaris atau tangan. Huraikan perkara yang sukar dilihat, seperti tepi yang terasa kasar apabila disentuh.\n\nNamakan fail mengikut projek, versi dan sudut pandang. Kongsi tiga gambar bersama satu soalan khusus dan simpan gambar terdahulu untuk semakan seterusnya.",
      ),
    }
  );
  const pass = `<aside class="member-pass"><p class="eyeline">Ruang Reka · ${t("Member pass", "Pas ahli")}</p><strong data-member-name></strong><small data-member-email></small></aside>`;
  const back = `<p class="breadcrumb"><a href="dashboard">← ${t("Back to dashboard", "Kembali ke papan pemuka")}</a></p>`;
  const grid = `<p id="resource-count" class="muted" role="status"></p><div id="resource-list" class="resource-grid"><p data-loading>${loading}</p></div>`;
  const programmes = [
    [
      "workshop-plan",
      "/art/member-shop/clay.webp",
      t("Workshop practice", "Amalan bengkel"),
      t("Plan a makers’ session", "Rancang sesi reka cipta"),
    ],
    [
      "peer-review",
      "/art/member-shop/critique.webp",
      t("Peer critique", "Kritik rakan"),
      t("Bring a work in progress", "Bincangkan karya yang sedang diusahakan"),
    ],
    [
      "batik-sample",
      "/art/member-shop/batik.webp",
      t("Material studies", "Kajian bahan"),
      t("Look closely at batik", "Amati perincian batik"),
    ],
  ];
  const passPlans = [{
    id:"pro",name:t("Studio Pass","Pas Studio"),description:t(
      "Read the edition-planning and workshop costing guides. Access begins when CHIP confirms your payment.",
      "Baca panduan perancangan edisi serta kos bengkel. Akses bermula apabila CHIP mengesahkan bayaran anda."),
    price:3900,days:30
  }];
  resources.push(...premiumWorkshopGuides(language));
  const files = {
    "index.html": document(
      "home",
      t("Creative membership", "Keahlian kreatif"),
      `
    <section class="club-hero">
      <img src="${art}" alt="${artAlt}" fetchpriority="high">
      <svg class="makers-seal" aria-hidden="true" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="59" fill="currentColor"/>
        <g fill="none" stroke="var(--ink)">
          <circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="37"/>
          <path id="seal-ring" stroke="none" d="M16 60a44 44 0 1 1 88 0"/>
          <path id="seal-base" stroke="none" d="M12 60a48 48 0 1 0 96 0"/>
          <g stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
            <ellipse cx="60" cy="39" rx="13" ry="3"/>
            <path d="M47 39c3 10 1 10-8 19-8 9-2 21 7 25 6 2 22 2 28 0 9-4 15-16 7-25-9-9-11-9-8-19M46 51q14 5 28 0M42 55q18 6 36 0M36 64q24 7 48 0M36 69q24 7 48 0M38 75q22 6 44 0M46 83v3q14 4 28 0v-3"/>
            <path d="M35 41v9m-4-4.5h8M84 39v9m-4-4.5h8"/>
          </g>
        </g>
        <g fill="var(--ink)" text-anchor="middle" font-size="10.5" font-weight="800" letter-spacing="2">
          <text><textPath href="#seal-ring" startOffset="50%" textLength="85" lengthAdjust="spacingAndGlyphs">Ruang Reka</textPath></text>
          <text><textPath href="#seal-base" startOffset="50%">KUALA LUMPUR</textPath></text>
          <circle cx="14.5" cy="60" r="2.5"/><circle cx="105.5" cy="60" r="2.5"/>
        </g>
      </svg>
      <div class="wrap hero-words">
        <p class="eyeline">${icon("location")}${t("Kuala Lumpur makers’ club", "Kelab reka cipta Kuala Lumpur")}</p>
        <h1>${t("Make things <em>together.</em>", "Berkarya <em>bersama.</em>")}</h1>
        <p class="lead-text">${t("A shared workbench for Malaysian makers. Explore hands-on guides and plan your next workshop.", "Meja kerja bersama untuk pengkarya Malaysia. Terokai panduan praktikal dan rancang bengkel anda.")}</p>
        <div class="actions">
          <a class="button" data-auth="guest" href="pages/signup">${t("Become a member", "Daftar sebagai ahli")} ${icon("next")}</a>
          <a class="arrow-link" data-auth="guest" href="pages/login">${t("Member login", "Log masuk ahli")} <span aria-hidden="true">↗</span></a>
          <a class="button" data-auth="member" hidden href="pages/dashboard">${t("Open my dashboard", "Buka papan pemuka saya")} ${icon("next")}</a>
        </div>
      </div>
    </section>
    <section class="programme" aria-labelledby="inside-title"><div class="wrap section">
      <div class="section-head"><div><p class="eyeline">${t("Inside the club", "Dalam kelab")}</p><h2 id="inside-title">${t("From the workbench", "Dari meja kerja")}</h2></div>
        <a class="arrow-link" href="pages/library">${t("Browse the guides", "Lihat panduan")} <span aria-hidden="true">↗</span></a></div>
      <div class="programme-grid">${programmes.map(([id, photo, topic, title]) => `<a class="programme-card" href="pages/guide?id=${id}"><div class="programme-art"><img src="${photo}" loading="lazy" alt=""></div><div class="programme-meta"><span>${topic}</span><span aria-hidden="true">↗</span></div><h3>${title}</h3></a>`).join("\n")}</div>
    </div></section>
    <section class="club-band"><div class="wrap"><div><p class="eyeline">${t("Member library","Pustaka ahli")}</p><h2>${t("Keep your place", "Simpan bacaan anda")}</h2><p>${t("Save guides to your shelf and pick up where you left off.", "Simpan panduan di rak anda dan sambung dari tempat bacaan terakhir.")}</p></div>
      <a class="button" href="pages/shelf">${t("Visit my reading shelf", "Lihat rak bacaan saya")}</a></div></section>`,
    ),
    "pages/plans.html": document("plans",t("Workshop access plans","Pelan akses bengkel"),
      `<div class="wrap section pass-layout"><div class="pass-visual"><img src="/art/member-shop/clay.webp" alt="${t("A potter shaping clay at the wheel.", "Pembuat tembikar membentuk tanah liat pada roda putar.")}"></div><div><p class="eyeline">Ruang Reka</p>${billingSection(language,"plan",{title:t("Workshop access","Akses bengkel"),signup:"signup?next=plans",library:"library"})}</div></div>`)
      .replace("</body>",'<script src="../assets/billing.js"></script></body>'),
    "assets/billing.js":billingScript(language),
    "data/plans.json":JSON.stringify(passPlans,null,2)+"\n",
    "pages/signup.html": authPage("signup"),
    "pages/login.html": authPage("login"),
    "pages/dashboard.html": memberPage(
      "dashboard",
      t("Member dashboard", "Papan pemuka ahli"),
      `
        <div class="dash-head"><div><p class="eyeline">${t("Your workbench", "Meja kerja anda")}</p><h1>${t("Member dashboard", "Papan pemuka ahli")}</h1>
        <p>${t("Welcome back,", "Selamat kembali,")} <strong data-member-name></strong>.</p></div>${pass}</div>
        <div class="member-stats"><div><strong id="guides-count">…</strong><span>${t("Library guides", "Panduan pustaka")}</span></div><div><strong id="saved-count">…</strong><span>${t("Saved to shelf", "Disimpan di rak")}</span></div><div><strong id="read-count">…</strong><span>${t("Marked as read", "Ditanda sudah dibaca")}</span></div></div>
        <div class="dash-shortcuts"><a class="button secondary" href="plans">${t("Membership plans", "Pelan keahlian")}</a><a class="button" href="library">${t("Open library", "Buka pustaka")}</a><a class="button secondary" href="shelf">${t("Open my shelf", "Buka rak saya")}</a><a class="arrow-link" href="profile">${t("Edit profile", "Sunting profil")}</a></div><div id="dash-feature"></div>`,
    ),
    "pages/library.html": memberPage(
      "library",
      t("Members’ library", "Pustaka ahli"),
      `
        ${back}<header class="club-pagehead"><p class="eyeline">Ruang Reka</p><h1>${t("Members’ library", "Pustaka ahli")}</h1><p>${t("Find a workshop guide, preview its notes or add it to your shelf.", "Cari panduan bengkel, baca nota ringkas atau simpan di rak anda.")}</p></header>
        <p><a class="arrow-link" href="plans">${t("Explore Studio Pass guides", "Terokai panduan Pas Studio")} ↗</a></p>
        <div class="filters"><label class="field search-field"><span>${t("Search the library", "Cari dalam pustaka")}</span><input type="search" id="resource-search"></label>
        <label class="field"><span id="resource-topic-label">${t("Topic", "Topik")}</span><select id="resource-topic" aria-labelledby="resource-topic-label"><option value="">${t("All topics", "Semua topik")}</option></select></label></div>
        ${grid}`,
    ),
    "pages/shelf.html": memberPage(
      "shelf",
      t("My reading shelf", "Rak bacaan saya"),
      `${back}<header class="club-pagehead"><p class="eyeline">Ruang Reka</p><h1>${t("My reading shelf", "Rak bacaan saya")}</h1><p>${t("Your saved guides and the ones you have finished reading.", "Panduan yang anda simpan dan yang sudah selesai dibaca.")}</p></header>
      <div class="reading-filter" role="group" aria-label="${t("Show guides", "Pilih panduan")}"><button class="marker-button" type="button" data-shelf-kind="saved" aria-pressed="true">${t("Saved", "Disimpan")}</button><button class="marker-button" type="button" data-shelf-kind="completed" aria-pressed="false">${t("Read", "Sudah dibaca")}</button></div>${grid}
      <p class="spaced"><a class="arrow-link" href="library">${t("Browse the library", "Lihat pustaka")}</a></p>`,
    ),
    "pages/guide.html": memberPage(
      "guide",
      t("Workshop guide", "Panduan bengkel"),
      `<p class="breadcrumb"><a href="library">← ${t("Back to library", "Kembali ke pustaka")}</a></p><div id="article"><p data-loading>${loading}</p></div>`,
    ),
    "pages/profile.html": memberPage(
      "profile",
      t("My profile", "Profil saya"),
      `
        ${back}
        <div class="profile-panel"><div>
          <h1>${t("My profile", "Profil saya")}</h1>
          <div class="panel spaced">
            <p>${t("Signed in as", "Log masuk sebagai")} <strong data-member-email></strong></p>
            <form id="profile-form" method="post">
              ${field(t("Display name", "Nama paparan"), "name", "text", 'required maxlength="80" autocomplete="nickname"')}
              ${note}
              <button type="submit" class="button" disabled>${t("Save profile", "Simpan profil")}</button>
            </form>
          </div>
        </div>${pass}</div>`,
    ),
    "assets/site.css": stylesFor("membership")+billingStyles,
    "assets/app.js": templateClient(language, "membership"),
    "data/resources.json": JSON.stringify(resources, null, 2) + "\n",
  };
  return {
    name: t("Membership", "Keahlian"),
    description: t(
      "A creative members’ club with accounts, a private library and member profiles.",
      "Kelab kreatif dengan akaun, pustaka peribadi dan profil ahli.",
    ),
    files,
  };
}

export function shopTemplate(language = "en") {
  const { t, document, field, note, authPage, art, artAlt } = layout(language, "shop");
  const products = [
    {
      id: "temu-cup",
      name: t("Temu ceramic cup", "Cawan seramik Temu"),
      category: t("Ceramics", "Seramik"),
      photo: "cup",
      material: t("Speckled glazed stoneware", "Tembikar batu dengan glasir berbintik"),
      dimensions: t("250 ml capacity", "Kapasiti 250 ml"),
      care: t(
        "Wash with a soft sponge, rinse well and let the cup dry fully before storing.",
        "Cuci dengan span lembut, bilas dan biarkan cawan kering sebelum disimpan.",
      ),
      description: t(
        "A rounded stoneware cup with a generous handle and speckled glaze. A comfortable companion for morning tea or coffee. Capacity 250 ml.",
        "Cawan seramik berbentuk bulat dengan pemegang lebar dan kemasan glasir berbintik. Selesa digunakan untuk teh atau kopi pagi. Kapasiti 250 ml.",
      ),
      price: 4800,
    },
    {
      id: "anyam-tote",
      name: t("Anyam woven tote", "Beg anyaman Anyam"),
      category: t("Woven goods", "Anyaman"),
      photo: "tote",
      material: t(
        "Woven pandan with braided handles",
        "Daun pandan dianyam dengan pemegang berjalin",
      ),
      dimensions: t("Approx. 32 cm wide", "Lebar kira-kira 32 cm"),
      care: t(
        "Brush away dust with a soft, dry cloth. Keep the weave dry and store the bag where air can circulate.",
        "Lap habuk dengan kain lembut yang kering. Pastikan anyaman kering dan simpan beg di tempat yang mempunyai pengudaraan baik.",
      ),
      description: t(
        "A roomy woven carryall with two loop handles. Bring it to the market or use it to hold works in progress beside your desk. Approximate width 32 cm.",
        "Beg anyaman lapang dengan dua pemegang gelung. Bawa ke pasar atau letakkan bahan projek di sisi meja. Lebar anggaran 32 cm.",
      ),
      price: 9600,
    },
    {
      id: "garis-notebook",
      name: t("Garis linen notebook", "Buku nota linen Garis"),
      category: t("Stationery", "Alat tulis"),
      photo: "notebook",
      material: t("Linen cover and unruled paper", "Kulit linen dan kertas tanpa garisan"),
      dimensions: t("A5 · 96 blank pages", "A5 · 96 halaman kosong"),
      care: t(
        "Keep the paper away from damp surfaces. Gently brush the linen cover and store the notebook flat.",
        "Jauhkan kertas daripada permukaan lembap. Berus kulit linen dengan lembut dan simpan buku secara mendatar.",
      ),
      description: t(
        "A clothbound notebook for sketches, measurements and ideas. Its compact A5 format fits easily into an everyday bag. Includes 96 plain pages.",
        "Buku nota berjilid kain untuk lakaran, ukuran dan idea. Saiz A5 mudah dimasukkan ke dalam beg harian. Mengandungi 96 halaman kosong.",
      ),
      price: 3200,
    },
  ];
  const loading = t("Loading…", "Sedang dimuatkan…");
  const shopping = (page, title, body) =>
    document(
      page,
      title,
      `
    <section class="wrap section">
      <p class="breadcrumb"><a href="${pagePath(page, "catalog")}">${icon("back")} ${t("Shop the collection", "Lihat koleksi")}</a></p>
      ${body}
    </section>`,
    );
  const files = {
    "index.html": document(
      "home",
      t("Independent craft shop", "Kedai kraf bebas"),
      `
    <section class="shop-editorial">
      <div class="shop-intro">
        <p class="eyeline">${t("A Malaysian craft shop", "Kedai kraf Malaysia")}</p>
        <h1>${t("Clay, weave <em>&amp; paper.</em>", "Tanah liat, anyaman <em>&amp; kertas.</em>")}</h1>
        <div class="intro-side"><p>${t("Everyday objects for the table, the market and the things you put to paper.", "Barangan harian untuk meja makan, menemani anda ke pasar dan mencatat idea di atas kertas.")}</p>
          <a class="arrow-link" href="pages/catalog">${t("Shop the collection", "Lihat koleksi")} ${icon("next")}</a></div>
        <svg class="botanical" aria-hidden="true" viewBox="0 0 200 240" fill="none" stroke="currentColor" stroke-width="1.45">
          <path d="M200 237Q121 181 127 32M128 93Q93 36 135 4Q153 47 128 93M129 114Q110 60 31 42Q44 96 129 114M130 116Q180 98 188 34Q140 63 130 116M145 167Q90 111 3 122Q68 177 145 167M146 167Q198 143 215 94Q167 108 146 167M172 208Q145 175 70 219Q118 238 172 208"/>
          <path d="M127 72Q127 36 135 4M129 114Q83 73 31 42M130 116Q161 86 188 34M145 167Q78 134 3 122M146 167Q185 131 215 94M172 208Q129 202 70 219"/>
        </svg>
      </div>
      <figure aria-label="${t("Collection gallery","Galeri koleksi")}">
        <div class="shop-photo">
          <img id="collection-art" src="${art}" alt="${artAlt}" fetchpriority="high">
          <div id="product-pins"></div>
          <a id="object-slide" hidden></a>
        </div>
        <figcaption class="photo-caption">
          <div aria-live="polite" aria-atomic="true">
            <span id="collection-label">${t("The everyday collection", "Koleksi harian")}</span>
            <span id="pin-hint" hidden>${t("Select a + to explore an object", "Pilih tanda + untuk melihat barangan")}</span>
            <a id="slide-name" hidden></a>
          </div>
          <div id="gallery-controls" hidden>
            <button type="button" aria-label="${t("Previous image", "Gambar sebelumnya")}">${icon("back")}</button>
            <button type="button" aria-label="${t("Next image", "Gambar seterusnya")}">${icon("next")}</button>
          </div>
        </figcaption>
      </figure>
    </section>
    <section class="wrap section">
      <div class="section-head"><h2>${t("From our shelves", "Pilihan dari kedai")}</h2><a class="arrow-link" href="pages/catalog">${t("View all products", "Lihat semua produk")} <span aria-hidden="true">↗</span></a></div>
      <div id="product-list" class="collection-grid"><p data-loading>${loading}</p></div>
    </section><section class="wrap care-feature"><img src="/art/member-shop/tote.webp" alt="${t("Detail of the pandan weave of the Anyam tote.", "Perincian anyaman pandan pada beg Anyam.")}" loading="lazy"><div><p class="eyeline">${t("Materials & care", "Bahan & penjagaan")}</p><h2>${t("Living with handmade things", "Menjaga barangan buatan tangan")}</h2><p>${t("Simple notes on cleaning glazed clay, storing woven pandan and keeping linen in good condition.", "Panduan ringkas mencuci tembikar berglasir, menyimpan anyaman pandan dan menjaga kain linen.")}</p><a class="arrow-link" href="pages/materials">${t("Read the care notes", "Baca nota penjagaan")} <span aria-hidden="true">↗</span></a></div></section>`,
    ),
    "pages/catalog.html": document(
      "catalog",
      t("The collection", "Koleksi kedai"),
      `
    <section class="wrap section">
      <header class="collection-title"><p class="eyeline">Kedai Rona</p><h1>${t("The collection", "Koleksi kedai")}</h1>
      <p>${t("Choose an object by its use or material, or compare prices across the shelves.", "Pilih barangan mengikut kegunaan atau bahan, atau bandingkan harga dalam koleksi.")}</p></header>
      <div class="filters"><label class="field search-field"><span>${t("Search products", "Cari produk")}</span><input id="product-search" type="search"></label>
      <label class="field"><span id="category-filter-label">${t("Category", "Kategori")}</span><select id="category-filter" aria-labelledby="category-filter-label"><option value="">${t("All categories", "Semua kategori")}</option></select></label>
      <label class="field"><span id="sort-products-label">${t("Sort by", "Susun mengikut")}</span><select id="sort-products" aria-labelledby="sort-products-label"><option value="featured">${t("Featured", "Pilihan kedai")}</option><option value="low">${t("Price, low to high", "Harga, rendah ke tinggi")}</option><option value="high">${t("Price, high to low", "Harga, tinggi ke rendah")}</option><option value="name">${t("Name, A–Z", "Nama, A–Z")}</option></select></label></div>
      <div class="result-line"><span id="product-count" role="status"></span><button id="reset-filters" class="text-link" type="button" hidden>${t("Reset filters", "Set semula penapis")}</button></div>
      <div id="product-list" class="collection-grid"><p data-loading>${loading}</p></div>
    </section>`,
    ),
    "pages/product.html": shopping(
      "product",
      t("Product details", "Butiran produk"),
      `
      <p id="product-loading" data-loading role="status">${loading}</p>
      <article id="product-detail" class="detail-layout" hidden>
        <div id="product-picture"></div>
        <div>
          <p id="product-category" class="eyeline"></p><h1 id="product-title"></h1>
          <p id="product-price" class="price money"></p>
          <p id="product-description"></p>
          <form id="add-form" method="post">
            ${field(t("Quantity", "Kuantiti"), "quantity", "number", 'required class="quantity" min="1" max="99" value="1" step="1" inputmode="numeric"')}
            ${note}
            <button type="submit" class="button" disabled>${icon("cart")} ${t("Add to cart", "Tambah ke troli")}</button>
          </form>
          <p class="spaced"><a id="view-cart" hidden href="cart">${t("View cart", "Lihat troli")}</a></p>
          <dl class="product-specs" id="product-specs"></dl>
        </div>
      </article>`,
    ),
    "pages/materials.html": shopping(
      "materials",
      t("Materials & care", "Bahan & penjagaan"),
      `
      <header class="collection-title"><p class="eyeline">Kedai Rona</p><h1>${t("Materials & care", "Bahan & penjagaan")}</h1>
      <p>${t("Keep the care instructions for each object close at hand.", "Rujuk cara menjaga setiap barangan dalam koleksi.")}</p></header>
      <div id="material-list" class="spaced"><p data-loading>${loading}</p></div>`,
    ),
    "pages/cart.html": shopping(
      "cart",
      t("Shopping cart", "Troli beli-belah"),
      `
      <h1>${t("Shopping cart", "Troli beli-belah")}</h1>
      <div id="cart-list"><p data-loading>${loading}</p></div>
      <div id="cart-summary" class="cart-summary narrow spaced" hidden>
        <p class="details-row"><strong>${t("Order total", "Jumlah pesanan")}</strong><strong id="cart-total" class="money"></strong></p>
        <a id="checkout-link" class="button" href="checkout">${t("Continue to checkout", "Teruskan pembayaran")} ${icon("next")}</a>
      </div>`,
    ),
    "pages/signup.html": authPage("signup"),
    "pages/login.html": authPage("login"),
    "pages/checkout.html": shopping(
      "checkout",
      t("Checkout", "Pembayaran"),
      `
      <h1>${t("Checkout", "Pembayaran")}</h1>
      <p id="checkout-loading" data-loading role="status">${loading}</p>
      <div id="checkout-body" class="checkout-layout" hidden>
        <form id="checkout-form" method="post" class="panel">
          <h2>${t("Delivery details", "Butiran penghantaran")}</h2>
          ${field(t("Recipient name", "Nama penerima"), "name", "text", 'required maxlength="80" autocomplete="name"')}
          ${field(t("Email address", "Alamat e-mel"), "email", "email", 'required maxlength="254" autocomplete="email"')}
          <label class="field"><span>${t("Delivery address", "Alamat penghantaran")}</span><textarea name="address" required maxlength="500" rows="3" autocomplete="street-address"></textarea></label>
          <fieldset><legend>${t("Payment method", "Kaedah pembayaran")}</legend>
            <label class="radio"><input type="radio" name="method" value="cod" required>${t("Cash on delivery", "Bayar semasa terima")}</label>
            <label class="radio"><input type="radio" name="method" value="chip" required>${t("Online payment with CHIP", "Bayaran dalam talian melalui CHIP")}</label>
          </fieldset>
          ${note}
          <button type="submit" class="button" disabled>${t("Place order", "Buat pesanan")} ${icon("next")}</button>
        </form>
        <aside class="panel"><h2>${t("Your order", "Pesanan anda")}</h2><ul id="checkout-items" class="summary-list"></ul>
          <p class="details-row"><strong>${t("Order total", "Jumlah pesanan")}</strong><strong id="checkout-total" class="money"></strong></p>
          <a href="cart">${t("Edit cart", "Sunting troli")}</a>
        </aside>
      </div>
      <div id="saved-order" class="panel narrow" hidden><h2>${t("Your order has been saved.", "Pesanan anda telah disimpan.")}</h2>
        <a id="saved-order-link" class="button" href="orders">${t("View order", "Lihat pesanan")}</a>
      </div>
      <p class="spaced"><a href="cart">${t("Return to cart", "Kembali ke troli")}</a></p>`,
    ),
    "pages/confirmation.html": shopping(
      "confirmation",
      t("Order details", "Butiran pesanan"),
      `
      <h1>${t("Order details", "Butiran pesanan")}</h1>
      <p id="order-loading" data-loading role="status">${loading}</p>
      <div id="order-info" class="panel narrow" hidden>
        <h2>${t("Order summary", "Ringkasan pesanan")}</h2>
        <ul id="order-items" class="summary-list"></ul>
        <div class="details-row"><span>${t("Order number", "Nombor pesanan")}</span><strong class="order-id" id="order-number"></strong></div>
        <div class="details-row"><span>${t("Status", "Status")}</span><strong id="order-status" role="status"></strong></div>
        <div class="details-row"><span>${t("Payment method", "Kaedah pembayaran")}</span><strong id="order-method"></strong></div>
        <div class="details-row"><span>${t("Order total", "Jumlah pesanan")}</span><strong id="order-total" class="money"></strong></div>
        <div class="actions spaced">
          <button class="button" type="button" id="pay-order" hidden>${t("Continue with CHIP", "Teruskan dengan CHIP")}</button>
          <button class="button secondary" type="button" id="refresh-order">${t("Refresh status", "Muat semula status")}</button>
        </div>
      </div>
      <p class="spaced"><a href="orders">${t("All my orders", "Semua pesanan saya")}</a></p>`,
    ),
    "pages/orders.html": shopping(
      "orders",
      t("My orders", "Pesanan saya"),
      `
      <h1>${t("My orders", "Pesanan saya")}</h1>
      <p>${t("Open an order to see its current payment status.", "Buka pesanan untuk melihat status pembayaran terkini.")}</p>
      <div class="panel" id="orders-list"><p data-loading>${loading}</p></div>`,
    ),
    "assets/site.css": stylesFor("shop"),
    "assets/app.js": templateClient(language, "shop"),
    "data/catalog.json": JSON.stringify(products, null, 2) + "\n",
  };
  return {
    name: t("E-commerce", "E-dagang"),
    description: t(
      "A craft storefront with a catalog, customer accounts, cart, checkout and order history.",
      "Kedai kraf dengan katalog, akaun pelanggan, troli, pembayaran dan sejarah pesanan.",
    ),
    files,
  };
}
