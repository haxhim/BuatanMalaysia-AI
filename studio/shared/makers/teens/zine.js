export function zine(t) {
  const pages=[
    [t("A city in colour","Kota dalam warna"),t("A small magazine about the things we notice on our way home.","Majalah kecil tentang perkara yang kami perhatikan dalam perjalanan pulang."),0],
    [t("The five o’clock palette","Palet pukul lima"),t("Three colours follow me home. Tangerine from a passing bus, blue from the tiles at the station and pink from a paper kite.","Tiga warna menemani perjalanan pulang. Jingga pada bas yang berlalu, biru pada jubin stesen dan merah jambu pada layang-layang kertas.")+"\n\n"+t("Try drawing your street using only three colours. Which one tells you the most about the place?","Cuba lukis jalan dengan tiga warna sahaja. Warna mana yang paling menggambarkan tempat itu?"),2],
    [t("Songs for a rainy day","Lagu hari hujan"),t("Our first track begins with rain on a zinc roof. A bicycle bell marks the chorus. The last train carries the bass line.","Lagu pertama bermula dengan hujan di atas bumbung zink. Loceng basikal menandakan korus. Tren terakhir membawa rentak bes."),1],
  ];
  const cover=t("Cover","Kulit");
  return {
    title:t("Kertas · Mini magazine","Kertas · Majalah mini"),
    body:`<header class="row split">
  <h1>kertas<span>✳</span></h1>
  <div class="row"><button id="read">${t("Read issue","Baca edisi")}</button><button id="add">＋ ${t("New article","Artikel baharu")}</button></div>
</header>
<section>
  <nav id="pages" aria-label="${t("Page order","Susunan halaman")}"></nav>
  <div class="desk">
    <article>
      <div class="row split mono"><span id="folio"></span><span id="pageNumber"></span></div>
      <div id="mast"></div>
      <svg viewBox="0 0 430 300" aria-hidden="true">
        <defs><pattern id="dot" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="currentColor"/></pattern></defs>
        <rect width="430" height="300" fill="var(--wash)"/>
        <path d="M0 112L430 7V48L0 202Z" fill="url(#dot)"/>
        <g id="art0">
          <circle cx="108" cy="114" r="87" fill="var(--pop)"/>
          <path d="M110 300L148 135L213 110L280 298ZM251 300L284 34L353 18L411 300Z" fill="currentColor"/>
          <path d="M153 163L195 150M150 194L194 181M144 226L191 212M301 61L345 51M302 95L346 86M303 130L350 120M304 166L357 156M299 204L359 192" stroke="#fff7dd" stroke-width="16"/>
          <path d="M0 260L430 213V315H0Z" fill="var(--pop)"/>
          <path d="M6 287L417 238" stroke="currentColor" stroke-width="6" stroke-dasharray="32 20"/>
        </g>
        <g id="art1" transform="rotate(-11 215 150)">
          <rect x="51" y="51" width="330" height="210" rx="18" fill="currentColor"/>
          <rect x="69" y="70" width="294" height="129" rx="8" fill="var(--pop)"/>
          <rect x="101" y="102" width="230" height="68" rx="34" fill="currentColor"/>
          <circle cx="139" cy="136" r="26" fill="#fff7dd"/><circle cx="292" cy="136" r="26" fill="#fff7dd"/>
          <path d="M128 136h22m131 0h22" stroke="currentColor" stroke-width="12"/>
          <path d="M93 257L116 215H317L342 257" fill="#fff7dd"/>
        </g>
        <g id="art2" transform="translate(212 152)">
          ${Array.from({length:10},(_,i)=>`<ellipse cy="-89" rx="36" ry="68" transform="rotate(${i*36})" fill="var(--pop)" stroke="currentColor" stroke-width="4"/>`).join("")}
          <circle r="80" fill="currentColor"/><circle r="65" fill="url(#dot)" color="#fff"/>
          <circle r="38" fill="#fff7dd"/>
        </g>
        <path d="M62 136Q62 204 139 204Q62 204 62 277Q62 204 -9 204Q62 204 62 136" fill="#fff7dd" stroke="currentColor" stroke-width="4"/>
      </svg>
      <h2 id="story"></h2><p id="copy"></p>
    </article>
    <div class="row split turn"><button id="prev" aria-label="${t("Previous page","Halaman sebelumnya")}">←</button><span id="pos"></span><button id="next" aria-label="${t("Next page","Halaman seterusnya")}">→</button></div>
  </div>
  <aside class="stack">
    <div id="branding" class="stack">
      <label>${t("Magazine name","Nama majalah")}<input id="name" value="KOTA" maxlength="18"></label>
      <label>${t("Edition","Edisi")}<input id="edition" maxlength="26" value="${t("Vol. 01 · Weekend","Jilid 01 · Hujung minggu")}"></label>
    </div>
    <label><span id="headline"></span><input id="heading" maxlength="72"></label>
    <label><span class="row split"><span id="label"></span><output id="words"></output></span><textarea id="text" rows="5" maxlength="1200"></textarea></label>
    <div class="row">
      <label class="grow">${t("Illustration","Ilustrasi")}<select id="art">
        <option value="0">${t("City","Kota")}</option><option value="1">${t("Tape","Kaset")}</option><option value="2">${t("Flower","Bunga")}</option>
      </select></label>
      <label class="grow">${t("Ink","Dakwat")}<select id="theme">
        <option value="0">${t("Cobalt","Kobalt")}</option><option value="1">${t("Cherry","Ceri")}</option><option value="2">${t("Moss","Lumut")}</option>
      </select></label>
    </div>
    <div id="organise" class="row"><button id="up" aria-label="${t("Move earlier","Alih ke atas")}">↑</button><button id="down" aria-label="${t("Move later","Alih ke bawah")}">↓</button>
      <button id="cut">${t("Remove article","Buang artikel")}</button>
    </div>
    <button id="undo" hidden>↶ ${t("Restore last article","Pulihkan artikel terakhir")}</button>
  </aside>
</section>`,
    css:`:root{--ink:#222328;--bg:#eeeae1;--accent:#263ab2;--line:#c1bcb3}
body{background-image:linear-gradient(#29221e08 1px,transparent 1px),linear-gradient(90deg,#29221e08 1px,transparent 1px);background-size:19px 19px}
header{padding-bottom:14px;margin-bottom:18px;border-bottom:2px solid}
h1{font:bold italic clamp(40px,5vw,68px)/1 Georgia,serif;letter-spacing:-.08em}
h1 span{color:#f95f40;font-family:system-ui}
button{border-radius:30px}
#add,#read[aria-pressed=true]{background:var(--ink);color:#fff}
section{display:grid;grid-template-columns:1fr 3fr 2fr;gap:clamp(14px,2vw,30px);align-items:start}
nav{display:grid;gap:8px}
nav button{text-align:left;border:1px solid transparent;border-radius:4px;padding:9px 8px;line-height:1.35}
nav button[aria-pressed=true]{background:#ffd954;color:#1f1e19;transform:rotate(-2deg)}
article{color:var(--print);padding:6%;background:#fffcf0;box-shadow:0 2px 0 #bcb9ae,3px 5px 0 #fffcf0,4px 8px 0 #c9c5bc,5px 16px 32px #382f2224;container-type:inline-size}
article svg{margin:14px 0}
article .mono{border-block:2px solid;padding-block:6px;font-size:11px}
#mast{font:1000 30cqi/.95 Arial,sans-serif;text-transform:uppercase;text-align:center;letter-spacing:-.095em}
h2{font:italic bold 10cqi/1 Georgia,serif;letter-spacing:-.06em}
#copy{margin-top:14px;white-space:pre-wrap;font:500 clamp(15px,4.6cqi,20px)/1.45 Georgia,serif;color:#292723}
article.inside #mast{display:none}
article.inside svg{aspect-ratio:2.6;object-fit:cover;background:var(--wash)}
.turn{margin-top:22px;font:12px monospace}
aside{padding:16px;background:#fffcf0;border:1px solid var(--line);border-radius:5px}
aside *{border-radius:3px}
input,textarea,select{background:#fff}
#words{font:12px monospace}
.reading section{display:block}
.reading .desk{width:min(100%,600px);margin:auto}
.reading nav,.reading aside,.reading #add{display:none}
@media(max-width:920px){section{grid-template-columns:1.2fr 1fr}nav{grid-column:1/-1;grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}}
@media(max-width:650px){section{grid-template-columns:1fr}.desk{width:min(100%,445px);margin:auto}}`,
    script:`const pages=${JSON.stringify(pages)}.map(([heading,text,art])=>({heading,text,art,theme:0}));
const themes=[["#1b2ca7","#ffdd37","#ff927e"],["#a0283d","#ff8f93","#ffd9ae"],["#184942","#b8ed77","#91d5c3"]];
let current=0, removed=null;
const paper=document.querySelector("article");
function update(){
  const page=pages[current];
  const brand=id("name").value;
  id("mast").textContent=brand;
  id("mast").style.fontSize=Math.min(36,131/Math.max(1,Array.from(brand).length))+"cqi";
  id("folio").textContent=current ? brand : id("edition").value;
  id("pageNumber").textContent=current?String(current).padStart(2,"0"):"✳";
  id("story").textContent=page.heading;
  id("copy").textContent=page.text;
  id("words").textContent=(page.text.trim().split(/\\s+/).filter(Boolean).length)+" ${t("words","perkataan")}";
  ["--print","--pop","--wash"].forEach((key,i)=>paper.style.setProperty(key,themes[page.theme][i]));
  for(let i=0;i<3;i++)id("art"+i).style.display=i===page.art?"":"none";
  if(current)id("pages").children[current].textContent=current+". "+page.heading;
}
function show(i){
  current=i;
  id("pages").replaceChildren();
  pages.forEach((p,n)=>{
    const tab=button(n?n+". "+p.heading:"${cover}",()=>show(n));
    tab.setAttribute("aria-pressed",n===current);
    id("pages").append(tab);
  });
  for(const key of Object.keys(pages[i]))id(key).value=pages[i][key];
  paper.classList.toggle("inside",i>0);
  id("branding").hidden=i>0;
  id("organise").hidden=!i;
  id("headline").textContent=i?"${t("Article title","Tajuk artikel")}":"${t("Cover line","Tajuk kulit")}";
  id("label").textContent=i?"${t("Article","Artikel")}":"${t("Introduction","Pengenalan")}";
  id("pos").textContent=(i+1)+" / "+pages.length;
  id("prev").disabled=i===0;
  id("next").disabled=id("down").disabled=i===pages.length-1;
  id("up").disabled=i<=1;
  id("add").disabled=pages.length>=13;
  id("undo").hidden=!removed || pages.length>=13;
  update();
}
for(const key of Object.keys(pages[0]))id(key).oninput=e=>{
  pages[current][key]=["art","theme"].includes(key)?+e.target.value:e.target.value;
  update();
};
id("name").oninput=id("edition").oninput=update;
function move(delta){
  const [p]=pages.splice(current,1);
  pages.splice(current+delta,0,p);
  show(current+delta);
}
id("up").onclick=()=>move(-1);
id("down").onclick=()=>move(1);
id("prev").onclick=()=>show(current-1);
id("next").onclick=()=>show(current+1);
id("add").onclick=()=>{
  pages.push({heading:"${t("New story","Kisah baharu")}",text:"",art:pages.length%3,theme:pages[current].theme});
  show(pages.length-1);id("heading").select();
};
id("cut").onclick=()=>{
  removed={index:current,page:pages.splice(current,1)[0]};
  show(current-1);
};
id("undo").onclick=()=>{
  const i=removed.index;pages.splice(i,0,removed.page);removed=null;show(i);
};
id("read").onclick=()=>{
  const on=document.body.classList.toggle("reading");
  id("read").textContent=on?"${t("Edit issue","Sunting edisi")}":"${t("Read issue","Baca edisi")}";
  id("read").setAttribute("aria-pressed",on);
  if(on)show(0);
};
show(0);`,
  };
}
