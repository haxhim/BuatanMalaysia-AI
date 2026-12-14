// All illustrations and editorial copy live in the editable page.
const print = (box, content) => `<svg viewBox="0 0 ${box}" aria-hidden="true" focusable="false">${content}</svg>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');

function newsprint(i) {
  const art = [
    `<circle cx="480" cy="124" r="89" fill="#ef522c"/>
    <path fill="#b1baba" d="M0 210L82 128 176 178 294 80 417 156 583 68 660 86V289H0Z"/>
    <path fill="#fff3cd" d="M0 125H278V279H0ZM328 132H562V238H328Z"/>
    <path d="M0 132H303L256 88H69L0 112ZM295 143H614L538 101H352Z"/>
    ${repeat(9, n => `<path d="M${n*32} 149h17v36h-17Z"/>`)}
    ${repeat(6, n => `<path d="M${343+n*39} 157h23v34h-23Z"/>`)}
    <path d="M0 280Q300 232 660 235V360H0Z"/>
    <path fill="#eee4c9" d="M0 352L660 288V296L50 360H0Z"/>
    <g transform="translate(120 179) rotate(-4)">
      <rect width="364" height="138" rx="17" fill="#ef522c" stroke="#24252a" stroke-width="6"/>
      <rect x="9" y="15" width="270" height="73" rx="7"/><path d="M290 18H344L359 87H290Z"/>
      ${repeat(5, n => `<path fill="#f6e7ba" d="M${15+n*43} 23h35v52h-35Z"/><circle cx="${29+n*43}" cy="56" r="9"/><path d="M${14+n*43} 76q14-24 30 0Z"/>`)}
      <path fill="#83a19f" d="M233 24h36v96h-36ZM297 25h43l11 52h-54Z"/>
      <path stroke="#ffe8b2" stroke-width="6" d="M0 104H221M287 105H364"/>
      ${[60,289].map(x => `<circle cx="${x}" cy="131" r="25"/><circle cx="${x}" cy="131" r="11" fill="#dbc99f"/>`).join('')}
      <text x="307" y="61" font-family="sans-serif" font-weight="800" font-size="26">03</text>
    </g>
    ${[[-8,72,.85],[572,75,.9],[627,121,.66]].map(([x,y,z])=>`<g transform="translate(${x} ${y}) scale(${z})"><path d="M-6 259L27 13H32L12 259ZM27 8Q-52-72-92 7Q-47-10 27 19Q-35 13-51 83Q-8 42 31 23Q73 20 108 69Q108 15 34 13Q93-28 120-9Q78-62 32 6Q45-48 9-65Z"/></g>`).join('')}
    <path d="M365 50q13 0 20 10q9-12 22-11M423 71q12 0 17 8q10-10 20-9" fill="none" stroke="#24252a" stroke-width="4"/>`,
    `<rect width="660" height="360" fill="#8ba29b"/><circle cx="330" cy="173" r="155" fill="#fceaaf"/>${repeat(3,n=>`<g transform="translate(${151+127*n} 54)"><path d="M0 240V55a58 55 0 01116 0V240Z"/>${repeat(3,j=>`<path d="M12 ${76+j*55}h92" stroke="#fff0d3" stroke-width="6"/>${repeat(6,k=>`<rect x="${17+14*k}" y="${43+j*55-(j*k)%16}" width="10" height="${29+(j*k)%16}" fill="${(k+n)%2?'#ed5c34':'#e9c478'}"/>`)}`)}</g>`)}<path d="M0 296H660V360H0Z"/>`,
    `<rect width="660" height="360" fill="#ed603a"/><g transform="rotate(-10 330 180)"><rect x="121" y="55" width="418" height="250" rx="22"/><rect x="140" y="78" width="380" height="154" rx="8" fill="#f6e3b9"/><path d="M140 122H520M140 194H520" stroke="#87a69b" stroke-width="22"/><rect x="206" y="120" width="248" height="69" rx="35"/>${[245,415].map(x=>`<circle cx="${x}" cy="155" r="27" fill="#ef522c"/><circle cx="${x}" cy="155" r="13" fill="#fff1cf"/>`).join('')}<path d="M205 297L226 251H438L458 297Z" fill="#aeada6"/></g>`,
    `<rect width="660" height="360" fill="#4b8276"/><path d="M0 72H660M0 298H660M89 0V360M569 0V360M332 74V297" stroke="#fff1cd" stroke-width="7"/><g transform="rotate(36 330 170)"><path d="M330 199V455" stroke="#25242a" stroke-width="28"/><ellipse cx="330" cy="137" rx="99" ry="128" fill="#efcf74" stroke="#ef562e" stroke-width="16"/>${repeat(7,j=>`<path d="M${270+j*20} 53V221M260 ${70+j*22}H400" stroke="#24252a" stroke-width="3"/>`)}</g><path d="M427 225L462 205L560 277L483 325Z" fill="#fff4cc"/><circle cx="443" cy="211" r="22"/>`,
    `<rect width="660" height="360" fill="#eab95e"/><ellipse cx="313" cy="194" rx="182" ry="153"/><ellipse cx="326" cy="181" rx="182" ry="153" fill="#fff3d1"/><path fill="#57816c" d="M172 130L413 54L477 232L231 307Z"/><circle cx="307" cy="182" r="91" fill="#ffefcc"/><circle cx="395" cy="204" r="53" fill="#e44c2d"/><ellipse cx="327" cy="149" rx="65" ry="46" fill="#fff9eb"/><circle cx="318" cy="150" r="30" fill="#edaf38"/>${repeat(3,n=>`<circle cx="${241+n*15}" cy="${188+n*24}" r="22" fill="#bad189" stroke="#264f36" stroke-width="6"/>`)}`,
    `<rect width="660" height="360" fill="#eda884"/><circle cx="243" cy="148" r="113" fill="#f4de9e"/>${repeat(12,n=>`<path d="M${n*61-12} 375v-142l-65 13 86-135 64 112-66 4 12 148Z" transform="translate(0 ${(n%4)*-21})" fill="${n%2?'#4f806f':'#24252a'}"/>`)}<path d="M0 293Q150 232 376 289T660 281V360H0Z"/>`
  ];
  return print('660 360',`<rect width="660" height="360" fill="#f1d5a0"/><g fill="#24252a">${art[i]}</g>`);
}

export function journal(t) {
  const title = t('Lembar · Student Press','Lembar · Akhbar Mahasiswa');
  const sections = [t('Campus','Kampus'),t('Culture','Budaya'),t('Sport','Sukan')];
  const stories = [
    [0,'Nadia Zin',t('The last bus gets a little later','Bas terakhir kini lewat sedikit'),
      t('Two extra night runs connect the library to the hilltop colleges during revision week. We rode the first one.','Dua perjalanan tambahan menghubungkan perpustakaan dengan kolej di atas bukit pada minggu ulang kaji. Kami menaiki bas pertama.'),
      t('At 10.28 pm on Monday, nine students were waiting at the library steps. The first blue sign for route 03 flickered on two minutes later. Most passengers carried a laptop, a bottle of water and a thick bundle of notes.','Pada pukul 10.28 malam Isnin, sembilan pelajar menunggu di tangga perpustakaan. Dua minit kemudian papan tanda biru laluan 03 menyala. Kebanyakan penumpang membawa komputer riba, botol air dan seberkas nota tebal.'),
      t('The new 10.30 pm and 11.15 pm departures run on weekdays until 25 June. Both stop at Dewan Jati before the climb to Kolej Puncak. The ride took us twelve minutes, including a pause for a family of cats crossing the road.','Bas tambahan bertolak pada pukul 10.30 dan 11.15 malam setiap hari bekerja sehingga 25 Jun. Kedua-duanya berhenti di Dewan Jati sebelum mendaki ke Kolej Puncak. Perjalanan kami mengambil masa dua belas minit, termasuk berhenti seketika untuk memberi laluan kepada sekawan kucing.'),
      t('The student council will count riders for two weeks. A permanent service next semester depends on how many seats fill up.','Majlis perwakilan pelajar akan mengira jumlah penumpang selama dua minggu. Perkhidmatan tetap semester depan bergantung pada sambutan pelajar.')],
    [0,'Amir Loy',t('A quiet floor, by popular vote','Satu aras sunyi, pilihan ramai'),
      t('The east wing of the library is trying a new rule for exam season.','Sayap timur perpustakaan menguji peraturan baharu sempena musim peperiksaan.'),
      t('Students asked for somewhere to read without the hum of group projects. A paper ballot at the returns desk put level three ahead of the reading room by just six votes.','Pelajar mahukan tempat membaca tanpa gangguan perbincangan kumpulan. Dalam undian di kaunter pemulangan, aras tiga mengatasi bilik bacaan dengan beza enam undi sahaja.'),
      t('For the next month, conversations and calls move downstairs. The eight long tables by the east windows remain open to everyone, with no bookings.','Sepanjang bulan ini, perbualan dan panggilan telefon dialihkan ke tingkat bawah. Lapan meja panjang di tepi tingkap timur terbuka kepada semua tanpa tempahan.')],
    [1,'S. Meena',t('Turn the tape over, Penang','Pulau Pinang di sisi B'),
      t('A sound collective records the island one five-minute walk at a time.','Sebuah kolektif seni bunyi merakam suasana pulau dalam siri perjalanan kaki lima minit.'),
      t('Side A opens with a ferry horn and ends with the soft clinking of a spoon in a kopitiam. On side B the city falls away. The only sound is a bicycle wheel ticking on a gravel path.','Sisi A bermula dengan hon feri dan berakhir dengan dentingan sudu di kopitiam. Di sisi B, hiruk-pikuk bandar hilang. Hanya kedengaran detik roda basikal di atas kerikil.'),
      t('Students recorded the tape with one borrowed microphone. A pair of headphones and a cassette player are on loan at the studio desk every Friday afternoon.','Pelajar merakam pita ini dengan satu mikrofon pinjaman. Fon kepala dan pemain kaset boleh dipinjam di kaunter studio setiap petang Jumaat.')],
    [2,'Hanif Teh',t('A doubles final in three acts','Tiga set penentu juara beregu'),
      t('Kolej Jati came back from a game down to lift the intercollege cup.','Kolej Jati bangkit selepas tewas set pertama untuk menjulang piala antara kolej.'),
      t('The opening game was over in eleven minutes. Down 14–21, Jati switched to short serves and forced the champions to the net. A diving return levelled the match at 22–20.','Set pertama tamat dalam sebelas minit. Selepas tewas 14–21, Jati beralih kepada servis pendek untuk memaksa juara bertahan ke jaring. Satu aksi menyambut sambil menjunam menyamakan kedudukan dengan kemenangan 22–20.'),
      t('At 19–19 in the decider, two patient rallies made the difference. Jati took the title for the first time in four years.','Ketika kedudukan terikat 19–19 pada set penentuan, kesabaran dalam dua rali terakhir membawa kemenangan. Jati kembali bergelar juara selepas empat tahun.')],
    [1,'Esha Tan',t('Breakfast before the first lecture','Sarapan sebelum kuliah pertama'),
      t('At the back gate, a little stall measures mornings in banana leaves.','Di pintu belakang kampus, sehelai demi sehelai daun pisang dibentangkan sebelum fajar.'),
      t('By seven, the first forty packets of nasi lemak are lined up in a red basket. The rice goes in warm so the leaves release their scent on the walk to class.','Menjelang pukul tujuh, empat puluh bungkus nasi lemak tersusun dalam bakul merah. Nasi dibungkus ketika masih panas supaya haruman daun terbit sepanjang perjalanan ke kelas.'),
      t('The queue doubles when the first shuttle arrives. Regulars know to ask for the fried tempeh before it disappears.','Barisan menjadi dua kali ganda panjang apabila bas pertama tiba. Pelanggan tetap tahu mereka perlu meminta tempe goreng sebelum habis.')],
    [2,'Ray Khoo',t('A slower lap of the lake','Santai mengelilingi tasik'),
      t('The running club introduces an easy Sunday circuit for beginners.','Kelab larian memperkenalkan laluan santai untuk pemula pada setiap Ahad.'),
      t('The new group starts at the red bridge at 7.30 am. A volunteer walks at the back so that the last person always has company.','Kumpulan baharu ini bertolak dari jambatan merah pada pukul 7.30 pagi. Seorang sukarelawan berjalan di belakang supaya peserta terakhir sentiasa berteman.'),
      t('Each loop is two kilometres. Most members do one before meeting the faster group for breakfast under the rain trees.','Satu pusingan sejauh dua kilometer. Kebanyakan ahli melengkapkan satu pusingan sebelum bersarapan bersama kumpulan yang lebih pantas di bawah pokok hujan-hujan.')]
  ];
  const bookmark = print('20 22','<path d="M3 2H17V20L10 15L3 20Z" fill="none" stroke="currentColor" stroke-width="2"/>');
  const cards = stories.map(([s,author,headline,deck,...copy],i)=>`<article data-topic="${s}">
    <button class="story" data-read="${i}"><span class="ink">${newsprint(i)}</span><span class="rubric">${sections[s]} &nbsp; / &nbsp; ${author}</span><strong>${headline}</strong><span class="deck">${deck}</span></button>
    <button class="save" data-save="${i}" aria-pressed="false" aria-label="${t('Reading list','Senarai bacaan')} · ${headline}">${bookmark}</button>
    <template>${copy.map(x=>`<p>${x}</p>`).join('')}</template></article>`).join('');
  const body = `<header><div class="folio"><span>${t('Independent student press','Akhbar bebas mahasiswa')}</span><span>${t('Issue 18  /  12 June 2027','Edisi 18  /  12 Jun 2027')}</span></div><h1>${t('Lembar Weekly','Lembar Mingguan')}<span>.</span></h1></header>
    <nav aria-label="${t('Sections','Ruangan')}">${[t('Front page','Muka depan'),...sections].map((s,i)=>`<button data-section="${i?i-1:'all'}" aria-pressed="${!i}">${s}</button>`).join('')}
    <button data-section="saved" aria-pressed="false">${bookmark}${t('Reading list','Senarai bacaan')} <b id="savedCount" aria-live="polite">0</b></button></nav>
    <main>${cards}<p id="empty" hidden>${t('Tap the bookmark on a story to keep it here while this page is open.','Tekan penanda buku pada artikel untuk menyimpannya di sini sepanjang sesi ini.')}</p></main>
    <footer>Lembar &nbsp; / &nbsp; ${t('Kampus Tanjung · Penang','Kampus Tanjung · Pulau Pinang')}<br>${t('Your reading list lasts until you reload this page.','Senarai bacaan dikosongkan apabila halaman dimuat semula.')}</footer>
    <dialog id="reader" aria-labelledby="storyTitle"><div class="readerBar"><button id="readerSave" aria-pressed="false">${bookmark}${t('Reading list','Senarai bacaan')}</button><button id="readerClose">${t('Close','Tutup')} ×</button></div>
    <div id="paper"><span class="rubric"></span><h2 id="storyTitle"></h2><div class="intro"></div><div id="picture"></div><div id="copy"></div></div></dialog>`;
  const css = `body{background:#fbf7ed;color:#232322;font-family:Georgia,'Times New Roman',serif;width:min(94%,1200px);margin:auto}
    button{border:0;background:transparent;padding:0}header{padding-top:18px;text-align:center}.folio,nav,.readerBar{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;justify-content:space-between}
    .folio,.rubric,nav,.readerBar,footer{font:700 12px/1.4 system-ui,sans-serif}.folio,.rubric{letter-spacing:.09em;text-transform:uppercase}.folio{padding:8px 0;border-block:1px solid;text-align:left}
    h1{font-size:clamp(30px,9.5vw,126px);line-height:1;letter-spacing:-.085em;padding:10px 0 20px}h1 span,.rubric{color:#b5331a}
    nav{justify-content:flex-start;border-top:4px solid;border-bottom:2px solid;font-size:14px;padding:6px 0;margin-bottom:22px}nav button,.readerBar button{display:inline-flex;align-items:center;gap:6px;padding:7px 4px}
    nav button:last-child{margin-left:auto}nav button[aria-pressed=true],nav button:hover,.readerBar button:hover{color:#af2b13;text-decoration:underline;text-underline-offset:5px}
    nav b{display:inline-grid;place-items:center;border-radius:50%;width:23px;height:23px;background:#222;color:white}
    button svg:not(.ink svg){width:16px}[aria-pressed=true] svg path{fill:currentColor}
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:28px 24px}article{position:relative;border-bottom:1px solid #aaa395;padding-bottom:22px}
    .story{text-align:left;width:100%;display:block}.ink{display:block;position:relative;overflow:hidden}.ink svg{width:100%;transition:transform .35s}.ink:after{content:'';position:absolute;inset:0;background:radial-gradient(#140a0150 .55px,transparent .85px) 0 0/3px 3px}
    .story:hover .ink svg{transform:scale(1.035)}.story:hover strong{color:#ab2b13}.save{position:absolute;top:10px;right:10px;background:#fbf7ed;padding:10px 12px;box-shadow:1px 1px 0 #272320}.save[aria-pressed=true],.save:hover,#readerSave[aria-pressed=true]{color:#ac2d17}
    .rubric{display:block;margin:16px 0 8px}.story strong,h2{display:block;font-size:clamp(26px,2.5vw,38px);line-height:1.05;letter-spacing:-.04em}.deck,.intro{display:block;font-size:18px;margin-top:12px;line-height:1.4;color:#544c44}
    article.lead{grid-column:span 2}.lead strong{font-size:clamp(36px,4.8vw,76px)}#empty{grid-column:1/-1;padding:56px 12px;text-align:center;font-size:22px}
    footer{margin:42px 0 18px;padding:16px 0;border-top:4px double;font-weight:500}
    dialog{background:#fbf7ed;color:inherit;width:min(94%,780px);max-height:90dvh;border:0;padding:0}dialog::backdrop{background:#1c1b19b8}
    .readerBar{position:sticky;top:0;border-bottom:1px solid;background:#fbf7ed;padding:10px 5%;font-size:14px}#paper{padding:1% 6% 6%}h2{font-size:clamp(34px,5vw,57px)}.intro{font-style:italic;font-size:21px}#picture{margin:24px 0}#copy p{margin:1em 0;font-size:clamp(18px,2vw,21px);line-height:1.6}#copy p:first-letter{font-weight:bold}
    @media(max-width:850px){main{grid-template-columns:1fr 1fr}nav{gap:6px}.folio{font-size:10px}}
    @media(max-width:550px){main{display:block}article{margin-bottom:24px}nav button:last-child{margin-left:0}.folio{justify-content:center}.readerBar{padding:8px 3%;gap:4px}} `;
  const script = `const $ = selector => document.querySelector(selector);
    const cards = Array.from(document.querySelectorAll('article'));
    const saved = new Set();
    const reader = $('#reader');
    let section = 'all', current = 0;
    function update(){
      let visible = 0;
      cards.forEach((card,i)=>{
        card.hidden = !(section === 'all' || section === card.dataset.topic || (section === 'saved' && saved.has(i)));
        card.classList.toggle('lead', !card.hidden && visible++ === 0);
        card.querySelector('.save').setAttribute('aria-pressed', saved.has(i));
      });
      $('#empty').hidden = visible > 0;
      $('#savedCount').textContent = saved.size;
      $('#readerSave').setAttribute('aria-pressed',saved.has(current));
      document.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.section===section));
    }
    function toggle(i){
      if (saved.has(i)) saved.delete(i); else saved.add(i);
      update();
    }
    document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{ section=b.dataset.section; update(); });
    cards.forEach((card,i)=>{
      card.querySelector('.save').onclick=()=>toggle(i);
      card.querySelector('.story').onclick=()=>{
        current = i;
        $('#paper .rubric').textContent=card.querySelector('.rubric').textContent;
        $('#storyTitle').textContent=card.querySelector('strong').textContent;
        $('.intro').textContent=card.querySelector('.deck').textContent;
        $('#picture').replaceChildren(card.querySelector('svg').cloneNode(true));
        $('#copy').replaceChildren(card.querySelector('template').content.cloneNode(true));
        update();
        reader.showModal();
        reader.scrollTop=0;
      };
    });
    $('#readerSave').onclick=()=>toggle(current);
    $('#readerClose').onclick=()=>reader.close();
    update();`;
  return { title, body, css, script };
}

function exhibitionArt(i) {
  const art = [
    `<rect width="400" height="480" fill="#ff693f"/><circle cx="238" cy="184" r="137" fill="#ffce81"/>
    <path d="M-10 237L74 173 167 230Q235 135 408 166V480H0Z" fill="#633aa3"/>
    <path d="M-10 223Q157 204 234 246T410 188V480H0Z" fill="#191340"/>
    ${repeat(22,n=>`<path d="M${226+Math.cos(n*3)*29} ${236+n*8}h${95-n*3}m-118 0h${n+16}" fill="none" stroke="${n%3?'#ff774b':'#fff4b7'}" stroke-width="4"/>`)}
    ${repeat(13,n=>`<g transform="translate(53 428) rotate(${n*12-91})"><path d="M0 0Q-37-99 0 -${126+(n%4)*24}Q29-66 0 0" fill="${n%3?'#67bcb4':'#f4abc1'}"/><path d="M0 0V-${105+(n%4)*24}" stroke="#241834" stroke-width="2"/></g>`)}
    <path d="M-20 391Q77 325 213 458L416 399V480H0Z" fill="#261846"/>`,
    `<rect width="400" height="480" fill="#226b64"/>${repeat(30,n=>`<g transform="translate(${n%5*80+40} ${Math.floor(n/5)*80+40}) rotate(${n%3*45})"><rect width="54" height="54" x="-27" y="-27" fill="#f0c266" transform="rotate(45)"/>${repeat(4,m=>`<path transform="rotate(${m*90})" d="M0 0Q-21-19 0-36Q21-19 0 0" fill="${n%2?'#b33747':'#183b42'}"/>`)}<circle r="7" fill="#ffe9bd"/></g>`)}`,
    `<rect width="400" height="480" fill="#e3e2cd"/>${repeat(21,n=>`<g transform="translate(${n%3*143-12} ${Math.floor(n/3)*78-16})"><path d="M0 71V33Q0-6 50 0H130V71Z" fill="${n===7?'#ef513d':n%3?'#344dca':'#85abba'}"/><path d="M10 69V32Q15 5 45 10V69Z" fill="#122133"/>${repeat(4,k=>`<path d="M${57+16*k} 69V12" stroke="#e3e2cd" stroke-width="6"/>`)}</g>`)}`,
    `<rect width="400" height="480" fill="#ffc4c8"/><circle cx="116" cy="140" r="137" fill="#f03038"/><ellipse cx="182" cy="343" rx="206" ry="83" fill="#63245d"/>
    ${[85,204,307].map((x,n)=>`<g transform="translate(${x} ${248+n%2*81}) rotate(${n*40-38})"><path d="M-49 78Q-112-35-8-105Q75-108 86 16T-49 78" fill="#f8bb22"/><path d="M0-93Q-41-174-100-170Q-88-106 0-93M0-93Q2-207 99-174Q79-111 0-93" fill="#106254"/><ellipse cx="-10" cy="-10" rx="40" ry="68" fill="#f85525"/>${repeat(12,k=>`<circle cx="${Math.cos(k*2)*18}" cy="${k*8-54}" r="5" fill="#452041"/>`)}</g>`).join('')}`,
    `<rect width="400" height="480" fill="#30243f"/><circle cx="148" cy="140" r="90" fill="#d6f670"/>${repeat(44,n=>`<path d="M-5 ${260+n*6}Q106 ${85+n*8} 221 ${210+n*6}T450 ${165+n*9}" fill="none" stroke="${n%4?'#a690f2':'#ddffbc'}" stroke-width="3"/>`)}`,
    `<rect width="400" height="480" fill="#eeceae"/>${repeat(12,n=>`<g transform="translate(200 240) rotate(${n*30})"><ellipse cx="0" cy="-112" rx="47" ry="132" fill="${n%2?'#d2482d':'#27376a'}"/><ellipse cx="0" cy="-122" rx="18" ry="76" fill="#eeceae"/></g>`)}<circle cx="200" cy="240" r="82" fill="#22171c"/>${repeat(15,n=>`<circle cx="${200+Math.sin(n*.419)*54}" cy="${240+Math.cos(n*.419)*54}" r="10" fill="#f89e59"/>`)}`
  ];
  return print('400 480',art[i]);
}

export function gallery(t) {
  const title = t('After Rain','Selepas Hujan');
  const works = [
    [t('Last ferry','Feri terakhir'),'Li Shan',t('Screen print','Cetakan sutera saring'),'52 × 62',
    t('A crossing at dusk, seen through the leaves beside the jetty. Shan printed the reflection first and built the shoreline around it.','Pelayaran waktu senja dari celah dedaun di jeti. Shan mencetak bayangan di air dahulu sebelum membentuk garis pantai di sekelilingnya.')],
    [t('A borrowed loom','Alat tenun pinjaman'),'Anis Suri',t('Woodcut','Potongan kayu'),'30 × 36',
    t('Four petals turn inside a square. Every third turn slips out of rhythm, a memory of learning to weave with her grandmother.','Empat kelopak berputar di dalam petak. Setiap putaran ketiga tersasar daripada rentak, kenangan belajar menenun bersama neneknya.')],
    [t('The only light on','Hanya satu lampu'),'Dinesh Ram',t('Risograph','Risograf'),'25 × 30',
    t('A single red window marks the print room on a late walk back to college. Three layers of blue describe the sleeping block.','Satu tingkap merah menandakan bilik cetak dalam perjalanan pulang lewat malam ke kolej. Tiga lapisan biru menggambarkan blok yang lena.')],
    [t('Sunday fruit','Buah hari Ahad'),'Nur Iman',t('Paper collage','Kolaj kertas'),'40 × 48',
    t('Market colours cut from discarded packaging. The dark seeds are the tiny circles left in a hole punch.','Warna pasar digunting daripada bungkusan terbuang. Biji gelap itu bulatan kecil yang terkumpul dalam penebuk kertas.')],
    [t('Spring tide','Air pasang besar'),'Theo Eng',t('Ink on paper','Dakwat atas kertas'),'50 × 60',
    t('Forty-four lines follow the moon into the water. Eng drew one for every night spent away from his home in Miri.','Empat puluh empat garis mengikut bulan ke dalam air. Eng melukis satu garis setiap malam berjauhan dari rumahnya di Miri.')],
    [t('The turning fan','Kipas berputar'),'Maryam Lo',t('Linocut','Potongan lino'),'35 × 42',
    t('A ceiling fan in a coffee shop becomes a flower. The same curved block makes all twelve blades.','Kipas siling di kedai kopi menjadi sekuntum bunga. Satu blok melengkung membentuk kesemua dua belas bilah.')]
  ];
  const body = `<header><b><i>✳</i> RUAS</b><span>${t('School of Art','Pusat Pengajian Seni')} &nbsp; / &nbsp; 2027</span><button id="about">${t('Visit','Lawatan')} ↗</button></header>
    <main><div class="heading"><small>${t('Graduate print exhibition','Pameran seni cetak graduan')} &nbsp; 06</small><h1>${title}</h1></div>
    <button id="enlarge" aria-label="${t('Enlarge artwork','Besarkan karya')}"><span id="canvas"></span><span class="plus">↗</span></button>
    <section aria-live="polite"><small><b id="artNumber">01</b> / 06</small><h2 id="artTitle"></h2><p id="artist"></p><p id="statement"></p><div class="arrows"><button id="prevArt" aria-label="${t('Previous work','Karya sebelumnya')}">←</button><button id="nextArt" aria-label="${t('Next work','Karya seterusnya')}">→</button></div></section></main>
    <nav aria-label="${t('Select an artwork','Pilih karya')}">${works.map(([name,artist,medium,size,note],i)=>`<button data-art="${i}" aria-label="${name}"><span>${exhibitionArt(i)}</span><span>0${i+1} &nbsp; ${name}</span><template><b>${name}</b><i>${artist} · ${medium} · ${size} cm</i><p>${note}</p></template></button>`).join('')}</nav>
    <footer>RUAS &nbsp; / &nbsp; ${t('Studio 6, Kota Kinabalu · 4–23 May 2027','Studio 6, Kota Kinabalu · 4–23 Mei 2027')}</footer>
    <dialog id="viewer" aria-labelledby="caption"><div><span id="caption"></span><button id="shut">${t('Close','Tutup')} ×</button></div><figure></figure></dialog>
    <dialog id="visit" aria-labelledby="visitTitle"><div><b id="visitTitle">RUAS 06</b><button id="dismiss">${t('Close','Tutup')} ×</button></div><h2>${t('Open studio','Studio terbuka')}</h2><p>${t('4–23 May 2027 · Tuesday to Sunday, 10 am–5 pm. Admission is free.','4–23 Mei 2027 · Selasa hingga Ahad, 10 pagi–5 petang. Masuk percuma.')}</p><p>${t('Studio 6 is on the ground floor of the arts block at Kampus Teluk, Kota Kinabalu. Follow the purple signs from the north gate. Step-free entry via the courtyard.','Studio 6 di tingkat bawah blok seni Kampus Teluk, Kota Kinabalu. Ikut papan tanda ungu dari pintu utara. Laluan tanpa tangga melalui laman dalam.')}</p></dialog>`;
  const css = `body{background:#17141c;color:#f6f3e9;padding:0 5%;max-width:1490px;margin:auto;--lilac:#c3adff}
    button{background:none;border:0;padding:0;color:inherit}header,footer,dialog div{display:flex;align-items:center;justify-content:space-between;gap:14px}
    header{padding:19px 0;border-bottom:1px solid #58525c}header b{letter-spacing:.14em;font-size:22px}header i{font:31px/1 serif;color:var(--lilac);vertical-align:middle}header button,dialog button{border:1px solid #a8a1ad;border-radius:40px;padding:8px 19px}button:hover{color:var(--lilac)}
    main{display:grid;grid-template-columns:1fr 1fr;gap:26px 5%;margin:34px 0 46px;align-items:center}.heading{align-self:end}small,footer,header span,#artist{font:13px/1.6 ui-monospace,monospace}small{color:var(--lilac);letter-spacing:.08em;text-transform:uppercase}
    h1{font:italic 400 clamp(64px,9vw,137px)/.9 Georgia,serif;letter-spacing:-.068em;margin:22px 0}
    #enlarge{grid-area:1 / 2 / 3 / 3;background:#302936;position:relative;padding:clamp(17px,3.2vw,52px);cursor:zoom-in}#canvas{display:block;width:min(100%,430px);margin:auto;background:#ede7d5;padding:2.7%;box-shadow:0 13px 28px #10081799}svg{width:100%}
    .plus{position:absolute;bottom:10px;right:10px;width:44px;height:44px;font-size:25px;background:#17141c;border-radius:50%;color:var(--lilac)}
    section{align-self:start;border-top:1px solid #58525c;padding-top:22px}section b{font-size:19px}h2{font-size:clamp(26px,3vw,42px);line-height:1.12;letter-spacing:-.04em;margin:11px 0}#artist{color:var(--lilac)}#statement{max-width:43ch;margin:18px 0 24px;color:#ded9e5;font-size:17px;line-height:1.6}
    .arrows{display:flex;gap:10px}.arrows button{border:1px solid var(--lilac);border-radius:50%;width:56px;height:56px;font-size:27px}.arrows button:hover,#nextArt{background:var(--lilac);color:#17141c}#nextArt:hover{background:white}
    nav{display:grid;grid-template-columns:repeat(6,1fr);gap:16px}nav button{text-align:left;align-self:start;border-top:2px solid #58525c;padding-top:12px;font-size:13px;line-height:1.3}nav button[aria-pressed=true]{color:var(--lilac);border-color:currentColor}nav svg{margin-bottom:10px}
    footer{border-top:1px solid #58525c;margin-top:38px;padding:20px 0 34px;color:#c8c2cc}
    dialog{background:#25212c;border:0;color:inherit;padding:20px;width:min(94%,580px)}dialog::backdrop{background:#0a0910ed}dialog div{margin-bottom:17px}dialog p{margin-top:16px}#viewer{width:min(96%,800px);background:#17141c}#viewer svg{height:72dvh}dialog button{flex-shrink:0}
    @media(max-width:740px){main{display:flex;flex-direction:column;align-items:stretch;gap:18px;margin:25px 0}.heading,section{align-self:stretch}h1{font-size:clamp(48px,14vw,98px);margin:10px 0}nav{grid-template-columns:repeat(3,1fr);gap:18px 10px}header span{display:none}#canvas{max-width:330px}}
    @media(max-width:400px){nav{grid-template-columns:1fr 1fr}#viewer{padding:9px}dialog button{padding:8px 12px}}`;
  const script = `const byId=id=>document.getElementById(id);
    const pieces=Array.from(document.querySelectorAll('[data-art]'));
    const viewer=byId('viewer'), visit=byId('visit');
    let index=0;
    function choose(n){
      index=(n+pieces.length)%pieces.length;
      const work=pieces[index], data=work.querySelector('template').content;
      pieces.forEach((button,i)=>button.setAttribute('aria-pressed',index===i));
      byId('artNumber').textContent='0'+(index+1);
      byId('artTitle').textContent=data.querySelector('b').textContent;
      byId('artist').textContent=data.querySelector('i').textContent;
      byId('statement').textContent=data.querySelector('p').textContent;
      byId('canvas').replaceChildren(work.querySelector('svg').cloneNode(true));
      byId('caption').textContent=byId('artTitle').textContent+' · 0'+(index+1);
      viewer.querySelector('figure').replaceChildren(work.querySelector('svg').cloneNode(true));
    }
    pieces.forEach((button,i)=>button.onclick=()=>{choose(i);document.querySelector('main').scrollIntoView();});
    byId('prevArt').onclick=()=>choose(index-1);
    byId('nextArt').onclick=()=>choose(index+1);
    byId('enlarge').onclick=()=>viewer.showModal();
    byId('shut').onclick=()=>viewer.close();
    byId('about').onclick=()=>visit.showModal();
    byId('dismiss').onclick=()=>visit.close();
    document.addEventListener('keydown',e=>{
      if(visit.open || e.altKey || e.ctrlKey || e.metaKey) return;
      if(e.key==='ArrowLeft')choose(index-1);
      if(e.key==='ArrowRight')choose(index+1);
    });
    choose(0);`;
  return { title, body, css, script };
}

function riverScene(){
  return print('520 350',`<rect width="520" height="350" fill="#bce7ea"/>
  <circle cx="361" cy="97" r="69" fill="#ffd455"/><path fill="#fffdf3" d="M48 68Q50 49 76 49C81 6 147 10 152 48Q185 45 186 68ZM315 95Q319 74 349 77C358 45 406 48 413 72Q440 69 449 95Z"/>
  <path d="M0 167Q91 73 207 151T426 134L520 105V350H0Z" fill="#59b28b"/>
  <path d="M0 203Q130 137 284 181T520 155V350H0Z" fill="#116852"/>
  <path d="M19 183Q399 160 246 206Q147 239 260 252T520 300V350H0V259Q29 225 159 202T19 183Z" fill="#45b4db"/>
  <path d="M96 236h53m-36-7h33m10 59h79m-104-6h58m62 34h81" fill="none" stroke="#f8fbd9" stroke-width="5" stroke-linecap="round"/>
  <path d="M0 350V224Q136 258 176 350ZM520 350H316Q347 260 520 209Z" fill="#b3d753"/>
  <g fill="#133c36">${[32,88,483].map((x,n)=>`<g transform="translate(${x} ${n%2?88:55})"><ellipse rx="35" ry="72" cy="36"/><rect y="60" width="10" height="86" rx="5"/><path d="M-18 49L4 67L19 18" stroke="#6ab883" stroke-width="4" fill="none"/></g>`).join('')}</g>
  <g transform="translate(349 137) rotate(-8)">
    <path d="M-14 88L-32 161M13 87L39 161" stroke="#133c36" stroke-width="24" stroke-linecap="round"/>
    <path d="M-33 104L-27 37Q0 12 27 35L34 104Z" fill="#ff8145"/>
    <path d="M-22 49L-60 78L-86 53M23 47L55 76L82 49" fill="none" stroke="#a34b26" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cy="8" r="23" fill="#a34b26"/><path d="M-35 5H34Q30-3 19-3Q19-24-6-21Q-26-19-23-3Z" fill="#ffe15d"/>
    <path d="M-19 1Q-23 26-5 30L-23 30L-31 17L-28 3ZM-8 14Q-4 21 5 15" fill="#173c35" stroke="#173c35" stroke-width="2"/><circle cx="9" cy="7" r="2"/>
    <path d="M-85 53V12M-85 38Q-118 33-113 13Q-91 13-85 38M-85 30Q-84 7-60 5Q-60 30-85 30" fill="#195945" stroke="#195945" stroke-width="4"/>
    <path d="M-103 38H-69L-75 57H-98Z" fill="#fff7db"/>
  </g>
  ${[20,51,86,441,484].map((x,n)=>`<g transform="translate(${x} ${284+n%3*18})"><path d="M0 0V73" stroke="#17573e" stroke-width="4"/>${repeat(6,j=>`<ellipse rx="7" ry="13" cy="-9" transform="rotate(${j*60})" fill="#fffcde"/>`)}<circle r="7" fill="#f98139"/></g>`).join('')}`);
}

export function volunteer(t) {
  const title=t('Sama · Campus volunteers','Sama · Sukarelawan kampus');
  const causes={river:t('River care','Jaga sungai'), food:t('Food aid','Bantuan makanan'), learning:t('Education','Pendidikan')};
  const days=[t('Sat 10 Jul','Sabtu 10 Jul'),t('Sun 11 Jul','Ahad 11 Jul'),t('Sat 17 Jul','Sabtu 17 Jul')];
  const shifts=[
    ['river',0,8,10,t('Plant a riverside garden','Tanam kebun tebing sungai'),t('East footbridge','Jambatan pejalan kaki timur'),t('Help the ecology club plant native shrubs along the path. Gloves provided. Bring a hat.','Bantu kelab ekologi menanam pokok renek tempatan di tepi laluan. Sarung tangan disediakan. Bawa topi.')],
    ['food',0,9,12,t('Pack pantry boxes','Bungkus bekalan dapur'),t('Seri hall, ground floor','Dewan Seri, tingkat bawah'),t('Sort dry goods by date and pack family food boxes. Seated roles available.','Susun makanan kering mengikut tarikh dan bungkus bekalan untuk keluarga. Ada tugas yang boleh dibuat sambil duduk.')],
    ['learning',0,14,16,t('Read together','Baca bersama'),t('Taman Bayu library','Perpustakaan Taman Bayu'),t('Read picture books in Malay or English with the library team. Choose a book at the welcome desk.','Baca buku bergambar dalam bahasa Melayu atau Inggeris bersama petugas perpustakaan. Pilih buku di kaunter sambutan.')],
    ['food',1,8,10,t('Rescue market produce','Selamatkan hasil pasar'),t('Pasar Bayu, Gate B','Pasar Bayu, Pintu B'),t('Collect surplus fruit with the campus pantry team. Bring a reusable bag and wear closed shoes.','Kutip lebihan buah bersama pasukan bank makanan kampus. Bawa beg guna semula dan pakai kasut bertutup.')],
    ['river',1,9,11,t('Map shade along the trail','Peta teduhan denai'),t('North jetty','Jeti utara'),t('Walk the paved loop in pairs. Mark trees and shaded benches on a printed map.','Berjalan berpasangan di laluan berturap. Tandakan pokok dan bangku teduh pada peta bercetak.')],
    ['learning',2,10,13,t('Build a science corner','Bina sudut sains'),t('Balai Bayu, Studio 2','Balai Bayu, Studio 2'),t('Make cardboard models of the solar system for a community display. Materials and instructions provided.','Bina model sistem suria daripada kadbod untuk pameran komuniti. Bahan dan panduan disediakan.')]
  ];
  const times=shifts.map(([,d,s,e])=>days[d]+' · '+String(s).padStart(2,'0')+':00–'+String(e).padStart(2,'0')+':00');
  const add=t('Add shift','Tambah syif'), remove=t('Remove','Buang');
  const body=`<header><strong>✽ sama</strong><button id="jumpPlan">${t('My plan','Pelan saya')} <b id="count">0</b></button></header>
    <main><section class="hero"><div><small>${t('Kampus Bayu • Kuching • July 2027','Kampus Bayu • Kuching • Julai 2027')}</small>
    <h1>${t('A weekend for good.','Hujung minggu berbakti.')}</h1><p>${t('Lend a hand around campus. Pick a shift that fits between classes and home.','Hulurkan bantuan di sekitar kampus. Pilih syif yang sesuai dengan jadual kelas dan waktu bersama keluarga.')}</p>
    <button id="browse">${t('Explore shifts','Teroka syif')} ↓</button></div>${riverScene()}</section>
    <div id="directory"><div><h2>${t('Open opportunities','Peluang sukarelawan')}</h2>
    <div class="filters"><label>${t('Cause','Bidang')}<select id="cause"><option value="">${t('All causes','Semua bidang')}</option>${Object.entries(causes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
    <label>${t('Date','Tarikh')}<select id="day"><option value="">${t('All dates','Semua tarikh')}</option>${days.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select></label>
    <button id="reset">${t('Clear filters','Kosongkan penapis')}</button></div>
    <p id="none" hidden>${t('No shifts match. Try another date or clear filters.','Tiada syif yang sepadan. Cuba tarikh lain atau kosongkan penapis.')}</p>
    ${shifts.map(([cause,,s,e,name,place,info],i)=>`<article data-cause="${cause}"><div class="when"><span>${causes[cause]}</span><b>${times[i]}</b></div>
      <h3>${name}</h3><strong>⌖ ${place}</strong><p>${info}</p><div class="action"><span>${e-s} ${t('hours','jam')}</span><button data-join="${i}" aria-pressed="false">${add} ＋</button></div></article>`).join('')}</div>
    <aside id="plan" tabindex="-1"><h2>${t('My weekend plan','Pelan hujung minggu')}</h2><div class="total" aria-live="polite"><b id="hours">0</b> ${t('volunteer hours','jam khidmat')}</div>
    <p id="start">${t('Add your first shift to see the meeting point and schedule here.','Tambah syif pertama untuk melihat tempat berkumpul dan jadual di sini.')}</p>
    <ul>${shifts.map(([,,,,name,place],i)=>`<li hidden><b>${name}</b><br>${times[i]}<br>${place}<br><button data-remove="${i}" aria-label="${remove} · ${name}">${remove} ×</button></li>`).join('')}</ul>
    <p class="note">${t('This plan only lasts until you reload the page. No booking is sent. Confirm your place at the volunteer desk in Dewan Seri.','Pelan ini kekal sehingga halaman dimuat semula. Tiada tempahan dihantar. Sahkan penyertaan di kaunter sukarelawan Dewan Seri.')}</p><button id="return">${t('Find a shift','Cari syif')} ↑</button></aside></div></main>
    <footer>✽ sama &nbsp; / &nbsp; ${t('Student volunteer collective · Kampus Bayu','Kolektif sukarelawan pelajar · Kampus Bayu')}</footer>`;
  const css=`body{background:#fffdf6;color:#103f35;width:min(92%,1210px);margin:auto;--green:#104f41;font-family:'Avenir Next',system-ui,sans-serif}
    header,.action,.when,.filters{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}header{padding:19px 0}header strong{font-weight:900;font-size:32px;letter-spacing:-.07em}
    button,select{background:var(--green);color:white;font-weight:700;border:none;border-radius:40px;padding:12px 22px;font-size:15px}button:hover:enabled{background:#286d55}#jumpPlan{background:#d9eead;color:#123b30}#jumpPlan b{padding:2px 7px;background:white;border-radius:30px;margin-left:6px}
    .hero{display:grid;grid-template-columns:1fr 1fr;background:#bce7ea;align-items:center;border-radius:32px;overflow:hidden}.hero div{padding:clamp(25px,4vw,64px) 5% clamp(25px,4vw,64px) 9%}.hero svg{width:100%;align-self:end}
    small{font-weight:750;text-transform:uppercase;letter-spacing:.08em}h1{font-size:clamp(40px,5.65vw,70px);line-height:.99;letter-spacing:-.065em;margin:18px 0}.hero p{font-size:18px;max-width:40ch;margin-bottom:21px}
    #directory{display:grid;grid-template-columns:1.9fr 1fr;gap:4%;align-items:start;padding-top:46px}h2{font-size:clamp(25px,3vw,35px);letter-spacing:-.05em;line-height:1.1}h3{font-size:clamp(22px,2.3vw,28px);letter-spacing:-.04em;margin:16px 0 4px;line-height:1.15}
    .filters{align-items:end;justify-content:flex-start;margin:24px 0}label{font-size:13px;font-weight:bold;flex:1 1 160px}select{display:block;width:100%;border:1px solid #95b7a5;background:white;color:inherit;margin-top:5px;padding:12px 16px}
    #reset,li button{color:inherit;background:none;padding:10px 6px;text-decoration:underline;text-underline-offset:4px}
    article,aside{background:white;border-radius:24px;padding:clamp(17px,2.6vw,34px);border:1px solid #ceded2;margin-bottom:16px}.when,article strong{font-size:14px}.when span{background:#d2eef6;border-radius:40px;font-weight:750;padding:5px 13px}[data-cause=food] .when span{background:#ffe2a7}[data-cause=learning] .when span{background:#f8d6c9}
    article p,aside p{color:#365f50;margin:12px 0 18px}.action span{font-weight:700}button:disabled{background:#f6e8de;color:#884026;cursor:default}button[aria-pressed=true]{background:#dbf0b9;color:#104f41}
    aside{background:#ebf4d9;border:0;position:sticky;top:14px;max-height:95dvh;overflow:auto}.total{border-bottom:1px solid #a7c499;padding:16px 0}.total b{font-size:48px;line-height:1;letter-spacing:-.05em}li{list-style:none;margin-top:14px;padding-bottom:6px;border-bottom:1px solid #a7c499}li button{padding-left:0}.note,footer{font-size:14px}footer{padding:24px 0;border-top:1px solid #d2ddcf;margin-top:28px}
    @media(max-width:800px){.hero,#directory{display:block}.hero div{padding:26px 7% 0}.hero svg{max-width:460px;margin:auto}.hero{background:linear-gradient(#bce7ea 76%,#bce7ea)}.hero h1{font-size:clamp(38px,10vw,62px)}aside{position:static;max-height:none}.filters{gap:12px}header strong{font-size:25px}#jumpPlan{padding:10px 12px}#directory{padding-top:30px}.hero p{font-size:16px}}
    @media(min-width:801px) and (max-width:1000px){#directory{grid-template-columns:1.6fr 1fr;gap:20px}}`;
  const script=`const get=id=>document.getElementById(id);
    const shifts=${JSON.stringify(shifts.map(([c,d,start,end])=>({c,d,start,end})))};
    const selected=new Set(), rows=Array.from(document.querySelectorAll('article'));
    const plan=Array.from(document.querySelectorAll('#plan li'));
    function overlaps(a,b){return a.d===b.d && a.start<b.end && b.start<a.end;}
    function update(){
      const booked=Array.from(selected,i=>shifts[i]);
      get('hours').textContent=booked.reduce((sum,a)=>sum+a.end-a.start,0);
      get('count').textContent=selected.size;
      get('start').hidden=selected.size>0;
      rows.forEach((row,i)=>{
        const shift=shifts[i], chosen=selected.has(i), b=row.querySelector('button');
        row.hidden=Boolean((get('cause').value && get('cause').value!==shift.c)||(get('day').value && Number(get('day').value)!==shift.d));
        plan[i].hidden=!chosen;
        b.disabled=!chosen && booked.some(other=>overlaps(shift,other));
        b.setAttribute('aria-pressed',chosen);
        b.textContent=chosen?'${t('Added · Undo','Ditambah · Batal')}':b.disabled?'${t('Time conflict','Masa bertindih')}':'${add} ＋';
      });
      get('none').hidden=rows.some(r=>!r.hidden);
    }
    rows.forEach((row,i)=>{
      row.querySelector('button').onclick=()=>{if(selected.has(i))selected.delete(i);else selected.add(i);update();};
      plan[i].querySelector('button').onclick=()=>{selected.delete(i);update();get('plan').focus({preventScroll:true});};
    });
    get('cause').onchange=get('day').onchange=update;
    get('reset').onclick=()=>{get('cause').value='';get('day').value='';update();};
    get('browse').onclick=get('return').onclick=()=>{get('directory').scrollIntoView();get('cause').focus({preventScroll:true});};
    get('jumpPlan').onclick=()=>{get('plan').scrollIntoView();get('plan').focus({preventScroll:true});};
    update();`;
  return {title,body,css,script};
}
