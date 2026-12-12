export function booking(t) {
  const title = t("Pottery appointments", "Janji temu tembikar");
  const names = t(["Glazing","Hand building","Pottery wheel"],["Saduran seramik","Bentukan tangan","Roda tembikar"]);
  return {
    title,
    body: `
<header>
  <div>
    <span class="kicker">Studio Tanah / Ipoh</span>
    <h1>${title}</h1>
    <p>${t("One workbench · 09:00–17:00 · Malaysia time", "Satu meja kerja · 09:00–17:00 · Waktu Malaysia")}</p>
  </div>
  <svg width="280" viewBox="0 0 280 188" aria-hidden="true">
    <path d="M52 177V85a88 85 0 1 1 176 0v92Z" fill="#d9dfc7"/>
    <ellipse cx="138" cy="169" rx="130" ry="14" fill="#bebfad"/>
    <path stroke="#456148" d="M152 129Q147 70 190 22M166 60L144 38" fill="none" stroke-width="3"/>
    <path d="M182 37Q175 7 216 5Q216 32 182 37M161 58Q128 54 124 22Q163 18 161 58M158 78Q173 47 211 59Q198 87 158 78" fill="#466c57"/>
    <path d="M125 76H184V98C235 143 189 166 188 169H119Q80 132 125 98Z" fill="#a45638"/>
    <ellipse cx="154" cy="76" rx="30" ry="5" fill="#6c392c"/>
    <path fill="#ecac77" d="M121 101Q71 149 119 169H150Q113 133 144 101Z"/>
    <path fill="#526443" d="M34 108H94L89 129Q120 151 88 173H41Q7 148 39 129Z"/>
    <ellipse cx="64" cy="108" rx="30" ry="5" fill="#283c32"/>
    <path d="M28 145Q60 163 100 145M29 152Q60 170 100 152" fill="none" stroke="#e9d1a0" stroke-width="3"/>
    <path fill="#f1c688" d="M173 135H258Q253 173 216 173T173 135Z"/>
    <ellipse cx="215.5" cy="135" rx="42.5" ry="7" fill="#bf7648"/>
  </svg>
</header>
<div class="schedule">
  <section class="box stack">
    <div class="row between"><h2 id="heading">${t("Choose a slot","Pilih slot")}</h2><button hidden id="stop">${t("Cancel edit","Batal suntingan")}</button></div>
    <div class="row">
      <label>${t("Date","Tarikh")}<input type="date" id="date"></label>
      <label>${t("Session","Sesi")}<select id="service">
        ${names.map((name,i)=>`<option value="${i}">${name} · ${(i+1)*30} min</option>`).join("")}
      </select></label>
    </div>
    <label>${t("Booking alias","Nama rekaan tempahan")}<input id="alias" maxlength="42" placeholder="${t("e.g. Group A","Contoh Kumpulan A")}"></label>
    <div class="row between"><h3>${t("Start time","Masa mula")}</h3><small id="available"></small></div>
    <div id="slots"></div>
    <p role="alert" id="error"></p>
    <small class="muted">${t("Crossed-out times are occupied or too close to closing.","Masa berpalang sudah ditempah atau terlalu hampir dengan waktu tutup.")}</small>
    <button class="primary" id="book">${t("Add appointment","Tambah janji temu")}</button>
  </section>
  <aside class="box stack">
    <div class="row between"><h2>${t("Day schedule","Jadual harian")}</h2><button id="today">${t("Today","Hari ini")}</button></div>
    <div class="row between"><b id="day"></b><small id="hours"></small></div>
    <div class="timeline" id="timeline" aria-hidden="true"></div>
    <div id="list" class="stack"></div>
    <p id="message" role="status"></p>
    <small class="muted">${t("Practice schedule only. No reservation is sent.","Jadual latihan sahaja. Tiada tempahan dihantar.")}</small>
  </aside>
</div>`,
    css: `
:root{--paper:#f4f0e7;--ink:#313f32;--action:#385d46;--muted:#605e50;--line:#d8d4c4;--card:#fffef9;--radius:22px}
main{max-width:1100px}
header{display:flex;align-items:center;justify-content:space-between;padding-bottom:25px;gap:16px}
.kicker{color:#954e38}
h1,h2{font-family:Georgia,serif;font-weight:normal}
h1{max-width:15ch;margin:14px 0;line-height:1.02;font-size:clamp(2.35rem,6vw,4.4rem)}
h2{font-size:1.72rem}
.schedule{display:grid;grid-template-columns:1.25fr 1fr;gap:20px;align-items:start}
.row label{flex:1 1 190px}
#slots{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
#slots button{padding:8px 0;min-height:44px}
#slots button:disabled{text-decoration:line-through;background:#ede9df}
#slots [aria-pressed=true]{background:var(--action);color:#fff}
#book{border-radius:28px;min-height:50px}
aside.box{background:#e4e9df;border-color:#d2dacc}
.timeline{display:grid;grid-template-columns:repeat(16,1fr);gap:3px}
.timeline i{height:16px;border-radius:3px;background:#fffef9}
.timeline .busy{background:#a85c39}
article{border-radius:13px;background:#fffef9;border-left:5px solid #a55f43;padding:15px;display:grid;gap:8px}
article b{font-size:1.04rem}
article button{font-size:.8rem}
#message:empty{display:none}
@media(max-width:790px){.schedule{grid-template-columns:1fr}header svg{width:165px}}
@media(max-width:510px){header{display:block}header svg{margin:12px auto 0;width:140px}#slots{gap:4px}#slots button{font-size:.8rem}}`,
    script: `
const services = ${JSON.stringify(names)};
const appointments = [
  {day:localDay(), alias:"${t("Team Coral","Pasukan Karang")}", service:1, start:600},
  {day:localDay(), alias:"${t("Group Fern","Kumpulan Paku Pakis")}", service:2, start:810}
];
let editing = null;
let selected = null;
const duration = service => 30 * (service + 1);
const finish = item => item.start + duration(item.service);
const clock = mins => String(Math.floor(mins/60)).padStart(2,"0") + ":" + String(mins%60).padStart(2,"0");
const starts = Array.from({length:16}, (_,i) => 540 + i*30);
const onDay = () => appointments.filter(item => item.day === $("date").value);
function available(start) {
  const end = start + duration(Number($("service").value));
  return $("date").value && starts.includes(start) && end <= 1020 &&
    !onDay().some(item => item !== editing && start < finish(item) && end > item.start);
}
function showSlots() {
  $("slots").replaceChildren();
  const valid = starts.filter(available);
  if (!valid.includes(selected)) selected = null;
  $("available").textContent = valid.length + " ${t("available","tersedia")}";
  starts.forEach(start => {
    const slot = button(clock(start), () => {
      selected = start;
      $("error").textContent = "";
      showSlots();
      $("slots").children[starts.indexOf(start)].focus();
    });
    slot.disabled = !valid.includes(start);
    slot.setAttribute("aria-pressed", selected === start);
    $("slots").append(slot);
  });
  $("book").disabled = selected === null;
}
function edit(item) {
  editing = item;
  $("alias").value = item?.alias || "";
  $("service").value = item?.service ?? 0;
  selected = item?.start ?? null;
  $("stop").hidden = !item;
  $("heading").textContent = item ? "${t("Reschedule","Jadual semula")}" : "${t("Choose a slot","Pilih slot")}";
  $("book").textContent = item ? "${t("Save changes","Simpan perubahan")}" : "${t("Add appointment","Tambah janji temu")}";
  render();
  if (item) $("date").focus();
}
function render() {
  $("error").textContent = $("message").textContent = "";
  const list = onDay().sort((a,b) => a.start-b.start);
  $("day").textContent = $("date").value.split("-").reverse().join("/");
  $("hours").textContent = list.reduce((sum,p) => sum + duration(p.service), 0) + " ${t("min booked","min ditempah")}";
  $("timeline").replaceChildren(...starts.map(n => el("i",null,list.some(p=>n>=p.start && n<finish(p)) ? "busy":"")));
  $("list").replaceChildren();
  for (const item of list) {
    const row = el("article");
    const actions = el("div",null,"row");
    const move = button("${t("Reschedule","Jadual semula")}",() => edit(item));
    const cancel = button("${t("Cancel slot","Batal slot")}",() => {
      const text = "${t("Confirm cancellation","Sahkan pembatalan")}";
      if (cancel.textContent !== text) { cancel.textContent = text; return; }
      appointments.splice(appointments.indexOf(item),1);
      render();
      $("message").textContent = "${t("Slot cleared.","Slot dikosongkan.")}";
    });
    move.disabled = cancel.disabled = Boolean(editing);
    actions.append(move, cancel);
    row.append(el("b",clock(item.start) + " – " + clock(finish(item))),
      el("p",item.alias + " · " + services[item.service]),actions);
    $("list").append(row);
  }
  if (!list.length) $("list").textContent = "${t("No appointments for this date.","Tiada janji temu pada tarikh ini.")}";
  showSlots();
}
$("book").onclick = () => {
  const alias = $("alias").value.trim();
  if (!alias) { $("error").textContent = "${t("Enter a booking alias.","Masukkan nama rekaan.")}"; return; }
  if (!available(selected)) {
    showSlots();
    $("error").textContent = "${t("Choose an available time.","Pilih masa yang tersedia.")}";
    return;
  }
  const item = {alias, start:selected, day:$("date").value, service:Number($("service").value)};
  if (editing) Object.assign(editing,item);
  else appointments.push(item);
  edit(null);
  $("message").textContent = alias + " · " + clock(item.start) + " – " + clock(finish(item));
};
$("date").value = localDay();
$("date").onchange = () => { selected = null; render(); };
$("today").onclick = () => { $("date").value = localDay(); selected = null; render(); };
$("service").onchange = render;
$("stop").onclick = () => edit(null);
render();`,
  };
}
