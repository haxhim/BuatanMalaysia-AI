import { pageRoute } from "../public/app-files.js";
import { larasStyles } from "./system-styles.js";
import { larasClient } from "./system-client.js";

export function systemTemplate(language = "en") {
  const ms = language === "ms",
    t = (en, bm) => (ms ? bm : en);
  const paths = {
    home: "index.html",
    login: "pages/login.html",
    signup: "pages/signup.html",
    workspace: "pages/workspace.html",
    editor: "pages/editor.html",
    billing: "pages/billing.html",
    admin: "pages/admin.html",
  };
  const names = {
    home: t("A writing workspace", "Ruang kerja penulisan"),
    login: t("Log in", "Log masuk"),
    signup: t("Create account", "Cipta akaun"),
    workspace: t("My documents", "Dokumen saya"),
    editor: t("Document editor", "Penyunting dokumen"),
    billing: t("Plans and billing", "Pelan dan bil"),
    admin: t("Administration", "Pentadbiran"),
  };
  const mark =
    '<span class="wordmark" aria-hidden="true"><i></i><i></i><i></i></span>';
  const arrow = '<span aria-hidden="true">↗</span>';
  const files = {};
  const sample = [
    {
      label: t("Draft", "Draf"),
      title: t("A city in the margins.", "Kota di pinggir halaman."),
      sub: t(
        "Field notes from Kuala Lumpur",
        "Catatan lapangan dari Kuala Lumpur",
      ),
      body: t(
        "Before the shopfronts open, the pavement belongs to the delivery riders and the morning light. I pause at the corner to write down the details I would otherwise forget.",
        "Sebelum kedai dibuka, kaki lima menjadi milik penghantar barang dan cahaya pagi. Saya berhenti di penjuru jalan untuk mencatat butiran yang mungkin terlepas daripada ingatan.",
      ),
    },
    {
      label: t("Brief", "Ringkasan"),
      title: t("The morning brief.", "Ringkasan pagi."),
      sub: t("Notes for the next draft", "Panduan untuk draf seterusnya"),
      body: t(
        "Write a short first-person portrait of one familiar street. Start with a detail you can see, follow a change in the light and end with a single sound.",
        "Tulis gambaran ringkas sebuah jalan yang anda kenali daripada sudut pandang orang pertama. Mulakan dengan satu butiran yang kelihatan, ikuti perubahan cahaya dan akhiri dengan satu bunyi.",
      ),
    },
    {
      label: t("Review", "Semakan"),
      title: t("A note for revision.", "Nota untuk semakan."),
      sub: t("Editorial review", "Semakan editorial"),
      body: t(
        "The opening image is clear. In the next pass, replace a general description with the name of a place, and let the final sentence breathe.",
        "Gambaran pembukaan sudah jelas. Dalam semakan seterusnya, gantikan huraian umum dengan nama tempat dan beri ruang kepada ayat terakhir.",
      ),
    },
  ];
  function create(page, content, privatePage = false) {
    const base = page === "home" ? "" : "../",
      url = (key) =>
        key === "home"
          ? (page === "home" ? "./" : "../")
          : pageRoute(page === "home" ? paths[key] : paths[key].slice(6));
    const link = (key, label = names[key], attrs = "") =>
      `<a href="${url(key)}" ${attrs}>${label}</a>`;
    const nav = `<header class="site-head"><div class="wrap head-inner"><a class="brand" href="${url("home")}">${mark}<b>Laras <em>Studio</em></b></a><button class="menu-btn" type="button" aria-expanded="false" aria-controls="main-nav">${t("Menu", "Menu")} <span aria-hidden="true">☰</span></button><nav id="main-nav" aria-label="${t("Main navigation", "Navigasi utama")}">${privatePage ? `${link("workspace", names.workspace, page === "workspace" ? 'aria-current="page"' : "")}${link("billing", t("Plan & billing", "Pelan dan bil"), page === "billing" ? 'aria-current="page"' : "")}${link("admin", names.admin, "data-admin hidden")}` : `${link("home", t("Overview", "Gambaran umum"))}${link("billing", t("Pricing", "Harga"))}`}<span class="nav-rule" aria-hidden="true"></span>${link("login", names.login, "data-guest")}${link("signup", t("Start writing", "Mula menulis"), 'class="btn nav-primary" data-guest')}${!privatePage ? link("workspace", t("Open workspace", "Buka ruang kerja"), 'class="btn nav-primary" data-member hidden') : ""}<button class="logout" type="button" data-logout hidden>${t("Log out", "Log keluar")}</button></nav></div></header>`;
    files[paths[page]] =
      `<!doctype html>\n<html lang="${ms ? "ms" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#262338"><title>${names[page]} · Laras Studio</title><link rel="stylesheet" href="${base}assets/styles.css"></head><body data-laras-page="${page}"><a href="#main" class="skip">${t("Skip to content", "Langkau ke kandungan")}</a>${nav}<main id="main">${content(url, link)}</main><footer><div class="wrap"><span class="brand small">${mark}<b>Laras <em>Studio</em></b></span><nav aria-label="${t("Footer navigation", "Navigasi bawah")}">${link("workspace", t("Workspace", "Ruang kerja"))}${link("billing", t("Plans", "Pelan"))}</nav></div></footer><script src="${base}assets/app.js"></script></body></html>\n`;
  }
  const feedback =
    '<p id="feedback" class="notice" role="status" aria-live="polite" hidden></p>';
  create(
    "home",
    (
      url,
      link,
    ) => `<section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow"><i></i>${t("The writing workspace", "Ruang kerja penulisan")}</p><h1>${t("Room for the<br><em>next draft.</em>", "Ruang untuk<br><em>draf seterusnya.</em>")}</h1><p>${t("A private space for the first sentence, the careful edit and every version you want to keep.", "Ruang peribadi untuk ayat pertama, suntingan yang teliti dan setiap versi yang ingin anda simpan.")}</p><div class="hero-actions">${link("signup", t("Create your workspace", "Cipta ruang kerja anda") + " " + arrow, 'class="btn lilac" data-guest')}${link("workspace", t("Open workspace", "Buka ruang kerja") + " " + arrow, 'class="btn lilac" data-member hidden')}<a class="under" href="#workflow">${t("See how it works", "Lihat cara penggunaan")} ↓</a></div></div><div class="desk-wrap">
  <svg class="paper-flight" aria-hidden="true" viewBox="0 0 228 135" fill="none">
    <path d="M6 115c69-6 53-64 19-48s22 90 112-12" stroke="#7755c8" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="6 8"/>
    <path d="M102 29L221 6l-50 90-20-41Z" fill="#815aef"/>
    <path d="M140 46l-2 32 13-23 70-49Z" fill="#412483"/>
    <path d="M102 29L221 6l-81 40Z" fill="#ab96fd"/>
    <path d="M138 78l21-6-8-17Z" fill="#b29afc"/>
  </svg>
  <section class="demo" aria-label="${t("Editor preview", "Pratonton penyunting")}"><div class="demo-bar"><span>${mark} <b>Laras</b></span><span>${t("Editor preview", "Pratonton penyunting")}</span></div><div class="demo-shell"><div class="demo-rail"><small>${t("DOCUMENTS", "DOKUMEN")}</small>${sample.map((item, i) => `<button type="button" data-example="${i}" aria-pressed="${i === 0}"><i class="sheet-icon" aria-hidden="true"></i>${item.label}</button>`).join("")}</div><article class="demo-paper"><div class="paper-meta"><i></i>${t("Sample document", "Dokumen contoh")}</div><h2 id="sample-title">${sample[0].title}</h2><p class="sample-sub" id="sample-sub">${sample[0].sub}</p><div class="paper-rule"></div><p id="sample-body">${sample[0].body}</p></article></div></section></div></div></section>
  <section class="wrap workflow" id="workflow"><div class="section-head"><div><p class="eyebrow ink">${t("In the studio", "Dalam studio")}</p><h2>${t("From notes to a finished piece.", "Daripada catatan kepada karya.")}</h2></div>${link("workspace", t("Explore the workspace", "Terokai ruang kerja") + " " + arrow, 'class="under"')}</div><div class="workflow-grid">${[
    [
      "✎",
      t("Write and revise", "Tulis dan sunting"),
      t(
        "Keep drafts in your personal workspace and reopen them when you are ready.",
        "Simpan draf dalam ruang kerja peribadi dan bukanya semula apabila anda bersedia.",
      ),
    ],
    [
      "▤",
      t("Mark a revision", "Simpan versi"),
      t(
        "Pro keeps named snapshots so you can compare your current draft with an earlier version.",
        "Pro menyimpan versi bernama supaya anda boleh membandingkan draf semasa dengan versi terdahulu.",
      ),
    ],
    [
      "◫",
      t("Oversee the workspace", "Pantau ruang kerja"),
      t(
        "Administrators can review account roles, active members and document activity.",
        "Pentadbir boleh menyemak peranan akaun, ahli aktif dan aktiviti dokumen.",
      ),
    ],
  ]
    .map(
      ([icon, title, detail]) =>
        `<article><span class="feature-sign" aria-hidden="true">${icon}</span><h3>${title}</h3><p>${detail}</p></article>`,
    )
    .join("")}</div></section>`,
  );
  for (const page of ["login", "signup"]) {
    const signup = page === "signup";
    create(
      page,
      (url, link) =>
        `<section class="auth-grid wrap"><div class="auth-copy"><p class="eyebrow ink">Laras Studio</p><h1>${signup ? t("Start a new<br><em>chapter.</em>", "Mulakan<br><em>bab baharu.</em>") : t("Back to<br><em>your words.</em>", "Kembali kepada<br><em>karya anda.</em>")}</h1><p>${signup ? t("Create your account to draft, edit and organise personal documents.", "Cipta akaun untuk menulis, menyunting dan menyusun dokumen peribadi.") : t("Log in to continue a draft or review your account.", "Log masuk untuk menyambung draf atau menyemak akaun anda.")}</p></div><div class="auth-box"><h2>${names[page]}</h2><form id="auth-form" method="post">${signup ? `<label>${t("Name", "Nama")}<input required maxlength="100" autocomplete="name" name="name"></label>` : ""}<label>${t("Email", "E-mel")}<input required type="email" maxlength="250" autocomplete="email" name="email"></label><label>${t("Password", "Kata laluan")}<input required type="password" ${signup ? 'minlength="10"' : ""} maxlength="200" autocomplete="${signup ? "new-password" : "current-password"}" name="password"></label>${signup ? `<small>${t("Use at least 10 characters.", "Gunakan sekurang-kurangnya 10 aksara.")}</small>` : ""}${feedback}<button class="btn dark" type="submit" disabled>${names[page]} ${arrow}</button></form><p>${signup ? t("Already have an account?", "Sudah mempunyai akaun?") : t("New to Laras?", "Belum mempunyai akaun?")} ${link(signup ? "login" : "signup", names[signup ? "login" : "signup"], 'class="under"')}</p></div></section>`,
    );
  }
  create(
    "workspace",
    (url, link) =>
      `<div class="wrap work"><div class="work-heading"><div><p class="eyebrow ink" data-account-name>${t("Personal workspace", "Ruang kerja peribadi")}</p><h1>${names.workspace}</h1></div>${link("editor", "+ " + t("New document", "Dokumen baharu"), 'class="btn dark"')}</div>${feedback}<div class="list-tools"><label class="search"><span>${t("Search documents", "Cari dokumen")}</span><input id="search" type="search" placeholder="${t("Search by title or text", "Cari mengikut tajuk atau teks")}"></label><label>${t("Sort by", "Isih mengikut")}<select id="sort"><option value="updated">${t("Last edited", "Terakhir disunting")}</option><option value="title">${t("Title", "Tajuk")}</option></select></label></div><div class="table-card"><div class="table-head"><h2>${t("Documents", "Dokumen")}</h2><small id="doc-count" aria-live="polite"></small></div><div id="docs"></div></div></div>`,
    true,
  );
  create(
    "editor",
    (url, link) =>
      `<div class="wrap work editor"><div class="crumb">${link("workspace", "← " + names.workspace)}</div><div class="work-heading"><div><p class="eyebrow ink">Laras Studio</p><h1>${names.editor}</h1></div><span id="save-state" role="status"></span></div>${feedback}<div id="edit-area" hidden><form id="editor-form" class="document-card"><div class="editor-bar"><label>${t("Document status", "Status dokumen")}<select name="phase"><option value="draft">${t("Draft", "Draf")}</option><option value="review">${t("Ready for review", "Sedia untuk semakan")}</option></select></label><button class="btn dark" type="submit">${t("Save document", "Simpan dokumen")}</button></div><div class="writing-paper"><label>${t("Document title", "Tajuk dokumen")}<input class="title-input" name="title" required maxlength="160" placeholder="${t("Untitled document", "Dokumen tanpa tajuk")}"></label><label>${t("Document text", "Teks dokumen")}<textarea name="body" maxlength="15000" rows="12" placeholder="${t("Write your first sentence…", "Tulis ayat pertama anda…")}"></textarea></label><small id="word-count"></small></div></form><section class="versions"><div class="table-head"><h2>${t("Revision history", "Sejarah semakan")}</h2><span class="pro-tag">Pro</span></div><p id="revision-note"></p><a class="under" id="plan-link" href="${url("billing")}">${t("View Pro pass", "Lihat pas Pro")} ${arrow}</a><form id="revision-form" hidden><label>${t("Version name", "Nama versi")}<input name="label" required maxlength="80"></label><button class="btn line" type="submit">${t("Save version", "Simpan versi")}</button></form><div id="revisions"></div></section><button type="button" id="delete-document" class="danger" hidden>${t("Delete document", "Padam dokumen")}</button></div></div>`,
    true,
  );
  create(
    "billing",
    () =>
      `<div class="wrap work"><p class="eyebrow ink">Laras Studio</p><h1>${names.billing}</h1><p class="intro">${t("Choose the tools you need for your next draft.", "Pilih alat yang anda perlukan untuk draf seterusnya.")}</p>${feedback}<div class="plan-grid"><article class="plan"><p class="eyebrow ink">${t("Included", "Disertakan")}</p><h2>${t("Personal", "Peribadi")}</h2><strong class="price">RM 0</strong><ul><li>${t("Private documents", "Dokumen peribadi")}</li><li>${t("Drafting and editing", "Penulisan dan penyuntingan")}</li></ul><a class="btn line" href="workspace">${t("Open workspace", "Buka ruang kerja")}</a></article><article class="plan pro"><p class="eyebrow">Laras Studio</p><h2>${t("Pro pass", "Pas Pro")}</h2><strong id="plan-price" class="price">—</strong><span id="plan-term"></span><p>${t("Pay once. Renew manually whenever you choose.", "Bayar sekali sahaja. Perbaharui sendiri apabila anda mahu.")}</p><p id="plan-description"></p><p id="plan-status" role="status"></p><button type="button" id="checkout" class="btn lilac" disabled>${t("Pay with CHIP", "Bayar melalui CHIP")} ${arrow}</button></article></div></div>`,
    true,
  );
  create(
    "admin",
    () =>
      `<div class="wrap work"><p class="eyebrow ink">Laras Studio</p><div class="work-heading"><h1>${names.admin}</h1><button type="button" class="btn line" id="refresh-admin" hidden>${t("Refresh data", "Muat semula data")}</button></div>${feedback}<div id="admin-content" hidden><div class="metrics" id="metrics"></div><section class="table-card"><div class="table-head"><h2>${t("App users", "Pengguna aplikasi")}</h2></div><div class="scroll"><table><thead><tr><th>${t("Name", "Nama")}</th><th>${t("Email", "E-mel")}</th><th>${t("Role", "Peranan")}</th><th>${t("Joined", "Tarikh daftar")}</th></tr></thead><tbody id="users"></tbody></table></div><div class="pager"><span id="user-count"></span><button type="button" class="btn line" id="prev">${t("Previous", "Sebelumnya")}</button><button type="button" class="btn line" id="next">${t("Next", "Seterusnya")}</button></div></section><section class="table-card"><div class="table-head"><h2>${t("Record activity", "Aktiviti rekod")}</h2></div><div id="collections"></div></section></div></div>`,
    true,
  );
  files["assets/styles.css"] = larasStyles;
  files["assets/app.js"] = larasClient(language, sample);
  files["data/plans.json"] =
    JSON.stringify(
      [
        {
          id: "pro",
          name: "Laras Pro",
          description: t(
            "Save named versions and restore earlier drafts.",
            "Simpan versi bernama dan pulihkan draf terdahulu.",
          ),
          price: 4900,
          days: 30,
        },
      ],
      null,
      2,
    ) + "\n";
  return {
    name: t("System (SaaS)", "Sistem (SaaS)"),
    description: t(
      "A private document editor with Pro revisions, app administration and CHIP billing.",
      "Penyunting dokumen peribadi dengan semakan Pro, pentadbiran aplikasi dan pembayaran CHIP.",
    ),
    files,
  };
}
