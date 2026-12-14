const sky = `<g fill="#fff6dd"><path d="M36 76q5-18 25-15q21-43 55-7q28-5 38 22"/><path d="M237 45q7-19 23-15q18-26 44 0q18-2 23 15"/></g>
<path d="M159 67q11-7 19 5q4-14 18-12m9-20q8-4 14 3q3-9 13-8" fill="none" stroke="#255572" stroke-width="4" stroke-linecap="round"/>`;
const island = `<rect width="480" height="270" fill="#92dadd"/><circle cx="344" cy="88" r="56" fill="#ffda77"/>${sky}
<path d="M0 166Q66 74 135 121T230 145Q321 69 405 151Q451 109 480 125V200H0Z" fill="#399b91"/>
<path d="M0 162H480V270H0Z" fill="#107e9b"/><path d="M0 178Q85 195 155 179T331 190T480 175V270H0Z" fill="#36bbb9"/>
<path d="M0 204Q71 177 148 211T352 241T480 238V270H0Z" fill="#fff6d3"/>
<path d="M0 204Q72 188 141 219T352 249T480 247V270H0Z" fill="#ffc989"/>
<path d="M74 224Q101 182 84 92" fill="none" stroke="#984f36" stroke-width="13"/>
<path d="M84 92Q49 29 0 104Q32 82 69 94Q7 91 23 165Q45 112 84 101Q64 148 102 171Q83 128 96 104Q148 121 160 159Q166 96 106 95Q147 71 189 84Q141 31 91 84Q87 25 44 25Z" fill="#08604e"/>
<g fill="#d1783e"><circle cx="79" cy="106" r="9"/><circle cx="98" cy="102" r="9"/></g>
<g transform="translate(306 181)"><path d="M0 0V-91" stroke="#514263" stroke-width="4"/><path d="M-4-84L-57-9H-4Z" fill="#fff7ec"/><path d="M5-64V-9H43Z" fill="#fa704f"/><path d="M-63-6H62L37 12H-43Z" fill="#244163"/><path d="M0-91L-29-84L0-74Z" fill="#e04c35"/></g>
<path d="M189 197h44m-24 12h41m102-4h31m-85 16h72m23-30h47" fill="none" stroke-linecap="round" stroke="#fff8dc" stroke-width="5"/>`;
const valley = `<rect width="480" height="270" fill="#f2b07c"/><circle cx="170" cy="117" r="70" fill="#ffe993"/>${sky}
<path d="M0 124L84 74L153 122L268 59L385 115L480 70V270H0" fill="#518887"/>
<path d="M0 145Q100 92 192 154Q381 90 480 123V270H0" fill="#87af6a"/>
<path d="M0 162Q297 124 480 211V270H0" fill="#f3d260"/>
<path d="M0 211Q255 111 480 167V270H0" fill="#9dbe4e"/>
<path d="M-20 235Q214 113 510 200M47 275Q231 129 515 242M161 284Q280 160 472 271M243 294Q311 210 408 280" fill="none" stroke="#3e804f" stroke-width="15"/>
<g transform="translate(246 85)"><g stroke="#743e33" stroke-width="7"><path d="M9 47V80M44 47V80M83 47V80M114 47V80"/></g>
<path d="M0 20H118V62H0Z" fill="#fff2c7"/><path d="M0 21L30-2L60 21V62H0Z" fill="#ee8a49"/>
<path d="M-12 27L27-9H95L134 27H53L27 4L3 27Z" fill="#b64638"/>
<path d="M18 62V34H38V62M68 35H83V51H68M94 35H109V51H94" fill="#683d40"/></g>
<path d="M60 189V127M114 174V116M399 165V120" stroke="#754532" stroke-width="9"/>
<g fill="#12604f"><ellipse cx="60" cy="123" rx="27" ry="43"/><ellipse cx="114" cy="117" rx="20" ry="34"/><ellipse cx="399" cy="101" rx="24" ry="48"/></g>`;
const night = `<rect width="480" height="270" fill="#333761"/>
<circle cx="122" cy="78" r="45" fill="#ffe296"/><circle cx="142" cy="63" r="43" fill="#333761"/>
<path d="M44 46v16m-8-8h16m135 18v16m-8-8h16m48-43v16m-8-8h16m149 59v16m-8-8h16" stroke="#ffecc1" stroke-width="4" stroke-linecap="round"/>
<path d="M0 139L63 113L113 163L193 118L223 152L333 82L480 193V270H0Z" fill="#685d9a"/>
<path d="M0 159Q83 128 187 181T386 153T480 151V270H0Z" fill="#244769"/>
<path d="M0 190H480V270H0Z" fill="#438099"/><path d="M69 201H156M89 214H133M60 228H168M92 240H137M254 237H417" stroke="#ffd697" stroke-width="5" stroke-linecap="round"/>
<g fill="#ffbd60">${[[67,131],[179,157],[228,98],[372,161],[403,202],[73,248],[326,175],[285,78]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="10" opacity=".17"/><circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
<path d="M219 217H367L343 232H242Z" fill="#151f41"/><path d="M289 215L346 162" stroke="#ffbd60" stroke-width="5"/><path d="M269 216V193Q289 169 300 198L304 216Z" fill="#e75c4f"/><circle cx="282" cy="178" r="13" fill="#161d41"/>`;
const motifs = [
  `<rect width="80" height="90" fill="#ffdc93"/><path d="M40 70Q72 66 66 37Q42 43 40 70" fill="#268062"/>
  <g fill="#e54e43">${[0,72,144,216,288].map(a=>`<ellipse cx="36" cy="24" rx="12" ry="15" transform="rotate(${a} 36 39)"/>`).join('')}</g>
  <circle cx="36" cy="39" r="9" fill="#ffcf5f"/><path d="M36 39L58 20" stroke="#b82743" stroke-width="4"/><circle cx="58" cy="20" r="4" fill="#fff2c0"/>`,
  `<rect width="80" height="90" fill="#99dbd5"/><path d="M11 54Q19 17 46 22Q77 25 61 53Q42 80 11 54" fill="#27806b"/><path d="M20 35L34 16L40 29L55 22L51 41L61 54L39 52L25 59L28 48Z" fill="#ffc55b"/>
  <path d="M14 40Q2 32 6 21Q20 20 25 30M38 61Q42 77 25 73L26 62" fill="#295a5e"/><circle cx="60" cy="32" r="13" fill="#317765"/><circle cx="65" cy="31" r="3" fill="#fff"/>`,
  `<rect width="80" height="90" fill="#594783"/><path d="M13 34L34 11L63 26L45 58Z" fill="#ff987c"/><path d="M34 11L45 58L13 34L63 26Z" fill="#ffdb7e"/>
  <path d="M45 58Q43 73 31 65T17 74" fill="none" stroke="#ffefb7" stroke-width="3"/><path d="M46 67L57 59V71Z" fill="#ff9670"/>`
];

