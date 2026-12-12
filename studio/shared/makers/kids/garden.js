export function garden(t) {
  const title=t("Hillside Harvest","Kebun Bukit");
  const crops=[
    [t("Chilli","Cili"),2,"#df3520","M45 43Q63 32 62 53Q61 80 30 82Q49 64 45 43"],
    [t("Tomato","Tomato"),3,"#ff7034","M50 44C95 19 87 92 50 83C13 92 5 19 50 44"],
    [t("Aubergine","Terung"),4,"#905abd","M38 47Q36 29 57 38Q91 76 52 86Q15 91 38 47"]
  ];
  const sprout=`<path d="M50 89V38Q46 9 10 15Q10 49 50 43Q61 14 92 23Q89 53 50 49" fill="#76d849" stroke="#18613b" stroke-width="4"/>`;
  const icon=([,,fill,d])=>`<svg viewBox="0 0 100 100" aria-hidden="true">${sprout}<path d="${d}" fill="${fill}" stroke="#55372d" stroke-width="3"/>
    <path d="M50 27l8 8 13 5-14 4 4 8-12-7-11 7 2-10-11-1 14-8Z" fill="#247a36"/></svg>`;
  return {title,
    body: `<header class="row spread">
  <h1>${title}</h1><button id="reset">↻ ${t("Start over","Mula semula")}</button>
</header>
<div class="farm">
  <section>
    <div class="row spread stats"><strong id="sky"></strong><b id="water"></b></div>
    <svg class="land" viewBox="0 0 640 300" aria-hidden="true">

      <path d="M0 165Q119 4 317 162Q526 39 640 135V300H0" fill="#64be93"/>
      <path d="M0 154Q150 202 267 154Q544 89 640 188V300H0" fill="#299861"/>
      <path d="M0 180Q230 113 514 210L640 180V300H0" fill="#96d755"/>
      <path d="M0 224Q367 140 640 228V300H0" fill="#b4e978"/>
      <path d="M28 98Q32 70 59 71Q70 32 101 55Q132 52 133 77Q166 72 168 98Z" fill="white"/>
      <g id="sun" fill="#264431" transform="translate(-55 -27)"><circle cx="520" cy="108" r="39" fill="#ffe74d"/><path d="M495 108q10-8 17 0m18 0q9-8 18 0" stroke="#264431" stroke-width="4" fill="none"/>
      <path d="M514 115q9 16 18 0Z"/></g>
    </svg>
    <div id="terraces">${[2,1,0].map(level=>`<div class="terrace"><button data-bed="${level*2}"></button><button data-bed="${level*2+1}"></button></div>`).join("")}</div>
    <div id="rain" hidden></div>
  </section>
  <aside>
    <h2>${t("Seed box","Kotak benih")}</h2>
    <p>${t("Pick a seed and tap a bed. Tap again to water. Wet soil grows one step overnight.","Pilih benih dan tekan batas. Tekan lagi untuk siram. Tanah basah membantu pokok membesar satu tahap semalaman.")}</p>
    <div class="seeds">${crops.map(([name,days],i)=>`<button data-seed="${i}">${icon(crops[i])}<span>${name}<small>${days} ${t("days","hari")}</small></span></button>`).join("")}</div>
    <div id="status" role="status"></div>
    <button id="next">${t("Next day","Hari seterusnya")} →</button>
    <h2 id="basket"></h2>
    <p id="tip"></p>
  </aside>
</div>
<template id="sprout"><svg viewBox="0 0 100 100" aria-hidden="true">${sprout}</svg></template>`,
    css: `body{background:#f7f5dc;color:#184832}
header{margin-bottom:20px}
h1{color:#1b6239}
#reset{border-color:#aaba8c}
.farm{display:grid;grid-template-columns:1.75fr 1fr;gap:16px}
section{position:relative;isolation:isolate;background:linear-gradient(#84dbf7 10%,#b4e978 32%);border-radius:25px;overflow:hidden;padding:14px;display:flex;flex-direction:column;justify-content:space-between}
.land{position:absolute;top:0;left:0;z-index:-1}
.stats{font-size:.91rem;gap:5px}
.stats>*{padding:6px 12px;border-radius:22px;background:#fffce9}
#water{color:#185c8f}
#terraces{margin-top:19%;display:grid;gap:18px;padding-bottom:10px}
.terrace{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:auto;background:#d99049;border-radius:19px;padding:8px 8px 12px;box-shadow:0 7px #94532e}
.terrace:nth-child(1){width:81%}
.terrace:nth-child(2){width:91%}
.terrace button{display:flex;flex-direction:column;align-items:center;justify-content:center;border:0;background:#9a5e38;color:#fff3ce;min-height:96px;padding:5px;font-size:.85rem;box-shadow:inset 0 3px #6b412d}
.terrace button svg{width:58px;margin-top:-5px}
.terrace button:disabled{opacity:1;background:#7c683c}
.terrace .wet{background:#563d38;box-shadow:inset 0 -5px #6ad5f3}
.terrace .ripe{background:#64341d;color:#ffe85e;outline:3px solid #ffe85e}
aside{background:#fffdf3;border:2px solid #dce7ac;border-radius:24px;padding:20px}
h2{font-size:1.33rem}
p{font-size:.93rem;margin:10px 0}
.seeds{display:grid;gap:6px}
.seeds button{display:flex;align-items:center;text-align:left;gap:12px;padding:5px 11px;border-color:#dee5b3;background:white}
.seeds svg{width:54px}
.seeds small{display:block;font-weight:550}
.seeds [aria-pressed=true]{border:2px solid #268550;background:#e8fac6}
#status{font-size:.93rem;margin:15px 0;font-weight:730}
#next{width:100%;background:#16663b;color:white;min-height:49px}
#basket{margin-top:18px;color:#944f18}
#rain{pointer-events:none;position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 17px,#fff7 18px,transparent 20px 45px);mask:repeating-linear-gradient(transparent 0 32px,#000 34px 49px,transparent 52px 90px);animation:rain 1.3s linear infinite}
@keyframes rain{to{mask-position:0 90px}}
@media(max-width:700px){
  .farm{grid-template-columns:1fr}
  .land{top:42px}
  #terraces{margin-top:26%}
  .terrace button{font-size:.78rem;min-height:73px}
  .terrace button svg{width:38px}
  .stats{font-size:.8rem}
  section{padding:9px}
  .seeds{grid-template-columns:repeat(3,1fr)}
  .seeds button{flex-direction:column;padding:4px 0;text-align:center;gap:2px;font-size:.8rem}
  .seeds svg{width:39px}
  aside{padding:12px}
}`,
    script: `const crops=${JSON.stringify(crops.map(([name,days])=>({name,days})))};
const seeds=all("[data-seed]");
const beds=all("[data-bed]");
let day, water, total, plots, seed;
const rainy=()=>day%3===0;
const mature=p=>p && p.age>=crops[p.type].days;
function update(message){
  byId("status").textContent=message;
  byId("sky").textContent="${t("Day","Hari")} "+day+(rainy()?" ☂ ${t("Rain","Hujan")}":" ☀ ${t("Sunny","Cerah")}");
  byId("sun").style.opacity=rainy()?0:1;
  byId("rain").hidden=!rainy();
  byId("water").textContent="${t("Water","Air")} "+water+" / 3";
  byId("basket").textContent="${t("Harvest","Tuaian")} × "+total;
  byId("tip").textContent=total>=6?"${t("Your basket is full! Keep growing.","Bakul kamu penuh! Teruskan berkebun.")}":"${t("Fill your basket with 6 vegetables. Rain falls every third day.","Kumpul 6 sayur dalam bakul. Hujan turun setiap tiga hari.")}";
  seeds.forEach((b,i)=>b.setAttribute("aria-pressed",i===seed));
  beds.forEach(b=>{
    const i=Number(b.dataset.bed);
    const p=plots[i];
    const need=i<2?0:i<4?1:3;
    b.disabled=total<need;
    b.className=!p?"":mature(p)?"ripe":p.wet?"wet":"";
    b.textContent=b.disabled?"${t("Harvest to unlock","Buka selepas tuaian")} × "+need:"+ ${t("Plant","Tanam")}";
    if(!p) return;
    const icon=mature(p)?seeds[p.type].firstElementChild:byId("sprout").content.firstElementChild;
    const label=document.createElement("span");
    label.textContent=crops[p.type].name+" "+(mature(p)?"✦ ${t("Pick","Petik")}":(p.wet?"✓ ":"${t("Water","Siram")} ")+p.age+"/"+crops[p.type].days);
    b.replaceChildren(icon.cloneNode(true),label);
  });
}
function tend(i){
  const p=plots[i];
  if(!p){
    plots[i]={type:seed,age:0,wet:rainy()};
    update(rainy()?"${t("Rain watered your seed.","Hujan menyiram benih.")}":"${t("Tap your new sprout to water it.","Tekan anak pokok untuk menyiramnya.")}");
  }else if(mature(p)){
    plots[i]=null;
    total++;
    update("${t("Harvested","Berjaya dipetik")} +1 · "+crops[p.type].name);
  }else if(p.wet) update("${t("Already watered. Try the next day.","Sudah disiram. Cuba hari seterusnya.")}");
  else if(!water) update("${t("The watering can refills tomorrow.","Air akan diisi semula esok.")}");
  else{
    water--;p.wet=true;
    update("${t("Watered! Move to the next day to grow.","Sudah disiram! Lihat pertumbuhan esok.")}");
  }
}
function start(){
  seed=total=0;day=1;water=3;plots=Array(6).fill(null);
  update("${t("Start on the bottom terrace.","Mula di batas paling bawah.")}");
}
byId("next").onclick=()=>{
  day++;water=3;
  for(const p of plots) if(p && !mature(p)){
    if(p.wet) p.age++;
    p.wet=rainy();
  }
  update(plots.some(mature)?"${t("Tap a golden bed to harvest!","Tekan batas keemasan untuk menuai!")}"
    :rainy()?"${t("Rain watered every plant.","Hujan menyiram semua pokok.")}":"${t("A fresh day. Check your soil.","Hari baharu. Periksa tanah.")}");
};
seeds.forEach((b,i)=>b.onclick=()=>{seed=i;update(crops[i].name+" · ${t("Pick an empty bed.","Pilih batas kosong.")}");});
beds.forEach(b=>b.onclick=()=>tend(Number(b.dataset.bed)));
byId("reset").onclick=start;
start();`};
}
