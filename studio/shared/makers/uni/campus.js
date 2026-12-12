export function campus(t) {
  const title = t("Campus living costs","Kos hidup di kampus");
  return { title, body: `
<header class="row split">
  <div><div class="kicker">${t("Student budget","Bajet pelajar")} &nbsp; / &nbsp; RM</div>
    <h1>${title}</h1></div>
  <svg width="162" viewBox="0 0 172 93" fill="none" aria-hidden="true" stroke="#173d39" stroke-width="2.5" stroke-linejoin="round">
    <rect x="15" y="19" width="105" height="65" rx="13" fill="#ff9773"/>
    <path d="M26 33 95 4l10 32M21 33h96a8 8 0 0 1 8 8v36a9 9 0 0 1-9 9H25Q8 86 11 68V30q3 3 10 3Z" fill="#ffce6c"/>
    <path d="M127 48H93a9 9 0 0 0 0 18h34Z" fill="#fdf8eb"/><circle cx="96" cy="57" r="3" fill="#173d39"/>
    <circle cx="133" cy="25" r="17" fill="#f5ce6c"/><path d="M136 17q-14-3-5 7t-3 8m4-19v25M24 75h36" stroke-linecap="round"/>
    <path d="m153 54 3 10 11 4-11 4-3 10-4-10-11-4 11-4Z" fill="#86d5b0"/>
  </svg>
</header>
<div class="duo">
  <section class="stack">
    <div class="card balance stack">
      <div class="kicker" id="balance-label"></div>
      <output id="balance" aria-live="polite"></output>
      <div class="row split"><span>${t("Monthly spending","Belanja bulanan")}</span><strong id="total"></strong></div>
      <div id="breakdown"></div>
      <p id="comparison"></p>
      <div class="row"><button id="pin">${t("Keep for comparison","Tetapkan untuk perbandingan")}</button>
        <button id="release" hidden>${t("Clear comparison","Buang perbandingan")}</button></div>
    </div>
    <div class="card stack" id="recap"><h2>${t("Where it goes","Pecahan perbelanjaan")}</h2><div id="legend"></div></div>
  </section>
  <section class="stack">
    <div class="card stack settings">
      <h2>${t("Simulate a month","Simulasi sebulan")}</h2>
      <div class="grid">
        <label>${t("Available funds (RM)","Wang tersedia (RM)")}<input type="number" step=".01" min="0" max="1000000" id="income" value="1450" required></label>
        <label>${t("Days this month","Hari bulan ini")}<select id="days"><option>28</option><option>29</option><option selected>30</option><option>31</option></select></label>
      </div>
      <label class="food"><span class="row split">${t("Meals per day","Kos makan sehari")}<output id="food-cost" for="food"></output></span>
        <input type="range" min="0" max="100" step=".5" value="18" id="food"></label>
    </div>
    <div class="card stack">
      <h2>${t("Monthly expenses","Kos bulanan")}</h2>
      <p class="muted">${t("Adjust the labels and amounts in RM.","Ubah label dan amaun dalam RM.")}</p>
      <div id="expenses" class="stack"></div>
      <p class="error" id="error" role="alert"></p>
      <button id="add" class="primary">＋ ${t("Add expense","Tambah kos")}</button>
    </div>
  </section>
</div>`,
    css: `
:root { --ink:#173d39; --paper:#faf7ed; --accent:#0d645c; --line:#dddcca; --surface:#fffefa; --radius:22px }
header { margin-bottom:24px; flex-wrap:nowrap!important }
header svg { width:20%; max-width:158px }
h1 { font-family:var(--serif); font-weight:500; margin-top:5px }
header .kicker { color:#a33e24 }
.duo { grid-template-columns:minmax(0,.96fr) minmax(0,1.04fr) }
.balance { position:relative; overflow:hidden; background:#123f39; color:#fffaf0; border-color:#153732; gap:18px }
.balance .kicker { color:#b9edd5 }
#balance { font-weight:750; font-size:clamp(1.65rem,4.1vw,3rem); letter-spacing:-.06em; line-height:1.1 }
#balance.negative { color:#ffbda4 }
#total { color:#ffdb89 }
#breakdown { border-radius:9px; height:22px; display:flex; gap:0; overflow:hidden; background:#315952 }
#comparison { padding:11px 0; border-block:1px dashed #82a99b; font-size:14px }
.balance button { background:#edfbdd; color:var(--ink); border:0 }
#release { background:#29655a; color:#fff }
#legend .row { padding:11px 0; border-bottom:1px dashed var(--line) }
#legend .row:last-child { border:0 }
#legend i { display:block; width:13px; height:13px; border-radius:50%; flex:none }
#legend span { flex:1; font-size:14px }
#legend b { font:600 14px var(--mono) }
.food { background:#fff3da; padding:14px; border-radius:14px }
#food-cost { font:700 17px var(--mono); color:#913919 }
.expense { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(80px,1fr) 34px; gap:8px }
.expense button { font-size:20px; padding:0; color:#a33e24 }
.expense input { padding:8px; font-size:15px }
@media(max-width:740px){ .duo { grid-template-columns:100% } .duo>section { display:contents } #recap { order:1 } }
@media(max-width:370px){ .expense { grid-template-columns:minmax(0,1fr) 34px } .expense input:first-child { grid-column:1/-1 } }
`,
    script: `
// All totals use integer sen, including the saved comparison.
const money = cents => "RM " + (cents/100).toLocaleString("en-MY",{minimumFractionDigits:2,maximumFractionDigits:2});
const colours = ["#f49b74","#6ecfb3","#ffcf63","#96aae9","#c698dd","#bea073","#7cbfd6"];
const rows = [
  ["${t("Rent","Sewa")}",420], ["${t("Transport","Pengangkutan")}",95],
  ["${t("Internet","Internet")}",49.90], ["${t("Study materials","Bahan belajar")}",75]
];
let baseline = null;
let current;
function addExpense(label,value) {
  const name = el("input",{value:label, maxlength:45, "aria-label":"${t("Expense name","Nama kos")}"});
  const amount = el("input",{type:"number",value,min:0,max:1000000,step:".01",required:"","aria-label":"${t("Monthly amount in RM","Amaun bulanan dalam RM")}"});
  const remove = action("×",() => { row.remove(); calculate(); });
  remove.setAttribute("aria-label","${t("Remove expense","Buang kos")}");
  const row = el("div",{class:"expense"},name,amount,remove);
  $("#expenses").append(row);
  return name;
}
function calculate() {
  const dayCount = Number($("#days").value);
  const daily = Math.round($("#food").valueAsNumber * 100);
  $("#food-cost").textContent = money(daily);
  const entries = [["${t("Meals","Makanan")}",daily*dayCount]];
  const rows = Array.from($("#expenses").children);
  $("#add").disabled = rows.length >= 20;
  $("#legend").replaceChildren();
  $("#breakdown").replaceChildren();
  const invalid = document.querySelector("input:invalid");
  $("#pin").disabled = Boolean(invalid);
  $("#error").textContent = invalid ? "${t("Use amounts from RM 0 to RM 1,000,000 with up to two decimal places.","Masukkan RM 0 hingga RM 1,000,000 dengan maksimum dua tempat perpuluhan.")}" : "";
  if (invalid) {
    $("#balance-label").textContent = "${t("Check the amounts","Semak amaun")}";
    $("#balance").textContent = $("#total").textContent = "—";
    $("#comparison").textContent = $("#error").textContent;
    return;
  }
  rows.forEach((row,i) => {
    const [name,amount] = row.querySelectorAll("input");
    entries.push([name.value.trim() || "${t("Expense","Kos")} "+(i+1),Math.round(amount.valueAsNumber*100)]);
  });
  const total = entries.reduce((sum,item) => sum+item[1],0);
  const income = Math.round($("#income").valueAsNumber*100);
  current = {total,balance:income-total};
  $("#balance-label").textContent = current.balance<0 ? "${t("Monthly shortfall","Kekurangan bulanan")}" : "${t("Monthly balance","Baki bulanan")}";
  $("#balance").textContent = money(Math.abs(current.balance));
  $("#balance").classList.toggle("negative",current.balance<0);
  $("#total").textContent = money(total);
  entries.forEach(([label,cents],i) => {
    const percent = total ? cents/total*100 : 0;
    const segment = el("span");
    segment.style.width = percent+"%";
    segment.style.background = colours[i%colours.length];
    segment.title = label+" · "+money(cents);
    $("#breakdown").append(segment);
    const key = el("i");
    key.style.background = segment.style.background;
    $("#legend").append(el("div",{class:"row"},key,el("span",{},label+" · "+Math.round(percent)+"%"),el("b",{},money(cents))));
  });
  $("#release").hidden = !baseline;
  const change = value => (value>0?"+":value<0?"−":"")+money(Math.abs(value));
  $("#comparison").textContent = baseline
    ? "${t("Change in spending","Perubahan belanja")} " + change(total-baseline.total) + " · ${t("Balance","Baki")} " + change(current.balance-baseline.balance)
    : "${t("Keep these totals, then change an amount to compare two months.","Tetapkan jumlah ini, kemudian ubah amaun untuk membandingkan dua bulan.")}";
}
rows.forEach(([label,value]) => addExpense(label,value));
$("main").addEventListener("input",calculate);
$("#add").addEventListener("click",() => { addExpense("",0).focus(); calculate(); });
$("#pin").addEventListener("click",() => { baseline = current; calculate(); });
$("#release").addEventListener("click",() => { baseline = null; calculate(); });
calculate();
` };
}
