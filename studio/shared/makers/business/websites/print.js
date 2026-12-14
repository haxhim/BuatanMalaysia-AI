function poster(t) {
  const lines = Array.from({length:16},(_,i)=>`<path d="M-15 ${396+i*9}Q94 ${288+i*8} 212 ${392+i*9}T455 ${378+i*8}"/>`).join('')
  const clouds = Array.from({length:9},(_,i)=>`<path d="M${i*44-20} 311q31 -59 64 0t64 0"/>`).join('')
  return `<svg id="proof" viewBox="0 0 420 594" role="img" aria-label="${t('Two-colour proof of a sunset over the sea','Pruf dua warna matahari terbenam di laut')}">
    <defs>
      <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="2" cy="2" r="1.65" fill="currentColor"/></pattern>
      <pattern id="bars" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><path d="M0 0V6" stroke="currentColor" stroke-width="5"/></pattern>
      <filter id="paper"><feTurbulence baseFrequency=".54" numOctaves="3" stitchTiles="stitch"/></filter>
      <g id="cross"><circle r="7" fill="none" stroke="currentColor"/><path d="M-12 0H12M0 -12V12" stroke="currentColor"/></g>
    </defs>
    <rect width="420" height="594" fill="var(--stock)"/>
    <g id="ink1" style="color:var(--one)" fill="currentColor">
      <circle cx="225" cy="283" r="160"/>
      <path fill="url(#dots)" d="M0 151Q77 210 202 155T420 200V465H0Z"/>
      <path d="M0 469Q105 395 201 463T420 435V522H0Z"/>
      <text x="19" y="115" font-size="106" font-weight="1000" textLength="388" lengthAdjust="spacingAndGlyphs">LAUT</text>
      <path d="M83 554H330" stroke="currentColor" stroke-width="4" stroke-dasharray="4 4"/>
      <use href="#cross" x="22" y="22"/><use href="#cross" x="398" y="572"/>
    </g>
    <g id="ink2" style="color:var(--two);mix-blend-mode:multiply" fill="currentColor" transform="translate(3 0)">
      <text x="13" y="109" font-size="106" font-weight="1000" textLength="388" lengthAdjust="spacingAndGlyphs">LAUT</text>
      <path fill="url(#bars)" d="M-5 208Q69 257 169 327Q322 195 420 215V391H-5Z"/>
      <path d="M-4 232Q85 319 166 342Q342 212 424 282V340Q305 404 172 351Q60 310 -4 363Z"/>
      <g stroke="currentColor" fill="none" stroke-width="5">${lines}</g>
      <g stroke="currentColor" fill="none" stroke-width="3">${clouds}</g>
      <path d="M107 198q20 -6 38 9q19 -24 35 -22q-19 12 -32 34Q130 201 107 198M257 153q19 -2 36 15q16 -21 35 -22q-21 8 -35 32q-13 -15 -36 -25"/>
      <text x="17" y="560" font-size="18" font-weight="900">CO—01</text><text x="341" y="560" font-size="18" font-weight="900">KT 26</text>
      <use href="#cross" x="22" y="22"/><use href="#cross" x="398" y="572"/>
    </g>
    <rect width="420" height="594" filter="url(#paper)" opacity=".17" style="mix-blend-mode:multiply"/>
  </svg>`
}

