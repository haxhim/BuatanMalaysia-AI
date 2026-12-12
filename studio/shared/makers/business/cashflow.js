export function cashflow(t) {
  const title = t("Cash flow forecast", "Ramalan aliran tunai");
  const income = t("Income","Hasil");
  const costs = t("Expenses","Belanja");
  const balance = t("Closing balance","Baki akhir");
  const months = t(["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],["Jan","Feb","Mac","Apr","Mei","Jun","Jul","Ogo","Sep","Okt","Nov","Dis"]);
  return {
    title,
    body: `
<header>
  <div class="row"><svg width="45" viewBox="0 0 60 40" aria-hidden="true"><path d="M0 28Q10 0 28 18T60 8M0 38Q10 10 28 28T60 18" stroke="#75e9c5" stroke-width="5" fill="none"/></svg>
    <span class="kicker">Arus / ${t("Six months","Enam bulan")}</span>
  </div><h1>${title}</h1>
</header>
<div class="layout">
<section class="box stack">
  <label>${t("First month","Bulan pertama")}<select id="first">${months.map((m,i)=>`<option value="${i}">${m}</option>`).join("")}</select></label>
  <label>${t("First year","Tahun mula")}<input id="year" inputmode="numeric" maxlength="4"></label>
  <label>${t("Opening balance (RM)","Baki awal (RM)")}<input id="opening" value="4500.00" inputmode="decimal"></label>
  <hr>
  <h2>${t("Test a scenario","Uji senario")}</h2>
  <label>${income}<output id="incomeShift"></output><input type="range" id="income" min="-50" max="50" value="0"></label>
  <label>${costs}<output id="costShift"></output><input type="range" id="cost" min="-50" max="50" value="0"></label>
  <button id="reset">${t("Reset percentages","Set semula peratus")}</button>
  <small class="muted">${t("Changes apply to every month. Base inputs stay unchanged.","Perubahan terpakai untuk setiap bulan. Nilai asas kekal.")}</small>
</section>
<div class="stack">
  <section class="box forecast">
    <div class="row between">
      <div><small>${balance}</small><strong id="closing" aria-live="polite"></strong></div>
      <div><small>${t("Lowest balance","Baki terendah")}</small><strong id="lowest"></strong></div>
    </div>
    <svg viewBox="0 0 600 190" role="img" aria-label="${t("Monthly closing balances","Baki akhir bulanan")}">
      <defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#65edbf" stop-opacity=".34"/><stop offset="1" stop-color="#65edbf" stop-opacity=".01"/></linearGradient></defs>
      <path d="M0 15H600M0 95H600M0 175H600" stroke="#ffffff25" fill="none"/>
      <g id="chart"></g>
    </svg>
    <div id="ticks"></div>
    <p role="alert" id="error"></p>
  </section>
  <section class="box stack">
    <div class="row between"><h2>${t("Monthly inputs","Input bulanan")}</h2><span class="muted">MYR</span></div>
    <div class="table headings"><span>${t("Month","Bulan")}</span><span>${income}</span><span>${costs}</span><span>${balance}</span></div>
    <div id="rows"></div>
    <small class="muted">${t("Closing balance = previous balance + adjusted income − adjusted expenses.", "Baki akhir = baki terdahulu + hasil terlaras − belanja terlaras.")}</small>
  </section>
</div>
</div>`,
    css: `
:root{--ink:#eff9f8;--paper:#081d23;--card:#102c31;--action:#75e9c5;--muted:#a1bec0;--line:#2e5057;--err:#ffb89e;color-scheme:dark}
main{max-width:1260px}
header{margin-bottom:26px}
h1{margin-top:14px;letter-spacing:-.06em}
.layout{display:grid;grid-template-columns:minmax(235px,1fr) 2.7fr;align-items:start;gap:18px}
hr{border:0;border-bottom:1px solid var(--line);width:100%}
label{grid-template-columns:1fr auto}
input,select{grid-column:1/-1;background:#091f24;padding:9px;font-size:.95rem}
input[type=range]{accent-color:var(--action);padding:0;min-height:22px}
output,.kicker,button{color:var(--action)}
.forecast{background:linear-gradient(136deg,#124e49,#16343c)}
.forecast strong{display:block;font-size:clamp(1.1rem,2vw,1.6rem);letter-spacing:-.04em}
.forecast .row div:first-child strong{color:var(--action);font-size:clamp(1.5rem,3vw,2.25rem)}
.forecast svg{width:100%;margin:16px 0}
#ticks{display:grid;grid-template-columns:repeat(6,1fr);text-align:center;font-size:.8rem}
.table{display:grid;grid-template-columns:.82fr 1fr 1fr 1.25fr;align-items:center;gap:10px}
.table label span{display:none}
.table label{display:block}
.table b{text-align:right;color:var(--action)}
.table b.negative,.forecast strong.negative{color:var(--err)!important}
.headings{font-size:.82rem;color:var(--muted)}.headings span:last-child{text-align:right}
#rows .table{border-top:1px solid var(--line);padding:11px 0}
@media(max-width:830px){.layout{grid-template-columns:1fr}}
@media(max-width:620px){.table{grid-template-columns:1fr 1fr}.headings{display:none}.table label span{display:block;margin-bottom:4px}.table b{grid-column:2;grid-row:1}.table input{width:100%}}`,
    script: `
const months = ${JSON.stringify(months)};
const today = localDay();
$("first").value = Number(today.slice(5, 7)) - 1;
$("year").value = today.slice(0, 4);
const entries = [[3200,2500],[4100,3500],[2900,3700],[4300,3000],[5500,3350],[6200,3800]];
const fields = entries.map(([income, cost]) => {
  const row = el("div",null,"table");
  const label = el("span");
  row.append(label);
  function input(name, n) {
    const wrap = el("label");
    const edit = el("input");
    edit.inputMode = "decimal";
    edit.value = n;
    edit.maxLength = 11;
    wrap.append(el("span",name),edit);
    row.append(wrap);
    return edit;
  }
  const sales = input("${income}",income);
  const spending = input("${costs}",cost);
  const end = el("b");
  row.append(end);
  $("rows").append(row);
  return {label,sales,spending,end};
});

function plot(values) {
  function shape(tag, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,v] of Object.entries(attrs)) node.setAttribute(key, v);
    $("chart").append(node);
    return node;
  }
  const low = Math.min(0,...values);
  const high = Math.max(0,...values);
  const y = v => 175 - 160 * (v-low) / (high-low || 1);
  const points = values.map((v,i) => (50 + 100*i) + "," + y(v)).join(" ");
  shape("polygon",{points:"50,175 " + points + " 550,175",fill:"url(#wash)"});
  shape("line",{x1:0,x2:600,y1:y(0),y2:y(0),stroke:"#93aeb0","stroke-dasharray":"6 5"});
  shape("polyline",{points,fill:"none",stroke:"#75e9c5","stroke-width":4,"stroke-linejoin":"round"});
  values.forEach((v,i) => {
    const dot = shape("circle",{cx:50+100*i,cy:y(v),r:7,fill:v<0?"#ffac81":"#75e9c5",stroke:"#102c31","stroke-width":2});
    const title = document.createElementNS(dot.namespaceURI,"title");
    title.textContent = fields[i].label.textContent + " · " + rm(v);
    dot.append(title);
  });
}
function update() {
  const year = Number($("year").value);
  const validYear = /^[0-9]{4}$/.test($("year").value) && year >= 1900 && year < 9999;
  const income = Number($("income").value);
  const cost = Number($("cost").value);
  $("incomeShift").textContent = income + "%";
  $("costShift").textContent = cost + "%";
  let balance = inSen($("opening").value);
  const values = [];
  $("ticks").replaceChildren();
  $("chart").replaceChildren();
  fields.forEach(({label,sales,spending,end}, i) => {
    const n = Number($("first").value) + i;
    const month = months[n%12];
    label.textContent = month + " " + (validYear ? year + Math.floor(n/12) : "—");
    $("ticks").append(el("span",month));
    sales.setAttribute("aria-label","${income} " + label.textContent);
    spending.setAttribute("aria-label","${costs} " + label.textContent);
    const plus = inSen(sales.value);
    const minus = inSen(spending.value);
    if (balance === null || !validYear || plus === null || minus === null) balance = null;
    else balance += Math.round(plus * (100+income) / 100) - Math.round(minus * (100+cost) / 100);
    end.textContent = balance === null ? "—" : rm(balance);
    end.classList.toggle("negative",balance < 0);
    values.push(balance);
  });
  $("error").textContent = balance === null ? "${t("Use a year from 1900 to 9998 and non-negative RM values up to two decimals.","Gunakan tahun 1900 hingga 9998 dan nilai RM sifar atau positif sehingga dua tempat perpuluhan.")}" : "";
  if (balance !== null) plot(values);
  for (const [id,amount] of [["closing",balance],["lowest",Math.min(...values)]]) {
    $(id).textContent = balance === null ? "—" : rm(amount);
    $(id).classList.toggle("negative",balance !== null && amount < 0);
  }
}
document.addEventListener("input",update);
$("reset").onclick = () => {
  $("income").value = $("cost").value = "0";
  update();
};
update();`,
  };
}