export default function post(t) {
  const scenes = [island,valley,night];
  const places = [t('Coral Bay','Teluk Karang'),t('Golden Valley','Lembah Emas'),t('Star Lake','Tasik Bintang')];
  const names = [t('Hibiscus','Bunga raya'),t('Turtle','Penyu'),t('Kite','Layang-layang')];
  const samples = [
    t('I found a shell that sounds like the sea. I wish we could listen together!', 'Saya jumpa cangkerang yang berbunyi seperti ombak. Kalaulah kita boleh dengar bersama!'),
    t('A little bird stole a grain of rice today. What do you think it cooked for dinner?', 'Seekor burung kecil mencuri sebutir padi hari ini. Agaknya apa yang dimasak untuk makan malam?'),
    t('Tonight the stars are dancing on the water. I counted seven before the boat rocked!', 'Malam ini bintang menari di atas air. Sempat saya kira tujuh sebelum perahu bergoyang!')
  ];
  const scene = i => `<svg viewBox="0 0 480 270" aria-hidden="true">${scenes[i]}</svg>`;
  const stamp = i => `<svg viewBox="0 0 80 90" aria-hidden="true">${motifs[i]}<text x="72" y="83" fill="${i===2?'white':'#233c54'}" text-anchor="end" font-family="sans-serif" font-weight="900" font-size="12">★ 0${i+1}</text></svg>`;
  const body = `
<header>
  <svg viewBox="0 0 84 70" aria-hidden="true"><path d="M1 27h39M10 39h24M17 51h18" stroke="#cf4e41" stroke-width="5" stroke-linecap="round"/><g transform="rotate(-12 53 35)"><rect x="24" y="13" width="55" height="43" rx="5" fill="#fff6dc" stroke="#193f5d" stroke-width="4"/><path d="M27 17L51 37L76 17" fill="none" stroke="#193f5d" stroke-width="4"/><circle cx="51" cy="36" r="8" fill="#df4a3e"/></g></svg>
  <div><h1>${t('Holiday Post Office','Pejabat Pos Cuti')}</h1><p>${t('Make a pretend postcard. Nothing gets sent.', 'Buat poskad rekaan. Tiada apa-apa akan dihantar.')}</p></div>
</header>
<div class="desk">
  <section class="preview" aria-label="${t('Postcard preview','Pratonton poskad')}">
    <div id="card">
      <div class="paper">
        <figure id="landscape">${scene(0)}</figure>
        <div class="note">
          <div class="heading"><div><small>${t('Greetings from','Salam dari')}</small><h2 id="place">${places[0]}</h2></div>
          <div id="seal">${stamp(0)}</div></div>
          <p id="greeting" dir="auto">${samples[0]}</p>
        </div>
      </div>
    </div>
    <button id="print">${t('Print my postcard','Cetak poskad saya')}</button>
    <small class="printHelp" hidden>${t('Open the standalone website to print your postcard.', 'Buka laman web ini secara berasingan untuk mencetak poskad.')}</small>
  </section>
  <section id="tools">
    <h2><b>1</b>${t('Pick a view','Pilih pemandangan')}</h2>
    <div class="choices">${places.map((name,i)=>`<button data-scene="${i}" aria-pressed="${!i}">${scene(i)}${name}</button>`).join('')}</div>
    <h2><b>2</b>${t('Choose a stamp','Pilih setem')}</h2>
    <div class="choices">${names.map((name,i)=>`<button data-stamp="${i}" aria-pressed="${!i}">${stamp(i)}${name}</button>`).join('')}</div>
    <h2><b>3</b><label for="message">${t('Write a greeting','Tulis ucapan')}</label></h2>
    <p id="hint">${t('Imagine a holiday. Leave out names, addresses and personal details.', 'Bayangkan percutian rekaan. Elakkan nama, alamat dan maklumat peribadi.')}</p>
    <textarea id="message" rows="4" maxlength="140" aria-describedby="hint">${samples[0]}</textarea>
    <footer><button id="sample">↻ ${t('Use a sample','Guna contoh')}</button><output id="counter" for="message"></output></footer>
  </section>
</div>`;
  const css = `
body{color:#193f5d;background-color:#f9f2e3;background-image:radial-gradient(#b7a98045 1px,transparent 1.3px);background-size:14px 14px}
header,.heading,footer,#tools h2{display:flex;align-items:center;gap:12px}
header{margin:4px 0 26px}
header svg{width:clamp(54px,9vw,86px);flex:none}
h1{font-size:clamp(1.8rem,5vw,3.5rem);letter-spacing:-.055em;line-height:1.06;font-weight:900}
header p{margin-top:6px}
.desk{display:grid;grid-template-columns:1.35fr 1fr;gap:clamp(20px,3vw,38px)}
.preview{text-align:center}
#card{padding:10px;background:repeating-linear-gradient(-45deg,#194b78 0 14px,#fff8e9 14px 28px,#db493b 28px 42px,#fff8e9 42px 56px);box-shadow:0 14px 28px #64432128,0 3px 4px #64432122;border-radius:7px}
.paper{background:#fffdf4;padding:clamp(10px,1.7vw,18px);text-align:left}
#landscape svg{width:100%}
.note{padding:18px 6px 10px}
.heading,footer{justify-content:space-between}
.heading small{color:#9f3833;letter-spacing:.1em;text-transform:uppercase;font-weight:850;font-size:.75rem}
.heading h2{font:italic 800 clamp(1.75rem,4vw,2.7rem)/1.02 Georgia,serif;letter-spacing:-.04em}
#seal{width:16%;min-width:49px;position:relative;transform:rotate(6deg);padding:4px;border:2px dashed #bba989}
#seal::after{content:"";position:absolute;inset:26% 60% 8% -39%;border-radius:50%;border:3px double #2c486785;transform:rotate(-23deg);background:repeating-linear-gradient(transparent 0 8px,#2c486762 8px 10px)}
#greeting{font:italic clamp(1.1rem,2vw,1.4rem)/1.65 Georgia,serif;background:linear-gradient(to top,#dfd7c6 1px,transparent 1px) 0 0/100% 1.65em;min-height:4.95em;margin-top:12px;overflow-wrap:anywhere;white-space:pre-wrap}
#tools{padding:clamp(15px,2vw,22px);background:#fffdf6;box-shadow:0 4px 14px #61462915;border-radius:20px;border:1px solid #e2d5be}
#tools h2{font-size:1.13rem;letter-spacing:-.025em;line-height:1.2;margin-bottom:12px}
b{display:grid;place-content:center;border-radius:50%;background:#194b78;color:white;width:28px;height:28px;flex:none;font-size:.93rem}
.choices{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:23px}
.choices button{padding:6px;background:#f6efde;line-height:1.24;font-size:.82rem;border:2px solid transparent;display:flex;align-items:center;flex-direction:column;gap:6px}
.choices svg{width:100%;border-radius:6px}
.choices [data-stamp] svg{width:57%}
.choices [aria-pressed=true]{background:#ffeadb;border-color:#ca4835;color:#912a22}
button:hover{filter:brightness(.95)}
#hint,output,.printHelp{font-size:.82rem;color:#56606b}
textarea{font:inherit;border:1px solid #a6a69c;background:white;padding:10px;width:100%;resize:vertical;display:block;margin:10px 0;border-radius:10px}
footer{flex-wrap:wrap;gap:4px}
#sample{background:#dfeaed;padding-inline:9px;font-size:.89rem}
#print{background:#b63d2d;box-shadow:0 4px #7c281f;color:white;margin:23px auto 12px;padding:12px 26px;font-size:1rem}
.printHelp{display:block}
.desk.proof{display:block;max-width:650px;margin:auto}
.proof #tools{display:none}
@media(max-width:760px){.desk{grid-template-columns:1fr;max-width:560px;margin:auto}header{max-width:560px;margin:0 auto 18px}.note{padding:10px 1px 4px}.choices button{font-size:.78rem;padding:4px}#tools{padding:12px}#card{padding:7px}header p{font-size:.87rem}}
@media print{
  *{print-color-adjust:exact;-webkit-print-color-adjust:exact}
  body{background:white}
  main{width:100%;padding:0}
  header,#tools,#print,.printHelp{display:none}
  .desk{display:block;width:min(100%,130mm);margin:0 auto}
  #card{box-shadow:none;break-inside:avoid}
  #greeting{font-size:13pt}
}
`;
  const script = `
const places = ${JSON.stringify(places)};
const samples = ${JSON.stringify(samples)};
let scene = 0;
function choose(selector, preview, update) {
  const buttons = all(selector);
  buttons.forEach((button, index) => {
    button.onclick = () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', item === button));
      $(preview).replaceChildren(button.querySelector('svg').cloneNode(true));
      if (update) update(index);
    };
  });
}
choose('[data-scene]', 'landscape', index => {
  const useSample = $('message').value === samples[scene];
  scene = index;
  $('place').textContent = places[scene];
  if (useSample) showSample();
});
choose('[data-stamp]', 'seal');
function refresh() {
  $('greeting').textContent = $('message').value;
  $('counter').textContent = $('message').value.length + ' / 140';
}
function showSample() {
  $('message').value = samples[scene];
  refresh();
}
$('message').oninput = refresh;
$('sample').onclick = showSample;
if (window.self !== window.top) {
  const preview = "${t('Preview print layout','Pratonton cetakan')}";
  $('print').textContent = preview;
  $('print').onclick = () => {
    const proof = document.querySelector('.desk').classList.toggle('proof');
    $('print').textContent = proof ? "${t('Back to editing','Kembali menyunting')}" : preview;
    document.querySelector('.printHelp').hidden = !proof;
    $('card').scrollIntoView({block:'nearest'});
  };
} else {
  $('print').onclick = () => window.print();
}
refresh();
`;
  return {body,css,script};
}
