function jar(color, bg, fruit, seed, tilt) {
  return `<svg aria-hidden="true" viewBox="0 0 260 192">
    <rect width="260" height="192" rx="14" fill="${bg}"/>
    <circle cx="133" cy="89" r="74" fill="#fffaeb" opacity=".46"/>
    <ellipse cx="134" cy="165" rx="68" ry="8" fill="#241c11" opacity=".12"/>
    <g transform="rotate(${tilt} 130 94)">
      <rect x="81" y="47" width="98" height="116" rx="21" fill="${color}" stroke="#3f3726" stroke-width="2"/>
      <rect x="90" y="56" width="8" height="98" rx="4" fill="white" opacity=".3"/>
      <rect x="79" y="29" width="102" height="27" rx="8" fill="#2a4d34"/>
      <path stroke="#76945d" stroke-width="3" stroke-dasharray="2 4" d="M84 42H176"/>
      <path fill="#fffbe9" d="M81 77Q130 65 179 77V140Q130 151 81 140Z"/>
      <circle cx="130" cy="111" r="28" fill="${fruit}"/>
      <circle cx="130" cy="111" r="20" fill="${seed}"/>
      <path fill="#275c38" d="M130 90Q134 66 157 75Q150 91 130 90M130 90Q114 72 101 85Q117 97 130 90"/>
      <path d="M120 110l5 5m8 8l4-8m1-8l4-4" stroke="#fffbe9" stroke-width="3"/>
    </g>
    <path fill="#437043" d="M30 158Q2 110 66 116Q52 160 30 158M198 75Q180 31 242 26Q240 65 198 75"/>
    <path fill="none" stroke="#faf7df" stroke-width="2" d="m23 160 33-38m134-42 42-46"/>
    <circle cx="218" cy="138" r="17" fill="${fruit}"/><circle cx="218" cy="138" r="11" fill="${seed}"/>
  </svg>`;
}

