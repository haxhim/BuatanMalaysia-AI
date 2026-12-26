// Shared document structure for the editable member and shop starter files.
const strokes = {
  menu: "M3 8h18M3 16h18",
  cart: "M4.5 7h15l1 14h-17z M8 9V6a4 4 0 0 1 8 0v3",
  account: "M20 21a8 8 0 0 0-16 0M16.25 7.2a4.25 4.25 0 1 1-8.5 0 4.25 4.25 0 0 1 8.5 0",
  next: "M3 12h18m-7-7 7 7-7 7",
  back: "M21 12H3m7-7-7 7 7 7",
  location: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
};
export const icon = (name) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${strokes[name]}"/></svg>`;

// A folded strip of pandan for the shop and a radial printing block for the club.
const weave = `<svg class="shop-symbol" aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.1">
  <path d="M20 2 38 20 20 38 2 20Z M20 9 31 20 20 31 9 20Z M11 11l18 18m0-18L11 29M20 2v36M2 20h36"/>
</svg>`;
const rosette = `<svg class="club-symbol" aria-hidden="true" viewBox="-20 -20 40 40" fill="currentColor">
  ${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30})" d="M0-4Q-7-20 0-20T0-4Z"/>`).join("")}
</svg>`;

export const pagePath = (from, to) => {
  if (to === "home") return from === "home" ? "./" : "../";
  return (from === "home" ? "pages/" : "") + to;
};

export function layout(language, kind) {
  const lang = /^ms/i.test(language) ? "ms" : "en";
  const t = (english, malay) => (lang === "ms" ? malay : english);
  const shop = kind === "shop";
  const brand = shop ? "Kedai Rona" : "Ruang Reka";
  const art = shop ? "/art/shop.webp" : "/art/membership.webp";
  const artAlt = shop
    ? t(
        "A ceramic cup, woven bag and linen notebook from the collection.",
        "Cawan seramik, beg anyaman dan buku nota linen daripada koleksi kedai.",
      )
    : t(
        "Members gathering around a workbench in a bright makers’ studio.",
        "Ahli berkumpul di meja kerja dalam studio reka cipta yang terang.",
      );
  function document(page, title, body) {
    const prefix = page === "home" ? "" : "../";
    const link = (to, label, attrs = "") =>
      `<a href="${pagePath(page, to)}"${to === page ? ' aria-current="page"' : ""} ${attrs}>${label}</a>`;
    const nav = shop
      ? [
          link("catalog", t("Collection", "Koleksi")),
          link("materials", t("Materials & care", "Bahan & penjagaan")),
          link("orders", t("My orders", "Pesanan saya"), 'data-auth="member" hidden'),
          link("login", icon("account")+t("Log in", "Log masuk"), 'data-auth="guest"'),
          `<button type="button" class="nav-button" data-logout data-auth="member" hidden>${t("Log out", "Log keluar")}</button>`,
        ]
      : [
          ...(page === "home"
            ? [
                '<a data-auth="guest" href="#inside-title">' +
                  t("The programme", "Program kelab") +
                  "</a>",
              ]
            : []),
          link("plans", t("Plans", "Pelan")),
          link("dashboard", t("Dashboard", "Papan pemuka"), 'data-auth="member" hidden'),
          link("library", t("Library", "Pustaka"), 'data-auth="member" hidden'),
          link("shelf", t("My shelf", "Rak saya"), 'data-auth="member" hidden'),
          link("profile", t("Profile", "Profil"), 'data-auth="member" hidden'),
          link("login", t("Log in", "Log masuk"), 'data-auth="guest"'),
          link("signup", t("Join the club", "Sertai kelab"), 'class="nav-cta" data-auth="guest"'),
          `<button type="button" class="nav-button" data-logout data-auth="member" hidden>${t("Log out", "Log keluar")}</button>`,
        ];
    const wordmark = shop
      ? weave+'<span class="shop-name">Kedai <i>Rona</i></span>'
      : rosette+'<span>Ruang Reka</span>';
    const cart = shop ? link("cart", icon("cart") + `<span>${t("Cart", "Troli")}</span> <span data-cart-count class="cart-count" hidden></span>`, 'class="cart-link"') : "";
    const footerLinks = shop
      ? [
          link("catalog", t("Browse all objects", "Semua barangan")),
          link("materials", t("Care guide", "Panduan penjagaan")),
          link("orders", t("Order history", "Sejarah pesanan")),
        ]
      : [
          link("library", t("Explore the library", "Terokai pustaka")),
          link("shelf", t("Saved reading", "Bacaan tersimpan")),
          link("profile", t("Member account", "Akaun ahli")),
        ];
    return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${title} · ${brand}</title>
  <link rel="stylesheet" href="${prefix}assets/site.css">
</head>
<body data-site="${kind}" data-page="${page}">
  <a class="skip" href="#main">${t("Skip to content", "Langkau ke kandungan")}</a>
  <header class="top">
    <div class="wrap row">
      <a class="brand" aria-label="${brand}" href="${pagePath(page, "home")}">${wordmark}</a>
      <button id="menu-toggle" class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-navigation">${icon("menu")}<span>Menu</span></button>
      <nav id="site-navigation" aria-label="${t("Main navigation", "Navigasi utama")}">${nav.join("\n        ")}</nav>
      ${cart}
    </div>
  </header>
  <main id="main">${body}</main>
  <footer class="site-footer"><div class="wrap footer-inner">
    <div><a class="brand" href="${pagePath(page, "home")}">${wordmark}</a>
    <p>${shop ? t("Ceramics, woven goods and paper.", "Seramik, barangan anyaman dan kertas.") : t("A makers’ club in Kuala Lumpur.", "Kelab reka cipta di Kuala Lumpur.")}</p></div>
    <nav aria-label="${t("Footer navigation", "Navigasi pengaki")}">${footerLinks.join("\n")}</nav>
  </div></footer>
  <div id="feedback" class="feedback" role="status" aria-live="polite" hidden></div>
  <noscript><p class="wrap">${t("Enable JavaScript for accounts and interactive features.", "Aktifkan JavaScript untuk menggunakan akaun dan ciri interaktif.")}</p></noscript>
  <script src="${prefix}assets/app.js"></script>
</body>
</html>
`;
  }
  const field = (label, name, type = "text", attributes = "") =>
    `<label class="field"><span>${label}</span><input name="${name}" type="${type}" ${attributes}></label>`;
  const note = '<p class="form-note" data-form-message role="status" hidden></p>';
  function authPage(page) {
    const signup = page === "signup";
    const title = signup
      ? shop
        ? t("Create a shop account", "Cipta akaun kedai")
        : t("Join Ruang Reka", "Sertai Ruang Reka")
      : t("Welcome back", "Selamat kembali");
    return document(
      page,
      title,
      `
    <div class="wrap form-page">
      <aside class="form-aside"><img src="${shop ? "/art/member-shop/tote.webp" : "/art/member-shop/batik.webp"}" alt="${shop ? t("Detail of a handwoven tote bag.", "Perincian beg anyaman.") : t("Wax lines on indigo fabric in a batik workshop.", "Garisan lilin pada kain indigo di bengkel batik.")}"></aside>
      <section class="form-panel">
        <p class="eyeline">${shop ? t("Shop account","Akaun kedai") : t("Club membership","Keahlian kelab")}</p>
        <h1>${title}</h1>
        <p>${
          shop
            ? t(
                "Use your shop account to check out and follow your orders.",
                "Gunakan akaun kedai anda untuk membuat bayaran dan menyemak pesanan.",
              )
            : t(
                "Your account opens the club dashboard and members’ library.",
                "Akaun anda memberikan akses kepada papan pemuka kelab dan pustaka ahli.",
              )
        }</p>
        <form id="account-form" method="post">
          ${signup ? field(t("Name", "Nama"), "name", "text", 'required maxlength="80" autocomplete="name"') : ""}
          ${field(t("Email address", "Alamat e-mel"), "email", "email", 'required maxlength="254" autocomplete="email"')}
          ${field(
            t("Password", "Kata laluan"),
            "password",
            "password",
            signup
              ? 'required minlength="10" maxlength="200" autocomplete="new-password" aria-describedby="password-hint"'
              : 'required maxlength="200" autocomplete="current-password"',
          )}
          ${signup ? `<small id="password-hint">${t("Use at least 10 characters.", "Gunakan sekurang-kurangnya 10 aksara.")}</small>` : ""}
          ${note}
          <button type="submit" class="button" disabled>${signup ? t("Create account", "Cipta akaun") : t("Log in", "Log masuk")}</button>
        </form>
        <p class="form-next">${signup ? t("Already have an account?", "Sudah mempunyai akaun?") : t("New here?", "Belum mempunyai akaun?")}
          <a data-auth-switch href="${pagePath(page, signup ? "login" : "signup")}">${signup ? t("Log in", "Log masuk") : t("Create account", "Cipta akaun")}</a>
        </p>
      </section>
    </div>`,
    );
  }
  return { t, document, field, note, authPage, art, artAlt };
}
