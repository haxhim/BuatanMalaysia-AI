import { memberClient, memberTerms } from "./member-shop-library.js";

const wording = {
  loading: ["Loading…", "Sedang dimuatkan…"],
  working: ["Saving…", "Sedang disimpan…"],
  missing: [
    "Open this project in Studio or on its installed server to use this feature.",
    "Buka projek ini dalam Studio atau pada pelayan yang telah dipasang untuk menggunakan ciri ini.",
  ],
  error: [
    "The request could not be completed. Please try again.",
    "Permintaan tidak dapat diselesaikan. Sila cuba lagi.",
  ],
  offline: [
    "The server could not be reached. Check the connection and try again.",
    "Pelayan tidak dapat dihubungi. Semak sambungan dan cuba lagi.",
  ],
  signin: ["Please log in to continue.", "Sila log masuk untuk meneruskan."],
  loginError: [
    "Check your email address and password.",
    "Semak alamat e-mel dan kata laluan anda.",
  ],
  signupError: [
    "Use a valid email and a password of 10–200 characters. If you already have an account, log in.",
    "Gunakan e-mel yang sah dan kata laluan sepanjang 10–200 aksara. Jika anda sudah mempunyai akaun, log masuk.",
  ],
  limited: [
    "Too many attempts. Please try again later.",
    "Terlalu banyak percubaan. Sila cuba lagi sebentar nanti.",
  ],
  itemUnavailable: [
    "This item is unavailable. Return to the collection to choose another.",
    "Barangan ini tidak tersedia. Kembali ke koleksi untuk memilih barangan lain.",
  ],
  profileSaved: ["Your profile has been saved.", "Profil anda telah disimpan."],
  noResources: [
    "No member resources have been published yet.",
    "Belum ada bahan ahli yang diterbitkan.",
  ],
  noMatches: ["No matches. Try another word.", "Tiada padanan. Cuba perkataan lain."],
  noProducts: [
    "The collection has no products at the moment.",
    "Belum ada produk dalam koleksi ini.",
  ],
  emptyCart: ["Your cart is empty.", "Troli anda kosong."],
  cartLink: ["View cart", "Lihat troli"],
  added: ["Added to your cart.", "Ditambah ke troli anda."],
  quantity: ["Quantity", "Kuantiti"],
  increase: ["Increase quantity", "Tambah kuantiti"],
  decrease: ["Decrease quantity", "Kurangkan kuantiti"],
  remove: ["Remove", "Keluarkan"],
  order: ["Order", "Pesanan"],
  viewOrder: ["View order", "Lihat pesanan"],
  noOrders: ["You have no orders yet.", "Anda belum mempunyai pesanan."],
  noOrder: [
    "This order is unavailable. Check your order history.",
    "Pesanan ini tidak tersedia. Semak sejarah pesanan anda.",
  ],
  noMethods: [
    "Checkout is currently unavailable. Return to your cart and try again later.",
    "Pembayaran belum tersedia. Kembali ke troli dan cuba lagi kemudian.",
  ],
  paymentError: [
    "Your payment could not be opened. Check the order status before trying again.",
    "Pembayaran tidak dapat dibuka. Semak status pesanan sebelum mencuba lagi.",
  ],
  retry: ["Try again", "Cuba lagi"],
  cash: ["Cash on delivery", "Bayar semasa terima"],
  chip: ["Online payment with CHIP", "Bayaran dalam talian melalui CHIP"],
  cartChanged: [
    "Please check the items in your cart and try again.",
    "Sila semak barangan di dalam troli dan cuba lagi.",
  ],
  recorded: ["Order recorded", "Pesanan direkodkan"],
  placed: ["Placed · cash on delivery", "Diterima · bayar semasa terima"],
  new: ["Awaiting payment", "Menunggu bayaran"],
  creating: ["Preparing payment", "Menyediakan pembayaran"],
  pending: ["Awaiting payment", "Menunggu bayaran"],
  paid: ["Paid", "Sudah dibayar"],
  cancelled: ["Cancelled", "Dibatalkan"],
  payment_review: ["Payment under review", "Bayaran dalam semakan"],
};

