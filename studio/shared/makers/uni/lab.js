export function lab(t) {
  const title = t("Experiment analyser","Analisis ujikaji");
  const values = "18.2  18.8  19.5  20.1  20.6  21.8\n22.4  22.2  21.4  20.5  19.9  19.4";
  return { title, body: `
<header class="row split">
  <div><div class="kicker">∆ &nbsp;${t("Quantitative methods","Kaedah kuantitatif")}</div>
    <h1>${title}</h1></div>
  <svg viewBox="0 0 100 75" width="94" aria-hidden="true" fill="none" stroke="#60eddb" stroke-width="3" stroke-linejoin="round">
    <path d="M18 5h25m-20 0v22L5 60q-5 9 7 9h39q9 0 5-9L38 27V5M65 15h28m-23 0v44a9 9 0 0 0 18 0V15"/>
    <path d="M14 51q11-9 34 0L55 64H8Z M74 32h10v27q-5 10-10 0z" fill="#38d6c0"/>
    <circle cx="30" cy="39" r="3"/><circle cx="53" cy="18" r="4" stroke="#ffc963"/>
  </svg>
</header>
<div class="workspace">
  <aside class="card stack">
    <h2>${t("Readings","Bacaan")}</h2>
    <label>${t("Variable","Pemboleh ubah")}<input id="variable" maxlength="70" value="${t("Water temperature","Suhu air")}"></label>
    <label>${t("Unit","Unit")}<input id="unit" maxlength="15" value="°C"></label>
    <label>${t("Data in trial order","Data mengikut turutan ujian")}<textarea id="values" rows="6" maxlength="3000" spellcheck="false">${values}</textarea></label>
    <small>${t("Enter 2–120 values. Separate with spaces, commas or new lines. Use a decimal point.","Masukkan 2–120 nilai. Asingkan dengan ruang, koma atau baris baharu. Gunakan titik perpuluhan.")}</small>
    <p id="error" role="alert" class="error"></p>
    <div class="row split"><button id="example">${t("Load example","Muat contoh")}</button><button id="clear" class="quiet">${t("Clear","Kosongkan")}</button></div>
  </aside>
  <section class="stack" id="analysis">
    <figure class="card stack">
      <div class="row split"><h2 id="caption"></h2>
        <div class="row"><button id="line" aria-pressed="true">${t("Line","Garis")}</button>
          <button id="bars" aria-pressed="false">${t("Bars","Bar")}</button></div></div>
      <svg id="chart" viewBox="0 0 560 275" role="img"></svg>
      <figcaption class="row split"><span id="mean"></span><output id="point" for="index"></output></figcaption>
      <input id="index" aria-label="${t("Inspect reading","Periksa bacaan")}" type="range" min="1" value="4">
    </figure>
    <section id="metrics" class="grid" aria-label="${t("Descriptive statistics","Statistik deskriptif")}"></section>
    <small>${t("Sample standard deviation uses n − 1. The graph follows the order of entry.","Sisihan piawai sampel menggunakan n − 1. Graf mengikut susunan input.")}</small>
  </section>
</div>`,
    css: `
:root { color-scheme:dark; --ink:#ecf7ff; --paper:#091521; --surface:#102334; --muted:#a6bcd2; --accent:#56e5cd; --line:#2a4258; --radius:13px }
body { background:radial-gradient(ellipse at 76% 8%,#11425270,transparent 55%),var(--paper) }
header { padding:8px 0 26px; flex-wrap:nowrap!important }
header svg { width:15%; max-width:100px }
h1 { font-size:clamp(1.9rem,4.5vw,3.35rem); margin-top:9px }
.kicker,#point { color:var(--accent) }
.workspace { display:grid; gap:18px; grid-template-columns:minmax(240px,.85fr) minmax(0,2fr); align-items:start }
#values,input { font:15px/1.65 var(--mono); background:#0a1927 }
button[aria-pressed=true] { color:#053635 }
#chart { width:100%; background:#0a1927; border-radius:10px; font:13px var(--mono) }
#metrics { grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px }
#metrics div { padding:14px; background:var(--surface); border:1px solid var(--line); border-radius:10px; display:grid; gap:7px }
#metrics b { font:600 clamp(18px,2.7vw,26px) var(--mono); letter-spacing:-.06em }
#metrics div:first-child b,#mean { color:#ffce78 }
#mean:before { content:""; display:inline-block; width:21px; margin:0 6px 4px 0; border-top:2px dashed }
figcaption { font:13px/1.35 var(--mono) }
.error { color:#ffab96 }
@media(max-width:765px){
  .workspace { grid-template-columns:100% }
  #values { min-height:90px; height:100px }
  aside.stack { gap:11px }
}
@media(max-width:460px){ #metrics { grid-template-columns:repeat(2,minmax(0,1fr)) } }
`,
    script: String.raw`
const defaults = ["variable","unit","values"].map(id => $("#" + id).value);
const chart = $("#chart");
const fmt = number => new Intl.NumberFormat("${t("en-MY","ms-MY")}", {maximumFractionDigits:4}).format(number);
let bars = false;
let values = [];
let mean = 0;
function shape(tag, attributes, text) {
  const element = document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
  if (text != null) element.textContent = text;
  chart.append(element);
}
function plot() {
  if (!values.length) return;
  const index = Number($("#index").value) - 1;
  const unit = $("#unit").value.trim();
  const variable = $("#variable").value.trim() || "${t("Readings","Bacaan")}";
  $("#caption").textContent = variable + (unit ? " (" + unit + ")" : "");
  $("#point").textContent = "#" + (index+1) + "  " + fmt(values[index]) + " " + unit;
  $("#mean").textContent = "${t("Mean","Min aritmetik")} " + fmt(mean);
  chart.replaceChildren();
  const narrow = chart.clientWidth < 400;
  const width = narrow ? 345 : 560;
  const left = narrow ? 76 : 100;
  chart.setAttribute("viewBox","0 0 " + width + " 275");
  chart.setAttribute("aria-label", $("#caption").textContent + " · " + values.join(", "));
  const min = Math.min(...values), max = Math.max(...values);
  const pad = (max-min || Math.abs(max) || 1) * .1;
  const low = bars ? Math.min(min-pad,0) : min-pad;
  const high = bars ? Math.max(max+pad,0) : max+pad;
  const step = (width-left-12)/values.length;
  const x = i => left+(i+.5)*step;
  const y = v => 236-212*(v-low)/(high-low);
  for (let i=0;i<=4;i++) {
    const value = low + (high-low)*i/4;
    shape("line",{x1:left,x2:width-10,y1:y(value),y2:y(value),stroke:"#254256"});
    const label = fmt(value);
    shape("text",{x:left-8,y:y(value)+4,"text-anchor":"end",fill:"#afc7da"},label.length>9?value.toExponential(2):label);
  }
  if (bars) {
    shape("line",{x1:left,x2:width-10,y1:y(0),y2:y(0),stroke:"#839bac"});
    values.forEach((value,i) => shape("rect",{x:x(i)-step*.35,y:Math.min(y(value),y(0)),width:step*.7,
      height:Math.max(1,Math.abs(y(value)-y(0))),rx:2,fill:i===index?"#e4ffff":"#3fbaa8"}));
  } else {
    const points = values.map((value,i) => x(i)+","+y(value)).join(" ");
    shape("polyline",{points,fill:"none",stroke:"#58edd7","stroke-width":3,"stroke-linejoin":"round"});
    if (values.length<32) values.forEach((value,i) => shape("circle",{cx:x(i),cy:y(value),r:3,fill:"#63efdc"}));
  }
  shape("line",{x1:left,x2:width-10,y1:y(mean),y2:y(mean),stroke:"#ffce78","stroke-dasharray":"6 5","stroke-width":2});
  shape("line",{x1:x(index),x2:x(index),y1:14,y2:238,stroke:"#aed6f2","stroke-dasharray":"2 4"});
  shape("circle",{cx:x(index),cy:y(values[index]),r:6,fill:"#102334",stroke:"#b1fff6","stroke-width":3});
  for (let i=0;i<values.length;i+=Math.ceil(values.length/(narrow?6:10))) {
    shape("text",{x:x(i),y:259,"text-anchor":"middle",fill:"#afc7da"},i+1);
  }
}
function analyse() {
  const tokens = $("#values").value.split(/[\s,;]+/).filter(Boolean);
  const invalid = tokens.find(v => !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v) || !Number.isFinite(Number(v)) || Math.abs(Number(v)) > 1e9);
  const message = invalid ? "${t("Use numbers from −10⁹ to 10⁹. Check","Gunakan nombor dari −10⁹ hingga 10⁹. Semak")} “" + invalid + "”" :
    tokens.length<2 || tokens.length>120 ? "${t("Enter 2–120 readings.","Masukkan 2–120 bacaan.")}" : "";
  $("#error").textContent = message;
  $("#analysis").hidden = Boolean(message);
  values = [];
  if (message) return;
  values = tokens.map(Number);
  const sorted = [...values].sort((a,b) => a-b);
  const n = values.length, mid = Math.floor(n/2);
  mean = values.reduce((sum,v) => sum+v,0)/n;
  const median = n%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2;
  const sd = Math.sqrt(values.reduce((sum,v) => sum+(v-mean)**2,0)/(n-1));
  const stats = [["${t("Mean","Min aritmetik")}",mean],["Median",median],["${t("Sample SD","Sisihan piawai sampel")}",sd],
    ["Minimum",sorted[0]],["${t("Maximum","Maksimum")}",sorted[n-1]],["${t("Range","Julat")}",sorted[n-1]-sorted[0]]];
  $("#metrics").replaceChildren(...stats.map(([label,value]) => el("div",{},el("small",{},label),el("b",{},fmt(value)))));
  $("#index").max = n;
  plot();
}
for (const id of ["variable","unit","index"]) $("#" + id).addEventListener("input",plot);
$("#values").addEventListener("input",analyse);
$("#clear").addEventListener("click",() => { $("#values").value=""; analyse(); $("#values").focus(); });
$("#example").addEventListener("click",() => {
  ["variable","unit","values"].forEach((id,i) => $("#" + id).value = defaults[i]);
  analyse();
});
for (const id of ["line","bars"]) $("#" + id).addEventListener("click",() => {
  bars = id === "bars";
  $("#line").setAttribute("aria-pressed",String(!bars));
  $("#bars").setAttribute("aria-pressed",String(bars));
  plot();
});
window.addEventListener("resize",plot);
analyse();
` };
}
