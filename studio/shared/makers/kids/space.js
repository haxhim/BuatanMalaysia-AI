export function space(t) {
  const title=t("Orbit Lab","Makmal Orbit");
  // Orbital period in Earth days, from NASA NSSDC Planetary Fact Sheet.
  const planets=[
    [t("Mercury","Utarid"),88,"#bca7a0",3.5],
    [t("Venus","Zuhrah"),224.7,"#f3ae6a",4.3],
    [t("Earth","Bumi"),365.2,"#259dee",4.6],
    [t("Mars","Marikh"),687,"#ee705a",4],
    [t("Jupiter","Musytari"),4331,"#f8c28d",7.6],
    [t("Saturn","Zuhal"),10747,"#e2b672",6],
    [t("Uranus","Uranus"),30589,"#70e7eb",5],
    [t("Neptune","Neptun"),59800,"#5073ed",5]
  ];
  return {title,
    body: `<header class="row spread">
  <h1>${title}</h1>
  <div class="clock"><span class="kicker">${t("Earth days","Hari Bumi")}</span> <output id="date">0</output></div>
</header>
<div class="universe">
  <div id="map">
    <svg viewBox="0 0 500 500" aria-hidden="true">
      <defs><radialGradient id="sun"><stop stop-color="#fffad8"/><stop offset=".76" stop-color="#ffd25a"/><stop offset="1" stop-color="#fd701c"/></radialGradient></defs>
      ${Array.from({length:125},(_,i)=>`<circle cx="${(i*71)%500}" cy="${(i*i*139+5)%500}" r="${.55+i%4*.18}" fill="#d2dcfc" opacity=".72"/>`).join("")}
      ${planets.map((_,i)=>`<circle class="orbit" cx="250" cy="250" r="${47+i*26}" fill="none"/>`).join("")}
      <circle id="sunlight" cx="250" cy="250" r="26" fill="url(#sun)"/>
    </svg>
    ${planets.map(([name,,c,size],i)=>`<button class="world" style="--tint:${c};--size:${size}%" title="${name}" aria-label="${name}"><span class="globe p${i}"></span></button>`).join("\n")}
  </div>
  <aside>
    <div class="row">
      <div id="portrait" aria-hidden="true"></div>
      <div><div class="kicker" id="order"></div><h2 id="name"></h2></div>
    </div>
    <p id="year"></p>
    <div class="row spread"><span>${t("Orbits completed","Orbit lengkap")}</span><strong id="laps"></strong></div>
    <progress id="cycle" max="1" aria-label="${t("Orbit progress","Kemajuan orbit")}"></progress>
    <div class="planets">${planets.map(([name,,c])=>`<button style="--tint:${c}">${name}</button>`).join("")}</div>
    <button id="jump">+ ${t("One orbit","Satu orbit")}</button>
  </aside>
</div>
<footer class="row">
  <button id="play"></button>
  <label>${t("Days per second","Hari sesaat")} <output id="rate"></output>
    <input id="speed" type="range" min="0" max="5" value="2">
  </label>
  <button id="reset">↺ ${t("Day zero","Hari sifar")}</button>
</footer>
<p class="note">${t("Choose a planet. Compare how many orbits it makes in one Earth year. Circular paths with illustrative sizes, spacing and starting positions.","Pilih planet. Bandingkan bilangan orbitnya dalam setahun di Bumi. Laluan bulat, saiz, jarak dan kedudukan awal sekadar ilustrasi.")}</p>`,
    css: `body{color:#effaff;background:radial-gradient(ellipse at 22% 24%,#222558,transparent 61%),#080e24;min-height:100vh}
header{margin-bottom:15px}
.kicker{color:#8de7ed}
.clock{display:flex;gap:12px;align-items:center}
output,strong{font:700 1rem ui-monospace,monospace;color:#a0f8ff}
#date{font-size:1.42rem}
.universe{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(285px,1fr);gap:22px;align-items:center}
#map{position:relative;width:100%;max-width:625px;margin:auto}
.orbit{stroke:#69719680;stroke-width:.9}
.orbit.lit{stroke:#6debff;stroke-width:1.6;stroke-dasharray:4 3}
#sunlight{filter:drop-shadow(0 0 13px #ff9939)}
.world{position:absolute;left:50%;top:50%;min-height:0;width:var(--size);aspect-ratio:1;border:0;padding:0;transform:translate(-50%,-50%);border-radius:50%}
.world[aria-pressed=true]{outline:2px solid #72ffff;outline-offset:4px}
.globe{position:relative;display:block;width:100%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 26% 25%,#ffffff62,transparent 32%,#070c3530 55%,#010719bc 89%),var(--texture,linear-gradient(135deg,#0000,#0000)),var(--tint)}
.p0,.p3{--texture:radial-gradient(circle at 53% 26%,#26183e44 8%,transparent 9%),radial-gradient(circle at 30% 69%,#35152638 14%,transparent 15%)}
.p2{--texture:radial-gradient(ellipse at 65% 33%,#60cd89 18%,transparent 20%),radial-gradient(ellipse at 24% 56%,#74d699 20%,transparent 21%)}
.p4,.p5,.p1{--texture:repeating-linear-gradient(12deg,#ffffff55 0% 9%,transparent 10% 19%,#8336244a 20% 28%)}
.p5::after{content:"";position:absolute;inset:28% -32%;border:3px solid #fbd58e;border-top-color:transparent;border-radius:50%;transform:rotate(-21deg)}
aside,footer{background:#151d3fd9;border:1px solid #3c4a75;border-radius:22px;padding:clamp(14px,2vw,23px)}
#portrait{width:26%;margin-right:12px}
#year{margin:22px 0 14px;color:#bed1f3}
progress{width:100%;height:10px;accent-color:#73e1ed}
.planets{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:17px 0}
button{border-color:#3b5283}
.planets button{font-size:.87rem;padding:8px;text-align:left}
.planets button::before{display:inline-block;content:"";width:9px;height:9px;background:var(--tint);border-radius:50%;margin-right:7px}
.planets [aria-pressed=true],#jump{border-color:#6ff3f0;color:#a5f8f6;background:#26506b66}
#jump{width:100%}
#play{background:#99edf9;color:#071535;min-width:108px}
footer{margin:18px 0}
label{display:flex;gap:10px;align-items:center;flex-wrap:wrap;flex:1 1 210px}
input{accent-color:#99edf9;flex:1 1 115px}
.note{color:#abbfdb;font-size:.86rem}
@media(max-width:740px){.universe{display:contents}main{display:flex;flex-direction:column}aside{order:2}.note{order:3;margin-top:16px}footer{order:1}#map{max-width:480px}label{order:3;flex-basis:100%}}`,
    script: `// Each entry holds name, period (Earth days), tint and display size.
const planets=${JSON.stringify(planets)};
const speeds=[1,5,20,90,365,1200];
const worlds=all(".world"), rings=all(".orbit"), buttons=all(".planets button");
let day=0, selected=2, last, frame;
const format = n => Math.floor(n).toLocaleString("${t("en","ms")}");
function draw(){
  worlds.forEach((el,i)=>{
    const angle=i*2.4-day*2*Math.PI/planets[i][1];
    const r=(47+26*i)/5;
    el.style.left=(50+r*Math.cos(angle))+"%";
    el.style.top=(50+r*Math.sin(angle))+"%";
  });
  const years=day/planets[selected][1];
  byId("date").textContent=format(day);
  byId("laps").textContent=format(years+1e-9);
  byId("cycle").value=years%1;
}
function choose(i){
  selected=i;
  const [name,period,tint]=planets[i];
  byId("name").textContent=name;
  byId("order").textContent="${t("Planet","Planet")} "+(i+1);
  byId("year").textContent="${t("One orbit takes about ","Satu orbit mengambil kira-kira ")}"+period.toLocaleString("${t("en","ms")}")+" ${t("Earth days.","hari Bumi.")}";
  byId("portrait").style.setProperty("--tint",tint);
  byId("portrait").replaceChildren(worlds[i].firstElementChild.cloneNode(true));
  rings.forEach((r,j)=>r.classList.toggle("lit",j===i));
  for(const list of [buttons,worlds]) list.forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
  draw();
}
function tick(now){
  day+=Math.min(100,now-last)*speeds[Number(byId("speed").value)]/1000;
  last=now;
  draw();
  frame=requestAnimationFrame(tick);
}
function run(playing){
  cancelAnimationFrame(frame);
  frame=null;
  if(playing){last=performance.now();frame=requestAnimationFrame(tick);}
  byId("play").textContent=playing?"Ⅱ ${t("Pause","Jeda")}":"▶ ${t("Play","Main")}";
}
for(const list of [buttons,worlds]) list.forEach((el,i)=>el.onclick=()=>choose(i));
byId("speed").oninput=()=>byId("rate").textContent=speeds[Number(byId("speed").value)];
byId("play").onclick=()=>run(!frame);
byId("jump").onclick=()=>{run(false);day+=planets[selected][1];draw();};
byId("reset").onclick=()=>{run(false);day=0;draw();};
byId("speed").oninput();
choose(2);
run(!matchMedia("(prefers-reduced-motion: reduce)").matches);`};
}
