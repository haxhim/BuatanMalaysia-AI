const home = `<svg class="home" viewBox="0 0 620 470" aria-hidden="true">
  <defs>
    <linearGradient id="wall" x1="0" y1=".4" x2="1" y2="1"><stop stop-color="#f3f9ff"/><stop offset="1" stop-color="#c2d5fa"/></linearGradient>
    <pattern id="slats" width="18" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><rect width="11" height="12" fill="#feba53"/></pattern>
    <g id="spark" fill="#fbffb2"><path d="M0 -22Q1 -1 18 0Q1 1 0 22Q-1 1 -18 0Q-1 -1 0 -22"/></g>
  </defs>
  <path d="M30 385Q18 239 99 133Q188 27 329 67Q487 26 557 214Q600 337 538 385Z" fill="#6799ff"/>
  <ellipse cx="315" cy="422" rx="287" ry="24" fill="#10429f" opacity=".6"/>
  <path d="M99 167L318 29 537 167V395H99Z" fill="url(#wall)"/>
  <path d="M318 33 107 167H531Z" fill="#afcaff"/>
  <path d="M67 182 318 21 569 182" fill="none" stroke="#122f71" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M73 169 318 12 563 169" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="318" cy="108" r="28" fill="#4082ed" stroke="#fff" stroke-width="9"/>
  <path d="M318 80v56m-28-28h56" stroke="#fff" stroke-width="5"/>
  <rect x="357" y="179" width="133" height="137" rx="6" fill="#97d6ff" stroke="#fff" stroke-width="14"/>
  <circle cx="453" cy="213" r="19" fill="#ffdb64"/>
  <path d="M365 277Q399 234 433 278Q463 246 482 270V310H365Z" fill="#46a88c"/>
  <path d="M424 179V314M359 247H488" fill="none" stroke="#fff" stroke-width="8"/>
  <path d="M174 165V198" stroke="#102967" stroke-width="4"/>
  <circle cx="174" cy="223" r="18" fill="#fffbab"/>
  <path d="M127 222L145 192H203L221 222Z" fill="#ffa95e"/>
  <path d="M99 380H537L585 425H50Z" fill="#eadac8"/>
  <ellipse cx="309" cy="399" rx="186" ry="21" fill="#fdffff"/>
  <ellipse cx="309" cy="399" rx="169" ry="17" fill="#dde7fe"/>
  <g stroke="#122f71" stroke-width="9"><path d="M171 366L164 393M377 366L385 393"/></g>
  <rect x="142" y="261" width="256" height="100" rx="28" fill="#1d5be1"/>
  <rect x="154" y="266" rx="18" width="111" height="66" fill="#79a5ff"/>
  <rect x="271" y="266" rx="18" width="111" height="66" fill="#79a5ff"/>
  <rect x="174" y="282" rx="8" width="54" height="54" fill="#e7ff6c" transform="rotate(-14 201 310)"/>
  <rect x="310" y="282" rx="8" width="55" height="56" fill="url(#slats)" transform="rotate(14 335 310)"/>
  <rect x="130" y="332" width="284" height="46" rx="18" fill="#123eaa"/>
  <rect x="134" y="328" width="270" height="31" rx="13" fill="#4877f2"/>
  <rect x="117" y="306" width="40" height="69" rx="16" fill="#2057d8"/>
  <rect x="389" y="306" width="40" height="69" rx="16" fill="#2057d8"/>
  <path d="M480 360Q475 306 492 253M480 346Q464 313 447 310" fill="none" stroke="#004e3c" stroke-width="5"/>
  <g fill="#007454"><path d="M480 294Q440 299 444 250Q483 259 480 294M489 272Q473 222 521 212Q530 261 489 272M484 318Q488 270 534 273Q524 324 484 318"/></g>
  <path d="M446 338H515L502 398H459Z" fill="#ff8156"/><path d="M444 338H516V350H444Z" fill="#ffad66"/>
  <path d="M232 406l7-34m97 34-6-34" stroke="#153068" stroke-width="7" fill="none"/>
  <rect x="209" y="359" width="154" height="17" rx="8" fill="#ffb25c"/>
  <rect x="244" y="341" width="19" height="18" fill="white" rx="5"/>
  <path d="M295 355H337M290 347H332" stroke="#20397a" stroke-width="6"/>
  <use href="#spark" x="94" y="249"/><use href="#spark" x="225" y="181"/><use href="#spark" x="537" y="68"/><use href="#spark" x="381" y="198"/><use href="#spark" x="175" y="332"/>
  <g fill="none" stroke="#a9d8ff" stroke-width="3"><circle cx="64" cy="95" r="20"/><circle cx="97" cy="64" r="8"/><circle cx="565" cy="286" r="19"/><circle cx="582" cy="253" r="9"/></g>
</svg>`;

