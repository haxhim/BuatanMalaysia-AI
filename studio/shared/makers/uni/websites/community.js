// The artwork is drawn when the site is generated. No assets or runtime libraries are required.
function observatory() {
  const stars = Array.from({ length: 145 }, (_, n) => {
    const x = (n * n * 17 + n * 67 + 31) % 797, y = (n * 173 + 13) % 465;
    return `<circle cx="${x}" cy="${y}" r="${[.65, 1, .9, 1.35, .7][n % 5]}" opacity=".${5 + n % 5}"/>`;
  }).join("");
  const trees = Array.from({length: 32}, (_, k) => {
    const x = k * 26, y = Math.round(498 - x * .125 + 26 * Math.sin(k * .31));
    return `<path transform="translate(${x} ${y}) scale(${.62 + (k * 31 % 11) / 14})" d="M0 -66L-13 -26L-6 -29L-20 0H20L6 -29L13 -26Z"/>`;
  }).join("");
  return `<svg class="mountain" aria-hidden="true" viewBox="0 0 800 570">
    <defs>
      <radialGradient id="glow"><stop stop-color="#fce3ae" stop-opacity=".32"/><stop offset="1" stop-color="#dd8bc6" stop-opacity="0"/></radialGradient>
      <linearGradient id="dome"><stop stop-color="#cbd7ff"/><stop offset=".58" stop-color="#766999"/><stop offset="1" stop-color="#302c58"/></linearGradient>
      <linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".26" stop-color="white"/></linearGradient>
      <mask id="edge"><rect width="800" height="570" fill="url(#fade)"/></mask>
    </defs>
    <g mask="url(#edge)">
      <g fill="#e9f7ff">${stars}</g>
      <circle cx="399" cy="198" r="265" fill="url(#glow)"/>
      <g fill="none" stroke="#ecdfc7" opacity=".38"><circle cx="399" cy="198" r="178" stroke-dasharray="2 7"/><circle cx="399" cy="198" r="130"/>
        <ellipse cx="399" cy="198" rx="321" ry="92" transform="rotate(-26 399 198)"/></g>
      <path d="M404 110A88 88 0 1 0 485 214A76 76 0 0 1 404 110" fill="#ffebbd"/>
      <path fill="#ffe7b0" d="M199 172l4 16 15 4-15 4-4 16-4-16-15-4 15-4zm437-76 3 12 12 3-12 3-3 12-3-12-12-3 12-3zm-139 4 2 8 8 2-8 2-2 8-2-8-8-2 8-2z"/>
      <path d="M0 421L152 363 247 384 354 330 407 342 452 319 511 350 690 273 800 318V570H0Z" fill="#544e87"/>
      <path d="M0 487L112 399 225 439 387 376 463 418 700 313 800 339V570H0Z" fill="#30325e"/>
      <path d="M0 507Q166 415 332 459T800 369V570H0Z" fill="#202541"/>
      <g fill="#0c1326">${trees}<path d="M0 490Q160 528 320 472T550 404Q698 438 800 372V570H0Z"/></g>
      <g transform="translate(560 267)">
        <path d="M-83 75H83V163L-83 151Z" fill="#1a1c38"/><path d="M-83 75H-17V150H-83Z" fill="#393757"/>
        <path d="M-87 75A87 87 0 0 1 87 75Z" fill="url(#dome)"/>
        <path d="M-50 75Q-52 14 -11 -11M48 75Q51 13 11 -11" fill="none" stroke="#252944" stroke-width="2"/>
        <path d="M-39 75Q-44 15 -13 -14L11 -14Q-20 18 -10 75Z" fill="#101429"/>
        <g transform="rotate(35 -25 43)"><rect x="-117" y="31" width="103" height="24" rx="2" fill="#272b52"/><rect x="-115" y="31" width="87" height="5" fill="#b7bbde"/><rect x="-119" y="26" width="13" height="34" fill="#e6b990"/></g>
        <path d="M-93 75H93" stroke-width="10" stroke="#12152a"/>
        <path d="M-71 101v20m20-20v20m20-20v20M5 101v20m48-20v20" stroke-width="8" stroke="#ffe7ac"/>
      </g>
      <path d="M0 522Q270 470 460 436T800 415V570H0Z" fill="#0a1021"/>
    </g>
  </svg>`;
}

