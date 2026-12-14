// All three sets share a 1440 × 780 viewfinder. Reuse the drawings for the contact sheet.
function negatives() {
  const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
  const windows = repeat(5, i => `<g transform="translate(${i*162} 0)">
    <path d="M6 258V121Q78 21 150 121V258" fill="#574039" stroke="#ebae77" stroke-width="7"/>
    <path d="M14 254V129Q78 42 142 129V254" fill="${i===3?'#ffba68':'#202c35'}"/>
    <path d="M78 86V255M15 129H143M15 197H143M47 95V255M110 95V255" stroke="#523830" stroke-width="6"/>
    <rect y="148" width="64" height="116" x="11" fill="#473331" stroke="#956348" stroke-width="3"/>
    ${repeat(10,j=>`<path d="M16 ${156+j*11}h54" stroke="#986349" stroke-width="5"/>`)}
    <rect x="0" y="256" width="156" height="10" fill="#ca8862"/>
  </g>`)
  const citrus = repeat(11,i=>`<g transform="rotate(${360*i/11})">
    <path d="M0 -9L-39 -143Q0 -160 39 -143Z" fill="url(#pulp)" stroke="#ffe1a6" stroke-width="4"/>
    ${repeat(9,j=>`<path d="M-2 -42l${5*j-20} -92" transform="rotate(${j*1.5-6})" stroke="#ffe29a" opacity="${0.10+j%3*.11}" stroke-width="3"/>`)}
  </g>`)
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" stitchTiles="stitch"/></filter>
    <filter id="lamp" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="28"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="flat"><feColorMatrix type="saturate" values=".31"/><feComponentTransfer>
      <feFuncR type="linear" slope=".8" intercept=".1"/><feFuncG type="linear" slope=".8" intercept=".1"/><feFuncB type="linear" slope=".8" intercept=".1"/>
    </feComponentTransfer></filter>
    <linearGradient id="dusk" x2=".3" y2="1"><stop stop-color="#051626"/><stop offset=".61" stop-color="#388f98"/><stop offset="1" stop-color="#0c2029"/></linearGradient>
    <linearGradient id="wall" x2="1" y2=".4"><stop stop-color="#36232c"/><stop offset=".6" stop-color="#a65b3d"/><stop offset="1" stop-color="#2f1b24"/></linearGradient>
    <linearGradient id="shop" x2="0" y2="1"><stop stop-color="#a03815"/><stop offset=".45" stop-color="#ffd379"/><stop offset=".64" stop-color="#ed671f"/><stop offset="1" stop-color="#401519"/></linearGradient>
    <linearGradient id="wet" x2="0" y2="1"><stop stop-color="#11141e"/><stop offset="1" stop-color="#05222d"/></linearGradient>
    <radialGradient id="lens"><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-color="#08121d" stop-opacity=".62"/></radialGradient>
    <g id="set0">
      <path fill="url(#dusk)" d="M0 0H1440V780H0z"/>
      <g fill="#0a2d3a">${repeat(18,i=>`<rect x="${i*90}" y="${160+(i*367)%163}" width="106" height="420"/>`)}
        <path d="M1112 360V80H1190V360M1115 82l64 -50v50M1159 74V-5h2v79"/>
        ${repeat(17,i=>`<path stroke="#7ab8ab" opacity=".55" stroke-dasharray="5 ${3+i%8} 11 6" stroke-width="4" d="M1119 ${94+11*i}h62"/>`)}
        <path d="M0 125L216 242V652H0M1440 179L1235 260V612H1440" fill="#0a151e"/>
      </g>
      <path d="M0 564H1440V780H0z" fill="url(#wet)"/>
      <g transform="matrix(1 0 .08 1 282 43)">
        <g transform="skewY(-3)">
          <path d="M0 563V56L-25 46V28H316L342 0H457L482 28H833V47L810 56V563Z" fill="url(#wall)"/>
          <path d="M-25 29H831M-11 49H819M0 278H810" stroke="#c28161" stroke-width="8"/>
          ${windows}
          <path d="M0 316H810V553H0z" fill="#160f16"/>
          ${repeat(4,i=>`<g transform="translate(${i*201+16},344)">
            <rect width="169" height="198" fill="${i===0?'#382124':'url(#shop)'}"/>
            <path d="M0 44H169M0 120H169M43 0V44M84 0V44M126 0V44" stroke="#652823" stroke-width="7"/>
            ${repeat(7,j=>`<rect x="${j*22+7}" y="${91+(j*7)%21}" rx="4" width="12" height="28" fill="#462020"/>`)}
            <path d="M0 145H169V197H0M84 49V196" fill="#200f13" stroke="#461d18" stroke-width="6"/>
            <path d="M27 54H144" stroke="#fff8c3" stroke-width="6"/>
          </g>`)}
          <path d="M-40 334L-2 284H811L847 334V356H-40Z" fill="#51272b"/>
          ${repeat(24,i=>`<path d="M${i*34} 284l${i*3-35} 51v20" stroke="#c95338" stroke-width="16"/>`)}
          <rect x="167" y="275" width="467" height="69" fill="#ff4720" filter="url(#lamp)"/>
          <rect x="147" y="272" width="493" height="76" rx="4" fill="#421219" stroke="#ff7848" stroke-width="4"/>
          <text x="395" y="326" font-family="Georgia,serif" font-size="51" letter-spacing="9" text-anchor="middle" fill="#ff7038" stroke="#ff5218" stroke-width="9" filter="url(#soft)">KOPI SENJA</text>
          <text x="395" y="326" font-family="Georgia,serif" font-size="51" letter-spacing="9" text-anchor="middle" fill="#fff4b3" stroke="#ff9861" stroke-width="1.2">KOPI SENJA</text>
          ${repeat(5,i=>`<g transform="translate(${i*201},350)">
            <rect width="19" height="211" fill="#391a1a"/>
            <path d="M10 0V39" stroke="black" stroke-width="4"/>
            <circle cx="10" cy="44" r="47" fill="#ff4422" filter="url(#lamp)"/>
            <ellipse cx="10" cy="44" rx="22" ry="26" fill="#e72b14"/>
            <ellipse cx="10" cy="44" rx="13" ry="24" fill="#ff8540"/>
            <path d="M6 71V88" stroke="#f03519" stroke-width="7"/>
          </g>`)}
        </g>
      </g>
      <g filter="url(#soft)" opacity=".46">
        <path d="M364 595L1134 549L1188 582L307 677Z" fill="#b83c1f"/>
        <path d="M632 588l395 -25l118 204H573Z" fill="url(#shop)"/>
        <path d="M1244 606L1404 570V767H1230Z" fill="#328f9e"/>
      </g>
      ${repeat(98,i=>`<path d="M${(i*321)%1430} ${610+(i*53)%171}l${24+(i*29)%174} -5" stroke="${['#0a1521','#f57a35','#081722','#fed37a','#286175'][i%5]}" stroke-width="${(i%4)+1}" opacity=".${2+i%4}"/>`)}
      <path d="M-10 47Q480 329 1454 36M-10 39Q708 351 1460 -5M131 0Q940 256 1451 121" stroke="#11121a" stroke-width="4" fill="none"/>
      <path d="M159 -2L118 709H157L182 -2M16 117L302 129V140L15 133Z" fill="#080d12"/>
      <path d="M1312 621l-8 -435l-11 -6l-80 9" fill="none" stroke="#08151e" stroke-width="14"/>
      <ellipse cx="1222" cy="205" rx="57" ry="62" fill="#71ecf6" filter="url(#lamp)"/>
      <path d="M1191 197h62" stroke="#ecffff" stroke-width="10"/>
      ${repeat(87,i=>`<path d="M${(i*329)%1450} ${(i*47)%788}l-6 24" stroke="#dffbff" opacity=".15"/>`)}
      <rect width="1440" height="780" fill="url(#lens)"/>
    </g>
    <radialGradient id="rind" cx=".25" cy=".19" r=".82"><stop stop-color="#ffe983"/><stop offset=".48" stop-color="#ed7818"/><stop offset=".79" stop-color="#bd3405"/><stop offset="1" stop-color="#500f09"/></radialGradient>
    <radialGradient id="pulp" cy=".7"><stop stop-color="#f54d12"/><stop offset="1" stop-color="#ffb932"/></radialGradient>
    <linearGradient id="tile" x2=".85" y2=".6"><stop stop-color="#163c2d"/><stop offset=".47" stop-color="#85926a"/><stop offset="1" stop-color="#203d2d"/></linearGradient>
    <linearGradient id="leaf"><stop stop-color="#102416"/><stop offset=".5" stop-color="#427a39"/><stop offset="1" stop-color="#0a2a18"/></linearGradient>
    <g id="set1">
      <rect width="1440" height="780" fill="url(#tile)"/>
      <path d="M-100 0H455L984 780H430ZM583 0H764L1293 780H1112Z" fill="#ffe59b" opacity=".33" filter="url(#soft)"/>
      <path d="M0 629L1440 467V780H0Z" fill="#e6bd80"/>
      <path d="M467 584L1358 486L1440 527V780H821Z" fill="#2c2319" opacity=".57" filter="url(#soft)"/>
      <ellipse cx="774" cy="625" rx="453" ry="86" fill="#2f1608" filter="url(#lamp)"/>
      <ellipse cx="643" cy="567" rx="377" ry="107" fill="#82704f"/>
      <ellipse cx="643" cy="549" rx="382" ry="111" fill="#ffe8ac"/>
      <ellipse cx="671" cy="556" rx="314" ry="83" fill="#95683e"/>
      <circle cx="761" cy="351" r="202" fill="url(#rind)"/>
      <circle cx="504" cy="408" r="171" fill="url(#rind)"/>
      <path d="M708 190Q864 2 1084 123Q895 243 708 190M480 265Q416 125 238 127Q280 255 480 265" fill="url(#leaf)"/>
      <path d="M683 211Q812 121 1045 122M517 282Q389 182 273 148" fill="none" stroke="#8d923e" stroke-width="5"/>
      <g transform="translate(842 494) rotate(21) scale(1 .9)">
        <circle r="181" fill="url(#rind)"/><circle cx="-13" cy="-7" r="166" fill="#ffefc3"/><g transform="translate(-13 -7)">${citrus}<circle r="14" fill="#fff3cf"/></g>
      </g>
      <path d="M1027 651Q1115 524 1279 581Q1166 675 1027 651" fill="url(#leaf)"/>
      <path d="M1005 667Q1126 602 1252 585" fill="none" stroke="#86974d" stroke-width="4"/>
      <rect width="1440" height="780" fill="url(#lens)" opacity=".62"/>
    </g>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#2b8f9f"/><stop offset="1" stop-color="#f3e8c3"/></linearGradient>
    <linearGradient id="pool" x2=".7" y2=".75"><stop stop-color="#245a63"/><stop offset="1" stop-color="#8ecfb5"/></linearGradient>
    <g id="set2">
      <rect width="1440" height="780" fill="url(#sky)"/>
      <circle cx="970" cy="213" r="104" fill="#fff2c4"/>
      <path d="M0 390H1440V598H0Z" fill="#b15836"/>
      <path d="M0 413H1440V533H0Z" fill="#893a29"/>
      <path d="M0 530H1440V600H0Z" fill="#f6d3a6"/>
      <path d="M0 0H210L676 270V531H0Z" fill="#c57149"/>
      <path d="M0 0H210L676 270V298L0 1Z" fill="#fff3d6"/>
      <path d="M0 91L617 329V533H0Z" fill="#302c2b"/>
      ${repeat(6,i=>`<g transform="translate(${629-12*((i+2)**2)} 529) scale(${.52+i*.125})">
        <path d="M0 0V-361L-45 -386V8Z" fill="#ffe1b8"/>
        <path d="M0 0H34V-354L0 -361Z" fill="#ad5636"/>
      </g>`)}
      <path d="M1108 354L1440 115V550H1108V470A118 118 0 0 1 1344 470V550H1382V455A156 156 0 0 0 1108 350" fill="#713d33"/>
      <path d="M1090 345L1440 90V541H1325V445A100 100 0 0 0 1125 445V541H1090Z" fill="#ffd09a"/>
      <path d="M0 586H1440V780H0Z" fill="url(#pool)"/>
      <path d="M0 588H688L289 780H0Z" fill="#143e4a"/>
      <path d="M1090 586H1440V780H1254Z" fill="#e6bb81" opacity=".65"/>
      ${repeat(67,i=>`<path d="M${(i*137)%1440} ${593+(i*37)%189}q38 8 91 -3t48 0" fill="none" stroke="#fdffea" stroke-width="3" opacity=".29"/>`)}
      <path d="M910 592V493a35 35 0 0 0-70 0V544M1007 592V493a35 35 0 0 0-70 0V544M910 557H1007" fill="none" stroke="#fffbe0" stroke-width="9"/>
    </g>
  </defs></svg>`
}

export function photo(t) {
  const shots = [
    [t('Last light at Kopi Senja','Senja di Kopi Senja'), t('Street','Jalanan'), 'Pudu, KL', '35 mm · f/2.0 · ISO 800'],
    [t('Citrus, on the table','Limau di atas meja'), t('Still life','Alam benda'), 'Ruang Dua, KL', '85 mm · f/5.6 · ISO 200'],
    [t('A pool at noon','Kolam tengah hari'), t('Architecture','Seni bina'), 'Bangsar, KL', '28 mm · f/8 · ISO 100']
  ]
  const services = [
    [t('On location','Di lokasi'), t('An editorial series on a neighbourhood or the people behind a business. A four-hour shoot includes a location scout and 20 finished photographs.','Siri editorial tentang kejiranan atau warga di sebalik perniagaan. Sesi empat jam termasuk tinjauan lokasi dan 20 foto yang disunting.')],
    [t('Food & objects','Makanan dan produk'), t('Bring up to six products to our daylight studio. Together we choose a backdrop, props and a palette for 12 catalogue images.','Bawa sehingga enam produk ke studio bercahaya semula jadi kami. Kita pilih latar, prop dan warna bersama untuk 12 foto katalog.')],
    [t('Interiors & architecture','Ruang dalaman dan seni bina'), t('We follow the light through a building from first light to dusk. A full day covers up to five spaces and 24 finished views.','Kami merakam perubahan cahaya di dalam bangunan dari pagi hingga senja. Sesi sehari meliputi sehingga lima ruang dan 24 foto yang disunting.')]
  ]
  const body = `${negatives()}
    <header><a class="wordmark" href="#work"><i></i>Ruang Dua</a>
      <nav><a href="#work">${t('Portfolio','Portfolio')}</a><a href="#services">${t('Services','Khidmat')}</a><a href="#visit">${t('Visit','Lawati')} ↘</a></nav>
    </header>
    <main>
      <section id="work" aria-label="${t('Selected photographs','Pilihan foto')}">
        <div class="slug"><h1>${t('Photography studio','Studio fotografi')} <span> / Kuala Lumpur</span></h1><b>RD—01 &nbsp; / &nbsp; 03</b></div>
        <div id="film" tabindex="0" role="group" aria-label="${t('Gallery. Use left and right arrow keys.','Galeri. Gunakan kekunci anak panah kiri dan kanan.')}">
          <svg viewBox="0 0 1440 780" role="img" aria-labelledby="title" preserveAspectRatio="xMidYMid slice">
            <defs><clipPath id="crop"><rect id="graded" width="1440" height="780"/></clipPath></defs>
            <use id="before" href="#set0" filter="url(#flat)"/>
            <use id="after" href="#set0" clip-path="url(#crop)"/>
            <rect width="1440" height="780" opacity=".105" filter="url(#grain)"/>
          </svg>
          <button type="button" id="prev" aria-label="${t('Previous image','Foto sebelumnya')}">←</button>
          <button type="button" id="next" aria-label="${t('Next image','Foto seterusnya')}">→</button>
        </div>
        <div class="caption">
          <div aria-live="polite"><h2 id="title">${shots[0][0]}</h2><p id="meta">${shots[0].slice(1).join(' &nbsp;/&nbsp; ')}</p></div>
          <div class="strip">${shots.map(([name],i)=>`<button class="thumb" data-frame="${i}" aria-label="${name}" aria-pressed="${i===0}"><svg viewBox="0 0 1440 780" aria-hidden="true"><use href="#set${i}"/></svg></button>`).join('')}</div>
        </div>
        <div class="darkroom"><label for="split">${t('Colour grade','Warna akhir')} <output id="percent" for="split">100%</output></label><input type="range" min="0" max="100" value="100" id="split"/><span>${t('Original','Asal')}</span><button type="button" id="compare">${t('Compare','Bandingkan')} ◧</button></div>
      </section>
      <section id="services"><div><div class="eyebrow">01 &nbsp;/&nbsp; ${t('Commissions','Tempahan')}</div>
        <h2>${t('Photographs with a sense of place.','Foto yang menghidupkan suasana.')}</h2></div>
        <div>${services.map(([name,desc],i)=>`<details ${i===0?'open':''}><summary>${name}</summary><p>${desc}</p></details>`).join('')}</div>
      </section>
      <section id="visit"><div><div class="eyebrow">02 &nbsp;/&nbsp; ${t('The studio','Studio')}</div><h2>${t('Work with us','Bekerja bersama kami')}</h2><p>hello@ruangdua.example</p></div>
        <div><h3>Ruang Dua</h3><address>18A, Jalan Meranti Seni, Pudu<br>55100 Kuala Lumpur</address><p>${t('Tue–Sat · 10 am–6 pm, by appointment.','Selasa–Sabtu · 10 pagi–6 petang, dengan janji temu.')}</p>
        <p>${t('Send a short brief with your preferred date, location and where the photographs will appear.','E-mel ringkasan projek, tarikh pilihan, lokasi dan tempat foto akan diterbitkan.')}</p></div>
      </section>
    </main>
    <footer>© Ruang Dua &nbsp;/&nbsp; KL <a href="#work">${t('Back to portfolio','Kembali ke portfolio')} ↑</a></footer>`
  const css = `
    :root{color-scheme:dark;--muted:#aaa9a3;--rule:#363633;--accent:#ff774c}
    body{font:16px/1.5 Arial,sans-serif;color:#f7f4ea;background:#121311;width:min(92%,1420px);margin:auto}
    a{color:inherit;text-decoration:none}button{background:none;border:0;padding:0}a:hover,button:hover,summary:hover{color:var(--accent)}
    :focus-visible{outline:2px solid var(--accent);outline-offset:4px}
    header,nav,.slug,.caption,.strip,.darkroom,footer,.wordmark{display:flex;align-items:center;gap:1rem}
    header,.slug,.caption,footer{justify-content:space-between}
    header,footer{padding:20px 0;border-bottom:1px solid var(--rule)}
    nav{gap:clamp(14px,3vw,54px);font-size:14px}
    .wordmark{font:italic clamp(30px,3.1vw,56px)/1 Georgia,serif;letter-spacing:-.07em;gap:.35em}
    .wordmark i{display:block;width:.7em;height:.7em;background:linear-gradient(120deg,var(--accent) 45%,transparent 45% 54%,var(--accent) 54%);border-radius:50%}
    .slug,.eyebrow,.darkroom,#meta,footer{font:12px/1.55 'Courier New',monospace;letter-spacing:.065em;text-transform:uppercase;color:var(--muted)}
    .slug{padding:17px 0}.slug h1{font:inherit;color:#f7f4ea}.slug span{color:var(--muted)}.slug b,.eyebrow,output{color:var(--accent)}
    .slug b{white-space:nowrap}.slug b,.darkroom button{font-weight:400}
    #film{position:relative;background:#1e211f}#film svg{width:100%;height:clamp(255px,44vw,760px)}
    #film button{position:absolute;top:50%;transform:translateY(-50%);border-radius:100%;background:#0d1319a8;border:1px solid #fff7;width:clamp(40px,4.4vw,66px);aspect-ratio:1;font-size:clamp(22px,2.3vw,35px);line-height:1;color:white}
    #film button:hover{background:#fff;color:#131311}#prev{left:2%}#next{right:2%}
    h2{font:normal clamp(32px,4.1vw,75px)/1.08 Georgia,serif;letter-spacing:-.04em;text-wrap:balance}
    .caption{padding:24px 0;gap:20px}.caption h2{font-size:clamp(30px,3.3vw,57px)}
    #meta{margin-top:10px;letter-spacing:.03em}.strip{gap:7px;flex:none}
    .thumb{width:clamp(75px,8.5vw,160px);padding:3px;border:1px solid transparent;opacity:.64}
    .thumb[aria-pressed=true],.thumb:hover{opacity:1;border-color:var(--accent)}.thumb svg{width:100%}
    .darkroom{border-top:1px solid var(--rule);padding:14px 0}.darkroom input{flex:1;accent-color:var(--accent);cursor:ew-resize}
    .darkroom button{padding:8px 12px;border:1px solid #706f66;text-transform:inherit;color:#f7f4ea}.darkroom button:hover{border-color:var(--accent)}output{display:inline-block;width:4ch}
    #services,#visit{border-top:1px solid var(--rule);padding:clamp(40px,6vw,102px) 0;display:grid;grid-template-columns:1fr 1fr;gap:7%}
    .eyebrow{margin-bottom:24px}
    details{border-bottom:1px solid var(--rule);padding:19px 0}details:first-child{padding-top:0}
    summary{font-size:clamp(18px,2vw,31px);letter-spacing:-.03em;display:flex;justify-content:space-between;gap:8px}
    summary::-webkit-details-marker{display:none}summary:after{content:'+';color:var(--accent)}details[open] summary:after{content:'−'}
    details p,#visit p,address{max-width:54ch;color:#bdbcaf;margin-top:14px;font:normal clamp(16px,1.25vw,21px)/1.6 Arial,sans-serif}
    #visit>div:first-child p{color:var(--accent)}footer{border-top:1px solid var(--rule);border-bottom:0}
    @media(max-width:740px){
      .caption,header{flex-direction:column;align-items:flex-start}.caption{padding:18px 0}
      .strip{width:100%}.thumb{flex:1}.darkroom{display:grid;grid-template-columns:1fr auto;gap:8px}.darkroom label{grid-area:1/1}.darkroom span{grid-area:1/2;text-align:right}.darkroom input{width:100%}
      #services,#visit{grid-template-columns:1fr;gap:32px}.slug span{display:none}.slug,.eyebrow,.darkroom,#meta,footer{font-size:11px}
      .slug b{white-space:normal;text-align:right}nav{width:100%;justify-content:space-between;flex-wrap:wrap}footer a{text-align:right}
    }
  `
  const script = `
    const shots = ${JSON.stringify(shots)};
    const byId = id => document.getElementById(id);
    const thumbs = Array.from(document.querySelectorAll('.thumb'));
    let current = 0;
    function selectFrame(index) {
      current = (index + shots.length) % shots.length;
      ['before','after'].forEach(id => byId(id).setAttribute('href','#set' + current));
      thumbs.forEach((btn,i) => btn.setAttribute('aria-pressed', String(i === current)));
      byId('title').textContent = shots[current][0];
      byId('meta').textContent = shots[current].slice(1).join('  /  ');
      document.querySelector('.slug b').textContent = 'RD—0' + (current+1) + '  /  03';
    }
    byId('prev').onclick = () => selectFrame(current - 1);
    byId('next').onclick = () => selectFrame(current + 1);
    thumbs.forEach((btn,i) => btn.onclick = () => selectFrame(i));
    byId('work').addEventListener('keydown',event => {
      if (event.target === byId('split') || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        selectFrame(current + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    const split = byId('split');
    function compare() {
      const film = byId('film');
      const visibleWidth = Math.min(1440, 780 * film.clientWidth / (film.clientHeight || 1));
      const boundary = (1440 - visibleWidth) / 2 + visibleWidth * Number(split.value) / 100;
      byId('graded').setAttribute('width', String(boundary));
      byId('percent').textContent = split.value + '%';
    }
    split.oninput = compare;
    window.addEventListener('resize', compare);
    byId('compare').onclick = () => {split.value = Number(split.value) === 50 ? 100 : 50; compare()};
  `
  return {body,css,script}
}
