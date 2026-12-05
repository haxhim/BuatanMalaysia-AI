// Shared document structure for the editable member and shop starter files.
export const pagePath = (from, to) => {
  if (to === "home") return from === "home" ? "index.html" : "../index.html";
  return (from === "home" ? "pages/" : "") + to + ".html";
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
          link(
            "cart",
            t("Cart", "Troli") + ' <span data-cart-count class="cart-count" hidden></span>',
          ),
          link("orders", t("My orders", "Pesanan saya"), 'data-auth="member" hidden'),
          link("login", t("Log in", "Log masuk"), 'data-auth="guest"'),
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
      ? '<span class="shop-name">Kedai <i>Rona</i></span>'
      : '<span class="club-symbol" aria-hidden="true"><i></i><i></i><i></i></span><span>Ruang Reka</span>';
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
      <button id="menu-toggle" class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-navigation"><span aria-hidden="true">☰</span>${t("Menu", "Menu")}</button>
      <nav id="site-navigation" aria-label="${t("Main navigation", "Navigasi utama")}">${nav.join("\n        ")}</nav>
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
