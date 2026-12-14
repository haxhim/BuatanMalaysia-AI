// Times are minutes from midnight. Put the running order here for both language editions.
export function festival(t) {
  const stages = [t("Main stage", "Pentas utama"), t("Art yard", "Laman seni"), t("Studio theatre", "Teater studio")];
  const acts = [
    [540, 580, 0, "Gendang Kilat", t("A drumline marches through the crowd to open the festival.", "Pasukan gendang berarak di celah penonton untuk membuka tirai pesta.")],
    [560, 615, 1, "Cetak Ceria", t("Print a two-colour tote with the printmaking crew.", "Cetak dua warna pada beg kain bersama kru seni cetak.")],
    [585, 620, 2, "Lorong 52", t("Shadow puppets tell the tale of a lost street cat.", "Teater bayang tentang seekor kucing yang tersesat di kota.")],
    [630, 675, 0, "Bising Manis", t("Bedroom pop meets live kompang in a five-piece band.", "Lima pemuzik menggabungkan pop indie dengan paluan kompang.")],
    [645, 695, 1, "Kertas Terbang", t("Fold an origami bird for the giant hanging sculpture.", "Lipat burung origami untuk arca gantung gergasi.")],
    [690, 730, 2, "Sajak Saku", t("Poetry over a live bass line. Bring four lines of your own.", "Deklamasi puisi diiringi petikan bes. Bawa empat baris puisi sendiri.")],
    [810, 870, 1, "Warna Kita", t("Add a stencilled tile to the school mural.", "Tambah satu jubin bercorak stensil pada mural sekolah.")],
    [825, 880, 2, "Improv Rojak", t("The audience picks the setting for a comedy sketch.", "Penonton pilih latar tempat untuk sketsa komedi.")],
    [885, 940, 0, "Ombak Stereo", t("A synth-pop finale with a live light-painting show.", "Persembahan penutup pop elektronik dengan lukisan cahaya secara langsung.")]
  ];
  const times = n => Math.floor(n / 60).toString().padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  const rowTime = a => times(a[0]) + "–" + times(a[1]);
  const add = t("Add", "Tambah"), remove = t("Remove", "Buang");
  const poster = `<svg viewBox="0 0 560 438" aria-hidden="true" class="poster">
  <defs>
    <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill="#231442"/></pattern>
    <g id="gem-star" fill="#ffdf43" stroke="#231442" stroke-width="5" stroke-linejoin="round"><path d="M0-40Q1-2 34 0Q1 3 0 40Q-2 3-34 0Q-2-2 0-40Z"/></g>
    <g id="speaker" stroke="#231442" stroke-width="5">
      <circle r="68" fill="#ff653c"/><circle r="57" fill="#231442"/>
      <circle r="46" fill="url(#dots)" stroke="#c7b4ff"/><circle r="32" fill="#c7b4ff"/>
      <path d="M-17 0Q0-28 17 0M-17 12Q0 32 17 10" fill="none" stroke-linecap="round"/>
    </g>
  </defs>
  <circle cx="270" cy="226" r="199" fill="#ff653c"/><circle cx="246" cy="239" r="187" fill="url(#dots)"/>
  <path d="M60 298L5 270 110 221 40 140 175 173 215 14 264 139 408 12 374 141 545 105 451 221 556 295 426 303 448 413 325 335 188 425 157 339 26 364Z" fill="#ffdf43" stroke="#231442" stroke-width="6"/>
  <g transform="rotate(-11 269 230)" stroke="#231442" stroke-linejoin="round" stroke-width="7">
    <path d="M192 170V77H368V170" fill="none" stroke-width="26"/><path d="M192 170V77H368V170" fill="none" stroke="#fff9dd" stroke-width="11"/>
    <rect x="79" y="151" rx="25" width="402" height="214" fill="#231442"/>
    <rect x="68" y="137" rx="23" width="402" height="212" fill="#c7b4ff"/>
    <rect x="85" y="152" rx="10" width="368" height="39" fill="#fffcdf"/>
    <path d="M157 171H423M169 161V172M183 161V172M197 161V172M211 161V172M225 161V172M239 161V172M253 161V172M267 161V172M281 161V172M295 161V172M309 161V172M323 161V172M337 161V172M351 161V172M365 161V172M379 161V172M393 161V172M407 161V172" stroke-width="3"/>
    <path d="M370 157V186" stroke="#ff5b3b"/>
    <circle cx="106" cy="171" r="9" fill="#ff653c" stroke-width="4"/><circle cx="132" cy="171" r="9" fill="#ffdf43" stroke-width="4"/>
    <use href="#speaker" x="155" y="267"/><use href="#speaker" x="383" y="267"/>
    <rect x="230" y="238" width="78" height="64" rx="8" fill="#fffcdf" stroke-width="5"/>
    <rect x="240" y="249" width="58" height="20" rx="10" fill="#ffdf43" stroke-width="4"/>
    <circle cx="252" cy="259" r="2"/><circle cx="286" cy="259" r="2"/>
    <path d="M242 300L250 283H288L296 300Z" fill="#ff653c" stroke-width="4"/>
    <path d="M232 219H306M236 317H302" stroke-width="9"/>
  </g>
  <g fill="#fff9dd" stroke="#231442" stroke-width="5" stroke-linejoin="round">
    <path d="M78 132V48L142 30V103C139 127 90 130 106 103Q114 92 128 93V59L92 69V128C89 155 39 159 55 135Q61 126 78 132Z"/>
    <path d="M495 76L511 16Q535 39 526 61L516 48L506 87C499 111 454 100 469 82Q476 72 495 76Z"/>
  </g>
  <use href="#gem-star" x="43" y="210"/><use href="#gem-star" x="470" y="344"/><use href="#gem-star" x="344" y="390"/>
  </svg>`;
  return {
    body: `<header><div class="wrap bar"><b class="mark">✺ GEMA!</b>
      <button class="jump" data-go="lineup">${t("Line-up", "Acara")} ↓</button>
      <button class="jump ticket" data-go="plan">${t("My day", "Jadual saya")} <span id="count">0</span></button>
    </div></header>
    <main>
      <div class="hero"><div class="wrap bill">
        <div class="headline"><strong class="tab">${t("School arts festival", "Pesta seni sekolah")}</strong>
          <h1>GEMA!</h1>
          <p>${t("Nine acts. Three stages. One school turned inside out.", "Sembilan acara. Tiga pentas. Satu sekolah penuh warna.")}</p>
          <div class="date">17.07.2027 &nbsp; ✹ &nbsp; ${t("Saturday", "Sabtu")}</div>
          <small>${t("Sekolah Seroja grounds", "Perkarangan Sekolah Seroja")} · ${t("Free entry", "Masuk percuma")}</small>
        </div>${poster}
      </div></div>
      <div class="wrap schedule">
        <section id="lineup" tabindex="-1">
          <small class="label">01 / ${t("Festival guide", "Panduan pesta")}</small>
          <h2>${t("Pick your acts", "Pilih acara")}</h2>
          <div class="filters" role="group" aria-label="${t("Filter by stage", "Tapis ikut pentas")}">
            ${[t("All", "Semua"), ...stages].map((name, i) => `<button data-stage="${i-1}" aria-pressed="${i===0}">${name}</button>`).join("")}
          </div>
          <div id="running">${acts.map((a, i) => `<article class="s${a[2]}">
            <div class="when"><b>${rowTime(a)}</b><small>${stages[a[2]]}</small></div>
            <div><h3>${a[3]}</h3><p>${a[4]}</p></div>
            <button data-act="${i}" aria-label="${add} · ${a[3]}" aria-pressed="false">+ ${add}</button>
          </article>`).join("")}</div>
        </section>
        <aside id="plan" tabindex="-1"><small class="label">02 / ${t("Personal pass", "Pas peribadi")}</small>
          <h2>${t("My day", "Jadual saya")}</h2>
          <p id="notice" role="status"></p>
          <div id="picks">${acts.map((a,i) => `<div class="pick" hidden>
            <div><small>${rowTime(a)} · ${stages[a[2]]}</small><strong>${a[3]}</strong><span class="warning" hidden>${t("Time clash", "Masa bertindih")}</span></div>
            <button data-drop="${i}" aria-label="${remove} · ${a[3]}">×</button>
          </div>`).join("")}</div>
          <button id="suggest">${t("Try the music route", "Cuba jadual muzik")} ↗</button>
          <button id="clear" hidden>${t("Clear my day", "Kosongkan jadual")}</button>
          <div class="stub"><b>GEMA! • 17 JUL 27</b><span aria-hidden="true"></span></div>
        </aside>
      </div>
    </main>
    <footer><div class="wrap"><b>✺ ${t("Before you go", "Sebelum ke pesta")}</b>
      <p>${t("Gates open at 08:30. Pick up a stage map at Gate A. Bring a tote for printing and a bottle to refill by the canteen.", "Pintu dibuka pada 08:30. Ambil peta pentas di Pintu A. Bawa beg kain untuk aktiviti cetakan dan botol untuk diisi semula di tepi kantin.")}</p></div></footer>`,
    css: `:root{--ink:#231442;--purple:#5534cb;--yellow:#ffdf43;--paper:#fff9e7;color:var(--ink);background:var(--paper)}
    .wrap{width:min(1160px,91%);margin-inline:auto}
    button{font:inherit;font-size:.88rem;font-weight:800;cursor:pointer;color:inherit;background:none;border:2px solid var(--ink);padding:8px 15px;border-radius:30px;line-height:1.35;min-height:40px}
    button:focus-visible{outline:3px solid #d43707;outline-offset:4px}
    button:hover{box-shadow:2px 2px var(--ink);transform:translate(-1px,-1px)}
    header{position:sticky;top:0;z-index:2;background:var(--paper);border-bottom:3px solid}
    .bar,.filters,.stub,.pick{display:flex;align-items:center;gap:10px}
    .bar{min-height:69px;padding-block:8px}
    .mark{font:italic 1000 clamp(18px,3vw,28px)/1 Arial,sans-serif;letter-spacing:-.06em;margin-right:auto}
    [data-go=lineup]{border:0}.ticket{background:var(--yellow);padding:6px 9px 6px 16px}
    #count{display:inline-block;min-width:25px;padding:3px 5px;border-radius:14px;margin-left:5px;color:var(--paper);background:var(--ink)}
    .hero{background:var(--purple);color:var(--paper);border-bottom:4px solid var(--ink)}
    .bill{display:grid;align-items:center;grid-template-columns:1fr 1fr;padding-block:clamp(26px,3vw,42px)}
    .headline{padding:8px 0 10px 2%}
    .tab,.label,.when b,.date,.stub{font:800 .86rem/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.06em}
    .tab{display:inline-block;transform:rotate(-3deg);background:var(--yellow);color:var(--ink);padding:7px 14px;box-shadow:4px 4px var(--ink)}
    h1,h2,h3{font-family:Arial,system-ui,sans-serif;font-weight:1000;letter-spacing:-.055em;line-height:1}
    h1{font-size:clamp(60px,12vw,158px);letter-spacing:-.085em;transform:rotate(-4deg) skew(-8deg);text-shadow:3px 4px #ff653c,6px 8px var(--ink);margin:18px 0 27px -1%;width:95%}
    .headline p{font-size:clamp(18px,2.2vw,29px);font-weight:800;max-width:25ch;line-height:1.17;letter-spacing:-.03em}
    .date{font-size:clamp(16px,1.8vw,24px);color:var(--yellow);margin-top:1.15em}
    .headline small{font-size:1rem}.poster{width:100%}
    .schedule{display:grid;grid-template-columns:2.1fr 1fr;align-items:start;gap:5%;margin-block:clamp(36px,5vw,69px)}
    #lineup,#plan{scroll-margin-top:90px}
    .label{color:var(--purple)}h2{font-size:clamp(32px,4vw,55px);margin:9px 0 20px}
    .filters{flex-wrap:wrap;gap:7px;margin:0 0 23px}
    button[aria-pressed=true],#suggest{background:var(--ink);color:var(--paper)}
    article{display:grid;grid-template-columns:133px 1fr auto;gap:16px;align-items:center;border-top:2px solid;padding:23px 0}
    article:last-child{border-bottom:2px solid}.when{display:grid;gap:7px}
    .when b{letter-spacing:0;font-size:1rem}
    .when small{justify-self:start;font-weight:800;background:#ffd139;border-radius:4px;padding:3px 7px}
    .s1 small{background:#ffa88f}.s2 small{background:#c9b8ff}
    h3{font-size:clamp(23px,2vw,28px);margin-bottom:6px;letter-spacing:-.04em}
    article p,aside p{font-size:.91rem;color:#483e5d}.s0 button,.s1 button,.s2 button{min-width:100px}
    #plan{background:var(--yellow);padding:clamp(16px,2vw,29px);position:sticky;top:90px;max-height:calc(100vh - 110px);overflow:auto;border:3px solid;border-radius:14px;box-shadow:6px 6px}
    #plan h2{font-size:clamp(28px,3vw,40px);margin-bottom:13px}
    #notice{font-weight:650;color:var(--ink);margin-bottom:15px}
    .pick{justify-content:space-between;border-top:1px dashed;padding-block:12px}
    .pick small,.pick strong,.warning{display:block}.pick strong{font-size:1.1rem}.warning{font-size:.8rem;background:#8a1534;color:#fff;display:inline-block;padding:1px 6px}
    .pick button{border:0;font-size:1.4rem;flex:none;padding:2px;width:40px}
    #clear{margin-top:10px}.stub{border-top:2px dashed;margin-top:22px;justify-content:space-between;padding-top:18px;flex-wrap:wrap}
    .stub span{height:35px;flex:1;min-width:72px;background:repeating-linear-gradient(90deg,var(--ink) 0 2px,transparent 2px 5px,var(--ink) 5px 6px,transparent 6px 9px,var(--ink) 9px 13px,transparent 13px 15px)}
    footer{background:var(--ink);color:var(--paper);padding:37px 0}footer b{color:var(--yellow);font-size:1.5rem}footer p{max-width:72ch;margin-top:8px}
    @media(max-width:950px){article{grid-template-columns:1fr auto;gap:9px}.when{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:12px}.schedule{grid-template-columns:1.6fr 1fr}}
    @media(max-width:740px){.schedule{display:block}#plan{margin-top:32px;position:static;max-height:none}.bill{grid-template-columns:1fr}.poster{max-width:365px;justify-self:center;margin-top:6px}h1{font-size:min(24vw,150px)}.headline p{max-width:32ch}.headline{text-align:center;padding-inline:0}.headline p{margin:auto}.headline small{font-size:.9rem}}
    @media(max-width:485px){[data-go=lineup]{display:none}.filters button{padding:6px 10px}.bar{gap:3px}.poster{max-width:265px}article{grid-template-columns:1fr}article button{justify-self:start}.tab,.label{font-size:.78rem}}`,
    script: `const acts = ${JSON.stringify(acts.map(a=>a.slice(0,2)))};
const chosen = new Set(), rows = [...document.querySelectorAll('article')];
const choices = [...document.querySelectorAll('[data-act]')], picks = [...document.querySelectorAll('.pick')];
const notice = document.getElementById('notice'), count = document.getElementById('count');
const suggest = document.getElementById('suggest'), clear = document.getElementById('clear');
function update(){
  let clashes = false;
  acts.forEach(([start, end], i) => {
    const on = chosen.has(i);
    const conflict = on && [...chosen].some(j => j !== i && start < acts[j][1] && acts[j][0] < end);
    if(conflict) clashes = true;
    const button = choices[i], action = on ? '${remove}' : '${add}';
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', action + ' · ' + rows[i].querySelector('h3').textContent);
    button.textContent = (on ? '✓ ' : '+ ') + action;
    picks[i].hidden = !on;
    picks[i].querySelector('.warning').hidden = !conflict;
  });
  count.textContent = (clashes ? '! ' : '') + chosen.size;
  notice.textContent = !chosen.size ? "${t("Add an act to start. Your pass will flag overlapping times.", "Tambah acara untuk bermula. Pas ini akan menandakan acara yang bertindih.")}" : clashes ? "${t("Times overlap. Remove one of the highlighted acts to make room.", "Masa bertindih. Buang salah satu acara yang ditandakan.")}" : "${t("All clear. No time clashes.", "Semua acara muat dalam jadual.")}";
  suggest.hidden = chosen.size > 0;
  clear.hidden = !chosen.size;
}
for (const button of document.querySelectorAll('[data-go]')) button.onclick = () => {
  const target = document.getElementById(button.dataset.go);
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
};
for(const button of document.querySelectorAll('[data-stage]')) button.onclick = () => {
  const stage = Number(button.dataset.stage);
  document.querySelectorAll('[data-stage]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  rows.forEach(row => row.hidden = stage !== -1 && !row.classList.contains('s' + stage));
};
choices.forEach((button,i) => button.onclick = () => {
  if(chosen.has(i)) chosen.delete(i); else chosen.add(i);
  update();
});
picks.forEach((row,i) => row.querySelector('button').onclick = () => {
  chosen.delete(i); update();
  (chosen.size ? clear : suggest).focus({preventScroll:true});
});
suggest.onclick = () => { [0,3,8].forEach(i => chosen.add(i)); update(); clear.focus({preventScroll:true}); };
clear.onclick = () => { chosen.clear(); update(); suggest.focus({preventScroll:true}); };
update();`
  };
}