const sharedClient = String.raw`
const app = window.StudioApp;
const page = document.body.dataset.page;
const shop = document.body.dataset.site === "shop";
const locale = document.documentElement.lang === "ms" ? "ms-MY" : "en-MY";
const query = new URLSearchParams(app?.query || "");
const byId = (id) => document.getElementById(id);
const request = (action, payload = {}) => app.request(action, payload);
const money = (sen) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "MYR" }).format(Number(sen) / 100);
let user = null;
const menuButton = byId("menu-toggle");
if (menuButton) {
  document.documentElement.classList.add("js");
  const menu = byId("site-navigation");
  function showMenu(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menu.dataset.open = String(open);
  }
  menuButton.addEventListener("click", () =>
    showMenu(menuButton.getAttribute("aria-expanded") !== "true"),
  );
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) showMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.dataset.open === "true") {
      showMenu(false);
      menuButton.focus();
    }
  });
}

function pageUrl(target, parameters = {}) {
  const base =
    target === "home"
      ? page === "home"
        ? "./"
        : "../"
      : (page === "home" ? "pages/" : "") + target;
  const search = new URLSearchParams(parameters).toString();
  return base + (search ? "?" + search : "");
}
function go(target, parameters) {
  return app.navigate(pageUrl(target, parameters));
}
function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined && text !== null) item.textContent = String(text);
  if (className) item.className = className;
  return item;
}
function importedPhoto(value) {
  if (typeof value !== "string" || !app.asset) return "";
  if (/^\/?assets\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(value))
    return app.asset("/" + value.replace(/^\//, ""));
  if (value.startsWith("/art/")) return app.asset(value);
  return "";
}
function announce(text, isError = false, form) {
  const box = form?.querySelector("[data-form-message]") || byId("feedback");
  if (!box) return;
  box.textContent = text;
  box.dataset.error = String(isError);
  box.hidden = !text;
}
function issue(error, action) {
  const message = String(error?.message || "");
  const status = error?.status;
  if (status === 429 || /rate|too many/i.test(message)) return copy.limited;
  if (/CHIP|payment method|payment before/i.test(message)) return copy.paymentError;
  if (/network|could not (be )?reach|failed to fetch|timeout/i.test(message)) return copy.offline;
  if (action === "login") return copy.loginError;
  if (action === "signup") return copy.signupError;
  if (status === 401 || /sign in|log in|log masuk/i.test(message)) return copy.signin;
  if (action === "shop.order") return copy.noOrder;
  if (action === "shop.pay") return copy.paymentError;
  if (action === "cart.set" || action === "shop.checkout") return copy.cartChanged;
  return copy.error;
}
function enableForm(form, action, submit) {
  const button = form.querySelector('[type="submit"]');
  button.disabled = false;
  form.dataset.ready = "true";
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const values = Object.fromEntries(new FormData(form));
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    announce(copy.working, false, form);
    try {
      await submit(values);
    } catch (error) {
      announce(issue(error, action), true, form);
    } finally {
      button.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
}
function startupError(error) {
  const message = issue(error);
  const loading = Array.from(document.querySelectorAll("[data-loading]")).find(
    (node) => !node.closest("[hidden]"),
  );
  if (!loading) {
    announce(message, true);
    return;
  }
  const retry = element("button", copy.retry, "button secondary");
  retry.type = "button";
  retry.addEventListener("click", () => go(page, Object.fromEntries(query)));
  loading.replaceChildren(element("span", message), document.createTextNode(" "), retry);
}
// Keep password and checkout forms inside the project's API if startup is interrupted.
document.addEventListener(
  "submit",
  (event) => {
    if (event.target.dataset.ready !== "true") {
      event.preventDefault();
      announce(app ? copy.loading : copy.missing, true, event.target);
    }
  },
  true,
);

function nextPage() {
  const allowed = shop
    ? ["checkout", "orders", "cart", "confirmation"]
    : ["dashboard", "library", "shelf", "guide", "profile", "plans"];
  const name = query.get("next");
  return allowed.includes(name) ? name : shop ? "orders" : "dashboard";
}
function continuation() {
  const args = {};
  for (const key of ["id", "attempt"]) {
    const value = query.get(key);
    if (value && /^[a-zA-Z0-9_-]{1,80}$/.test(value)) args[key] = value;
  }
  return args;
}
function authLinks() {
  for (const node of document.querySelectorAll("[data-auth]")) {
    node.hidden = (node.dataset.auth === "member") !== Boolean(user);
  }
  for (const button of document.querySelectorAll("[data-logout]")) {
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await request("logout");
        await go("home");
      } catch (error) {
        announce(issue(error), true);
        button.disabled = false;
      }
    });
  }
}
async function accountPage() {
  const target = nextPage();
  const args = continuation();
  if (user) return go(target, args);
  const swap = document.querySelector("[data-auth-switch]");
  swap.href = pageUrl(page === "login" ? "signup" : "login", { ...args, next: target });
  enableForm(byId("account-form"), page, async (values) => {
    await request(page, values);
    byId("account-form").reset();
    await go(target, args);
  });
}
async function start() {
  if (!app?.request || !app?.navigate) {
    announce(copy.missing, true);
    return;
  }
  user = (await request("session")).user;
  authLinks();
  const privatePages = shop
    ? ["checkout", "orders", "confirmation"]
    : ["dashboard", "library", "shelf", "guide", "profile"];
  if (!user && privatePages.includes(page)) {
    return go("login", { ...continuation(), next: page });
  }
  if (page === "login" || page === "signup") {
    if (shop) request("cart.get").then(showCartCount).catch(() => {});
    return accountPage();
  }
  await renderPage();
}
`;