export function printStudio(t) {
  const colours = [
    [t('Fluorescent pink','Merah jambu neon'),'#ff4986'],
    [t('Ocean blue','Biru laut'),'#1068eb'],
    [t('Marigold','Kuning jingga'),'#ffb122'],
    [t('Jade','Hijau jed'),'#00aa81'],
    [t('Midnight','Biru malam'),'#211950']
  ]
  const papers = [
    [t('Ivory','Gading'),'#fff9e7','120'],
    [t('Rose','Merah jambu'),'#ffd4dd','100'],
    [t('Mint','Pudina'),'#c8efdc','140']
  ]
  const process = [
    [t('Send the artwork','Hantar karya'), t('A3 or A4, with one greyscale PDF per colour. Leave 8 mm clear around the edges. Include the quantity and your preferred paper.','Gunakan saiz A3 atau A4 dan satu PDF skala kelabu bagi setiap warna. Tinggalkan jidar 8 mm. Nyatakan kuantiti dan kertas pilihan.')],
    [t('Check a proof','Semak pruf'), t('We print one ink at a time. Come by for a paper proof to see how the colours overlap. Slight shifts between passes give each piece its character.','Kami mencetak satu warna pada satu masa. Singgah untuk melihat pertindihan warna pada pruf kertas. Sedikit anjakan pada setiap lapisan menjadikan setiap cetakan unik.')],
    [t('Collect the edition','Ambil cetakan'), t('Let the prints rest overnight. Collect your posters, gig flyers or folded zines at our studio in five to seven working days after approval.','Kami membiarkan dakwat kering semalaman. Ambil poster, risalah gig atau zin berlipat di studio dalam lima hingga tujuh hari bekerja selepas meluluskan pruf.')]
  ]
  const reset = t('Reset proof','Set semula pruf')
  const body = `
    <header><a class="logo" href="#press"><svg width="43" height="36" viewBox="0 0 43 36" aria-hidden="true"><path d="M1 11q10 -15 20 0t21 0M1 23q10 -15 20 0t21 0" stroke="currentColor" stroke-width="7" fill="none"/></svg>Cap Ombak</a>
      <nav><a href="#press">${t('Ink lab','Makmal dakwat')}</a><a href="#process">${t('Process','Proses')}</a><a href="#studio">${t('Studio','Studio')} ↘</a></nav>
    </header>
    <main>
      <section id="press">
        <div class="intro"><p class="tag">Kuala Terengganu ✳ ${t('Risograph studio','Studio risograf')}</p>
          <h1>${t('Two inks.<br>One wave.','Dua dakwat.<br>Satu ombak.')}</h1>
          <p>${t('Short runs of posters, prints and zines for independent artists. Mix your own two-ink proof below.','Cetakan kecil-kecilan untuk poster, karya seni dan zin artis bebas. Cuba gabungan dua dakwat pada pruf ini.')}</p>
        </div>
        <figure><div class="poster">${poster(t)}</div>
          <figcaption><b>LAUT / 01</b><span>A3 &nbsp; 297 × 420 mm</span></figcaption>
        </figure>
        <div class="tools" aria-label="${t('Print settings','Tetapan cetakan')}">
          ${[1,2].map(i=>`<div class="layer"><label><input type="checkbox" id="layer${i}" checked><span>${t('Ink','Dakwat')} 0${i}</span></label>
          <div class="swatches">${colours.map(([name,hex],k)=>`<button type="button" data-layer="${i}" data-ink="${k}" aria-label="${t('Ink','Dakwat')} ${i} · ${name}" title="${name}" style="--swatch:${hex}" aria-pressed="${i===k+1}"></button>`).join('')}</div></div>`).join('')}
          <div class="paper"><label for="stock">${t('Paper','Kertas')}</label><select id="stock">${papers.map(([name,,gsm],i)=>`<option value="${i}">${name} · ${gsm} gsm</option>`).join('')}</select></div>
          <label for="shift" class="register">${t('Side shift · ink 02','Anjakan sisi · dakwat 02')}<output id="mm" for="shift">+2 mm</output></label>
          <input id="shift" type="range" min="-5" max="5" value="2"/>
          <div class="actions"><p id="formula" role="status"></p><button type="button" id="reset">↺ ${reset}</button></div>
        </div>
      </section>
      <section id="process"><div class="tag">01 / ${t('From file to print','Daripada fail ke cetakan')}</div>
        <h2>${t('Print with us','Cetak bersama kami')}</h2>
        <div class="steps">${process.map(([title,copy],i)=>`<article><b>0${i+1}</b><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>
      </section>
      <section id="studio"><div><div class="tag">02 / ${t('Open studio','Studio terbuka')}</div>
        <h2>${t('Drop by','Jom singgah')} ↘</h2></div>
        <div><h3>Cap Ombak</h3><address>27A, Lorong Ombak Kecil<br>20100 Kuala Terengganu, Terengganu</address>
          <p>${t('Sunday–Thursday · 10 am–5 pm','Ahad–Khamis · 10 pagi–5 petang')}</p><b>cetak@capombak.example</b></div>
      </section>
    </main>
    <footer>© Cap Ombak <a href="#press">${t('Back to the press','Kembali ke mesin cetak')} ↑</a></footer>`
  const css = `
    :root{--night:#141438;--yellow:#ffec4e;--paper:#fffaf0;--pink:#ff588e;--line:2px solid var(--night)}
    body{background:var(--paper);color:var(--night);font:16px/1.5 Arial,Helvetica,sans-serif}
    a{color:inherit;text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:5px}
    header,footer,#studio,.layer,.paper,.register,.actions,figcaption{display:flex;justify-content:space-between;align-items:center;gap:14px}
    header,footer{background:var(--night);color:var(--paper);padding:18px 5vw;font-weight:700}
    .logo,nav,.swatches,.layer label{display:flex;align-items:center;gap:10px}
    .logo{font-weight:1000;letter-spacing:-.055em;color:var(--yellow);font-size:clamp(24px,2.3vw,40px)}
    nav{gap:3vw;font-size:15px}
    #press{background:var(--yellow);border-bottom:var(--line);display:grid;grid-template-columns:1fr 1fr;grid-template-areas:'intro poster' 'tools poster';align-items:center}
    .intro{grid-area:intro;align-self:end;padding:4vw 4vw 0 5vw}
    .tag,figcaption,#formula,footer{font:700 12px/1.45 'Courier New',monospace;letter-spacing:.065em;text-transform:uppercase}
    h1,h2,h3{letter-spacing:-.065em;font-weight:1000;line-height:.94}
    h1{font-size:clamp(40px,6.7vw,144px);margin:20px 0}
    .intro>p:last-child,.steps p,#studio>div:last-child{max-width:45ch;font-size:clamp(16px,1.3vw,22px)}
    figure{grid-area:poster;align-self:stretch;background-color:var(--pink);background-image:radial-gradient(#15143b50 1.1px, transparent 1.4px);background-size:9px 9px;border-left:var(--line);display:grid;align-content:center;justify-items:center;padding:50px 4vw 24px;gap:30px}
    .poster{width:min(80%,560px);transform:rotate(5deg);box-shadow:8px 11px 0 var(--night), 20px 22px 35px #70143d66;background:var(--paper);outline:var(--line)}
    #proof{width:100%;isolation:isolate;--one:#ff4986;--two:#1068eb;--stock:#fff9e7}
    figcaption{background:var(--night);color:white;padding:7px 12px;width:min(90%,535px);flex-wrap:wrap;gap:6px}
    .tools{grid-area:tools;align-self:start;padding:22px 4vw 4vw 5vw;font-size:15px;font-weight:bold}
    .layer,.paper,.register{padding:11px 0;border-top:var(--line);flex-wrap:wrap}
    .layer input{accent-color:var(--night);width:21px;height:21px;margin:0;cursor:pointer}
    .swatches{gap:9px}.swatches button{width:35px;height:35px;background:var(--swatch);border-radius:50%;border:var(--line);padding:0}
    .swatches button[aria-pressed=true]{outline:2px solid var(--night);outline-offset:2px}
    .swatches button:hover{transform:translateY(-2px)}
    .paper select,#reset{padding:6px 11px;border:var(--line);background:var(--paper);border-radius:0;max-width:100%}
    #shift{width:100%;margin:0;accent-color:var(--night);cursor:ew-resize}
    .actions{margin-top:16px;flex-wrap:wrap}#reset{background:var(--night);color:white;min-height:42px}#reset:hover{background:#333267}
    :focus-visible{outline:3px dashed currentColor!important;outline-offset:4px}
    #process,#studio{padding:5vw}h2{font-size:clamp(42px,6.5vw,117px);margin:24px 0}
    .steps{display:grid;grid-template-columns:repeat(3,1fr);gap:4vw;margin-top:40px}
    article{border-top:var(--line);padding:18px 0}
    article b{display:inline-block;background:var(--yellow);border:var(--line);border-radius:50%;padding:9px 18px;transform:rotate(-12deg)}
    article:nth-child(2) b{background:var(--pink)}article:nth-child(3) b{background:#65d1fb}
    h3{font-size:clamp(26px,2.4vw,48px);margin:18px 0;letter-spacing:-.04em;line-height:1.05}
    #studio{border-top:var(--line);background:#66dafb}address{font-style:normal}#studio p{margin:12px 0}footer a{text-align:right}
    @media(max-width:850px){
      #press{grid-template-columns:1fr;grid-template-areas:'intro' 'poster' 'tools'}
      .intro,.tools,#process,#studio{padding:28px 6vw}h1{font-size:13vw}
      figure{padding:30px 12px 17px;border:0;border-block:var(--line);gap:24px}
      .poster{width:min(64%,350px)}figcaption{max-width:380px}
      .steps{grid-template-columns:1fr;gap:15px}#studio,header{align-items:flex-start;flex-direction:column}nav{justify-content:space-between;width:100%;flex-wrap:wrap;font-size:14px}
      .swatches button{width:34px;height:34px}.layer,.paper{gap:10px}
    }
  `
  const script = `
    const colours = ${JSON.stringify(colours)};
    const papers = ${JSON.stringify(papers)};
    const find = id => document.getElementById(id);
    const swatches = document.querySelectorAll('[data-ink]');
    const selected = [0,1];
    function update(){
      const visible = [];
      selected.forEach((k,i) => {
        const layer = i+1;
        const enabled = find('layer'+layer).checked;
        find('proof').style.setProperty(i===0?'--one':'--two',colours[k][1]);
        find('ink'+layer).setAttribute('visibility',enabled?'visible':'hidden');
        if (enabled) visible.push(colours[k][0]);
      });
      swatches.forEach(b => b.setAttribute('aria-pressed', String(selected[b.dataset.layer-1]===Number(b.dataset.ink))));
      find('proof').style.setProperty('--stock',papers[find('stock').value][1]);
      const shift = Number(find('shift').value);
      find('ink2').setAttribute('transform','translate('+(shift*420/297)+' 0)');
      find('mm').textContent = (shift>0?'+':'') + shift + ' mm';
      find('formula').textContent = visible.join(' + ') || ${JSON.stringify(t('Paper only','Kertas sahaja'))};
    }
    swatches.forEach(b => b.onclick = () => {
      selected[b.dataset.layer-1]=Number(b.dataset.ink);
      find('layer'+b.dataset.layer).checked=true;
      update();
    });
    ['shift','layer1','layer2','stock'].forEach(id=>find(id).oninput=update);
    find('reset').onclick = () => {
      selected[0]=0; selected[1]=1;
      find('layer1').checked=find('layer2').checked=true;
      find('stock').value='0';
      find('shift').value='2';
      update();
    };
    update();
  `
  return {body,css,script}
}
