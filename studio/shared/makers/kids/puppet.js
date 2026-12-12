import { creatures } from "./art.js";

export function puppet(t) {
  const title=t("Pocket Theatre","Pentas Poket");
  const cast=[t("Tomo the tiger","Tomo si harimau"),t("Ayu the otter","Ayu si memerang"),t("Pip the frog","Pip si katak")];
  const backgrounds=[t("Orchard","Dusun"),t("Seaside","Pantai"),t("Moonlight","Malam")];
  const lines = [
    t("I found a map in a mango!","Saya jumpa peta dalam mangga!"),
    t("The trail ends at this seashell.","Jejaknya berakhir di cangkerang ini."),
    t("Look up! Our treasure is a sky full of stars.","Pandang ke atas! Harta kita ialah langit penuh bintang.")
  ];
  return {title,
    body: `<header class="row spread"><h1>${title}</h1><button id="play"></button></header>
<div id="stage">
  <svg class="scenery" viewBox="0 0 850 460" preserveAspectRatio="none" aria-hidden="true">
    <rect width="850" height="460" fill="var(--sky)"/>
    <circle cx="674" cy="115" r="48" fill="#ffed92"/>
    <g class="stars" fill="#ffed92">${Array.from({length:24},(_,i)=>`<path transform="translate(${32+(i*113)%798} ${26+(i*89)%225})" d="M0-9L3-2 11 0 2 3 0 10 -2 2 -10 0 -2-2Z"/>`).join("")}</g>
    <path d="M0 257Q138 133 394 269Q607 133 850 200V460H0Z" fill="var(--far)"/>
    <path d="M0 315Q128 213 419 301Q637 345 850 263V460H0" fill="var(--near)"/>
    <g class="waves" stroke="#fff9" stroke-width="7" stroke-linecap="round"><path d="M33 246h98m46-5h131m126 15h51m66 2h169"/></g>
    <g class="orchard">${[56,744].map(x=>`<g transform="translate(${x} 95)"><path d="M40 120L62 266" stroke="#7f4a34" stroke-width="21"/><path fill="#27925e" d="M0 150C-130 69 30-62 82 27Q224 78 144 150Z"/><circle cx="46" cy="58" r="16" fill="#ff9051"/><circle cx="103" cy="110" r="19" fill="#fcd556"/></g>`).join("")}</g>
  </svg>
  <div class="curtain"></div>
  <div id="speech" aria-live="polite"><b id="speaker"></b><span id="line"></span></div>
  ${["tiger","otter","frog"].map((key,i)=>`<button class="actor" aria-label="${cast[i]}">
    <svg viewBox="0 0 100 131" aria-hidden="true">
      <path d="M20 118L27 73Q51 54 73 73L80 118Q50 129 20 118Z" stroke="#392637" stroke-width="4" fill="${["#f75148","#5f93ed","#eb68ad"][i]}"/>
      <path d="M15 104L41 95M85 104L59 95" stroke="#392637" stroke-width="10" stroke-linecap="round"/>
      <circle cx="50" cy="99" r="7" fill="#ffea7e"/>${creatures[key]}
    </svg></button>`).join("")}
  <div class="rail" aria-hidden="true">✦　✦　✦</div>
</div>
<nav id="scenes" class="row" aria-label="${t("Scenes","Babak")}"></nav>
<fieldset id="editor">
  <legend>${t("Director’s desk","Meja pengarah")}</legend>
  <p>${t("Drag the animals or use the arrow keys. Choose who speaks in each scene.","Seret haiwan atau guna kekunci anak panah. Pilih watak yang bercakap dalam setiap babak.")}</p>
  <div class="row">
    <label>${t("Backdrop","Latar")}<select id="backdrop">${backgrounds.map(n=>`<option>${n}</option>`).join("")}</select></label>
    <label>${t("Speaker","Watak")}<select id="voice">${cast.map(n=>`<option>${n}</option>`).join("")}</select></label>
    <label class="dialog">${t("Dialogue","Dialog")}<input id="dialogue" maxlength="58" autocomplete="off"></label>
  </div>
  <div class="row">
    <button id="add">+ ${t("New scene","Babak baharu")}</button>
    <button id="delete">− ${t("Remove scene","Buang babak")}</button>
    <span id="count"></span>
  </div>
</fieldset>`,
    css: `body{color:#fff1c2;background:repeating-linear-gradient(90deg,#401433 0 25px,#461736 25px 50px)}
main{max-width:940px}
h1,legend{font-family:Georgia,serif;color:#ffda74}
header{margin-bottom:18px}
#play{background:#ffda74;color:#501832;padding:13px 20px;box-shadow:0 4px #c27736;border:0}
#stage{width:100%;max-width:100%;--sky:#92dff8;--far:#95ca6f;--near:#2f995e;position:relative;aspect-ratio:1.85;min-height:318px;overflow:hidden;border:7px solid #c77b37;border-radius:90px 90px 8px 8px;background:#7ce0fc;box-shadow:0 5px #270b21;isolation:isolate}
#stage[data-bg="1"]{--sky:#ffc593;--far:#43b7cc;--near:#ffe197}
#stage[data-bg="2"]{--sky:#353067;--far:#282752;--near:#151535}
#stage:not([data-bg="2"]) .stars,#stage:not([data-bg="1"]) .waves,#stage:not([data-bg="0"]) .orchard{display:none}
.scenery{position:absolute;height:100%;inset:0}
.curtain{position:absolute;inset:0 0 auto;height:17%;background:repeating-linear-gradient(90deg,#bd2442 0 5%,#9e1738 5% 10%);border-radius:0 0 45% 45%;border-bottom:6px solid #ffb545;box-shadow:0 7px #6a10352b}
.curtain::before,.curtain::after{content:"";position:absolute;top:0;height:580%;width:12%;background:#a91137;border-radius:0 0 90% 0;border-right:6px solid #d83345}
.curtain::after{right:0;transform:scaleX(-1)}
.rail{position:absolute;bottom:0;padding:5px 0;background:#a81b3a;color:#ffd750;border-top:4px solid;text-align:center;inset-inline:0;pointer-events:none}
.actor{position:absolute;width:18%;border:0;padding:0;transform:translate(-50%,-50%);touch-action:none;cursor:grab;user-select:none}
.actor::after{content:"";background:#81432e;position:absolute;width:7%;height:620%;left:47%;top:90%;z-index:-1}
.actor svg{pointer-events:none;filter:drop-shadow(1px 4px 1px #2b132233)}
.actor[aria-pressed=true] svg{filter:drop-shadow(0 0 6px #fff494)}
#stage.running .actor[aria-pressed=true] svg{animation:talk .48s alternate infinite}
@keyframes talk{to{transform:translateY(-5%) rotate(5deg)}}
#speech{position:absolute;text-align:center;left:15%;top:12%;width:70%;background:#fff9e6;border-radius:22px;padding:10px 16px;color:#411e39;box-shadow:0 4px #40202b28;font-weight:720;line-height:1.28;pointer-events:none;font-size:clamp(.86rem,2.1vw,1.16rem)}
#speaker{display:block;font-size:.83rem;color:#9f1c46;margin-bottom:3px}
nav{margin:18px 0}
nav button{min-width:43px;border-color:#966478}
nav [aria-current=true]{background:#ffcc67;color:#38152e}
fieldset{border:1px solid #93596b;border-radius:18px;background:#36122d;padding:17px;display:grid;gap:15px;margin:0}
fieldset p{font-size:.92rem;color:#f0d9d6}
legend{padding:0 10px;font-size:1.3rem}
label{display:grid;gap:5px;font-size:.86rem;flex:1 1 155px;font-weight:700}
.dialog{flex:2.5 1 245px}
input,select{color:#3c2332;padding:10px;border-radius:10px;border:none;background:#fff9ee;width:100%;min-height:44px}
#count{margin-left:auto}
@media(max-width:550px){#stage{border-radius:39px 39px 6px 6px;min-height:345px}.actor{width:25%}#speech{left:9%;width:82%}.rail{font-size:.7rem}}`,
    script: `const stage=byId("stage");
const actors=all(".actor");
const cast=${JSON.stringify(cast)};
const scenes=${JSON.stringify(lines)}.map((line,i)=>({
  line, speaker:i, bg:i, spots:[[24,68],[50,65],[76,68]]
}));
let current=0,timer=null;
const scene=()=>scenes[current];
function show(){
  const page=scene();
  stage.dataset.bg=page.bg;
  stage.classList.toggle("running",!!timer);
  byId("speaker").textContent=cast[page.speaker];
  byId("line").textContent=page.line;
  byId("dialogue").value=page.line;
  byId("voice").selectedIndex=page.speaker;
  byId("backdrop").selectedIndex=page.bg;
  byId("editor").disabled=!!timer;
  byId("delete").disabled=scenes.length===1;
  byId("add").disabled=scenes.length>=8;
  byId("count").textContent=scenes.length+" / 8";
  byId("play").textContent=timer?"■ ${t("Stop","Henti")}":"▶ ${t("Play show","Mainkan")}";
  actors.forEach((el,i)=>{
    el.disabled=!!timer;
    el.style.opacity=1;
    el.setAttribute("aria-pressed",i===page.speaker);
    place(i,...page.spots[i]);
  });
  byId("scenes").replaceChildren();
  scenes.forEach((_,i)=>{
    const b=document.createElement("button");
    b.textContent="${t("Scene","Babak")} "+(i+1);
    b.setAttribute("aria-current",i===current);
    b.onclick=()=>{stop();current=i;show();};
    byId("scenes").append(b);
  });
}
function place(i,x,y){
  const left=Math.max(14,Math.min(86,x)),top=Math.max(57,Math.min(73,y));
  scene().spots[i]=[left,top];
  actors[i].style.left=left+"%";
  actors[i].style.top=top+"%";
}
actors.forEach((el,i)=>{
  let offset;
  el.onpointerdown=e=>{
    if(timer || !e.isPrimary) return;
    el.setPointerCapture(e.pointerId);
    const rect=el.getBoundingClientRect();
    offset=[e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2];
  };
  el.onpointermove=e=>{
    if(timer||!el.hasPointerCapture(e.pointerId))return;
    const rect=stage.getBoundingClientRect();
    place(i,(e.clientX-rect.left-offset[0])*100/rect.width,(e.clientY-rect.top-offset[1])*100/rect.height);
  };
  el.onkeydown=e=>{
    const move={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];
    if(!move)return;
    e.preventDefault();
    const [x,y]=scene().spots[i];
    place(i,x+move[0],y+move[1]);
  };
  el.onclick=()=>{if(!timer){scene().speaker=i;show();}};
});
byId("dialogue").oninput=e=>{scene().line=e.target.value;byId("line").textContent=scene().line;};
byId("voice").onchange=e=>{scene().speaker=e.target.selectedIndex;show();};
byId("backdrop").onchange=e=>{scene().bg=e.target.selectedIndex;show();};
byId("add").onclick=()=>{
  if(scenes.length>=8)return;
  const copy={...scene(),line:"",spots:scene().spots.map(point=>point.slice())};
  scenes.splice(++current,0,copy);
  show();
  byId("dialogue").focus();
};
byId("delete").onclick=()=>{
  if(scenes.length===1)return;
  scenes.splice(current,1);
  current=Math.min(current,scenes.length-1);
  show();
};
function stop(){clearInterval(timer);timer=null;}
byId("play").onclick=()=>{
  if(timer){stop();show();return;}
  current=0;
  timer=setInterval(()=>{
    if(current<scenes.length-1) current++;
    else stop();
    show();
  },4200);
  show();
};
show();`};
}
