// Coordinates use the same 720 × 510 grid as the printed map.
export function trail(t) {
  const stops = [
    [112, 375, "Stesen Jambu", "#f3a578",
      t("The old tram stop now shelters an open-air reading room. Clay tiles keep the little platform cool.", "Hentian trem lama ini kini menjadi ruang bacaan terbuka. Genting tanah liat menyejukkan pelantar kecil ini."),
      t("Count the arches along the front of the station.", "Kira bilangan gerbang di hadapan stesen."),
      t("Three arches frame the platform.", "Tiga gerbang menghiasi pelantar."),
      t("Follow the palms north to the fish wall.", "Susuri deretan palma ke utara menuju mural ikan."), "250 m",
      '<path d="M13 49H107V90H13Z" fill="#ffe6a7"/><path d="M4 50L19 24H101L116 50Z" fill="#db684c"/><path d="M20 50L31 24M41 50L47 24M60 50V24M79 50L73 24M100 50L89 24M7 91H113"/><path d="M19 90V69A10 10 0 0 1 39 69V90ZM50 90V69A10 10 0 0 1 70 69V90ZM81 90V69A10 10 0 0 1 101 69V90Z" fill="#558c85"/>'],
    [150, 172, "Lorong Keli", "#93c8de",
      t("A blue catfish swims across a former ice shop. The artists shaped its scales like the fish baskets once stacked here.", "Seekor ikan keli biru merentasi dinding bekas kedai ais. Sisiknya menyerupai bakul ikan yang pernah disusun di sini."),
      t("Which way is the catfish swimming?", "Ke arah mana ikan keli berenang?"),
      t("Left. The two trailing whiskers start at its mouth.", "Ke kiri. Dua sesungut panjang terjulur dari mulutnya."),
      t("Walk east through the row of old shops.", "Berjalan ke timur melalui deretan kedai lama."), "300 m",
      '<rect x="6" y="20" width="108" height="68" rx="4" fill="#ffdda4"/><path d="M17 54Q38 15 88 50L108 36L104 54L108 72L88 59Q40 88 17 54Z" fill="#3e90b4"/><path d="M42 36Q53 14 73 41ZM45 39Q60 51 42 72M57 45Q69 53 57 61M70 46Q83 53 70 59M18 55Q13 66 30 76M20 55Q18 76 48 81" fill="none"/><circle cx="33" cy="48" r="2" fill="#123b35"/>'],
    [344, 210, "Pawagam Sinar", "#ffc558",
      t("This tiny cinema once showed silent films. Its new tenants make hand-drawn animations upstairs.", "Pawagam kecil ini pernah menayangkan filem bisu. Penyewa baharu menghasilkan animasi lukisan tangan di tingkat atas."),
      t("Spot the symbol on the cinema roof.", "Cari lambang di atas bumbung pawagam."),
      t("A gold star above the striped awning.", "Bintang emas di atas sengkuap berjalur."),
      t("Turn towards the hill at the next corner.", "Di simpang seterusnya, belok ke arah bukit."), "350 m",
      '<path d="M13 92V33H36V20H84V33H107V92Z" fill="#ff9d88"/><path d="M60 6L65 17L78 18L68 27L70 40L60 33L50 40L52 27L42 18L55 17Z" fill="#ffcf4a"/><path d="M10 47H110L116 61H4Z" fill="#fffae5"/><path d="M23 48L19 60M41 48L39 60M60 48V60M79 48L81 60M97 48L101 60" stroke="#cd533b" stroke-width="7"/><path d="M24 68H42V84H24ZM78 68H96V84H78ZM49 92V67H71V92Z" fill="#436e72"/><path d="M8 92H112"/>' ],
    [536, 143, "Menara Pagi", "#c8b4e6",
      t("The clock tower marks the former market square. A mosaic at its base traces the river before the bridges were built.", "Menara jam ini menandakan tapak pasar lama. Mozek di bawahnya menggambarkan aliran sungai sebelum jambatan dibina."),
      t("What time do the clock hands show?", "Pukul berapa pada muka jam?"),
      t("Three o’clock. The longer hand points up.", "Pukul tiga tepat. Jarum panjang menghala ke atas."),
      t("Walk south to the riverside kite garden.", "Berjalan ke selatan ke taman wau di tepi sungai."), "400 m",
      '<path d="M38 92V35H82V92Z" fill="#fcdf96"/><path d="M30 35L60 7L90 35Z" fill="#477979"/><path d="M60 6V1M30 92H90M39 76H81"/><circle cx="60" cy="55" r="16" fill="#fff8e6"/><path d="M60 43V55H69M50 92V85Q60 74 70 85V92" fill="none"/>' ],
    [456, 373, "Taman Angin", "#f4aaac",
      t("Young kite makers hang a new design here each season. Watch how the curved wings echo the bend in the river.", "Pembuat wau muda menggantung rekaan baharu di sini setiap musim. Lihat lengkungan sayap yang menyerupai selekoh sungai."),
      t("Which shape appears at the base of the kite?", "Apakah bentuk di bahagian bawah wau?"),
      t("A crescent. Try sketching it in one stroke.", "Bulan sabit. Cuba lakarkannya dengan satu goresan."),
      t("Finish beside the river and check your passport below.", "Tamat di tepi sungai. Semak pasport anda di bawah."), "",
      '<path d="M60 6Q74 39 113 42Q104 65 60 61Q16 65 7 42Q46 39 60 6Z" fill="#d95b44"/><path d="M60 9V93M9 43H110M28 73Q60 94 92 73Q79 97 60 95Q41 97 28 73Z" fill="#ffca47"/><path d="M60 23L73 43L60 59L47 43Z" fill="#ffce6a"/><path d="M9 42Q1 56 15 64M111 42Q119 56 105 64" fill="none"/>' ]
  ];
  const drawing = stop => `<svg viewBox="0 0 120 100" aria-hidden="true"><g stroke="#153e34" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${stop[9]}</g></svg>`;
  const tree = (x, y) => `<g transform="translate(${x} ${y})" stroke="#427661" stroke-width="2"><path fill="#7dab78" d="M-10 3Q-20-2-13-13Q-15-27 0-30Q16-28 13-13Q24-1 10 3Z"/><path fill="none" d="M0-20V13M-6-11L0-6L6-14"/></g>`;
  const greens = [[52,104],[84,87],[225,56],[253,87],[305,72],[378,70],[440,110],[624,185],[556,220],[190,231],[76,239],[226,365],[322,300],[350,325],[271,425],[294,456],[70,451],[373,412],[519,420],[650,455],[679,431]];
  const map = `<svg viewBox="0 0 720 510" aria-hidden="true">
    <defs><pattern id="park" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r="1.2" fill="#689666" opacity=".65"/></pattern></defs>
    <rect width="720" height="510" fill="#e4e7b8"/>
    <path fill="#b4d29f" d="M-20 180Q193 200 202 84Q235 10 346 110T578 71L636-30H-20ZM-20 465Q120 376 219 430T361 396T580 419L566 526H-20ZM367 284Q401 243 330 230T199 310T279 345T367 284Z"/>
    <rect width="720" height="510" fill="url(#park)"/>
    <path d="M750-24C587 96 735 149 607 240S611 432 490 535" stroke="#8fc7c2" stroke-width="75" fill="none"/>
    <path d="M758-24C596 96 751 151 613 246S632 445 514 540" stroke="#d6ebd3" stroke-dasharray="25 9 10 21" stroke-width="3" fill="none"/>
    <g fill="none" stroke="#fff7d9" stroke-width="22" stroke-linejoin="round">
      <path d="M-5 182L150 172L252 210H444L536 143L665 170M48 536L112 375L150 172L126-18M-28 362L112 375H456L556 432M112 375L342 210L367-31M444 210L456 373L380 510M289 510L232 284L265 50M405 305L536 275L536 143L574-25M-13 245L108 253M172 57L415 86L536 143"/>
    </g>
    <g fill="#df9773" stroke="#976647" stroke-width="1.4">
      ${[[32,282],[67,285],[174,255],[258,151],[286,151],[314,151],[378,105],[403,105],[411,243],[467,204],[497,204],[165,399],[198,402],[324,401],[386,333],[483,310],[578,132]].map(([x,y]) => `<path d="M${x} ${y}h18v30h-18zM${x+9} ${y}v30"/>`).join("")}
    </g>
    ${greens.map(([x,y])=>tree(x,y)).join("")}
    <path d="M112 375L150 172L252 210H444L536 143L536 275L456 373" stroke="#c25030" stroke-width="6" stroke-dasharray="10 10" stroke-linecap="round" fill="none"/>
    <g transform="translate(643 335)" stroke="#14382f" stroke-linejoin="round" stroke-width="2">
      <circle r="34" fill="#fff8dd"/><path d="M0-30L10 0L0 30L-10 0Z" fill="#e56745"/><path d="M0-30L10 0H-10Z" fill="#14382f"/>
    </g>
  </svg>`;
  const stamp = t("Stamp passport", "Cop pasport");
  const undo = t("Undo stamp", "Padam cop");
  return {
    body: `<header class="wrap"><div class="brand"><span aria-hidden="true">✳</span> Jejak Rona</div>
      <button id="toPassport">${t("Passport","Pasport")} &nbsp;<b id="total">0/5</b> ↓</button></header>
    <main class="wrap">
      <div class="intro"><div><p class="eyebrow">${t("Illustrated walks · No. 01", "Jejak bergambar · Bil. 01")}</p>
        <h1>Teluk Jambu</h1></div>
        <p>${t("A self-guided art walk through a fictional Malaysian town. Pick a numbered stop, spot a detail and collect a stamp.", "Terokai jejak seni di sebuah pekan rekaan Malaysia. Pilih hentian bernombor, cari butiran pada ilustrasi dan kumpul cop.")}</p>
      </div>
      <div class="guide">
        <section aria-label="${t("Trail map","Peta laluan")}">
          <div id="map">${map}
            ${stops.map((s,i) => `<button class="pin" data-pin="${i}" aria-label="${i+1} · ${s[2]}">${drawing(s)}<b>${i+1}</b></button>`).join("")}
          </div>
          <div class="key"><span>1.3 km</span><span>35 ${t("min", "minit")}</span><span>5 ${t("stops", "hentian")}</span><span class="route">${t("Route", "Laluan")}</span></div>
        </section>
        <section id="place" aria-label="${t("Stop guide","Panduan hentian")}">
          <div class="steps"><button id="prev" aria-label="${t("Previous stop","Hentian sebelumnya")}">←</button>
            <strong class="eyebrow" id="position"></strong>
            <button id="next" aria-label="${t("Next stop","Hentian seterusnya")}">→</button></div>
          ${stops.map(s => `<article hidden>
            <figure>${drawing(s)}</figure>
            <h2>${s[2]}</h2><p>${s[4]}</p>
            <details><summary>${s[5]}</summary><p>${s[6]}</p></details>
          </article>`).join("")}
          <button id="stamp">${stamp}</button>
          <p id="hint"></p>
        </section>
      </div>
      <section id="passport" tabindex="-1">
        <div><p class="eyebrow">${t("Field notes", "Catatan kembara")} &nbsp; / &nbsp; TJ–01</p>
        <h2>${t("My trail passport", "Pasport jejak saya")}</h2><p id="status" role="status"></p></div>
        <div class="imprints">${stops.map((s,i) => `<button data-print="${i}" aria-label="${i+1} · ${s[2]}">
          <span><b>${i+1}</b>${drawing(s)}</span><small>${s[2]}</small></button>`).join("")}</div>
      </section>
    </main>`,
    css: `:root{--green:#163f34;--paper:#f8f3e5;--rust:#a54124;color:var(--green);background:var(--paper)}
    .wrap{width:min(92%,1220px);margin-inline:auto}
    button{border:0;cursor:pointer;background:none;color:inherit;font:inherit}
    button:focus-visible,summary:focus-visible{outline:3px solid #ae4928;outline-offset:4px}
    header,.intro,.steps,.key,.brand{display:flex;align-items:center;gap:14px;justify-content:space-between}
    header{border-bottom:1px solid #aeb5a1;padding-block:18px}
    .brand{font:bold clamp(19px,2.2vw,27px) Georgia,serif;letter-spacing:-.04em;gap:8px}.brand span{font:32px/1 system-ui;color:var(--rust)}
    #toPassport{padding:9px 17px;background:var(--green);border-radius:24px;font-size:14px;color:#fff7db}
    #toPassport b{color:#ffcb82}.intro{margin:clamp(27px,4vw,57px) 0 30px;align-items:end}
    .intro>p{width:37%;max-width:48ch;color:#405346}
    .eyebrow{font:700 .76rem/1.55 ui-monospace,monospace;color:var(--rust);letter-spacing:.1em;text-transform:uppercase}
    h1,h2{font:normal clamp(44px,7vw,94px)/1 Georgia,serif;letter-spacing:-.058em;margin:7px 0 0}
    h2{font-size:clamp(28px,3vw,40px);margin:7px 0 13px}
    .guide{display:grid;grid-template-columns:1.85fr 1fr;gap:clamp(16px,2.6vw,40px);align-items:start}
    #map{position:relative;border:1px solid #467564;border-radius:22px;overflow:hidden}
    #map>svg{display:block;width:100%}
    .pin{position:absolute;width:16%;height:24%;min-width:38px;min-height:44px;display:flex;align-items:flex-end;justify-content:center;padding:0;transform:translate(-50%,-75%);border-radius:20%}
    ${stops.map((s,i) => `[data-pin="${i}"]{left:${s[0]/7.2}%;top:${s[1]/5.1}%}article:nth-of-type(${i+1}) figure{background:${s[3]}}`).join("")}
    .pin svg{position:absolute;width:90%;bottom:27%;filter:drop-shadow(1px 3px 0 #fff8e8)}
    .pin b{z-index:1;display:grid;place-items:center;background:#fff8e8;color:var(--green);height:clamp(24px,3.5vw,40px);aspect-ratio:1;border:2px solid;border-radius:50%;font-size:clamp(13px,1.65vw,19px);box-shadow:0 2px 4px #25463244}
    .pin.visited b{background:var(--green);color:white}
    .pin[aria-pressed=true] b,.pin:hover b{color:#fff8e8;background:var(--rust);box-shadow:0 0 0 4px #ffc267}
    .key{justify-content:start;flex-wrap:wrap;gap:10px 20px;margin:16px 4px 5px;font-size:.88rem;font-weight:650}
    .route{margin-left:auto}.route:before{content:"";width:28px;border-top:3px dashed #c25030;display:inline-block;vertical-align:middle;margin-right:8px}
    #place{background:#fffcf2;padding:clamp(17px,2vw,30px);border:1px solid #c7c6ad;border-radius:22px;box-shadow:0 5px 0 #e6dfca}
    .steps button{border:1px solid #a5ad98;width:40px;height:40px;font-size:22px;line-height:1;border-radius:50%}
    .steps button:hover,#toPassport:hover,#stamp:hover{background:var(--rust);color:white}
    figure{width:118px;height:118px;display:grid;place-items:center;border-radius:50%;margin:4px auto 14px}
    figure svg{width:86%}article p{font-size:.96rem;color:#3b5448}
    details{padding:13px 0;margin:15px 0;border-block:1px dashed #adb49e}
    summary{cursor:pointer;font-size:.9rem;font-weight:700}details p{padding-top:9px;color:var(--rust)}
    #stamp{width:100%;border-radius:10px;background:var(--green);color:var(--paper);padding:13px 12px;font-weight:700}
    #stamp[aria-pressed=true]{background:#e3ecd6;color:#17462f}
    #hint{margin-top:13px;font-size:.84rem;color:#4e604e}
    #passport{margin:36px 0 56px;background:#ede9d7;border:1px solid #b7bd9f;border-radius:20px;display:grid;grid-template-columns:1fr 2fr;align-items:center;gap:20px;padding:clamp(20px,3vw,42px)}
    #passport h2{font-style:italic}#status{font-size:.92rem}
    .imprints{display:grid;grid-template-columns:repeat(5,1fr);gap:9px;align-items:start}
    .imprints button{padding:2px;display:grid;justify-items:center;gap:8px}
    .imprints span{position:relative;display:grid;place-items:center;width:min(100%,94px);aspect-ratio:1;border:2px dashed #98a791;border-radius:50%}
    .imprints svg{width:78%;display:none;transform:rotate(-12deg)}
    .imprints .visited svg{display:block}.visited span b{display:none}
    .imprints .visited span{background:#fff8e6;border:5px double var(--rust)}
    .imprints button:hover span{border-color:var(--rust);background:#fff8e6}
    .imprints small{font-size:.77rem;font-weight:650}
    @media(max-width:850px){.guide{grid-template-columns:1.35fr 1fr}.intro>p{width:45%}#passport{grid-template-columns:1fr}}
    @media(max-width:700px){.intro{display:block}.intro>p{margin-top:14px;width:100%}h1{font-size:clamp(43px,12vw,73px)}.guide{grid-template-columns:1fr}.pin b{height:clamp(24px,6vw,36px)}.key{font-size:.78rem;gap:8px 12px}#toPassport{padding:8px 10px;font-size:.78rem}.brand{gap:3px}.brand span{font-size:23px}}
    @media(max-width:485px){.imprints{grid-template-columns:repeat(3,1fr);gap:12px}.route{margin-left:0}.route:before{width:16px}.steps{gap:5px}}
    `,
    script: `const pins = [...document.querySelectorAll('[data-pin]')];
const prints = [...document.querySelectorAll('[data-print]')];
const pages = [...document.querySelectorAll('#place article')];
const hints = ${JSON.stringify(stops.map(s => s[8] ? s[8]+' → '+s[7] : s[7]))};
const stamp = document.getElementById('stamp');
const visited = new Set();
let current = 0;
function show(i){
  current = (i + pages.length) % pages.length;
  pages.forEach((page,j) => {
    page.hidden = j !== current;
    pins[j].setAttribute('aria-pressed', String(j === current));
    pins[j].classList.toggle('visited', visited.has(j));
    prints[j].classList.toggle('visited', visited.has(j));
    prints[j].setAttribute('aria-label', page.querySelector('h2').textContent + (visited.has(j) ? ' · ${t("Stamped","Sudah dicop")}' : ' · ${t("No stamp","Belum dicop")}'));
  });
  document.getElementById('position').textContent = '${t("Stop","Hentian")} 0' + (current + 1) + ' / 05';
  document.getElementById('hint').textContent = hints[current];
  stamp.textContent = visited.has(current) ? '↶ ${undo}' : '✳ ${stamp}';
  stamp.setAttribute('aria-pressed', String(visited.has(current)));
  document.getElementById('total').textContent = visited.size + '/5';
  document.getElementById('status').textContent = visited.size === 5 ? '${t("All five stamps! Your Teluk Jambu walk is complete.", "Cukup lima cop! Anda telah melengkapkan jejak Teluk Jambu.")}' : '${t("Stamps collected", "Cop terkumpul")} · ' + visited.size + '/5';
}
pins.forEach((button,i) => button.onclick = () => {
  show(i);
  if (document.getElementById('place').getBoundingClientRect().top > window.innerHeight * 0.72) document.getElementById('place').scrollIntoView({block:'start'});
});
prints.forEach((button,i) => button.onclick = () => {
  show(i);
  document.querySelector('.guide').scrollIntoView({block:'start'});
  pins[i].focus({preventScroll:true});
});
document.getElementById('prev').onclick = () => show(current - 1);
document.getElementById('next').onclick = () => show(current + 1);
document.getElementById('toPassport').onclick = () => {
  document.getElementById('passport').focus({preventScroll:true});
  document.getElementById('passport').scrollIntoView();
};
stamp.onclick = () => {
  if(visited.has(current)) visited.delete(current); else visited.add(current);
  show(current);
};
show(0);`
  };
}
