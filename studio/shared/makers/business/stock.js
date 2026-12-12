export function stock(t) {
  const title = t("Stock room", "Bilik stok");
  const crate = (x,y,top,side) => `<g transform="translate(${x} ${y})">
    <path fill="${top}" d="M0 20 40 0 80 20 40 40Z"/><path fill="${side}" d="M0 20 40 40V84L0 64Z"/>
    <path fill="#525199" d="M40 40 80 20V64L40 84Z"/><path fill="#fff7dd" d="M14 13 25 7 65 27V46L54 52V33Z"/>
    <path fill="white" d="M7 42 23 50V65L7 57Z"/>
  </g>`;
  return {
    title,
    body: `
<header class="row between">
  <div class="stack"><span class="kicker">PETAK / ${t("Inventory","Inventori")}</span>
    <h1>${title}</h1><div class="row" id="stats" aria-live="polite"></div>
  </div>
  <svg viewBox="0 0 216 172" width="218" aria-hidden="true">
    <ellipse cx="110" cy="135" rx="100" ry="26" fill="#16152d"/>
    ${crate(18,55,"#9f98fe","#7872dd")}${crate(101,52,"#e9ff95","#abab4f")}
    ${crate(59,82,"#ffa269","#ed6d36")}${crate(59,34,"#efeaff","#afabed")}
  </svg>
</header>
<section class="shelf">
  <div class="box stack">
    <div class="row between"><h2>${t("Stock list","Senarai stok")}</h2><button id="new">+ ${t("New item","Item baharu")}</button></div>
    <div id="create" class="stack" hidden>
      <label>${t("Product name","Nama produk")}<input maxlength="60" id="name"></label>
      <div class="row"><label>${t("Opening units","Stok awal")}<input id="start" inputmode="numeric" value="0"></label>
      <label>${t("Minimum","Minimum")}<input id="min" inputmode="numeric" value="5"></label></div>
      <button class="primary" id="save">${t("Add to inventory","Tambah ke inventori")}</button>
      <p id="problem" role="alert"></p>
    </div>
    <div class="row"><input type="search" id="query" aria-label="${t("Search items","Cari item")}" placeholder="${t("Product or SKU","Produk atau SKU")}">
      <button id="low" aria-pressed="false">${t("Low stock","Stok rendah")}</button>
    </div>
    <div id="products"></div>
  </div>
  <aside class="stack">
    <section class="box stack">
      <h2>${t("Stock movement","Pergerakan stok")}</h2>
      <label>${t("Product","Produk")}<select id="pick"></select></label>
      <div class="row between"><small>${t("Available units","Unit tersedia")}</small><strong id="available"></strong></div>
      <label>${t("Quantity","Kuantiti")}<input id="units" value="1" inputmode="numeric"></label>
      <div class="row"><button id="out">− ${t("Stock out","Stok keluar")}</button><button class="primary" id="in">+ ${t("Stock in","Stok masuk")}</button></div>
      <p id="error" role="alert"></p>
    </section>
    <section class="box stack"><h2>${t("Recent activity","Aktiviti terkini")}</h2>
      <div id="history" aria-live="polite"><small class="muted">${t("Movements will appear here.","Pergerakan akan dipaparkan di sini.")}</small></div>
    </section>
  </aside>
</section>`,
    css: `
:root{--ink:#24223c;--paper:#efeff7;--line:#d9d8ea;--card:white;--muted:#615d7b;--action:#5542b7;--radius:14px}
body{background-image:radial-gradient(#d4d3e7 1px,transparent 1px);background-size:17px 17px}
header{background:#272641;color:white;padding:18px clamp(20px,4vw,48px);border-radius:18px;margin-bottom:20px}
.kicker{color:#d1caff}
#stats span{padding:6px 12px;border-radius:7px;background:#41405f;font-size:.86rem}
#stats span:last-child{background:#ffb78a;color:#341e1a}
.shelf{display:grid;grid-template-columns:1.7fr 1fr;gap:20px;align-items:start}
.row input,.row label,aside button{flex:1 1 115px}
#create{padding:15px;background:var(--paper);border-radius:10px}
#low[aria-pressed=true]{background:#ffdec3;color:#733504;border-color:#db940b}
#products button{width:100%;border:none;text-align:left;padding:15px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px}
#products button+button{border-top:1px solid var(--line)}
#products button[aria-pressed=true]{background:#efecff;box-shadow:inset 4px 0 #6552e2}
#products small{display:block;font-weight:470;color:var(--muted);margin-top:5px}
#products strong,#available{font:700 1.6rem ui-monospace,monospace}
#products .warning{color:#9b3613}
#history p{padding:10px 0;border-top:1px solid var(--line);font-size:.86rem}
@media(max-width:720px){.shelf{grid-template-columns:1fr}header svg{width:128px;margin:auto}header{gap:0}#products button{padding:12px 8px}}`,
    script: `
const stock = [
  ["${t("Ceramic cup","Cawan seramik")}", 42, 12],
  ["${t("Cotton tote","Beg kain kapas")}", 6, 8],
  ["${t("Gift sleeve","Sarung hadiah")}", 20, 5],
  ["${t("Enamel pin","Pin enamel")}", 0, 4],
  ["${t("Desk calendar","Kalendar meja")}", 32, 10]
].map(([name, units, min]) => ({name, units, min}));
const movements = [];
const sku = i => "PK-" + (101 + i);
const low = item => item.units <= item.min;
let current = 1;
let warningsOnly = false;

function render() {
  $("stats").replaceChildren(
    el("span", stock.length + " SKU"),
    el("span", stock.reduce((sum, p) => sum + p.units, 0) + " ${t("units","unit")}"),
    el("span", stock.filter(low).length + " ${t("at or below minimum","pada atau bawah minimum")}")
  );
  $("pick").replaceChildren();
  $("products").replaceChildren();
  stock.forEach((p, i) => {
    const option = el("option", p.name);
    option.value = i;
    $("pick").append(option);
    const search = (sku(i) + " " + p.name).toLowerCase();
    if ((warningsOnly && !low(p)) || !search.includes($("query").value.trim().toLowerCase())) return;
    const item = button("", () => {
      choose(i);
      $("units").focus();
    });
    item.setAttribute("aria-pressed", current === i);
    const name = el("div", p.name);
    name.append(el("small", sku(i) + " · Min " + p.min));
    if (low(p)) name.append(el("small","${t("Reorder level reached","Stok pada atau bawah minimum")}","warning"));
    item.append(name, el("strong", p.units, low(p) ? "warning" : ""));
    $("products").append(item);
  });
  if (!$("products").childElementCount) $("products").textContent = "${t("No matching items.","Tiada item yang sepadan.")}";
  $("pick").value = current;
  $("available").textContent = stock[current].units;
  if (movements.length) $("history").replaceChildren(...movements.slice(0, 8).map(text => el("p", text)));
}
function choose(index) {
  current = index;
  $("error").textContent = "";
  render();
}
function move(sign) {
  const units = $("units").value.trim();
  const item = stock[current];
  if (!/^[0-9]{1,6}$/.test(units) || !Number(units) || item.units + sign * units > 999999) {
    $("error").textContent = "${t("Use whole units and keep the balance below one million.","Gunakan unit bulat dan pastikan baki kurang daripada sejuta.")}";
    return;
  }
  if (item.units + sign * units < 0) {
    $("error").textContent = "${t("Not enough stock for this movement.","Stok tidak cukup untuk pengeluaran ini.")}";
    return;
  }
  item.units += sign * units;
  movements.unshift(item.name + (sign === 1 ? "  +" : "  −") + Number(units) + " → " + item.units);
  choose(current);
}
$("in").onclick = () => move(1);
$("out").onclick = () => move(-1);
$("pick").onchange = () => choose(Number($("pick").value));
$("query").oninput = render;
$("low").onclick = () => {
  warningsOnly = !warningsOnly;
  $("low").setAttribute("aria-pressed", warningsOnly);
  render();
};
$("new").onclick = () => {
  $("create").hidden = !$("create").hidden;
  if (!$("create").hidden) $("name").focus();
};
$("save").onclick = () => {
  const name = $("name").value.trim();
  if (!name || stock.some(p => p.name.toLowerCase() === name.toLowerCase()) ||
      !["start","min"].every(id => /^[0-9]{1,6}$/.test($(id).value))) {
    $("problem").textContent = "${t("Use a unique name and 0–999999 whole units.","Gunakan nama unik dan 0–999999 unit bulat.")}";
    return;
  }
  stock.push({name, units:Number($("start").value), min:Number($("min").value)});
  $("name").value = $("query").value = $("problem").textContent = "";
  $("create").hidden = true;
  $("start").value = 0;
  warningsOnly = false;
  $("low").setAttribute("aria-pressed", false);
  choose(stock.length - 1);
};
render();`,
  };
}
