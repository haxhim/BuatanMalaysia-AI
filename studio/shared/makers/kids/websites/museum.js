// Six paper-cut specimens drawn in a 200-unit display case.
function specimens() {
  const repeat = (n, make) => Array.from({ length:n }, (_, i) => make(i)).join("");
  const arc = (a, r) => [100 + r * Math.cos(a), 100 + r * Math.sin(a)].map(n=>n.toFixed(1)).join(" ");
  const shell = repeat(46, i => {
    const a = 1.4 - i * .26, b = a - .26, r = 91 * .939 ** i;
    return `<path fill="${i%2 ? "#f9b659":"#ffdc92"}" d="M${arc(a,r)} Q${arc(a-.13,r)} ${arc(b,r*.939)} Q${arc(b+.09,r*.78)} ${arc(b,r*.205)} L${arc(a,r*.219)} Q${arc(a+.09,r*.81)} ${arc(a,r)}Z"/>`;
  });
  const foot = '<path fill="#d58e51" d="M-12 27Q-25 14-23-7L-34-51Q-10-28-9-13Q-12-52 0-62Q15-39 9-13L35-46Q38-30 23-3Q22 29 12 27L4 36Z"/>';
  const tunnels = 'M31 42Q44 60 42 93Q41 131 77 131H135Q162 126 162 92L166 45M93 129Q86 166 122 171L154 175M116 130Q114 79 85 78Q70 78 71 44';
  return [
    `<circle cx="100" cy="100" r="10" fill="#a7482c"/>${shell}<circle cx="100" cy="100" r="5" fill="#ffce81"/>`,
    `<g fill="#95c4ae" transform="rotate(18 100 100)">
      <path d="M36 71Q31 16 100 13Q169 16 164 71L150 132Q146 176 100 189Q54 176 50 132Z"/>
      <path d="M44 65Q70 68 81 44Q100 7 119 44Q130 68 156 65" fill="#659e92"/>
      <path d="M81 43Q100 36 119 43L119 65H81Z" fill="#bfdfb4"/>
      <circle cx="64" cy="47" r="7" fill="#263f3a"/><circle cx="136" cy="47" r="7" fill="#263f3a"/>
      ${repeat(9,i=>`<path transform="translate(100 ${69+i*11}) scale(${1-i*i*.007} 1)" d="M-18 0Q0-5 18 0Q58-8 65 18L18 12Q0 7-18 12L-65 18Q-58-8-18 0Z"/>`)}
      ${repeat(9,i=>`<ellipse cx="100" cy="${74+i*11}" rx="${19-i}" ry="7" fill="#d0e9bc"/>`)}
    </g>`,
    `<g transform="rotate(23 100 100)" fill="#bfdc80"><path d="M100 187V26" stroke="#dff0a2" stroke-width="6"/>
      ${[-1,1].map(s=>`<g transform="translate(100 0) scale(${s} 1)">${repeat(8,i=>`<path transform="translate(0 ${162-i*16}) scale(${1-i*.095} 1)" d="M0 0Q7-30 72-36Q61-11 0 0Z"/>`)}</g>`).join("")}
      <path d="M100 45Q79 25 100 7Q121 25 100 45Z"/></g>`,
    `<path fill="#ca6a36" d="M28 64Q29 23 98 17L153 20L174 54L187 124L178 154L129 184L69 179L24 150L14 102Z"/>
      ${repeat(7,i=>`<path transform="translate(101 101) rotate(${i*8}) scale(${1-i*.14})" fill="${["#8f4035","#e67b3e","#ffcb70","#bc5531","#ee9f50","#943d32","#ffe197"][i]}" d="M0-71Q52-88 66-27Q92 24 47 55Q-11 89-53 54Q-93 16-60-41Q-47-66 0-71Z"/>`)}
      <path fill="none" d="M14 102L44 96L50 109L83 97M130 183L119 155L127 135L110 122M167 42L139 53L141 71L124 80"/>`,
    `<g transform="translate(65 139) rotate(-14)">${foot}</g><g transform="translate(143 78) rotate(16)">${foot}</g>`,
    `<path d="M11 39H189V181H11Z" fill="#ab6947"/>
      ${repeat(6,i=>`<path stroke="#dda76d" fill="none" stroke-width="6" d="M17 ${57+21*i}q33-11 83 0t83 0"/>`)}
      <path d="${tunnels}" stroke="#5c392c" stroke-width="22" fill="none"/>
      <path d="${tunnels}" stroke="#ffd291" stroke-width="13" fill="none"/>
      <path d="M10 37H190" stroke="#ffd485" stroke-width="7"/>`
  ].map(art=>`<svg aria-hidden="true" viewBox="0 0 200 200" fill="none" stroke="#483326" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`);
}

export default function museum(t) {
  const title=t("Tiny Fossil Museum","Muzium Fosil Mini");
  const groups=[t("All","Semua"),t("Sea life","Hidupan laut"),t("Plants","Tumbuhan"),t("Traces","Jejak")];
  const items=[
    [t("Ammonite","Amonit"),t("A sea animal related to squid lived in this spiral shell. Chambers inside the shell helped it float.","Haiwan laut yang bersaudara dengan sotong tinggal di dalam cangkerang berpilin ini. Ruang di dalam cangkerang membantunya terapung."),t("Follow the ribs towards the centre. How do they change?","Ikut jalur hingga ke tengah. Apakah perubahannya?")],
    [t("Trilobite","Trilobit"),t("This sea creature shed its hard outer coat as it grew. The empty coat could become a fossil.","Haiwan laut ini menanggalkan kulit luarnya yang keras apabila membesar. Kulit yang tertinggal boleh menjadi fosil."),t("Find the raised middle strip and the two sides.","Cari jalur timbul di tengah dan dua bahagian di sisinya.")],
    [t("Fern imprint","Kesan paku pakis"),t("Fine mud can hold a leaf’s shape long after the leaf decays. When the mud hardens, its outline can remain.","Lumpur halus boleh menyimpan bentuk daun walaupun daun sudah reput. Setelah lumpur mengeras, bentuk daun boleh kekal."),t("Count the pairs of leaflets along the stalk.","Kira pasangan anak daun di sepanjang tangkai.")],
    [t("Petrified wood","Kayu membatu"),t("Minerals carried by water can fill tiny spaces in buried wood. Even the growth rings may survive.","Mineral yang dibawa air boleh memenuhi ruang kecil dalam kayu yang tertimbus. Malah gelang pertumbuhan boleh kekal."),t("Trace a crack from the bark across the rings.","Ikut satu rekahan dari kulit kayu merentasi gelang.")],
    [t("Dinosaur tracks","Jejak dinosaur"),t("An animal stepped in soft ground. The footprints tell us about its movement, even without any bones.","Haiwan ini memijak tanah lembut. Kesan tapaknya memberi petunjuk tentang pergerakannya walaupun tiada tulang."),t("Which way do the toe marks point?","Kesan jari kaki menghala ke arah mana?")],
    [t("Fossil burrows","Terowong fosil"),t("An animal dug through the ground. Other sediment filled its tunnels and preserved their shapes.","Haiwan menggali tanah. Mendapan lain memenuhi terowong itu lalu mengekalkan bentuknya."),t("Start at the left opening. How many other exits can you find?","Mula di bukaan kiri. Berapa lagi jalan keluar yang kamu jumpa?")]
  ];
  const art=specimens();
  return {
    body:`<header>
  <div><div class="eyebrow">✷ ${t("Natural history collection","Koleksi sejarah alam")}</div>
  <h1>${title}</h1></div>
  <button id="passport">${t("My stamps","Cop saya")} <span id="total" aria-live="polite">0 / 6</span> ↓</button>
</header>
<div class="exhibits">
  <section id="case" tabindex="-1" aria-live="polite">
    <figure><div id="object"></div><span id="serial"></span><button id="zoom" aria-pressed="false">＋</button></figure>
    <div class="label">
      <h2 id="name"></h2>
      <p id="fact"></p>
      <p id="clue"></p>
      <div class="actions">
        <button id="stamp"></button>
        <button id="next">${t("Next","Seterusnya")} →</button>
      </div>
    </div>
  </section>
  <aside>
    <label for="search">${t("Explore the gallery","Teroka galeri")}</label>
    <input type="search" id="search" autocomplete="off" placeholder="${t("Search by name","Cari mengikut nama")}">
    <div id="tabs">${groups.map((name,i)=>`<button aria-pressed="${!i}">${name}</button>`).join("")}</div>
    <div id="gallery">${items.map(([name],i)=>`<button class="tile"><span>${art[i]}</span>${name}</button>`).join("\n")}</div>
    <div id="missing" hidden><p>${t("No specimen found. Try another name.","Tiada spesimen ditemui. Cuba nama lain.")}</p><button id="clear">${t("Show all","Lihat semua")}</button></div>
  </aside>
</div>
<section id="album" tabindex="-1">
  <div class="eyebrow">${t("Field passport","Pasport peneroka")}</div>
  <h2 id="reward">${t("Collect all six stamps","Kumpul keenam-enam cop")}</h2>
  <div id="stamps">${items.map(([name],i)=>`<button title="${name}" aria-label="${name}">${art[i]}</button>`).join("")}</div>
  <small>${t("View each illustration and stamp your passport. The collection lasts until you reload.","Lihat setiap ilustrasi dan cop pasport kamu. Koleksi kekal sehingga halaman dimuat semula.")}</small>
</section>`,
    css:`body { background:#f6eddb; color:#163934; }
header,.actions,#tabs { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
header,.actions { justify-content:space-between; }
header { margin-bottom:23px; }
.eyebrow,#serial { font:800 .76rem/1.4 ui-monospace,monospace; letter-spacing:.12em; text-transform:uppercase; }
.eyebrow { color:#986037; }
h1,h2,label { font:700 clamp(2.1rem,5vw,3.55rem)/1.05 Georgia,serif; letter-spacing:-.045em; }
h2 { font-size:clamp(1.6rem,3vw,2.1rem); }
button { background:#fff8ea; border:1px solid #d8be93; }
#passport { border-radius:30px; }
#total { margin-inline:7px; color:#964520; }
.exhibits { display:grid; grid-template-columns:1.5fr 1fr; gap:clamp(18px,3vw,34px); align-items:start; }
#case { background:#fffaf0; border-radius:26px; box-shadow:0 4px #deccac; overflow:hidden; }
figure { position:relative; background:radial-gradient(#ffffff13 1px,transparent 1px) 0 0 / 18px 18px,radial-gradient(ellipse at center,#326459,#103530 75%); overflow:hidden; }
#object svg { width:min(100%,340px); margin:auto; filter:drop-shadow(4px 11px 5px #0b211f70); transition:transform .28s; }
figure.close svg { transform:scale(1.5); }
#serial,#zoom { position:absolute; top:14px; color:#fbebc8; }
#serial { left:16px; background:#133531; padding:5px; border-radius:6px; }
#zoom { right:14px; background:#163934; border-radius:50%; padding:0; width:43px; font-size:1.4rem; }
.label { padding:clamp(17px,2vw,25px); }
#fact { margin:10px 0; }
#clue { font:italic 1.04rem/1.4 Georgia,serif; color:#874521; border-left:3px solid #eeb45e; padding-left:10px; }
.actions { margin-top:18px; }
#stamp { background:#ffbf56; border-color:#dc9a34; }
#stamp:disabled { background:#dcf3cb; color:#15533e; opacity:1; border-color:#a5c884; }
label { font-size:1.56rem; display:block; }
#search { width:100%; border:1px solid #ccba9b; border-radius:12px; padding:11px 14px; background:#fffdf6; margin:14px 0 9px; }
#tabs { gap:6px; margin-bottom:13px; }
#tabs button { border-radius:22px; font-size:.84rem; padding:7px 11px; min-height:36px; }
#tabs [aria-pressed=true],#clear { background:#18473b; color:#fff6cd; border-color:#18473b; }
#gallery { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
.tile { padding:10px 3px; font-size:clamp(.78rem,1.55vw,.97rem); position:relative; line-height:1.2; }
.tile svg { width:min(88%,112px); margin:0 auto 7px; }
.tile[aria-current=true] { background:#ffe4a9; border-color:#8e542a; box-shadow:inset 0 0 0 1px #8e542a; }
.tile.collected::after { content:"✓"; position:absolute; top:6px; right:6px; width:21px; line-height:21px; background:#1d5e42; color:#fff; border-radius:50%; }
.tile:hover { transform:translateY(-2px); }
#missing { padding:22px; background:#fffaf0; border-radius:16px; }
#clear { margin-top:12px; }
#album { margin-top:26px; border:2px dashed #cbad86; border-radius:22px; padding:20px; text-align:center; }
#album h2 { margin:5px 0 14px; }
#stamps { display:grid; grid-template-columns:repeat(6,1fr); gap:8px; max-width:600px; margin:0 auto 12px; }
#stamps button { border-radius:50%; background:#fff9e8; padding:8px; aspect-ratio:1; border:2px dashed #ad8853; }
#stamps button:not(.collected) svg { filter:grayscale(1); opacity:.28; }
#stamps button.collected { border:3px double #b06320; background:#ffda84; transform:rotate(-7deg); }
@media(max-width:720px){
  .exhibits { grid-template-columns:1fr; }
  #object svg { width:min(90%,285px); }
  #gallery { grid-template-columns:repeat(3,minmax(0,1fr)); }
}
@media(max-width:470px){
  #gallery { grid-template-columns:1fr 1fr; }
  #stamps { grid-template-columns:repeat(3,1fr); }
  .actions button { flex:1 1 auto; font-size:.84rem; padding:7px 9px; }
}`,
    script:`const entries = ${JSON.stringify(items,null,2)};
const tiles=all(".tile"), tabs=all("#tabs button"), stamps=all("#stamps button");
const collected=new Set();
let current=0, group=0, visible=[];

function zoom(close) {
  $("object").parentElement.classList.toggle("close",close);
  $("zoom").setAttribute("aria-pressed",close);
  $("zoom").setAttribute("aria-label",close ? "${t("Zoom out","Zum keluar")}" : "${t("Zoom in","Zum masuk")}");
  $("zoom").textContent=close ? "−" : "＋";
}
function exhibit(i,focus=false) {
  current=i;
  const [name,fact,clue]=entries[i];
  $("object").replaceChildren(tiles[i].querySelector("svg").cloneNode(true));
  zoom(false);
  $("name").textContent=name;
  $("fact").textContent=fact;
  $("clue").textContent=clue;
  $("serial").textContent="MF · 0"+(i+1);
  $("stamp").disabled=collected.has(i);
  $("stamp").textContent=collected.has(i)?"✓ ${t("Stamped","Sudah dicop")}":"✷ ${t("Stamp passport","Cop pasport")}";
  tiles.forEach((tile,j)=>tile.setAttribute("aria-current",i===j));
  if(focus){
    $("case").focus({preventScroll:true});
    $("case").scrollIntoView({block:"nearest"});
  }
}
function filter(nextGroup) {
  group=nextGroup;
  const query=$("search").value.trim().toLowerCase();
  tabs.forEach((tab,i)=>tab.setAttribute("aria-pressed",i===group));
  visible=[];
  tiles.forEach((tile,i)=>{
    tile.hidden=!!((group && Math.floor(i/2)+1!==group) || !entries[i][0].toLowerCase().includes(query));
    if(!tile.hidden)visible.push(i);
  });
  $("missing").hidden=visible.length>0;
  $("next").disabled=visible.length<2;
  if(visible.length && !visible.includes(current))exhibit(visible[0]);
}
function clearFilters() { $("search").value="";filter(0); }
$("clear").onclick=clearFilters;
$("search").oninput=()=>filter(group);
tabs.forEach((tab,i)=>tab.onclick=()=>filter(i));
tiles.forEach((tile,i)=>tile.onclick=()=>exhibit(i,true));
stamps.forEach((stamp,i)=>stamp.onclick=()=>{clearFilters();exhibit(i,true);});
$("next").onclick=()=>exhibit(visible[(visible.indexOf(current)+1)%visible.length],true);
$("zoom").onclick=()=>zoom($("zoom").getAttribute("aria-pressed")!=="true");
$("passport").onclick=()=>$("album").focus();
$("stamp").onclick=()=>{
  collected.add(current);
  $("total").textContent=collected.size+" / "+entries.length;
  tiles[current].classList.add("collected");
  stamps[current].classList.add("collected");
  stamps[current].setAttribute("aria-label",entries[current][0]+" · ${t("Stamped","Sudah dicop")}");
  if(collected.size===entries.length)$("reward").textContent="${t("Every stamp collected!","Semua cop sudah dikumpul!")}";
  exhibit(current);
};
exhibit(0);
filter(0);`
  };
}
