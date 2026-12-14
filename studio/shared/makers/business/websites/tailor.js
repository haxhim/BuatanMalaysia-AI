export function tailor(t) {
  const fabrics = [
    [t('Mulberry','Mulberi'),t('Cotton voile','Voal kapas'),'#83435d','#58283e','#b87588','#ffcfbc',0],
    [t('Pandan','Pandan'),t('Linen blend','Campuran linen'),'#557069','#30483e','#84998a','#ffe2ab',65],
    [t('Nutmeg','Pala'),t('Silk satin','Satin sutera'),'#c07958','#8e4438','#f0ad80','#fff1d1',130]
  ]
  const cuts = [
    [t('Classic kurung','Kurung tradisional'),t('A loose, straight tunic with side gussets and a front pleat skirt.','Baju berpotongan lurus dan longgar dengan pesak sisi dan kain lipat depan.'),380],
    [t('Modern kurung','Kurung moden'),t('A shaped waist, tapered sleeves and a slim skirt with a back pleat.','Pinggang berlekuk, lengan tirus dan kain ramping dengan lipat belakang.'),420],
    [t('Short Kedah','Kurung Kedah'),t('A boxy, hip-length top with three-quarter sleeves and a wrapped sarong.','Baju longgar paras pinggul dengan lengan tiga suku dan kain sarung berselisih.'),340]
  ]
  const emblem = '<svg viewBox="0 0 48 48" width="41" aria-hidden="true">'+[0,45,90,135].map(a=>`<ellipse cx="24" cy="24" rx="8" ry="22" transform="rotate(${a} 24 24)" stroke="currentColor" fill="none"/>`).join('')+'</svg>'
  const garment = `<svg class="dress" viewBox="0 0 470 630" role="img" aria-label="${t('Kurung on a brass hanger','Baju kurung pada penyangkut loyang')}">
    <defs>
      <linearGradient id="cloth"><stop stop-color="var(--shade)"/><stop offset=".15" stop-color="var(--tone)"/><stop offset=".24" stop-color="var(--light)"/><stop offset=".31" stop-color="var(--tone)"/><stop offset=".65" stop-color="var(--tone)"/><stop offset=".82" stop-color="var(--shade)"/><stop offset=".91" stop-color="var(--tone)"/><stop offset="1" stop-color="var(--shade)"/></linearGradient>
      <pattern id="sulam" width="36" height="42" patternUnits="userSpaceOnUse">
        <path d="M18 0Q19 18 36 21Q19 24 18 42Q17 24 0 21Q17 18 18 0Z" fill="none" stroke="var(--thread)" stroke-width=".7"/>
        <path d="M18 12L21 19L27 21L21 23L18 30L15 23L9 21L15 19Z" fill="var(--thread)"/><circle r="3" fill="var(--thread)"/>
      </pattern>
      <pattern id="border" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 8L8 1 16 8 8 15Z" stroke="var(--thread)" fill="none"/><circle cx="8" cy="8" r="2" fill="var(--thread)"/></pattern>
      <g id="sprig" stroke="var(--thread)" fill="var(--thread)"><path d="M0 0q22-26 0-51q-8-11 1-24M10-23q1-15 19-20" fill="none"/><path d="M8-13q12-18 21-12q-5 9-21 12M10-25Q-4-25-6-42Q9-36 10-25M6-46q12-6 9-17Q5-55 6-46"/>${[0,72,144,216,288].map(a=>`<ellipse cx="28" cy="-49" rx="2.5" ry="5" transform="rotate(${a} 28 -43)"/>`).join('')}</g>
    </defs>
    <path d="M31 565V222A204 204 0 0 1 439 222V565Z" fill="#eacdc4"/>
    <path d="M19 567V222A216 216 0 0 1 451 222V567" stroke="#bc8f85" fill="none"/>
    <ellipse cx="235" cy="596" rx="131" ry="10" fill="#c59592" opacity=".38"/>
    <path d="M235 0V48M221 50a15 15 0 1 1 21 14l-7 7v16l-107 42h214L235 87" stroke="#97714b" stroke-width="4" fill="none"/><circle cx="235" cy="41" r="6" fill="#b08a51"/>
    ${[
      ['M135 122L191 103Q235 138 279 103L335 122L319 217L348 384Q230 399 122 384L151 217Z','M135 122L93 162L39 333L97 351L155 210','M166 298L137 572Q230 583 333 572L304 298Z',385],
      ['M148 123L191 103Q235 138 279 103L322 123Q277 246 307 281L337 358Q232 374 133 358L163 281Q193 246 148 123Z','M148 123L113 163L61 333L99 344L165 213','M159 298L156 572Q230 580 314 572L311 298Z',359],
      ['M122 122L191 103Q235 138 279 103L348 122L339 190L350 283Q235 294 120 283L131 190Z','M122 122L82 157L40 259L107 285L150 195','M151 254L132 572Q230 580 338 572L319 254Z',284]
    ].map(([top,arm,skirt,y],i)=>`<g class="shape s${i}">
      <path d="${skirt}" fill="url(#cloth)"/><path d="${skirt}" fill="url(#sulam)" opacity=".62"/>
      <path d="${['M228 378L194 576H258Z','M177 352L168 573L188 574Z','M302 277L190 576H151Z'][i]}" fill="var(--shade)" opacity=".5"/>
      <path d="M157 547Q235 553 313 547" stroke="url(#border)" stroke-width="17" fill="none"/>
      ${[false,true].map(f=>`<g transform="${f?'translate(470 0) scale(-1 1)':'translate(0)'}"><path d="${arm}" fill="url(#cloth)"/><path d="${arm}" fill="url(#sulam)" opacity=".34"/></g>`).join('')}
      <path d="${top}" fill="url(#cloth)"/><path d="${top}" fill="url(#sulam)" opacity=".12"/>
      <path d="M190 104Q200 138 229 135L235 166L241 135Q270 138 280 104M140 ${y-11}Q235 ${y+4} 330 ${y-11}" stroke="var(--thread)" stroke-width="2" fill="none"/>
      <circle cx="235" cy="130" r="5" fill="var(--thread)"/>
      ${[0,1,2,3,4].map(j=>`<use href="#sprig" transform="translate(${157+j*36} ${y-18+Math.sin(j*Math.PI/4)*7}) scale(.83)"/>`).join('')}
    </g>`).join('')}
  </svg>`
  const body = `<header><div class="brand">${emblem} SURI</div><nav><a href="#collection">${t('Collection','Koleksi')}</a><a href="#fit">${t('Fit guide','Panduan saiz')}</a><a href="#visit">${t('Visit','Lokasi')}</a></nav></header>
  <main><section class="hero" id="collection" data-cut="0" data-fabric="0"><div class="intro"><small>${t('Made to measure · Melaka','Jahitan tempahan · Melaka')}</small><h1>${t('The','Seri')} <i>Seruni</i></h1><p>${t('From a bolt of cloth to a kurung cut for you. Start with a silhouette and a shade.','Dari segulung kain menjadi kurung mengikut ukuran anda. Pilih potongan dan warna kegemaran.')}</p></div>
  <figure>${garment}<figcaption id="caption">01 / 03 · ${fabrics[0][0]} · ${fabrics[0][1]}</figcaption></figure>
  <div class="options"><fieldset><legend>${t('01  /  Cut','01  /  Potongan')}</legend><div class="row">${cuts.map(([name],i)=>`<button class="cut" data-i="${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div></fieldset>
  <p id="description">${cuts[0][1]}</p><fieldset><legend>${t('02  /  Fabric','02  /  Fabrik')}</legend><div class="row fabrics">${fabrics.map(([name],i)=>`<button class="fabric" data-i="${i}" aria-pressed="${!i}"><span></span>${name}</button>`).join('')}</div></fieldset>
  <div class="summary" aria-live="polite"><div><small>${t('Starting price','Harga bermula')}</small><strong id="price">RM 380</strong></div><a href="#visit">${t('First fitting','Sesi ukuran')} ↘</a></div></div></section>
  <section id="fit"><div><small>Suri / 02</small><h2>${t('A little room to move','Ruang untuk bergerak')}</h2><p>${t('Lay a favourite kurung flat. Measure from armpit to armpit and double the width. Compare with these finished garment measurements.','Bentangkan baju kurung kegemaran anda. Ukur dari ketiak ke ketiak dan gandakan lebarnya. Bandingkan dengan ukuran baju siap di sini.')}</p></div>
  <div><button id="unit">${t('Show in inches','Papar dalam inci')}</button><table><caption>${t('Classic kurung','Kurung tradisional')} · <span id="units">cm</span></caption><thead><tr>${t(['Size','Chest','Hips','Length'],['Saiz','Dada','Pinggul','Labuh']).map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${['S','M','L','XL'].map((s,i)=>`<tr><th>${s}</th>${[94+i*6,104+i*6,96+i*2].map(n=>`<td data-cm="${n}">${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section></main>
  <footer id="visit"><div><small>Atelier Suri</small><h2>${t('Your first fitting','Sesi ukuran pertama')}</h2><p>${t('Email your fabric and cut choices to arrange a 30-minute visit. Allow four weeks for hand finishing.','E-mel pilihan fabrik dan potongan anda untuk menetapkan sesi 30 minit. Tempoh jahitan tangan ialah empat minggu.')}</p></div><div><strong>hello@suri.example</strong><p>12, Lorong Seruni, Bukit Baru<br>75150 Melaka</p><p>${t('Tuesday to Saturday, 10 am – 6 pm','Selasa hingga Sabtu, 10 pagi – 6 petang')}</p></div></footer>`
  const css = `
    body{font:16px/1.55 Arial,sans-serif;background:#fbf4ef;color:#50283b}header,section,footer{padding:clamp(26px,5vw,88px) max(6vw,calc((100vw - 1300px)/2))}header,nav,.brand,.row,.summary{display:flex;align-items:center;flex-wrap:wrap;gap:12px}header,.summary{justify-content:space-between}header{padding-block:18px;border-bottom:1px solid #dbc4be}nav{gap:clamp(10px,3vw,44px);font-size:.89rem}a{color:inherit;text-decoration:none}nav a:hover{text-decoration:underline}.brand{font:30px Georgia,serif;letter-spacing:.19em}
    .hero,#fit,footer{display:grid;grid-template-columns:1fr 1fr;gap:28px 7vw;align-items:center}.hero{grid-template-rows:auto auto}.intro{align-self:end}.options{align-self:start}figure{grid-row:1/3;grid-column:2;position:relative}figcaption{font:italic 18px Georgia;text-align:center}.dress{width:100%;max-height:720px}.shape{display:none}
    ${fabrics.map(([,,tone,shade,light,thread],i)=>`.hero[data-fabric="${i}"],.fabric[data-i="${i}"]{--tone:${tone};--shade:${shade};--light:${light};--thread:${thread}}[data-cut="${i}"] .s${i}{display:inline}`).join('')}
    small,legend,caption{font:bold 11px/1.6 Arial;letter-spacing:.15em;text-transform:uppercase}h1,h2,strong{font:normal clamp(52px,6vw,96px)/1.04 Georgia,serif;letter-spacing:-.045em;margin:12px 0 20px}h2{font-size:clamp(34px,4vw,62px)}i{color:#974b65}p{max-width:48ch;opacity:.84}fieldset{padding:0;margin:0;border:none}legend{padding:0 0 10px}button{background:none;border:none;padding:0;font-size:14px}.cut{padding:10px 14px;border:1px solid #cbb2b0;border-radius:30px}.cut[aria-pressed=true],.summary a{background:#57273e;color:white;border-color:#57273e}button:hover,.summary a:hover{opacity:.76}#description{font-size:14px;margin:12px 0 22px}.fabric{text-align:center}.fabrics{gap:23px}.fabric span{display:block;margin:5px auto 9px;width:46px;height:46px;border-radius:50%;background:repeating-linear-gradient(55deg,transparent 0 3px,#fff2 3px 4px),linear-gradient(110deg,var(--shade),var(--light),var(--tone),var(--shade))}.fabric[aria-pressed=true] span{outline:1px solid;outline-offset:4px}.summary{margin-top:28px;padding-top:19px;border-top:1px solid #dbc4be}.summary a{padding:15px 22px;border-radius:40px}strong{font-size:clamp(24px,2.4vw,38px);display:block;margin:5px 0}
    #fit{background:#f2e2db}table{border-collapse:collapse;width:100%;text-align:left;font-size:14px}caption{text-align:left;padding:14px 0}th,td{padding:9px 3px;border-bottom:1px solid #d0b3ae}#unit{text-decoration:underline;text-underline-offset:4px}footer{background:#442235;color:#fff2ed}footer p{margin-top:15px}
    @media(max-width:760px){.hero,#fit,footer{grid-template-columns:1fr}figure{grid-area:auto}.dress{max-height:400px}.row{gap:8px}.fabrics{gap:17px}.cut{padding:9px 11px}header{gap:8px 20px}h1{font-size:clamp(43px,10vw,67px)}}
  `
  const script = `(() => {
    const fabrics=${JSON.stringify(fabrics)}, cuts=${JSON.stringify(cuts)}
    const hero=document.querySelector('.hero')
    for(const type of ['cut','fabric']) {
      const buttons=hero.querySelectorAll('.'+type)
      buttons.forEach(button=>button.addEventListener('click',()=>{
        hero.dataset[type]=button.dataset.i
        buttons.forEach(other=>other.setAttribute('aria-pressed',String(button===other)))
        const cut=cuts[hero.dataset.cut], fabric=fabrics[hero.dataset.fabric]
        document.getElementById('price').textContent='RM '+(cut[2]+fabric[6])
        document.getElementById('description').textContent=cut[1]
        document.getElementById('caption').textContent='0'+(+hero.dataset.cut+1)+' / 03 · '+fabric[0]+' · '+fabric[1]
      }))
    }
    let inches=false
    const unit=document.getElementById('unit')
    unit.addEventListener('click',()=>{
      inches=!inches
      unit.textContent=inches?'${t('Show in centimetres','Papar dalam sentimeter')}':'${t('Show in inches','Papar dalam inci')}'
      document.getElementById('units').textContent=inches?'${t('in','inci')}':'cm'
      document.querySelectorAll('[data-cm]').forEach(cell=>cell.textContent=inches?(cell.dataset.cm/2.54).toFixed(1):cell.dataset.cm)
    })
  })()`
  return {body,css,script}
}