export function society(t) {
  const title = t("Lazuardi Astronomy Society", "Kelab Astronomi Lazuardi");
  const sessions = [
    {
      day: "08", month: t("Oct","Okt"), time: "20:15–21:30",
      name: t("Sketch the Moon","Lakaran Bulan"), place: t("East terrace","Teres timur"),
      brief: t("Start with a blank circle. Sketch the boundary between light and shadow, then compare your drawing with another observer’s.", "Mulakan dengan bulatan kosong. Lakarkan sempadan cahaya dan bayang, kemudian bandingkan lakaran anda dengan rakan pemerhati."),
      notes: [
        t("Mark three dark patches on the bright part of the Moon. A soft pencil makes it easier to shade them.", "Tandakan tiga tompok gelap di bahagian Bulan yang terang. Gunakan pensel lembut untuk melorek."),
        t("Rest your elbows on the terrace rail and look for uneven edges along the shadow.", "Sokong siku pada pagar teres dan cari permukaan tidak rata di sepanjang sempadan bayang."),
        t("At the club telescope, choose one crater near the shadow and sketch its rim.", "Gunakan teleskop kelab untuk memilih satu kawah berhampiran bayang dan lakarkan pinggirnya.")
      ]
    },
    {
      day: "16", month: t("Oct","Okt"), time: "21:00–22:00",
      name: t("Paths between stars","Jejak bintang"), place: t("Lake lawn","Padang tasik"),
      brief: t("Trace a triangle of bright stars against the treeline. Return to the same spot after half an hour and draw its new position.", "Surih segi tiga yang dibentuk oleh bintang terang berlatarbelakangkan pepohon. Selepas setengah jam, kembali ke tempat asal dan lukis kedudukan baharunya."),
      notes: [
        t("Turn off bright screens and let your eyes adjust before picking your three stars.", "Padamkan skrin terang dan beri mata masa untuk menyesuaikan diri sebelum memilih tiga bintang."),
        t("Start with the brightest point and sweep slowly towards its nearest neighbour.", "Mulakan dengan bintang paling terang dan alihkan pandangan perlahan-lahan ke bintang yang terdekat."),
        t("Use the widest eyepiece to count faint points around one bright star.", "Gunakan kanta mata dengan medan pandangan paling luas dan kira bintang malap di sekitar satu bintang terang.")
      ]
    },
    {
      day: "24", month: t("Oct","Okt"), time: "20:30–22:00",
      name: t("Colour of starlight","Warna cahaya bintang"), place: t("Observatory deck","Pelantar balai cerap"),
      brief: t("Our guides will point out a pair of stars. Record the colour of each before checking the club’s colour chart.", "Pemandu kami akan menunjukkan dua bintang. Catat warna setiap bintang sebelum menyemak carta warna kelab."),
      notes: [
        t("Compare one warm and one cool point of light. Describe their colours in your own words.", "Bandingkan satu titik cahaya berwarna hangat dengan satu lagi berwarna sejuk. Huraikan warnanya dengan kata-kata sendiri."),
        t("Centre each star in turn to compare the colours without distortion at the edges.", "Letakkan setiap bintang di tengah medan pandangan secara bergilir untuk membandingkan warna tanpa herotan di tepi."),
        t("Ask the guide to shift the focus slightly and compare the two discs of light.", "Minta pemandu mengubah fokus sedikit dan bandingkan kedua-dua cakera cahaya.")
      ]
    }
  ];
  const gear = [t("Unaided eyes","Mata kasar"), t("My binoculars","Binokular sendiri"), t("Club telescope","Teleskop kelab")];
  const kit = [t("Notebook and pencil","Buku nota dan pensel"),t("Red torch","Lampu suluh merah"),t("Water bottle","Botol air")];
  const body = `
<header id="top"><div class="shell">
  <a class="logo" href="#top"><svg aria-hidden="true" viewBox="0 0 56 50" width="50"><circle cx="28" cy="25" r="15" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="28" cy="25" rx="27" ry="6" transform="rotate(-32 28 25)" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="9" r="3" fill="currentColor"/></svg>Lazuardi</a>
  <nav><a href="#nights">${t("Field nights","Malam cerapan")}</a><a href="#plan">${t("My field notes","Nota saya")}</a></nav>
</div></header>
<main>
  <section class="vista"><div class="shell">
    <div class="intro"><p class="eyebrow">${title} · Perak</p>
      <h1>${t("After dark,","Waktu malam,")} <em>${t("look up.","lihatlah langit.")}</em></h1>
      <p>${t("Come watch the night sky with us on Bukit Embun. We share our telescopes, our sketchbooks and the quiet between observations.", "Mari cerapi langit malam bersama kami di Bukit Embun. Kita berkongsi teleskop, buku lakaran dan saat tenang di antara cerapan.")}</p>
      <a class="go" href="#nights">${t("Choose a night","Pilih malam cerapan")} <span aria-hidden="true">↓</span></a>
    </div>
    ${observatory()}
  </div></section>
  <div class="shell field">
    <section id="nights"><p class="eyebrow">${t("October programme","Program Oktober")} / 01</p>
      <h2>${t("Field nights","Malam cerapan")}</h2>
      <p>${t("Every session is free. Pick one to prepare your field notes.", "Semua sesi percuma. Pilih satu sesi untuk menyediakan nota cerapan anda.")}</p>
      <div class="dates">${sessions.map((s,i) => `<button type="button" data-night="${i}" aria-pressed="${!i}" aria-controls="plan">
        <span class="date">${s.day}<small>${s.month}</small></span>
        <span><strong>${s.name}</strong><small>${s.time} · ${s.place}</small></span><span class="mark" aria-hidden="true"></span>
      </button>`).join("")}</div>
      <details><summary>${t("First time at the observatory?","Kali pertama ke balai cerap?")}</summary>
        <p>${t("Meet your guide by the campus library clock 15 minutes before the start. We walk up together. On cloudy nights we read star maps in the library seminar room instead.", "Temui pemandu di sisi jam perpustakaan kampus 15 minit sebelum sesi bermula. Kita akan mendaki bersama. Jika langit mendung, kita akan membaca peta bintang di bilik seminar perpustakaan.")}</p>
      </details>
    </section>
    <section id="plan" aria-labelledby="night-title">
      <p class="eyebrow">${t("My field notes","Nota cerapan saya")} / 02</p>
      <div aria-live="polite"><h2 id="night-title">${sessions[0].name}</h2>
        <p id="meeting"></p><p id="brief"></p>
      </div>
      <label for="gear">${t("How will you observe?","Bagaimana anda akan membuat cerapan?")}</label>
      <select id="gear">${gear.map((label,i) => `<option value="${i}">${label}</option>`).join("")}</select>
      <p id="notes" role="status"></p>
      <div class="bag"><strong>${t("In my bag","Dalam beg saya")}</strong><output id="packed">0 / 3</output></div>
      ${kit.map(label => `<label class="kit"><input type="checkbox" data-kit><span>${label}</span></label>`).join("")}
    </section>
  </div>
</main>
<footer class="shell"><p>${t("Fictional club programme. Your field notes stay on this page until you reload.", "Program kelab rekaan. Nota cerapan anda kekal di halaman ini sehingga dimuat semula.")}</p><a href="#top">${t("Back to top","Kembali ke atas")} ↑</a></footer>`;
  const css = `
:root{--night:#0a1021;--cream:#fcf2da;--gold:#f1cc93;--line:#35415b;--book:Georgia,"Times New Roman",serif;color-scheme:dark}
body{background:var(--night);color:#c4cddf}
.shell{width:min(1160px,89%);margin:auto}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:5px}
header .shell,nav,.logo,footer,.bag{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
header .shell{padding:18px 0;border-bottom:1px solid var(--line);color:var(--cream)}
nav{font-size:.92rem;gap:clamp(12px,3vw,40px)}
.logo{font:1.7rem var(--book);color:var(--gold);gap:9px}
.vista{background:radial-gradient(ellipse 54% 80% at 74% 58%,#41365d 0%,#182346 43%,transparent 78%),linear-gradient(0deg,#0a1021 0%,#111b37 50%,#0a1021 100%);overflow:hidden}
.vista .shell{position:relative}
.intro{position:relative;width:48%;padding:clamp(68px,8vw,108px) 0 84px;z-index:1}
.mountain{position:absolute;right:-9%;bottom:0;width:73%;height:auto}
.eyebrow{color:var(--gold);text-transform:uppercase;font:600 .72rem/1.65 ui-monospace,monospace;letter-spacing:.14em}
h1,h2,strong{color:var(--cream);font-family:var(--book);font-weight:400}
h1{margin:24px 0;font-size:clamp(3.25rem,6.1vw,5.1rem);line-height:1.02;letter-spacing:-.052em}
h1 em{display:block;color:var(--gold)}
.intro p:not(.eyebrow){max-width:40ch;font-size:1.07rem;line-height:1.75}
.go{display:inline-flex;align-items:center;justify-content:center;gap:24px;background:var(--gold);border-radius:32px;padding:12px 23px;margin-top:28px;font-weight:650;color:var(--night)}
.go span{font-size:1.3rem;line-height:1}
.field{display:grid;grid-template-columns:1.05fr 1fr;gap:clamp(30px,7vw,95px);padding:52px 0 80px;align-items:start}
section[id]{scroll-margin-top:24px}
h2{font-size:clamp(2rem,3.3vw,2.85rem);letter-spacing:-.036em;line-height:1.15;margin:12px 0 14px}
.dates{margin:26px 0 24px;border-top:1px solid var(--line)}
.dates button{display:grid;grid-template-columns:55px 1fr 16px;text-align:left;align-items:center;gap:16px;width:100%;background:none;border:0;border-bottom:1px solid var(--line);padding:20px 12px}
.dates button:hover,.dates [aria-pressed=true]{background:#172139}
.date{font:2rem/1 var(--book);color:var(--gold);text-align:center}
small{display:block;font:normal .86rem/1.5 system-ui;margin-top:5px}
.date small{font-size:.69rem;letter-spacing:.16em;text-transform:uppercase}
strong{font-size:1.34rem;line-height:1.15}
.mark{height:14px;border:1px solid #94a7c5;border-radius:50%;width:14px}
[aria-pressed=true] .mark{background:var(--gold);border-color:var(--gold);box-shadow:inset 0 0 0 3px #172139}
summary{cursor:pointer;color:var(--gold)}details p{padding:12px 0}
#plan{border:1px solid #46536c;background:linear-gradient(145deg,#19233e,#10172a);padding:clamp(20px,3.2vw,44px);border-radius:44px 4px 4px}
#meeting{font-size:.92rem;color:var(--gold);margin-bottom:12px}
label[for]{display:block;font-size:.9rem;color:var(--cream);margin:20px 0 8px}
select{display:block;width:100%;padding:10px 12px;background:#0d152a;border:1px solid #6a7794;border-radius:5px}
#notes{border-left:2px solid var(--gold);padding-left:15px;margin:18px 0 22px;font-size:.96rem}
.bag{border-top:1px solid var(--line);padding:19px 0 10px}output{color:var(--gold)}
.kit{display:flex;align-items:center;gap:12px;cursor:pointer;min-height:40px}
input{width:19px;height:19px;margin:0;accent-color:var(--gold);flex-shrink:0}
input:checked+span{text-decoration:line-through;color:#a9b8d1}
footer{padding:26px 0 38px;border-top:1px solid var(--line);font-size:.84rem}footer a{color:var(--gold)}
@media(max-width:860px){.field{grid-template-columns:1fr}.intro{width:55%;padding-bottom:40px}.mountain{right:-16%;bottom:0}.dates button{grid-template-columns:42px 1fr 16px;gap:10px;padding:17px 7px}}
@media(max-width:690px){.vista .shell{display:grid}.intro{width:100%;padding:44px 0 0}h1{font-size:clamp(2.66rem,11vw,4rem)}.mountain{position:relative;right:auto;margin:-24px -14% -2px;width:125%;max-width:none}.field{padding:30px 0 46px}nav{font-size:.85rem}header .shell{gap:10px}.go{margin-top:18px}}
`;
  const script = `
const nights = ${JSON.stringify(sessions)};
const gear = document.querySelector('#gear');
const buttons = document.querySelectorAll('[data-night]');
const kit = document.querySelectorAll('[data-kit]');
let activeNight = 0;
function showNotes() {
  const night = nights[activeNight];
  document.querySelector('#night-title').textContent = night.name;
  document.querySelector('#meeting').textContent = night.day + ' ' + night.month + ' · ' + night.time + ' · ' + night.place;
  document.querySelector('#brief').textContent = night.brief;
  document.querySelector('#notes').textContent = night.notes[Number(gear.value)];
  buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === activeNight)));
}
buttons.forEach((button,i) => button.addEventListener('click', () => {
  activeNight = i;
  showNotes();
}));
gear.addEventListener('change', showNotes);
function updateBag() {
  const total = Array.from(kit).filter(box => box.checked).length;
  document.querySelector('#packed').textContent = total + ' / ' + kit.length + (total === kit.length ? ' ✓' : '');
}
kit.forEach(box => box.addEventListener('change', updateBag));
showNotes();
updateBag();
`;
  return { title, body, css, script };
}

