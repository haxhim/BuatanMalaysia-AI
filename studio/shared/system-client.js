// Keep the editable app source intact when Studio is bundled for a browser or worker.
const clientSource = String.raw`function startLaras(isMalay, examples) {
  const t = (en, ms) => (isMalay ? ms : en);
  const locale = isMalay ? "ms-MY" : "en-MY";
  const page = document.body.dataset.larasPage;
  const sdk = window.StudioApp;
  const byId = (id) => document.getElementById(id);
  const query = new URLSearchParams(sdk?.query || "");
  const url = (name, params = {}) =>
    (page === "home" ? "pages/" : "") +
    name +
    ".html" +
    (Object.keys(params).length ? "?" + new URLSearchParams(params) : "");
  const request = (action, payload = {}) => sdk.request(action, payload);
  const go = (name, params) => sdk.navigate(url(name, params));
  const uid = () =>
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  const date = (number) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
      Number(number),
    );
  const money = (sen) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "MYR",
    }).format(sen / 100);
  const docCollection = "laras-documents",
    versionCollection = "laras-revisions";
  let user = null,
    dirty = false,
    busy = false;
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function notice(text, error = false) {
    const target = byId("feedback");
    if (!target) return;
    target.textContent = text || "";
    target.hidden = !text;
    target.classList.toggle("error", error);
    target.setAttribute("role", error ? "alert" : "status");
  }
  function issue(error) {
    const msg = String(error?.message || "");
    if (/password|email is already|registered/i.test(msg))
      return t(
        "Check your email and password. If you already have an account, log in.",
        "Semak e-mel dan kata laluan. Jika anda sudah mempunyai akaun, sila log masuk.",
      );
    if (/active Pro|pass is required/i.test(msg))
      return t(
        "An active Pro pass is required for revision history.",
        "Pas Pro yang aktif diperlukan untuk sejarah semakan.",
      );
    if (/administrator/i.test(msg))
      return t(
        "An app administrator account is required to view this page.",
        "Akaun pentadbir aplikasi diperlukan untuk melihat halaman ini.",
      );
    if (/unavailable|record|16 KB/i.test(msg))
      return t(
        "This item is unavailable or the document is too large. Check your draft and try again.",
        "Item ini tidak tersedia atau dokumen terlalu besar. Semak draf dan cuba lagi.",
      );
    return t(
      "The request could not be completed. Try again.",
      "Permintaan tidak dapat diselesaikan. Sila cuba lagi.",
    );
  }
  function confirmAction(title, body, confirmLabel) {
    return new Promise((resolve) => {
      const box = el("dialog", null, "confirm"),
        heading = el("h2", title),
        copy = el("p", body),
        actions = el("div", null, "actions"),
        cancel = el("button", t("Cancel", "Batal"), "btn line"),
        accept = el("button", confirmLabel, "btn dark");
      box.setAttribute("aria-label", title);
      cancel.type = accept.type = "button";
      actions.append(cancel, accept);
      box.append(heading, copy, actions);
      document.body.append(box);
      const finish = (value) => {
        box.close();
        box.remove();
        resolve(value);
      };
      cancel.onclick = () => finish(false);
      accept.onclick = () => finish(true);
      box.oncancel = (e) => {
        e.preventDefault();
        finish(false);
      };
      box.showModal();
      cancel.focus();
    });
  }
  const discard = () =>
    dirty
      ? confirmAction(
          t("Leave this draft?", "Tinggalkan draf ini?"),
          t(
            "Your latest edits have not been saved.",
            "Suntingan terkini anda belum disimpan.",
          ),
          t("Leave draft", "Tinggalkan draf"),
        )
      : Promise.resolve(true);
  document.addEventListener(
    "click",
    async (e) => {
      const link = e.target.closest?.("a[href]");
      if (
        !link ||
        !dirty ||
        e.button !== 0 ||
        link.getAttribute("href").startsWith("#")
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (await discard()) {
        dirty = false;
        sdk.navigate(link.getAttribute("href"));
      }
    },
    true,
  );
  const menu = document.querySelector(".menu-btn");
  menu?.addEventListener("click", () => {
    const nav = byId("main-nav");
    menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      byId("main-nav")?.classList.contains("open")
    ) {
      byId("main-nav").classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
      menu.focus();
    }
  });
  function setNav() {
    document
      .querySelectorAll("[data-guest]")
      .forEach((n) => (n.hidden = !!user));
    document
      .querySelectorAll("[data-member],[data-logout]")
      .forEach((n) => (n.hidden = !user));
    document
      .querySelectorAll("[data-admin]")
      .forEach((n) => (n.hidden = user?.role !== "admin"));
    document
      .querySelectorAll("[data-account-name]")
      .forEach((n) => (n.textContent = user?.name || ""));
  }
  document.querySelectorAll("[data-logout]").forEach((button) =>
    button.addEventListener("click", async () => {
      if (busy || !(await discard())) return;
      button.disabled = true;
      try {
        await request("logout");
        dirty = false;
        go("login");
      } catch (e) {
        notice(issue(e), true);
      } finally {
        button.disabled = false;
      }
    }),
  );
  async function locked(button, job) {
    if (button.disabled || busy) return;
    button.disabled = true;
    busy = true;
    try {
      await job();
    } catch (error) {
      notice(issue(error), true);
    } finally {
      busy = false;
      button.disabled = false;
    }
  }
  async function records(collection) {
    const rows = [];
    for (;;) {
      const result = await request("records.list", {
        collection,
        limit: 200,
        offset: rows.length,
      });
      const batch = result.records || [];
      rows.push(...batch);
      if (
        !Number.isInteger(result.total) ||
        rows.length >= result.total ||
        !batch.length
      )
        break;
    }
    return rows;
  }
  function empty(target, text, action) {
    const box = el("div", null, "empty");
    box.append(el("p", text));
    if (action) box.append(action);
    target.replaceChildren(box);
  }
  function anchor(label, path, cls = "under") {
    const a = el("a", label, cls);
    a.href = path;
    return a;
  }
  function sample() {
    document.querySelectorAll("[data-example]").forEach(
      (button) =>
        (button.onclick = () => {
          const item = examples[Number(button.dataset.example)];
          byId("sample-title").textContent = item.title;
          byId("sample-sub").textContent = item.sub;
          byId("sample-body").textContent = item.body;
          document
            .querySelectorAll("[data-example]")
            .forEach((n) =>
              n.setAttribute("aria-pressed", String(n === button)),
            );
        }),
    );
  }
  function auth() {
    const form = byId("auth-form");
    form.querySelector("button[type=submit]").disabled = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      await locked(form.querySelector("button[type=submit]"), async () => {
        const data = Object.fromEntries(new FormData(form));
        if (data.name) data.name = data.name.trim();
        const result = await request(
          page === "signup" ? "signup" : "login",
          data,
        );
        const dest = ["workspace", "editor", "billing", "admin"].includes(
          query.get("next"),
        )
          ? query.get("next")
          : result.user?.role === "admin"
            ? "admin"
            : "workspace";
        const id = query.get("doc");
        go(dest, dest === "editor" && id ? { id } : {});
      });
    });
  }
  async function workspace() {
    const docs = await records(docCollection),
      target = byId("docs"),
      search = byId("search"),
      sort = byId("sort");
    function show() {
      const term = search.value.trim().toLocaleLowerCase(locale);
      const items = docs.filter((item) =>
        [item.data?.title, item.data?.body]
          .join(" ")
          .toLocaleLowerCase(locale)
          .includes(term),
      );
      if (sort.value === "title")
        items.sort((a, b) =>
          String(a.data.title).localeCompare(String(b.data.title), locale),
        );
      byId("doc-count").textContent =
        t("Documents: ", "Dokumen: ") + items.length;
      if (!items.length) {
        empty(
          target,
          term
            ? t(
                "No documents match your search.",
                "Tiada dokumen yang sepadan dengan carian anda.",
              )
            : t(
                "You have not written a document yet.",
                "Anda belum menulis sebarang dokumen.",
              ),
          !term &&
            anchor(
              t("Create your first document", "Cipta dokumen pertama anda"),
              url("editor"),
            ),
        );
        return;
      }
      target.replaceChildren(
        ...items.map((item) => {
          const link = anchor("", url("editor", { id: item.id }), "doc-link"),
            wrapper = el("span");
          wrapper.append(
            el("strong", item.data.title),
            el(
              "small",
              item.data.body || t("Empty document", "Dokumen kosong"),
            ),
          );
          const time = el("time", date(item.updated));
          time.dateTime = new Date(item.updated).toISOString();
          link.append(wrapper, time);
          return link;
        }),
      );
    }
    search.addEventListener("input", show);
    sort.addEventListener("change", show);
    show();
  }
  async function editor() {
    const form = byId("editor-form"),
      area = byId("edit-area"),
      state = byId("save-state"),
      versionForm = byId("revision-form"),
      deletion = byId("delete-document");
    const key = query.get("id"),
      docId = key || uid();
    const docs = key ? await records(docCollection) : [];
    const original = docs.find((item) => item.id === key);
    if (key && !original) {
      notice(
        t(
          "This document is unavailable in your workspace.",
          "Dokumen ini tidak tersedia dalam ruang kerja anda.",
        ),
        true,
      );
      return;
    }
    let saved = Boolean(original),
      hasPro = false;
    form.elements.title.value = original?.data?.title || "";
    form.elements.body.value = original?.data?.body || "";
    form.elements.phase.value =
      original?.data?.phase === "review" ? "review" : "draft";
    area.hidden = false;
    deletion.hidden = !saved;
    const read = () => ({
      title: form.elements.title.value.trim(),
      body: form.elements.body.value,
      phase: form.elements.phase.value === "review" ? "review" : "draft",
    });
    function counts() {
      const body = form.elements.body.value.trim();
      byId("word-count").textContent =
        (body ? body.split(/\s+/u).length : 0) +
        " " +
        t("words", "patah perkataan");
    }
    function status() {
      state.textContent = dirty
        ? t("Unsaved changes", "Perubahan belum disimpan")
        : saved
          ? t("Saved", "Disimpan")
          : t("New draft", "Draf baharu");
      counts();
    }
    form.addEventListener("input", () => {
      dirty = true;
      status();
    });
    status();
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      await locked(form.querySelector("button[type=submit]"), async () => {
        const data = read();
        if (!data.title) {
          notice(t("Enter a document title.", "Masukkan tajuk dokumen."), true);
          return;
        }
        if (JSON.stringify(data).length > 16000) {
          notice(
            t(
              "Shorten the document to fit the 16 KB record limit.",
              "Pendekkan dokumen supaya muat dalam had rekod 16 KB.",
            ),
            true,
          );
          return;
        }
        const result = await request("records.save", {
          id: docId,
          collection: docCollection,
          data,
        });
        saved = true;
        dirty = JSON.stringify(data) !== JSON.stringify(read());
        status();
        deletion.hidden = false;
        notice(t("Document saved.", "Dokumen disimpan."));
        if (!key && !dirty) go("editor", { id: result.id });
      });
    });
    async function showVersions() {
      const all = await records(versionCollection),
        list = all.filter((item) => item.data?.documentId === docId),
        target = byId("revisions");
      if (!list.length) {
        empty(
          target,
          t(
            "No versions have been saved for this document.",
            "Belum ada versi yang disimpan untuk dokumen ini.",
          ),
        );
        return;
      }
      target.replaceChildren(
        ...list.map((item) => {
          const detail = el("details", null, "version-row");
          const restore = el(
            "button",
            t("Restore to editor", "Pulihkan dalam penyunting"),
            "btn line",
          );
          restore.type = "button";
          restore.addEventListener("click", async () => {
            if (busy) return;
            if (
              dirty &&
              !(await confirmAction(
                t(
                  "Replace your unsaved edits?",
                  "Gantikan suntingan yang belum disimpan?",
                ),
                t(
                  "The selected version will replace the text in your editor.",
                  "Versi yang dipilih akan menggantikan teks dalam penyunting anda.",
                ),
                t("Restore version", "Pulihkan versi"),
              ))
            )
              return;
            form.elements.title.value = item.data.title || "";
            form.elements.body.value = item.data.body || "";
            form.elements.phase.value =
              item.data.phase === "review" ? "review" : "draft";
            dirty = true;
            status();
            form.elements.title.focus();
            notice(
              t(
                "Version restored to the editor. Save the document to keep it.",
                "Versi dipulihkan dalam penyunting. Simpan dokumen untuk mengekalkannya.",
              ),
            );
          });
          detail.append(
            el("summary", item.data.label + " · " + date(item.updated)),
            el("h3", item.data.title),
            el("pre", item.data.body),
            restore,
          );
          return detail;
        }),
      );
    }
    async function access() {
      try {
        const options = await request("billing.options");
        hasPro = Boolean(options.access);
        versionForm.hidden = !hasPro;
        byId("plan-link").hidden = hasPro;
        byId("revision-note").textContent = hasPro
          ? t(
              "Save a named version of the current draft.",
              "Simpan versi bernama bagi draf semasa.",
            )
          : t(
              "A Pro pass lets you save versions and read earlier drafts.",
              "Pas Pro membolehkan anda menyimpan versi dan membaca draf terdahulu.",
            );
        if (hasPro) await showVersions();
      } catch {
        byId("revision-note").textContent = t(
          "Revision history is currently unavailable.",
          "Sejarah semakan tidak tersedia buat masa ini.",
        );
      }
    }
    await access();
    let versionAttempt = null;
    versionForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!versionForm.reportValidity() || !hasPro) return;
      await locked(versionForm.querySelector("button"), async () => {
        if (!saved || dirty) {
          notice(
            t(
              "Save your document before saving a version.",
              "Simpan dokumen anda sebelum menyimpan versi.",
            ),
            true,
          );
          return;
        }
        const data = {
          ...read(),
          documentId: docId,
          label: versionForm.elements.label.value.trim(),
        };
        if (!data.label || JSON.stringify(data).length > 16000) {
          notice(
            t(
              "Shorten the version name or draft before saving.",
              "Pendekkan nama versi atau draf sebelum menyimpan.",
            ),
            true,
          );
          return;
        }
        const signature = JSON.stringify(data);
        if (versionAttempt?.signature !== signature)
          versionAttempt = { signature, id: uid() };
        await request("records.save", {
          id: versionAttempt.id,
          collection: versionCollection,
          data,
        });
        versionAttempt = null;
        versionForm.reset();
        await showVersions();
        notice(t("Version saved.", "Versi disimpan."));
      });
    });
    deletion.onclick = async () => {
      if (
        !(await confirmAction(
          t("Delete document?", "Padam dokumen?"),
          read().title,
          t("Delete document", "Padam dokumen"),
        ))
      )
        return;
      await locked(deletion, async () => {
        await request("records.remove", {
          collection: docCollection,
          id: docId,
        });
        dirty = false;
        go("workspace");
      });
    };
  }
  async function billing() {
    const checkout = byId("checkout"),
      status = byId("plan-status");
    const options = await request("billing.options"),
      plan = (options.plans || []).find((p) => p.id === "pro");
    if (!plan) {
      status.textContent = t(
        "This plan is currently unavailable.",
        "Pelan ini tidak tersedia buat masa ini.",
      );
      return;
    }
    byId("plan-price").textContent = money(plan.price);
    byId("plan-term").textContent = plan.days + " " + t("days", "hari");
    byId("plan-description").textContent = plan.description;
    if (options.access) {
      status.textContent =
        t("Pro access until ", "Akses Pro sehingga ") +
        date(options.access.expires);
      checkout.hidden = true;
      return;
    }
    if (!user) {
      status.textContent = t(
        "Log in to purchase a Pro pass.",
        "Log masuk untuk membeli pas Pro.",
      );
      checkout.textContent = t(
        "Log in to upgrade",
        "Log masuk untuk menaik taraf",
      );
      checkout.disabled = false;
      checkout.onclick = () => go("login", { next: "billing" });
      return;
    }
    if (!options.chip) {
      status.textContent = options.preview
        ? t(
            "Online payment is available in the deployed app when CHIP is connected.",
            "Pembayaran dalam talian tersedia dalam aplikasi yang diterbitkan setelah CHIP disambungkan.",
          )
        : t(
            "Online payment is currently unavailable.",
            "Pembayaran dalam talian tidak tersedia buat masa ini.",
          );
      return;
    }
    let attempt = uid();
    checkout.disabled = false;
    checkout.onclick = async () => {
      await locked(checkout, async () => {
        const result = await request("billing.checkout", {
          kind: "plan",
          plan: plan.id,
          quotedTotal: plan.price,
          requestId: attempt,
        });
        if (result.checkoutUrl) {
          sdk.checkout(result.checkoutUrl);
          return;
        }
        if (result.payment?.id) {
          sdk.navigate(
            "billing-portal.html?id=" + encodeURIComponent(result.payment.id),
          );
          return;
        }
        attempt = uid();
        notice(
          t(
            "Payment status is unavailable. Please try again.",
            "Status pembayaran tidak tersedia. Sila cuba lagi.",
          ),
          true,
        );
      });
    };
  }
  async function admin() {
    const root = byId("admin-content");
    if (user.role !== "admin") {
      notice(
        t(
          "An app administrator account is required to view this page.",
          "Akaun pentadbir aplikasi diperlukan untuk melihat halaman ini.",
        ),
        true,
      );
      return;
    }
    let offset = 0;
    const limit = 15,
      prev = byId("prev"),
      next = byId("next"),
      refresh = byId("refresh-admin");
    refresh.hidden = false;
    async function show(nextOffset) {
      prev.disabled = next.disabled = refresh.disabled = true;
      try {
        const info = await request("system.overview", {
          offset: nextOffset,
          limit,
        });
        offset = info.offset;
        root.hidden = false;
        const metrics = [
          [t("Accounts", "Akaun"), info.metrics.users],
          [t("Administrators", "Pentadbir"), info.metrics.admins],
          [t("Active members", "Ahli aktif"), info.metrics.activeMembers],
          [t("Saved records", "Rekod disimpan"), info.metrics.records],
        ];
        byId("metrics").replaceChildren(
          ...metrics.map(([label, n]) => {
            const node = el("div", null, "metric");
            node.append(el("span", label), el("strong", n));
            return node;
          }),
        );
        byId("users").replaceChildren(
          ...info.users.map((person) => {
            const tr = el("tr");
            for (const value of [
              person.name,
              person.email,
              person.role === "admin"
                ? t("Administrator", "Pentadbir")
                : t("User", "Pengguna"),
              date(person.created),
            ])
              tr.append(el("td", value));
            return tr;
          }),
        );
        byId("user-count").textContent = info.total
          ? offset +
            1 +
            "–" +
            Math.min(offset + info.users.length, info.total) +
            " / " +
            info.total
          : "0";
        const target = byId("collections");
        if (info.collections.length)
          target.replaceChildren(
            ...info.collections.map((row) => {
              const node = el("div", null, "collection-row");
              node.append(
                el(
                  "span",
                  row.collection === docCollection
                    ? t("Documents", "Dokumen")
                    : row.collection === versionCollection
                      ? t("Saved versions", "Versi disimpan")
                      : row.collection,
                ),
                el("strong", row.count),
              );
              return node;
            }),
          );
        else
          empty(
            target,
            t(
              "Record activity appears after a member saves a document.",
              "Aktiviti rekod dipaparkan setelah ahli menyimpan dokumen.",
            ),
          );
        prev.disabled = offset === 0;
        next.disabled = offset + info.users.length >= info.total;
        notice("");
      } catch (e) {
        notice(issue(e), true);
        prev.disabled = offset === 0;
        next.disabled = true;
      } finally {
        refresh.disabled = false;
      }
    }
    prev.onclick = () => show(Math.max(0, offset - limit));
    next.onclick = () => show(offset + limit);
    refresh.onclick = () => show(offset);
    await show(0);
  }
  async function start() {
    if (page === "home") sample();
    if (!sdk) {
      notice(
        t(
          "Open this app in Studio or on its installed host.",
          "Buka aplikasi ini dalam Studio atau pada hos yang telah dipasang.",
        ),
        true,
      );
      return;
    }
    const session = await request("session");
    user = session.user || null;
    setNav();
    if (["workspace", "editor", "admin"].includes(page) && !user) {
      go("login", {
        next: page,
        ...(query.get("id") ? { doc: query.get("id") } : {}),
      });
      return;
    }
    if (page === "login" || page === "signup") {
      if (user) {
        go(user.role === "admin" ? "admin" : "workspace");
        return;
      }
      auth();
    } else if (page === "workspace") await workspace();
    else if (page === "editor") await editor();
    else if (page === "billing") await billing();
    else if (page === "admin") await admin();
  }
  start().catch((error) => notice(issue(error), true));
}`;

export function larasClient(language, examples) {
  return (
    "(" +
    clientSource +
    ")(" +
    JSON.stringify(language === "ms") +
    ", " +
    JSON.stringify(examples, null, 2) +
    ");\n"
  );
}