const shopTerms = {
  object: ["product", "produk"],
  objects: ["products", "produk"],
  material: ["Material", "Bahan"],
  measurements: ["Size", "Saiz"],
  care: ["Care", "Penjagaan"],
  learnObject: ["View product", "Lihat produk"],
};

const shopClient = String.raw`
const statusText = (status) =>
  Object.hasOwn(copy, status) &&
  ["placed", "new", "creating", "pending", "paid", "cancelled", "payment_review"].includes(status)
    ? copy[status]
    : copy.recorded;
const shortId = (id) => String(id).slice(-8).toUpperCase();
function showCartCount(cart) {
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  for (const badge of document.querySelectorAll("[data-cart-count]")) {
    badge.hidden = count === 0;
    badge.textContent = String(count);
  }
}
const photos = {
  cup: "/art/member-shop/cup.webp",
  tote: "/art/member-shop/tote.webp",
  notebook: "/art/member-shop/notebook.webp",
};
const initialPhotos = { "temu-cup": "cup", "anyam-tote": "tote", "garis-notebook": "notebook" };
function productPhoto(product, decorative = true) {
  const frame = element("div", null, "photo-detail");
  frame.dataset.product = product.id;
  const selected = product.photo || initialPhotos[product.id];
  const picture = element("img");
  picture.src = Object.hasOwn(photos, selected)
    ? photos[selected]
    : importedPhoto(selected) || "/art/shop.webp";
  picture.alt = decorative ? "" : product.name;
  picture.loading = "lazy";
  frame.append(picture);
  return frame;
}
function productCard(product) {
  const link = element("a", null, "product-card");
  link.href = pageUrl("product", { id: product.id });
  const details = element("div", null, "product-copy");
  if (product.category) details.append(element("span", product.category, "eyeline"));
  details.append(element("h3", product.name), element("p", money(product.price), "money"));
  link.append(productPhoto(product), details);
  return link;
}
function collectionGallery(products) {
  const controls = byId("gallery-controls");
  if (!controls || !products.length) return;
  // Keep the original photograph intact for visual editing. Only the
  // selected catalogue image is loaded. No autoplay or focus changes.
  const artwork = byId("collection-art");
  const pins = byId("product-pins");
  const slide = byId("object-slide");
  const name = byId("slide-name");
  const items = products.slice(0, 3);
  let index = 0;
  function move(direction) {
    const count = items.length + 1;
    index = (index + direction + count) % count;
    const product = items[index - 1];
    artwork.hidden = pins.hidden = byId("collection-label").hidden = !!product;
    byId("pin-hint").hidden = !!product || !pins.childElementCount;
    name.hidden = slide.hidden = !product;
    if (product) {
      slide.replaceChildren(productPhoto(product, false));
      name.textContent = product.name + " · " + money(product.price) + " ↗";
      name.href = slide.href = pageUrl("product", { id: product.id });
    }
  }
  const [previous, next] = controls.querySelectorAll("button");
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  controls.hidden = false;
}
async function catalog() {
  const { products } = await request("shop.catalog");
  const list = byId("product-list");
  const filter = byId("product-search");
  const category = byId("category-filter"),
    sort = byId("sort-products"),
    reset = byId("reset-filters");
  if (category)
    for (const name of [
      ...new Set(products.map((product) => product.category).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b, locale))) {
      const option = element("option", name);
      option.value = name;
      category.append(option);
    }
  if (page === "home") {
    const pins = byId("product-pins");
    for (const [id, x, y] of [
      ["temu-cup", 17, 69],
      ["anyam-tote", 50, 44],
      ["garis-notebook", 78, 80],
    ]) {
      const product = products.find((item) => item.id === id);
      if (!product) continue;
      const link = element("a", "+", "product-pin");
      link.href = pageUrl("product", { id });
      link.setAttribute("aria-label", product.name);
      link.style.left = x + "%";
      link.style.top = y + "%";
      link.append(element("span", product.name));
      pins.append(link);
    }
    byId("pin-hint").hidden = !pins.childElementCount;
    collectionGallery(products);
  }
  function render() {
    const term = filter?.value.trim().toLocaleLowerCase(locale) || "";
    const filtered = products.filter(
      (product) =>
        (!category?.value || product.category === category.value) &&
        [product.name, product.description, product.material, product.category]
          .join(" ")
          .toLocaleLowerCase(locale)
          .includes(term),
    );
    if (sort?.value === "low") filtered.sort((a, b) => a.price - b.price);
    if (sort?.value === "high") filtered.sort((a, b) => b.price - a.price);
    if (sort?.value === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, locale));
    if (byId("product-count"))
      byId("product-count").textContent =
        filtered.length + " " + (filtered.length === 1 ? copy.object : copy.objects);
    if (reset) reset.hidden = !term && !category.value && sort.value === "featured";
    list.replaceChildren(...(page === "home" ? filtered.slice(0, 3) : filtered).map(productCard));
    if (!filtered.length)
      list.append(element("p", products.length ? copy.noMatches : copy.noProducts));
  }
  filter?.addEventListener("input", render);
  category?.addEventListener("change", render);
  sort?.addEventListener("change", render);
  reset?.addEventListener("click", () => {
    filter.value = "";
    category.value = "";
    sort.value = "featured";
    render();
    filter.focus();
  });
  render();
}
async function productPage() {
  const { products } = await request("shop.catalog");
  const product = products.find((item) => item.id === query.get("id"));
  if (!product) {
    byId("product-loading").textContent = copy.itemUnavailable;
    return;
  }
  byId("product-loading").hidden = true;
  byId("product-detail").hidden = false;
  byId("product-title").textContent = product.name;
  byId("product-description").textContent = product.description;
  byId("product-price").textContent = money(product.price);
  byId("product-picture").replaceChildren(productPhoto(product, false));
  byId("product-category").textContent = product.category || "";
  const specs = byId("product-specs");
  for (const [label, value] of [
    [copy.material, product.material],
    [copy.measurements, product.dimensions],
    [copy.care, product.care],
  ]) {
    if (!value) continue;
    const row = element("div");
    row.append(element("dt", label), element("dd", value));
    specs.append(row);
  }
  specs.hidden = !specs.childElementCount;
  document.title = product.name + " · Kedai Rona";
  const form = byId("add-form");
  enableForm(form, "cart.set", async (values) => {
    const { items } = await request("cart.get");
    const existing = items.find((item) => item.product === product.id);
    const quantity = (existing?.quantity || 0) + Number(values.quantity);
    const cart = await request("cart.set", { product: product.id, quantity });
    showCartCount(cart);
    announce(copy.added, false, form);
    byId("view-cart").hidden = false;
  });
}
async function materialsPage() {
  const { products } = await request("shop.catalog");
  const list = byId("material-list");
  list.replaceChildren();
  if (!products.length) list.append(element("p", copy.noProducts));
  for (const product of products) {
    const row = element("article", null, "material-row"),
      description = element("div"),
      care = element("div");
    if (product.category) description.append(element("p", product.category, "eyeline"));
    description.append(element("h2", product.name));
    if (product.material) description.append(element("p", product.material));
    if (product.care) care.append(element("p", product.care));
    const link = element("a", copy.learnObject, "arrow-link");
    link.href = pageUrl("product", { id: product.id });
    care.append(link);
    row.append(productPhoto(product), description, care);
    list.append(row);
  }
}
function quantityButton(label, symbol, handler) {
  const button = element("button", symbol);
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", handler);
  return button;
}
function attemptId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}
async function cartPage() {
  const list = byId("cart-list");
  const [initial, catalog] = await Promise.all([request("cart.get"), request("shop.catalog")]);
  const products = new Map(catalog.products.map((product) => [product.id, product]));
  let updating = false;
  function render(cart) {
    showCartCount(cart);
    list.replaceChildren();
    byId("cart-summary").hidden = cart.items.length === 0;
    byId("cart-total").textContent = money(cart.total);
    byId("checkout-link").href = pageUrl("checkout", { attempt: attemptId() });
    if (!cart.items.length) list.append(element("p", copy.emptyCart));
    for (const item of cart.items) {
      const line = element("article", null, "cart-line");
      const description = element("div", null, "line-description");
      const name = element("a", item.name);
      name.href = pageUrl("product", { id: item.product });
      const heading = element("h3");
      heading.append(name);
      description.append(heading, element("p", money(item.price) + " × " + item.quantity));
      const actions = element("div", null, "cart-actions");
      async function set(quantity) {
        if (updating) return;
        updating = true;
        for (const button of list.querySelectorAll("button")) button.disabled = true;
        try {
          const result = await request("cart.set", { product: item.product, quantity });
          announce("");
          render(result);
        } catch (error) {
          announce(issue(error, "cart.set"), true);
          for (const button of list.querySelectorAll("button")) button.disabled = false;
        } finally {
          updating = false;
        }
      }
      actions.append(
        quantityButton(copy.decrease + " · " + item.name, "−", () => set(item.quantity - 1)),
        element("span", item.quantity),
        quantityButton(copy.increase + " · " + item.name, "+", () => set(item.quantity + 1)),
        quantityButton(copy.remove + " · " + item.name, copy.remove, () => set(0)),
      );
      line.append(
        productPhoto(products.get(item.product) || { id: item.product, name: item.name }),
        description,
        actions,
        element("strong", money(item.price * item.quantity), "money"),
      );
      list.append(line);
    }
  }
  render(initial);
}
async function checkoutPage() {
  const attempt = query.get("attempt");
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(attempt || "")) {
    return go("checkout", { attempt: attemptId() });
  }
  const [cart, methods] = await Promise.all([request("cart.get"), request("shop.options")]);
  showCartCount(cart);
  const status = byId("checkout-loading");
  if (!cart.items.length) {
    status.textContent = copy.emptyCart;
    return;
  }
  if (!methods.cod && !methods.chip) {
    status.textContent = copy.noMethods;
    return;
  }
  status.hidden = true;
  byId("checkout-body").hidden = false;
  const list = byId("checkout-items");
  for (const item of cart.items) {
    const li = element("li");
    li.append(
      element("span", item.name + " × " + item.quantity),
      element("strong", money(item.price * item.quantity)),
    );
    list.append(li);
  }
  byId("checkout-total").textContent = money(cart.total);
  const form = byId("checkout-form");
  form.elements.name.value = user.name;
  form.elements.email.value = user.email;
  for (const radio of form.querySelectorAll('[name="method"]')) {
    radio.disabled = !methods[radio.value];
    radio.closest("label").hidden = radio.disabled;
    radio.checked = radio.value === (methods.cod ? "cod" : "chip");
  }
  enableForm(form, "shop.checkout", async (values) => {
    const { order, checkoutUrl } = await request("shop.checkout", {
      ...values,
      requestId: attempt,
    });
    byId("checkout-body").hidden = true;
    byId("saved-order").hidden = false;
    byId("saved-order-link").href = pageUrl("confirmation", { id: order.id });
    if (checkoutUrl) {
      try {
        await app.checkout(checkoutUrl);
      } catch {
        announce(copy.paymentError, true);
      }
    } else {
      await go("confirmation", { id: order.id });
    }
  });
}
async function ordersPage() {
  const { orders } = await request("shop.orders");
  const list = byId("orders-list");
  list.replaceChildren();
  if (!orders.length) list.append(element("p", copy.noOrders));
  for (const order of orders) {
    const row = element("article", null, "cart-line");
    const details = element("div");
    const when = new Date(order.created);
    details.append(
      element("h3", copy.order + " " + shortId(order.id)),
      element("p", statusText(order.status)),
    );
    if (Number.isFinite(when.getTime()))
      details.append(element("small", when.toLocaleDateString(locale)));
    const link = element("a", copy.viewOrder);
    link.href = pageUrl("confirmation", { id: order.id });
    row.append(details, element("strong", money(order.total)), link);
    list.append(row);
  }
}
async function confirmationPage() {
  const id = query.get("id");
  const loading = byId("order-loading");
  if (!id) {
    loading.textContent = copy.noOrder;
    return;
  }
  const pay = byId("pay-order"),
    refresh = byId("refresh-order");
  async function read() {
    const { order } = await request("shop.order", { id });
    loading.hidden = true;
    byId("order-info").hidden = false;
    byId("order-number").textContent = order.id;
    byId("order-status").textContent = statusText(order.status);
    byId("order-total").textContent = money(order.total);
    byId("order-method").textContent = order.method === "chip" ? copy.chip : copy.cash;
    const lines = byId("order-items");
    lines.replaceChildren();
    for (const item of order.items || []) {
      const li = element("li");
      li.append(
        element("span", item.name + " × " + item.quantity),
        element("strong", money(item.price * item.quantity)),
      );
      lines.append(li);
    }
    pay.hidden = !["new", "pending", "creating"].includes(order.status);
  }
  refresh.addEventListener("click", async () => {
    refresh.disabled = true;
    try {
      await read();
      announce("");
    } catch (error) {
      announce(issue(error, "shop.order"), true);
    } finally {
      refresh.disabled = false;
    }
  });
  pay.addEventListener("click", async () => {
    pay.disabled = true;
    try {
      const { checkoutUrl } = await request("shop.pay", { id });
      if (checkoutUrl) await app.checkout(checkoutUrl);
      else await read();
    } catch (error) {
      announce(issue(error, "shop.pay"), true);
    } finally {
      pay.disabled = false;
    }
  });
  try {
    await read();
  } catch (error) {
    loading.textContent = issue(error, "shop.order");
  }
}
async function renderPage() {
  if (page === "cart") return cartPage();
  if (page === "checkout") return checkoutPage();
  request("cart.get")
    .then(showCartCount)
    .catch(() => {});
  if (page === "catalog" || page === "home") return catalog();
  if (page === "product") return productPage();
  if (page === "materials") return materialsPage();
  if (page === "orders") return ordersPage();
  if (page === "confirmation") return confirmationPage();
}
`;

export function templateClient(language, kind) {
  const index = /^ms/i.test(language) ? 1 : 0;
  const locale = Object.fromEntries(
    Object.entries({ ...wording, ...(kind === "shop" ? shopTerms : memberTerms) }).map(
      ([name, pair]) => [name, pair[index]],
    ),
  );
  return (
    '"use strict";\nconst copy = ' +
    JSON.stringify(locale, null, 2) +
    ";\n" +
    sharedClient +
    (kind === "shop" ? shopClient : memberClient) +
    "\nstart().catch(startupError);\n"
  );
}