function festivalPrint(index) {
  const prints = [
    ["#fda587","#ffdf54",`
     <path d="M82 82H281Q264 154 181 154T82 82" fill="#fff9db"/>
     <path d="M99 108H264M123 134H240M137 155H225" stroke-width="9"/>
     <path d="M104 80Q118 32 170 52Q220 12 255 82Z" fill="#ffdc47"/>
     <path d="M195 72L286 14M210 78L315 33M103 53Q79 39 99 17M131 40Q116 31 127 12" fill="none"/>
     <path d="M136 64q0-26 21-26t27 29" fill="#ff7155"/>`],
    ["#c1a7ff","#ff78bd",`
     <circle cx="147" cy="87" r="71" fill="#231e38"/>
     <circle cx="147" cy="87" r="48" stroke="#9988cb" fill="none"/><circle cx="147" cy="87" r="28" fill="#ffdd43"/><circle cx="147" cy="87" r="4"/>
     <path d="M238 113V40L290 22V90M239 60L290 42" stroke-width="9" fill="none"/>
     <ellipse cx="224" cy="114" rx="17" ry="12"/><ellipse cx="275" cy="93" rx="17" ry="12"/>`],
    ["#9de5c3","#d5ff49",`
     <path d="M110 19H245V151H110Z" transform="rotate(-11 178 85)" fill="#fff4d1"/>
     <path d="M146 52l51-8 13 77-54 8Z" fill="#b396fb"/>
     <g transform="rotate(25 220 79)"><rect x="172" y="33" width="101" height="49" rx="9" fill="#ff8062"/>
     <path d="M273 57H289V98H222V137" fill="none"/><rect x="212" y="107" width="20" height="48" rx="9" fill="#ffdf4f"/></g>`],
    ["#ffe04a","#f99fb4",`
     <g transform="rotate(38 180 80)">
      <path d="M128 22H232L201 116H159Z" fill="#fff9e2"/><path d="M153 27L173 113M180 25V113M207 27L187 111" fill="none" stroke-width="4"/>
      <path d="M157 111H203V127A23 23 0 0 1 157 127Z" fill="#ff6e53"/><path d="M156 122H203"/>
     </g><path d="M217 117l56-13m-67 34 86-6m-178-87-33-7" fill="none"/>`],
    ["#8eabff","#ff794b",`
     <g transform="rotate(-8 180 95)">
     <rect x="101" y="60" width="164" height="90" rx="9" fill="#ffe95d"/>
     <path d="M101 78H265M130 60L147 78M181 60L198 78M229 60L246 78" fill="none"/>
     <g transform="rotate(-9 101 55)"><path d="M100 36H265V56H100Z" fill="#fff8db"/><path d="M131 56L149 36M183 56L201 36M231 56L249 36"/></g>
     <path d="M169 94V134L204 114Z" fill="#ff7354"/></g>`],
    ["#ff9ecb","#ffc944",`
      <path d="M192 121Q259 119 254 31L277 34Q286 87 318 92L302 114Q273 94 241 118L204 145Z" fill="#ffdf50"/>
      <path d="M192 121H105Q78 120 78 94T105 68H222Q239 68 239 86T222 104H117Q101 104 101 88M124 48V87M156 48V87M188 48V87M110 48H138M142 48H170M174 48H202" fill="none" stroke-width="10"/>
      <path d="M57 98V49l31-10" fill="none"/><ellipse cx="47" cy="98" rx="12" ry="8"/>`]
  ];
  const [paper,accent,motif] = prints[index];
  return `<svg aria-hidden="true" viewBox="0 0 360 170">
    <rect width="360" height="170" fill="${paper}"/><circle cx="301" cy="1" r="105" fill="${accent}"/>
    <path fill="${accent}" d="M0 51L81 115L63 61L157 170H0Z"/>
    <g stroke="#211c31" fill="#211c31" stroke-linejoin="round" stroke-linecap="round" stroke-width="6">${motif}</g>
    <path fill="#fffdeb" d="M45 14l5 15 15 5-15 5-5 15-5-15-15-5 15-5zm262 111 4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/>
  </svg>`;
}

