// Original screen-print posters, all drawn in a shared 500 × 470 frame.
function artwork() {
  const sparkles = [[56,63],[135,97],[96,173],[315,65],[419,138],[454,227],[202,38]]
    .map(([x,y]) => `<path transform="translate(${x} ${y})" d="M-8 0Q0 0 0-13Q0 0 8 0Q0 0 0 13Q0 0-8 0Z"/>`).join("");
  const water = Array.from({length:12}, (_,i) =>
    `<path d="M-20 ${293+i*17}q45 -15 90 0t90 0t90 0t90 0t90 0t90 0" transform="translate(${i%2?-36:0} 0)"/>`).join("");
  return `<div class="prints" aria-hidden="true">
    <svg viewBox="0 0 500 470">
      <rect width="500" height="470" fill="#173535"/>
      <circle cx="268" cy="183" r="122" fill="#ffc862"/>
      <circle cx="268" cy="183" r="132" fill="none" stroke="#ffc862" stroke-dasharray="1 5" stroke-width="2"/>
      <g fill="#ffde98">${sparkles}</g>
      <path fill="#ee6d47" d="M0 198Q68 184 125 227T239 251Q306 235 389 197Q455 172 500 211V356H0Z"/>
      <path fill="#ad403e" d="M0 242Q77 202 176 254T346 252T500 224V337H0Z"/>
      <path d="M0 260Q110 233 203 279T410 250Q465 227 500 254V470H0Z" fill="#172a35"/>
      <g fill="none" stroke="#3c8373" stroke-width="2">${water}</g>
      <path d="M204 403h115m-140 14h134m-101 15h42m19 0h18" stroke="#f3a246" stroke-width="4" stroke-linecap="round"/>
      <g transform="rotate(-6 262 304)">
        <path fill="#fff0cb" d="m90 311 309-76-67 139-143 2z"/>
        <path fill="#d69863" d="m90 311 158 30 151-106-91 117-119 24z"/>
        <path fill="#f7d596" d="m141 269 105-104 87 123-84 54z"/>
        <path fill="#fdedc1" d="m141 269 105-104 3 177z"/>
        <path fill="#d27d52" d="m141 269 108 73-76-14Z"/>
        <path d="m189 376 119-24 91-117-67 139Z" fill="#e9b274"/>
        <path d="m90 311 158 30-59 35Z" fill="#fff0cb"/>
      </g>
      <path d="M0 425q86-28 184 5t199-9q88-28 117-11v60H0Z" fill="#204f4c"/>
      <path d="M0 445q86-27 182 5t211-14q72-21 107-8" fill="none" stroke="#efbd71" stroke-width="2"/>
    </svg>
    <svg viewBox="0 0 500 470" hidden>
      <rect width="500" height="470" fill="#d34229"/>
      <circle cx="248" cy="229" r="180" fill="#232342"/>
      <g fill="none" stroke="#807299" stroke-width="2">
        ${[72,92,112,132,152,172].map(r=>`<circle cx="248" cy="229" r="${r}"/>`).join("")}
      </g>
      <g fill="#f7e7be">${sparkles}</g>
      <g transform="rotate(-24 250 220)">
        <path d="M71 203H253C320 203 344 169 366 120V329Q335 247 253 247H71Z" fill="#f6b931"/>
        <ellipse cx="366" cy="224" rx="23" ry="105" fill="#f7e8b6"/><ellipse cx="367" cy="224" rx="16" ry="87" fill="#7c2f52"/>
        <g stroke="#ffe49d" stroke-width="12">
          <path d="M140 156v144m40-144v144m40-144v144M60 201v48"/>
          <path d="M124 154h32m8 0h32m8 0h32M384 95l18-47m9 96 44-27m-47 88h56"/>
        </g>
        <path d="M127 218c-82 0-82 103 0 103h120c55 0 55-96 0-96H127" fill="none" stroke="#f6b931" stroke-width="19"/>
      </g>
    </svg>
    <svg viewBox="0 0 500 470" hidden>
      <rect width="500" height="470" fill="#4a3164"/>
      <circle cx="250" cy="230" r="194" fill="#efa5a3"/>
      <path d="M0 418Q81 150 500 240V470H0Z" fill="#eb6844"/>
      <path d="M0 213Q157 94 308 192T500 174" stroke="#ffde96" stroke-width="31" fill="none"/>
      <g fill="#321833">
        <circle cx="278" cy="122" r="28"/>
        <path d="M266 160Q194 127 130 47Q151 124 219 180Q245 198 196 247L57 411Q124 416 250 284Q339 341 490 314Q343 279 289 218Q259 184 360 173Q450 162 463 98Q425 150 303 149Z"/>
      </g>
      <path d="M-32 297Q118 363 199 222T445 265Q489 310 510 279" fill="none" stroke="#ffda8d" stroke-width="21"/>
      <path d="M0 448Q158 363 274 424T500 390" fill="none" stroke="#62265e" stroke-width="35"/>
      <g fill="#fef0ca">${sparkles}</g>
    </svg>
  </div>`;
}

