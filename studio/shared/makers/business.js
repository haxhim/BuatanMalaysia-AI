const money = `const money = sen => "RM " + (sen / 100).toLocaleString("en-MY", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});`;

export function sales(t) {
  const prices = [["Kuih lapis", 12, 1.5],["Onde-onde", 18, 1],["Seri muka", 15, 2]];
  const channels = [t("Market", "Pasar"), t("Online", "Dalam talian")];
  return {
    title: t("Morning market sales", "Jualan pasar pagi"),
    label: t("Kedai Seri · Sample ledger", "Kedai Seri · Lejar contoh"),
    intro: t("Compare takings by channel. Enter discounts and refunds in RM for each row.", "Bandingkan hasil mengikut saluran. Masukkan diskaun dan bayaran balik dalam RM bagi setiap baris."),
    body: `  <section class="stack">
    <div class="hero grid" role="status">
      <div>${t("Net sales", "Jualan bersih")}<p class="metric" id="total">RM 62.00</p></div>
      <div>${t("Pieces sold", "Unit terjual")}<p class="metric" id="units">45</p></div>
      <div>${t("Top by sales", "Jualan tertinggi")}<p class="metric" id="leader">Seri muka</p></div>
    </div>
    <div class="bar split">
      <select id="filter" aria-label="${t("Sales channel","Saluran jualan")}"><option>${t("All channels", "Semua saluran")}</option>${channels.map(channel => `<option>${channel}</option>`).join("")}</select>
      <p class="muted" id="breakdown"></p>
    </div>
    <div class="bar split">
      <h2>${t("Sales breakdown", "Pecahan jualan")}</h2>
      <button class="primary" id="add">+ ${t("Product", "Produk")}</button>
    </div>
    <p id="error" role="alert" class="error" hidden>${t("Check all fields. Discounts and refunds together cannot exceed sales.", "Semak semua medan. Jumlah diskaun dan bayaran balik tidak boleh melebihi jualan.")}</p>
    <div class="stack" id="rows">
${prices.map(([name,qty,price], i) => `      <article class="panel stack">
        <div class="entry">
          <label>${t("Product", "Produk")}<input class="item" maxlength="60" required value="${name}"></label>
          <label>${t("Units", "Unit")}<input class="qty" type="number" required min="0" max="100000" value="${qty}"></label>
          <label>${t("Unit price (RM)", "Harga seunit (RM)")}<input class="price" type="number" min="0" step=".01" max="100000" required value="${price.toFixed(2)}"></label>
          <label>${t("Channel", "Saluran")}<select class="channel">${channels.map((channel,j) => `<option${i%2===j?" selected":""}>${channel}</option>`).join("")}</select></label>
          <label>${t("Discount", "Diskaun")}<input class="discount" type="number" min="0" step=".01" required value="${i===0 ? "2.00" : "0.00"}"></label>
          <label>${t("Refund", "Bayaran balik")}<input class="refund" type="number" min="0" step=".01" required value="${i===1 ? "2.00" : "0.00"}"></label>
        </div>
        <div class="bar">
          <strong>RM ${(price*qty - (i < 2 ? 2 : 0)).toFixed(2)}</strong>
          <div class="track"><div></div></div>
          <button>${t("Remove", "Buang")}</button>
        </div>
      </article>`).join("\n")}
    </div>
  </section>`,
    css: `
.hero { background: #103f34; color: #dcf5eb; padding: clamp(18px, 4vw, 34px); border-radius: 18px; font-size: .9rem; }
.hero .metric { color: white; }
.hero #total { color: #ffd479; }
#filter { width: auto; }
article.invalid { border-color: #b22a20; }
.entry { display: grid; gap: 10px; grid-template-columns: 1.6fr 1fr 1.25fr; align-items: end; }
.track { flex: 1; height: 12px; border-radius: 6px; background: var(--tint); overflow: hidden; }
.track div { height: 100%; background: var(--accent); border-radius: inherit; }
article.best .track div { background: var(--highlight); }
@media (max-width: 540px) {
  .entry { grid-template-columns: 1fr 1fr; }
  .entry label:first-child, .entry label:nth-child(4) { grid-column: 1 / -1; }
  .hero { grid-template-columns: 1fr 1fr; }
  .hero > div:first-child { grid-column: 1 / -1; }
}
`,
    script: `
${money}
const blank = one("article").cloneNode(true);
const filter = one("#filter");
function update() {
  let total = 0, units = 0, largest = 0, leader = "—", invalid = false;
  let gross = 0, discounts = 0, refunds = 0;
  const rows = all("article").filter(row => {
    row.hidden = filter.selectedIndex > 0 && row.querySelector(".channel").selectedIndex !== filter.selectedIndex - 1;
    return !row.hidden;
  });
  for (const row of rows) {
    const qty = row.querySelector(".qty").valueAsNumber;
    const price = Math.round(row.querySelector(".price").valueAsNumber * 100);
    const discount = Math.round(row.querySelector(".discount").valueAsNumber * 100);
    const refund = Math.round(row.querySelector(".refund").valueAsNumber * 100);
    const value = qty * price - discount - refund;
    const bad = value < 0 || !!row.querySelector(":invalid") || !row.querySelector(".item").value.trim();
    row.classList.toggle("invalid", bad);
    if (bad) invalid = true;
    gross += qty * price;
    discounts += discount;
    refunds += refund;
    total += value;
    units += qty;
    if (value > largest) {
      largest = value;
      leader = row.querySelector(".item").value;
    }
    row.dataset.sen = value;
    row.querySelector("strong").textContent = bad ? "—" : money(value);
  }
  for (const row of rows) {
    const value = Number(row.dataset.sen);
    row.classList.toggle("best", !invalid && largest > 0 && value === largest);
    row.querySelector(".track div").style.width = (invalid || !total ? 0 : value*100/total) + "%";
  }
  one("#total").textContent = invalid ? "—" : money(total);
  one("#units").textContent = invalid ? "—" : units;
  one("#leader").textContent = invalid ? "—" : leader;
  one("#error").hidden = !invalid;
  one("#breakdown").textContent = invalid ? "" : "${t("Gross", "Kasar")} " + money(gross) +
    " · ${t("Discounts", "Diskaun")} " + money(discounts) + " · ${t("Refunds", "Bayaran balik")} " + money(refunds);
}
filter.onchange = update;
one("#rows").oninput = update;
one("#rows").onclick = event => {
  if (event.target.matches("button")) {
    event.target.closest("article").remove();
    update();
  }
};
one("#add").onclick = () => {
  const row = blank.cloneNode(true);
  row.querySelector(".item").value = "${t("New product", "Produk baharu")}";
  row.querySelector(".qty").value = 0;
  row.querySelector(".price").value = "0.00";
  row.querySelector(".discount").value = "0.00";
  row.querySelector(".refund").value = "0.00";
  row.querySelector(".channel").selectedIndex = Math.max(0, filter.selectedIndex-1);
  one("#rows").prepend(row);
  row.querySelector(".item").select();
  update();
};
update();
`,
  };
}