export function cleaning(t) {
  const areas = ["46000","46100","46200","46300","46400","47300","47400","47800"];
  const rooms = t(["Living areas","Kitchen","Bathroom"],["Ruang tamu","Dapur","Bilik air"]);
  const tasks = [
    t(["Dust open shelves and tables","Vacuum floors and rugs","Mop hard floors"],["Lap habuk pada rak terbuka dan meja","Vakum lantai dan permaidani","Mop lantai keras"]),
    t(["Wipe counters and the hob","Wash the sink and taps","Empty the kitchen bin"],["Lap kaunter dan dapur memasak","Cuci singki dan pili","Kosongkan tong sampah dapur"]),
    t(["Wash the basin and toilet","Polish mirrors and taps","Scrub the shower floor"],["Cuci besen dan tandas","Gilap cermin dan pili","Berus lantai ruang mandi"]),
  ];
  const extra = t(["Wipe skirting boards and accessible window tracks","Clean inside empty cabinets","Scrub tile joints and shower screens"],["Lap papan tepi dinding dan rel tingkap yang mudah dicapai","Lap bahagian dalam kabinet kosong","Berus celah jubin dan cuci pengadang pancuran"]);
  const plans = [
    [t("Regular clean","Cucian rutin"),"RM 120",t("Two cleaners · 2 hours","Dua pencuci · 2 jam"),t("For the weekly reset in a lived-in home.","Untuk rumah berpenghuni yang dicuci setiap minggu.")],
    [t("Deep clean","Cucian menyeluruh"),"RM 220",t("Two cleaners · 4 hours","Dua pencuci · 4 jam"),t("For the details that take a little longer.","Lebih masa untuk membersihkan sudut yang sukar dicapai.")],
  ];
  return {
    body: `
<header class="wrap" id="top">
  <a href="#top" class="brand"><svg width="35" aria-hidden="true" viewBox="0 0 40 40"><path d="M20 0Q21 19 40 20Q21 21 20 40Q19 21 0 20Q19 19 20 0Z" fill="#1855dd"/><circle cx="32" cy="7" r="5" fill="#008465"/></svg>embun</a>
  <nav><a href="#services">${t("Services","Pakej")}</a><a href="#faq">${t("FAQ","Soalan lazim")}</a><a href="#contact">${t("Contact","Hubungi")} ↗</a></nav>
</header>
<main>
  <section class="hero wrap">
    <div>
      <p class="place">PETALING JAYA • ${t("Home cleaning","Cucian rumah")}</p>
      <h1>${t("A clean home.","Rumah bersih.")}<br><span>${t("A free weekend.","Hujung minggu lapang.")}</span></h1>
      <p>${t("Our two-person crew brings the supplies, cleans room by room and takes the checklist off your hands.","Pasukan dua orang kami membawa kelengkapan dan membersihkan setiap ruang mengikut senarai kerja.")}</p>
      <div class="check">
        <label for="postcode">${t("Do we cover your area?","Semak liputan di kawasan anda")}</label>
        <div><input id="postcode" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="${t("Postcode, e.g. 47300","Poskod, cth. 47300")}" aria-describedby="answer">
        <button id="lookup">${t("Check","Semak")} →</button></div>
        <p id="answer" role="status">${t("Enter only your five-digit postcode.","Masukkan poskod lima digit sahaja.")}</p>
      </div>
    </div>
    ${home}
  </section>
  <section id="services" class="wrap selection">
    <div class="section-title"><p class="tag">01 / ${t("Cleaning plans","Pakej cucian")}</p>
    <h2>${t("What gets cleaned?","Apa yang kami cuci?")}</h2>
    <p>${t("Pick a plan and a room to preview the checklist for homes up to 900 sq ft.","Pilih pakej dan ruang untuk melihat senarai kerja bagi rumah sehingga 900 kaki persegi.")}</p></div>
    <div class="plans" role="group" aria-label="${t("Cleaning plans","Pakej cucian")}">
      ${plans.map(([name,price,time,description],i)=>`<button class="plan" aria-pressed="${i===0}"><b>${name}</b><strong>${price}</strong><span>${time}</span><span>${description}</span></button>`).join("\n")}
    </div>
    <div class="tasks">
      <div class="rooms" role="group" aria-label="${t("Room","Ruang")}">${rooms.map((name,i)=>`<button aria-pressed="${i===0}">${name}</button>`).join("")}</div>
      <ul id="checklist" aria-live="polite"></ul>
    </div>
  </section>
  <section class="wrap faq" id="faq">
    <div><p class="tag">02 / ${t("Before we visit","Sebelum lawatan")}</p><h2>${t("Good to know","Soalan lazim")}</h2></div>
    <div>
    <details><summary>${t("Which postcodes do you cover?","Poskod mana yang diliputi?")}</summary><p>${areas.join(", ")}.</p></details>
    <details><summary>${t("Do I need my own supplies?","Perlu sediakan peralatan sendiri?")}</summary><p>${t("We bring a vacuum, mop, cloths and cleaning products. Please make sure water and electricity are available.","Kami bawa vakum, mop, kain dan bahan pencuci. Pastikan bekalan air dan elektrik tersedia.")}</p></details>
    <details><summary>${t("What is excluded?","Apa yang tidak termasuk?")}</summary><p>${t("Laundry, exterior windows, renovation debris and moving heavy furniture are outside both plans.","Kedua-dua pakej tidak meliputi cucian pakaian, tingkap luar, sisa renovasi atau kerja mengalih perabot berat.")}</p></details>
    </div>
  </section>
</main>
<footer id="contact"><div class="wrap">
  <div><h2>embun ✦</h2><p>12, Jalan Embun Ria, 47300 Petaling Jaya, Selangor</p></div>
  <div><b>${t("Service enquiries","Pertanyaan perkhidmatan")}</b><p>hello@embun.example</p><p>${t("Monday to Saturday","Isnin hingga Sabtu")} · 08:30–17:30</p></div>
  <a href="#top">${t("Back to top","Ke atas")} ↑</a>
</div></footer>`,
    css: `
:root{--navy:#102b58;--blue:#124dcc;--mint:#d6ff80;--soft:#eef5ff}
body{background:#fafcfe;color:var(--navy);font:16px/1.55 system-ui,sans-serif;letter-spacing:-.012em}
.wrap{width:min(94%,1320px);margin:auto}
header,nav,.brand,.rooms,footer .wrap{display:flex;align-items:center;flex-wrap:wrap;gap:12px 25px}
header,footer .wrap{justify-content:space-between}
header{padding:20px 2%}
a{color:inherit;text-decoration:none;font-size:.92rem;font-weight:650}
a:hover{text-decoration:underline}
.brand{font-weight:850;letter-spacing:-.075em;color:var(--blue);font-size:2rem;gap:8px}
.hero{display:grid;grid-template-columns:1fr 1fr;border-radius:34px;align-items:center;background:#1558d9;color:white;padding:clamp(26px,4vw,60px);gap:20px}
.place,.tag{font-size:.76rem;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
h1,h2{font-weight:760;line-height:1.04;letter-spacing:-.06em}
h1{font-size:clamp(2.6rem,5vw,4.5rem);margin:20px 0}
h1 span{color:var(--mint)}
.hero p{max-width:49ch}
.home{width:100%}
.check{display:grid;gap:8px;margin-top:27px}
.check label{font-size:.94rem;font-weight:670}
.check>div{display:flex;gap:5px;flex-wrap:wrap;max-width:420px}
input,button{border:1px solid transparent;padding:13px 17px;border-radius:11px}
button{font-weight:700;line-height:1.3}
button:hover{box-shadow:0 0 0 2px currentColor}
input{flex:1 1 165px;color:var(--navy);background:white;width:100%}
#lookup{flex:1 0 auto;background:var(--mint);color:var(--navy)}
#answer{font-size:.85rem;min-height:1.55em}
#answer[data-match=yes]{color:var(--mint);font-weight:650}
.selection,.faq{width:min(88%,1080px);display:grid;gap:27px 5vw;padding:clamp(40px,7vw,90px) 0;grid-template-columns:.9fr 1.1fr}
.section-title{grid-column:1/-1}
.tag{color:var(--blue)}
h2{font-size:clamp(2rem,4vw,3.2rem);margin:12px 0}
.plans{display:grid;gap:12px}
.plan{display:grid;grid-template-columns:1fr auto;gap:5px 8px;background:white;border:1px solid #ccd9eb;text-align:left;border-radius:18px;padding:21px}
.plan b,.plan strong{font-size:1.08rem}
.plan span{grid-column:1/-1;font-weight:450;font-size:.92rem}
.plan[aria-pressed=true]{border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue);background:var(--soft)}
.plan[aria-pressed=true] b::before{content:"✓ ";color:var(--blue)}
.tasks{background:#e6f8f2;padding:clamp(15px,2.3vw,28px);border-radius:22px}
.rooms{gap:7px}
.rooms button{font-size:.83rem;background:white;border-radius:23px;padding:10px 15px}
.rooms button[aria-pressed=true]{background:#106650;color:white}
ul{list-style:none;padding:0;margin:12px 0 0}
li{padding:13px 0;display:flex;gap:12px;border-bottom:1px solid #bedfd6}
li::before{content:"✓";color:#106650;font-weight:800}
.faq{border-top:1px solid #d6e0ec}
summary{font-size:1.06rem;font-weight:700}
details{border-bottom:1px solid #d6e0ec;padding:18px 0}
details p{margin-top:12px}
footer{color:white;background:var(--navy);padding:34px 5%;font-size:.92rem}
footer h2{font-size:2rem;color:var(--mint)}
@media(max-width:760px){
  .hero,.selection,.faq{grid-template-columns:1fr}
  .hero{padding:24px;border-radius:20px}
  h1{font-size:clamp(2.2rem,9vw,3.5rem)}
  .home{width:min(93%,390px);justify-self:center}
  nav{gap:10px 15px}nav a{font-size:.85rem}
  .plan{grid-template-columns:1fr}
}`,
    script: `
const postcodes = ${JSON.stringify(areas)};
const input = document.getElementById("postcode");
const answer = document.getElementById("answer");
const promptText = answer.textContent;

function checkArea() {
  const value = input.value.trim();
  const valid = /^[0-9]{5}$/.test(value);
  const matched = postcodes.includes(value);
  answer.dataset.match = matched ? "yes" : "no";
  if (!valid) {
    answer.textContent = "${t("Please enter exactly five digits.","Sila masukkan tepat lima digit.")}";
    input.focus();
    return;
  }
  answer.textContent = matched
    ? value + " · ${t("We cover your area. See plans below.","Dalam kawasan perkhidmatan. Lihat pakej di bawah.")}"
    : value + " · ${t("Outside our current coverage.","Di luar kawasan perkhidmatan buat masa ini.")}";
}
document.getElementById("lookup").addEventListener("click",checkArea);
input.addEventListener("keydown",event => { if (event.key === "Enter") checkArea(); });
input.addEventListener("input",() => {
  answer.textContent = promptText;
  delete answer.dataset.match;
});

const rooms = ${JSON.stringify(tasks,null,2)};
const additional = ${JSON.stringify(extra)};
let plan = 0;
let room = 0;
function drawTasks() {
  const tasks = rooms[room].slice();
  if (plan === 1) tasks.push(additional[room]);
  document.getElementById("checklist").replaceChildren(...tasks.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
}
function bindChoices(selector, choose) {
  const options = document.querySelectorAll(selector);
  options.forEach((option,index) => option.addEventListener("click", () => {
    options.forEach(other => other.setAttribute("aria-pressed",other === option));
    choose(index);
    drawTasks();
  }));
}
bindChoices(".plan",index => { plan = index; });
bindChoices(".rooms button",index => { room = index; });
drawTasks();`,
  };
}
