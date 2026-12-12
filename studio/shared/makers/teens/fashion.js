export function fashion(t) {
  const colors = [
    ["#0b5547","#dfff65","#f2f3da"],["#203580","#ff874b","#fff0e7"],
    ["#782047","#ffaecc","#ffe8a4"],["#24242b","#75f7ea","#ffffff"],
    ["#fbce42","#ed591d","#261e33"],
  ];
  const names = [t("Forest","Rimba"),t("Cobalt","Kobalt"),t("Berry","Beri"),t("Graphite","Grafit"),t("Mango","Mangga")];
  const marks = [t("Bolt","Kilat"),t("Peak","Puncak"),t("Orbit","Orbit")];
  const prints = [t("Sash","Selempang"),t("Stripes","Jalur"),t("Chevrons","Pangkat"),t("Plain","Polos")];
  const emblem = [
    "M3 -19L-12 3H-2L-7 19L14 -6H4Z",
    "M-18 11L-5 -14L2 -2L7 -10L19 11H9L-5 -2L-10 11Z",
    "M0 -19Q0 0 19 0Q0 0 0 19Q0 0 -19 0Q0 0 0 -19",
  ];
  const options = items => items.map((s,i)=>`<option value="${i}">${s}</option>`).join("");
  return {
    title: t("Skuad · Club kit designer","Skuad · Pereka jersi kelab"),
    body: `<header class="row split"><h1>SKUAD<span>✳</span></h1><b class="mono">${t("Club kit studio","Studio jersi kelab")} / 01</b></header>
<section>
  <div class="studio">
    <div class="row split"><span class="mono" id="code"></span><button id="turn">↻ ${t("Show back","Lihat belakang")}</button></div>
    <svg id="shirt" viewBox="0 0 520 520" role="img" aria-label="${t("Jersey preview","Pratonton jersi")}">
      <defs>
        <path id="shape" d="M198 50Q258 77 322 50L420 86L503 206L423 257L386 211L397 478Q263 498 123 478L134 211L97 257L17 206L100 86Z"/>
        <clipPath id="cut"><use href="#shape"/></clipPath>
        <linearGradient id="fold"><stop stop-opacity=".1"/><stop offset=".24" stop-opacity=".04"/><stop offset=".28" stop-opacity=".3"/><stop offset=".4" stop-color="#fff" stop-opacity=".09"/><stop offset=".68" stop-opacity=".015"/><stop offset=".73" stop-opacity=".26"/><stop offset=".83" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-opacity=".23"/></linearGradient>
        <pattern id="knit" width="5" height="6" patternUnits="userSpaceOnUse"><path d="M0 0L2 3L4 0" fill="none" stroke="#fff" stroke-opacity=".12"/></pattern>
      </defs>
      <g clip-path="url(#cut)">
        <use href="#shape" fill="var(--cloth)"/>
        <g fill="none" stroke="var(--trim)" opacity=".48">
          <path id="p0" d="M100 80L440 440M80 116L420 476" stroke-width="33"/>
          <path id="p1" d="M154 60V500M207 60V500M260 60V500M313 60V500M366 60V500" stroke-width="22"/>
          <path id="p2" d="M120 90L260 155L400 90M120 135L260 200L400 135M120 390L260 455L400 390" stroke-width="20"/>
        </g>
        <path d="M112 78Q183 200 112 428L-30 255L5 67ZM408 78Q337 200 408 428L550 255L515 67Z" fill="var(--cloth)"/>
        <path d="M11 194L111 257M410 257L509 194M71 93L205 44M315 44L449 93" stroke="var(--trim)" stroke-width="21"/>
        <path d="M119 87Q180 184 113 302M401 87Q340 184 407 302M118 462Q260 482 402 462" fill="none" stroke="var(--letter)" opacity=".5" stroke-width="2"/>
        <rect width="520" height="520" fill="url(#knit)"/>
        <rect width="520" height="520" fill="url(#fold)"/>
        <path d="M196 39Q260 160 324 39Z" fill="#202324" stroke="var(--trim)" stroke-width="14"/>
      </g>
      <g fill="var(--letter)" font-weight="900" font-family="Arial Black,Arial,sans-serif" text-anchor="middle">
        <g id="front">
          <path d="M298 135L325 128L352 135V165Q350 181 325 193Q300 181 298 165Z" fill="var(--letter)" stroke="var(--cloth)" stroke-width="4"/>
          <path id="badge" transform="translate(325 158)" fill="var(--cloth)"/>
          <path d="M174 165L197 143H206L183 165ZM189 165L212 143H221L198 165Z"/>
          <text id="clubName" x="260" y="263" font-size="56" lengthAdjust="spacingAndGlyphs" paint-order="stroke" stroke="var(--cloth)" stroke-width="4"/>
          <text id="tagline" x="260" y="296" font-size="18" letter-spacing="2" lengthAdjust="spacingAndGlyphs" paint-order="stroke" stroke="var(--cloth)" stroke-width="3"/>
        </g>
        <g id="back">
          <text id="squad" x="260" y="175" font-size="35" lengthAdjust="spacingAndGlyphs" paint-order="stroke" stroke="var(--cloth)" stroke-width="3"/>
          <text id="digits" x="260" y="368" font-size="204" paint-order="stroke" stroke="var(--cloth)" stroke-width="8" letter-spacing="-8"/>
        </g>
      </g>
    </svg>
    <div class="row split"><span id="side" class="mono"></span><button id="mix">⤨ ${t("Remix colours","Tukar padanan")}</button></div>
  </div>
  <aside class="stack">
    <h2>${t("Make it yours","Gaya kelab anda")}</h2>
    <strong>${t("Colourways","Pilihan warna")}</strong>
    <div class="swatches">${colors.map(([a,b],i)=>`<button style="background:linear-gradient(124deg,${a} 60%,${b} 60%)" title="${names[i]}" aria-label="${names[i]}"></button>`).join("")}</div>
    <div class="row"><label class="grow">${t("Fabric","Kain")}<input type="color" id="base"></label>
    <label class="grow">${t("Trim","Kemas tepi")}<input type="color" id="accent"></label>
    <label class="grow">${t("Letters","Huruf")}<input type="color" id="ink"></label></div>
    <div class="row"><label class="grow">${t("Print","Corak")}<select id="print">${options(prints)}</select></label>
    <label class="grow">${t("Badge","Lencana")}<select id="mark">${options(marks)}</select></label></div>
    <div class="row"><label class="grow">${t("Club name","Nama kelab")}<input id="club" value="RIMBA" maxlength="18"></label>
    <label>${t("Number","Nombor")}<input id="num" maxlength="2" inputmode="numeric" value="07"></label></div>
    <label>Slogan<input id="slogan" value="${t("Move as one","Gerak bersama")}" maxlength="30"></label>
    <button id="keep">＋ ${t("Pin to collection","Simpan dalam koleksi")}</button>
  </aside>
</section>
<div class="row split collection"><h2>${t("Your collection","Koleksi anda")}</h2><output id="count"></output></div>
<p>${t("Compare up to six kits in this session. Pick a design to edit it again.","Bandingkan enam jersi dalam sesi ini. Pilih rekaan untuk disunting semula.")}</p>
<div id="collection"></div>`,
    css: `:root{--bg:#f6f5ec;--ink:#16352e;--line:#c2cbbf;--accent:#075548}
header{margin-bottom:20px}
h1{font:italic 1000 clamp(38px,5vw,65px)/1 Arial,sans-serif;letter-spacing:-.085em}
h1 span{vertical-align:top;font-size:.34em}
section{display:grid;grid-template-columns:1.4fr 1fr;gap:clamp(14px,3vw,40px)}
.studio{background:repeating-linear-gradient(90deg,#ffffff33 0 1px,transparent 1px 36px),repeating-linear-gradient(#ffffff33 0 1px,transparent 1px 36px),#cddcd4;border-radius:22px;padding:18px;display:flex;flex-direction:column;justify-content:space-between}
#shirt{max-width:490px;margin:auto;filter:drop-shadow(0 15px 11px #102e263d)}
.studio button{background:#fffffbad;border-radius:25px;border:none;font-size:13px}
aside{padding-block:12px}
aside .row label{flex:1 1 80px}
aside .row label:has(#num){flex:0 0 78px}
input,select{background:#fff}
input[type=color]{padding:3px;cursor:pointer}
.swatches,#collection{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.swatches button{height:48px;border:none;border-radius:8px}
.swatches button[aria-pressed=true]{outline:2px solid;outline-offset:3px}
#keep{padding:14px;background:#123e34;color:white}
.collection{margin:25px 0 6px}
p{font-size:14px}
#collection{margin-top:14px;grid-template-columns:repeat(auto-fill,minmax(116px,1fr))}
#collection article{display:grid;gap:5px}
#collection article button:first-child{background:var(--kit);color:var(--letters);border-bottom:9px solid var(--edge);padding:17px 8px;display:grid;gap:5px}
#collection strong{font:bold 40px Arial,sans-serif}
@media(max-width:720px){section{grid-template-columns:1fr}#shirt{max-width:360px}.studio{padding:12px}}`,
    script: `const palettes=${JSON.stringify(colors)};
const badges=${JSON.stringify(emblem)};
const saved=[];
const keys=["base","accent","ink","club","slogan","num","print","mark"];
const swatches=Array.from(document.querySelectorAll(".swatches button"));
let back=false;
function showText(name,field,scale){
  const text=id(field).value.trim().toUpperCase();
  id(name).textContent=text;
  id(name).setAttribute("textLength",Math.min(222,Array.from(text).length*scale)||1);
}
function render(){
  const values=["base","accent","ink"].map(k=>id(k).value);
  ["--cloth","--trim","--letter"].forEach((key,i)=>id("shirt").style.setProperty(key,values[i]));
  swatches.forEach((btn,i)=>btn.setAttribute("aria-pressed",palettes[i].join()===values.join()));
  id("code").textContent=values[0].toUpperCase()+" / "+values[1].toUpperCase();
  id("side").textContent=back?"02 · ${t("Back","Belakang")}":"01 · ${t("Front","Hadapan")}";
  id("turn").textContent=back?"↻ ${t("Show front","Lihat hadapan")}":"↻ ${t("Show back","Lihat belakang")}";
  id("front").style.display=back?"none":"";
  id("back").style.display=back?"":"none";
  id("badge").setAttribute("d",badges[id("mark").value]);
  for(let i=0;i<3;i++)id("p"+i).style.display=+id("print").value===i?"":"none";
  id("num").value=id("num").value.replace(/[^0-9]/g,"").slice(0,2);
  id("digits").textContent=id("num").value;
  showText("clubName","club",45);
  showText("squad","club",28);
  showText("tagline","slogan",13);
}
function choose(i){
  [id("base").value,id("accent").value,id("ink").value]=palettes[i];
  render();
}
swatches.forEach((btn,i)=>btn.onclick=()=>choose(i));
keys.forEach(k=>id(k).oninput=()=>{
  if(k==="num")back=true;
  if(["slogan","mark"].includes(k))back=false;
  render();
});
id("turn").onclick=()=>{back=!back;render()};
id("mix").onclick=()=>{
  const active=palettes.findIndex(p=>p[0]===id("base").value);
  choose((active+1+Math.floor(Math.random()*4))%palettes.length);
};
function gallery(){
  id("collection").replaceChildren();
  saved.forEach((kit,i)=>{
    const item=el("article");
    const open=button(kit.club,()=>{
      keys.forEach(k=>id(k).value=kit[k]);
      back=false;render();id("shirt").scrollIntoView({block:"center"});
    },"${t("Edit","Sunting")} "+(i+1)+" "+kit.club);
    open.style.setProperty("--kit",kit.base);
    open.style.setProperty("--edge",kit.accent);
    open.style.setProperty("--letters",kit.ink);
    open.append(el("strong",kit.num),el("small",kit.slogan));
    item.append(open,button("${t("Remove","Buang")}",()=>{saved.splice(i,1);gallery()}));
    id("collection").append(item);
  });
  id("keep").disabled=saved.length>=6;
  id("count").textContent=saved.length+" / 6";
}
id("keep").onclick=()=>{
  saved.unshift(Object.fromEntries(keys.map(k=>[k,id(k).value])));
  gallery();
};
choose(0);
gallery();`,
  };
}
