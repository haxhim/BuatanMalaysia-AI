// Book, author and shelf names are fictional. Proposals only live in the current page.
export function swap(t) {
  const genres = [t("Mystery", "Misteri"), t("Comics", "Komik"), t("Fantasy", "Fantasi"), t("Science", "Sains")];
  const conditions = [t("Like new", "Seperti baharu"), t("Gently read", "Masih elok")];
  const books = [
    [t("The Last Monorail","Monorel Terakhir"), "Lina Jaafar", 0, 1, "#22214c", "#fff2b7", t("A driverless train stops at a station missing from every map. Two friends have until sunrise to get home.", "Kereta api tanpa pemandu berhenti di stesen yang tiada dalam peta. Dua sahabat mesti pulang sebelum matahari terbit."), 216,
      '<circle cx="70" cy="53" r="45" fill="#fd9869"/><path d="M0 91V52H23V83H31V65H48V103H98V56H111V72H124V46H148V110H0Z" fill="#57599d"/><path d="M0 126L150 91M0 139L150 104" stroke="#f9cb81" stroke-width="4"/><g transform="rotate(-13 75 96)"><path d="M-6 66H75Q101 66 116 99H-6Z" fill="#fae9ba"/><path d="M0 73H82L97 87H0Z" fill="#22214c"/><path d="M18 70V90M42 70V90M65 70V90" stroke="#fae9ba" stroke-width="5"/></g>'],
    [t("Nasi & Nori","Nasi dan Nori"), "Ooi Wen", 1, 0, "#ffbdb9", "#31183f", t("A runaway rice ball and a grumpy seaweed sheet try to win a school lunchbox contest.", "Bebola nasi yang lari dari dapur dan sekeping rumpai laut yang garang cuba memenangi pertandingan bekal sekolah."), 112,
      '<path d="M72 4L86 28L119 14L115 48L144 58L126 84L150 106L107 112L112 140L66 119L37 139L32 114L5 111L20 81L0 56L34 48L25 13L59 29Z" fill="#ffe673"/><g stroke="#331e42" stroke-width="4" stroke-linejoin="round"><path d="M45 44Q61 17 79 45L113 96Q122 112 105 112H19Q2 112 14 94Z" fill="#fff8e8"/><path d="M46 114V89H74V114M92 61L121 51L138 106L109 115Z" fill="#2a775d"/><path d="M46 60V70M72 60V70M52 74Q58 83 65 74" fill="none"/><path d="M102 73L110 76M115 74L121 65M111 88L122 84" stroke="#fff8e8"/></g>'],
    [t("The Rain Weaver","Penenun Hujan"), "Suri Azwan", 2, 0, "#115654", "#ffebbd", t("Rina inherits a loom that can weave the monsoon. One missing thread puts the whole valley at risk.", "Rina mewarisi alat tenun yang mampu menenun hujan monsun. Sehelai benang yang hilang mengancam seluruh lembah."), 328,
      '<path d="M75 2Q121 62 121 88A46 46 0 1 1 29 88Q29 62 75 2" fill="#72bfc0"/><path d="M75 32Q103 67 103 88A28 28 0 1 1 47 88Q47 67 75 32" fill="#fbb458"/><path d="M0 103L23 79L55 119L80 89L101 119L123 80L150 107M0 117L23 93L55 133L80 103L101 133L123 94L150 121" fill="none" stroke="#fff1bf" stroke-width="5"/><path d="M12 12L29 40M36 8L46 23M135 10L118 38M115 7L102 24" stroke="#72bfc0" stroke-width="4"/>'],
    [t("After Dark","Selepas Senja"), "Yap Kiran", 3, 1, "#d7df7f", "#192947", t("A field notebook about bats, moths and other night visitors to Malaysian gardens.", "Buku catatan lapangan tentang kelawar, rama-rama malam dan pengunjung nokturnal lain di taman Malaysia."), 144,
      '<circle cx="75" cy="75" r="64" fill="#e9edb8"/><path d="M75 67Q44 23 4 30Q0 72 38 83Q14 129 54 123L75 95L96 123Q136 129 112 83Q150 72 146 30Q106 23 75 67Z" fill="#222d51"/><path d="M74 104V56L58 37M75 56L92 37" stroke="#b35138" fill="none" stroke-width="6"/><g fill="#ed9672"><circle cx="34" cy="54" r="13"/><circle cx="116" cy="54" r="13"/><circle cx="43" cy="100" r="6"/><circle cx="107" cy="100" r="6"/></g>'],
    [t("Signal 83","Isyarat 83"), "Mira Zul", 0, 0, "#ef6e46", "#291b38", t("A school radio club hears tomorrow’s news on an unused frequency. The first headline is about them.", "Kelab radio sekolah terdengar berita hari esok pada frekuensi kosong. Berita utama itu tentang mereka."), 196,
      '<g fill="none" stroke="#291b38" stroke-width="5"><circle cx="75" cy="75" r="64"/><circle cx="75" cy="75" r="48"/><circle cx="75" cy="75" r="32"/></g><path d="M2 76H37L52 40L75 111L94 16L111 74H148" fill="none" stroke="#ffedba" stroke-width="9"/>'],
    [t("Cloud Courier","Posmen Awan"), "Q. Nadim", 2, 1, "#b2a7ef", "#281b4e", t("An apprentice courier must deliver a letter to an island that only appears when it rains.", "Posmen pelatih perlu menghantar sepucuk surat ke pulau yang hanya muncul ketika hujan."), 284,
      '<circle cx="110" cy="38" r="26" fill="#ffe977"/><g fill="#fff2dd"><circle cx="39" cy="81" r="27"/><circle cx="68" cy="65" r="35"/><circle cx="105" cy="82" r="24"/></g><g transform="rotate(-18 75 80)" stroke="#281b4e" stroke-width="4"><path d="M26 52H121V112H26Z" fill="#fa886a"/><path d="M26 52L74 88L121 52" fill="none"/></g>'],
    [t("Side Quest","Misi Sampingan"), "Min Lee", 1, 1, "#2874a0", "#fff5cf", t("Three cousins find a treasure hunt hidden in their grandmother’s old recipe book.", "Tiga sepupu menemui petunjuk mencari harta karun dalam buku resipi lama nenek mereka."), 128,
      '<path d="M0 96L25 70L52 81L88 44L115 69L150 56V145H0Z" fill="#a3ce80"/><path d="M0 117Q75 150 47 85T134 42" fill="none" stroke="#ffe3a1" stroke-width="5" stroke-dasharray="7 5"/><path d="M101 17L136 56M101 56L136 17" stroke="#ff826b" stroke-width="11"/><path d="M10 44L24 13L38 44H27V58H19V44Z" fill="#f9db85"/>'],
    [t("Tiny Worlds","Dunia Halus"), "Izz Aina", 3, 0, "#ffda95", "#3f2141", t("Illustrated close-ups turn familiar things, from salt crystals to butterfly wings, into strange landscapes.", "Ilustrasi jarak dekat mengubah kristal garam dan sayap rama-rama menjadi landskap yang luar biasa."), 160,
      '<g fill="#b65a65" stroke="#3f2141" stroke-width="3"><circle cx="52" cy="50" r="36"/><circle cx="107" cy="93" r="34" fill="#97ba99"/><circle cx="115" cy="27" r="15"/><circle cx="32" cy="111" r="18" fill="#b5a6e3"/></g><path d="M52 23L77 51L52 78L27 51ZM107 66L129 104L85 104Z" fill="#ffe7ad"/><circle cx="53" cy="51" r="10" fill="#3f2141"/>']
  ];
  const offers = [[t("Paper Planet","Planet Kertas"),2],[t("The Missing Jersey","Jersi yang Hilang"),0],[t("Robot Kopitiam","Robot Kopitiam"),1]];
  const art = `<svg viewBox="0 0 420 226" class="cat" aria-hidden="true">
    <path d="M252 190Q410 192 380 98Q366 69 359 102Q386 161 268 160" fill="none" stroke="#ff995b" stroke-width="19" stroke-linecap="round"/>
    <path d="M157 110Q134 97 147 15L193 47Q229 33 262 46L308 10Q317 58 308 96Q349 162 327 197H150Z" fill="#ff995b"/>
    <path d="M198 44L209 64L214 42M225 41L234 62L242 41M247 43L251 62L264 46M155 34L181 50L157 60M277 51L301 32L300 61" fill="#c65943"/>
    <g stroke="#2d1843" stroke-width="5" fill="none" stroke-linecap="round"><circle cx="190" cy="90" r="26" fill="#ffdd91"/><circle cx="260" cy="90" r="26" fill="#ffdd91"/><path d="M216 90H234M164 90L124 80M286 90L317 82M189 84V94M260 84V94M220 103L225 107L230 103M225 107Q218 120 208 111M225 107Q232 120 242 111"/></g>
    <g stroke="#2d1843" stroke-width="4" stroke-linejoin="round"><path d="M45 181H339V216H45Q25 200 45 181" fill="#a8da94"/><path d="M64 188H339V208H64" fill="#fff2cc"/>
    <path d="M61 148H302Q320 164 302 181H61Z" fill="#bca2f3"/><path d="M61 155H277V175H61Z" fill="#fff2cc"/>
    <path d="M20 111Q115 88 179 133Q237 111 308 134L299 162Q227 143 178 157Q113 119 26 139Z" fill="#fff2cc"/>
    <path d="M16 139Q101 116 176 155Q235 140 303 162" fill="none" stroke="#ed7776" stroke-width="10"/></g>
    <g fill="#ff995b" stroke="#2d1843" stroke-width="3"><rect x="135" y="105" width="40" height="30" rx="15"/><rect x="270" y="116" width="40" height="30" rx="15"/></g>
    <path d="M58 16Q60 49 84 51Q58 53 58 82Q54 53 32 51Q54 48 58 16M349 8Q352 33 374 34Q352 36 349 61Q346 36 326 34Q346 32 349 8" fill="#ffdf92"/>
  </svg>`;
  const propose = t("Choose book","Pilih buku");
  const drafted = t("View draft","Lihat draf");
  const remove = t("Remove","Buang");
  const noBooks = t("No books match. Try another title or genre.", "Tiada buku sepadan. Cuba tajuk atau genre lain.");
  return {
    body: `<header class="wrap"><strong><svg viewBox="0 0 40 40" width="38" aria-hidden="true"><path fill="#583690" d="M1 5Q13 4 18 11V36Q9 29 1 30ZM39 5Q27 4 22 11V36Q31 29 39 30Z"/></svg>Buku Balik</strong>
       <button id="viewDrafts">${t("My swaps","Tukaran saya")} <span id="badge">0</span></button></header>
    <main class="wrap"><div class="hero"><div><small>${t("Community book exchange", "Pertukaran buku komuniti")}</small>
      <h1>${t("New shelf,", "Tukar buku,")}<br><em>${t("new story.", "buka cerita.")}</em></h1>
      <p>${t("Pick a book from the neighbourhood shelf and offer one of yours in return.", "Pilih buku di rak kejiranan dan tawarkan buku sendiri sebagai ganti.")}</p></div>${art}</div>
      <section id="browse" tabindex="-1">
        <div class="heading"><h2>${t("On the shelf","Di rak buku")} <span id="resultCount"></span></h2>
          <label class="search"><svg viewBox="0 0 24 24" width="20" aria-hidden="true"><g stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></g></svg><input type="search" id="query" maxlength="80" placeholder="${t("Title or author","Tajuk atau penulis")}" aria-label="${t("Find books by title or author", "Cari buku mengikut tajuk atau penulis")}"></label>
        </div>
        <div class="filters" role="group" aria-label="${t("Book genres","Genre buku")}">
          ${[t("All books","Semua buku"),...genres].map((name,i) => `<button data-genre="${i-1}" aria-pressed="${i===0}">${name}</button>`).join("")}
        </div>
        <div class="grid">${books.map(([title, author, genre, condition, , , summary, pages, pattern],i) => `<article>
          <div class="case"><div class="cover c${i}"><b>${title}</b><svg viewBox="0 0 150 145" aria-hidden="true">${pattern}</svg><small>${author}</small></div></div>
          <div class="meta">${genres[genre]} <span>·</span> ${conditions[condition]}</div>
          <h3>${title}</h3><p>${author} · ${pages} ${t("pages", "hlm.")}</p>
          <details><summary>${t("Read blurb", "Baca sinopsis")}</summary><p>${summary}</p></details>
          <button data-book="${i}" aria-label="${propose} · ${title}">${propose} ↗</button>
        </article>`).join("")}</div>
        <div id="empty" hidden><p>${noBooks}</p><button id="reset">${t("Reset filters", "Set semula penapis")}</button></div>
      </section>
      <section id="desk" tabindex="-1">
        <div class="heading"><h2>${t("My swaps","Tukaran saya")}</h2>
          <button id="back">↑ ${t("Bookshelf", "Rak buku")}</button></div>
        <p>${t("Practise with three sample books from your shelf. Drafts stay on this page and are never sent.", "Cuba dengan tiga buku contoh dari rak anda. Draf kekal di halaman ini dan tidak dihantar.")}</p>
        <div id="prepare" hidden><div><small>${t("I’d like","Buku pilihan saya")}</small><h3 id="wanted"></h3></div>
          <label for="give">${t("I can offer","Buku tawaran saya")}<select id="give">
            ${offers.map(([title,genre],i) => `<option value="${i}">${title} · ${genres[genre]}</option>`).join("")}
          </select></label>
          <button id="draft">${t("Add draft", "Tambah draf")} +</button>
        </div>
        <p id="feedback" role="status"></p>
        <div id="drafts"></div>
      </section>
    </main>`,
    css: `:root{--ink:#291b3e;--violet:#593694;--paper:#fbf9f4;--line:#d7cedd;color:var(--ink);background:var(--paper)}
    .wrap{width:min(92%,1180px);margin-inline:auto}
    button,select,input{font:inherit;color:inherit;line-height:1.35}
    button{cursor:pointer;background:none;font-weight:700;border:1px solid var(--line);padding:10px 17px;border-radius:99px;font-size:.88rem}
    button:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid #ba5127;outline-offset:3px}
    button:hover:not(:disabled){border-color:var(--violet);background:#f0e6fe;color:var(--ink)}
    button:disabled{cursor:default;opacity:.55}
    header,header strong,.heading,.filters,.search,.hero,.pair,#prepare{display:flex;align-items:center;gap:14px;justify-content:space-between}
    header{padding-block:19px}header strong{font:bold clamp(20px,2.8vw,31px)/1 Georgia,serif;letter-spacing:-.06em;gap:9px}
    #viewDrafts{background:#eee5fa;border:0;padding:8px 10px 8px 16px}
    #badge{background:var(--violet);color:white;display:inline-block;margin-left:5px;min-width:25px;border-radius:20px;padding:3px 7px}
    .hero{padding:clamp(25px,4vw,48px) 6%;background:#34204d;color:#fff5e1;border-radius:26px}
    .hero small,#prepare small,#prepare label{font:700 .75rem/1.5 system-ui;text-transform:uppercase;letter-spacing:.13em}
    .hero small{color:#d4beff}.cat{width:43%;max-height:264px;flex:none}
    h1,h2{font:normal clamp(48px,6.6vw,86px)/.96 Georgia,serif;letter-spacing:-.058em}
    h1{margin:16px 0 18px}em{color:#ffb876} .hero p{max-width:47ch}
    h2{font-size:clamp(29px,3.7vw,46px);line-height:1.1}
    #browse{margin-block:36px 48px}
    .heading,.filters{flex-wrap:wrap}.heading{margin-bottom:18px}
    #resultCount{font:600 .92rem/1.3 system-ui;color:var(--violet);vertical-align:middle;background:#ece3f6;display:inline-block;padding:5px 11px;border-radius:20px}
    .search{gap:10px;background:white;padding:11px 15px;border-radius:24px;border:1px solid var(--line);width:min(100%,300px)}
    .search input{border:0;background:none;width:100%;font-size:1rem}
    .filters{justify-content:start;gap:7px;margin-bottom:23px}
    .filters button[aria-pressed=true],#draft{color:white;background:var(--violet)}
    .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:32px clamp(15px,2vw,27px);align-items:start}
    .case{display:grid;place-items:center;background:#ece5f6;border-radius:17px;padding:24px 6%}
    article:nth-child(2n) .case{background:#f6e7d8}article:nth-child(3n) .case{background:#e1ecdf}
    .cover{display:flex;flex-direction:column;justify-content:space-between;gap:2px;width:min(72%,161px);aspect-ratio:2/3;box-shadow:2px 3px 0 #faf8e1,4px 5px 0 #8e7773,6px 12px 14px #241c392d,inset 7px 0 0 #17092125;padding:8% 4% 5%;border-radius:2px 5px 5px 2px;text-align:center;transform:rotate(-4deg)}
    ${books.map((b,i)=>`.c${i}{background:${b[4]};color:${b[5]}}`).join("")}
    article:nth-child(even) .cover{transform:rotate(4deg)}
    article:hover .cover{transform:rotate(0)}
    .cover b{font:bold clamp(16px,2vw,26px)/.98 Georgia,serif;letter-spacing:-.045em}
    .cover svg{width:100%;height:0;flex:1}
    .cover small{font-size:.63rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
    .meta{font-size:.79rem;font-weight:700;color:var(--violet);margin:15px 0 6px}.meta span{color:#b2836e}
    h3{font-size:clamp(19px,2vw,24px);line-height:1.14;letter-spacing:-.04em}
    article p{font-size:.88rem;color:#625870;margin:5px 0}
    details{margin:12px 0 15px}summary{font-size:.9rem;cursor:pointer;font-weight:650}
    [data-book]{width:100%;border-color:#aea2be}
    [data-book].chosen,.pair{background:#e6eed7}
    #empty{text-align:center;padding:24px}#reset{margin-top:10px}
    #desk{padding:clamp(20px,3vw,38px);border-radius:24px;background:#ede5fa;margin-bottom:42px}
    #desk>p{max-width:68ch}#back{border-color:#aa98c0}
    #prepare,.pair{border-radius:15px;padding:clamp(14px,2vw,25px);margin:20px 0;background:white;gap:20px}
    #prepare small,#prepare label{color:var(--violet)}#prepare h3{margin-top:6px}
    #prepare>div,#prepare label{flex:1}
    #give{font:500 1rem/1.4 system-ui;border-radius:9px;border:1px solid #b5a0d1;background:var(--paper);padding:10px;width:100%;margin-top:6px;color:var(--ink)}
    #feedback{margin-top:16px;font-weight:700;color:var(--violet)}.pair{margin:8px 0 0;background:#fffdf9;flex-wrap:wrap;gap:10px}
    .pair b{flex:1}.pair span{color:var(--violet)}
    @media(max-width:880px){.grid{grid-template-columns:repeat(3,1fr)}.cover b{font-size:clamp(16px,2.8vw,23px)}#prepare{align-items:start;flex-direction:column}#prepare label{width:100%}}
    @media(max-width:690px){.hero{flex-direction:column;gap:18px}.hero>div{align-self:start}.cat{width:min(85%,300px)}.grid{grid-template-columns:repeat(2,1fr)}.cover b{font-size:clamp(14px,4vw,24px)}.search{width:100%}.pair{display:grid}.pair button{justify-self:start}.filters button{padding:8px 12px}.heading{gap:12px}}
    @media(max-width:425px){header strong{gap:4px}header svg{width:24px}#viewDrafts{font-size:.78rem;padding:7px 9px}header{gap:5px}.grid{grid-template-columns:1fr}.cover b{font-size:25px}.cover{padding:18px 10px 10px}.hero{border-radius:17px}h1{font-size:clamp(36px,12vw,48px)}}`,
    script: `const titles = ${JSON.stringify(books.map(b=>b[0]))};
const offers = ${JSON.stringify(offers.map(b=>b[0]))};
const genre = ${JSON.stringify(books.map(b=>b[2]))};
const find = id => document.getElementById(id);
const cards = [...document.querySelectorAll('article')], books = [...document.querySelectorAll('[data-book]')];
const filters = [...document.querySelectorAll('[data-genre]')];
const search = find('query'), give = find('give'), drafts = new Map();
let chosen = -1, active = -1;
function filter(){
  const term = search.value.trim().toLowerCase();
  let count = 0;
  cards.forEach((card,i)=>{
    const text = titles[i]+' '+card.querySelector('.cover small').textContent;
    const shown = (active < 0 || active === genre[i]) && text.toLowerCase().includes(term);
    card.hidden = !shown;
    if(shown) count++;
  });
  filters.forEach((button,i)=>button.setAttribute('aria-pressed',String(i-1 === active)));
  find('resultCount').textContent = count;
  find('empty').hidden = count > 0;
}
filters.forEach((button,i)=>button.onclick = () => { active = i-1; filter(); });
search.oninput = filter;
find('reset').onclick = () => { active = -1; search.value = ''; filter(); search.focus(); };
function jump(id){
  find(id).focus({preventScroll:true});
  find(id).scrollIntoView({block:'start'});
}
function draw(){
  find('badge').textContent = drafts.size;
  find('prepare').hidden = chosen < 0;
  const used = new Set(drafts.values());
  if(chosen >= 0){
    find('wanted').textContent = titles[chosen];
    [...give.options].forEach((option,i) => option.disabled = used.has(i));
    give.selectedIndex = offers.findIndex((_,i)=>!used.has(i));
    give.disabled = find('draft').disabled = give.selectedIndex < 0;
  }
  books.forEach((button,i)=>{
    const text = drafts.has(i) ? "${drafted}" : "${propose}";
    button.classList.toggle('chosen',drafts.has(i));
    button.textContent = text + ' ↗';
    button.setAttribute('aria-label',text+' · '+titles[i]);
  });
  find('drafts').replaceChildren();
  for (const [wanted, offer] of drafts){
    const row = document.createElement('div');
    row.className = 'pair';
    const target = document.createElement('b'), source = document.createElement('b'), arrow = document.createElement('span');
    target.textContent = titles[wanted];
    source.textContent = offers[offer];
    arrow.textContent = '⇄ ${t("In exchange for", "Ditukar dengan")}';
    const cancel = document.createElement('button');
    cancel.textContent = '${remove}';
    cancel.setAttribute('aria-label','${remove} · '+titles[wanted]);
    cancel.onclick = () => {
      drafts.delete(wanted); draw();
      find('feedback').textContent = "${t("Draft removed. Your book is available again.", "Draf dibuang. Buku anda boleh ditawarkan semula.")}";
    };
    row.append(target,arrow,source,cancel);
    find('drafts').append(row);
  }
  find('feedback').textContent = used.size === offers.length ? "${t("All three books are in use. Remove a draft to offer a book again.", "Ketiga-tiga buku sudah ditawarkan. Buang satu draf untuk menawarkan buku semula.")}" : drafts.size ? "${t("Your drafts", "Draf anda")} · "+ drafts.size : chosen < 0 ? "${t("Choose a book above to start a draft.", "Pilih buku di atas untuk memulakan draf.")}" : '';
}
books.forEach((button,i)=>button.onclick = () => {
  chosen = drafts.has(i) ? -1 : i;
  draw(); jump('desk');
  if(drafts.has(i)){
    const row = find('drafts').children[[...drafts.keys()].indexOf(i)];
    row.scrollIntoView({block:'nearest'});
    row.querySelector('button').focus({preventScroll:true});
  }
});
find('draft').onclick = () => {
  if(chosen < 0 || give.selectedIndex < 0 || [...drafts.values()].includes(give.selectedIndex)) return;
  drafts.set(chosen,give.selectedIndex); chosen = -1; draw();
};
find('viewDrafts').onclick = () => jump('desk');
find('back').onclick = () => jump('browse');
filter(); draw();`
  };
}
