// Artwork uses simple shapes so students can recolour individual ingredients.
const plate = `<ellipse cx="125" cy="104" rx="98" ry="55" fill="#69472a" opacity=".15"/>
<ellipse cx="120" cy="95" rx="99" ry="56" fill="#fcfcf1" stroke="#34786a" stroke-width="3"/>
<ellipse cx="120" cy="95" rx="86" ry="48" fill="#fff2cd" stroke="#34786a" stroke-width="2"/>`;
const egg = `<path d="M-32 0Q-38 -21 -11 -19C24 -26 37 -6 28 9C14 26 -27 18 -32 0" fill="#fffef2" stroke="#e7ad43" stroke-width="2"/>
<ellipse rx="15" ry="12" fill="#ff9d11"/><ellipse cx="-5" cy="-5" rx="5" ry="2" fill="#ffe57b"/>`;
function glass(pink) {
  return `<ellipse cx="126" cy="146" rx="57" ry="12" opacity=".15" fill="#57272f"/>
    <path d="M78 53H162L152 138Q122 155 88 138Z" fill="#fffff4" stroke="#304834" stroke-width="3"/>
    <path d="M82 65H158L150 136Q119 150 90 136Z" fill="${pink?"#ff7685":"#ffbf43"}"/>
    <ellipse cx="120" cy="58" rx="42" ry="15" fill="${pink?"#ffc3bb":"#fff07d"}" stroke="#304834" stroke-width="3"/>
    <path d="M131 60L148 15L177 11" fill="none" stroke="#304834" stroke-width="8" stroke-linecap="round"/>
    <path d="M131 60L148 15L177 11" fill="none" stroke="#fff2d6" stroke-width="3"/>
    <g fill="white" opacity=".6">
      <rect x="95" y="49" width="16" height="14" rx="4" transform="rotate(20 103 56)"/>
      <rect x="114" y="55" width="15" height="11" rx="3" transform="rotate(-24 121 60)"/>
      <path d="M89 72L95 128H103L98 76Z"/>
    </g>
    ${pink?`<g fill="#ffeedd"><path d="M122 83Q122 104 144 104Q122 104 122 125Q122 104 101 104Q122 104 122 83"/><circle cx="140" cy="87" r="4"/></g>`:
    `<g transform="translate(84 53)"><circle r="24" fill="#ecff9d" stroke="#2a8e35" stroke-width="6"/><path d="M0 -23V23M-23 0H23M-16 -16L16 16M16 -16L-16 16" stroke="#fff" stroke-width="3"/></g>`}`;
}
const nasi = plate + `<path d="M41 86L141 45L202 100L118 141Z" fill="#388559"/>
<path d="M72 94C73 19 159 9 163 93Q123 127 72 94" fill="#fffff5" stroke="#e3d8b8" stroke-width="2"/>
<path d="M97 58l6 -3M120 46l4 4M130 75l5 -4M105 85l4 5M140 59l-3 5" stroke="#e3d8b8" stroke-width="3"/>
<path d="M101 110Q125 83 148 103Q183 93 176 117Q133 145 101 110" fill="#b13d20"/>
<path d="M115 109l9 -2M137 120l4 -6M160 110l-5 2" stroke="#ff9b44" stroke-width="4"/>
<g transform="translate(76 101) rotate(-12)">${egg}</g>
<g fill="#d8f8a9" stroke="#387739" stroke-width="4"><ellipse cx="167" cy="66" rx="18" ry="10"/><ellipse cx="178" cy="77" rx="19" ry="10"/><ellipse cx="187" cy="89" rx="18" ry="10"/></g>`;
const mee=plate+`<ellipse cx="120" cy="93" rx="73" ry="40" fill="#b75a23"/>
  <g fill="none" stroke-width="5" stroke-linecap="round">
  ${Array.from({length:9},(_,i)=>`<path transform="translate(${Math.abs(i-4)*5} ${i*7})" d="M58 68Q85 48 96 71T150 67T167 71" stroke="${i%2?"#ffb341":"#e98228"}"/>`).join("")}
  <path d="M73 89l15 8M110 116l20 -8M141 91l11 -5M171 111l-8 3" stroke="#55a141"/>
  </g><g transform="translate(137 63) rotate(16)">${egg}</g>`;
const kuih = plate+`<g transform="translate(56 54)">
  ${[0,1].map((i)=>`<g transform="translate(${i*56} ${i*12})">
    ${Array.from({length:8},(_,k)=>`<path d="M0 ${k*7}L47 ${k*7+14}L73 ${k*7-1}V${k*7+6}L47 ${k*7+21}L0 ${k*7+7}Z" fill="${k%2?"#ff6292":"#ffedd6"}"/>`).join("")}
    <path d="M0 0L29 -15L73 -1L47 14Z" fill="#ff6893"/>
    <path d="M47 14L73 -1V55L47 70Z" fill="#9f1545" opacity=".2"/>
  </g>`).join("")}</g>`;
const puff = plate+`<g stroke-linejoin="round">
  ${[0,1].map(i=>`<g transform="translate(${i?131:104} ${i?99:77}) rotate(${i?-11:12})">
    <path d="M-64 14Q0 -91 64 14Q22 47 -64 14" fill="#ffbb43" stroke="#a55421" stroke-width="3"/>
    <path d="M-64 14Q-44 36 -30 27Q-9 44 1 32Q24 46 34 30Q53 37 64 14Q21 39 -64 14" fill="#da852c" stroke="#a55421" stroke-width="4"/>
    <path d="M-30 -8L-4 -28M-15 4L11 -16M3 11L25 -7" stroke="#f69b2a" stroke-width="5"/>
  </g>`).join("")}</g>`;

export function canteen(t) {
  // Prices are in sen to avoid rounding the running total.
  const items = [
    ["Nasi lemak",t("Coconut rice, egg, sambal and cucumber.","Nasi santan, telur, sambal dan timun."),350,1,nasi,"#ffdbaf"],
    [t("Fried noodles","Mi goreng"),t("Yellow noodles with greens and fried egg.","Mi kuning bersama sawi dan telur mata."),300,1,mee,"#e1eaa7"],
    ["Kuih lapis",t("Two soft slices of coconut layer cake.","Dua potong kuih lapis bersantan."),150,2,kuih,"#ffcfcc"],
    [t("Curry puffs","Karipap"),t("A pair of golden potato curry puffs.","Dua biji karipap berinti kentang."),200,2,puff,"#f7e49d"],
    ["Sirap bandung",t("Chilled rose syrup with milk.","Sirap ros dan susu bersama ais."),150,3,glass(true),"#e1eaa7"],
    [t("Iced lime","Limau ais"),t("A squeeze of lime over ice.","Perahan limau dengan ais."),100,3,glass(false),"#ffdcba"],
  ];
  const categories = [t("All","Semua"),t("Meals","Hidangan"),t("Snacks","Kudapan"),t("Drinks","Minuman")];
  return {
    body: `<header>
  <div class="mast">
    <h1>Rehat<span>!</span></h1>
    <p>${t("Seri Melur school canteen","Kantin Sekolah Seri Melur")}<br><b>09:45 – 11:00</b></p>
  </div>
  <button id="basket">${t("My tray","Dulang saya")} <b id="count">0</b> ↘</button>
</header>
<main>
  <section>
    <h2>${t("What's for recess?","Rehat nak makan apa?")}</h2>
    <div id="filters">${categories.map(c=>`<button>${c}</button>`).join("")}</div>
    <div class="menu">
      ${items.map(([name,copy,price,,,bg],i)=>`<article>
        <svg viewBox="0 0 240 170" aria-hidden="true" style="background:${bg}">${items[i][4]}</svg>
        <div class="description"><h3>${name}</h3><p>${copy}</p></div>
        <div class="price"><b>RM ${(price/100).toFixed(2)}</b><button data-add="${i}" aria-label="${t("Add","Tambah")} ${name}">＋</button></div>
      </article>`).join("")}
    </div>
  </section>
  <aside id="tray" tabindex="-1">
    <h2>${t("My tray","Dulang saya")}</h2>
    <label for="budget">${t("Recess budget","Bajet rehat")} <output id="amount"></output></label>
    <input type="range" id="budget" min="2" max="20" value="6">
    <div id="lines">
      <p id="empty">${t("Pick something from the menu to start your tray.","Pilih hidangan daripada menu untuk mengisi dulang.")}</p>
      ${items.map(([name])=>`<div class="item">
        <b>${name}</b>
        <div class="controls"><button aria-label="${t("Remove one","Kurangkan satu")} ${name}">−</button>
          <output></output><button aria-label="${t("Add one","Tambah satu")} ${name}">+</button>
        </div>
        <strong></strong>
      </div>`).join("")}
    </div>
    <div class="total">${t("Total","Jumlah")} <output id="total"></output></div>
    <p id="balance" role="status"></p>
    <button id="make">${t("Make order slip","Sediakan slip pesanan")} ↗</button>
    <button id="clear">${t("Empty tray","Kosongkan dulang")}</button>
    <p class="note">${t("Practice menu. Orders stay on this page. No payment is taken.","Menu latihan. Pesanan hanya dipaparkan di sini. Tiada bayaran dikenakan.")}</p>
  </aside>
</main>
<dialog id="slip" aria-labelledby="slip-title">
  <h2 id="slip-title">Rehat! / ${t("Sample slip","Slip contoh")}</h2>
  <div id="receipt"></div><b id="due"></b>
  <button id="close">${t("Back to menu","Kembali ke menu")}</button>
</dialog>`,
    css: `:root{--ink:#143e31;--paper:#fff8e6;--tomato:#c43720;--line:#dbceaa}
body{background:var(--paper);color:var(--ink)}
body::before{display:block;content:"";height:23px;background:repeating-conic-gradient(#f67555 0 25%,#fff4cd 0 50%) center/23px 23px}
header,main{margin:auto;width:min(1140px,92%)}
header,.mast,.price,.total,label,.item,.controls{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}
header{padding:20px 0;margin-bottom:30px;border-bottom:1px solid var(--ink)}
.mast{gap:20px}
h1,h2,h3{font-family:Georgia,serif;line-height:1.04;letter-spacing:-.045em}
h1{font-size:clamp(43px,6vw,72px);font-style:italic;letter-spacing:-.09em}
h1 span{color:var(--tomato)}
.mast p,.note,article p{font-size:14px}
.mast b{color:var(--tomato)}
h2{font-size:clamp(29px,3.6vw,43px)}
button{border:1px solid var(--line);padding:8px 14px;min-height:40px;font-size:14px;font-weight:740;border-radius:32px;background:transparent}
button:enabled:hover{box-shadow:0 0 0 2px var(--ink)}
button:disabled{opacity:.43}
button[aria-pressed=true],#basket,#make,#close{background:var(--ink);color:var(--paper);border:0}
#basket b{background:#ffe69e;color:var(--ink);padding:3px 8px;border-radius:15px;margin:0 4px}
main{display:grid;grid-template-columns:1fr minmax(285px,30%);gap:clamp(15px,3.4vw,46px);align-items:start;margin-bottom:54px}
#filters{display:flex;gap:6px;flex-wrap:wrap;margin:20px 0}
.menu{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
article{background:#fffcf3;border:1px solid var(--line);border-radius:22px;overflow:hidden;display:flex;flex-direction:column}
article svg{width:100%}
.description{padding:16px 14px 10px;flex:1}
h3{font-size:24px;margin-bottom:7px}
.price{padding:0 14px 14px;gap:4px}
.price button{font-size:22px;line-height:1;width:40px;height:40px;padding:0;background:var(--tomato);color:white;border:none}
aside,dialog{background:#fffdf6;border:1px solid var(--line);color:var(--ink);padding:clamp(14px,2vw,24px);border-radius:15px;box-shadow:0 6px 0 #e9dfc5}
aside{position:sticky;top:16px}
aside h2,dialog h2{font-size:27px;color:var(--tomato)}
label{margin:18px 0 4px;font-size:14px;font-weight:700}
input{width:100%;margin:0;accent-color:var(--tomato);min-height:22px}
#lines{border-block:2px dotted var(--line);padding:12px 0;margin:16px 0}
.item{font-size:14px;gap:6px;margin:4px 0 12px}
.item>b{width:100%}
.controls button{padding:0;width:34px;min-height:34px;font-size:17px}
.total{font-weight:830;font-size:19px}
#balance{font-size:14px;font-weight:650;margin:3px 0 18px}
.over{color:var(--tomato)}
#make,#close,#clear{width:100%}
#clear{border:0;margin:4px 0}
.note{color:#596c5f;margin-top:8px;line-height:1.42}
dialog{width:min(370px,94%);margin:auto}
dialog::backdrop{background:#0d2f25a6}
#receipt{font:14px/2 ui-monospace,monospace;border-block:2px dashed var(--line);padding:14px 0;margin:20px 0}
#close{margin-top:18px}
@media(max-width:1020px){.menu{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:740px){
  main{grid-template-columns:1fr;gap:28px}
  aside{position:static}
  .menu{gap:10px}
  .mast{gap:8px}
  .mast p{display:none}
  header{margin-bottom:20px;position:sticky;top:0;background:var(--paper);z-index:1;padding:12px 0}
  aside{scroll-margin-top:90px}
  h3{font-size:21px}
}
@media(max-width:400px){
  #filters button,#basket{padding:6px 9px;font-size:13px}
  #filters{margin:14px 0}
  .description,.price{padding:10px}
  .price{padding-top:0;font-size:13px}
  article p{font-size:13px}
  article{border-radius:14px}
  .price button{width:34px;height:34px;min-height:34px}
}`,
    script: `const menu = ${JSON.stringify(items.map(([name,,price,group])=>({name,price,group})))};
const counts = menu.map(()=>0);
const el = key => document.getElementById(key);
const cards = [...document.querySelectorAll("article")];
const filters = [...document.querySelectorAll("#filters button")];
const rows = [...document.querySelectorAll(".item")];
const money = sen => "RM "+(sen/100).toFixed(2);
function category(value){
  filters.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===value));
  menu.forEach((dish,i)=>cards[i].hidden=value!==0 && dish.group!==value);
}
function update(){
  const budget=Number(el("budget").value)*100;
  const cost=menu.reduce((sum,dish,i)=>sum+dish.price*counts[i],0);
  const remaining=budget-cost;
  const count=counts.reduce((sum,n)=>sum+n,0);
  el("empty").hidden=count>0;
  el("count").textContent=count;
  el("amount").textContent=money(budget);
  el("total").textContent=money(cost);
  el("balance").classList.toggle("over",remaining<0);
  el("balance").textContent=(remaining<0?"${t("Over budget by","Melebihi bajet sebanyak")} ":"${t("Left to spend","Baki")} ")+money(Math.abs(remaining));
  el("make").disabled=!count||remaining<0;
  el("clear").disabled=!count;
  rows.forEach((row,i)=>{
    row.hidden=!counts[i];
    row.querySelector("output").textContent=counts[i];
    row.querySelector("strong").textContent=money(menu[i].price*counts[i]);
    row.querySelector("button:last-child").disabled=cards[i].querySelector("button").disabled=counts[i]>=9;
  });
}
filters.forEach((btn,i)=>btn.onclick=()=>category(i));
rows.forEach((row,i)=>{
  const [less,more]=row.querySelectorAll("button");
  less.onclick=()=>{counts[i]=Math.max(0,counts[i]-1);update()};
  more.onclick=cards[i].querySelector("button").onclick=()=>{counts[i]=Math.min(9,counts[i]+1);update()};
});
el("basket").onclick=()=>{el("tray").focus();el("tray").scrollIntoView({block:"start"})};
el("budget").oninput=update;
el("clear").onclick=()=>{counts.fill(0);update()};
el("make").onclick=()=>{
  const receipt=el("receipt");
  receipt.replaceChildren();
  counts.forEach((n,i)=>{
    if(!n)return;
    const line=document.createElement("p");
    line.textContent=n+" × "+menu[i].name+" · "+money(n*menu[i].price);
    receipt.append(line);
  });
  el("due").textContent="${t("Total","Jumlah")} "+el("total").textContent;
  el("slip").showModal();
};
el("close").onclick=()=>el("slip").close();
category(0);
update();`,
  };
}
