export function fyp(t) {
  const title = t("Final year timeline","Garis masa projek akhir");
  return { title, body: `
<header>
  <div class="row split">
    <div><div class="kicker">◆ &nbsp; ${t("Milestone planner","Perancang pencapaian")}</div>
    <h1>${title}</h1></div>
    <svg width="130" viewBox="0 0 150 80" fill="none" aria-hidden="true">
      <path d="M6 68h138M26 15v53m32-53v53m32-53v53m32-53v53" stroke="#81bcb7" stroke-dasharray="3 4"/>
      <g fill="#c1f4b0"><rect x="8" y="14" width="54" height="10" rx="5"/><rect x="38" y="33" width="62" height="10" rx="5"/><rect x="83" y="52" width="43" height="10" rx="5"/></g>
      <path d="M130 20v37m0-36 18 7-18 7" stroke="#ffb888" fill="#ffb888" stroke-width="3"/>
    </svg>
  </div>
  <div class="row split settings">
    <label>${t("Project title","Tajuk projek")}<input id="name" value="${t("Walkable campus map","Peta laluan pejalan kaki kampus")}" maxlength="120"></label>
    <label>${t("Final presentation","Pembentangan akhir")}<input id="deadline" type="date" required></label>
  </div>
</header>
<section id="gantt" class="card stack">
  <div class="row split"><h2 id="project"></h2><span id="progress" class="kicker"></span></div>
  <div class="row split"><p id="period"></p><div class="row legend"><span>◆ ${t("Milestone","Pencapaian")}</span><span>┆ ${t("Presentation","Pembentangan")}</span></div></div>
  <div id="timeline"></div>
  <div class="row split">
    <p class="muted">${t("Select a row to edit. A single day marks a milestone.","Pilih baris untuk menyunting. Satu hari menandakan pencapaian.")}</p>
    <button id="new" class="primary">＋ ${t("Add phase","Tambah fasa")}</button>
  </div>
  <p id="alerts" class="error" role="status"></p>
</section>
<form id="editor" class="card stack">
  <div class="row split"><h2 id="edit-title"></h2><button type="button" id="clear" class="quiet">${t("New phase","Fasa baharu")}</button></div>
  <label>${t("Phase or milestone","Fasa atau pencapaian")}<input id="task" maxlength="110" required></label>
  <div class="grid">
    <label>${t("Start date","Tarikh mula")}<input id="start" type="date" required></label>
    <label>${t("End date","Tarikh tamat")}<input id="end" type="date" required></label>
    <label>Status<select id="status"><option value="todo">${t("Planned","Dirancang")}</option><option value="active">${t("In progress","Sedang berjalan")}</option><option value="done">${t("Done","Selesai")}</option></select></label>
  </div>
  <div class="row split"><button type="button" id="single">${t("Set as milestone","Jadikan pencapaian")}</button><span id="duration"></span></div>
  <p id="error" class="error" role="alert"></p>
  <div class="row split"><button type="button" id="commit" class="primary"></button><button type="button" id="remove" class="quiet">${t("Remove phase","Buang fasa")}</button></div>
</form>`,
    css: `
:root { --paper:#edf3ed; --ink:#153b3c; --accent:#08685a; --line:#cbdcd4; --radius:12px }
main { max-width:1080px }
header { background:#0e4140; color:#fff; padding:clamp(17px,3vw,32px); border-radius:20px 20px 0 0 }
header>.row:first-child { flex-wrap:nowrap }
header svg { width:17%; max-width:135px }
h1 { font-family:var(--serif); font-weight:500; font-size:clamp(1.8rem,4vw,3rem); margin-top:10px }
.kicker { color:#b3edaf }
.settings { margin-top:21px }
.settings label:first-child { flex:2 1 300px }
.settings label:last-child { flex:1 1 170px }
.settings input { background:#225352; color-scheme:dark; color:white; border-color:#467271 }
#gantt { border-top:0; border-radius:0 0 20px 20px; box-shadow:0 10px 30px #122e2410 }
#progress { color:#066453; background:#dcf6d9; padding:6px 9px; border-radius:6px }
.legend,#period,#duration { font:12px/1.45 var(--mono) }
.legend { color:var(--muted) }
.legend span:last-child,#remove { color:#a93e1e }
#timeline { border-block:1px solid var(--line) }
.phase,.axis { width:100%; display:grid; grid-template-columns:32% minmax(0,1fr); gap:14px; align-items:center; border:0; border-bottom:1px solid #dee8e3; text-align:left; padding:11px 5px; border-radius:0 }
.phase:last-child { border:0 }
.phase.current { background:#f0f7ed; box-shadow:inset 3px 0 var(--accent) }
.phase small { display:block; margin-top:5px; font-weight:450; font-size:12px }
.phase.late small { color:#b03c18 }
.axis { font:11px var(--mono); color:var(--muted) }
.track { height:36px; position:relative; background:linear-gradient(90deg,#deebe6 1px,transparent 1px) 0 0/25% 100%; border-right:1px solid #deebe6 }
.track:after { content:""; position:absolute; top:-8px; bottom:-8px; left:var(--deadline); border-left:2px dashed #ce623c }
.track b { position:absolute; top:7px; height:22px; min-width:3px; border-radius:6px; background:#88b9cf }
.active .track b { background:#e6af4f }
.done .track b { background:#157663 }
.track .diamond { width:13px; height:13px; top:12px; border-radius:2px; transform:translateX(-50%) rotate(45deg) }
#editor { margin-top:18px }
@media(max-width:590px){
  .phase,.axis { grid-template-columns:100%; gap:8px }
  .track { height:28px }
  .track b { top:3px }
  .track .diamond { top:8px }
  .axis>span:first-child { display:none }
  .axis .row { font-size:10px; gap:2px }
}
`,
    script: `
const phases = [
  {name:"${t("Literature review","Sorotan literatur")}", start:today-8, end:today-1, status:"done"},
  {name:"${t("Proposal review","Semakan cadangan")}", start:today, end:today, status:"active"},
  {name:"${t("Audit campus paths","Audit laluan kampus")}", start:today+1, end:today+13, status:"todo"},
  {name:"${t("Analyse walking routes","Analisis laluan")}", start:today+11, end:today+23, status:"todo"},
  {name:"${t("Write and revise","Tulis dan semak")}", start:today+21, end:today+37, status:"todo"},
  {name:"${t("Submit report","Hantar laporan")}", start:today+39, end:today+39, status:"todo"}
];
let selected = null;
$("#deadline").value = dateKey(today+42);
const dates = document.querySelectorAll("input[type=date]");
dates.forEach(input => { input.min = "1900-01-01"; input.max = "2200-12-31"; });
function draw() {
  const list = $("#timeline");
  list.replaceChildren();
  $("#project").textContent = $("#name").value.trim() || "${t("Untitled project","Projek tanpa tajuk")}";
  const deadline = dayOf($("#deadline").value);
  $("#progress").textContent = phases.filter(p => p.status === "done").length + "/" + phases.length + " ${t("complete","selesai")}";
  $("#alerts").textContent = "";
  $("#period").textContent = "";
  if (!$("#deadline").validity.valid) {
    $("#alerts").textContent = "${t("Set a valid presentation date.","Tetapkan tarikh pembentangan yang sah.")}";
    return;
  }
  if (!phases.length) {
    list.append(el("p",{}, "${t("Add your first phase.","Tambah fasa pertama anda.")}"));
    return;
  }
  const first = Math.min(deadline,...phases.map(p=>p.start))-1;
  const last = Math.max(deadline,...phases.map(p=>p.end))+1;
  const span = last-first+1;
  const percent = days => 100*days/span + "%";
  list.style.setProperty("--deadline",percent(deadline-first+.5));
  $("#period").textContent = dateLabel(first,true)+" — "+dateLabel(last,true);
  const labels = el("span",{class:"row split"});
  for (const day of [first, Math.floor((first+last)/2), last]) labels.append(el("span",{},dateLabel(day)));
  list.append(el("div",{class:"axis"},el("span",{},"${t("Phase","Fasa")}"),labels));
  let risks = 0;
  for (const p of [...phases].sort((a,b) => a.start-b.start)) {
    const warning = p.end>deadline ? "${t("After presentation","Selepas pembentangan")}" :
      p.end<today && p.status!=="done" ? "${t("Overdue","Lewat")}" : "";
    if (warning) risks++;
    const duration = p.end-p.start+1;
    const status = $("#status").querySelector('[value="'+p.status+'"]').textContent;
    const row = action("", () => edit(p,true), "phase "+p.status+(selected===p?" current":"")+(warning?" late":""));
    const description = dateLabel(p.start) + (duration>1?" – "+dateLabel(p.end):"") + " · " + status;
    const details = el("span",{},(duration===1 ? "◆ " : "")+p.name,el("small",{},description + (warning?" · "+warning:"")));
    const block = el("b");
    block.style.left = percent(p.start-first+(duration === 1 ? .5 : 0));
    if (duration===1) block.className = "diamond";
    else block.style.width = percent(duration);
    row.append(details,el("span",{class:"track","aria-hidden":"true"},block));
    list.append(row);
  }
  if (risks) $("#alerts").textContent = "${t("Dates to review","Tarikh perlu disemak")} · " + risks;
}
function duration() {
  const days = dayOf($("#end").value)-dayOf($("#start").value)+1;
  $("#duration").textContent = days>0 ? (days===1 ? "◆ ${t("Milestone","Pencapaian")}" : days+" ${t("days","hari")}") : "";
  $("#error").textContent = "";
}
function edit(phase,focus) {
  selected = phase;
  $("#task").value = phase?.name || "";
  $("#start").value = dateKey(phase?.start ?? today);
  $("#end").value = dateKey(phase?.end ?? today+6);
  $("#status").value = phase?.status || "todo";
  $("#remove").hidden = !phase;
  $("#edit-title").textContent = phase ? "${t("Edit phase","Sunting fasa")}" : "${t("New phase","Fasa baharu")}";
  $("#commit").textContent = phase ? "${t("Update timeline","Kemas kini garis masa")}" : "${t("Add to timeline","Tambah ke garis masa")}";
  duration();
  draw();
  if (focus) $("#task").focus();
}
bindForm("#editor", "#commit", () => {
  const name = $("#task").value.trim(), start = dayOf($("#start").value), end = dayOf($("#end").value);
  if (!name || start>end) {
    $("#error").textContent = !name ? "${t("Name this phase.","Masukkan nama fasa.")}" : "${t("The end date cannot precede the start.","Tarikh tamat tidak boleh mendahului tarikh mula.")}";
    return;
  }
  const phase = {name,start,end,status:$("#status").value};
  if (selected) Object.assign(selected,phase);
  else phases.push(phase);
  edit(null,false);
  $("#gantt").scrollIntoView({block:"nearest"});
});
$("#remove").addEventListener("click",()=>{ if (selected) phases.splice(phases.indexOf(selected),1); edit(null,false); });
$("#new").addEventListener("click",()=>edit(null,true));
$("#clear").addEventListener("click",()=>edit(null,true));
$("#single").addEventListener("click",()=>{ $("#end").value=$("#start").value; duration(); });
$("#editor").addEventListener("input",duration);
$("#deadline").addEventListener("input",draw);
$("#name").addEventListener("input",draw);
edit(null,false);
` };
}