export function events(t) {
  const title = t("Ria! Campus weekend guide","Ria! Panduan hujung minggu kampus");
  const days = {all:t("All days","Semua hari"),fri:t("Friday","Jumaat"),sat:t("Saturday","Sabtu"),sun:t("Sunday","Ahad")};
  const kinds = [t("Food","Makanan"),t("Music","Muzik"),t("Arts","Seni"),t("Sport","Sukan")];
  const listing = [
    ["fri",9,"17:00–19:00",0,0,t("Sunset street eats","Selera senja"),t("Seri courtyard","Laman Seri"),t("Collect a tasting map from the yellow canopy. Entry is free and food is sold separately. Bring your own container.","Ambil peta gerai di khemah kuning. Masuk percuma dan makanan dijual berasingan. Bawa bekas sendiri.")],
    ["fri",9,"20:00–22:00",1,8,t("Vinyl under the palms","Piring hitam di bawah palma"),t("Radio garden","Taman Radio"),t("Student selectors spin local funk and disco. The opening half hour is a listening session with the campus record club.","DJ pelajar memainkan lagu funk dan disko tempatan. Kelab piring hitam kampus mengendalikan sesi mendengar muzik selama setengah jam pertama.")],
    ["sat",10,"10:00–11:30",2,0,t("Ink & block studio","Cetakan blok warna"),t("Design studio 2","Studio Reka Bentuk 2"),t("Print a two-colour postcard using hand-cut blocks. Ink, paper and aprons are provided for the first 24 visitors.","Cetak poskad dua warna menggunakan blok ukiran tangan. Dakwat, kertas dan apron disediakan untuk 24 pengunjung terawal.")],
    ["sat",10,"15:00–17:00",3,0,t("Shuttle social","Santai badminton"),t("Meranti hall","Dewan Meranti"),t("Join a new doubles partner for each 11-point round. Loan rackets are available. Wear indoor court shoes.","Tukar pasangan beregu setiap pusingan 11 mata. Raket boleh dipinjam. Pakai kasut untuk gelanggang tertutup.")],
    ["sat",10,"20:30–22:15",2,12,t("Shorts on the lawn","Filem pendek di padang"),t("West field","Padang Barat"),t("Six student films, followed by a chat with the directors. Bring a mat. If it rains, screenings move to the auditorium.","Tonton enam filem pelajar dan berbual dengan pengarah selepas tayangan. Bawa tikar. Jika hujan, tayangan berpindah ke auditorium.")],
    ["sun",11,"11:00–12:30",1,0,t("Brass for brunch","Brunch bersama pancaragam"),t("Lake pavilion","Astaka Tasik"),t("Catch a brass quintet by the lake, then try a rhythm exercise with the percussion section. Bring a picnic.","Nikmati persembahan kuintet alat tiup di tepi tasik dan cuba latihan irama bersama kumpulan perkusi. Bawa bekal untuk berkelah.")]
  ].map(([day,date,time,kind,fee,name,place,about]) => ({day,date,time,kind,fee,name,place,about}));
  const free = t("Free","Percuma"), add = t("Add to my weekend","Tambah ke jadual"), saved = t("Added","Ditambah");
  const body = `
<header id="top" class="wrap"><a class="brand" href="#top">Ria!</a><nav><a href="#lineup">${t("Line-up","Acara")}</a><a class="plans" href="#route">${t("My weekend","Jadual saya")} <b id="pin-count" aria-live="polite">0</b></a></nav></header>
<main>
<section class="poster"><div class="wrap">
  <div><p class="tag">${t("Kampus Seroja · Johor","Kampus Seroja · Johor")}</p>
  <h1>${t("Weekend","Hujung")}<br>${t("on campus.","minggu kita.")}</h1>
  <p class="lead">${t("Six student-run events in three days. Find your crowd and make a plan.", "Enam acara anjuran pelajar dalam tiga hari. Cari teman sehobi dan susun jadual anda.")}</p></div>
  <svg class="radio" viewBox="0 0 500 345" aria-hidden="true">
    <g stroke="#211c31" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#ffdf4a" d="M65 141L12 59L111 90L108 11L181 69L239 8L267 82L409 28L372 110L480 94L418 182L489 224L395 246L439 323L312 287L236 337L177 281L91 333L90 259L12 270L70 206L10 163Z"/>
      <g transform="rotate(-10 250 185)">
        <path d="M138 117V67Q138 48 161 48H334Q355 48 355 67V117" stroke-width="19" fill="none"/>
        <rect x="80" y="108" width="350" height="177" rx="22" fill="#211c31"/>
        <rect x="70" y="96" width="350" height="177" rx="22" fill="#ff805c"/>
        <rect x="94" y="115" width="246" height="32" rx="5" fill="#fffbe9"/>
        <path d="M107 116v13m20-13v10m20-10v13m20-13v10m20-10v13m20-13v10m20-10v13m20-13v10m20-10v13m20-13v10m20-10v13M168 118v25"/>
        <circle cx="363" cy="131" r="9" fill="#d1ff5e"/><circle cx="391" cy="131" r="9" fill="#ffdd58"/>
        <g fill="#211c31"><circle cx="147" cy="210" r="46"/><circle cx="345" cy="210" r="46"/></g>
        <g fill="#a790fe" stroke="#ffb4d3"><circle cx="147" cy="210" r="27"/><circle cx="345" cy="210" r="27"/></g>
        <rect x="206" y="167" width="80" height="66" rx="6" fill="#fff8d9"/><circle cx="228" cy="194" r="6"/><circle cx="264" cy="194" r="6"/><path d="M225 222Q245 199 267 222" fill="none"/>
        <path d="M208 247H284"/>
      </g>
      <path d="M408 75V29L456 17V59" fill="none"/><ellipse cx="396" cy="75" rx="14" ry="10"/><ellipse cx="444" cy="59" rx="14" ry="10"/>
    </g>
  </svg>
</div></section>
<div class="ribbon"><div class="wrap"><span>09 – 11 ${t("APRIL","APRIL")} 2027</span><span aria-hidden="true">✳</span><span>${t("FRI → SUN","JUMAAT → AHAD")}</span><span aria-hidden="true">✳</span><span>${t("CAMPUS EDITION","EDISI KAMPUS")}</span></div></div>
<section id="lineup" class="wrap">
  <div class="bar"><h2>${t("What’s on","Senarai acara")}</h2><output id="results"></output></div>
  <div class="filters">
    <div class="days" role="group" aria-label="${t("Event day","Hari acara")}">${Object.entries(days).map(([key,label])=>`<button type="button" data-day="${key}" aria-pressed="${key==="all"}">${label}</button>`).join("")}</div>
    <select id="kind" aria-label="${t("Category","Kategori")}"><option value="all">${t("All categories","Semua kategori")}</option>${kinds.map((label,i)=>`<option value="${i}">${label}</option>`).join("")}</select>
    <label><input id="free" type="checkbox"> ${t("Free entry","Masuk percuma")}</label>
  </div>
  <div class="cards">${listing.map((e,i)=>`
    <article data-event="${i}">
      ${festivalPrint(i)}
      <div class="copy"><p class="when">${days[e.day]} ${e.date} Apr · ${e.time}</p>
      <h3>${e.name}</h3>
      <p>${e.place} · ${kinds[e.kind]}</p>
      <details><summary>${t("Event details","Butiran acara")}</summary><p>${e.about}</p></details>
      <div class="bar"><b>${e.fee ? "RM"+e.fee : free}</b>
        <button type="button" data-pin="${i}" aria-pressed="false">＋ ${add}</button>
      </div></div>
    </article>`).join("")}
  </div>
  <div id="none" hidden><p>${t("No events fit this combination.","Tiada acara yang sepadan dengan pilihan ini.")}</p><button type="button" id="reset">${t("Show all events","Tunjuk semua acara")}</button></div>
</section>
<section id="route"><div class="wrap">
  <div class="bar"><h2>${t("My weekend","Jadual saya")}</h2><p>${t("Entry fees","Yuran masuk")} <strong id="cost">RM0</strong></p></div>
  <p id="empty">${t("Add an event above to see your weekend in time order.", "Tambah acara di atas untuk menyusun jadual mengikut waktu.")}</p>
  <ol id="route-list" aria-live="polite"></ol>
  <small>${t("This is a sample programme. Adding an event does not book a ticket. Your list clears on reload.", "Ini contoh program. Menambah acara tidak menempah tiket. Senarai dipadam apabila halaman dimuat semula.")}</small>
</div></section>
</main>
<footer class="wrap"><span>Ria! · Kampus Seroja</span><a href="#top">${t("Back to top","Kembali ke atas")} ↑</a></footer>`;
  const css = `
:root{--ink:#211c31;--paper:#fff9ec;--lilac:#b69afa;--lime:#d2ff60;--rule:2px solid var(--ink)}
body{background:var(--paper);color:var(--ink);font-family:"Avenir Next",Arial,system-ui,sans-serif}
.wrap{width:min(90%,1170px);margin:auto}
header,footer,nav,.bar,.filters,.days,.ribbon .wrap,label,.plans{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:4px}
header,footer{padding:16px 0;font-weight:800}
.brand{font-size:2.5rem;letter-spacing:-.09em;font-weight:1000;font-style:italic;line-height:1;transform:rotate(-6deg)}
nav{gap:24px}
.plans{border:var(--rule);border-radius:60px;padding:5px 6px 5px 16px;background:#ffb4d3}
#pin-count{display:grid;place-items:center;border-radius:100%;background:var(--ink);color:white;min-width:30px;height:30px}
.poster{background:var(--lilac);border-block:var(--rule);overflow:hidden}
.poster .wrap{display:grid;grid-template-columns:1.16fr 1fr;align-items:center;gap:3%;padding:clamp(30px,4.7vw,64px) 0}
.tag,.when,.ribbon{font:700 .82rem/1.35 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.04em}
.tag{display:inline-block;background:var(--paper);border:var(--rule);padding:6px 12px;transform:rotate(-2deg)}
h1,h2,h3{font-family:"Arial Black",Arial,system-ui,sans-serif;font-weight:1000}
h1{font-size:clamp(2.7rem,7.28vw,5.9rem);line-height:.94;margin:23px 0 18px;letter-spacing:-.075em}
.lead{max-width:43ch;font-size:clamp(1rem,1.7vw,1.18rem);line-height:1.38;font-weight:550}
.ribbon{border-bottom:var(--rule);padding:10px 0;background:var(--lime);font-size:clamp(.73rem,1.5vw,1rem);letter-spacing:.11em}
#lineup,#route{padding:clamp(36px,5.8vw,76px) 0}
h2{font-size:clamp(2.2rem,4.8vw,3.5rem);letter-spacing:-.065em;line-height:1}
.filters,.days{justify-content:flex-start;gap:9px}
.filters{margin:25px 0;gap:18px}
.days{margin-right:auto}
button,select{border:var(--rule);background:transparent;font-weight:750;padding:8px 16px;border-radius:99px;font-size:.95rem;min-height:42px;line-height:1.25}
button:hover,select:hover{box-shadow:2px 2px var(--ink);background:var(--lime)}
button[aria-pressed=true]{background:var(--ink);color:var(--paper)}
label{cursor:pointer;font-weight:650;gap:8px}input{width:20px;height:20px;accent-color:var(--ink);margin:0}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}
article{display:flex;flex-direction:column;background:#fffef8;border:var(--rule);border-radius:18px;overflow:hidden;box-shadow:4px 5px var(--ink)}
article svg{border-bottom:var(--rule);width:100%}
.copy{flex:1;display:flex;flex-direction:column;padding:clamp(16px,1.9vw,24px)}
.when{font-size:.81rem}
h3{font-size:1.55rem;line-height:1.05;letter-spacing:-.045em;margin:12px 0 7px}
details{margin:16px 0 22px}
summary{font-weight:700;cursor:pointer}details p{margin-top:8px}
.copy .bar{margin-top:auto;border-top:1px dashed currentColor;padding-top:16px}
[data-pin]{background:var(--lime);font-size:.86rem;padding:8px 12px}
#none,#empty{padding:30px 0}#reset{margin-top:16px}
#route{background:#ffbdcf;border-block:var(--rule)}
#cost{margin-left:10px;font-size:1.6rem}
ol{list-style:none}
li{display:grid;grid-template-columns:1fr 1.35fr auto;gap:12px;align-items:center;padding:17px 0;border-bottom:var(--rule)}
li b{font-size:1.15rem}li button{background:var(--paper)}
#route small{display:block;margin-top:28px}
@media(max-width:930px){.cards{grid-template-columns:repeat(2,1fr)}li{grid-template-columns:1fr auto}li b{grid-column:1}li button{grid-column:2;grid-row:1/3}}
@media(max-width:660px){.poster .wrap{display:block}.radio{width:min(84%,315px);margin:12px auto 0}h1{font-size:clamp(2.68rem,12vw,4.6rem)}nav{gap:10px;font-size:.91rem}.ribbon span:nth-last-child(-n+2){display:none}.ribbon .wrap{justify-content:center}.cards{grid-template-columns:1fr}.filters{gap:14px}.days{gap:6px}.days button{padding:8px 12px}.plans{padding-left:10px;gap:7px}li{display:flex;flex-direction:column;align-items:start;gap:6px}}
`;
  const script = `
const catalogue = ${JSON.stringify(listing)};
const days = ${JSON.stringify(days)};
const pins = new Set();
const get = id => document.getElementById(id);
let day = 'all';
function filterEvents() {
  let count = 0;
  document.querySelectorAll('[data-day]').forEach(button => button.setAttribute('aria-pressed',String(day === button.dataset.day)));
  document.querySelectorAll('[data-event]').forEach((card,i) => {
    const item = catalogue[i];
    card.hidden = (day !== 'all' && item.day !== day) ||
      (get('kind').value !== 'all' && String(item.kind) !== get('kind').value) ||
      (get('free').checked && item.fee !== 0);
    if (!card.hidden) count++;
  });
  get('results').textContent = count + ' / ' + catalogue.length + ' ${t("events","acara")}';
  get('none').hidden = count !== 0;
}
document.querySelectorAll('[data-day]').forEach(button => button.addEventListener('click', () => {
  day = button.dataset.day;
  filterEvents();
}));
get('free').addEventListener('change', filterEvents);
get('kind').addEventListener('change', filterEvents);
get('reset').addEventListener('click', () => {
  day = 'all';
  get('free').checked = false;
  get('kind').value = 'all';
  filterEvents();
  document.querySelector('[data-day=all]').focus();
});
function showWeekend() {
  let total = 0;
  const route = get('route-list');
  route.replaceChildren();
  catalogue.forEach((item,i) => {
    const button = document.querySelector('[data-pin="' + i + '"]');
    button.setAttribute('aria-pressed',String(pins.has(i)));
    button.textContent = pins.has(i) ? '✓ ${saved}' : '＋ ${add}';
    button.setAttribute('aria-label',button.textContent + ' · ' + item.name);
    if (!pins.has(i)) return;
    total += item.fee;
    const row = document.createElement('li');
    const time = document.createElement('span');
    time.textContent = days[item.day] + ' ' + item.date + ' Apr · ' + item.time;
    const label = document.createElement('b');
    label.textContent = item.name + ' · ' + item.place;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.dataset.remove = String(i);
    remove.textContent = '${t("Remove","Keluarkan")}';
    remove.setAttribute('aria-label',remove.textContent + ' · ' + item.name);
    remove.addEventListener('click', () => {
      pins.delete(i);
      showWeekend();
      (route.querySelector('button') || document.querySelector('.plans')).focus({preventScroll:true});
    });
    row.append(time,label,remove);
    route.append(row);
  });
  get('pin-count').textContent = String(pins.size);
  get('cost').textContent = 'RM' + total;
  get('empty').hidden = pins.size > 0;
}
document.querySelectorAll('[data-pin]').forEach((button,i) => button.addEventListener('click', () => {
  if (pins.has(i)) pins.delete(i);
  else pins.add(i);
  showWeekend();
}));
filterEvents();
showWeekend();
`;
  return { title, body, css, script };
}

