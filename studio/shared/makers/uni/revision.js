export function revision(t) {
  const title = t("Revision week","Minggu ulang kaji");
  return { title, body: `
<header class="row split">
  <div><div class="kicker">${t("Exam planner","Perancang peperiksaan")}</div><h1>${title}</h1></div>
  <svg viewBox="0 0 140 80" width="128" aria-hidden="true" stroke="#213f77" stroke-width="2.5" stroke-linejoin="round">
    <g transform="rotate(7 80 40)"><rect x="43" y="10" width="75" height="58" rx="8" fill="#fcfcf0"/>
      <path d="M43 27h75M56 4v13M73 4v13M90 4v13M106 4v13"/>
      <path d="M59 38h12m8 0h12m8 0h10m-50 14h12m8 0h12" stroke-width="5" stroke="#9eace3"/>
      <path d="m94 52 6 6 11-14" stroke="#178357" fill="none"/></g>
    <circle cx="31" cy="50" r="24" fill="#ffdd64"/>
    <path d="M31 34v16l11 6M18 26l-7 6m31-6 8 5" fill="none" stroke-linecap="round"/>
  </svg>
</header>
<div class="card options grid">
  <label>${t("First study day","Hari mula belajar")}<input id="start" type="date" required min="1900-01-01" max="2200-12-31"></label>
  <label>${t("Sessions per day","Sesi sehari")}<select id="capacity"><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label>
  <label>${t("Minutes per session","Minit setiap sesi")}<select id="minutes"><option>25</option><option selected>45</option><option>60</option><option>90</option></select></label>
  <label class="row"><input id="weekend" type="checkbox" checked>${t("Include weekends","Termasuk hujung minggu")}</label>
</div>
<div class="board">
  <aside class="stack">
    <div class="row split"><h2>${t("Subjects","Subjek")}</h2><button id="add">＋ ${t("Add","Tambah")}</button></div>
    <div id="subjects" class="stack"></div>
    <form id="edit" class="card stack">
      <label>${t("Subject name","Nama subjek")}<input id="subject" required maxlength="60"></label>
      <label>${t("Exam date","Tarikh peperiksaan")}<input id="exam" required type="date" min="1900-01-01" max="2201-12-31"></label>
      <label>${t("Sessions needed","Sesi diperlukan")}<input type="number" required min="1" max="60" value="4" id="need"></label>
      <div class="row split"><button type="button" class="primary" id="save">${t("Add subject","Tambah subjek")}</button><button type="button" id="remove" class="quiet" hidden>${t("Remove","Buang")}</button></div>
      <p id="error" class="error" role="alert"></p>
    </form>
  </aside>
  <section class="card stack">
    <div class="row split"><button id="prev" aria-label="${t("Previous week","Minggu sebelumnya")}">←</button><h2 id="period"></h2><button id="next" aria-label="${t("Next week","Minggu seterusnya")}">→</button></div>
    <p class="muted">${t("Earlier exams get priority. Each session ends before its exam day. Plan up to 12 weeks.","Peperiksaan terawal diberi keutamaan. Semua sesi dijadualkan sebelum hari peperiksaan. Rancang sehingga 12 minggu.")}</p>
    <div class="row split" id="summary"><output id="progress"></output><strong id="time"></strong></div>
    <p id="warnings" class="error" role="alert"></p>
    <div id="week"></div>
  </section>
</div>`,
    css: `
:root { --ink:#21396a; --accent:#244cac; --paper:#fbf9f1; --line:#c9d5e4; --surface:#fff; --radius:14px }
body { background-image:linear-gradient(#628aba14 1px,transparent 1px),linear-gradient(90deg,#628aba14 1px,transparent 1px); background-size:24px 24px }
header { margin:4px 0 22px; flex-wrap:nowrap!important }
header svg { width:22%; max-width:130px }
header .kicker { color:var(--accent); margin-bottom:7px }
h1 { font-weight:850; letter-spacing:-.065em }
.options { background:#ffec9b; border-color:#edcf55; margin-bottom:22px }
.board { display:grid; grid-template-columns:minmax(225px,1fr) minmax(0,2.3fr); gap:20px; align-items:start }
#subjects { gap:9px }
#subjects button { display:grid; gap:7px; text-align:left; border:1px solid #1d396c24; border-inline-start:6px solid var(--stripe); background:var(--card); border-radius:8px; padding:13px }
#subjects button.active { outline:2px solid var(--stripe) }
#subjects small { font-weight:520; color:var(--ink) }
#summary { padding:13px; background:#edf4ff; border-radius:10px; font-size:14px }
#period { font-size:clamp(15px,2vw,21px); flex:1; text-align:center }
.day { border-top:1px solid var(--line); display:grid; grid-template-columns:minmax(68px,20%) minmax(0,1fr); align-items:center; gap:10px; padding:12px 0 }
.day>strong { font-size:14px }
.day .stack { gap:7px }
.slot { padding:11px; background:var(--card); border-radius:9px; cursor:pointer; color:#1b345e; border-left:3px solid var(--stripe); font-size:14px }
.slot:has(:checked) { text-decoration:line-through; background:#eff3f2 }
.test { color:#a12e43; font-weight:700; font-size:13px }
#remove { color:#a12e43 }
@media(max-width:690px){ .board { grid-template-columns:100% } aside.stack { gap:11px } #subjects { grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr)) } }
@media(max-width:400px){ .day { grid-template-columns:100% } }
`,
    script: `
const palette = [["#d9e9ff","#6395da"],["#ffdee5","#dd6e89"],["#d3f3e6","#159679"],["#f1e2ff","#9967cb"],["#fff1b5","#db9a39"]];
const subjects = [
  {id:0, name:"${t("Statistics","Statistik")}", exam:today+5, need:4},
  {id:1, name:"${t("Economics","Ekonomi")}", exam:today+9, need:5},
  {id:2, name:"${t("Academic writing","Penulisan akademik")}", exam:today+13, need:6}
];
let nextId = 3, editing = null, page = 0;
let sessions = [], completed = new Set();
$("#start").value = dateKey(today);
function paint(node, subject) {
  const [card,stripe] = palette[subject.id%palette.length];
  node.style.setProperty("--card",card);
  node.style.setProperty("--stripe",stripe);
  return node;
}
function showSubjects() {
  const list = $("#subjects");
  list.replaceChildren();
  for (const subject of subjects) {
    const button = action(subject.name,() => editor(subject,true),subject===editing?"active":"");
    button.append(el("small",{},dateLabel(subject.exam,true)+" · "+subject.need+" ${t("sessions","sesi")}"));
    list.append(paint(button,subject));
  }
  $("#add").disabled = subjects.length >= 20;
  $("#save").disabled = !editing && subjects.length >= 20;
}
function progress() {
  $("#progress").textContent = "${t("Sessions complete","Sesi selesai")} · "+completed.size+"/"+sessions.length;
  $("#time").textContent = sessions.length*Number($("#minutes").value)+" ${t("min scheduled","min dijadualkan")}";
}
function week() {
  const start = dayOf($("#start").value) + page*7;
  const container = $("#week");
  container.replaceChildren();
  $("#prev").disabled = page<=0;
  $("#next").disabled = page>=11;
  $("#period").textContent = dateLabel(start)+" – "+dateLabel(start+6,true);
  for (let day=start;day<start+7;day++) {
    const label = new Date(day*dayMs).toLocaleDateString("${t("en-GB","ms-MY")}",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});
    const slots = el("div",{class:"stack"});
    for (const subject of subjects.filter(s=>s.exam===day))
      slots.append(el("span",{class:"test"},"${t("Exam","Peperiksaan")} · "+subject.name));
    for (const session of sessions.filter(s=>s.day===day)) {
      const check = el("input",{type:"checkbox"});
      check.checked = completed.has(session.key);
      check.addEventListener("change",()=>{
        if (check.checked) completed.add(session.key);
        else completed.delete(session.key);
        progress();
      });
      const task = session.subject.name+" · "+session.number+"/"+session.subject.need;
      slots.append(paint(el("label",{class:"row slot"},check,task),session.subject));
    }
    if (!slots.childElementCount) slots.append(el("small",{},"${t("No sessions","Tiada sesi")}"));
    container.append(el("div",{class:"day"},el("strong",{},label),slots));
  }
}
function plan() {
  const start = dayOf($("#start").value);
  page = 0;
  if (!$("#start").validity.valid) {
    $("#warnings").textContent = "${t("Choose a valid start date.","Pilih tarikh mula yang sah.")}";
    $("#week").replaceChildren();
    $("#period").textContent = $("#progress").textContent = $("#time").textContent = "";
    $("#prev").disabled = $("#next").disabled = true;
    return;
  }
  const queue = [...subjects].sort((a,b)=>a.exam-b.exam);
  const left = new Map(queue.map(s=>[s,s.need]));
  const capacity = Number($("#capacity").value);
  sessions = [];
  for (let day=start;day<start+84;day++) {
    const weekday = new Date(day*dayMs).getUTCDay();
    if (!$("#weekend").checked && [0,6].includes(weekday)) continue;
    for (let slot=0;slot<capacity;slot++) {
      const subject = queue.find(s=>left.get(s)>0 && s.exam>day);
      if (!subject) break;
      const number = subject.need-left.get(subject)+1;
      sessions.push({day,subject,number,key:[subject.id,day,number].join("-")});
      left.set(subject,left.get(subject)-1);
    }
  }
  // Retain ticks only for sessions that still exist on the same day.
  completed = new Set(sessions.map(s=>s.key).filter(key=>completed.has(key)));
  const missed = queue.filter(s=>left.get(s)>0).map(s=>s.name+" ("+left.get(s)+")");
  const outside = queue.filter(s=>s.exam<start || s.exam>=start+84).map(s=>s.name);
  $("#warnings").textContent = [
    missed.length ? "${t("Unscheduled sessions","Sesi belum dijadualkan")} · "+missed.join(", ") : "",
    outside.length ? "${t("Exam outside the 12 weeks","Peperiksaan di luar tempoh 12 minggu")} · "+outside.join(", ") : ""
  ].filter(Boolean).join(" / ");
  week();
  progress();
}
function editor(subject,focus) {
  editing = subject;
  const start = $("#start").validity.valid ? dayOf($("#start").value) : today;
  $("#subject").value = subject?.name || "";
  $("#exam").value = dateKey(subject?.exam ?? start+7);
  $("#need").value = subject?.need ?? 4;
  $("#remove").hidden = !subject;
  $("#save").textContent = subject ? "${t("Update subject","Kemas kini subjek")}" : "${t("Add subject","Tambah subjek")}";
  $("#error").textContent = "";
  showSubjects();
  if (focus) $("#subject").focus();
}
bindForm("#edit", "#save", () => {
  const name = $("#subject").value.trim();
  if (!name) { $("#error").textContent = "${t("Enter a subject.","Masukkan nama subjek.")}"; return; }
  const item = {name,exam:dayOf($("#exam").value),need:Number($("#need").value)};
  if (editing) Object.assign(editing,item);
  else subjects.push({...item,id:nextId++});
  editor(null,false);
  plan();
});
$("#remove").addEventListener("click",()=>{ if (editing) subjects.splice(subjects.indexOf(editing),1); editor(null,false); plan(); });
$("#add").addEventListener("click",()=>editor(null,true));
$("#prev").addEventListener("click",()=>{page--;week();});
$("#next").addEventListener("click",()=>{page++;week();});
$(".options").addEventListener("change",plan);
editor(null,false);
plan();
` };
}
