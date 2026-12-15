// A literal keeps the generated classic script editable after bundling Studio.
export const businessPosClient = String.raw`(() => {
  "use strict";
  const ms = document.documentElement.lang === "ms";
  const t = (en, bm) => ms ? bm : en;
  const $ = id => document.getElementById(id);
  const request = (action, payload) => window.StudioApp.request(action, payload);
  const catalog = "pos-products", ledger = "pos-sales";
  const prices = new Intl.NumberFormat(ms ? "ms-MY" : "en-MY", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  const dates = new Intl.DateTimeFormat(ms ? "ms-MY" : "en-MY", {
    timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "short",
  });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const money = sen => "RM " + prices.format(sen / 100);
  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  const reference = id => "#" + id.slice(0, 10).toUpperCase();
  const products = new Map(), basket = new Map();
  let shared = new Map(), linked = false, scope = "all";
  let user, editing, pending, sales = [], busy = false, registering = false;
  const unavailable = t("Check the local host and try again.", "Semak hos tempatan dan cuba lagi.");
  const expired = t("The session changed. Sign in again.", "Sesi telah berubah. Log masuk semula.");

  // Parse digits directly so neither change nor totals depend on floating-point rounding.
  function sen(value) {
    const parts = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value.trim());
    return parts ? Number(parts[1]) * 100 + Number((parts[2] || "").padEnd(2, "0")) : null;
  }
  const totalOf = items => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const validItem = (item, length) => typeof item?.name === "string" && item.name.trim() &&
    item.name.length <= length && Number.isSafeInteger(item.price) && item.price > 0 && item.price <= 99999999;
  const isProduct = item => validItem(item, 64);
  const isSale = data => typeof data?.shop === "string" && Number.isSafeInteger(data.created) &&
    data.created > 0 && data.created <= 8640000000000000 && Array.isArray(data.items) &&
    data.items.length > 0 && data.items.every(item => validItem(item, item.shared ? 100 : 64) &&
      Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 999) &&
    Number.isSafeInteger(data.total) && data.total === totalOf(data.items) &&
    Number.isSafeInteger(data.cash) && data.cash >= data.total && data.change === data.cash - data.total;

  function node(tag, text, cls) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  }
  function button(label, cls, click, icon) {
    const element = node("button", null, cls);
    element.type = "button";
    element.setAttribute("aria-label", label);
    element.title = label;
    if (icon) element.append($(icon + "-icon").content.cloneNode(true));
    element.onclick = click;
    return element;
  }
  function notice(message = "") {
    $("notice").textContent = message;
    $("notice").hidden = !message;
  }
  // Keyboard activation must respect the same save lock as pointer input.
  document.addEventListener("click", event => {
    if (busy) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  async function run(task, fallback = unavailable) {
    if (busy) return;
    busy = true;
    notice();
    document.body.setAttribute("aria-busy", "true");
    try {
      await task();
    } catch (error) {
      if (error.message === expired || /Sign in to this app/i.test(error.message)) {
        lock();
        notice(expired);
      } else if ($("editor").open) {
        $("product-error").textContent = fallback;
      } else {
        notice(fallback);
      }
    } finally {
      busy = false;
      document.body.removeAttribute("aria-busy");
    }
  }
  async function verify() {
    if (!user || (await request("session")).user?.id !== user.id) throw Error(expired);
  }
  async function readAll(collection, valid) {
    const rows = new Map();
    let offset = 0;
    for (;;) {
      const { records, total } = await request("records.list", { collection, limit: 200, offset });
      for (const { id, data } of records) {
        if (!valid(data)) throw Error("Invalid record");
        rows.set(id, { ...data, id });
      }
      offset += records.length;
      if (offset >= total) {
        if (rows.size !== total) throw Error("Records changed");
        break;
      }
      if (!records.length) throw Error("Incomplete page");
    }
    await verify();
    return rows;
  }
  // The host decides whether this deployment is linked. Never copy the catalog into private stock.
  async function refreshCatalog() {
    let next;
    try {
      const result = await request("pos.catalog", {});
      if (!Array.isArray(result?.products)) throw Error("Missing catalog");
      next = new Map();
      for (const { id, name, priceSen } of result.products) {
        const item = { id, name, price: priceSen, shared: true };
        if (typeof id !== "string" || !/^[\w-]{1,64}$/.test(id) || next.has(id) || !validItem(item, 100))
          throw Error("Invalid catalog");
        next.set(id, item);
      }
    } catch (error) {
      if (/Sign in to this app/i.test(error.message)) throw error;
      // Standalone packages and older hosts have no catalog action.
      $("catalog-error").hidden = !linked;
      return false;
    }
    await verify();
    shared = next;
    // Unlinked hosts may answer with an empty list rather than a missing action.
    linked = linked || next.size > 0;
    $("catalog-error").hidden = true;
    $("sources").hidden = !linked;
    return true;
  }
  const changed = item => item.shared &&
    (shared.get(item.id)?.price !== item.price || shared.get(item.id)?.name !== item.name);
  const keyOf = item => (item.shared ? "shared:" : "private:") + item.id;
  function refreshCounter() {
    if (!user || busy || document.hidden) return;
    run(async () => {
      await verify();
      await refreshCatalog();
      renderProducts();
      renderBasket();
    });
  }
  $("refresh-catalog").onclick = refreshCounter;

  function mode(signup) {
    registering = signup;
    $("store-field").hidden = $("store").disabled = $("password-hint").hidden = !signup;
    $("store").required = signup;
    $("password").minLength = signup ? 10 : 1;
    $("password").autocomplete = signup ? "new-password" : "current-password";
    $("password").value = "";
    $("auth-title").textContent = $("enter").textContent = signup
      ? t("Create a POS account", "Daftar akaun POS") : t("Sign in", "Log masuk");
    $("switch").textContent = signup
      ? t("Already registered? Sign in", "Sudah berdaftar? Log masuk")
      : t("Create a POS account", "Daftar akaun POS");
    notice();
  }
  function lock() {
    user = pending = editing = null;
    products.clear();
    shared.clear();
    linked = false;
    scope = "all";
    $("sources").hidden = $("catalog-error").hidden = $("review").hidden = true;
    $("shared-hint").hidden = true;
    basket.clear();
    sales = [];
    $("editor").close();
    $("welcome").hidden = false;
    $("receipt").hidden = $("app").hidden = true;
    $("auth").reset();
    $("product-form").reset();
    $("payment").reset();
    $("find-sale").value = "";
    $("search").value = "";
    for (const key of ["shop", "products", "items", "sales", "paper", "today", "all-sales",
      "sale-count", "product-count", "units", "balance", "total", "jump"]) $(key).replaceChildren();
    mode(false);
  }
  async function openCounter(account) {
    if (!account) return;
    user = account;
    const rows = await readAll(catalog, isProduct);
    await refreshCatalog();
    rows.forEach(({ name, price }, id) => products.set(id, { id, name, price }));
    $("shop").textContent = user.name;
    $("auth").reset();
    $("welcome").hidden = true;
    $("app").hidden = false;
    showView(false);
    renderProducts();
    renderBasket();
  }
  $("switch").onclick = () => mode(!registering);
  $("auth").onsubmit = event => {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    if (registering && !credentials.name.trim()) {
      notice(t("Enter your shop name.", "Masukkan nama kedai."));
      return;
    }
    run(async () => {
      let account;
      try {
        account = (await request(registering ? "signup" : "login", credentials)).user;
      } catch (error) {
        notice(/already registered/i.test(error.message)
          ? t("This email is registered. Sign in instead.", "E-mel ini sudah didaftarkan. Sila log masuk.")
          : /email|password/i.test(error.message)
            ? t("Check your email and password.", "Semak e-mel dan kata laluan.")
            : unavailable);
        return;
      } finally {
        $("password").value = "";
      }
      await openCounter(account);
    });
  };
  $("logout").onclick = () => run(async () => {
    await verify();
    await request("logout");
    lock();
  }, t("Sign-out failed. Reconnect and sign out again.", "Log keluar gagal. Sambung semula dan log keluar sekali lagi."));

  function showView(history) {
    $("counter-tab").setAttribute("aria-pressed", String(!history));
    $("history-tab").setAttribute("aria-pressed", String(history));
    $("counter").hidden = history;
    $("history").hidden = !history;
    window.scrollTo(0, 0);
  }
  $("counter-tab").onclick = () => showView(false);
  $("history-tab").onclick = () => run(async () => {
    await verify();
    const rows = await readAll(ledger, isSale);
    if (pending && rows.has(pending.id)) clearBasket();
    sales = Array.from(rows.values()).sort((a, b) => b.created - a.created);
    $("find-sale").value = "";
    renderHistory();
    showView(true);
  }, t("Could not read all sales. Check the host and retry.", "Semua jualan belum dapat dibaca. Semak hos dan cuba lagi."));

  function editProduct(product) {
    if (pending || product?.shared) return;
    editing = product?.id || uid();
    $("edit-title").textContent = product ? t("Edit product", "Sunting produk") : t("Add product", "Tambah produk");
    $("product-name").value = product?.name || "";
    $("price").value = product ? (product.price / 100).toFixed(2) : "";
    $("product-error").textContent = "";
    $("editor").showModal();
    $("product-name").focus();
  }
  $("new-product").onclick = () => editProduct();
  $("cancel").onclick = () => $("editor").close();
  $("editor").oncancel = event => { if (busy) event.preventDefault(); };
  $("product-form").onsubmit = event => {
    event.preventDefault();
    const data = { name: $("product-name").value.trim(), price: sen($("price").value) };
    if (!isProduct(data)) {
      $("product-error").textContent = !data.name
        ? t("Enter a product name.", "Masukkan nama produk.")
        : t("Use RM 0.01 to RM 999,999.99, with up to two decimal places.", "Masukkan RM 0.01 hingga RM 999,999.99 dengan maksimum dua tempat perpuluhan.");
      return;
    }
    run(async () => {
      await verify();
      const { id } = await request("records.save", { collection: catalog, id: editing, data });
      const item = { ...data, id };
      products.set(id, item);
      const key = keyOf(item);
      if (basket.has(key)) {
        basket.set(key, { ...item, quantity: basket.get(key).quantity });
        $("cash").value = "";
      }
      $("editor").close();
      $("search").value = "";
      scope = "all";
      renderProducts();
      renderBasket();
    });
  };
  function renderProducts() {
    const query = $("search").value.trim().toLocaleLowerCase();
    const all = [...shared.values(), ...products.values()];
    const visible = all
      .filter(p => scope === "all" || (scope === "shared" ? p.shared : !p.shared))
      .filter(p => p.name.toLocaleLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, ms ? "ms" : "en", { numeric: true }));
    $("product-count").textContent = all.length;
    $("empty").hidden = all.length > 0;
    $("no-match").hidden = !all.length || visible.length > 0;
    $("shared-hint").hidden = !linked || scope === "private";
    for (const tab of document.querySelectorAll("[data-source]"))
      tab.setAttribute("aria-pressed", String(tab.dataset.source === scope));
    $("products").replaceChildren();
    for (const product of visible) {
      const { name, price } = product;
      const card = node("div", null, "card");
      card.dataset.origin = product.shared ? "shared" : "private";
      const origin = product.shared ? t("Overview", "Ringkasan") : t("Private", "Peribadi");
      const add = button(t("Add ", "Tambah ") + name + " · " + money(price) + " · " + origin, "pick", () => adjust(product, 1));
      const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("");
      const initial = node("span", initials.toLocaleUpperCase(), "stamp");
      initial.dataset.tone = name.codePointAt(0) % 5;
      add.append(initial, node("strong", name), node("span", origin, "source"), node("span", money(price), "price"));
      card.append(add);
      if (!product.shared) card.append(button(t("Edit ", "Sunting ") + name, "edit", () => editProduct(product), "edit"));
      $("products").append(card);
    }
  }
  $("search").oninput = renderProducts;
  for (const tab of document.querySelectorAll("[data-source]")) {
    tab.onclick = () => { scope = tab.dataset.source; renderProducts(); };
  }

  function lines() {
    return Array.from(basket.values());
  }
  function adjust(item, delta) {
    if (pending) return;
    const id = keyOf(item), existing = basket.get(id);
    if (delta > 0 && existing && changed(existing)) return $("review").focus();
    const quantity = (existing?.quantity || 0) + delta;
    if (quantity > 999 || (!basket.has(id) && basket.size >= 50)) {
      notice(t("Up to 50 products and 999 units of each per sale.", "Maksimum 50 produk dan 999 unit setiap produk bagi satu jualan."));
      return;
    }
    notice();
    if (quantity > 0) basket.set(id, { ...item, quantity });
    else basket.delete(id);
    $("cash").value = "";
    renderBasket();
  }
  $("review").onclick = () => {
    for (const [key, item] of basket) {
      if (!changed(item)) continue;
      const latest = shared.get(item.id);
      if (latest) basket.set(key, { ...latest, quantity: item.quantity });
      else basket.delete(key);
    }
    $("cash").value = "";
    renderBasket();
  };
  function renderBasket() {
    const items = lines();
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    $("units").textContent = count;
    $("empty-basket").hidden = items.length > 0;
    const stale = !pending && items.some(changed);
    $("review").hidden = !stale;
    $("cash").disabled = $("exact").disabled = !items.length || !!pending || stale;
    for (const note of $("notes").children) note.disabled = $("cash").disabled;
    $("catalog").inert = $("items").inert = !!pending;
    $("items").replaceChildren();
    for (const item of items) {
      const { id, name, price, quantity } = item;
      const line = node("div", null, "line");
      const detail = node("div");
      detail.append(node("strong", name), node("small", money(price) + (item.shared ? t(" · Overview", " · Ringkasan") : "")));
      if (changed(item) && !pending) {
        const latest = shared.get(id);
        detail.append(node("small", latest ? "→ " + latest.name + " · " + money(latest.price)
          : t("Removed from Overview", "Dikeluarkan daripada Ringkasan"), "error"));
      }
      const stepper = node("div", null, "stepper");
      const minus = button(t("Decrease ", "Kurangkan ") + name, "", () => adjust(item, -1));
      const plus = button(t("Increase ", "Tambah kuantiti ") + name, "", () => adjust(item, 1));
      plus.disabled = !!changed(item);
      minus.textContent = "−";
      plus.textContent = "+";
      stepper.append(minus, node("span", quantity), plus);
      line.append(detail, button(t("Remove ", "Buang ") + name, "remove", () => adjust(item, -quantity), "trash"),
        stepper, node("strong", money(price * quantity)));
      $("items").append(line);
    }
    $("total").textContent = money(totalOf(items));
    $("jump").textContent = t("Basket", "Bakul") + " (" + count + ")  ·  " + $("total").textContent + " ↓";
    $("jump").hidden = !items.length;
    updateCash();
  }
  $("jump").onclick = () => {
    $("basket").focus();
    $("basket").scrollIntoView({ block: "start" });
  };
  $("back").onclick = () => {
    $("catalog").focus();
    window.scrollTo(0, 0);
  };
  new IntersectionObserver(([entry]) => {
    $("jump").classList.toggle("at-basket", entry.isIntersecting);
  }).observe($("payment"));

  function updateCash() {
    const total = totalOf(lines());
    const cash = sen($("cash").value);
    const short = cash != null && cash < total;
    const invalid = cash == null && $("cash").value !== "";
    $("change").classList.toggle("error", invalid || short);
    $("balance-label").textContent = invalid ? t("Enter a valid RM amount.", "Masukkan amaun RM yang sah.")
      : short ? t("Still due", "Masih perlu dibayar") : t("Change", "Baki");
    $("balance").textContent = cash == null ? "—" : money(Math.abs(cash - total));
    $("checkout").disabled = !total || cash == null || short || !pending && lines().some(changed);
    $("checkout").textContent = pending ? t("Retry sale", "Cuba lagi") : t("Complete sale", "Selesaikan jualan");
  }
  $("cash").oninput = updateCash;
  for (const note of $("notes").children) {
    note.onclick = () => {
      $("cash").value = note.dataset.cash + ".00";
      updateCash();
    };
  }
  $("exact").onclick = () => {
    $("cash").value = (totalOf(lines()) / 100).toFixed(2);
    updateCash();
  };
  function clearBasket() {
    pending = null;
    basket.clear();
    scope = "all";
    $("cash").value = $("search").value = "";
    renderProducts();
    renderBasket();
  }
  $("payment").onsubmit = event => {
    event.preventDefault();
    if (busy) return;
    const retry = !!pending;
    if (!pending) {
      const items = lines(), total = totalOf(items), cash = sen($("cash").value);
      if (!items.length || cash == null || cash < total || items.some(changed)) return;
      const data = { shop: user.name, created: Date.now(), items, total, cash, change: cash - total };
      if (JSON.stringify(data).length > 16000) {
        notice(t("This receipt is too long. Split it into two sales.", "Resit terlalu panjang. Bahagikan kepada dua jualan."));
        return;
      }
      pending = { id: uid(), data };
      renderBasket();
    }
    run(async () => {
      await verify();
      if (pending.data.items.some(item => item.shared)) {
        // A failed reply might already be a completed sale at yesterday's price.
        if (retry) {
          const saved = (await readAll(ledger, isSale)).get(pending.id);
          if (saved) {
            clearBasket();
            receipt(saved, true);
            return;
          }
        }
        const current = await refreshCatalog();
        renderProducts();
        if (!current || pending.data.items.some(changed)) {
          pending = null;
          renderBasket();
          notice(current ? t("Review the changes in your basket.", "Semak perubahan dalam bakul.")
            : t("Could not verify prices. Try again.", "Harga tidak dapat disahkan. Cuba lagi."));
          return;
        }
      }
      // Reuse the entire snapshot if the host saved it but its response was lost.
      await request("records.save", { collection: ledger, ...pending });
      const sale = { ...pending.data, id: pending.id };
      clearBasket();
      receipt(sale, true);
    }, t("Sale unconfirmed. Retry this sale or check history.", "Jualan belum disahkan. Cuba lagi atau semak sejarah jualan."));
  };

  function renderHistory() {
    const today = day.format(Date.now());
    const total = rows => rows.reduce((sum, row) => sum + row.total, 0);
    $("today").textContent = money(total(sales.filter(row => day.format(row.created) === today)));
    $("all-sales").textContent = money(total(sales));
    $("sale-count").textContent = sales.length;
    $("no-sales").hidden = sales.length > 0;
    $("find-sale").parentElement.hidden = !sales.length;
    filterSales();
  }
  $("find-sale").oninput = filterSales;
  function filterSales() {
    const query = $("find-sale").value.trim().toLocaleLowerCase();
    const matches = sales.filter(sale => reference(sale.id).toLowerCase().includes(query) ||
      sale.items.some(item => item.name.toLocaleLowerCase().includes(query)));
    $("no-receipts").hidden = !sales.length || matches.length > 0;
    $("sales").replaceChildren();
    function more() {
      const start = $("sales").childElementCount;
      for (const sale of matches.slice(start, start + 30)) {
        const ref = reference(sale.id);
        const row = button(t("Open receipt ", "Buka resit ") + ref, "sale", () => receipt(sale, false));
        const summary = node("strong", ref);
        summary.append(node("small", sale.items.map(item => item.quantity + " × " + item.name).join(", ")));
        row.append(summary, node("span", dates.format(sale.created)), node("b", money(sale.total)), node("span", "›"));
        $("sales").append(row);
      }
      $("more").hidden = $("sales").childElementCount >= matches.length;
    }
    $("more").onclick = more;
    more();
  }
  function receipt(sale, fresh) {
    const paper = $("paper");
    const label = t("Receipt", "Resit") + " " + reference(sale.id);
    paper.replaceChildren(node("h2", sale.shop), node("strong", label), node("p", dates.format(sale.created)));
    const list = node("div", null, "slip-items");
    for (const item of sale.items) {
      const row = node("div", null, "row");
      const product = node("div", item.name);
      product.append(node("small", item.quantity + " × " + money(item.price)));
      row.append(product, node("strong", money(item.price * item.quantity)));
      list.append(row);
    }
    paper.append(list);
    for (const [text, value] of [[t("Total", "Jumlah"), sale.total], [t("Cash", "Tunai"), sale.cash], [t("Change", "Baki"), sale.change]]) {
      const row = node("div", null, "row");
      row.append(node("span", text), node("strong", money(value)));
      paper.append(row);
    }
    paper.append(node("p", t("Thank you!", "Terima kasih!")));
    $("receipt-title").textContent = fresh ? t("Sale complete", "Jualan selesai") : t("Receipt", "Resit");
    $("done").textContent = fresh ? t("New sale", "Jualan baharu") : t("Back to history", "Kembali ke sejarah");
    $("app").hidden = $("print-help").hidden = true;
    $("receipt").hidden = false;
    $("done").focus();
    window.scrollTo(0, 0);
  }
  $("print").onclick = () => {
    // Published apps run in a sandbox without allow-modals. Browser Print still applies print CSS.
    if (window === window.top) window.print();
    else {
      $("print-help").hidden = false;
      $("print-help").scrollIntoView({ block: "nearest" });
    }
  };
  $("done").onclick = () => {
    $("receipt").hidden = true;
    $("paper").replaceChildren();
    $("app").hidden = false;
    window.scrollTo(0, 0);
  };

  // A second tab can change the host cookie. Check it on return as well as before writes.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !user || busy) return;
    document.body.classList.add("checking");
    run(async () => {
      try {
        await verify();
        await refreshCatalog();
        renderProducts();
        renderBasket();
      }
      catch (error) { lock(); throw error; }
      finally { document.body.classList.remove("checking"); }
    });
  });
  run(async () => {
    try { await openCounter((await request("session")).user); }
    finally { $("enter").disabled = $("switch").disabled = false; }
  });
})();
`;
