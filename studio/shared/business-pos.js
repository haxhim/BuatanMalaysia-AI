import { businessPosClient } from "./business-pos-client.js";
import { businessPosStyles } from "./business-pos-styles.js";
import { databaseOperatorGuide } from "./project-guide.js";

const paths = {
  counter: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  history: "M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2",
  logout: "M10 4H4v16h6M9 12h12m-5-5 5 5-5 5",
  add: "M5 12h14M12 5v14",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6",
  bag: "M4 8h16l1 13H3zM8 10V7a4 4 0 0 1 8 0v3",
  print: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1",
  edit: "m4 16 12-12 4 4-12 12-5 1zM13 7l4 4",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  refresh: "M20 3v6h-6M4 21v-6h6M20 9a8.5 8.5 0 0 0-16-1M4 15a8.5 8.5 0 0 0 16 1",
  check: "m5 12 5 5L20 6",
  cash: "M2 5h20v14H2zM5 12h1m12 0h1M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  receipt: "M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6m-6 4h6m-6 4h3",
};
const icon = (key) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const brand = `<span class="brand"><svg aria-hidden="true" viewBox="0 0 36 36">
  <rect width="36" height="36" rx="10" fill="#d1f677"/>
  <path fill="#123f37" d="M9 7h12a6 6 0 0 1 4 10.5A6 6 0 0 1 21 29H9z"/>
  <path d="M15 13h5m-5 9h6" stroke="#d1f677" stroke-width="3.5" stroke-linecap="round"/>
</svg>Buma POS</span>`;

