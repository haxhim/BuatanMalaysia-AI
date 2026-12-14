// The reader keeps the last page of each book for the lifetime of the tab.
const tree = `<svg class="tree" viewBox="0 0 290 160" aria-hidden="true">
  <circle cx="218" cy="62" r="56" fill="#ffd270"/>
  <path fill="#e0f0c9" d="M6 156Q32 113 87 128Q103 88 161 117Q210 87 230 121Q258 105 289 156Z"/>
  <path fill="#8bc16e" d="M15 155Q43 125 79 144Q121 118 170 138Q222 105 281 155Z"/>
  <path fill="#965234" d="M103 147Q128 119 123 88L81 61L87 55L129 73L153 45L160 55L143 78L183 60L187 69L143 94Q139 124 167 147Z"/>
  <path d="M127 137Q138 117 132 82" stroke="#6f402e" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path fill="#187357" d="M76 84C17 82 25 26 81 28C91 -4 147 -8 164 15C199 -2 240 36 211 58C239 85 188 105 157 82C142 92 121 96 107 81Q88 97 76 84Z"/>
  <path fill="#48a569" d="M42 49Q51 25 81 28C91 -4 147 -8 164 15Q193 4 210 26Q176 21 158 44Q126 28 107 60Q77 45 63 65Q38 63 42 49"/>
  <path d="M65 43q6 -9 13 -6q-6 10 -13 6M98 28q4 -11 16 -10q-4 9 -16 10M166 66q4 -11 16 -10q-4 9 -16 10M185 35q9 -1 13 8q-10 1 -13 -8" fill="#bdde7d"/>
  <g fill="#ff9461"><circle cx="82" cy="65" r="6"/><circle cx="157" cy="26" r="6"/><circle cx="197" cy="69" r="5"/></g>
  <g stroke="#a66436" stroke-width="4" stroke-linecap="round"><path d="M93 81L66 152M109 81L82 152M89 94H104M84 107H99M79 120H94M74 133H89M69 146H84"/></g>
  <g transform="translate(200 100)"><path d="M0 22Q0 -5 24 9Q44 0 43 24V40H0Z" fill="#f49e39"/><path d="M0 16L1 0L15 11M29 11L44 0L42 19" fill="#f49e39"/>
  <circle cx="13" cy="21" r="10" fill="#fff6dc"/><circle cx="31" cy="21" r="10" fill="#fff6dc"/><circle cx="14" cy="23" r="3"/><circle cx="30" cy="23" r="3"/><path d="M18 25H26L22 30Z" fill="#b54330"/>
  <path d="M-7 27L22 35L51 27L48 45L22 51L-4 45Z" fill="#16645b"/><path d="M-7 27L22 35L51 27M22 35V51" stroke="#fffceb" stroke-width="3" fill="none"/></g>
  <path d="M246 58q5 -8 11 -2q1 -9 10 -9M9 84q7 -4 13 3q1 -8 10 -8" fill="none" stroke="#215746" stroke-linecap="round" stroke-width="3"/>
</svg>`;