// Six reusable still-life drawings, also arranged together on the shop shelf.
function objectArt(i) {
  const shapes = [
    `<path d="M83 143L146 87 91 39" fill="none" stroke-width="10"/>
     <circle cx="146" cy="87" r="10" fill="#f7c16c"/>
     <path d="M52 155Q55 131 83 131Q110 131 114 155Z" fill="#df7445"/>
     <g transform="rotate(35 75 67)"><circle cx="75" cy="91" r="19" fill="#fff2a9"/>
     <path d="M63 36V20H87V36M28 88L48 34H102L122 88Z" fill="#f5915b"/>
     <path d="M37 79H113M60 45L54 61" stroke="#ffdcab"/></g>`,
    `<path d="M59 53L19 46L52 111M140 55Q196 33 185 91Q182 113 145 123" fill="none" stroke-width="11"/>
     <path d="M66 42H139L160 130Q161 150 142 150H59Q40 150 43 127Z" fill="#96c7bd"/>
     <path d="M106 42V25M97 24H115" stroke-width="9"/><path d="M59 48Q62 28 104 30T146 48Z" fill="#436566"/>
     <path d="M52 143H149V154H52Z" fill="#426668"/><rect x="110" y="64" width="14" height="61" rx="7" fill="#faf2d9"/><path d="M73 65L66 99" stroke="#fff5d6" stroke-width="8"/>`,
    `${["#da744c","#eebc5f","#86adae"].map((c,j)=>`<g transform="translate(${j === 1 ? 21 : 33} ${112 - j*39})">
      <path d="M127 0H18Q-12 18 18 38H127Z" fill="#fff9e1"/>
      <path d="M134 0H16Q-10 18 16 38H134V31H22Q5 19 22 7H134Z" fill="${c}"/>
      <path d="M38 19H115" stroke="#e7c399" stroke-width="3"/></g>`).join("")}
      <path d="M108 80V113L118 104L128 113V80" fill="#cf5f43"/>`,
    `<path d="M35 28H165V142H35Z" fill="#e8a563"/>
     <path d="M48 41H152V129H48Z" fill="#fff0d1"/>
     <path d="M49 80Q80 51 100 81T151 77V129H49Z" fill="#60988b"/>
     <circle cx="95" cy="63" r="14" fill="#ffa864"/>
     <path d="M58 110L77 92L103 111L124 96L145 114" stroke="#fbecc1" fill="none"/>
     <path d="M38 142v13m19-13v13m19-13v13m19-13v13m19-13v13m19-13v13m19-13v13"/>`,
    `<path d="M34 154L60 28H147L172 154M61 28L82 154M146 28L126 154" stroke-width="9" fill="none"/>
     <path d="M37 70H166L157 94H47ZM24 117H181L172 144H34Z" fill="#f4c282"/>
     <path d="M67 70V47H122V70Z" fill="#81b6a7"/><path d="M84 117V93H157V117Z" fill="#e18b69"/><path d="M89 55H100M116 103H128" stroke="#ffefce"/>`,
    `<g transform="rotate(-11 100 90)"><rect x="56" y="16" width="91" height="142" rx="10" fill="#627684"/>
      <rect x="67" y="29" width="68" height="31" rx="4" fill="#e6efbc"/>
      <path d="M106 41h8v9h-8zm14 0h8v9h-8z" stroke-width="2" fill="none"/>
      ${Array.from({length:16},(_,n)=>`<rect x="${68+n%4*18}" y="${73+Math.floor(n/4)*18}" width="12" height="12" rx="3" fill="${n%4===3?"#ffae6c":"#fdf0ce"}" stroke-width="2"/>`).join("")}</g>`
  ];
  return `<g stroke="#263f37" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${shapes[i]}</g>`;
}

