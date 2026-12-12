import { creatures, plants, picture } from "./art.js";

export function puzzle(t) {
  const title=t("Rainforest Pairs","Pasangan Rimba");
  const deck = [
    [t("Tiger","Harimau"),creatures.tiger],[t("Hibiscus","Bunga raya"),plants.hibiscus],
    [t("Otter","Memerang"),creatures.otter],[t("Fern","Paku pakis"),plants.fern],
    [t("Mouse deer","Kancil"),creatures.deer],[t("Lotus","Teratai"),plants.lotus],
    [t("Tree frog","Katak pokok"),creatures.frog],[t("Frangipani","Kemboja"),plants.frangipani],
  ];
  return {title,
    body: `<header><div class="wild">${picture(creatures.tiger)}${picture(plants.hibiscus)}</div>
  <h1>${title}</h1>
  <p>${t("Turn over two cards to find matching Malaysian plants and animals.","Buka dua kad untuk memadankan flora dan fauna Malaysia.")}</p>
</header>
<div class="row spread tools">
  <div class="row">${[4,6,8].map(n=>`<button data-count="${n}">${n} ${t("pairs","pasang")}</button>`).join("")}</div>
  <button id="peek">◉ ${t("Peek once","Intai sekali")}</button>
</div>
<div class="row spread score">
  <span>${t("Pairs found","Pasangan dijumpai")} <strong id="score"></strong></span>
  <span>${t("Turns","Cubaan")} <strong id="turns"></strong></span>
</div>
<div id="board"></div>
<footer class="row spread">
  <p id="note" role="status"></p>
  <button id="shuffle">↻ ${t("Shuffle","Kocok semula")}</button>
</footer>
<template id="cards">
  ${deck.map(([name,art])=>`<button class="card"><span>?</span><span>${picture(art)}${name}</span></button>`).join("\n")}
</template>`,
    css: `body{color:#103f33;background:radial-gradient(ellipse at top left,#f4fdab,transparent 55%),#dcf7dd}
main{max-width:790px}
header{margin-bottom:22px}
header p{margin-top:10px}
.wild{float:right;display:flex;width:25%;max-width:155px;transform:rotate(6deg)}
.wild svg{width:60%}
.wild svg+svg{margin-left:-20%;transform:translateY(22%)}
.tools{clear:both}
.tools .row{gap:5px}
button{background:white;border:1px solid #bddcc2;border-radius:24px}
button[aria-pressed=true],#shuffle{background:#114b3b;color:#fff9d2;border-color:#114b3b}
#peek{background:#ffdb65;border-color:#efba22}
.score{margin:17px 0 9px;font-size:.91rem}
strong{font-size:1.05rem;padding-left:6px}
#board{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(6px,1.3vw,13px)}
.card{padding:4px;aspect-ratio:1.29;border:3px solid #fffcdd;border-radius:16px;background-color:#0f8065;
  background-image:repeating-linear-gradient(45deg,transparent 0 7px,#ffffff0c 7px 14px),repeating-linear-gradient(-45deg,transparent 0 7px,#ffffff0c 7px 14px);
  box-shadow:0 4px #075342;display:grid;place-items:center;transition:transform .22s}
.card span:first-child{font:bold clamp(22px,5vw,36px) Georgia;color:#fff2bc;border:2px solid #65b493;border-radius:50%;width:1.5em;height:1.5em}
.card span:last-child{display:none}
.card.open{background:#fffcef;box-shadow:0 4px #99b794;transform:rotateY(0deg)}
.open span:first-child{display:none}
.open span:last-child{display:block;font-size:clamp(.71rem,1.7vw,.98rem)}
.open svg{width:55%;margin:auto}
.card.found{border-color:#f7bf3c;background:#fff0ab;box-shadow:0 4px #d39715}
footer{margin-top:19px}
#note{font-weight:740}
@media(max-width:530px){
  .card{aspect-ratio:.74;border-width:2px;border-radius:10px}
  .open svg{width:90%}
  .tools button{padding:7px 9px;font-size:.82rem}
  .score{font-size:.8rem}
  #board{gap:8px 5px}
}
@media(max-width:370px){.card{aspect-ratio:.61}.open span:last-child{font-size:10px}.open svg{width:92%}}`,
    script: `const board=byId("board");
const samples=byId("cards").content.children;
let size, first, pending, turns, matched;

function reveal(card, visible) {
  card.classList.toggle("open",visible);
  card.setAttribute("aria-label",visible ? card.textContent.slice(1) : "${t("Card","Kad")} " + card.dataset.number);
}
function count(){
  byId("score").textContent=matched+" / "+size;
  byId("turns").textContent=turns;
}
function later(fn,time){
  pending=setTimeout(()=>{pending=null;fn();},time);
}
function choose(card){
  if(pending || card.classList.contains("open")) return;
  reveal(card,true);
  byId("note").textContent=card.textContent.slice(1);
  if(!first){first=card;return;}
  const previous=first;
  first=null;
  turns++;
  if(previous.dataset.pair===card.dataset.pair){
    matched++;
    for(const c of [card,previous]) {
      c.classList.add("found");
      c.setAttribute("aria-disabled","true");
    }
    byId("note").textContent=matched===size ? "${t("All pairs found!","Semua pasangan dijumpai!")}" : "✓ "+card.textContent.slice(1);
    if(matched===size) byId("peek").disabled=true;
  }else{
    byId("note").textContent="${t("Try another pair.","Cuba pasangan lain.")}";
    later(()=>{reveal(previous,false);reveal(card,false);},950);
  }
  count();
}
function start(n){
  clearTimeout(pending);
  pending=first=null;
  size=n;
  turns=matched=0;
  count();
  byId("note").textContent="${t("Pick a card.","Pilih satu kad.")}";
  byId("peek").disabled=false;
  all("[data-count]").forEach(el=>el.setAttribute("aria-pressed",Number(el.dataset.count)===n));
  const pairs=Array.from({length:2*n},(_,i)=>i%n);
  board.replaceChildren();
  for(let i=1;i<=2*n;i++){
    const key=pairs.splice(Math.floor(Math.random()*pairs.length),1)[0];
    const card=samples[key].cloneNode(true);
    card.dataset.pair=key;
    card.dataset.number=i;
    reveal(card,false);
    card.onclick=()=>choose(card);
    board.append(card);
  }
}
all("[data-count]").forEach(el=>el.onclick=()=>start(Number(el.dataset.count)));
byId("shuffle").onclick=()=>start(size);
byId("peek").onclick=()=>{
  if(pending) return;
  byId("peek").disabled=true;
  const hidden=all(".card:not(.open)");
  hidden.forEach(card=>reveal(card,true));
  later(()=>hidden.forEach(card=>reveal(card,false)),2000);
};
start(6);`};
}