export function theatre(t) {
  const title = t("Pentas Purnama · Student theatre","Pentas Purnama · Teater mahasiswa");
  const shows = [
    {
      name:t("Letters from the Estuary","Surat dari Muara"),
      genre:t("Shadow theatre","Teater bayang"),
      group:t("Muara Theatre Collective","Kolektif Teater Muara"),
      note:t("A letter without an address sends a ferryman across three islands before sunrise. Paper silhouettes and a live gamelan give the river a voice.",
        "Sepucuk surat tanpa alamat membawa seorang pengemudi feri merentasi tiga pulau sebelum subuh. Bayang kertas dan alunan gamelan menghidupkan suara sungai."),
      credits:t("Directed by Suri Hana · Music by Gema Air","Arahan Suri Hana · Muzik oleh Gema Air"),
      dates:[7,8], length:75
    },
    {
      name:t("Last Train Quartet","Kuartet Tren Terakhir"),
      genre:t("Jazz concert","Konsert jaz"),
      group:t("Platform Four Ensemble","Ensembel Platform Empat"),
      note:t("Four musicians miss their last train. Footsteps, ticket punches and station bells turn into six original jazz pieces in a concert set on a railway platform.",
        "Empat pemuzik terlepas tren terakhir. Derap kaki, ketukan penebuk tiket dan loceng stesen menjadi enam gubahan jaz asli di pentas peron kereta api."),
      credits:t("Arranged by Daniel Lim · Trumpet by Mira Jo","Susunan Daniel Lim · Trompet oleh Mira Jo"),
      dates:[14,15], length:60
    },
    {
      name:t("A Thread of Wind","Seutas Angin"),
      genre:t("Contemporary dance","Tarian kontemporari"),
      group:t("Bayu Dance Studio","Studio Tari Bayu"),
      note:t("Six dancers trace a kite maker’s memories with long silk ribbons. Every movement pulls the village a little closer to the sea.",
        "Enam penari menyusuri kenangan seorang pembuat wau dengan reben sutera. Setiap gerak mendekatkan kampung itu ke laut."),
      credits:t("Choreography by Lea Wong · Textiles by Awan Studio","Koreografi Lea Wong · Tekstil oleh Studio Awan"),
      dates:[21,22], length:55
    }
  ];
  const first = shows[0];
  const body = `
<header class="wrap">
  <a class="brand" href="#season"><span aria-hidden="true">✺</span> Pentas Purnama</a>
  <nav><a href="#lineup">${t("Programme","Program")}</a><a href="#visit">${t("Visit","Lawatan")}</a><a class="buy" href="#seating">${t("Seats","Tempat duduk")} ↘</a></nav>
</header>
<main>
  <section class="wrap" id="season" aria-label="${t("Featured production","Pementasan pilihan")}">
    <div id="playbill">
      <div class="info">
        <p class="eyebrow">${t("May 2027 · Student theatre","Mei 2027 · Teater mahasiswa")}</p>
        <h1 id="name">${first.name}</h1>
        <p class="synopsis" id="note">${first.note}</p>
        <p id="details"></p>
        <div class="actions">
          <a class="book" href="#seating">${t("Choose seats","Pilih tempat duduk")} &nbsp; ↘</a>
          <div class="controls"><button id="prev" aria-label="${t("Previous show","Persembahan sebelumnya")}">←</button><output id="number"></output><button id="next" aria-label="${t("Next show","Persembahan seterusnya")}">→</button></div>
        </div>
      </div>
      ${artwork()}
    </div>
    <div id="lineup">
      ${shows.map((s,i)=>`<button data-play="${i}" aria-pressed="${!i}"><small>${s.dates.join("–")} ${t("May","Mei")} &nbsp; / &nbsp; ${s.genre}</small><strong>${s.name}</strong></button>`).join("\n      ")}
    </div>
    <details><summary>${t("Meet the production team","Kenali pasukan produksi")}</summary>
      <p id="credits"></p>
    </details>
  </section>
  <section id="seating">
    <div class="wrap">
      <div class="stage-title"><h2>${t("Find your seat","Pilih kerusi anda")}</h2><div id="times"></div></div>
      <div class="floor">
        <div class="auditorium">
          <div class="stage">${t("Stage","Pentas")}</div>
          <div id="rows" role="group" aria-label="${t("Seat map","Pelan tempat duduk")}"></div>
          <div class="key"><span>${t("Available","Kosong")}</span><span>${t("Taken","Ditempah")}</span><span>${t("Selected","Dipilih")}</span></div>
        </div>
        <aside>
          <p class="eyebrow">Pentas Purnama &nbsp; ◆ &nbsp; ${t("Sample ticket","Tiket contoh")}</p>
          <h3 id="ticket-name"></h3><p id="when"></p><p>Dewan Meranti</p>
          <p id="chosen" aria-live="polite"></p>
          <div class="sum"><span>${t("Total","Jumlah")}</span><strong id="total"></strong></div>
          <small>${t("Rows A–C cost RM 15. Rows D–F cost RM 10. Select up to four seats.","Baris A–C berharga RM 15. Baris D–F berharga RM 10. Pilih sehingga empat tempat.")}</small>
          <button id="clear">${t("Clear selection","Kosongkan pilihan")}</button>
        </aside>
      </div>
    </div>
  </section>
  <section id="visit" class="wrap">
    <h2>${t("Before the show","Sebelum persembahan")}</h2>
    <div><h3>Dewan Meranti</h3><p>${t("Enter through the west courtyard opposite the campus bookshop. The foyer opens 30 minutes before curtain.","Masuk melalui laman barat bertentangan kedai buku kampus. Ruang legar dibuka 30 minit sebelum persembahan.")}</p></div>
    <div><h3>${t("Step-free entry","Laluan tanpa tangga")}</h3><p>${t("Follow the covered ramp beside the fountain. The side doors lead directly to row F.","Ikut laluan landai berbumbung di sisi air pancut. Pintu sisi menghala terus ke baris F.")}</p></div>
  </section>
</main>
<footer class="wrap">${t("A fictional theatre season. This page previews seats only. No payment or reservation is made.","Musim teater rekaan. Halaman ini memaparkan pilihan kerusi sahaja. Tiada bayaran atau tempahan dibuat.")}</footer>`;
  const css = `
:root { --ink:#381a28; --cream:#fff4dc; --gold:#ffd377; --red:#a93122; --serif:Georgia,serif }
body { color:var(--ink); background:var(--cream); font-family:Arial,sans-serif }
.wrap { max-width:1230px; margin:auto; padding-inline:clamp(14px,4vw,54px) }
header, nav, .actions, .controls, .stage-title,#times,.sum,.key { display:flex; align-items:center; flex-wrap:wrap; gap:14px }
header,.actions,.stage-title,.sum { justify-content:space-between }
header { padding-block:24px }
a { text-decoration:none; color:inherit }
.brand { display:flex; align-items:center; gap:9px; font:700 clamp(21px,3vw,29px) var(--serif); letter-spacing:-.045em }
.brand span { color:var(--red); font-size:38px; line-height:1 }
button { border:0; background:transparent; padding:0 }
nav { font-size:14px; font-weight:650; gap:clamp(12px,3vw,35px) }
nav a:hover, summary:hover { text-decoration:underline }
.buy,.book,#times button,#clear { border-radius:50px; padding:10px 18px; font-size:14px; font-weight:650 }
.buy { background:var(--ink); color:var(--cream) }
#playbill { display:grid; grid-template-columns:1.08fr 1fr; background:#381a28; color:var(--cream); border-radius:6px; overflow:hidden }
.info { padding:clamp(22px,4vw,54px); align-self:center }
.eyebrow,#lineup small,.stage,.key,output { font:600 11px/1.5 ui-monospace,monospace; text-transform:uppercase; letter-spacing:.09em }
.eyebrow { color:var(--gold) }
h1,h2,h3 { font-family:var(--serif); font-weight:400; line-height:1.02; letter-spacing:-.046em }
h1 { font-size:clamp(45px,6vw,81px); margin-block:24px; text-wrap:balance }
h2 { font-size:clamp(32px,4vw,54px) }
h3 { font-size:26px; margin-bottom:10px }
.synopsis { max-width:45ch; color:#f1dadd; line-height:1.65 }
#details { color:var(--gold); margin-top:16px; font-size:14px }
.actions { margin-top:32px }
.book { color:var(--ink); background:var(--gold); padding:14px 20px }
.controls { gap:10px }
.controls button { width:39px; height:39px; border:1px solid #e6d0be88; border-radius:50%; font-size:21px }
.controls button:hover,.book:hover { background:var(--cream); color:var(--ink) }
.prints { display:grid; align-items:center; background:#173535 }
.prints svg { width:100% }
#lineup { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; margin-top:24px }
#lineup button { text-align:left; border-top:3px solid #ddcbb2; padding-block:15px }
#lineup button:is(:hover,[aria-pressed=true]) { border-color:var(--red); color:var(--red) }
#lineup strong { display:block; font:normal clamp(19px,2.2vw,28px)/1.2 var(--serif); letter-spacing:-.03em; margin-top:4px }
details { margin:12px 0 36px; padding-top:16px; border-top:1px solid #ddcbb2; font-size:14px }
summary { cursor:pointer; font-weight:700 }
#credits { margin-top:8px }
#seating { background:#f2dfc4; padding-block:clamp(25px,5vw,62px) }
#times { gap:8px }
#times button,#clear { border:1px solid #a68472 }
#times [aria-pressed=true],#clear:enabled:hover { color:var(--cream); background:var(--ink); border-color:var(--ink) }
.floor { display:grid; grid-template-columns:1.32fr 1fr; gap:5%; margin-top:30px; align-items:center }
.stage { text-align:center; border-top:4px solid #a27e66; border-radius:50%; padding:9px; margin-bottom:14px }
#rows { display:grid; gap:8px }
.row { display:grid; grid-template-columns:repeat(4,1fr) .28fr repeat(4,1fr); gap:clamp(3px,.6vw,8px) }
.row button { font-size:clamp(11px,1.3vw,14px); min-height:36px; border-radius:8px 8px 3px 3px; background:var(--cream); box-shadow:0 3px 0 #c4a88f }
.row button:nth-child(5) { grid-column:6 }
.row .occupied { background:#bca390; color:#593f36; box-shadow:none; text-decoration:line-through }
.row button[aria-pressed=true],.row button:enabled:hover { color:white; background:var(--red); box-shadow:0 3px 0 #681c18 }
.key { justify-content:center; margin-top:24px; font-size:10px }
.key span:before { content:""; display:inline-block; width:12px; height:12px; background:var(--cream); border-radius:4px 4px 1px 1px; margin-right:5px; vertical-align:middle }
.key span:nth-child(2):before { background:#bca390 }
.key span:last-child:before { background:var(--red) }
aside { background:var(--cream); padding:clamp(20px,3vw,36px); box-shadow:0 8px 26px #4922180d; border-top:7px solid var(--red); border-radius:5px }
aside .eyebrow { color:var(--red) }
aside h3 { margin:17px 0 10px; font-size:clamp(28px,3vw,42px) }
#chosen { margin:20px 0 10px; min-height:25px; font-weight:bold; color:var(--red) }
.sum { border-top:2px dashed #d8bfa7; padding:14px 0; font-size:21px }
aside small { display:block }
#clear { margin-top:16px; font-size:13px }
#clear:disabled { opacity:.5 }
#visit { display:grid; grid-template-columns:repeat(3,1fr); gap:28px; padding-block:46px }
#visit p,footer { font-size:14px; color:#624d45 }
footer { border-top:1px solid #ddcbb2; padding-block:20px }
@media(max-width:800px) {
  #playbill,.floor,#visit { grid-template-columns:100%; gap:0 }
  .floor,#visit { gap:24px }
  .prints { grid-row:1; justify-items:center }
  .prints svg { max-height:300px; width:auto }
  .info { padding:24px }
  h1 { margin-block:14px }
  #lineup { gap:12px }
}
@media(max-width:530px) {
  header { padding-block:16px }
  nav { width:100%; justify-content:space-between; font-size:13px; gap:8px }
  .buy { padding:8px 12px; font-size:13px }
  .info { padding:20px }
  .actions { margin-top:18px }
  #lineup { grid-template-columns:1fr; gap:0; margin-top:16px }
  #lineup button { padding-block:10px; border-top-width:2px }
  .key { gap:8px }
  #times button { padding:8px 12px }
}`;
  const script = `"use strict";

const shows = ${JSON.stringify(shows,null,2)};
const $ = selector => document.querySelector(selector);
let play = 0;
let time = 0;
const selections = new Map();
const occupied = [
  ["A2 B3 B4 D6 E5 E6", "A1 A2 C3 C4 C5 F8"],
  ["A4 A5 B1 E2 E3", "B6 B7 C5 D2 E1"],
  ["A8 B6 B7 D1 D2", "A1 C4 C5 E2 F3 F4"]
];
const choices = () => selections.get(play + "-" + time);
const price = seat => "ABC".includes(seat[0]) ? 15 : 10;

function ticket() {
  const selected = [...choices()].sort();
  $("#chosen").textContent = selected.length ? selected.join(" · ") : "${t("Select seats on the map","Pilih kerusi pada pelan")}";
  $("#total").textContent = "RM " + selected.reduce((sum,id) => sum+price(id),0);
  $("#clear").disabled = !selected.length;
  for (const button of document.querySelectorAll("[data-seat]")) {
    const active = choices().has(button.dataset.seat);
    button.setAttribute("aria-pressed", String(active));
    button.disabled = button.classList.contains("occupied") || (!active && selected.length >= 4);
  }
}

function selectPerformance(index) {
  time = index;
  if (!choices()) selections.set(play + "-" + time, new Set());
  const taken = occupied[play][time].split(" ");
  const schedule = [...$("#times").children];
  schedule.forEach((button,i) => button.setAttribute("aria-pressed",String(i===time)));
  $("#ticket-name").textContent = shows[play].name;
  $("#when").textContent = schedule[time].textContent;
  $("#rows").replaceChildren();
  for (const letter of "ABCDEF") {
    const row = document.createElement("div");
    row.className = "row";
    for (let seat=1;seat<=8;seat++) {
      const code = letter + seat;
      const button = document.createElement("button");
      button.dataset.seat = code;
      button.textContent = code;
      if (taken.includes(code)) button.className = "occupied";
      button.setAttribute("aria-label",code + " · " + (taken.includes(code) ? "${t("Taken","Ditempah")}" : "RM " + price(code)));
      button.addEventListener("click", () => {
        if (choices().has(code)) choices().delete(code);
        else if (choices().size < 4) choices().add(code);
        ticket();
      });
      row.append(button);
    }
    $("#rows").append(row);
  }
  ticket();
}

function show(index) {
  play = (index+shows.length)%shows.length;
  const item = shows[play];
  $("#name").textContent = item.name;
  $("#note").textContent = item.note;
  $("#details").textContent = item.genre + " · " + item.length + " ${t("minutes","minit")}";
  $("#credits").textContent = item.group + " · " + item.credits;
  $("#number").textContent = "0" + (play+1) + " / 03";
  $(".prints").style.background = ["#173535","#d34229","#4a3164"][play];
  document.querySelectorAll(".prints svg").forEach((art,i) => art.toggleAttribute("hidden",i!==play));
  document.querySelectorAll("[data-play]").forEach((button,i) => button.setAttribute("aria-pressed",String(i===play)));
  $("#times").replaceChildren();
  item.dates.forEach((day,i) => {
    const option = document.createElement("button");
    option.textContent = day + " ${t("May","Mei")} 2027 · " + (i ? "15:00" : "20:30");
    option.addEventListener("click", () => selectPerformance(i));
    $("#times").append(option);
  });
  selectPerformance(0);
}
$("#prev").addEventListener("click", () => show(play-1));
$("#next").addEventListener("click", () => show(play+1));
document.querySelectorAll("[data-play]").forEach((button,i) => button.addEventListener("click", () => {
  show(i);
  $("#season").scrollIntoView({block:"start"});
}));
$("#clear").addEventListener("click", () => { choices().clear(); ticket(); });
show(0);`;
  return { title, body, css, script };
}