// Original vector artwork is part of the page, including in an offline installation.
const register = `<svg class="register" viewBox="0 0 400 344" aria-hidden="true">
  <ellipse cx="202" cy="310" rx="132" ry="14" fill="#082e28"/>
  <g fill="#d1f677"><path d="M66 121q0 22-22 22 22 0 22 22 0-22 22-22-22 0-22-22M328 56q0 34-34 34 34 0 34 34 0-34 34-34-34 0-34-34"/>
    <circle cx="80" cy="78" r="5"/><circle cx="346" cy="218" r="5"/></g>
  <g transform="rotate(-9 200 176)" stroke="#092e29" stroke-width="4" stroke-linejoin="round">
    <rect x="113" y="103" width="187" height="207" rx="25" fill="#78a994"/>
    <rect x="104" y="91" width="187" height="207" rx="25" fill="#d1f677"/>
    <path d="M130 113h135" stroke-width="11" stroke-linecap="round"/>
    <path d="M140 113V23l14 9 14-9 14 9 14-9 14 9 14-9 14 9 14-9v90z" fill="#fffdf2"/>
    <path d="M161 54h69m-69 16h35m18 0h16m-69 16h35m18 0h16" stroke-linecap="round" stroke="#659284" stroke-width="6"/>
    <rect x="126" y="136" width="142" height="47" rx="9" fill="#113f37"/>
    <path d="M194 158l7 7 14-15m10 8 7 7 14-15" fill="none" stroke="#d1f677" stroke-width="5" stroke-linecap="round"/>
    <path d="M145 159h18" stroke="#8fbcb2" stroke-width="5" stroke-linecap="round"/>
    <g fill="#fffdf2">${[0, 1, 2].map((col) => [0, 1, 2].map((row) =>
      `<rect x="${127 + 35 * col}" y="${199 + 27 * row}" width="27" height="20" rx="6"/>`).join("")).join("")}</g>
    <rect x="232" y="199" width="36" height="74" rx="8" fill="#ffaf77"/>
    <path d="M241 237l7 7 11-15" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;

function page(lang, t) {
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Buma POS</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main id="welcome">
    <div class="poster">
      ${brand}
      ${register}
      <p>${t("Your shop. Your counter.", "Kedai anda. Kaunter anda.")}</p>
    </div>
    <div class="access">
      <form id="auth" method="post">
        <h1 id="auth-title">${t("Sign in", "Log masuk")}</h1>
        <p class="muted">${t("Use your cashier account. Your own stock and sales stay private.", "Gunakan akaun juruwang anda. Stok dan rekod jualan anda kekal peribadi.")}</p>
        <label id="store-field" hidden>${t("Shop name on receipts", "Nama kedai pada resit")}
          <input id="store" name="name" maxlength="60" autocomplete="organization" disabled>
        </label>
        <label>${t("Email", "E-mel")}<input type="email" name="email" maxlength="254" autocomplete="username" required></label>
        <label>${t("Password", "Kata laluan")}
          <input id="password" type="password" name="password" autocomplete="current-password" maxlength="200" required>
          <small id="password-hint" hidden>${t("At least 10 characters", "Sekurang-kurangnya 10 aksara")}</small>
        </label>
        <button class="primary" id="enter" disabled>${t("Sign in", "Log masuk")}</button>
        <button class="link" type="button" id="switch" disabled>${t("Create a POS account", "Daftar akaun POS")}</button>
      </form>
    </div>
  </main>

  <div id="app" hidden>
    <header><div class="bar wrap">
      ${brand}
      <nav>
        <button id="counter-tab" aria-pressed="true">${icon("counter")}${t("Counter", "Kaunter")}</button>
        <button id="history-tab" aria-pressed="false">${icon("history")}${t("Sales history", "Sejarah jualan")}</button>
      </nav>
      <strong id="shop"></strong>
      <button class="quiet" id="logout">${icon("logout")}${t("Sign out", "Log keluar")}</button>
    </div></header>

    <main id="counter" class="wrap">
      <section id="catalog" tabindex="-1">
        <div class="row catalog-head">
          <h1>${t("Products", "Produk")} <span class="count" id="product-count"></span></h1>
          <button id="new-product" class="primary">${icon("add")}${t("Add product", "Tambah produk")}</button>
        </div>
        <label class="search">${icon("search")}
          <input id="search" type="search" autocomplete="off" aria-label="${t("Search products", "Cari produk")}" placeholder="${t("Search by product name", "Cari mengikut nama produk")}">
        </label>
        <div id="sources" hidden>
          <button data-source="all" aria-pressed="true">${t("All", "Semua")}</button>
          <button data-source="shared" aria-pressed="false">${t("Overview", "Ringkasan")}</button>
          <button data-source="private" aria-pressed="false">${t("Private", "Peribadi")}</button>
          <button id="refresh-catalog" aria-label="${t("Refresh catalog", "Muat semula katalog")}">${icon("refresh")}</button>
        </div>
        <p id="shared-hint" hidden>${t("Shared names and prices are managed in Overview.", "Nama dan harga produk kongsi diurus dalam Ringkasan.")}</p>
        <p id="catalog-error" class="error" role="status" hidden>${t("Shared prices unavailable. Refresh the catalog to retry.", "Harga produk kongsi tidak tersedia. Muat semula katalog untuk mencuba lagi.")}</p>
        <div id="products"></div>
        <div id="empty" class="placeholder">
          <svg width="108" viewBox="0 0 108 94" aria-hidden="true" stroke="#155846" stroke-linejoin="round" stroke-width="2.5">
            <path d="M16 37l37-19 38 19-38 20z" fill="#bfe9d7"/>
            <path d="M16 37v34l37 20V57z" fill="#fff"/><path d="M91 37v34L53 91V57z" fill="#d1f677"/>
            <path d="M16 37l37 20-13 13L3 49zm75 0L53 57l13 13 38-21z" fill="#f6faee"/>
            <path d="M54 1v10M31 8l6 7m40-7-6 7" stroke-linecap="round"/>
          </svg>
          <h2>${t("Add your first product", "Tambah produk pertama")}</h2>
          <p>${t("Select Add product to enter a name and price.", "Pilih Tambah produk untuk memasukkan nama dan harga.")}</p>
        </div>
        <p id="no-match" class="placeholder" hidden>${t("No matching products.", "Tiada produk yang sepadan.")}</p>
      </section>

      <aside id="basket" tabindex="-1">
        <div class="row basket-head">
          <h2>${icon("bag")}${t("Basket", "Bakul")} <span class="count" id="units"></span></h2>
          <button class="link mobile" id="back">${t("Products", "Produk")} ↑</button>
        </div>
        <div id="items"></div>
        <button id="review" hidden>${t("Apply changes and remove unavailable items", "Gunakan perubahan dan keluarkan produk yang tiada")}</button>
        <div class="placeholder" id="empty-basket">${icon("bag")}<p>${t("Select a product to add it to the basket.", "Pilih produk untuk menambahnya ke bakul.")}</p></div>
        <form id="payment">
          <div class="row total"><strong>${t("Total", "Jumlah")}</strong><output id="total"></output></div>
          <div class="row">
            <label for="cash">${t("Cash received (RM)", "Tunai diterima (RM)")}</label>
            <button class="link" id="exact" type="button">${t("Exact cash", "Tunai tepat")}</button>
          </div>
          <input id="cash" inputmode="decimal" autocomplete="off" placeholder="0.00" maxlength="16" required aria-describedby="change">
          <div id="notes" aria-label="${t("Quick cash amounts", "Pilihan tunai")}">
            ${[5, 10, 20, 50, 100].map(amount => `<button type="button" data-cash="${amount}">RM ${amount}</button>`).join("")}
          </div>
          <div class="row" id="change" aria-live="polite"><span id="balance-label"></span><strong id="balance"></strong></div>
          <button id="checkout" class="primary" disabled>${t("Complete sale", "Selesaikan jualan")}</button>
        </form>
      </aside>
      <button class="mobile primary" id="jump" hidden></button>
    </main>

    <main class="wrap" id="history" hidden>
      <h1>${t("Sales history", "Sejarah jualan")}</h1>
      <div class="stats">
        <div><span>${icon("cash")}${t("Today", "Hari ini")}</span><strong id="today"></strong></div>
        <div><span>${icon("history")}${t("Total sales", "Jumlah jualan")}</span><strong id="all-sales"></strong></div>
        <div><span>${icon("receipt")}${t("Receipts", "Resit")}</span><strong id="sale-count"></strong></div>
      </div>
      <label class="search">${icon("search")}<input id="find-sale" type="search" placeholder="${t("Find a receipt or product", "Cari resit atau produk")}" aria-label="${t("Search sales", "Cari jualan")}"></label>
      <div id="sales"></div>
      <p id="no-receipts" class="placeholder" hidden>${t("No matching receipts.", "Tiada resit yang sepadan.")}</p>
      <p class="placeholder" id="no-sales">${t("Your first sale will appear here.", "Jualan pertama anda akan dipaparkan di sini.")}</p>
      <button class="link" id="more" hidden>${t("Show more", "Papar lagi")}</button>
    </main>
  </div>

  <dialog id="editor" aria-labelledby="edit-title">
    <form id="product-form">
      <h2 id="edit-title"></h2>
      <p class="muted">${t("Only your account can see this product.", "Hanya akaun anda boleh melihat produk ini.")}</p>
      <label>${t("Product name", "Nama produk")}<input id="product-name" maxlength="64" autocomplete="off" required></label>
      <label>${t("Price (RM)", "Harga (RM)")}<input id="price" inputmode="decimal" placeholder="0.00" maxlength="9" autocomplete="off" required></label>
      <p class="error" id="product-error" role="alert"></p>
      <div class="actions">
        <button type="button" class="quiet" id="cancel">${t("Cancel", "Batal")}</button>
        <button class="primary">${t("Save product", "Simpan produk")}</button>
      </div>
    </form>
  </dialog>
  <main id="receipt" hidden>
    <span class="paid">${icon("check")}</span>
    <h1 id="receipt-title"></h1>
    <article id="paper"></article>
    <div class="actions">
      <button id="print" class="quiet">${icon("print")}${t("Print receipt", "Cetak resit")}</button>
      <button id="done" class="primary"></button>
    </div>
    <p id="print-help" role="status" hidden>${t("Choose Print in your browser menu or press Ctrl+P (⌘P on Mac). Only the receipt will print.", "Pilih Cetak dalam menu pelayar atau tekan Ctrl+P (⌘P pada Mac). Hanya resit akan dicetak.")}</p>
  </main>
  <div id="notice" role="alert" hidden></div>
  <template id="edit-icon">${icon("edit")}</template>
  <template id="trash-icon">${icon("trash")}</template>
  <script src="app.js"></script>
</body>
</html>
`;
}

