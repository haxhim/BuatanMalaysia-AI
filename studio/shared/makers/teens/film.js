export function film(t) {
  const names = [t("Station","Stesen"),t("Old town","Pekan lama"),t("Rooftop","Bumbung"),t("Coast","Pantai")];
  const shots = [t("Wide shot","Syot luas"),t("Medium shot","Syot sederhana"),t("Close-up","Syot dekat")];
  const scenes = [
    [t("The last train","Tren terakhir"),0,5,0,t("A train leaves before Nuri reaches the platform.","Tren berangkat sebelum Nuri sampai ke platform.")],
    [t("An unexpected walk","Berjalan kaki"),1,4,1,t("Nuri takes a shortcut through the old shops.","Nuri mengambil jalan pintas melalui kedai lama.")],
    [t("Above the city","Di atas kota"),2,6,0,t("From the roof, she spots a light on the horizon.","Dari bumbung, dia ternampak cahaya di ufuk.")],
    [t("First light","Fajar"),3,6,1,t("The city fades into the sound of waves.","Bunyi ombak menggantikan hiruk-pikuk kota.")],
  ];
  return {
    title: t("Layar · Film storyboard","Layar · Papan cerita filem"),
    body: `<header class="row split">
  <strong class="mono">◩ LAYAR &nbsp; / &nbsp; ${t("Storyboard","Papan cerita")}</strong>
  <output class="mono" id="total"></output>
</header>
<input id="film" aria-label="${t("Film title","Tajuk filem")}" maxlength="50" value="${t("Before sunrise","Sebelum fajar")}">
<div class="work">
  <div>
    <figure><canvas id="frame" width="960" height="540" aria-label="${t("Scene preview","Pratonton babak")}"></canvas>
      <figcaption id="caption"></figcaption></figure>
    <div class="row player"><button id="play">▶ ${t("Play","Main")}</button>
      <input class="grow" aria-label="${t("Timeline","Garis masa")}" id="timeline" type="range" min="0" step="0.05" value="0">
      <output class="mono" id="time"></output></div>
  </div>
  <aside class="stack">
    <div class="row split"><strong class="mono" id="number"></strong>
      <div class="row"><button id="left" aria-label="${t("Move earlier","Alih ke kiri")}">←</button><button id="right" aria-label="${t("Move later","Alih ke kanan")}">→</button></div>
    </div>
    <label>${t("Scene title","Tajuk babak")}<input id="title" maxlength="48"></label>
    <div class="row"><label class="grow">${t("Location","Lokasi")}<select id="place">${names.map((n,i)=>`<option value="${i}">${n}</option>`).join("")}</select></label>
      <label class="grow">${t("Framing","Pembingkaian")}<select id="shot">${shots.map((n,i)=>`<option value="${i}">${n}</option>`).join("")}</select></label></div>
    <label><span>${t("Duration","Tempoh")} · <output id="length"></output></span><input type="range" id="seconds" min="1" max="30"></label>
    <label>${t("Action and dialogue","Aksi dan dialog")}<textarea id="notes" rows="3" maxlength="450"></textarea></label>
    <div class="row"><button id="duplicate">${t("Duplicate","Gandakan")}</button><button id="remove">${t("Cut scene","Buang babak")}</button></div>
  </aside>
</div>
<section><div class="row split"><h2>${t("Scene sequence","Urutan babak")}</h2><button id="add">＋ ${t("Add scene","Tambah babak")}</button></div>
  <div id="rail"></div><div id="strip"></div>
</section>`,
    css: `:root{--bg:#1e201e;--ink:#fff3d8;--line:#50514b;--accent:#ffb575;color-scheme:dark}
header {color:var(--accent);padding-bottom:14px;border-bottom:1px solid var(--line)}
#film {font:italic bold clamp(28px,5vw,62px) Georgia,serif;letter-spacing:-.045em;padding:16px 0 22px;border:0}
.work {display:grid;grid-template-columns:1.9fr 1fr;gap:24px}
figure {position:relative;background:black;border-block:14px solid #10110f}
figcaption {position:absolute;bottom:6%;left:6%;right:6%;text-align:center;text-shadow:0 1px 5px black;color:white;font:bold clamp(16px,2vw,24px) Georgia,serif}
.player {padding:12px 0}
.player .grow {flex-basis:70px}
#play,#add {background:var(--accent);color:#271b14}
aside {padding:16px;background:#2c2e2a;border-radius:12px;gap:9px!important}
aside input,select,textarea {background:#1e201e;padding:7px}
#number {color:var(--accent)}
section {margin-top:25px}
#rail {display:flex;gap:3px;margin:15px 0 9px}
#rail span {height:7px;border-radius:2px;background:#736d64}
#rail .active {background:var(--accent)}
#strip {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px}
#strip button {display:grid;text-align:left;align-content:start;gap:8px;padding:7px;background:#282824}
#strip button[aria-pressed=true] {color:var(--accent);border-color:var(--accent)}
#strip small {font:12px monospace;color:#d1c9b7}
@media(max-width:760px){.work{grid-template-columns:1fr;gap:6px}#strip{grid-template-columns:repeat(2,1fr)}}
`,
    script: `const scenes = ${JSON.stringify(scenes)}.map(([title,place,seconds,shot,notes])=>({title,place,seconds,shot,notes}));
const sceneLabel = "${t("Scene","Babak")}";
const playLabel = "▶ ${t("Play","Main")}";
let index=0, position=0, running=false, startTime, frame;
const startOf = i => scenes.slice(0,i).reduce((s,c)=>s+c.seconds,0);
const total = () => startOf(scenes.length);
const clock = seconds => [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,"0")).join(":");

// A set of original backgrounds, drawn at the same scale for film and thumbnails.
function paint(canvas, scene, progress=0) {
  const c=canvas.getContext("2d"), place=scene.place;
  const [sky,light,far,near] = [
    ["#485174","#f59c68","#975568","#282739"],["#423774","#e59099","#734674","#252540"],
    ["#072846","#629ea1","#29516b","#142136"],["#e4866d","#ffe099","#538f94","#173b4b"]
  ][place];
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const zoom=[1,1.24,1.62][scene.shot] + progress*.05;
  c.save();
  c.scale(canvas.width/960,canvas.height/540);
  c.translate(480,270); c.scale(zoom,zoom); c.translate(-480,-270);
  const grad=c.createLinearGradient(0,0,0,400);
  grad.addColorStop(0,sky);grad.addColorStop(1,light);
  rect(0,0,960,540,grad);
  c.fillStyle=place===2?"#e9fff5":"#fff1aa";
  c.beginPath();c.arc(place===3?500:650,place===3?255:164,73,0,Math.PI*2);c.fill();
  for(let i=0;i<22;i++){
    const y=305+72*Math.sin(i*13.3);
    rect(i*49-15,y,50,400,far);
    for(let j=0;j<3;j++) rect(i*49-7+j*10,y+15,5,11,light);
  }
  if(place===3){
    rect(0,292,960,248,far);
    for(let i=0;i<50;i++) rect(445+Math.sin(i*7)*84,297+i*4,50+i*2,2,light);
    c.fillStyle=near;c.beginPath();c.moveTo(0,340);c.lineTo(510,540);c.lineTo(0,540);c.fill();
  } else if(place===0){
    rect(0,439,960,101,near);rect(0,439,960,6,light);
    for(let i=-1;i<4;i++){
      const x=i*345+progress*310;
      rect(x,248,339,164,"#ede1c2");rect(x,354,339,24,"#e6553f");
      for(let j=0;j<4;j++) rect(x+18+j*78,274,65,53,near);
      rect(x,401,339,24,near);
    }
  } else if(place===1){
    for(let i=0;i<6;i++){
      rect(165*i,180+(i%2)*24,155,370,near);
      rect(165*i+12,249,131,46,i%2?"#fe7044":"#ffc679");
      for(let j=0;j<4;j++)rect(165*i+31+j*26,259,13,23,near);
      rect(165*i+18,330,121,111,far);
    }
    rect(0,441,960,100,near);
  } else {
    for(let i=0;i<75;i++)rect((i*71)%960,(i*i*33)%205,2,2,"#fff");
    rect(0,392,960,148,near);rect(0,299,960,8,near);
    for(let i=0;i<14;i++)rect(i*78,302,7,96,near);
  }
  c.fillStyle="#101520";
  c.beginPath();c.arc(331,292,25,0,Math.PI*2);c.fill();
  c.beginPath();c.moveTo(282,454);c.quadraticCurveTo(302,163,384,454);c.fill();
  rect(309,300,48,10,"#f35b43");rect(316,317,16,45,"#f35b43");
  c.restore();
}
function strip(){
  id("rail").replaceChildren(); id("strip").replaceChildren();
  scenes.forEach((scene,i)=>{
    const segment=el("span");segment.style.flexGrow=scene.seconds;
    id("rail").append(segment);
    const item=button("",()=>{stop();seek(startOf(i))});
    const canvas=el("canvas");canvas.width=320;canvas.height=180;
    paint(canvas,scene);
    item.append(canvas,el("small",clock(startOf(i))+" · "+scene.seconds+" s"),el("span",(i+1)+". "+scene.title));
    id("strip").append(item);
  });
  id("timeline").max=total();
  id("total").textContent=scenes.length+" ${t("scenes","babak")} / "+clock(total());
  seek(startOf(index));
}
function seek(seconds){
  position=Math.min(seconds,total());
  index=scenes.findIndex((_,i)=>position<startOf(i+1));
  if(index<0)index=scenes.length-1;
  const scene=scenes[index];
  paint(id("frame"),scene,(position-startOf(index))/scene.seconds);
  id("timeline").value=position;
  id("time").textContent=clock(position);
  id("caption").textContent=scene.title;
  for(const key of Object.keys(scene)) if(document.activeElement!==id(key)) id(key).value=scene[key];
  id("length").textContent=scene.seconds+" s";
  id("number").textContent=sceneLabel+" "+(index+1);
  id("left").disabled=index===0;id("right").disabled=index===scenes.length-1;
  id("remove").disabled=scenes.length===1;
  id("add").disabled=id("duplicate").disabled=scenes.length>=18;
  scenes.forEach((_,i)=>{
    id("strip").children[i].setAttribute("aria-pressed",i===index);
    id("rail").children[i].classList.toggle("active",i===index);
  });
}
function stop(){
  running=false;cancelAnimationFrame(frame);id("play").textContent=playLabel;
}
function loop(){
  seek((performance.now()-startTime)/1000);
  if(position>=total())stop();else frame=requestAnimationFrame(loop);
}
id("play").onclick=()=>{
  if(running)return stop();
  if(position>=total())position=0;
  running=true;id("play").textContent="Ⅱ ${t("Pause","Jeda")}";
  startTime=performance.now()-position*1000;loop();
};
id("timeline").oninput=e=>{stop();seek(+e.target.value)};
for(const key of Object.keys(scenes[0])) {
  id(key).onfocus=stop;
  id(key).oninput=e=>{
    stop();
    scenes[index][key]=["title","notes"].includes(key)?e.target.value:+e.target.value;
    if(key!=="notes")strip();
  };
}
function move(delta){
  stop();
  const [scene]=scenes.splice(index,1);
  index+=delta;scenes.splice(index,0,scene);strip();
}
function insert(scene){
  stop();scenes.splice(++index,0,scene);strip();id("title").select();
}
id("left").onclick=()=>move(-1);
id("right").onclick=()=>move(1);
id("duplicate").onclick=()=>insert({...scenes[index]});
id("add").onclick=()=>insert({title:sceneLabel+" "+(scenes.length+1),place:0,seconds:4,shot:0,notes:""});
id("remove").onclick=()=>{stop();scenes.splice(index,1);index=Math.min(index,scenes.length-1);strip()};
strip();`,
  };
}
