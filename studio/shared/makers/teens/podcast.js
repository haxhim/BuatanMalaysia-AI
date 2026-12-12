export function podcast(t) {
  const segments=[
    [t("Cold open","Pembukaan"),15,t("Can you make a song using only sounds from the kitchen? Let’s try.","Boleh tak kita cipta lagu dengan bunyi dari dapur sahaja? Jom cuba.")],
    [t("Field notes","Catatan lapangan"),60,t("We started with a spoon and a glass. The glass makes a different note as we add water. What else can carry a tune?","Kami bermula dengan sudu dan gelas. Nadanya berubah apabila air ditambah. Apa lagi yang boleh menghasilkan melodi?")],
    [t("Guest challenge","Cabaran tetamu"),90,t("Give our guest a minute to build a rhythm. Ask which sound surprised them the most.","Beri tetamu seminit untuk mencipta rentak. Tanya bunyi mana yang paling mengejutkan mereka.")],
    [t("Sign-off","Penutup"),20,t("This week, listen for an unexpected rhythm on the way home. See you in the next episode!","Minggu ini, cari rentak yang unik dalam perjalanan pulang. Jumpa lagi dalam episod seterusnya!")],
  ];
  return {
    title:t("Sela · Podcast planner","Sela · Perancang podcast"),
    body:`<header class="row split">
  <div class="row"><svg viewBox="0 0 50 50" aria-hidden="true"><rect width="50" height="50" rx="16" fill="#ff855c"/><path d="M11 22V28M18 14V36M25 8V42M32 18V32M39 23V27" stroke="#321f39" stroke-width="4" stroke-linecap="round"/></svg>
  <h1>Sela</h1></div><span class="mono">${t("Podcast planner","Perancang podcast")}</span>
</header>
<label class="episode">${t("Episode title","Tajuk episod")}<input id="episode" maxlength="80" value="${t("Music in the kitchen","Muzik di dapur")}"></label>
<section class="console">
  <div class="clock">
    <span class="mono" id="stage" role="status"></span>
    <strong id="remaining">00:15</strong>
    <svg viewBox="0 0 360 60" aria-hidden="true">${Array.from({length:60},(_,i)=>{const y=3+Math.abs(Math.sin(i*.28)*Math.cos(i*.65))*24;return `<rect x="${i*6}" y="${30-y}" width="4" rx="2" height="${y*2}"/>`}).join("")}</svg>
    <div class="row"><button id="restart" aria-label="${t("Restart segment","Ulang segmen")}">↺</button><button id="play"></button><button id="skip" aria-label="${t("Next segment","Segmen seterusnya")}">▶▏</button></div>
  </div>
  <div class="prompt">
    <div class="row split"><span class="mono">${t("Cue card","Kad skrip")}</span>
      <div><button id="smaller" aria-label="${t("Smaller text","Kecilkan teks")}">A−</button> <button id="bigger" aria-label="${t("Bigger text","Besarkan teks")}">A+</button></div>
    </div>
    <h2 id="cue"></h2><p id="scriptView"></p>
  </div>
</section>
<div class="row split overview"><strong id="elapsed"></strong><button id="rewind">↺ ${t("Restart episode","Ulang episod")}</button></div>
<div id="bar"></div>
<div class="workspace">
  <div class="stack">
    <div class="row split"><h2>${t("Run sheet","Urutan segmen")}</h2><button id="add">＋ ${t("Segment","Segmen")}</button></div>
    <nav id="list" aria-label="${t("Segments","Segmen")}"></nav>
  </div>
  <fieldset id="editor" class="stack">
    <label>${t("Segment name","Nama segmen")}<input id="title" maxlength="50"></label>
    <label>${t("Duration in seconds","Tempoh dalam saat")}<input id="duration" type="number" min="1" max="1800" step="1" required></label>
    <label>${t("Script","Skrip")}<textarea id="script" rows="5" maxlength="4000"></textarea></label>
    <div class="row"><button id="up" aria-label="${t("Move up","Alih ke atas")}">↑</button><button id="down" aria-label="${t("Move down","Alih ke bawah")}">↓</button><button id="remove">${t("Remove","Buang")}</button></div>
  </fieldset>
</div>
<footer>${t("Rehearsal timer only. No microphone needed. Pause to edit your segments.","Pemasa latihan sahaja. Mikrofon tidak diperlukan. Jeda untuk menyunting segmen.")}</footer>`,
    css:`:root{--bg:#f6f1fa;--ink:#36243f;--line:#dbd1e3;--accent:#793fbb}
header svg{width:47px}
h1{font:900 46px/1 system-ui;letter-spacing:-.085em}
.episode{margin:26px 0 18px;color:#745f7e}
.episode input{padding:0;border:0;font-size:clamp(23px,3.6vw,41px);letter-spacing:-.05em;font-weight:770;color:var(--ink)}
.console,.workspace{display:grid;grid-template-columns:1fr 1.3fr;gap:16px}
.clock,.prompt{border-radius:26px;padding:clamp(14px,2.2vw,28px)}
.clock{background:#352148;color:#fff;display:grid;justify-items:center;align-content:center;text-align:center}
.clock strong{font:800 clamp(52px,8vw,98px)/1.15 ui-monospace,monospace;letter-spacing:-.06em}
.clock svg{max-width:320px;margin-bottom:16px;fill:#816798}
.clock .mono{color:#f4c5ff}
.clock button{border-radius:32px;min-width:42px;border-color:#765493}
#play{color:var(--ink);background:#ff9c75;border:0;padding-inline:22px}
.prompt{background:#e6d3fc}
.prompt h2{margin:12px 0;font-size:18px}
.prompt button{border-color:#baa0dc}
.prompt p{font:25px/1.4 Georgia,serif;white-space:pre-wrap;max-height:235px;overflow:auto}
.overview{margin:14px 0 10px;font:13px monospace}
#bar{display:flex;gap:4px;margin-bottom:26px}
#bar div{height:9px;background:#ded3e6;border-radius:5px}
#list{display:grid;gap:8px}
#list button{background:white;display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;text-align:left;padding:16px 12px}
#list button[aria-pressed=true]{background:#fce0d7;border-color:#e18562}
#list small{font:12px monospace}
fieldset{padding:18px;border-radius:18px;border:1px solid var(--line);margin:0;background:white}
button{border-radius:12px}
#add{color:white;background:var(--accent)}
footer{color:#74647d;font-size:13px;margin-top:16px}
@media(max-width:690px){.console,.workspace{grid-template-columns:1fr}.clock svg{max-width:210px}.prompt p{max-height:170px}}`,
    script:`const segments=${JSON.stringify(segments)}.map(([name,duration,script])=>({name,duration,script}));
let selected=0, offset=0, start=0, timer=null, textSize=25, ended=false;
const time=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,"0")).join(":");
const before=i=>segments.slice(0,i).reduce((sum,s)=>sum+s.duration,0);
function counters(){
  const total=before(segments.length);
  const remaining=segments[selected].duration-offset;
  id("remaining").textContent=time(Math.ceil(remaining));
  id("elapsed").textContent=time(before(selected)+offset)+" / "+time(total);
  const fraction=offset/segments[selected].duration;
  Array.from(document.querySelectorAll(".clock rect")).forEach((r,i)=>r.style.fill=i<60*fraction?"#ff9975":"");
  id("bar").children[selected].style.background="linear-gradient(90deg,#8c4eca "+fraction*100+"%,#d7b6ff 0)";
}
function paint(){
  const item=segments[selected];
  id("cue").textContent=item.name;
  id("scriptView").textContent=item.script;
  id("stage").textContent=ended?"${t("Episode complete","Episod tamat")}":(timer?"${t("Rehearsing","Latihan")}":"${t("Ready","Sedia")}")+" · "+(selected+1)+" / "+segments.length;
  id("play").textContent=timer?"Ⅱ ${t("Pause","Jeda")}":ended?"▶ ${t("Replay","Ulang")}":"▶ ${t("Start","Mula")}";
  id("skip").disabled=selected===segments.length-1;
  id("editor").disabled=!!timer;
  id("up").disabled=!selected;
  id("down").disabled=id("skip").disabled;
  id("remove").disabled=segments.length===1;
  id("add").disabled=!!timer||segments.length>=24;
  id("list").replaceChildren();id("bar").replaceChildren();
  segments.forEach((segment,i)=>{
    const row=button("",()=>go(i));
    row.append(el("small",time(before(i))),el("span",segment.name),el("small",time(segment.duration)));
    row.setAttribute("aria-pressed",i===selected);
    id("list").append(row);
    const bar=el("div");bar.style.flexGrow=segment.duration;
    if(i<selected)bar.style.background="#8c4eca";
    id("bar").append(bar);
  });
  counters();
}
function load(){
  id("title").value=segments[selected].name;
  id("script").value=segments[selected].script;
  id("duration").value=segments[selected].duration;
  id("scriptView").scrollTop=0;
  paint();
}
function pause(){
  clearInterval(timer);timer=null;
}
function go(i){
  pause();selected=i;offset=0;ended=false;load();
}
function tick(){
  offset=(performance.now()-start)/1000;
  while(offset>=segments[selected].duration){
    if(selected===segments.length-1){
      offset=segments[selected].duration;
      ended=true;pause();paint();return;
    }
    offset-=segments[selected].duration;
    start+=segments[selected].duration*1000;
    selected++;
    load();
  }
  counters();
}
id("play").onclick=()=>{
  if(timer){tick();pause();paint();return}
  if(!id("duration").reportValidity())return;
  if(ended)go(0);
  start=performance.now()-offset*1000;
  timer=setInterval(tick,100);paint();
};
id("restart").onclick=()=>go(selected);
id("rewind").onclick=()=>go(0);
id("skip").onclick=()=>{const resume=!!timer;go(selected+1);if(resume)id("play").click()};
id("title").oninput=e=>{segments[selected].name=e.target.value;paint()};
id("script").oninput=e=>{segments[selected].script=e.target.value;id("scriptView").textContent=e.target.value};
id("duration").oninput=e=>{
  if(!e.target.validity.valid)return;
  segments[selected].duration=e.target.valueAsNumber;
  offset=0;ended=false;paint();
};
function resize(amount){
  textSize=Math.max(16,Math.min(48,textSize+amount));
  id("scriptView").style.fontSize=textSize+"px";
}
id("smaller").onclick=()=>resize(-3);id("bigger").onclick=()=>resize(3);
id("add").onclick=()=>{
  segments.push({name:"${t("New segment","Segmen baharu")}",duration:30,script:""});
  go(segments.length-1);id("title").select();
};
id("remove").onclick=()=>{segments.splice(selected,1);go(Math.max(0,selected-1))};
function move(delta){
  const [segment]=segments.splice(selected,1);
  segments.splice(selected+delta,0,segment);
  go(selected+delta);
}
id("up").onclick=()=>move(-1);
id("down").onclick=()=>move(1);
load();`,
  };
}