export function businessPos(language = "en") {
  const lang = /^ms(?:[-_]|$)/i.test(language) ? "ms" : "en";
  const t = (en, ms) => lang === "ms" ? ms : en;
  const name = "Buma POS";
  const description = t(
    "A private cash register with MYR prices, printable receipts and sales history for each shop account.",
    "Kaunter tunai dengan harga MYR, resit boleh cetak dan sejarah jualan peribadi bagi setiap akaun kedai.",
  );
  const readme = [
    "# " + name, description,
    t("## Open the counter", "## Buka kaunter"),
    t(
      "Open the published app URL while the local host is running. You can close the Studio tab. For a standalone ZIP, run `docker compose up --build -d --wait` in its extracted directory and open http://127.0.0.1:4174/ unless APP_PORT was changed.",
      "Buka URL aplikasi terbitan semasa hos tempatan berjalan. Tab Studio boleh ditutup. Untuk ZIP kendiri, jalankan `docker compose up --build -d --wait` dalam direktori yang diekstrak dan buka http://127.0.0.1:4174/ jika APP_PORT tidak diubah.",
    ),
    t(
      "1. Create a POS account with a shop name, email and password of at least 10 characters. This sign-in is separate from Studio. Private stock starts empty. Linked counters also show names and prices from Overview.\n2. Choose Add product. Enter a name and price in RM. Use the pencil to edit it. Search for a product, select it and adjust quantities with + or −.\n3. Enter cash received or choose Exact cash. Check the change, then select Complete sale. This records cash only. No online charge or customer details are involved.\n4. Choose Print receipt and use the browser’s Print command (Ctrl+P or ⌘P). Open Sales history to reprint a receipt or review totals. Today uses Malaysian time.\n5. Sign out before leaving a shared device. Unsold baskets are kept in memory only. Use one tab per counter. If a sale is unconfirmed, retry in that tab or check history before ringing it up again.",
      "1. Daftar akaun POS dengan nama kedai, e-mel dan kata laluan sekurang-kurangnya 10 aksara. Log masuk ini berasingan daripada Studio. Stok peribadi bermula kosong. Kaunter yang dipautkan turut memaparkan nama dan harga daripada Ringkasan.\n2. Pilih Tambah produk. Masukkan nama dan harga dalam RM. Gunakan ikon pensel untuk menyunting. Cari dan pilih produk, kemudian laras kuantiti dengan + atau −.\n3. Masukkan tunai diterima atau pilih Tunai tepat. Semak baki dan pilih Selesaikan jualan. Kaunter hanya merekodkan tunai tanpa caj dalam talian atau butiran pelanggan.\n4. Pilih Cetak resit dan gunakan arahan Cetak pelayar (Ctrl+P atau ⌘P). Buka Sejarah jualan untuk mencetak semula resit atau menyemak jumlah. Hari ini mengikut waktu Malaysia.\n5. Log keluar sebelum meninggalkan peranti kongsi. Bakul yang belum dijual hanya disimpan dalam memori. Gunakan satu tab bagi setiap kaunter. Jika jualan belum disahkan, cuba lagi dalam tab yang sama atau semak sejarah sebelum merekodkannya semula.",
    ),
    t(
      "Shared products are read-only and do not affect private stock. Return to this tab to refresh. If names or prices change, review the basket, apply changes and enter cash again. Standalone exports work with private products. Each sale supports up to 50 distinct products and 999 units per product. Prices range from RM 0.01 to RM 999,999.99. Editing an item updates its price in the open basket and clears the cash entry. Saved receipts retain the original price.",
      "Produk kongsi hanya boleh dibaca dan tidak menjejaskan stok peribadi. Kembali ke tab ini untuk memuat semula katalog. Jika nama atau harga berubah, semak bakul, gunakan perubahan dan masukkan tunai semula. Eksport kendiri menggunakan produk peribadi. Setiap jualan boleh mengandungi sehingga 50 produk berbeza dan 999 unit bagi setiap produk. Julat harga ialah RM 0.01 hingga RM 999,999.99. Apabila produk dalam bakul disunting, harganya dikemas kini dan ruangan tunai dikosongkan. Resit yang disimpan mengekalkan harga asal.",
    ),
    databaseOperatorGuide(lang, false),
  ].join("\n\n") + "\n";
  const guide = [
    "# " + name + " · " + t("App guide", "Panduan aplikasi"),
    t(
      "`index.html` contains the account, counter, product editor, history and receipt views. `styles.css` controls the layout and print rules. `app.js` calls StudioApp.request for session, signup, login and logout. SQLite stores app_members and app_visitors on the host.",
      "`index.html` mengandungi paparan akaun, kaunter, penyunting produk, sejarah dan resit. `styles.css` mengawal susun atur dan cetakan. `app.js` memanggil StudioApp.request untuk session, signup, login dan logout. SQLite menyimpan app_members dan app_visitors pada hos.",
    ),
    t(
      "records.list and records.save use app_records scoped by project, stage and signed-in member. pos.catalog returns shared names and prices on linked hosts after login. Each sale stores shared: true on shared lines. Never copy these into private stock. Keep passwords and records out of source files.",
      "records.list dan records.save menggunakan app_records mengikut projek, persekitaran dan ahli yang log masuk. pos.catalog memulangkan nama dan harga produk kongsi selepas log masuk pada hos terpaut. Setiap jualan merekodkan shared: true bagi produk kongsi. Jangan salin produk ini ke stok peribadi. Jangan simpan kata laluan atau rekod dalam fail sumber.",
    ),
    "- `pos-products` → { name, price }\n- `pos-sales` → { shop, created, items: [{ id, name, price, quantity }], total, cash, change }",
    t(
      "Amounts are integer sen. created is Unix time in milliseconds. Save a sale as one snapshot with a stable retry ID. Never derive old receipts from current prices. Members can edit their records. The app does not verify payments.",
      "Amaun disimpan dalam sen bulat. created ialah masa Unix dalam milisaat. Simpan satu salinan lengkap bagi setiap jualan dan kekalkan ID semasa mencuba semula. Jangan kira semula resit lama dengan harga semasa. Ahli boleh menyunting rekod ini. Rekod ini tidak mengesahkan pembayaran.",
    ),
    t(
      "Test on phone and desktop. Sell two items at RM 3.10 for RM 10.00 and check RM 3.80 change. Edit the price and reload. Check the original receipt, then sign into a second account and verify its counter is empty.",
      "Uji pada telefon dan komputer. Jual dua unit pada harga RM 3.10, terima RM 10.00 dan semak baki RM 3.80. Ubah harga dan muat semula. Semak resit asal, kemudian log masuk ke akaun kedua dan pastikan kaunternya kosong.",
    ),
  ].join("\n\n") + "\n";
  return {
    name, description,
    files: {
      "index.html": page(lang, t),
      "styles.css": businessPosStyles,
      "app.js": businessPosClient,
      "README.md": readme,
      "AGENTS.md": guide,
      "database/collections.json": '{\n  "version": 1,\n  "collections": {}\n}\n',
      "database/schema.json": '{\n  "version": 1,\n  "tables": {}\n}\n',
      "database/queries.sql": `-- ${t("Bind project, stage and member on the host.", "Ikat project, stage dan member pada hos.")}
SELECT collection, COUNT(*) AS records
FROM app_records
WHERE project = :project AND stage = :stage AND member = :member
  AND collection IN ('pos-products', 'pos-sales')
GROUP BY collection;
`,
    },
  };
}