export function pricing(t) {
  const fields = [
    ["price",t("Price per jar (RM)","Harga sebalang (RM)"),"18.00"],
    ["cost",t("Ingredients per jar (RM)","Bahan sebalang (RM)"),"7.50"],
    ["pack",t("Packaging per jar (RM)","Pembungkusan sebalang (RM)"),"1.50"],
    ["fee",t("Sales fee (%)","Fi jualan (%)"),"5"],
    ["fixed",t("Fixed cost per batch (RM)","Kos tetap satu kelompok (RM)"),"36.00"],
    ["qty",t("Jars sold","Balang terjual"),"24"],
  ];
  return {
    title: t("Kuih jar pricing", "Harga sebalang kuih"),
    label: t("Kedai Seri · Unit margin", "Kedai Seri · Margin seunit"),
    intro: t("Test a price and a batch size. This estimate includes only the costs you enter.", "Uji harga dan kuantiti jualan. Anggaran ini hanya merangkumi kos yang dimasukkan."),
    body: `  <div class="pair">
    <section class="panel stack">
      <div class="bar split">
        <h2>${t("Batch details", "Butiran kelompok")}</h2>
        <button type="button" id="reset">${t("Reset", "Set semula")}</button>
      </div>
      <div class="fields">
${fields.map(([id,label,value]) => `        <label>${label}<input id="${id}" type="number" required value="${value}" min="${id==="qty" ? 1 : 0}" step="${id==="qty" ? 1 : ".01"}" max="${id==="fee" ? 100 : 100000}"></label>`).join("\n")}
      </div>
      <p class="muted">${t("The fee is charged on each jar and rounded to the nearest sen.", "Fi dikenakan bagi setiap balang dan dibundarkan kepada sen terdekat.")}</p>
    </section>
    <section class="result stack" aria-live="polite">
      <h2>${t("Batch profit", "Untung kelompok")}</h2>
      <p id="profit">RM 158.40</p>
      <p id="alert" hidden>${t("Check the fields. Sell at least one jar and enter a fee from 0 to 100%.", "Semak nilai. Jual sekurang-kurangnya satu balang dan tetapkan fi dari 0 hingga 100%.")}</p>
      <dl>
        <dt>${t("Sales", "Jualan")}</dt><dd id="revenue"></dd>
        <dt>${t("Total cost", "Jumlah kos")}</dt><dd id="expense"></dd>
        <dt>${t("Profit per jar", "Untung sebalang")}</dt><dd id="unit"></dd>
        <dt>${t("Profit margin", "Margin untung")}</dt><dd id="margin"></dd>
        <dt>${t("Break-even jars", "Balang untuk pulang modal")}</dt><dd id="threshold"></dd>
      </dl>
      <p>${t("Profit margin divides batch profit by sales. Break-even shows how many jars cover fixed costs.", "Margin untung ialah untung kelompok dibahagi jualan. Pulang modal menunjukkan bilangan balang untuk menampung kos tetap.")}</p>
    </section>
  </div>`,
    css: `
.fields { display: grid; grid-template-columns: repeat(2, 1fr); align-items: end; gap: 14px; }
.result { background: #123b34; color: #fff; border-radius: 20px; padding: clamp(16px, 3vw, 28px); }
#profit { color: #ffda78; font-weight: 820; font-size: clamp(1.8rem, 4.5vw, 2.7rem); line-height: 1.1; letter-spacing: -.04em; }
.result.loss { background: #69291f; }
.result p:last-child { font-size: .87rem; color: #eef8f4; }
dl { display: grid; grid-template-columns: 1fr auto; gap: 10px; margin: 0; padding: 18px 0; border-block: 1px solid #ffffff52; font-variant-numeric: tabular-nums; }
dd { margin: 0; font-weight: 740; text-align: right; }
@media (max-width: 700px) { .pair { grid-template-columns: 1fr; } }
@media (max-width: 370px) { .fields { grid-template-columns: 1fr; } dl { grid-template-columns: 1fr; } dd { text-align: left; } }
`,
    script: `
${money}
const sen = field => Math.round(one(field).valueAsNumber * 100);
function update() {
  const invalid = !!one("input:invalid");
  one("#alert").hidden = !invalid;
  one("dl").hidden = invalid;
  if (invalid) {
    one("#profit").textContent = "—";
    return;
  }
  const price = sen("#price");
  const fee = Math.round(price * sen("#fee") / 10000);
  const variable = sen("#cost") + sen("#pack") + fee;
  const contribution = price - variable;
  const fixed = sen("#fixed");
  const quantity = one("#qty").valueAsNumber;
  const revenue = price * quantity;
  const expense = fixed + variable * quantity;
  const profit = revenue - expense;
  one(".result").classList.toggle("loss", profit < 0);
  one("#profit").textContent = money(profit);
  one("#revenue").textContent = money(revenue);
  one("#expense").textContent = money(expense);
  one("#unit").textContent = money(profit / quantity);
  one("#margin").textContent = revenue ? (profit*100 / revenue).toFixed(1) + "%" : "—";
  one("#threshold").textContent = contribution > 0 ? Math.ceil(fixed / contribution) :
    fixed === 0 && contribution === 0 ? 0 : "${t("Unreachable", "Tidak tercapai")}";
}
for (const field of all("input")) field.oninput = update;
one("#reset").onclick = () => {
  for (const field of all("input")) field.value = field.defaultValue;
  update();
};
update();
`,
  };
}