const pictures = [
  `<circle cx="72" cy="47" r="29" fill="#fff3b8"/><circle cx="83" cy="39" r="28" fill="#4758a1"/>
  <path d="M149 66Q184 91 136 105T71 118" stroke="#ffe9aa" stroke-width="2" fill="none"/>
  <g transform="translate(149 49) rotate(18)"><path d="M0-32L34-3L0 30L-34-3Z" fill="#ff8d64"/><path d="M0-32V30L-34-3H34Z" fill="#ffe080"/><path d="M-10 13Q0 21 10 13" stroke="#bd4528" stroke-width="2" fill="none"/></g>
  <path d="M0 126Q16 83 56 99Q66 77 102 99Q111 127 156 119Q165 99 185 108Q195 83 240 78V140H0" fill="#b7bdeb"/>
  <path d="M28 21v13m-6-7h12M114 74v10m-5-5h10m73-23v12m-6-6h12" stroke="#ffe196" stroke-width="3" stroke-linecap="round"/>`,
  `<path d="M0 89L240 48V145H0" fill="#ef9275"/><path d="M15 82L54 49L99 67V112L15 130Z" fill="#fff2cf"/>
  <path d="M23 89Q53 70 91 76M23 101Q53 82 91 88" fill="none" stroke="#ffb24c" stroke-width="6"/>
  <path d="M128 88C92 124 211 145 190 101Q178 88 173 102" stroke="#463149" stroke-width="16" fill="none" stroke-linecap="round"/>
  <path d="M100 64L95 18L131 36L157 12L161 58Q169 82 142 86L159 117H102L111 81Z" fill="#463149"/>
  <g fill="#ffe68f"><ellipse cx="115" cy="56" rx="10" ry="11"/><ellipse cx="145" cy="54" rx="10" ry="11"/></g>
  <circle cx="111" cy="57" r="4"/><circle cx="141" cy="55" r="4"/><path d="M126 65L134 64L130 69" fill="#ffb4bb"/>
  <g fill="#ae5043"><path d="M40 70q-10 8 0 12q12-1 6-9Z"/><circle cx="36" cy="67" r="2"/><circle cx="42" cy="64" r="2"/><circle cx="48" cy="67" r="2"/></g>`,
  `<circle cx="70" cy="43" r="25" fill="#fff2b8"/><path d="M0 64Q40 44 80 64T160 64T240 64V140H0Z" fill="#208a98"/>
  <path d="M0 84Q40 64 80 84T160 84T240 84" fill="none" stroke="#a1ece2" stroke-width="4"/>
  <ellipse cx="127" cy="113" rx="92" ry="20" fill="#ffe3a2"/>
  <path d="M76 75Q83 100 106 94M162 80Q178 99 182 77M86 112L92 100H157L164 112M101 114L110 102H140L149 114" stroke-linecap="round" stroke="#ba4431" stroke-width="6" fill="none"/>
  <path d="M74 83Q51 73 69 53L77 67L88 57Q99 77 74 83M184 83Q161 77 169 57L181 67L188 52Q209 78 184 83" fill="#ff6743"/>
  <ellipse cx="125" cy="90" rx="39" ry="20" fill="#ff764c"/>
  <g fill="#fffbe5"><circle cx="110" cy="72" r="10"/><circle cx="141" cy="72" r="10"/></g><circle cx="112" cy="70" r="4"/><circle cx="143" cy="70" r="4"/><path d="M119 91Q125 99 132 91" stroke="#793121" stroke-width="3" fill="none"/>`,
  `<path d="M0 98Q74 41 136 90T240 47V140H0Z" fill="#885061"/>
  <path d="M5 118H240" stroke="#4b3753" stroke-width="7"/><path d="M76 28H134V92H81Z" fill="#ed6848"/><path d="M3 59H64V102H3M87 59H191V100H87Z" fill="#ffc65c"/><path d="M84 34H111V56H84M13 68H30V86H13M38 68H55V86H38" fill="#fff5c7"/>
  <path d="M67 28H139M145 59H173" stroke="#83444c" stroke-width="10" stroke-linecap="round"/>
  <g fill="#493957" stroke="#f49072" stroke-width="5"><circle cx="38" cy="101" r="15"/><circle cx="102" cy="99" r="17"/><circle cx="164" cy="99" r="17"/></g>
  <path d="M145 38Q151 56 161 56Q179 56 185 38Z" fill="#ff8448"/>
  <path d="M173 38L187 13M178 38L198 17" stroke="#ffce92" stroke-width="3"/>
  <path d="M151 32Q151 11 133 15T102 10M159 32Q163 8 142 10" stroke="#fff1c0" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  `<path d="M0 134L67 30L126 135L188 42L240 134Z" fill="#398967"/><path d="M0 21Q56 32 41 105Q11 55 0 62M240 90Q192 65 178 132L240 126M0 140V95Q40 83 91 140Z" fill="#105947"/>
  <g transform="rotate(28 120 81)"><circle cx="120" cy="24" r="10" stroke="#bf7d36" fill="none" stroke-width="5"/><circle cx="120" cy="80" r="47" fill="#fff2cc" stroke="#ffb849" stroke-width="8"/>
  <path d="M81 80H159M120 42V118" stroke="#d8b990" stroke-width="4"/><path d="M120 42L131 80L120 118L109 80Z" fill="#2d6972"/><path d="M120 42L131 80H109Z" fill="#eb5e40"/><circle cx="120" cy="80" r="5" fill="#fdc451"/></g>`,
  `<path d="M0 108Q64 50 122 92T240 56V140H0" fill="#175665"/><path d="M0 42Q24 38 45 108Q33 30 97 0H0M240 24Q201 29 202 114Q217 62 240 62" fill="#112d50"/>
  <ellipse cx="120" cy="70" rx="52" ry="52" fill="#fff391" opacity=".09"/>
  <g fill="#7fd7c8"><ellipse cx="85" cy="65" rx="26" ry="12" transform="rotate(26 85 65)"/><ellipse cx="144" cy="53" rx="29" ry="13" transform="rotate(-48 144 53)"/></g>
  <ellipse cx="124" cy="90" rx="22" ry="23" fill="#ffe574"/><circle cx="113" cy="67" r="18" fill="#152947"/><circle cx="105" cy="66" r="3" fill="white"/><circle cx="119" cy="65" r="3" fill="white"/>
  <g fill="#f7db64"><circle cx="64" cy="29" r="3"/><circle cx="45" cy="106" r="4"/><circle cx="179" cy="85" r="3"/><circle cx="90" cy="121" r="3"/><circle cx="200" cy="103" r="4"/><circle cx="150" cy="19" r="3"/></g>`
];

export default function library(t) {
  const genres = [t('Magic', 'Fantasi'), t('Mystery', 'Misteri'), t('Adventure', 'Pengembaraan')];
  const books = [
    [t('A Kite for the Moon', 'Layang-layang untuk Bulan'), '#4758a1', '#313c78',
      t('Every night, Hana watched the moon follow her kite across the sky. “Would you like a turn?” she called. A silver thread fell into her palm.', 'Setiap malam, Hana melihat bulan mengekori layang-layangnya di langit. “Nak cuba?” serunya. Seutas benang perak jatuh ke tapak tangannya.'),
      t('Hana tied the threads together. The moon tugged once, twice, then sneezed! The kite spun into a cloud. A fat raindrop landed on Hana’s nose.', 'Hana mengikat kedua-dua benang itu. Bulan menarik sekali, dua kali, kemudian bersin! Layang-layang berpusing masuk ke dalam awan. Setitis air hujan hinggap di hidung Hana.'),
      t('“Slowly,” whispered Hana. Together they drew a long, wobbly loop between the stars. By morning the kite was home, with a tiny crescent stitched into its tail.', '“Perlahan-lahan,” bisik Hana. Bersama-sama mereka melukis gelung panjang yang berliku di celah bintang. Pagi esoknya, layang-layang sudah pulang. Ada sulaman bulan sabit kecil pada ekornya.')],
    [t('Paws on the Cake', 'Tapak Kaki pada Kek'), '#ffcead', '#7d3541',
      t('Three little paw prints crossed the icing on Grandma’s cake. Tompok the cat sat beside it, looking very pleased with himself. But his paws were clean.', 'Ada tiga kesan tapak kaki kecil pada aising kek Nenek. Tompok si kucing duduk di sebelah kek dengan wajah puas hati. Tapi kakinya bersih.'),
      t('Lina looked closer. Each print had three toes. Tompok had four toes on the ground. And why did the trail lead straight up the side of the cake?', 'Lina memerhati dengan teliti. Setiap kesan ada tiga jari. Empat jari kaki Tompok pula mencecah lantai. Lagipun, bagaimana tapak kaki itu boleh mendaki tepi kek?'),
      t('Grandma held up a tiny wooden stamp. “I made a birthday cake for our cat club!” Tompok purred. His own birthday treat was waiting in his bowl.', 'Nenek mengangkat cap kayu kecil. “Nenek buat kek hari jadi untuk kelab pencinta kucing kita!” Tompok mendengkur riang. Hadiah hari jadinya sendiri sudah tersedia di dalam mangkuk.')],
    [t('Captain Claw', 'Kapten Sepit'), '#8de2d6', '#14565d',
      t('A wave swept Captain Claw’s little raft out to sea. On board was his entire collection of shells, including the one that sounded like a drum.', 'Ombak menghanyutkan rakit kecil Kapten Sepit ke laut. Semua koleksi cangkerangnya ada di atas rakit itu, termasuk yang berbunyi seperti gendang.'),
      t('He scuttled sideways along the sand. The raft was too quick. “Listen for the drum!” he called to a shoal of fish. They dived below the foam.', 'Dia berlari mengiring di atas pasir. Rakit itu terlalu laju. “Cuba dengar bunyi gendang!” serunya kepada sekawan ikan. Ikan-ikan itu menyelam di bawah buih ombak.'),
      t('Dum, dum, dum! The fish found the raft and pushed it into a quiet bay. That evening, Captain Claw played his first concert for an underwater audience.', 'Dum, dum, dum! Ikan-ikan itu menemui rakit lalu menolaknya ke teluk yang tenang. Petang itu, Kapten Sepit mengadakan konsert pertamanya untuk penonton di bawah laut.')],
    [t('The Noodle Express', 'Ekspres Mi'), '#604a7a', '#492d53',
      t('At midnight a train the size of a spoon chugged out of Ravi’s noodle bowl. A chef leaned out of the window. “Last stop, the Pepper Hills!”', 'Tepat tengah malam, kereta api sebesar sudu muncul dari mangkuk mi Ravi. Seorang tukang masak menjenguk dari tingkap. “Hentian terakhir, Bukit Lada!”'),
      t('The train stopped at the edge of a waterfall of soup. The bridge was gone! Ravi picked up a strand of yellow noodle and laid it across the gap.', 'Kereta api berhenti di tepi air terjun sup. Jambatannya hilang! Ravi mengangkat sehelai mi kuning lalu merentangkannya ke seberang.'),
      t('“Two rails, please!” Ravi added another noodle. As the last carriage crossed, the chef tossed him a ticket. It tasted exactly like fried shallots.', '“Nak dua landasan!” Ravi menambah sehelai lagi mi. Ketika gerabak terakhir melintas, tukang masak itu melontarkan sekeping tiket kepadanya. Rasanya sama seperti bawang goreng.')],
    [t('The Humming Compass', 'Kompas Berdengung'), '#b6dc99', '#195543',
      t('At the foot of the hill, Ayu and Dad unfolded their treasure map. The compass needle pointed into the ferns. For the first time ever, it began to hum.', 'Di kaki bukit, Ayu dan ayah membuka peta harta karun. Jarum kompas menghala ke arah pokok paku pakis. Buat pertama kalinya, kompas itu berdengung.'),
      t('They followed the marked trail past three tall trees. At the lookout, Ayu put the compass in her bag. The humming grew even louder. It came from above!', 'Mereka menyusuri laluan bertanda melepasi tiga pokok tinggi. Di tempat tinjau, Ayu menyimpan kompas di dalam beg. Dengungan semakin kuat. Bunyinya datang dari atas!'),
      t('Bamboo chimes swayed in the breeze. Each one carried a painted letter. Together they spelt “LOOK”. Ayu turned. Below her, a river glowed like a ribbon of gold.', 'Loceng angin buluh bergoyang ditiup bayu. Setiap batang buluh tertulis satu huruf. Apabila dicantumkan, huruf-huruf itu mengeja “LIHAT”. Ayu menoleh. Di bawah sana, sungai berkilau bagai pita emas.')],
    [t('The Missing Light', 'Cahaya yang Hilang'), '#203e64', '#142f4d',
      t('Seven fireflies lit the riverbank each evening. Tonight Suri counted only six. Where was the seventh? A tiny flash winked beneath the jetty.', 'Setiap petang, tujuh ekor kelip-kelip menerangi tebing sungai. Malam ini Suri cuma nampak enam ekor. Mana yang ketujuh? Tiba-tiba cahaya kecil berkelip di bawah jeti.'),
      t('Suri and her aunt watched from the boat. The flash rose and fell with the water. “A reflection?” guessed Suri. She looked up. No light above.', 'Suri dan mak ciknya memerhati dari perahu. Cahaya itu naik turun mengikut alunan air. “Pantulan agaknya?” teka Suri. Dia mendongak. Tiada cahaya di atas.'),
      t('A curled leaf drifted out from under the jetty. At its tip sat a very small sailor, flashing a greeting. Suri counted again. Seven!', 'Sehelai daun melengkung hanyut keluar dari bawah jeti. Di hujungnya duduk seekor kelip-kelip kecil, memancarkan cahaya tanda sapaan. Suri mengira semula. Tujuh!')]
  ];
  const genreIds = [0, 1, 2, 0, 2, 1];
  const ribbon = `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M6 3H18V21L12 17L6 21Z" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-width="2"/></svg>`;
  const mark = t('Bookmark', 'Tanda buku');
  const body = `
<header>
  <div><div class="byline">${t('Little library', 'Pustaka kecil')}</div>
    <h1>${t('The Reading Tree', 'Pohon Bacaan')}</h1>
    <div class="total"><span id="total">0 / 6</span> ${t('books finished', 'buku selesai dibaca')}<progress id="progress" value="0" max="6" aria-label="${t('Books finished', 'Buku selesai dibaca')}"></progress></div>
  </div>${tree}
</header>
<section id="library">
  <nav aria-label="${t('Bookshelf filters', 'Penapis rak buku')}">
  ${[t('All books', 'Semua buku'), ...genres, t('Bookmarks', 'Penanda buku')].map((name, index) => `<button data-filter="${index}" aria-pressed="${!index}">${index === 4 ? ribbon : ''}${name}</button>`).join('')}
  </nav>
  <div class="shelf">
  ${books.map(([title, sky, cover], i) => `
  <article style="--cover:${cover}">
    <button class="book" data-open="${i}">
      <svg viewBox="0 0 240 138" aria-hidden="true"><rect width="240" height="138" fill="${sky}"/>${pictures[i]}</svg>
      <span class="jacket"><small>${genres[genreIds[i]]}</small><strong>${title}</strong>
      <span class="status">${t('Read', 'Baca')} →</span></span>
    </button>
    <button class="flag" data-mark="${i}" aria-pressed="false" aria-label="${mark} · ${title}" title="${mark}">${ribbon}</button>
  </article>`).join('')}
  </div>
  <p id="empty" hidden>${t('Tap the ribbon on a book to put it on this shelf.', 'Tekan ikon reben pada buku untuk meletakkannya di rak ini.')}</p>
  <p class="hint">${t('Your bookmarks and reading progress last until you close or refresh this page.', 'Penanda buku dan kemajuan bacaan kekal sehingga halaman ini ditutup atau dimuat semula.')}</p>
</section>
<section id="reader" hidden>
  <div class="bar"><button id="back">← ${t('Bookshelf', 'Rak buku')}</button><button id="bookmark" aria-pressed="false">${ribbon}${mark}</button></div>
  <div class="spread">
    <div id="art"></div>
    <div class="leaf">
      <h2 id="title" tabindex="-1"></h2>
      <div aria-live="polite"><small id="page"></small><p id="story"></p></div>
      <div class="bar"><button id="previous">← ${t('Back', 'Kembali')}</button><button id="next"></button></div>
    </div>
  </div>
</section>`;
  const css = `
body{color:#164b3e;background:#fcf6e5}
header,.bar,.total,nav,nav button,#bookmark{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
header,.bar{justify-content:space-between}
header{flex-wrap:nowrap;border-bottom:2px solid #e2d6b9}
.tree{width:32%;align-self:flex-end}
header>div{padding:10px 0 23px}
h1,h2,strong{font-family:Georgia,serif;line-height:1.07;letter-spacing:-.045em}
h1{font-size:clamp(2.1rem,6vw,4.2rem);margin:6px 0 16px;color:#154f3a}
.byline,small{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;font-weight:800}
.byline{color:#994933}
.total{font-size:.88rem;gap:7px}
.total span{font-weight:850}
progress{width:92px;height:11px;accent-color:#2b7851}
nav,.bar{margin:20px 0;gap:8px}
button{background:#eee7d2}
button:hover{filter:brightness(.95)}
button:focus-visible{outline:3px solid #c85e2a;outline-offset:4px}
button[aria-pressed=true],#next{background:#14553f;color:white}
button[aria-pressed=true] path{fill:currentColor}
nav button:last-child{margin-left:auto}
.shelf{display:grid;grid-template-columns:repeat(3,1fr);row-gap:26px}
article{position:relative;padding:8px clamp(10px,2vw,24px) 16px;background:linear-gradient(to top,#ba7040 4px,#e8ab6d 4px 14px,#f5c18b 14px 18px,transparent 18px);box-shadow:0 9px 8px -9px #702c09a1}
.book,.jacket{display:flex;flex-direction:column;text-align:left}
.book{background:var(--cover);color:#fff9e7;padding:0;width:100%;height:100%;overflow:hidden;border-radius:7px 13px 13px 7px;position:relative;border-bottom:5px solid #fff4d6;box-shadow:0 2px 0 var(--cover),2px 3px 6px #63331e4d;transition:transform .18s}
.book::after{content:"";position:absolute;inset:0;background:linear-gradient(to right,#0002,transparent 7px,#fff3 9px,#0002 11px,transparent 16px);pointer-events:none}
.book svg{width:100%}
article:has(.book:hover) .book{transform:translateY(-4px)}
.jacket{padding:14px 18px 16px 23px;flex:1;gap:6px}
strong{font-size:clamp(1.45rem,3vw,2rem);text-wrap:balance}
.jacket small{color:#ffdc93}
.status{font-size:.87rem;margin-top:auto;padding-top:10px}
.flag{position:absolute;right:calc(clamp(10px,2vw,24px) + 9px);top:8px;color:#21483f;background:#fff8df;padding:10px 11px 17px;border-radius:0;clip-path:polygon(0 0,100% 0,100% 100%,50% 85%,0 100%)}
.flag[aria-pressed=true]{background:#ab352c}
.flag:focus-visible{box-shadow:inset 0 0 0 4px #ffad27}
.hint,#empty{text-align:center;margin-top:28px;color:#685c44;font-size:.9rem}
#empty{padding:38px;background:#f4ead1;border-radius:20px}
.spread{display:grid;grid-template-columns:42% 1fr;align-items:stretch;box-shadow:0 12px 25px #68482523;border:6px solid #18523f;border-radius:22px;overflow:hidden}
#art{display:grid;align-items:center;background:var(--cover)}
#art svg{width:100%}
.leaf{background:linear-gradient(to right,#e7dcc1,#fffdf3 6%);padding:clamp(20px,4vw,42px);display:flex;flex-direction:column}
h2{font-size:clamp(1.75rem,4vw,2.4rem);margin-bottom:16px}
#page{color:#995338;letter-spacing:.06em}
#story{font:clamp(1.2rem,2.2vw,1.5rem)/1.55 Georgia,serif;color:#352b20;margin:14px 0 22px}
.leaf .bar{margin:auto 0 0}
button:disabled{opacity:.5}
@media(max-width:740px){.shelf{grid-template-columns:repeat(2,1fr)}nav button:last-child{margin-left:0}.spread{grid-template-columns:1fr}#art svg{max-height:185px}.tree{width:29%}}
@media(max-width:485px){.shelf{grid-template-columns:1fr}header{position:relative}.tree{position:absolute;right:0;top:0;width:24%}h1{max-width:78%}nav button,.bar button{font-size:.86rem;padding:9px}article{padding-inline:12px}.flag{right:22px}.total{font-size:.8rem}}
`;
  const script = `
const books = ${JSON.stringify(books.map(([title, , , ...pages], i) => ({title, pages, genre:genreIds[i] + 1})))};
const card = all('article');
const flags = all('[data-mark]');
const opens = all('[data-open]');
const filters = all('[data-filter]');
const statusLines = all('.status');
let current = 0;
let filter = 0;
books.forEach(book => Object.assign(book, { page:0, started:false, finished:false, marked:false }));
function refreshShelf() {
  let done = 0;
  filters.forEach((button,i) => button.setAttribute('aria-pressed', i === filter));
  books.forEach((book,i) => {
    card[i].hidden = filter === 4 ? !book.marked : filter !== 0 && book.genre !== filter;
    flags[i].setAttribute('aria-pressed', book.marked);
    if (book.finished) done++;
    statusLines[i].textContent = book.finished ? '✓ ${t('Read again', 'Baca lagi')}' : book.started ?
      '${t('Continue', 'Sambung')} · ' + (book.page+1) + ' / ' + book.pages.length + ' →' : '${t('Read', 'Baca')} →';
  });
  $('empty').hidden = card.some(item => !item.hidden);
  $('total').textContent = done + ' / ' + books.length;
  $('progress').value = done;
}
function showPage() {
  const book = books[current];
  $('title').textContent = book.title;
  $('page').textContent = '${t('Page', 'Halaman')} ' + (book.page+1) + ' / ' + book.pages.length;
  $('story').textContent = book.pages[book.page];
  $('previous').disabled = book.page === 0;
  $('next').textContent = book.page === book.pages.length - 1 ? '${t('Finish', 'Tamat')} ✓' : '${t('Next', 'Seterusnya')} →';
  $('bookmark').setAttribute('aria-pressed', book.marked);
}
function closeBook() {
  $('reader').hidden = true;
  $('library').hidden = false;
  refreshShelf();
  (card[current].hidden ? filters[filter] : opens[current]).focus();
}
filters.forEach((button,i) => button.onclick = () => { filter = i; refreshShelf(); });
flags.forEach((button,i) => button.onclick = () => {
  books[i].marked = !books[i].marked;
  refreshShelf();
  if (card[i].hidden) filters[filter].focus();
});
opens.forEach((button,i) => button.onclick = () => {
  current = i;
  books[i].started = true;
  $('art').replaceChildren(button.querySelector('svg').cloneNode(true));
  $('art').style.setProperty('--cover',card[i].style.getPropertyValue('--cover'));
  $('library').hidden = true;
  $('reader').hidden = false;
  showPage();
  $('title').focus();
});
$('bookmark').onclick = () => {
  books[current].marked = !books[current].marked;
  $('bookmark').setAttribute('aria-pressed', books[current].marked);
};
$('back').onclick = closeBook;
$('previous').onclick = () => { if (books[current].page > 0) books[current].page--; showPage(); };
$('next').onclick = () => {
  const book = books[current];
  if (book.page < book.pages.length - 1) {
    book.page++;
    showPage();
  } else {
    book.finished = true;
    book.page = 0;
    closeBook();
  }
};
refreshShelf();
`;
  return {body, css, script};
}
