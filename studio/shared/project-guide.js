import { artworkIn } from "../public/app-files.js";
import { schemaAuthoringGuide } from "./schema-authoring.js";
import { schemaPath } from "./project-schema.js";

const blueprints = {
  blank: { collections: {}, tables: ["app_seed_rows", "app_records"] },
  membership: {
    collections: { resources: "member", plans: "public" },
    tables: [
      "app_seed_rows",
      "app_members",
      "app_visitors",
      "app_records",
      "app_billing",
    ],
  },
  system: {
    collections: { plans: "public" },
    tables: [
      "app_seed_rows",
      "app_members",
      "app_visitors",
      "app_records",
      "app_project_presets",
      "app_billing",
    ],
  },
  corporate: {
    collections: { services: "public" },
    tables: ["app_seed_rows", "app_enquiries"],
  },
  sales: {
    collections: { editions: "public" },
    tables: [
      "app_seed_rows",
      "app_reservations",
      "app_enquiries",
      "app_billing",
    ],
  },
  shop: {
    collections: { catalog: "catalog" },
    tables: [
      "app_seed_rows",
      "app_members",
      "app_visitors",
      "app_orders",
      "app_payments",
    ],
  },
};
const tasks = {
  blank: [
    [
      "Add a page",
      "Tambah halaman",
      "Create pages/about.html. Link to it as pages/about from index.html. A nested page loads ../styles.css and ../app.js.",
      "Cipta pages/about.html. Gunakan pautan pages/about di index.html. Halaman bersarang memuatkan ../styles.css dan ../app.js.",
    ],
    [
      "Add a public collection",
      "Tambah koleksi awam",
      'Create data/events.json with rows such as [{"id":"open-day","title":"Open day"}]. Set events to public in database/collections.json. Call content.list with {collection:\'events\'} and render items.',
      'Cipta data/events.json seperti [{"id":"hari-terbuka","title":"Hari terbuka"}]. Tetapkan events kepada public dalam database/collections.json. Panggil content.list dengan {collection:\'events\'} dan paparkan items.',
    ],
  ],
  system: [
    [
      "Edit the sample documents",
      "Sunting dokumen contoh",
      "Edit the public examples at the end of assets/app.js. Their order matches the data-example buttons in index.html. Keep the first example in sync with sample-title, sample-sub and sample-body. Never use a member’s private document as an example.",
      "Sunting contoh awam di hujung assets/app.js mengikut susunan butang data-example dalam index.html. Padankan contoh pertama dengan sample-title, sample-sub dan sample-body. Jangan gunakan dokumen peribadi ahli sebagai contoh.",
    ],
    [
      "Review roles and paid access",
      "Semak peranan dan akses berbayar",
      "Use the project database to change an app user or administrator. The command members -- presets lists each independently generated local account. Review paid access with billing.options and billing.status after a verified plan purchase.",
      "Gunakan pangkalan data projek untuk menukar pengguna atau pentadbir aplikasi. Arahan members -- presets menyenaraikan akaun setempat yang dijana secara berasingan. Semak akses menggunakan billing.options dan billing.status selepas pembelian pelan disahkan.",
    ],
  ],
  membership: [
    [
      "Configure a workshop pass",
      "Konfigurasikan pas bengkel",
      "Edit data/plans.json. Set a positive price in sen and days from 1 to 365. A guide with access matching the plan ID is returned by members.content only while that member owns active access. Verify the free library, the checkout on pages/plans.html, the returned billing receipt and the newly available guides.",
      "Sunting data/plans.json. Tetapkan harga positif dalam sen dan days antara 1 dan 365. Panduan dengan access yang sepadan dengan ID pelan dihantar oleh members.content sepanjang tempoh akses ahli tersebut. Uji pustaka percuma, pembayaran di pages/plans.html, resit pengesahan dan panduan yang dibuka.",
    ],
    [
      "Publish a reading guide",
      "Terbitkan panduan bacaan",
      "Add a unique id and a guide to data/resources.json, following an existing row. pages/library.html searches the signed-in member's library; pages/guide.html?id=… opens the complete guide through members.content.",
      "Tambah panduan dengan id unik dalam data/resources.json mengikut struktur rekod sedia ada. pages/library.html mencari panduan ahli. pages/guide.html?id=… memuatkan panduan penuh melalui members.content.",
    ],
    [
      "Trace a member’s reading shelf",
      "Jejaki rak bacaan ahli",
      "The dashboard and pages/shelf.html use records.list/save/remove with collection ruang-reka-library. Each record stores guide and kind (saved, completed or recent) in app_records for the signed-in member. Test with two separate accounts.",
      "Papan pemuka dan pages/shelf.html menggunakan records.list/save/remove untuk koleksi ruang-reka-library. app_records menyimpan guide dan kind (saved, completed atau recent) mengikut ahli. Uji menggunakan dua akaun berasingan.",
    ],
  ],
  corporate: [
    [
      "Change the homepage photos",
      "Tukar foto halaman utama",
      "In index.html, edit the image, alt text and data-caption in each data-scene. Keep the first scene visible and the others hidden. Match the first caption to data-caption-text. The arrow buttons in assets/app.js change only the photo and caption.",
      "Dalam index.html, ubah imej, teks alt dan data-caption bagi setiap data-scene. Paparkan foto pertama sahaja dan padankan data-caption-text dengan kapsyen pertama. Butang anak panah dalam assets/app.js hanya menukar foto dan kapsyen.",
    ],
    [
      "Change the services offered",
      "Ubah perkhidmatan",
      "Edit data/services.json. Keep each id stable when renaming a service. pages/services.html reads content.list({collection:'services'}). The enquiry planner passes its selected service to pages/contact.html.",
      "Sunting data/services.json. Kekalkan id apabila menamakan semula perkhidmatan. pages/services.html membaca content.list({collection:'services'}). Perancang pertanyaan menghantar pilihan ke pages/contact.html.",
    ],
    [
      "Follow a new enquiry",
      "Jejaki pertanyaan baharu",
      "The contact form calls enquiry with name, email, topic and message. The host writes app_enquiries and returns its id. Publish, send one enquiry, then open Deploy → Live data to find its reference.",
      "Borang hubungan memanggil enquiry dengan name, email, topic dan message. Hos menulis app_enquiries dan memulangkan id. Terbitkan, hantar satu pertanyaan dan cari rujukannya di Deploy → Data langsung.",
    ],
  ],
  sales: [
    [
      "Update product photos",
      "Kemas kini foto produk",
      "In index.html, pair each data-scene image with its data-view thumbnail, numbered from 0. Update both image paths and match the button label to the image description. Selecting a photo does not change the edition or price.",
      "Dalam index.html, padankan setiap foto data-scene dengan gambar kecil data-view yang bernombor bermula daripada 0. Kemas kini kedua-dua laluan imej dan padankan label butang dengan keterangan imej. Pemilihan foto tidak mengubah edisi atau harga.",
    ],
    [
      "Verify a CHIP payment",
      "Sahkan bayaran CHIP",
      "The Pay with CHIP button calls billing.checkout with kind sale and the selected edition, quantity, initials, contact, quote in sen and request ID. The hosted pages/billing-portal.html checks billing.status on return. The independent sales.reserve request works without online payment.",
      "Butang Bayar melalui CHIP memanggil billing.checkout menggunakan kind sale serta edisi, kuantiti, parap, maklumat hubungan, sebut harga dalam sen dan ID permintaan. Hos menyemak billing.status di pages/billing-portal.html selepas pelanggan kembali. sales.reserve menyokong permintaan tempahan tanpa bayaran dalam talian.",
    ],
    [
      "Change an edition or its price",
      "Ubah edisi atau harga",
      "Edit data/editions.json. price and initialsPrice are integer Malaysian sen. The selector reads content.list({collection:'editions'}). Keep the id stable and use the name for display copy.",
      "Sunting data/editions.json. price dan initialsPrice ialah integer dalam sen Malaysia. Pemilih membaca content.list({collection:'editions'}). Kekalkan id dan gunakan name untuk teks paparan.",
    ],
    [
      "Follow a reservation",
      "Jejaki tempahan",
      "sales.reserve accepts name, email, edition, quantity (1–10), initials (up to 3 uppercase letters), note, quotedTotal and requestId. Reuse a requestId for the same attempt. The host checks the quote, records app_reservations and writes a matching owner enquiry. Verify id and total on the receipt.",
      "sales.reserve menerima name, email, edition, quantity (1–10), initials (hingga 3 huruf besar), note, quotedTotal dan requestId. Guna semula requestId untuk cubaan yang sama. Hos menyemak jumlah dan merekodkan app_reservations serta pertanyaan pemilik. Semak id dan total pada resit.",
    ],
  ],
  shop: [
    [
      "Add a product",
      "Tambah produk",
      "Copy a row in data/catalog.json with a new id. Set name, description and price in sen. category, material, dimensions, care and photo power filters, product photography and the care guide. Check the item in pages/catalog.html and pages/product.html?id=….",
      "Salin satu rekod data/catalog.json dengan id baharu. Tetapkan name, description dan price dalam sen. category, material, dimensions, care dan photo digunakan untuk penapis, gambar dan panduan penjagaan. Semak di pages/catalog.html dan pages/product.html?id=….",
    ],
    [
      "Trace checkout",
      "Jejaki pembayaran",
      "shop.catalog quotes product prices. cart.set({product,quantity}) changes the visitor cart. shop.checkout({name,email,address,method,requestId}) returns order and an optional checkoutUrl. The host calculates the order and verifies CHIP with the merchant. pages/confirmation.html and pages/orders.html query the signed-in buyer's own order.",
      "shop.catalog membekalkan harga produk. cart.set({product,quantity}) mengubah troli. shop.checkout({name,email,address,method,requestId}) memulangkan order dan checkoutUrl jika tersedia. Hos mengira jumlah dan mengesahkan bayaran CHIP dengan pedagang. pages/confirmation.html dan pages/orders.html membaca pesanan pembeli yang log masuk.",
    ],
  ],
};
function queriesFor(key, ms) {
  const lines = [
    ms
      ? "-- Jalankan pada database/starter.sqlite atau .app-state/studio.sqlite aplikasi yang dieksport."
      : "-- Run against database/starter.sqlite or the exported app's .app-state/studio.sqlite.",
    "SELECT collection, id, position FROM app_seed_rows WHERE project='application' AND stage='live' ORDER BY collection, position;",
  ];
  if (key === "membership" || key === "blank")
    lines.push(
      "SELECT collection, COUNT(*) AS records FROM app_records WHERE project='application' AND stage='live' GROUP BY collection;",
    );
  if (["membership", "shop", "system"].includes(key))
    lines.push(
      "SELECT id,name,email,role,created FROM app_members WHERE project='application' AND stage='live' AND deleted=0 ORDER BY created DESC;",
    );
  if (["membership", "sales", "system"].includes(key))
    lines.push(
      "SELECT kind,item,total,status,created FROM app_billing WHERE project='application' AND stage='live' ORDER BY created DESC;",
    );
  if (key === "sales")
    lines.push(
      "SELECT edition, quantity, price, initials_price, total FROM app_reservations WHERE project='application' AND stage='live' ORDER BY created DESC;",
    );
  if (key === "corporate" || key === "sales")
    lines.push(
      "SELECT id, topic, created FROM app_enquiries WHERE project='application' AND stage='live' ORDER BY created DESC;",
    );
  if (key === "shop")
    lines.push(
      "SELECT id, total, method, status FROM app_orders WHERE project='application' AND stage='live' ORDER BY created DESC;",
    );
  return lines.join("\n\n") + "\n";
}
export function databaseOperatorGuide(language, hasLogin) {
  const ms = language === "ms";
  const heading = ms ? "## Pangkalan data projek" : "## Project database";
  const scope = ms
    ? "Dalam Studio, buka ikon pangkalan data pada navigasi kiri projek. Pilih Pratonton untuk rekod dalam editor atau pangkalan data langsung untuk aplikasi pada URL terbitan. Pilih jadual untuk melihat struktur dan rekodnya. Suntingan disimpan pada pangkalan data yang dipilih."
    : "In Studio, open the database icon in the project’s left navigation. Select Preview for editor records or the live database for the published URL. Select a table to see its structure and rows. Edits are saved to the selected database.";
  const installation = ms
    ? "Pemasangan ZIP kendiri menyimpan data langsung dalam volume app-state, atau APP_DATA_DIR apabila menggunakan Node. Jalankan `docker compose exec app npm run db:inspect` untuk melihat jadual dan koleksi, atau `docker compose exec app npm run activity` untuk menyemak aktiviti pelanggan. Gunakan semula nama projek Compose dan volume yang sama semasa menaik taraf."
    : "A standalone ZIP keeps its live database in the app-state volume, or APP_DATA_DIR when using Node. Run `docker compose exec app npm run db:inspect` to see tables and collections, or `docker compose exec app npm run activity` for customer activity. Keep the same Compose project name and volume when upgrading.";
  if (!hasLogin) return [heading, scope, installation].join("\n\n");
  const access = ms
    ? "Untuk halaman log masuk projek ini, paparkan e-mel dan kata laluan awal akaun contoh dalam pangkalan data Studio yang sepadan. Kata laluan awal boleh dipaparkan sekali. Tetapkan semula untuk menjana kata laluan baharu. Jadual pengguna membolehkan pemilik menambah, menyunting dan memadam akaun."
    : "For this project’s sign-in page, reveal the example account’s email and initial password in the matching Studio database. Its initial password can be revealed once. Reset it to issue a replacement. The users table lets the owner add, edit and remove accounts.";
  const commands =
    "~~~sh\ndocker compose exec app npm run members -- preset\ndocker compose exec app npm run members -- list\n~~~";
  const accounts = ms
    ? 'Pada hos kendiri, jalankan arahan di atas selepas aplikasi bermula. Gunakan `presets` untuk menyenarai akaun contoh. Untuk templat dengan dua peranan, pilih `preset --slot admin` atau `preset --slot user`. Gunakan `rotate-preset` untuk menjana kata laluan baharu atau `restore-preset` selepas akaun contoh dipadam. Untuk pemasangan Node terus, gunakan `npm run members -- preset`. Perintah `add <email> "Nama Penuh"` menambah ahli. Gunakan ID daripada `list` dengan `edit <id> --name "Nama Baharu"`, `password <id>` atau `remove <id>`. Perintah tambah dan tukar kata laluan menerima kata laluan daripada gesaan terminal.'
    : 'Run the commands above on the standalone host after startup. Use `presets` to list example accounts. For a two-role template, choose `preset --slot admin` or `preset --slot user`. Use `rotate-preset` to generate a replacement password or `restore-preset` after removing the example account. Direct Node installations use `npm run members -- preset`. Use `add <email> "Full Name"` to add an account. Take an ID from `list` for `edit <id> --name "New Name"`, `password <id>` or `remove <id>`. The add and password commands prompt for the password.';
  const privacy = ms
    ? "Eksport berkongsi sumber dan data benih. Pangkalan data operasi menyimpan akaun pelanggan, sesi, pesanan dan kelayakannya. Setiap pemasangan menjana akaun contoh sendiri."
    : "Exports carry source and seed data. The running database stores customer accounts, sessions, orders and credentials. Each installation creates its own example accounts.";
  return [
    heading,
    scope,
    access,
    installation,
    commands,
    accounts,
    privacy,
  ].join("\n\n");
}