export function campaign(t) {
  const days = t(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],["Isn","Sel","Rab","Kha","Jum","Sab","Aha"]);
  const posts = [
    t("Show a tray of fresh kuih. Ask which flavour belongs in the weekend box.", "Tunjukkan dulang kuih segar. Tanya perisa pilihan untuk kotak hujung minggu."),
    t("Film the first layer of kuih lapis going into the steamer.", "Rakam lapisan pertama kuih lapis dimasukkan ke dalam pengukus."),
    t("Introduce the baker and a favourite family recipe.", "Perkenalkan pembuat kuih dan resipi kegemaran keluarga."),
    t("List the six pieces in a box, price and collection point.", "Senaraikan enam kuih dalam kotak, harga dan tempat pengambilan."),
    t("Remind customers when weekend orders close.", "Ingatkan pelanggan tentang waktu tutup tempahan hujung minggu."),
    t("Share the packing process without showing customer details.", "Kongsi proses pembungkusan tanpa memaparkan butiran pelanggan."),
    t("Thank the community and ask for next week’s flavour ideas.", "Ucapkan terima kasih dan minta idea perisa minggu hadapan."),
  ];
  const channels = [t("Story", "Cerita"),t("Short video","Video pendek"),t("Photo", "Foto")];
  const states = [t("Draft","Draf"), t("Ready","Sedia"), t("Published","Diterbitkan")];
  return {
    title: t("Seven days of kuih", "Tujuh hari bersama kuih"),
    label: t("Kedai Seri · Content planner", "Kedai Seri · Perancang kandungan"),
    intro: t("Plan a week of posts for the weekend box. Updating a status here only changes the plan.", "Rancang hantaran seminggu untuk kotak hujung minggu. Perubahan status hanya dikemas kini dalam rancangan ini."),
    body: `  <div class="stack">
    <div class="bar split">
      <strong id="count" role="status"></strong>
      <button aria-pressed="false" id="filter">${t("Drafts only", "Draf sahaja")}</button>
    </div>
    <div id="week">
${days.map((day,i) => `      <button data-day="${i}" aria-pressed="${i===0}">${day}<span>${i+1}</span></button>`).join("\n")}
    </div>
    <p id="empty" hidden>${t("No drafts left. Turn off the filter to review all seven days.", "Tiada draf lagi. Matikan penapis untuk menyemak semua tujuh hari.")}</p>
${posts.map((post,i) => `    <article class="panel stack"${i ? " hidden" : ""}>
      <h2>${days[i]} · ${t("Day", "Hari")} ${i+1}</h2>
      <div class="grid">
        <label>${t("Format", "Format")}<select class="format">${channels.map((ch,j) => `<option${i%3===j ? " selected":""}>${ch}</option>`).join("")}</select></label>
        <label>Status<select class="state">${states.map(s=>`<option>${s}</option>`).join("")}</select></label>
      </div>
      <label>${t("Caption or storyboard", "Kapsyen atau papan cerita")}<textarea maxlength="1200" rows="4">${post}</textarea></label>
    </article>`).join("\n")}
    <button class="primary" id="next">${t("Next day", "Hari seterusnya")} →</button>
  </div>`,
    css: `
#week { display: grid; grid-template-columns: repeat(7,1fr); gap: 8px; }
#week button { padding: 10px 3px; font-size: .82rem; border-bottom-width: 4px; }
#week button span { display: block; font-size: 1.45rem; margin-top: 4px; }
#week button[data-state="1"] { border-bottom-color: #efae2e; }
#week button[data-state="2"] { border-bottom-color: #49cbb0; }
#next { justify-self: end; }
@media (max-width: 400px) { #week { grid-template-columns: repeat(4,1fr); } }
`,
    script: `
const days = all("[data-day]");
const posts = all("article");
let active = 0, drafts = false;
function show(day) {
  let published = 0;
  days.forEach((button,i) => {
    const status = posts[i].querySelector(".state");
    button.dataset.state = status.selectedIndex;
    button.title = status.value;
    button.hidden = drafts && status.selectedIndex !== 0;
    if (status.selectedIndex === 2) published++;
  });
  active = days[day] && !days[day].hidden ? day : days.findIndex(button => !button.hidden);
  days.forEach((button,i) => {
    button.setAttribute("aria-pressed", String(i === active));
    posts[i].hidden = i !== active;
  });
  one("#empty").hidden = active !== -1;
  one("#next").disabled = days.filter(day => !day.hidden).length < 2;
  one("#count").textContent = "${t("Published", "Diterbitkan")} " + published + " / " + posts.length;
}
days.forEach((button,i) => button.onclick = () => show(i));
for (const status of all(".state")) status.onchange = () => show(active);
one("#filter").onclick = event => {
  drafts = !drafts;
  event.currentTarget.setAttribute("aria-pressed", String(drafts));
  show(active);
};
one("#next").onclick = () => {
  for (let step = 1; step <= days.length; step++) {
    const day = (active + step) % days.length;
    if (!days[day].hidden) return show(day);
  }
};
show(0);
`,
  };
}
