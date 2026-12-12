export function club(t) {
  const fixtures = [
    [t("Sunrise trail","Denai pagi"),"2027-01-16","07:15",t("Lake gardens","Taman tasik"),6,["Cendana","Awan","Lada","Bara","Kiwi","Milo","Zebra"],3],
    [t("Street photo walk","Jelajah foto jalanan"),"2027-01-23","16:00",t("Old town square","Dataran kota lama"),12,["Sagu","Nori","Kiwi","Suria"],1],
    [t("Bike & brunch","Kayuh dan sarapan"),"2027-02-06","08:30",t("Orchid park","Taman orkid"),10,["Wau","Mentari","Awan"],0],
  ];
  return {
    title:t("Riang · Club portal","Riang · Portal kelab"),
    body:`<header>
  <div class="hero"><span class="mono">● ${t("Club portal","Portal kelab")}</span>
    <h1>${t("Riang Club","Kelab Riang")}</h1>
    <p>${t("Outdoor events and creative weekends.","Aktiviti luar dan hujung minggu kreatif.")}</p>
    <button id="new">＋ ${t("New event","Acara baharu")}</button>
  </div>
  <svg viewBox="0 0 440 245" aria-hidden="true">
    <circle cx="304" cy="93" r="76" fill="#ffe67c"/>
    <path d="M0 182L123 37L262 182L368 79L476 218L441 267H-5Z" fill="#339784"/>
    <path d="M77 92L123 37L177 93L128 72L105 95Z" fill="#fff6dc"/>
    <path d="M0 150Q102 134 206 212Q293 112 440 149V245H0Z" fill="#9acd70"/>
    <path d="M0 199Q167 149 266 237L462 194V248H0Z" fill="#e9f2b4"/>
    <path d="M0 241Q210 217 369 131" stroke="#f4ab6e" fill="none" stroke-width="20"/>
    <g fill="#194a46"><path d="M350 218L387 80L426 218ZM5 226L52 67L96 226ZM315 208L337 104L367 208Z"/></g>
    <g stroke="#102f34" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" fill="none">
      <circle cx="118" cy="166" r="46" fill="#fcf4d955"/><circle cx="274" cy="166" r="46" fill="#fcf4d955"/>
      <path d="M118 166L173 111L201 166H118M201 166L248 107L173 111L163 89M274 166L232 75H257" stroke="#d85032"/>
      <path d="M149 88H177M231 74H260M190 180L210 150M182 180H198"/>
    </g>
  </svg>
</header>
<div class="layout">
  <div>
    <h2>${t("Events","Acara")} <output id="count"></output></h2>
    <nav id="events" class="stack" aria-label="${t("Event list","Senarai acara")}"></nav>
    <button id="restore" hidden>↶ ${t("Restore event","Pulihkan acara")}</button>
  </div>
  <div>
    <form id="editor" class="panel stack" hidden>
      <h2 id="mode"></h2>
      <label>${t("Event name","Nama acara")}<input id="name" maxlength="65" required pattern=".*\\S.*"></label>
      <div class="row">
        <label class="grow">${t("Date","Tarikh")}<input id="date" type="date" min="2000-01-01" max="2099-12-31" required></label>
        <label class="grow">${t("Start time","Waktu mula")}<input id="time" type="time" required></label>
      </div>
      <label>${t("Fictional venue","Lokasi rekaan")}<input id="venue" maxlength="52" required pattern=".*\\S.*"></label>
      <label>${t("Places available","Jumlah tempat")}<input id="capacity" type="number" min="1" max="50" required></label>
      <p>${t("If you reduce capacity, the latest sign-ups move to the waiting list.","Jika kapasiti dikurangkan, pendaftar terakhir masuk ke senarai menunggu.")}</p>
      <div class="row"><button class="primary" type="button" id="save">${t("Save event","Simpan acara")}</button><button type="button" id="cancel">${t("Cancel","Batal")}</button></div>
    </form>
    <article class="panel stack" id="detail">
      <div class="row split"><h2 id="title"></h2><button id="edit">${t("Edit","Sunting")}</button></div>
      <strong id="where"></strong>
      <div class="figures">
        <div><strong id="signed"></strong>${t("Registered","Berdaftar")}</div>
        <div><strong id="here"></strong>${t("Here","Hadir")}</div>
        <div><strong id="waiting"></strong>${t("Waiting","Menunggu")}</div>
      </div>
      <form id="join" class="stack">
        <label>${t("Fictional alias only","Nama samaran rekaan sahaja")}
          <input id="alias" placeholder="${t("e.g. Comet","cth. Komet")}" autocomplete="off" maxlength="28" required pattern=".*\\S.*"></label>
        <div class="row"><button class="primary" id="register" type="button"></button><button type="button" id="suggest">${t("Suggest alias","Cadang nama")}</button></div>
      </form>
      <p id="message" role="status"></p>
      <div class="row split"><h3>${t("Attendance","Kehadiran")}</h3>
        <select id="filter" aria-label="${t("Show participants","Papar peserta")}">
          <option value="all">${t("Everyone","Semua")}</option>
          <option value="here">${t("Present","Hadir")}</option>
          <option value="absent">${t("Not here yet","Belum hadir")}</option>
          <option value="wait">${t("Waiting list","Senarai menunggu")}</option>
        </select>
      </div>
      <div id="roster"></div>
      <button id="delete">${t("Remove event","Buang acara")}</button>
    </article>
    <p id="empty" hidden>${t("Create an event to get started.","Cipta acara untuk bermula.")}</p>
  </div>
</div>`,
    css:`:root{--bg:#f3f6ec;--ink:#143839;--line:#cbd7d2;--accent:#106951}
header {display:flex;align-items:end;background:#104f4a;color:#f8f7dd;overflow:hidden;border-radius:24px}
.hero {padding:clamp(17px,3vw,36px);flex:1}
header svg {width:45%}
header button {margin-top:17px;background:#ffe67c;color:var(--ink);border-color:transparent}
header span{color:#bce698}
h1{margin:9px 0;font-family:Georgia,serif}
.layout{display:grid;grid-template-columns:.83fr 1.35fr;gap:24px;margin-top:24px}
#count{font:16px monospace;color:#377663}
#events {margin:16px 0;gap:11px}
#events button{display:flex;gap:12px;align-items:center;background:white;text-align:left;border-radius:16px}
#events button[aria-pressed=true]{outline:2px solid var(--accent);border-color:transparent;background:#e0efd8}
#events time{display:grid;justify-items:center;min-width:56px;border-radius:10px;background:#fbefc7;padding:9px}
#events strong{font-size:21px}
#events span{font-size:16px}
#events small{display:block;font:13px monospace;margin-top:5px}
.panel{background:white;border-radius:20px;padding:clamp(13px,2.8vw,28px);border:1px solid var(--line)}
#where,.panel p{color:#486360;font-size:14px}
.hero p{color:#e3f6d4}
.figures{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.figures div{background:#e8f4e8;padding:12px;border-radius:12px;font-size:13px}
.figures div:last-child{background:#fff2d3}
.figures strong{display:block;font-size:clamp(18px,3vw,28px)}
.primary{background:var(--accent);color:#fff}
#filter{width:auto;font-size:14px}
#roster .row{padding:9px 0;border-top:1px solid var(--line)}
#roster .grow{flex-basis:68px}
#roster button{min-height:35px;padding:7px 9px}
#roster [aria-pressed=true]{background:#ddf2da;color:#12603d;border-color:#90cca3}
#delete{color:#973d28;justify-self:start;border:none}
#message:empty{display:none}
@media(max-width:710px){.layout{grid-template-columns:1fr}header{display:block}header svg{width:min(75%,310px);margin:-14px 0 0 auto;pointer-events:none}#events button{padding:7px 10px}#events time{padding:3px}.figures div{padding:9px 5px;font-size:12px}}`,
    script:`const events=${JSON.stringify(fixtures)}.map(([name,date,time,venue,capacity,list,present])=>({
  name,date,time,venue,capacity,people:list.map((alias,i)=>({alias,here:i<present}))
}));
let selected=events[0], editing=null, removed=null;
const format=new Intl.DateTimeFormat("${t("en-MY","ms-MY")}",{month:"short"});
const fields=["name","date","time","venue","capacity"];
const aliases=["Komet","Helang","Lili","Tiram","Durian","Bulan","Oren","Kopi"];
function show(event){
  selected=event;
  id("editor").hidden=true;
  id("detail").hidden=!event;
  id("empty").hidden=!!event;
  id("alias").value="";id("message").textContent="";id("filter").value="all";
  refresh();
}
function refresh(){
  id("count").textContent=events.length;
  id("restore").hidden=!removed;
  id("events").replaceChildren();
  events.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  events.forEach(event=>{
    const date=new Date(event.date+"T12:00:00");
    const day=el("time",format.format(date));
    day.append(el("strong",date.getDate()));
    const label=el("span",event.name);
    label.append(el("small",event.time+" · "+Math.min(event.capacity,event.people.length)+" / "+event.capacity));
    const pick=button("",()=>show(event));
    pick.append(day,label);
    pick.setAttribute("aria-pressed",event===selected);
    pick.disabled=!id("editor").hidden;
    id("events").append(pick);
  });
  id("new").disabled=id("restore").disabled=!id("editor").hidden;
  if(!selected)return;
  const {name,date,time,venue,capacity,people}=selected;
  const count=Math.min(capacity,people.length);
  id("title").textContent=name;
  id("where").textContent=date+" · "+time+" · "+venue;
  id("signed").textContent=count+" / "+capacity;
  id("here").textContent=people.slice(0,count).filter(p=>p.here).length;
  id("waiting").textContent=people.length-count;
  id("register").textContent=count===capacity?"${t("Join waiting list","Masuk senarai menunggu")}":"${t("Register","Daftar")}";
  const view=id("filter").value;
  id("roster").replaceChildren();
  people.forEach((person,i)=>{
    const wait=i>=capacity;
    if(view!=="all" && view!==(wait?"wait":person.here?"here":"absent"))return;
    const row=el("div",null,"row");
    row.append(el("span",person.alias,"grow"));
    if(wait)row.append(el("small","${t("Queue","Giliran")} "+(i-capacity+1)));
    else {
      const mark=button(person.here?"✓ ${t("Here","Hadir")}":"${t("Check in","Tanda hadir")}",()=>{
        person.here=!person.here;refresh();
      });
      mark.setAttribute("aria-pressed",person.here);row.append(mark);
    }
    row.append(button("×",()=>{
      const promoted=i<capacity?people[capacity]:null;
      people.splice(i,1);
      id("message").textContent=promoted?promoted.alias+" ${t("is now registered.","kini berdaftar.")}":"";
      refresh();
    },"${t("Remove","Buang")} "+person.alias));
    id("roster").append(row);
  });
  if(!id("roster").children.length)id("roster").append(el("p","${t("No matching participants.","Tiada peserta sepadan.")}"));
}
function editor(event){
  editing=event;
  id("detail").hidden=id("empty").hidden=true;
  id("mode").textContent=event?"${t("Edit event","Sunting acara")}":"${t("New event","Acara baharu")}";
  id("editor").hidden=false;
  const initial=event||{name:"",date:"2027-02-13",time:"09:00",venue:"",capacity:12};
  fields.forEach(key=>id(key).value=initial[key]);
  refresh();
  id("name").focus();
}
id("new").onclick=()=>editor(null);
id("edit").onclick=()=>editor(selected);
id("cancel").onclick=()=>show(selected);
// The preview disallows form navigation. Keep validation and Enter local.
function bind(form, trigger, save){
  const commit=()=>{if(form.reportValidity())save()};
  trigger.onclick=commit;
  form.onkeydown=e=>{
    if(e.key==="Enter" && !e.isComposing && e.target.matches("input")){
      e.preventDefault();commit();
    }
  };
  form.onsubmit=e=>{e.preventDefault();commit()};
}
bind(id("editor"), id("save"), ()=>{
  const event=editing||{people:[]};
  fields.forEach(key=>event[key]=key==="capacity"?+id(key).value:id(key).value.trim());
  event.people.slice(event.capacity).forEach(p=>p.here=false);
  if(!editing)events.push(event);
  show(event);
});
id("delete").onclick=()=>{
  removed=selected;events.splice(events.indexOf(selected),1);show(events[0]);
};
id("restore").onclick=()=>{
  const event=removed;removed=null;events.push(event);show(event);
};
function exists(alias){return selected.people.some(p=>p.alias.toLowerCase()===alias.toLowerCase())}
id("suggest").onclick=()=>{
  let n=0, alias;
  do{alias=aliases[n%aliases.length]+"-"+(1+Math.floor(n/aliases.length));n++}while(exists(alias));
  id("alias").value=alias;
};
bind(id("join"), id("register"), ()=>{
  const alias=id("alias").value.trim();
  if(exists(alias)){id("message").textContent="${t("That alias is already listed.","Nama samaran ini sudah digunakan.")}";return}
  selected.people.push({alias,here:false});
  id("message").textContent=alias+(selected.people.length>selected.capacity?" ${t("joined the queue.","masuk ke senarai menunggu.")}":" ${t("registered.","berjaya didaftarkan.")}");
  id("alias").value="";id("filter").value="all";refresh();
});
id("filter").onchange=refresh;
show(selected);`,
  };
}