export function store(t) {
  const title = t("Fruit preserves", "Jem buah");
  const goods = [
    [t("Pineapple & lime","Nanas & limau"), 1890, "#df8717","#f9d983","#fdc43c","#d68513",-7],
    [t("Pink guava","Jambu batu merah"), 2100, "#c1534c","#ffccc0","#7e9b53","#ed777a",7],
    [t("Mango & ginger","Mangga & halia"), 2250, "#ed7b18","#cfe2b2","#ffb538","#d45b18",6],
    [t("Roselle","Rosel"), 1650, "#911843","#ebcaee","#e05668","#982837",-6],
  ];
  return {
    title,
    body: `
<header class="row between"><strong>Kebun<em>.</em></strong><span class="kicker">${t("Small batch • Melaka","Buatan kecil-kecilan • Melaka")}</span>
<button id="basket">${t("Basket","Bakul")} (<span id="count">0</span>) ↓</button></header>
<div class="storefront">
<section>
  <div class="row between"><h1>${title}</h1><span>180 g / ${t("jar","balang")}</span></div>
  <div class="catalogue">
  ${goods.map(([name, price, ...art],index)=>`<article>
    ${jar(...art)}
    <h2>${name}</h2>
    <div class="row between"><strong>RM ${(price/100).toFixed(2)}</strong>
    <button class="primary" data-add="${index}" aria-label="${t("Add","Tambah")} ${name}">+ ${t("Add","Tambah")}</button></div>
  </article>`).join("\n")}
  </div>
</section>
<aside class="box stack" id="cart" tabindex="-1">
  <h2>${t("Your basket","Bakul anda")}</h2>
  <div class="stack" id="items"></div>
  <label>${t("Fulfilment","Kaedah penerimaan")}<select id="method">
    <option value="0">${t("Collect in store","Ambil di kedai")}</option>
    <option value="800">${t("Delivery","Penghantaran")} · RM 8.00</option>
  </select></label>
  <div class="row between"><span>${t("Subtotal","Subjumlah")}</span><b id="subtotal"></b></div>
  <div class="row between"><span>${t("Delivery","Penghantaran")}</span><b id="shipping"></b></div>
  <div class="row between amount"><b>${t("Total","Jumlah")}</b><b id="total" aria-live="polite"></b></div>
  <button id="order" class="primary">${t("Simulate order","Simulasi pesanan")}</button>
  <small class="muted">${t("Practice checkout only. No payment or delivery.","Latihan pesanan sahaja. Tiada bayaran atau penghantaran.")}</small>
  <section id="receipt" aria-live="polite" hidden></section>
</aside>
</div>`,
    css: `
:root{--ink:#173e2e;--paper:#f9f6ea;--card:#fffef8;--action:#1a5134;--line:#c4cdba;--muted:#526955;--r:24px;--radius:24px}
header{border-bottom:1px solid var(--line);padding-bottom:16px;margin-bottom:30px}
header strong,h1,h2{font:normal clamp(2rem,5vw,3.7rem)/1 Georgia,serif;letter-spacing:-.06em}
header em{color:#d85c33}header button{background:#d4e7b9}
.storefront{display:grid;grid-template-columns:1.9fr 1fr;align-items:start;gap:clamp(20px,4vw,50px)}
h1{font-style:italic}h2{font-size:1.55rem;letter-spacing:-.035em}
.catalogue{display:grid;grid-template-columns:1fr 1fr;gap:32px 20px;margin-top:22px}
article svg{width:100%}article h2{margin:15px 0 10px}
aside{position:sticky;top:20px;box-shadow:0 15px 40px #2f35100b}
aside h2{font-size:1.95rem}
.entry,.amount{padding-top:16px;border-top:1px dashed var(--line)}
.entry .row{margin-top:10px}
.entry button{padding:7px 12px;min-width:38px;min-height:38px}
.entry b{margin-left:auto}
#order{min-height:50px}
#receipt{border-radius:12px;background:#edf5d7;padding:14px;line-height:1.8}
@media(max-width:830px){.storefront{grid-template-columns:1fr}aside{position:static}header .kicker{display:none}}
@media(max-width:430px){.catalogue{grid-template-columns:1fr;gap:22px}}`,
    script: `
const products = ${JSON.stringify(goods.map(([name,price])=>({name,price})),null,2)};
const quantities = products.map(() => 0);
let orderNumber = 0;

function change(index, delta) {
  quantities[index] = Math.min(99, Math.max(0, quantities[index] + delta));
  $("receipt").hidden = true;
  render();
}
function render() {
  const count = quantities.reduce((a,b) => a+b, 0);
  const shipping = count ? Number($("method").value) : 0;
  let subtotal = 0;
  $("items").replaceChildren();
  products.forEach(({name,price}, index) => {
    const n = quantities[index];
    document.querySelector('[data-add="' + index + '"]').disabled = n >= 99;
    if (!n) return;
    subtotal += n * price;
    const row = el("div", name, "entry");
    const controls = el("div", null, "row");
    const less = button("−", () => change(index, -1));
    less.setAttribute("aria-label","${t("Reduce","Kurangkan")} " + name);
    const more = button("+", () => change(index, 1));
    more.setAttribute("aria-label","${t("Increase","Tambah kuantiti")} " + name);
    more.disabled = n >= 99;
    controls.append(less, el("span",n), more, el("b",rm(n * price)));
    row.append(controls);
    $("items").append(row);
  });
  if (!count) $("items").textContent = "${t("Pick a jar to get started.","Pilih jem kegemaran anda.")}";
  $("count").textContent = count;
  $("shipping").textContent = rm(shipping);
  $("subtotal").textContent = rm(subtotal);
  $("total").textContent = rm(subtotal + shipping);
  $("order").disabled = !count;
}
document.querySelectorAll("[data-add]").forEach(b => {
  b.onclick = () => change(Number(b.dataset.add), 1);
});
$("basket").onclick = () => $("cart").focus();
$("method").onchange = render;
$("order").onclick = () => {
  const receipt = $("receipt");
  receipt.replaceChildren(el("strong","${t("Sample order","Pesanan contoh")} #K" + ++orderNumber));
  quantities.forEach((n,i) => {
    if (n) receipt.append(el("p", n + " × " + products[i].name + " · " + rm(n * products[i].price)));
  });
  receipt.append(el("p",$("method").selectedOptions[0].textContent), el("b",$("total").textContent));
  receipt.hidden = false;
  quantities.fill(0);
  render();
  receipt.scrollIntoView({block:"nearest"});
};
render();`,
  };
}