export function exchange(t) {
  const title = t("RakKita · Residence hall exchange","RakKita · Pertukaran barang kolej kediaman");
  const wants = { books:t("Two blank notebooks","Dua buku nota kosong"), hangers:t("Five clothes hangers","Lima penyangkut baju"), mug:t("A ceramic mug","Satu cawan seramik") };
  const goods = [
    [t("Adjustable lamp","Lampu meja boleh laras"), "books", "A",t("Warm light. A small scratch on the base, with a firm hinge and working switch.", "Cahaya hangat. Tapak bercalar sedikit, engsel kukuh dan suis berfungsi."),"#f8e1c1"],
    [t("Travel kettle","Cerek mini"),"hangers","C",t("0.8 litre capacity. Faint water marks inside. For the shared pantry only.", "Kapasiti 0.8 liter. Sedikit kesan air di dalam. Untuk kegunaan di pantri bersama sahaja."),"#e1e7db"],
    [t("Three short novels","Tiga novel pendek"),"mug","B",t("Malay-language fiction. Two covers are creased and all pages are intact.", "Fiksyen bahasa Melayu. Kulit dua buku berlipat dan semua halaman masih lengkap."),"#e9e1ee"],
    [t("Woven wall hanging","Hiasan dinding tenun"),"hangers","B",t("Handmade cotton, 40 × 45 cm. One loose tassel near the edge.", "Tenunan tangan daripada kapas, 40 × 45 cm. Satu rambu longgar di tepi."),"#e7f0d8"],
    [t("Two-tier organiser","Rak dua tingkat"),"mug","A",t("Bamboo shelf, 36 cm wide. Both fabric trays are removable and freshly washed.", "Rak buluh selebar 36 cm. Kedua-dua bekas kain boleh ditanggalkan dan baru dicuci."),"#f9decf"],
    [t("Pocket calculator","Kalkulator poket"),"books","C",t("Basic arithmetic only. New battery, responsive keys and a slightly faded case.", "Untuk kiraan asas sahaja. Bateri baharu, semua kekunci berfungsi dan warna sarung sedikit pudar."),"#e3e8f2"]
  ].map(([name,offer,block,condition,bg])=>({name,offer,block,condition,bg}));
  const blocks = t("Block","Blok");
  const slots = [t("Friday, 17:00","Jumaat, 17:00"),t("Saturday, 10:00","Sabtu, 10:00"),t("Sunday, 15:00","Ahad, 15:00")];
  const body = `
<header class="row" id="top"><a href="#top" class="brand"><svg width="42" viewBox="0 0 44 44" aria-hidden="true">
  <rect width="44" height="44" rx="14" fill="#1e5545"/><path d="M8 17H34L27 10M36 27H10L17 34" stroke="#f3e6b6" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="4"/>
</svg>RakKita</a>
<nav><a href="#shelf">${t("The shelf","Rak barang")}</a><a href="#how">${t("How to swap","Cara tukar")}</a></nav></header>
<main>
<section class="shop">
 <div><p class="stamp">${t("Kolej Cempaka · Penang","Kolej Cempaka · Pulau Pinang")}</p>
 <h1>${t("Room for","Barang lama,")} <em>${t("another life.","bilik baharu.")}</em></h1>
 <p>${t("Pass on what you have. Pick up what you need. A little exchange shelf run by residents, with no money changing hands.", "Berikan barang yang anda ada. Ambil apa yang diperlukan. Rak pertukaran ini diurus oleh penghuni kolej tanpa urusan wang.")}</p>
 <a href="#shelf" class="action">${t("Find a match","Cari padanan")} ↓</a></div>
 <svg class="window" viewBox="0 0 510 334" aria-hidden="true">
  <path d="M24 315V185C24-47 474-47 474 185V315Z" fill="#f9e5bb"/>
  <path d="M241 210V17M40 115H458" stroke="#fff4d6" stroke-width="8"/>
  <circle cx="340" cy="80" r="36" fill="#f8ac6e"/>
  <g stroke="#25463b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M15 288H495V309H15Z" fill="#ca8550"/><path d="M40 309V331M468 309V331" stroke-width="15"/>
    <path d="M389 245Q361 155 417 110M397 232Q408 172 461 167M387 217Q354 148 332 154" fill="none"/>
    <path d="M388 173Q354 125 421 93Q438 146 388 173M414 198Q422 133 478 156Q463 209 414 198M370 189Q305 200 311 137Q370 125 370 189" fill="#80a36c"/>
    <path d="M331 217H451L434 287H350Z" fill="#eb8457"/><path d="M325 210H456V230H325Z" fill="#ffa56b"/>
  </g>
  <g transform="translate(135 42) scale(1.58)">${objectArt(0)}</g>
  <g transform="translate(2 118) scale(1.12)">${objectArt(2)}</g>
 </svg>
</section>
<section id="receipt" tabindex="-1" hidden>
  <p class="stamp">${t("Practice swap · No request sent","Simulasi pertukaran · Tiada permintaan dihantar")}</p>
  <h2 id="deal"></h2><p id="collection"></p>
  <button type="button" id="cancel-trade">${t("Cancel this plan","Batalkan rancangan ini")}</button>
</section>
<section id="shelf">
 <div class="row"><h2>${t("On the shelf","Di atas rak")}</h2><output id="matches"></output></div>
 <div class="filter">
  <label>${t("I can offer","Saya boleh tawarkan")}<select id="offer"><option value="any">${t("Any item","Semua barang")}</option>${Object.entries(wants).map(([value,label])=>`<option value="${value}">${label}</option>`).join("")}</select></label>
  <label>${t("From block","Dari blok")}<select id="block"><option value="any">${t("All blocks","Semua blok")}</option>${["A","B","C"].map(name=>`<option value="${name}">${blocks} ${name}</option>`).join("")}</select></label>
  <button id="clear" type="button">${t("Reset filters","Tetap semula")}</button>
 </div>
 <p id="zero" hidden>${t("No matches here. Try another block or a different offer.", "Tiada padanan. Cuba blok atau tawaran lain.")}</p>
 <div class="stock">${goods.map((item,i)=>`
  <article data-item="${i}">
    <figure><svg aria-hidden="true" viewBox="0 0 320 202"><rect width="320" height="202" fill="${item.bg}"/><ellipse cx="160" cy="174" rx="83" ry="9" fill="#503400" opacity=".11"/><g transform="translate(60 18)">${objectArt(i)}</g></svg>
      <figcaption>${blocks} ${item.block}</figcaption></figure>
    <h3>${item.name}</h3><p>${item.condition}</p>
    <div class="ask"><small>${t("In return for","Sebagai tukaran")}</small><strong>${wants[item.offer]}</strong></div>
    <button type="button" data-swap="${i}" aria-haspopup="dialog">${t("Plan a swap","Rancang pertukaran")} ↗</button>
  </article>`).join("")}</div>
</section>
<section id="how"><h2>${t("How it works","Cara bertukar barang")}</h2><ol>
  <li>${t("Choose an item whose owner wants something you can give.", "Pilih barang yang boleh ditukar dengan barang yang anda miliki.")}</li>
  <li>${t("Check the condition and choose a time at the exchange desk in Cempaka Hall.", "Semak keadaan barang dan pilih waktu untuk ke kaunter pertukaran di Dewan Cempaka.")}</li>
  <li>${t("Try one plan at a time. Cancel it to try another. This demo never contacts a resident.", "Cuba satu rancangan pada satu masa. Batalkannya untuk mencuba yang lain. Demo ini tidak menghubungi penghuni.")}</li>
</ol></section>
<dialog id="trade" aria-labelledby="trade-name">
  <div class="row"><p class="stamp">${t("Practice swap","Simulasi pertukaran")}</p><button type="button" id="close" aria-label="${t("Close","Tutup")}">×</button></div>
  <h2 id="trade-name"></h2><p id="condition"></p>
  <div class="ask"><small>${t("You bring","Anda bawa")}</small><strong id="bring"></strong></div>
  <label>${t("Cempaka Hall · Exchange desk","Dewan Cempaka · Kaunter pertukaran")}<select id="slot">${slots.map(s=>`<option>${s}</option>`).join("")}</select></label>
  <button class="action" type="button" id="confirm-trade">${t("Create practice plan","Buat rancangan contoh")}</button>
  <small>${t("Only on this page. No booking or message is sent.", "Hanya di halaman ini. Tiada tempahan dibuat atau mesej dihantar.")}</small>
</dialog>
</main>
<footer class="row"><p>${t("RakKita · Sample items. Your plan clears on reload.", "RakKita · Barang contoh. Rancangan dipadam apabila halaman dimuat semula.")}</p><a href="#top">${t("Back to top","Kembali ke atas")} ↑</a></footer>`;
  const css = `
:root{--ink:#183f33;--fern:#205844;--cream:#fdfaf3;--rule:#c9d1c3;--type:Georgia,"Times New Roman",serif}
body{background:var(--cream);color:var(--ink)}
main,header,footer{width:min(1120px,90%);margin:auto}
.row,nav,.brand,.filter{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
header,footer{padding:22px 0}
a{color:inherit;text-decoration:none;font-weight:620}
nav{gap:clamp(15px,3vw,36px);font-size:.92rem}
nav a:hover,footer a:hover{text-decoration:underline;text-underline-offset:6px}
.brand{gap:9px;font:700 1.85rem var(--type);letter-spacing:-.06em}
.shop{display:grid;grid-template-columns:1fr .95fr;align-items:center;background:#e3eddd;padding:clamp(24px,4.3vw,60px);gap:25px;border-radius:26px}
.stamp,figcaption,.ask small{font-weight:750;font-size:.72rem;text-transform:uppercase;letter-spacing:.1em}
h1,h2,h3{font-family:var(--type);letter-spacing:-.045em;font-weight:500;line-height:1.07}
h1{font-size:clamp(2.8rem,5.9vw,5rem);margin:16px 0}
h1 em{display:block;color:#95502b}
.shop p:not(.stamp){max-width:41ch;line-height:1.7}
button,.action{background:none;border:1px solid var(--fern);border-radius:9px;padding:10px 17px;line-height:1.4;min-height:43px;font-weight:650;font-size:.94rem}
.action{margin-top:22px;display:inline-block;background:var(--fern);color:#fff}
button:hover:enabled,.action:hover{background:var(--ink);color:#fff}
#shelf,#how{padding:clamp(36px,5vw,62px) 0}
h2{font-size:clamp(2rem,4vw,3rem)}
output{font-size:.87rem;color:#465a4f}
.filter{justify-content:start;align-items:end;padding:18px 0 28px}
label{display:grid;font-size:.86rem;font-weight:650;gap:5px}
select{display:block;border:1px solid #a5b4a5;padding:8px 12px;font-size:1rem;font-weight:450;min-height:44px;background:white;border-radius:8px;width:100%}
#clear,#cancel-trade{border:0;text-decoration:underline;text-underline-offset:3px}
.stock{display:grid;grid-template-columns:repeat(3,1fr);gap:40px 26px}
article{display:flex;flex-direction:column}
figure{position:relative;overflow:hidden;border-radius:18px}
figure svg{width:100%}
figcaption{position:absolute;left:12px;top:12px;border-radius:20px;padding:5px 11px;background:#fffef7;font-size:.64rem}
h3{font-size:1.72rem;margin:19px 0 8px}
article p{font-size:.95rem;color:#45554c;padding-bottom:18px}
.ask{border-top:1px solid var(--rule);margin-top:auto;padding:14px 0 16px;display:grid;gap:3px}
.ask small{color:#83502b}
article button:disabled{opacity:.7;background:#e3eddd}
#how{border-block:1px solid var(--rule)}
ol{list-style:none;display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:24px;counter-reset:step}
li:before{counter-increment:step;content:counter(step);display:grid;place-items:center;border-radius:50%;background:#f6e2be;width:38px;height:38px;margin-bottom:13px;font:1.35rem var(--type)}
#receipt,dialog{border:1px solid var(--rule);border-radius:20px;padding:clamp(20px,3vw,36px);color:var(--ink)}
#receipt{background:#ffedcd;margin-top:22px;scroll-margin-top:12px}
#receipt h2,dialog h2{font-size:2rem;margin:12px 0}
#cancel-trade{padding:10px 6px;margin-top:8px}
dialog{width:min(440px,93vw);max-width:93vw;max-height:92vh;background:var(--cream);box-shadow:0 20px 80px #12291a33}
dialog::backdrop{background:#102c23ac}
#close{font-size:1.6rem;line-height:1;padding:5px 13px;border-radius:50%}
dialog .ask{margin-top:16px}
dialog label{display:grid}
dialog .action{width:100%;margin:20px 0 12px}
dialog small{display:block}
footer{font-size:.85rem}
@media(max-width:830px){.stock{grid-template-columns:repeat(2,1fr)}.shop{grid-template-columns:1fr .85fr}.shop h1{font-size:clamp(2.4rem,5vw,3rem)}}
@media(max-width:680px){.shop,ol{grid-template-columns:1fr}.window{max-width:360px;width:100%;margin:auto}.shop h1{font-size:clamp(2.25rem,9vw,3.7rem)}.shop{padding:22px}.stock{gap:28px 16px}.filter label{width:100%}#clear{padding:7px 0}.filter{gap:8px}nav{font-size:.86rem}}
@media(max-width:520px){.stock{grid-template-columns:1fr}}
`;
  const script = `
const goods = ${JSON.stringify(goods)};
const offers = ${JSON.stringify(wants)};
const get = id => document.getElementById(id);
const swapButtons = document.querySelectorAll('[data-swap]');
const dialog = get('trade');
let selected = -1;
let planned = -1;
function filter() {
  let count = 0;
  document.querySelectorAll('[data-item]').forEach((card,i) => {
    card.hidden = (get('offer').value !== 'any' && goods[i].offer !== get('offer').value) ||
      (get('block').value !== 'any' && goods[i].block !== get('block').value);
    if (!card.hidden) count++;
  });
  get('matches').textContent = count + ' / ' + goods.length + ' ${t("items","barang")}';
  get('zero').hidden = count !== 0;
}
get('offer').addEventListener('change',filter);
get('block').addEventListener('change',filter);
get('clear').addEventListener('click', () => {
  get('offer').value = 'any';
  get('block').value = 'any';
  filter();
});
function updateShelf() {
  get('receipt').hidden = planned < 0;
  swapButtons.forEach((button,i) => {
    button.disabled = planned === i;
    button.textContent = planned === i ? '${t("In your plan","Dalam rancangan anda")} ✓' :
      planned >= 0 ? '${t("View current plan","Lihat rancangan semasa")} ↑' : '${t("Plan a swap","Rancang pertukaran")} ↗';
    button.setAttribute('aria-label',button.textContent + (planned < 0 ? ' · ' + goods[i].name : ''));
  });
}
function viewPlan() {
  get('receipt').focus({preventScroll:true});
  get('receipt').scrollIntoView({block:'center'});
}
swapButtons.forEach((button,i) => button.addEventListener('click', () => {
  if (planned >= 0) return viewPlan();
  selected = i;
  get('trade-name').textContent = goods[i].name;
  get('condition').textContent = goods[i].condition;
  get('bring').textContent = offers[goods[i].offer];
  get('slot').selectedIndex = 0;
  dialog.showModal();
}));
get('close').addEventListener('click', () => dialog.close());
get('confirm-trade').addEventListener('click', () => {
  planned = selected;
  const item = goods[planned];
  dialog.close();
  get('deal').textContent = offers[item.offer] + ' ↔ ' + item.name;
  get('collection').textContent = get('slot').value + ' · ${t("Exchange desk, Cempaka Hall","Kaunter pertukaran, Dewan Cempaka")} · ${blocks} ' + item.block;
  updateShelf();
  viewPlan();
});
get('cancel-trade').addEventListener('click', () => {
  const previous = swapButtons[planned];
  planned = -1;
  updateShelf();
  if (previous.closest('article').hidden) get('offer').focus();
  else previous.focus();
});
filter();
updateShelf();
`;
  return { title, body, css, script };
}
