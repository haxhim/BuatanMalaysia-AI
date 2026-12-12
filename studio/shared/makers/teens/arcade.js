export function arcade(t) {
  return {
    title:t("Laju · Neon runner","Laju · Larian neon"),
    body:`<header class="row split">
  <div><span class="mono">${t("Neon runner","Larian neon")} / KL</span><h1>LAJU<span>!</span></h1></div>
  <div class="row stats">
    <div>${t("Score","Skor")}<strong id="score">00000</strong></div>
    <div>${t("Best","Terbaik")}<strong id="best">00000</strong></div>
    <div>◆ ${t("Gems","Permata")}<strong id="gems">00</strong></div>
  </div>
</header>
<section>
  <canvas id="game" width="1000" height="500" tabindex="0" aria-label="${t("Rooftop run. Jump over barriers and collect gems.","Larian atas bumbung. Lompat melepasi penghadang dan kutip permata.")}"></canvas>
  <div id="banner"><h2 id="headline">${t("Chase the skyline","Kejar cahaya kota")}</h2>
    <button id="start">▶ ${t("Start run","Mula berlari")}</button>
  </div>
</section>
<div class="row controls">
  <button id="jump" class="grow" disabled>↑ ${t("Jump","Lompat")}</button>
  <button id="pause" disabled>Ⅱ ${t("Pause","Jeda")}</button>
  <button id="reset">↻ ${t("Restart","Mula semula")}</button>
</div>
<p id="status" role="status">${t("Tap the scene or press Space to jump. Jump again in the air to reach higher gems.","Sentuh skrin permainan atau tekan bar ruang untuk melompat. Lompat sekali lagi di udara untuk mencapai permata tinggi.")}</p>
<footer class="row split mono"><span>◆ +25 &nbsp; / &nbsp; ${t("Gem","Permata")}</span><span id="pace">1.0×</span></footer>`,
    css:`:root { --bg:#0b091c;--ink:#eff6ff;--line:#43356b;--accent:#3af2f3;color-scheme:dark }
body {background:radial-gradient(ellipse at 50% 30%,#291749,transparent 67%),var(--bg);min-height:100vh}
header {margin-bottom:18px}
h1 {font:italic 1000 clamp(44px,7vw,80px)/1 "Arial Black",Arial,sans-serif;letter-spacing:-.085em;text-shadow:4px 4px #6a38ff}
h1 span {color:#ff658d}
.mono,footer,#gems {color:var(--accent)}
.stats {gap:clamp(16px,4vw,48px);font:700 12px monospace;text-transform:uppercase;color:#b7a9df}
.stats strong {display:block;color:white;font:800 clamp(18px,3vw,32px) monospace}
section {position:relative;border:2px solid #574192;box-shadow:0 0 42px #611ccb33;border-radius:16px;overflow:hidden}
#game {touch-action:manipulation;cursor:pointer;aspect-ratio:2/1}
#banner {position:absolute;inset:0;display:grid;justify-items:center;align-content:center;gap:clamp(10px,3vw,26px);background:#15063147;text-align:center;padding:6px}
h2 {font-size:clamp(21px,4.4vw,56px);text-shadow:0 4px 1px #311179,0 0 14px #160925;letter-spacing:-.045em;font-weight:950;font-style:italic}
button {background:#231a40;font-family:monospace;min-height:48px}
#start,#jump {background:var(--accent);color:#130c27;border:0;box-shadow:0 4px #11707d;font-size:16px;padding-inline:22px}
.controls {margin:16px 0}
#jump {touch-action:manipulation}
p {color:#cec5eb;font-size:15px}
footer {border-top:1px solid var(--line);padding-top:16px;margin-top:20px}
@media(max-width:490px){#jump{flex-basis:100%}.controls button{flex-grow:1}#start{min-height:36px}.stats{width:100%;justify-content:space-between}}`,
    script:`const canvas=id("game"), ctx=canvas.getContext("2d");
const floor=410, runner=142, baseSpeed=325;
let state="ready", score=0, best=0, gems=0, speed=baseSpeed, distance=0;
let height=0, velocity=0, jumps=0, obstacles=[], prizes=[], dust=[];
let last, animation;
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function line(x,y,u,v,color,width=2){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function polygon(points,color){
  ctx.fillStyle=color;ctx.beginPath();
  for(const [x,y] of points) ctx.lineTo(x,y);
  ctx.closePath();ctx.fill();
}
function skyline(){
  const sky=ctx.createLinearGradient(0,0,0,floor);
  sky.addColorStop(0,"#120c44");sky.addColorStop(.6,"#8834b1");sky.addColorStop(1,"#f86892");
  rect(0,0,1000,500,sky);
  for(let i=0;i<90;i++){
    const x=(i*313-distance*.04%1000+1000)%1000;
    rect(x,i*i*13%234,2+i%3,2+i%3,i%2?"#fe9ffe":"#dad6ff");
  }
  ctx.save();
  ctx.beginPath();ctx.arc(692,197,115,0,Math.PI*2);ctx.clip();
  const sun=ctx.createLinearGradient(0,76,0,304);
  sun.addColorStop(0,"#ffe788");sun.addColorStop(1,"#ff3e88");
  for(let i=0;i<20;i++)rect(568,80+i*13,248,14-i*.5,sun);
  ctx.restore();
  for(let layer=0;layer<2;layer++){
    for(let i=0;i<19;i++){
      const x=i*61-(distance*(layer ? .24 : .1))%(19*61);
      const left=x < -61 ? x+19*61 : x;
      const y=(layer?290:214)+(i*i*7+layer*11)%99;
      const wall=layer?"#170f38":"#392068";
      rect(left,y,60,410-y,wall);
      if(i===6||i===7){
        for(let j=0;j<5;j++)rect(left+j*5,130-j*14,58-j*10,y-115+j*14,wall);
        line(left+28,90,left+28,32,"#947bff",3);
        if(i===6)rect(left+35,169,104,14,wall);
      }
      for(let j=0;j<5;j++)for(let k=0;k<4;k++){
        if((j+k+i)%3)rect(left+7+k*13,y+j*16+13,5,7,layer?"#383580":"#bb70c0");
      }
    }
  }
  rect(0,floor,1000,90,"#161337");
  for(let i=0;i<12;i++){
    const x=i*100-distance%100;
    line(x,floor,x-45,500,"#402567");
  }
  for(let i=0;i<4;i++)rect(0,floor+8+i*i*7,1000,2,"#50247c");
  rect(0,floor,1000,6,"#55fbf0");
}
function cat(){
  ctx.save();ctx.translate(runner,floor-height);
  const phase=Math.sin(distance/19),stride=jumps?8:phase*10;
  if(jumps)ctx.rotate(-velocity*.00013);
  line(-9,-21,-33,-27+phase*6,"#ff835d",9);line(-33,-27+phase*6,-40,-44,"#ff835d",9);
  rect(-14,-32,32,23,"#d4faff");
  rect(-14+stride,-10,13,10,"#ffb153");rect(8-stride,-10,13,10,"#ffb153");
  polygon([[-19,-52],[-19,-80],[-4,-66],[10,-66],[26,-80],[26,-54]],"#fc915d");
  rect(-22,-64,51,33,"#ffad64");rect(-12,-58,43,21,"#181738");
  rect(-3,-54,6,12,"#69fff2");rect(19,-54,6,12,"#69fff2");
  rect(-20,-34,39,8,"#ee276d");
  polygon([[-17,-35],[-58,-39+phase*5],[-46,-30],[-54,-22],[-17,-28]],"#ff3782");
  ctx.restore();
}
function draw(){
  skyline();
  obstacles.forEach(({x,w,h})=>{
    rect(x,floor-h,w,h,"#fa417b");rect(x+5,floor-h+6,w-10,h-8,"#521b54");
    for(let i=12;i<h-8;i+=16)line(x+6,floor-i,x+w-6,floor-i-10,"#ff83a5",5);
  });
  prizes.forEach(({x,y})=>{
    polygon([[x,y-16],[x+13,y],[x,y+16],[x-13,y]],"#ffdc52");
    polygon([[x,y-11],[x+8,y],[x,y+2],[x-8,y]],"#fffadb");
  });
  dust.forEach(p=>rect(p.x,p.y,6,6,"#fff7a4"));
  cat();
}
function populate(x){
  const h=52+Math.floor(Math.random()*4)*11;
  obstacles.push({x,h,w:38+Math.floor(Math.random()*3)*7});
  prizes.push({x:x+19,y:floor-h-64},{x:x+178,y:floor-(Math.random()>.52?236:75)});
}
function hud(){
  score=Math.floor(distance/19)+gems*25;
  best=Math.max(score,best);
  id("score").textContent=String(score).padStart(5,"0");
  id("best").textContent=String(best).padStart(5,"0");
  id("gems").textContent=String(gems).padStart(2,"0");
  id("pace").textContent=(speed/baseSpeed).toFixed(1)+"×";
}
function update(dt){
  speed=Math.min(580,baseSpeed+distance/48);
  const travel=speed*dt;
  distance+=travel;
  velocity-=1880*dt;height+=velocity*dt;
  if(height<=0){height=0;jumps=0;velocity=0}
  for(const o of obstacles){
    o.x-=travel;
    if(o.x<runner+17 && o.x+o.w>runner-14 && height<o.h-3)finish("over");
  }
  obstacles=obstacles.filter(o=>o.x>-70);
  const previous=obstacles.at(-1).x;
  if(previous<850)populate(previous+490+Math.random()*190);
  prizes=prizes.filter(p=>{
    p.x-=travel;
    if(Math.abs(p.x-runner)<37 && Math.abs(p.y-(floor-height-38))<49){
      gems++;
      for(let i=0;i<10;i++)dust.push({...p,dx:Math.cos(i*2)*90,dy:Math.sin(i*2)*110,life:.32});
      return false;
    }
    return p.x>-24;
  });
  dust=dust.filter(p=>{p.x+=p.dx*dt-travel*.25;p.y+=p.dy*dt;p.life-=dt;return p.life>0});
}
function frame(now){
  let delta=Math.min(.06,(now-last)/1000);last=now;
  while(delta>0 && state==="run"){
    const dt=Math.min(delta,1/120);update(dt);delta-=dt;
  }
  draw();hud();
  if(state==="run")animation=requestAnimationFrame(frame);
}
function begin(reset){
  cancelAnimationFrame(animation);
  if(reset){
    distance=gems=height=velocity=jumps=0;speed=baseSpeed;obstacles=[];prizes=[];dust=[];
    populate(820);
  }
  state="run";id("banner").hidden=true;
  id("pause").disabled=id("jump").disabled=false;
  canvas.focus({preventScroll:true});
  last=performance.now();animation=requestAnimationFrame(frame);
}
function finish(mode){
  state=mode;cancelAnimationFrame(animation);
  hud();id("banner").hidden=false;
  id("pause").disabled=id("jump").disabled=true;
  id("headline").textContent=mode==="over"?"${t("Score","Skor")} "+score:"${t("Paused","Dijeda")}";
  id("start").textContent=mode==="over"?"↻ ${t("Run again","Cuba lagi")}":"▶ ${t("Resume","Sambung")}";
}
function jump(){
  if(state==="run" && jumps<2){velocity=jumps?625:750;jumps++}
}
id("start").onclick=()=>begin(state!=="pause");
id("reset").onclick=()=>begin(true);
id("pause").onclick=()=>finish("pause");
id("jump").onclick=jump;
canvas.onpointerdown=jump;
document.addEventListener("keydown",e=>{
  if(e.target.tagName==="BUTTON" && e.code==="Space")return;
  if(["Space","ArrowUp","KeyW"].includes(e.code)){
    e.preventDefault();
    if(!e.repeat)jump();
  }
  if(e.key==="Escape" && state==="run")finish("pause");
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="run")finish("pause")});
populate(780);draw();hud();`,
  };
}