export function projectGuide(key, language, template) {
  const ms = language === "ms",
    t = (en, bm) => (ms ? bm : en);
  const info = blueprints[key] || blueprints.blank,
    work = tasks[key] || tasks.blank;
  const files = template.files,
    pages = Object.keys(files).filter((name) => name.endsWith(".html"));
  const copy = (key) => "`" + key + "`";
  const pageMap = pages
    .map((path) => {
      const title = files[path].match(/<title>([^<]+)<\/title>/i)?.[1] || path;
      return "- " + copy(path) + " — " + title.replaceAll("&amp;", "&");
    })
    .join("\n");
  const databaseGuide = databaseOperatorGuide(
    language,
    key === "membership" || key === "shop" || key === "system",
  );
  const readme =
    [
      "# " + template.name,
      template.description,
      "## " +
        t("Run locally with Docker", "Jalankan secara setempat dengan Docker"),
      t(
        "In the extracted deployable ZIP run the following command. The app opens at http://127.0.0.1:4174/. Set APP_PORT to choose another host port. Run the same command after editing source/ to redeploy. Docker keeps SQLite in the named volume.",
        "Dalam ZIP aplikasi yang diekstrak, jalankan arahan di bawah. Buka http://127.0.0.1:4174/. Tetapkan APP_PORT untuk menggunakan port lain. Jalankan arahan yang sama selepas menyunting source/. Docker menyimpan SQLite dalam volume bernama.",
      ),
      "~~~sh\ndocker compose up --build -d --wait\n~~~",
      t(
        "In Studio, hover over text or a photo in Live preview and choose its pencil. On touchscreens, long-press the element. You can replace the image or background and drag sections into place. Use Code for scripts and Database for stored records. Save the draft, then deploy the latest revision. The dialog shows the URL for this installation. Preview and published data use separate data scopes. To stop the exported app, run `docker compose down`.",
        "Dalam pratonton Studio, letakkan penuding pada teks atau gambar dan klik ikon pensel. Pada skrin sentuh, tekan lama pada elemen. Anda boleh menggantikan gambar atau latar dan menyeret seksyen. Gunakan Kod untuk skrip dan Pangkalan data untuk rekod tersimpan. Simpan draf dan deploy versi terkini. Dialog memaparkan URL pemasangan itu. Data pratonton dan data terbitan mempunyai skop berasingan. Untuk menghentikan aplikasi eksport, jalankan `docker compose down`.",
      ),
      databaseGuide,
      "## " + t("Page map", "Peta halaman"),
      pageMap,
      "## " + t("Data and editing", "Data dan penyuntingan"),
      info.tables.map(copy).join(", ") +
        ". " +
        t(
          "For feature-specific edits, see [AGENTS.md](AGENTS.md). The access manifest is [database/collections.json](database/collections.json), and [database/queries.sql](database/queries.sql) contains working SQLite queries.",
          "Lihat [AGENTS.md](AGENTS.md) untuk perubahan mengikut fungsi, [database/collections.json](database/collections.json) untuk akses koleksi dan [database/queries.sql](database/queries.sql) untuk pertanyaan SQLite yang boleh dijalankan.",
        ),
    ].join("\n\n") + "\n";
  const guide =
    [
      "# " + template.name + " · " + t("Agent guide", "Panduan ejen AI"),
      schemaAuthoringGuide(language),
      t(
        "Paths below are relative to the editable project root (source/ in the deployable ZIP).",
        "Laluan di bawah bermula dari akar projek yang boleh disunting (source/ dalam ZIP aplikasi).",
      ),
      "## " + t("Feature map", "Peta fungsi"),
      ...work.map(([en, bm, a, b]) => "### " + t(en, bm) + "\n\n" + t(a, b)),
      "## " + t("Browser and host boundary", "Pelayar dan hos"),
      t(
        "Use extensionless page links and classic scripts. Link to pages/login from the home page or ../ to return home from a nested page. Read the saved files and propose focused text edits to the affected sections. window.StudioApp.request(action,payload) returns a Promise. Read a query string using new URLSearchParams(StudioApp.query). Use StudioApp.navigate(relativeURL) for navigation and StudioApp.asset(path) for dynamic images. The iframe obtains data through this SDK.",
        "Gunakan URL halaman tanpa .html dan skrip klasik. Pautkan pages/login dari halaman utama atau ../ untuk kembali dari halaman bersarang. Baca fail yang disimpan dan cadangkan suntingan teks pada bahagian berkaitan. window.StudioApp.request(action,payload) memulangkan Promise. Baca rentetan pertanyaan melalui new URLSearchParams(StudioApp.query). Gunakan StudioApp.navigate(relativeURL) untuk navigasi dan StudioApp.asset(path) untuk imej dinamik. Iframe memperoleh data melalui SDK ini.",
      ),
      t(
        "session returns {user}; signup({name,email,password}), login({email,password}), profile({name}) and logout manage an app account. Supported collections use database/collections.json version 1 and data/<collection>.json arrays with unique IDs. New custom rows owned by a member can use records.save({collection,data}), records.list({collection}) and records.remove({collection,id}). Store merchant credentials on the host. Keep private data, agent notes and query files outside the public bundle.",
        "session memulangkan {user}. signup({name,email,password}), login({email,password}), profile({name}) dan logout mengurus akaun aplikasi. Koleksi menggunakan database/collections.json versi 1 serta tatasusunan data/<koleksi>.json dengan ID unik. Rekod baharu milik ahli boleh menggunakan records.save({collection,data}), records.list({collection}) dan records.remove({collection,id}). Simpan kunci pedagang pada hos. Data persendirian, nota ejen dan fail pertanyaan dikecualikan daripada paparan awam.",
      ),
      databaseGuide,
      "## " + t("Verify a change", "Sahkan perubahan"),
      t(
        "1. Open the affected page from index.html on desktop and a narrow phone.\n2. Complete the relevant workflow above. Refresh and revisit the page to check persistence.\n3. Deploy, open the returned local URL, repeat the workflow and republish. A stable app URL and existing member or transaction records should survive.\n4. In an extracted Docker app run `docker compose exec app npm run db:inspect`. The schema and clean default starter SQLite are in database/ at the ZIP root. Use the same volume for subsequent deployments.",
        "1. Buka halaman berkaitan daripada index.html pada desktop dan telefon.\n2. Lengkapkan aliran fungsi di atas. Muat semula untuk memeriksa data yang disimpan.\n3. Deploy, buka URL setempat yang dipaparkan, uji semula dan terbitkan versi seterusnya. URL dan rekod ahli atau transaksi perlu kekal.\n4. Dalam aplikasi Docker yang diekstrak, jalankan `docker compose exec app npm run db:inspect`. Skema dan SQLite templat asal berada dalam database/ di akar ZIP. Gunakan volume yang sama untuk penerbitan seterusnya.",
      ),
    ].join("\n\n") + "\n";
  return {
    ...template,
    files: {
      ...files,
      "README.md": readme,
      "AGENTS.md": guide,
      [schemaPath]: JSON.stringify({ version: 1, tables: {} }, null, 2) + "\n",
      "database/collections.json":
        JSON.stringify({ version: 1, collections: info.collections }, null, 2) +
        "\n",
      "database/queries.sql": queriesFor(key, ms),
      ...(artworkIn(files).length
        ? {
            "database/assets.json":
              JSON.stringify(artworkIn(files).sort(), null, 2) + "\n",
          }
        : {}),
    },
  };
}
