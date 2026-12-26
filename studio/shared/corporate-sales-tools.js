// Keep photo selection local to the current page. The first view works without JavaScript.
const galleryClient = String.raw`
const gallery = document.querySelector("[data-gallery]");
if (gallery) {
  const scenes = gallery.querySelectorAll("[data-scene]");
  const views = gallery.querySelectorAll("[data-view]");
  const number = gallery.querySelector("[data-number]");
  const caption = gallery.querySelector("[data-caption-text]");
  let index = 0;
  function showPhoto(next) {
    if (!scenes.length) return;
    index = (next + scenes.length) % scenes.length;
    scenes.forEach((scene, i) => { scene.hidden = i !== index; });
    views.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.view) === index)));
    if (number) number.textContent = String(index + 1).padStart(2, "0");
    if (caption) caption.textContent = scenes[index].dataset.caption || "";
  }
  gallery.querySelectorAll("[data-shift]").forEach(button => {
    button.addEventListener("click", () => showPhoto(index + Number(button.dataset.shift)));
  });
  views.forEach(button => button.addEventListener("click", () => showPhoto(Number(button.dataset.view))));
}
`;

export function corporateClient(t) {
  const labels = {
    unavailable: t(
      "Services could not be loaded.",
      "Perkhidmatan gagal dimuatkan.",
    ),
    empty: t(
      "There are no services to display.",
      "Tiada perkhidmatan untuk dipaparkan.",
    ),
    prepare: t("Prepare an enquiry", "Sediakan pertanyaan"),
    draft: t("I would like to discuss", "Saya ingin berbincang mengenai"),
    found: t("Matching articles", "Artikel sepadan"),
    noArticles: t(
      "No matching articles. Try another search.",
      "Tiada artikel sepadan. Cuba carian lain.",
    ),
  };
  return (
    "const words = " +
    JSON.stringify(labels, null, 2) +
    ";\n" +
    galleryClient +
    corporateWorkflow
  );
}
const corporateWorkflow = String.raw`
const planner = document.querySelector("[data-service-planner]");
const contactForm = document.querySelector("#enquiry");
const serviceStatus = document.querySelector("[data-services-status]");
const query = new URLSearchParams(window.StudioApp?.query || location.search);
const photo = path => window.StudioApp?.asset ? window.StudioApp.asset(path) : path;
function servicePhoto(path) {
  if (typeof path === "string" && /^\/?(?:[a-zA-Z0-9][\w-]*\/)*[a-zA-Z0-9][\w .-]*\.(?:webp|png|jpe?g|gif|avif|svg|ico)$/i.test(path)) {
    const local = photo("/" + path.replace(/^\//, ""));
    if (local) return local;
  }
  return photo("/art/corporate.webp");
}
let services = [];

function writeTopic(id, withDraft) {
  const record = services.find(service => service.id === id);
  if (!contactForm || !record) return;
  contactForm.elements.topic.value = record.id;
  if (withDraft && !contactForm.elements.message.value) {
    contactForm.elements.message.value = record.enquiryDraft || (words.draft + " " + record.name + ".");
  }
}

function showService(record) {
  planner.querySelectorAll("button[data-service]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.service === record.id));
  });
  const panel = planner.querySelector("[data-service-panel]");
  panel.querySelector("h3").textContent = record.name;
  panel.querySelector("[data-overview]").textContent = planner.dataset.detail === "full" ? record.detail || record.short : record.short || record.detail;
  const scope = panel.querySelector("ul");
  scope.replaceChildren();
  for (const item of (Array.isArray(record.scope) ? record.scope : [])) {
    const li = document.createElement("li"); li.textContent = item; scope.append(li);
  }
  const image = panel.querySelector("img");
  image.src = servicePhoto(record.image);
  image.alt = record.imageAlt || "";
  const link = panel.querySelector("a");
  link.href = planner.dataset.contact + "?topic=" + encodeURIComponent(record.id) + "&brief=1";
  panel.hidden = false;
}

async function loadServices() {
  if (!planner && !contactForm) return;
  const retry = serviceStatus?.querySelector("button");
  if (retry) { retry.disabled = true; retry.hidden = true; }
  try {
    const result = await window.StudioApp.request("content.list", {collection: "services"});
    services = (result.items || []).filter(r => typeof r.id === "string" && typeof r.name === "string");
    if (serviceStatus) serviceStatus.hidden = services.length > 0;
    if (!services.length && serviceStatus) serviceStatus.querySelector("span").textContent = words.empty;
    if (planner) {
      const choices = planner.querySelector("[data-service-choices]");
      choices.replaceChildren();
      planner.querySelector("[data-service-panel]").hidden = !services.length;
      for (const service of services) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "choice"; button.dataset.service = service.id;
        button.textContent = service.name;
        button.addEventListener("click", () => showService(service));
        choices.append(button);
      }
      if (services.length) {
        const selected = services.find(service => service.id === query.get("service") || "#" + service.id === location.hash);
        showService(selected || services[0]);
      }
    }
    if (contactForm) {
      const select = contactForm.elements.topic;
      select.querySelectorAll("[data-service]").forEach(opt => opt.remove());
      for (const service of services) {
        const option = new Option(service.name, service.id); option.dataset.service = service.id;
        select.append(option);
      }
      const requested = query.get("topic");
      if (requested === "careers") select.value = requested;
      else writeTopic(requested, query.get("brief") === "1");
    }
  } catch {
    if (serviceStatus) {
      serviceStatus.hidden = false;
      serviceStatus.querySelector("span").textContent = words.unavailable;
      if (retry) retry.hidden = false;
    }
  } finally { if (retry) retry.disabled = false; }
}
serviceStatus?.querySelector("button")?.addEventListener("click", loadServices);
loadServices();

const search = document.querySelector("#article-search");
if (search) {
  const clear = document.querySelector("#clear-search");
  const feedback = document.querySelector("#article-count");
  const cards = [...document.querySelectorAll("[data-article]")];
  function filterArticles() {
    const terms = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;
    cards.forEach(card => {
      const text = card.textContent.toLocaleLowerCase();
      card.hidden = !terms.every(term => text.includes(term));
      if (!card.hidden) visible++;
    });
    clear.hidden = !search.value;
    feedback.textContent = visible ? words.found + " · " + visible : words.noArticles;
  }
  search.addEventListener("input", filterArticles);
  clear.addEventListener("click", () => { search.value = ""; filterArticles(); search.focus(); });
  filterArticles();
}`;
export function salesClient(t, lang) {
  const words = {
    lang: lang === "ms" ? "ms-MY" : "en-MY",
    sending: t("Sending…", "Sedang menghantar…"),
    payPending:t("Opening CHIP checkout…","Sedang membuka pembayaran CHIP…"),
    payPreview:t("The published page can accept CHIP payment when configured.","Halaman terbitan boleh menerima bayaran CHIP selepas dikonfigurasi."),
    payOff:t("Online payment is unavailable. You can send a reservation request.","Bayaran dalam talian belum tersedia. Anda boleh menghantar permintaan tempahan."),
    payHint:t("CHIP settles the notebook subtotal. The seller confirms delivery separately.","CHIP mengutip subjumlah buku nota. Penjual mengesahkan urusan penghantaran secara berasingan."),
    receipt:t("View payment status","Lihat status bayaran"),
    missing: t(
      "No editions are available for reservation.",
      "Tiada edisi tersedia untuk tempahan.",
    ),
    loadingError: t(
      "Editions could not be loaded. Please try again.",
      "Edisi gagal dimuatkan. Sila cuba lagi.",
    ),
    error: t(
      "Your request could not be confirmed. Check your connection and try again.",
      "Permintaan anda belum dapat disahkan. Semak sambungan dan cuba lagi.",
    ),
    changed: t(
      "The price has changed. Review the new subtotal and confirm again.",
      "Harga telah berubah. Semak subjumlah baharu dan sahkan sekali lagi.",
    ),
    received: t("Request received", "Permintaan diterima"),
    reference: t("Reference", "Rujukan"),
    email: t("Email", "E-mel"),
    perCopy: t("per copy", "setiap naskhah"),
    from: t("From", "Dari"),
    choose: t("Choose an edition", "Pilih edisi"),
  };
  return (
    "const words = " + JSON.stringify(words, null, 2) + ";\n" + galleryClient + salesWorkflow
  );
}
const salesWorkflow = String.raw`
const form = document.querySelector("#reservation");
const layout = form.elements.layout, quantity = form.elements.quantity;
const personalize = form.elements.personalize, initials = form.elements.initials;
const feedback = document.querySelector("#response"), output = document.querySelector("#total");
const status = document.querySelector("#catalog-state"), retry = document.querySelector("#retry-editions");
const submit = form.querySelector("button[type=submit]");
const payButton=document.querySelector("#pay-chip"), payState=document.querySelector("#pay-state");
let canPay=false;
const format = new Intl.NumberFormat(words.lang, {style: "currency", currency: "MYR"});
const money = sen => format.format(sen / 100);
let editions = [], sending = false, attempt = "", previous = "";

function requestId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("");
  return hex.slice(0,8)+"-"+hex.slice(8,12)+"-"+hex.slice(12,16)+"-"+hex.slice(16,20)+"-"+hex.slice(20);
}
function choice() { return editions.find(item => item.id === layout.value); }
function refreshSelection() {
  const item = choice();
  const personalised = Boolean(item && personalize.checked);
  const letters = item && personalised ? initials.value.trim().toUpperCase() : "";
  const initialsField = document.querySelector("[data-initials-field]");
  initialsField.hidden = !personalised;
  initials.disabled = !personalised; initials.required = personalised;
  document.querySelector("[data-initials-preview]").textContent = letters;
  document.querySelector("#page-sample").dataset.pattern = item?.pattern === "ruled" ? "ruled" : "dots";
  document.querySelector("[data-edition-caption]").textContent = item?.description || "";
  document.querySelector("[data-fee]").textContent = item ? "+ " + money(item.initialsPrice) + " " + words.perCopy : "—";
  const total = item && quantity.validity.valid ? quantity.valueAsNumber * (item.price + (personalised ? item.initialsPrice : 0)) : null;
  output.value = total === null ? "—" : money(total);
  submit.disabled = sending || !item; payButton.disabled=submit.disabled || !canPay;
  return { item, letters, total };
}
async function getEditions() {
  const selected = layout.value;
  retry.hidden = true; retry.disabled = true;
  try {
    const result = await window.StudioApp.request("content.list", {collection:"editions"});
    editions = (result.items || []).filter(item => typeof item.id === "string" && typeof item.name === "string" && Number.isSafeInteger(item.price) && item.price >= 0 && Number.isSafeInteger(item.initialsPrice) && item.initialsPrice >= 0);
    layout.replaceChildren();
    for (const item of editions) layout.add(new Option(item.name, item.id));
    if (editions.some(item => item.id === selected)) layout.value = selected;
    if (!editions.length) status.textContent = words.missing;
    status.hidden = Boolean(editions.length);
  } catch {
    editions = [];
    layout.replaceChildren(new Option(words.choose,""));
    status.hidden = false; status.textContent = words.loadingError; retry.hidden = false;
  } finally {
    retry.disabled = false;
    layout.disabled = !editions.length;
    const amounts = editions.map(item => item.price);
    const starting = amounts.length ? ((Math.min(...amounts) === Math.max(...amounts) ? "" : words.from + " ") + money(Math.min(...amounts))) : "—";
    document.querySelectorAll("[data-starting-price]").forEach(node => {node.textContent = starting;});
    document.querySelector("[data-edition-names]").textContent = editions.map(item => item.name).join(" / ") || "—";
    refreshSelection();
  }
}
for (const input of [layout,quantity,personalize,initials]) {
  input.addEventListener("input", refreshSelection);
  input.addEventListener("change", refreshSelection);
}
initials.addEventListener("input", () => { initials.value = initials.value.toUpperCase(); refreshSelection(); });
retry.addEventListener("click", getEditions);
getEditions();
async function paymentOptions(){
 try{const opts=await window.StudioApp.request("billing.options");canPay=Boolean(opts.chip && !opts.preview);payState.textContent=canPay?words.payHint:opts.preview?words.payPreview:words.payOff;}
 catch{canPay=false;payState.textContent=words.payOff;}
 refreshSelection();
}
paymentOptions();
payButton.addEventListener("click",()=>{if(form.reportValidity())sendRequest(true);});
form.addEventListener("submit", async event => {
  event.preventDefault();
  await sendRequest(false);
});
async function sendRequest(online){
  if (sending || (online && !canPay) || !form.reportValidity()) return;
  const {item,letters,total} = refreshSelection();
  if (!item || total === null) return;
  const fields = new FormData(form);
  const details = {name: String(fields.get("name")).trim(), email: String(fields.get("email")).trim(), edition:item.id, quantity:quantity.valueAsNumber, initials:letters, note:String(fields.get("note") || "").trim(), quotedTotal:total};
  const fingerprint = JSON.stringify([online,details]);
  if (previous !== fingerprint || !attempt) { attempt = requestId(); previous = fingerprint; }
  sending = true; refreshSelection();
  feedback.hidden = false; feedback.classList.remove("error"); feedback.textContent = online?words.payPending:words.sending;
  try {
    if(online){
      const payment=await window.StudioApp.request("billing.checkout",{kind:"sale",...details,requestId:attempt});
      if(!payment?.payment?.id)throw Error("Missing payment reference");
      const path="pages/billing-portal?id="+encodeURIComponent(payment.payment.id);
      const receipt=document.createElement("a");receipt.textContent=words.receipt;receipt.href=path;feedback.replaceChildren(receipt);
      if(payment.checkoutUrl)window.StudioApp.checkout(payment.checkoutUrl);else window.StudioApp.navigate(path);
      return;
    }
    const saved = await window.StudioApp.request("sales.reserve", {...details,requestId:attempt});
    if (!saved?.id || !Number.isSafeInteger(saved.total)) throw Error("Missing confirmation");
    feedback.textContent = words.received + " · " + details.quantity + " × Larik Fieldbook (" + item.name + (letters ? " · " + letters : "") + "), " + money(saved.total) + ". " + words.reference + " " + saved.id + ". " + words.email + " " + details.email + ".";
    form.reset(); previous = ""; attempt = "";
  } catch (error) {
    feedback.classList.add("error");
    const changed = error?.status === 409 || /price|quote|harga/i.test(String(error?.message || ""));
    feedback.textContent = changed ? words.changed : words.error;
    if (changed) { previous = ""; attempt = ""; await getEditions(); }
  } finally { sending = false; refreshSelection(); }
}`;
