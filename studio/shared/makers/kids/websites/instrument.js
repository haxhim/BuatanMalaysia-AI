// The printed diagrams and the flight log share the same set of model labels.
export default function hangar(t) {
  const names=[t("Swift","Layang-layang"),t("Manta","Pari"),t("Finch","Ciak")];
  const types=[t("Slim wings","Sayap tirus"),t("Broad wings","Sayap lebar"),t("Raised tips","Hujung terangkat")];
  const colors=["#ff6f47","#38c3ac","#ffca44"];
  const planes = colors.map((color,i)=>`<svg aria-hidden="true" viewBox="0 0 120 86" stroke="#123761" stroke-width="2.8" stroke-linejoin="round">
    <path d="M8 ${i===1?8:23}L113 10L30 53L40 72L34 48Z" fill="#fff"/>
    <path d="M34 48L113 10L40 72Z" fill="#438ad3"/>
    <path d="M40 72L53 46L113 10Z" fill="#184970"/>
    <path d="M35 46L113 10L${i===1?90:70} 78Z" fill="${color}"/>
    <path d="M44 54L97 24" stroke="#fff"/>
    ${i===2?'<path d="M58 68L113 10L68 78Z" fill="#efa226"/>':""}
  </svg>`);
  const paper='<path fill="white" d="M77 14H223V226H77Z"/>';
  const roof='<path fill="white" d="M77 87L150 14L223 87V226H77Z"/>';
  const corners='<path fill="var(--plane)" d="M77 87L150 14V87ZM223 87L150 14V87Z"/>';
  const fold='<path stroke-dasharray="6 6" stroke="#ec5128" d="M150 16V225"/>';
  const arrow='<path stroke="#ed4e30" marker-end="url(#arrow)" d="M77 54Q72 95 119 103"/>';
  const steps=[
    [t("Find the middle","Cari garisan tengah"),t("Hold an A4 sheet upright. Fold it in half lengthwise, press the crease and open it again.","Tegakkan sekeping kertas A4. Lipat dua memanjang, tekan garisan lipatan dan buka semula."),paper+fold+'<path d="M207 133Q147 73 98 131" marker-end="url(#arrow)" stroke="#ed4e30"/>'],
    [t("Make the nose","Bentuk muncung"),t("Bring both top corners to the centre crease. Their edges meet like a roof.","Lipat kedua-dua bucu atas ke garisan tengah. Temukan tepinya seperti bumbung."),paper+roof+corners+fold+arrow+'<g transform="translate(300) scale(-1 1)">'+arrow+'</g>'],
    [t("Narrow the nose","Tiruskan muncung"),t("Fold both sloping edges to the centre again. Smooth the two long triangles.","Lipat kedua-dua tepi serong ke tengah sekali lagi. Ratakan dua segi tiga panjang itu."),roof+corners+'<path d="M77 190L150 14L223 190L150 166Z" fill="#ffb899"/>'+fold+'<path d="M57 124H107M243 124H193" marker-end="url(#arrow)" stroke="#ed4e30"/>'],
    [t("Close the body","Lipat badan"),t("Fold along the original centre crease so the flaps stay on the outside. Point the nose to the left.","Lipat pada garisan tengah yang pertama supaya kelepak berada di luar. Halakan muncung ke kiri."),'<path fill="white" d="M37 154L197 86H263V154Z"/><path d="M37 154L197 86L210 154Z" fill="var(--plane)"/><path d="M44 155H263" stroke-dasharray="7 6" stroke="#ed4e30"/>'],
    [t("Fold the wings","Lipat sayap"),t("Fold the top flap down from the nose to a point two finger widths above the bottom of the tail. Flip over and repeat.","Lipat kelepak dari muncung hingga ke titik dua jari di atas bahagian bawah ekor. Terbalikkan dan ulang."),'<path d="M37 154L197 86H263V154Z" fill="white"/><path d="M37 154L263 124L263 154Z" fill="var(--plane)"/><path d="M37 154L263 124" stroke-dasharray="6 6" stroke="#ed4e30"/><path d="M229 62V180" stroke="#ed4e30" marker-end="url(#arrow)"/>'],
    [t("Make wide wings","Bentangkan sayap lebar"),t("Fold one flap down from the nose to a point one finger width above the bottom of the tail. Turn over and match the other wing.","Lipat kelepak dari muncung hingga ke titik satu jari di atas bahagian bawah ekor. Terbalikkan dan samakan sayap sebelah."),'<path d="M37 154L197 86H263V154Z" fill="white"/><path d="M37 154L263 139L263 154Z" fill="var(--plane)"/><path d="M37 154L263 139" stroke-dasharray="6 6" stroke="#ed4e30"/><path d="M229 62V180" stroke="#ed4e30" marker-end="url(#arrow)"/>'],
    [t("Lift the tips","Angkat hujung sayap"),t("Open the wings. Turn a narrow strip along each outer edge upward by the same amount.","Buka sayap. Lipat sedikit kedua-dua tepi luar sayap ke atas dengan kelebaran yang sama."),'<path d="M32 187L150 17L268 187H32Z" fill="var(--plane)"/><path d="M56 187L150 17L244 187" stroke="#ed4e30" stroke-dasharray="6 6"/><path d="M27 166L27 124M273 166L273 124" stroke="#ed4e30" marker-end="url(#arrow)"/>'],
    [t("Test your plane","Uji pesawat"),t("Spread the wings level. Glide it gently across an open space away from people. Measure from the start to where it first lands.","Ratakkan kedua-dua sayap. Luncurkan perlahan-lahan di ruang lapang jauh daripada orang lain. Ukur jarak dari titik mula hingga pendaratan pertama."),""]
  ];
  return {
    body:`<header>
  <div class="badge">✈ &nbsp; ${t("Paper engineering","Kejuruteraan kertas")}</div>
  <h1>${t("Paper Plane Hangar","Hangar Kapal Terbang Kertas")}</h1>
</header>
<div id="models">
  ${planes.map((art,i)=>`<button>${art}<span>${names[i]}<small>${types[i]}</small></span></button>`).join("\n")}
</div>
<section id="manual">
  <figure><svg viewBox="0 0 300 240" aria-hidden="true" stroke="#123761" stroke-width="2.6" stroke-linejoin="round" fill="none">
    <defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="#ed4e30" stroke="none" d="M0 0L6 3L0 6Z"/></marker></defs>
    ${steps.map(([, ,art])=>`<g class="diagram">${art}</g>`).join("\n")}
  </svg><div id="ready"></div></figure>
  <article aria-live="polite">
    <div id="number"></div>
    <h2 id="instruction"></h2>
    <p id="explain"></p>
    <div id="progress"></div>
    <div class="actions">
      <button id="prev">← ${t("Back","Kembali")}</button>
      <button id="next"></button>
    </div>
  </article>
</section>
<section id="journal">
  <div class="topline">
    <h2>${t("Flight log","Rekod penerbangan")}</h2><span id="demo">${t("Sample results","Contoh keputusan")}</span>
  </div>
  <p>${t("Fly each design from the same starting line. Which flies furthest?","Luncurkan setiap pesawat dari garisan mula yang sama. Pesawat mana terbang paling jauh?")}</p>
  <div class="entry">
    <label>${t("Plane","Pesawat")}<select id="model">${names.map((n,i)=>`<option value="${i}">${n}</option>`).join("")}</select></label>
    <label>${t("Distance (cm)","Jarak (cm)")}<input type="number" min="1" max="9999" step="1" required id="measure" inputmode="numeric" placeholder="125"></label>
    <button id="record">${t("Add flight","Catat jarak")} ＋</button>
  </div>
  <div id="leader" aria-live="polite"></div>
  <div id="chart"></div>
  <div class="actions">
    <button id="undo">↶ ${t("Undo last","Buat asal")}</button>
    <button id="clear">${t("Clear samples","Padam contoh")}</button>
  </div>
  <small>${t("This log resets when you reload the page.","Rekod ini dikosongkan apabila halaman dimuat semula.")}</small>
</section>`,
    css:`body { background:#edf4fb; color:#123761; }
main { max-width:985px; }
header { margin-bottom:20px; }
.badge,#number { font:750 .83rem/1.4 ui-monospace,monospace; text-transform:uppercase; letter-spacing:.1em; }
.badge { color:#1767c2; }
h1 { font-size:clamp(2rem,5.2vw,3.2rem); line-height:1.05; letter-spacing:-.05em; margin-top:7px; }
h2 { line-height:1.14; font-size:clamp(1.48rem,3vw,2.05rem); letter-spacing:-.04em; }
button { background:white; color:#123761; }
#models { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-bottom:16px; }
#models button { display:flex; align-items:center; gap:10px; text-align:left; padding:9px; font-weight:850; font-size:1rem; border:2px solid transparent; }
#models button:hover { border-color:#96c4ef; }
#models svg { width:35%; }
small { display:block; font:500 .85rem/1.35 system-ui,sans-serif; color:#43709b; margin-top:4px; }
#models [aria-pressed=true] { border-color:#11599e; box-shadow:0 3px 0 #11599e; }
#manual { display:grid; grid-template-columns:1fr 1fr; background:#113c79; color:white; border-radius:22px; overflow:hidden; padding:12px; }
figure { position:relative; margin:0; display:grid; place-items:center; border-radius:14px; background-color:#e3f5ff; background-image:linear-gradient(#90badd44 1px,transparent 1px),linear-gradient(90deg,#90badd44 1px,transparent 1px); background-size:21px 21px; }
figure>svg { width:100%; max-height:335px; }
#ready { position:absolute; width:76%; }
article { display:flex; flex-direction:column; justify-content:center; gap:15px; padding:clamp(18px,3vw,36px); }
article p { color:#d7edff; }
#number { color:#ffcf63; }
#progress { display:flex; gap:5px; }
#progress span { height:5px; background:#41649c; flex:1; border-radius:3px; }
#progress .filled { background:#ffc442; }
.actions,.topline { display:flex; align-items:center; flex-wrap:wrap; gap:10px; }
#prev { background:#224e8a; color:white; }
#prev:disabled { opacity:.48; }
#next { background:#ffca45; }
#journal { background:white; padding:clamp(15px,3vw,28px); border-radius:22px; margin-top:20px; }
#journal p { margin:10px 0 18px; }
#demo { background:#ffefce; border-radius:30px; padding:5px 11px; font-size:.8rem; font-weight:760; }
.entry { display:flex; flex-wrap:wrap; gap:10px; align-items:end; }
label { display:grid; gap:5px; flex:1 1 150px; font-weight:700; font-size:.9rem; }
select,input { padding:10px; width:100%; min-height:46px; border:1px solid #afc5da; border-radius:9px; background:white; }
#record { min-height:46px; background:#155ebb; color:white; }
#leader { font-weight:780; margin:18px 0; }
#chart { max-height:265px; overflow:auto; }
.run { display:grid; grid-template-columns:minmax(77px,20%) 1fr 69px; align-items:center; gap:10px; font-size:.86rem; margin-bottom:9px; }
.run div { height:17px; border-radius:4px 11px 11px 4px; min-width:3px; }
.run b { text-align:right; font-variant-numeric:tabular-nums; }
#journal .actions button { background:#e7f0fa; margin:8px 0; }
@media(max-width:680px){
  #manual { grid-template-columns:1fr; }
  figure>svg { max-height:245px; }
  #ready { max-width:230px; }
  #models { gap:5px; }
  #models button { padding:6px; text-align:center; font-size:.88rem; flex-direction:column; gap:2px; }
  #models svg { width:min(95%,80px); }
  #models small { font-size:.75rem; }
  article { padding:16px 5px 6px; gap:11px; }
  .actions { gap:5px; }
  button { padding:9px 10px; font-size:.85rem; }
}`,
    script:`const steps = ${JSON.stringify(steps.map(([label,text])=>[label,text]),null,2)};
const names = ${JSON.stringify(names)};
const colors = ${JSON.stringify(colors)};
const sequences = [[0,1,2,3,4,7],[0,1,2,3,5,7],[0,1,2,3,5,6,7]];
let model=0, step=0;
const models=all("#models button");
function draw(){
  const order=sequences[model];
  const key=order[step];
  $("manual").style.setProperty("--plane",colors[model]);
  models.forEach((el,i)=>el.setAttribute("aria-pressed",i===model));
  $("number").textContent=names[model]+" / ${t("Step","Langkah")} "+(step+1)+" / "+order.length;
  $("instruction").textContent=steps[key][0];
  $("explain").textContent=steps[key][1];
  all(".diagram").forEach((el,i)=>el.style.display=i===key?"":"none");
  $("ready").replaceChildren();
  if(key===7)$("ready").append(models[model].querySelector("svg").cloneNode(true));
  $("progress").replaceChildren(...order.map((_,i)=>{
    const bar=document.createElement("span");
    bar.classList.toggle("filled",i<=step);
    return bar;
  }));
  $("prev").disabled=step===0;
  $("next").textContent=key===7?"${t("Log a flight","Catat jarak")} ↓":"${t("Next","Seterusnya")} →";
}
models.forEach((button,i)=>button.onclick=()=>{model=i;step=0;$("model").value=String(i);draw();});
$("prev").onclick=()=>{if(step>0)step--;draw();};
$("next").onclick=()=>{
  if(step===sequences[model].length-1){
    $("model").value=String(model);
    $("measure").focus();
  }else{step++;draw();}
};
draw();

// The sample log is replaced by the first real flight.
let samples=true;
let flights=[[0,195],[1,238],[2,217]];
function chart(){
  const best=flights.reduce((winner,item)=>item[1]>winner[1]?item:winner,[0,0]);
  $("demo").hidden=!samples;
  $("leader").textContent=best[1]?"${t("Longest flight","Penerbangan terjauh")} · "+names[best[0]]+" · "+best[1]+" cm":"${t("Ready for the first flight.","Sedia untuk penerbangan pertama.")}";
  $("clear").textContent=samples?"${t("Clear samples","Padam contoh")}":"${t("Clear log","Kosongkan rekod")}";
  $("clear").disabled=!flights.length;
  $("undo").disabled=!flights.length || samples;
  $("chart").replaceChildren();
  flights.forEach(([id,value],i)=>{
    const row=document.createElement("div"), label=document.createElement("span");
    const track=document.createElement("section"),bar=document.createElement("div"),distance=document.createElement("b");
    row.className="run";
    label.textContent=(i+1)+". "+names[id];
    bar.style.background=colors[id];
    bar.style.width=(value*100/best[1])+"%";
    distance.textContent=value+" cm";
    track.append(bar);row.append(label,track,distance);$("chart").prepend(row);
  });
  $("chart").scrollTop=0;
}
$("measure").onkeydown=e=>{if(e.key==="Enter")$("record").click();};
$("record").onclick=()=>{
  if(!$("measure").reportValidity())return;
  const value=$("measure").valueAsNumber;
  if(!Number.isInteger(value)||value<1||value>9999)return;
  if(samples){flights=[];samples=false;}
  flights.push([Number($("model").value),value]);
  $("measure").value="";
  chart();
};
$("undo").onclick=()=>{flights.pop();chart();};
$("clear").onclick=()=>{samples=false;flights=[];chart();};
chart();`
  };
}
