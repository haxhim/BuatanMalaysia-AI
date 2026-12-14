export default function village(t) {
  const labels=t(["Grass","House","Road","Palms","Pond","Rice field"],["Rumput","Rumah","Jalan","Palma","Kolam","Sawah"]);
  const art=[
    '<path d="M-14 0l4 7 5-9M15-11l4 7 4-6" stroke="#57944a" stroke-width="3" fill="none" stroke-linecap="round"/>',
    `<path d="M-42-6L-3 15L43-7V5L-3 27L-42 6Z" fill="#543e36"/>
      <path d="M-42-34L-2-10V20L-42-1Z" fill="#e28c4a"/><path d="M-2-10L42-33V0L-2 20Z" fill="#fff5c3"/>
      <path d="M-2-10L10-44L42-33" fill="#ffd487"/>
      <path d="M-50-31L-6-58L48-34L0-6Z" fill="#de4c30"/>
      <path d="M-51-30L-15-74L34-51L0-7Z" fill="#ff7546"/>
      <path d="M-38-55L-14-72L-50-29Z" fill="#e54c35"/>
      <path d="M-15-74L34-51L51-29L36-36L1-7L34-51" fill="#bd3826"/>
      <path d="M0-8L34-51L49-31" fill="none" stroke="#fff4b2" stroke-width="4"/>
      <path d="M8 15V-9L22-16V7ZM-34-19L-18-11V1L-34-7Z" fill="#3d6668"/>
      <path d="M28-14L36-18V-7L28-3Z" fill="#574530"/>`,
    '<path d="M-62 0L0-37L62 0L0 37Z" fill="#918575"/><path d="M-40-23L40 23M40-23L-40 23" stroke="#ffe8ab" stroke-dasharray="9 10" stroke-width="3"/>',
    `<ellipse cy="8" rx="39" ry="13" fill="#71a848"/>
      ${[-1,1].map((s,i)=>`<g transform="translate(${s*17} ${i*12}) scale(${1-i*.26})"><path d="M4 6Q-13-32 1-60" fill="none" stroke="#8e572e" stroke-width="9"/>
        ${[0,60,130,190,250,310].map((a,j)=>`<path transform="translate(0 -51) rotate(${a})" d="M0 0Q-6-30 33-17Q9-10 0 0" fill="${j%2?"#108754":"#36bb55"}"/>`).join("")}
        <circle cy="-48" r="5" fill="#e2a23b"/></g>`).join("")}`,
    `<path d="M-53 1Q-42-15-8-24Q3-27 39-11Q63 0 33 14Q0 29-23 15Q-48 13-53 1" fill="#149bb1" stroke="#f7f5a1" stroke-width="4"/>
    <path d="M-36-3h26M10-11H24M-4 10H22" stroke="#8ef8fe" stroke-width="3" stroke-linecap="round"/><ellipse cx="25" cy="3" rx="12" ry="6" fill="#66d571"/><circle cx="24" cy="-1" r="5" fill="#ff99bd"/>`,
    `<path d="M-56 0L0-32L56 0L0 32Z" fill="#ffca42" stroke="#fff3ab" stroke-width="4"/>
    ${[-1,0,1].map(i=>`<path transform="translate(${i*19} ${i*11})" d="M-22 13L24-14" stroke="#dc9a2b" stroke-width="7"/>`).join("")}
    ${Array.from({length:9},(_,i)=>`<path transform="translate(${(i%3-Math.floor(i/3))*18} ${(i%3+Math.floor(i/3)-2)*10})" d="M-5-9L0 1L4-11" fill="#fff68b" stroke="#719636" stroke-width="2"/>`).join("")}`
  ];
  const tile=(i)=>`<g stroke-linecap="round" stroke-linejoin="round">
    <path d="M-62 0V11L0 48L62 11V0" fill="#8d6031"/><path d="M-62 0V5L0 42L62 5V0" fill="#518d45"/>
    <path class="flat" d="M-62 0L0-37L62 0L0 37Z" fill="#a5da66" stroke="#d6ef8b" stroke-width="1.5"/>${art[i]}</g>`;
  return {
    body:`<header><div><h1>${t("Build a Kampung","Bina Kampung")}</h1>
    <p>${t("Pick a tile, then tap the island to build.","Pilih jubin, kemudian tekan pulau untuk membina.")}</p></div>
    <div class="actions"><button id="undo">↶ ${t("Undo","Buat asal")}</button><button id="clear">${t("Clear island","Kosongkan pulau")}</button><button id="sample">${t("Example","Contoh")}</button></div></header>
    <div class="layout"><section class="sea">
      <svg id="island" viewBox="0 0 680 460" aria-label="${t("Village map","Peta kampung")}" role="group">
        <defs>${art.map((a,i)=>`<g id="land${i}">${tile(i)}</g>`).join("")}</defs>
        <path d="M60 119l12 6 12-6 12 6 12-6M525 389l12 6 12-6 12 6 12-6M549 99l12 6 12-6 12 6 12-6M110 362l12 6 12-6 12 6 12-6M263 30l12 6 12-6" stroke="#d1faff" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M29 249L340 65L651 249L340 432Z" fill="#229eae" stroke="#74e3da" stroke-linejoin="round" stroke-width="30"/>
        ${Array.from({length:25},(_,i)=>`<g role="button" tabindex="0" transform="translate(${340+(i%5-Math.floor(i/5))*62} ${89+(i%5+Math.floor(i/5))*37})"><use/><path class="focus" d="M-60 0L0-36L60 0L0 36Z"/></g>`).join("\n")}
      </svg>
      <div id="stock">${labels.map((label,i)=>`<button><svg viewBox="-68 -82 136 136" aria-hidden="true"><use href="#land${i}"/></svg>${label}</button>`).join("")}</div>
    </section>
    <aside><h2>${t("Village tasks","Misi kampung")}</h2>
      <p id="score" role="status"></p><progress max="3" id="progress" aria-label="${t("Tasks completed","Misi selesai")}"></progress>
      <ul><li>${t("Build two houses beside roads.","Bina dua rumah di tepi jalan.")}</li><li>${t("Plant palms next to a pond.","Tanam palma di tepi kolam.")}</li><li>${t("Make three rice fields.","Bina tiga petak sawah.")}</li></ul>
      <small>${t("Neighbours must share an edge. Grass replaces any tile.","Jiran berkongsi sisi jubin. Pilih rumput untuk menggantikan jubin lain.")}</small>
    </aside></div>`,
    css:`body{background:#f7f5d9;color:#204a48}
header,.actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
header{justify-content:space-between;margin-bottom:18px}
h1{font-size:clamp(2rem,4vw,3.1rem);line-height:1.1;letter-spacing:-.055em}
header p{margin-top:9px}
.actions button{background:#fffdf3;border:1px solid #c8cfb7;font-size:.82rem;padding:7px 10px}
#sample{background:#175b53;color:white}
.layout{display:grid;grid-template-columns:2.35fr 1fr;gap:16px;align-items:start}
.sea{background:linear-gradient(140deg,#91ebee,#51c7db);border-radius:26px;padding:4px}
#island{width:100%;margin:auto}
[role=button]{cursor:pointer}
.focus{stroke:transparent;fill:transparent;stroke-linejoin:round;stroke-width:6}
[role=button]:hover .focus,[role=button]:focus-visible .focus{stroke:#fff}
#stock{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:9px}
#stock button{background:#e9ffffcd;font-size:.81rem;padding:6px 3px 10px}
#stock svg{width:58px;margin:auto}
#stock [aria-pressed=true]{background:#ffed98;box-shadow:inset 0 0 0 3px #174f48}
aside{padding:clamp(18px,2.5vw,28px);background:#fffcf2;border-radius:24px;border:2px solid #e0dbbd}
h2{font-size:1.5rem;letter-spacing:-.045em}
#score{font-weight:750;margin-top:12px}
progress{width:100%;height:19px;accent-color:#268560}
ul{padding:0;list-style:none;margin:6px 0 16px}
li{padding:13px 0;display:flex;gap:9px;border-bottom:1px dashed #dfcead}
li:before{content:"○";color:#79916e}
li.done:before{content:"✓";color:#037649;font-weight:900}
li.done{color:#037649;font-weight:750}
@media(max-width:810px){.layout{grid-template-columns:1fr}#island{max-width:600px}}
@media(max-width:500px){#stock{grid-template-columns:repeat(3,1fr)}#stock svg{width:39px}.actions{gap:5px}.actions button{font-size:.78rem;padding:7px}}`,
    script:`const labels=${JSON.stringify(labels)};
// 0 grass, 1 house, 2 road, 3 palms, 4 pond, 5 rice.
const sample=[3,0,2,1,3,0,5,2,0,0,2,2,2,2,2,4,0,2,5,0,0,3,2,0,0];
const historyStack=[];
const tiles=all("#island [role=button]");
const options=all("#stock button");
let map=sample, tool=1;
function nextTo(i,type){
  return [i-5,i+5,i%5?i-1:-1,i%5<4?i+1:-1].some(j=>map[j]===type);
}
function update(){
  tiles.forEach((tile,i)=>{
    tile.querySelector("use").setAttribute("href","#land"+map[i]);
    tile.setAttribute("aria-label",labels[map[i]]+" · "+(Math.floor(i/5)+1)+", "+(i%5+1));
  });
  const goals=[
    map.filter((v,i)=>v===1&&nextTo(i,2)).length>=2,
    map.some((v,i)=>v===3&&nextTo(i,4)),
    map.filter(v=>v===5).length>=3
  ];
  all("li").forEach((el,i)=>el.classList.toggle("done",goals[i]));
  const score=goals.filter(Boolean).length;
  $("score").textContent=score===3?"${t("Village complete!","Kampung siap!")}":score+" / 3";
  $("progress").value=score;
  $("undo").disabled=!historyStack.length;
}
function build(next){
  if(map.every((v,i)=>next[i]===v))return;
  historyStack.push(map);
  if(historyStack.length>60)historyStack.shift();
  map=next;
  update();
}
tiles.forEach((tile,i)=>{
  tile.onclick=()=>build(map.map((v,j)=>i===j?tool:v));
  tile.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();tile.onclick();}};
});
options.forEach((b,i)=>b.onclick=()=>{
  tool=i;
  options.forEach((el,k)=>el.setAttribute("aria-pressed",k===i));
});
$("undo").onclick=()=>{if(historyStack.length)map=historyStack.pop();update();};
$("clear").onclick=()=>build(Array(25).fill(0));
$("sample").onclick=()=>build(sample);
options[1].click();
update();`
  };
}
