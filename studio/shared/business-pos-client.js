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
  let user, editing, pending, sales = [], busy = false, registering = false;
  const unavailable = t("Check the local host and try again.", "Semak hos tempatan dan cuba lagi.");
  const expired = t("The session changed. Sign in again.", "Sesi telah berubah. Log masuk semula.");

  // Parse digits directly so neither change nor totals depend on floating-point rounding.
  function sen(value) {
    const parts = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value.trim());
    return parts ? Number(parts[1]) * 100 + Number((parts[2] || "").padEnd(2, "0")) : null;
  }
  const totalOf = items => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const isProduct = item => typeof item?.name === "string" && item.name.trim() &&
    item.name.length <= 64 && Number.isSafeInteger(item.price) && item.price > 0 && item.price <= 99999999;
  const isSale = data => typeof data?.shop === "string" && Number.isSafeInteger(data.created) &&
    data.created > 0 && data.created <= 8640000000000000 && Array.isArray(data.items) &&
    data.items.length > 0 && data.items.every(item => isProduct(item) &&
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
    basket.clear();
    sales = [];
    $("editor").close();
    $("welcome").hidden = false;
    $("receipt").hidden = $("app").hidden = true;
    $("auth").reset();
    $("product-form").reset();
    $("payment").reset();
    $("search").value = "";
    for (const key of ["shop", "products", "items", "sales", "paper", "today", "all-sales",
      "sale-count", "product-count", "units", "balance", "total", "jump"]) $(key).replaceChildren();
    mode(false);
  }
  async function openCounter(account) {
    if (!account) return;
    user = account;
    const rows = await readAll(catalog, isProduct);
    rows.forEach((product, id) => products.set(id, product));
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
    renderHistory();
    showView(true);
  }, t("Could not read all sales. Check the host and retry.", "Semua jualan belum dapat dibaca. Semak hos dan cuba lagi."));

  function editProduct(product) {
    if (pending) return;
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
      products.set(id, { ...data, id });
      $("editor").close();
      $("search").value = "";
      renderProducts();
      if (basket.has(id)) $("cash").value = "";
      renderBasket();
    });
  };
  function renderProducts() {
    const query = $("search").value.trim().toLocaleLowerCase();
    const visible = Array.from(products.values())
      .filter(p => p.name.toLocaleLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, ms ? "ms" : "en", { numeric: true }));
    $("product-count").textContent = products.size;
    $("empty").hidden = products.size > 0;
    $("no-match").hidden = !products.size || visible.length > 0;
    $("products").replaceChildren();
    for (const product of visible) {
      const { id, name, price } = product;
      const card = node("div", null, "card");
      const add = button(t("Add ", "Tambah ") + name + " · " + money(price), "pick", () => adjust(id, 1));
      const initial = node("span", Array.from(name)[0].toLocaleUpperCase(), "stamp");
      initial.dataset.tone = name.codePointAt(0) % 5;
      add.append(initial, node("strong", name), node("span", money(price), "price"));
      const edit = button(t("Edit ", "Sunting ") + name, "edit", () => editProduct(product), "edit");
      card.append(add, edit);
      $("products").append(card);
    }
  }
  $("search").oninput = renderProducts;

  function lines() {
    return Array.from(basket, ([id, quantity]) => {
      const { name, price } = products.get(id);
      return { id, name, price, quantity };
    });
  }
  function adjust(id, delta) {
    if (pending) return;
    const quantity = (basket.get(id) || 0) + delta;
    if (quantity > 999 || (!basket.has(id) && basket.size >= 50)) {
      notice(t("Up to 50 products and 999 units of each per sale.", "Maksimum 50 produk dan 999 unit setiap produk bagi satu jualan."));
      return;
    }
    notice();
    if (quantity > 0) basket.set(id, quantity);
    else basket.delete(id);
    $("cash").value = "";
    renderBasket();
  }
  function renderBasket() {
    const items = lines();
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    $("units").textContent = count;
    $("empty-basket").hidden = items.length > 0;
    $("cash").disabled = $("exact").disabled = !items.length || !!pending;
    $("catalog").inert = $("items").inert = !!pending;
    $("items").replaceChildren();
    for (const { id, name, price, quantity } of items) {
      const line = node("div", null, "line");
      const detail = node("div");
      detail.append(node("strong", name), node("small", money(price)));
      const stepper = node("div", null, "stepper");
      const minus = button(t("Decrease ", "Kurangkan ") + name, "", () => adjust(id, -1));
      const plus = button(t("Increase ", "Tambah kuantiti ") + name, "", () => adjust(id, 1));
      minus.textContent = "−";
      plus.textContent = "+";
      stepper.append(minus, node("span", quantity), plus);
      line.append(detail, button(t("Remove ", "Buang ") + name, "remove", () => adjust(id, -quantity), "trash"),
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
    $("checkout").disabled = !total || cash == null || short;
    $("checkout").textContent = pending ? t("Retry sale", "Cuba lagi") : t("Complete sale", "Selesaikan jualan");
  }
  $("cash").oninput = updateCash;
  $("exact").onclick = () => {
    $("cash").value = (totalOf(lines()) / 100).toFixed(2);
    updateCash();
  };
  function clearBasket() {
    pending = null;
    basket.clear();
    $("cash").value = $("search").value = "";
    renderProducts();
    renderBasket();
  }
  $("payment").onsubmit = event => {
    event.preventDefault();
    if (busy) return;
    if (!pending) {
      const items = lines(), total = totalOf(items), cash = sen($("cash").value);
      if (!items.length || cash == null || cash < total) return;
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
    $("sales").replaceChildren();
    function more() {
      const start = $("sales").childElementCount;
      for (const sale of sales.slice(start, start + 30)) {
        const ref = reference(sale.id);
        const row = button(t("Open receipt ", "Buka resit ") + ref, "sale", () => receipt(sale, false));
        row.append(node("strong", ref), node("span", dates.format(sale.created)), node("b", money(sale.total)), node("span", "›"));
        $("sales").append(row);
      }
      $("more").hidden = $("sales").childElementCount >= sales.length;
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
      try { await verify(); }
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
