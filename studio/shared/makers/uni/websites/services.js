// Fictional campus services. Each generated site works entirely in the current tab.
function dishArt(kind) {
  const shadow = '<ellipse cx="158" cy="119" rx="110" ry="72" fill="#502246" opacity=".16"/>'
  const plate = '<ellipse cx="150" cy="108" rx="111" ry="75" fill="#fff6df"/><ellipse cx="150" cy="108" rx="98" ry="64" fill="none" stroke="#f98056" stroke-width="3"/>'
  const cucumber = '<g fill="#cff17a" stroke="#267453" stroke-width="4"><ellipse rx="21" ry="16"/><path d="M-8 0h4m5-6v3m4 7h3" stroke-width="2"/></g>'
  const egg = '<path fill="#fff" d="M-40 7q-9-22 12-29 9-17 36-9 31-2 32 25 14 21-13 30-15 17-40 6-34 1-27-23"/><circle r="18" fill="#ffaf12"/><path d="M-10-6q3-6 11-6" stroke="#fff996" stroke-width="5" fill="none"/>'
  const drawings = [
    plate + '<path fill="#217656" d="M48 97 157 35 247 118 142 175z"/><path fill="#eb4928" d="M70 104Q81 47 157 56T198 134Q135 178 70 104"/><path fill="#fff1ca" d="M91 107Q99 39 158 53Q198 57 201 105Q155 144 91 107"/>' +
      Array.from({length:22},(_,i)=>`<path d="M${115+i*29%65} ${64+i*13%44}l3 2" stroke="#e7c08a" stroke-width="3"/>`).join('') +
      '<g transform="translate(108 90) scale(.87)">'+egg+'</g><g transform="translate(205 91)">'+cucumber+'</g><g transform="translate(203 111)">'+cucumber+'</g><g fill="#893926"><ellipse cx="158" cy="127" rx="9" ry="5"/><ellipse cx="142" cy="134" rx="8" ry="5"/><ellipse cx="157" cy="142" rx="7" ry="5"/></g>',
    plate + Array.from({length:3},(_,i)=>`<g transform="translate(${82+i*47} ${70+i*8}) rotate(-27)"><path d="M0 0v123" stroke="#894e2b" stroke-width="6"/>${[0,1,2].map(j=>`<g transform="translate(0 ${j*25})"><rect x="-17" y="-4" width="36" height="30" rx="11" fill="#c54a22"/><path d="M-10 4H9M-9 13H5" stroke="#74231b" stroke-width="4"/></g>`).join('')}</g>`).join('')+
      '<ellipse cx="222" cy="87" rx="31" ry="23" fill="#8a4026" stroke="#ffefd1" stroke-width="8"/><path d="M205 86q15-12 29-5" stroke="#fc9a5c" stroke-width="5" fill="none"/>',
    plate + '<ellipse cx="150" cy="107" rx="90" ry="53" fill="#a34324"/>' +
      Array.from({length:9},(_,i)=>`<path d="M${90+i*2} 87q40-55 50 6t44-19q50 25 1 57t-91-6q-14-21 22-14t54-16" transform="rotate(${i*16-58} 150 108) scale(.91) translate(14 10)" fill="none" stroke="${i%2?'#ffbc45':'#d57025'}" stroke-width="6"/>`).join('') +
      '<g transform="translate(151 85) scale(.8)">'+egg+'</g><path d="M94 94l-8 14m31 19 13 1m52 4 13-14m13-30 8 6" stroke="#33903c" stroke-width="9"/>',
    plate + [0,1,2].map((i)=>`<g transform="translate(${95+i*17} ${76+i*25}) rotate(-19)"><path d="M-24-17H93l10 27L87 25H-15l-12-16z" fill="#d5722a"/><path d="M-25-23H91l8 30-13 5H-19z" fill="#ffd467"/><path d="M-16-16l11 17m16-18 11 18m15-18 12 18m15-18 12 17" stroke="#efa237" stroke-width="5"/></g>`).join(''),
    '<path d="M98 65h105l-11 111Q156 194 109 176z" fill="#fffbe1"/><path d="M104 82h93l-11 89q-38 15-72 0z" fill="#bd5a24"/><ellipse cx="150" cy="83" rx="47" ry="12" fill="#ffb34b"/><path d="M164 104l19-79 29-9" stroke="#18704e" stroke-width="10" fill="none"/><path fill="#ffdc90" d="M119 87l17-4 6 16-18 6zm29 30 11-11 15 17-11 8zm5-45 16-13 12 15-18 9z"/><ellipse cx="150" cy="65" rx="52" ry="12" fill="none" stroke="#fffbe1" stroke-width="5"/><path d="M120 112l5 42" stroke="#fff4dd" stroke-width="5"/>',
    '<ellipse cx="151" cy="163" rx="59" ry="15" fill="#15473c"/><path d="M57 97q17 67 94 67t93-67" fill="#217656"/><ellipse cx="150" cy="98" rx="94" ry="39" fill="#fffbe4"/><ellipse cx="150" cy="99" rx="84" ry="31" fill="#a54c33"/><path d="M75 95q28-95 92-54 34 5 50 59-66 47-142-5" fill="#fff5d7"/><path d="M91 80q54-58 103-3M108 98q50-38 86-5" stroke="#e6844b" stroke-width="10" fill="none"/><path d="M95 96q21 17 36 3m-17 12q21 12 29 1m25-52q19-8 22 7" fill="none" stroke="#57b845" stroke-width="9"/><g fill="#882739"><circle cx="165" cy="98" r="9"/><circle cx="179" cy="109" r="7"/><circle cx="189" cy="95" r="8"/></g>'
  ]
  return `<svg viewBox="0 0 300 204" aria-hidden="true" stroke-linecap="round">${shadow}${drawings[kind]}</svg>`
}

export function dining(t) {
  const title=t('Saji Sore • Campus night market','Saji Sore • Pasar malam kampus')
  const items=[
    ['A01','Dapur Kak Ima',t('Nasi lemak with egg','Nasi lemak telur'),t('Coconut rice, cucumber & sweet sambal','Nasi santan, timun dan sambal manis'),5,1],
    ['A04','Bara Lima',t('Chicken satay','Sate ayam'),t('Five skewers with peanut sauce','Lima cucuk dengan kuah kacang'),6.5,2],
    ['B02','Mi Tok Wan',t('Fried noodles','Mi goreng'),t('Wok-fried noodles with tofu & egg','Mi goreng kuali dengan tauhu dan telur'),5.5,1],
    ['B05','Apam Bulan',t('Apam balik','Apam balik'),t('Two slices with corn & crushed peanuts','Dua potong dengan jagung dan kacang tumbuk'),3,2],
    ['C01','Kedai Awan',t('Iced milk tea','Teh ais'),t('Black tea with condensed milk, 350 ml','Teh hitam dengan susu pekat, 350 ml'),2.5,3],
    ['C03','Embun',t('Pandan cendol','Cendol pandan'),t('Palm sugar, red beans & shaved ice','Gula Melaka, kacang merah dan ais kisar'),4,3]
  ]
  const groups=[t('Everything','Semua'),t('Meals','Hidangan utama'),t('Snacks','Kudapan'),t('To cool off','Penyejuk tekak')]
  const body=`<header><b>✳ Saji Sore</b><a href="#bag">${t('My bag','Beg saya')} · <span id="count">0</span></a></header>
    <main><section class="banner"><div class="intro"><b>✳ ${t('THURSDAYS','SETIAP KHAMIS')} / 17:30 – 21:30</b>
    <h1>${t('Campus night market','Pasar malam kampus')}</h1>
    <p>${t('Meet at Dataran Saga, next to the student centre. Find your favourites before you go.','Jumpa di Dataran Saga, sebelah pusat pelajar. Pilih juadah kegemaran sebelum bertolak.')}</p>
    <a href="#menu">${t('Browse stalls','Lihat gerai')} ↓</a></div>
    <div class="special">${dishArt(0)}<strong>RM 5<small>A01</small></strong><i>✦</i><i>✦</i></div></section>
    <div class="market" id="menu"><section class="stalls"><h2>${t('On the menu','Menu malam ini')}</h2>
    <nav>${groups.map((g,i)=>`<button type="button" data-food="${i}" aria-pressed="${!i}">${g}</button>`).join('')}</nav>
    <div class="foods">${items.map(([no,stall,name,desc,price,group],i)=>`<article data-group="${group}"><div class="pic">${dishArt(i)}<small>${no}</small></div><div class="copy"><small>${stall}</small><h3>${name}</h3><p>${desc}</p><div class="cost"><b>RM ${price.toFixed(2)}</b><button data-add="${i}" aria-label="${t('Add','Tambah')} ${name}">+ ${t('Add','Tambah')}</button></div></div></article>`).join('')}</div></section>
    <aside id="bag"><h2>${t('My bag','Beg saya')}</h2><p id="empty">${t('Pick a dish to start planning.','Pilih hidangan untuk mula merancang.')}</p>
    ${items.map(([no,,name],i)=>`<div class="line" data-line="${i}" hidden><strong>${no} · ${name}</strong><div><button data-less="${i}" aria-label="${t('Reduce','Kurangkan')} ${name}">−</button><output>0</output><button data-more="${i}" aria-label="${t('Add','Tambah')} ${name}">+</button><b></b></div></div>`).join('')}
    <div class="sum">${t('Total','Jumlah')} <strong id="total" aria-live="polite">RM 0.00</strong></div>
    <label for="pickup">${t('When will you arrive?','Bila anda akan tiba?')}</label><select id="pickup">${Array.from({length:8},(_,i)=>`<option>${17+Math.floor((i+1)/2)}:${i%2?'00':'30'}</option>`).join('')}</select>
    <button id="plan" disabled>${t('Plan my stops','Rancang persinggahan')} →</button>
    <div id="receipt" role="status" hidden></div><p class="note">${t('Sample market. This list stays on this page. No orders or payments are sent.','Contoh pasar malam. Senarai ini kekal di halaman ini. Tiada pesanan atau bayaran dihantar.')}</p></aside></div></main>
    <footer>✳ Saji Sore · ${t('Student traders collective','Koperasi peniaga siswa')} · Dataran Saga</footer>`
  const css=`
    body{background:#fff5de;color:#391c35}header,.banner,.market,footer{padding-inline:max(5vw,calc((100vw - 1240px)/2))}
    header,.cost,.sum,.line div{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    header{padding-block:16px;background:#ffca40}header b{font:900 italic clamp(24px,3vw,34px) Georgia;letter-spacing:-1px}
    a,button{display:inline-block;border:2px solid #391c35;border-radius:3em;background:#fff9ea;padding:8px 16px;text-decoration:none;color:inherit;font-weight:800}
    header a,#plan,.cost button,nav button[aria-pressed=true]{background:#391c35;color:#fff8e3}
    .banner{display:grid;grid-template-columns:1fr 44%;color:#fff8eb;background:#b62828;align-items:center;padding-block:clamp(35px,5vw,72px);position:relative;overflow-x:clip}
    .banner:after{content:"";position:absolute;inset:auto 0 -11px;height:12px;background:radial-gradient(circle at 50% 0,#b62828 11px,transparent 12px) 0 0/24px 12px}
    .intro b,small{font:bold 14px/1.3 ui-monospace,monospace;letter-spacing:.04em}.intro b{color:#ffdc78}
    h1,h2,h3{font-family:Georgia,serif;font-weight:bold;letter-spacing:-.05em;line-height:1}h1{font-size:clamp(42px,6.8vw,94px);line-height:.94;margin:18px 0}h2{font-size:clamp(28px,3.4vw,45px)}h3{font-size:25px;margin:6px 0}
    .intro p{max-width:41ch;font-size:17px}.intro a{margin-top:22px;color:#391c35;background:#ffcd43;box-shadow:3px 4px #391c35;padding:10px 24px}
    .special{position:relative;background:repeating-conic-gradient(#bb3228 0deg 11deg,transparent 11deg 22deg);border-radius:50%}.special svg{width:100%;transform:rotate(-13deg) scale(1.1)}
    .special strong{position:absolute;right:3%;bottom:3%;background:#ffca40;color:#391c35;border:3px solid;border-radius:50%;aspect-ratio:1;display:grid;align-content:center;text-align:center;width:25%;font:900 clamp(17px,2.7vw,36px)/1 Georgia;transform:rotate(12deg)}
    .special small{display:block}.special i{position:absolute;left:5%;top:5%;font:clamp(24px,5vw,76px)/1 Georgia;color:#ffca40}.special i+i{left:87%;top:6%;font-size:40px}
    .market{display:grid;grid-template-columns:1fr minmax(286px,28%);gap:4%;padding-block:62px;align-items:start}
    nav{display:flex;flex-wrap:wrap;gap:6px;margin:22px 0}nav button{font-size:14px;padding:8px 13px}.foods{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr));gap:18px}
    article,aside{border:2px solid;border-radius:19px;background:#fffbef;overflow:hidden;box-shadow:3px 4px #391c35}
    article,.copy{display:flex;flex-direction:column}.pic{position:relative;background:#ffc6aa}.pic svg{height:160px;margin:auto;width:100%}.pic small{position:absolute;top:10px;left:10px;padding:3px 8px;background:#fff9eb;border-radius:8px}
    article:nth-child(3n+2) .pic{background:#c7dbac}article:nth-child(3n) .pic{background:#ffdc87}
    .copy{padding:16px;flex:1}.copy p{margin-bottom:20px}.copy small{color:#a83220}.cost{margin-top:auto}.cost button{padding:7px 13px;font-size:14px}
    aside{padding:21px;background:#ffda74}aside h2{font-size:32px;border-bottom:2px dashed;padding-bottom:16px}aside p{padding-top:16px}
    .line{border-bottom:1px dashed;padding:14px 0}.line div{margin-top:7px}.line button{width:34px;height:34px;padding:0}.line b{margin-left:auto}
    .sum{font-size:20px;margin:22px 0}.note{font-size:14px}select,#plan{display:block;width:100%;border:2px solid;border-radius:10px;margin-top:8px;padding:10px 12px;background:#fff9eb}#plan{background:#391c35;border-color:#391c35}
    #receipt{margin-top:15px;white-space:pre-line;background:#fff9eb;border-radius:8px;padding:14px;font:700 14px/1.7 monospace}
    button:disabled{opacity:.55;cursor:default}button:enabled:hover,a:hover{transform:translateY(-2px);box-shadow:0 2px #391c35}footer{padding-block:30px;background:#391c35;color:#fff7dc}
    @media(max-width:850px){.market{grid-template-columns:1fr;gap:32px}.special strong{width:29%}}
    @media(max-width:630px){.banner{grid-template-columns:1fr}.special{width:min(92%,320px);margin:8px auto 0}.special strong{font-size:22px}h1{font-size:clamp(39px,13.5vw,70px)}.intro b{font-size:12px}header a{font-size:14px;padding:6px 10px}.market{padding-block:45px}}
  `
  const script=`
    const items=${JSON.stringify(items)}, quantities=items.map(()=>0);
    const get=id=>document.getElementById(id), receipt=get('receipt');
    function update(){
      let count=0,total=0;
      quantities.forEach((qty,i)=>{
        const line=document.querySelector('[data-line="'+i+'"]');
        line.hidden=!qty;
        line.querySelector('output').textContent=qty;
        line.querySelector('b').textContent='RM '+(items[i][4]*qty).toFixed(2);
        line.querySelector('[data-more]').disabled=document.querySelector('[data-add="'+i+'"]').disabled=qty>=20;
        count+=qty; total+=items[i][4]*qty;
      });
      get('count').textContent=count;
      get('total').textContent='RM '+total.toFixed(2);
      get('plan').disabled=!count;
      get('empty').hidden=!!count;
      receipt.hidden=true;
    }
    for(const key of ['add','less','more']){
      document.querySelectorAll('[data-'+key+']').forEach(btn=>btn.onclick=()=>{
        const i=Number(btn.dataset[key]);
        quantities[i]=Math.min(20,Math.max(0,quantities[i]+(key==='less'?-1:1)));
        update();
      });
    }
    document.querySelectorAll('[data-food]').forEach(btn=>btn.onclick=()=>{
      document.querySelectorAll('[data-food]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      document.querySelectorAll('[data-group]').forEach(card=>card.hidden=btn.dataset.food!=='0'&&btn.dataset.food!==card.dataset.group);
    });
    get('pickup').onchange=()=>receipt.hidden=true;
    get('plan').onclick=()=>{
      const list=items.map(([no,stall,name],i)=>quantities[i]?no+' · '+stall+' — '+name+' × '+quantities[i]:'').filter(Boolean);
      receipt.textContent=['${t('Arrive at','Tiba pada')} '+get('pickup').value,...list,get('total').textContent].join('\\n');
      receipt.hidden=false;
    };
  `
  return {title,body,css,script}
}

function transitMap(stops) {
  const blocks=[[42,175,88,58],[156,176,120,53],[275,29,42,100],[357,270,93,57],[468,258,22,90],[510,258,79,90],[134,338,75,30],[5,340,101,65],[399,5,92,35]]
  const trees=[[64,139],[93,144],[136,133],[224,124],[254,138],[177,240],[359,47],[586,153],[606,176],[385,333],[406,341],[428,331],[451,346],[272,352],[245,362],[327,276],[569,241],[28,255]]
  return `<div class="map"><svg viewBox="0 0 640 390" aria-hidden="true">
  <rect width="640" height="390" fill="#e0f0ec"/>
  <path d="M0 0H204Q285 90 164 135L0 161M640 368H488L600 175 640 154ZM271 390l91-58 128 58" fill="#b8e4b8"/>
  <path d="M123-33Q190 73 112 103T-25 43M255 413Q282 325 369 318T534 407" stroke="#8ad6e9" stroke-width="51" fill="none"/>
  <g stroke="white" stroke-width="14" fill="none"><path d="M24 0V390M0 243H298L338 154H640M0 312H640M297 390L343 237H640M482 390V0M230 0V164L0 160M640 61H331V0M137 170V390"/></g>
  ${blocks.map(([x,y,w,h])=>`<rect x="${x}" y="${y+5}" width="${w}" height="${h}" fill="#bfcfda" rx="5"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#d2dfe5"/>`).join('')}
  ${trees.map(([x,y])=>`<g transform="translate(${x} ${y})"><circle r="9" fill="#62b890"/><circle r="7" cx="-2" cy="-3" fill="#86d29a"/></g>`).join('')}
  <g transform="translate(66 31) rotate(-12 63 39)"><rect width="135" height="83" rx="41" fill="#fc9971"/><rect x="8" y="8" width="119" height="67" rx="33" fill="#84c686" stroke="white" stroke-width="2"/><path d="M25 15h85v52H25zM67 15v52" fill="none" stroke="white"/><circle cx="67" cy="41" r="12" fill="none" stroke="white"/></g>
  <g stroke-linecap="round" fill="none"><polyline points="${stops.map(s=>s.slice(1,3).join(',')).join(' ')}" stroke="#fff" stroke-width="24" stroke-linejoin="round"/>
  ${stops.slice(1).map((s,i)=>`<path data-section="${i}" d="M${stops[i][1]} ${stops[i][2]}L${s[1]} ${s[2]}" stroke-width="13"/>`).join('')}</g>
  ${stops.map(([name,x,y,dy])=>`<text x="${x}" y="${y+dy}" fill="#102744" stroke="#f8fffc" stroke-width="7" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" font-weight="800" font-size="21">${name}</text>`).join('')}
  <g transform="translate(610 35)" fill="#142b45"><path d="M0-14 9 10 0 5-9 10z"/><text y="27" text-anchor="middle" font-weight="800">N</text></g></svg>
  ${stops.map(([name,x,y],i)=>`<button class="pin" data-stop="${i}" style="left:${x/6.4}%;top:${y/3.9}%" aria-label="${i+1} · ${name}">${i+1}</button>`).join('')}</div>`
}

export function shuttle(t) {
  const title=t('Lintas • Campus shuttle','Lintas • Bas kampus')
  const stops=[
    [t('West Gate','Pintu Barat'),82,282,50],['Kolej Ara',237,282,50],
    [t('Library','Pustaka'),329,190,-34],[t('Student Hub','Pusat Siswa'),482,190,53],
    [t('Science','Sains'),548,90,-34],[t('Stadium','Stadium'),368,90,-33]
  ]
  const options=i=>stops.map(([name],j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1}. ${name}</option>`).join('')
  const times=Array.from({length:31},(_,i)=>String(7+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'))
  const body=`<header><b><i>⇆</i> LINTAS</b><a href="#schedule">${t('Timetable','Jadual bas')} ↘</a></header>
    <main><section class="mast"><div><small>U1 &nbsp; / &nbsp; ${t('JELUTONG CAMPUS','KAMPUS JELUTONG')}</small><h1>${t('Campus shuttle','Bas kampus')}</h1>
    <p>${t('Free every day · Every 30 minutes · 6 stops','Percuma setiap hari · Setiap 30 minit · 6 hentian')}</p></div>
    <svg viewBox="0 0 340 128" aria-hidden="true"><circle cx="242" cy="65" r="59" fill="#ffd657"/>
    <path d="M0 108h340M8 80h36M22 62h46M54 39h20" stroke="#9ccce6" stroke-width="4" stroke-linecap="round"/>
    <path d="M320 108V65" stroke="#fcf3dc" stroke-width="4"/><circle cx="320" cy="56" r="11" fill="#ff6945" stroke="#fff" stroke-width="4"/>
    <path d="M81 103V41Q81 26 98 26H263Q282 26 286 41L293 78V103Z" fill="#f4fafc"/>
    <path d="M81 76H292V99H81Z" fill="#11c1b3"/><path d="M137 76l-16 23h20l16-23zm28 0-16 23h9l16-23" fill="#152e51"/>
    <path d="M91 36H274L281 67H91Z" fill="#18335c"/><rect x="216" y="34" width="35" height="67" fill="#152e51" stroke="#fff" stroke-width="4"/>
    <path d="M234 37V99M129 32V72M168 32V72M252 32V72" stroke="#fff" stroke-width="3"/>
    <g fill="#e3eff0" stroke="#081b34" stroke-width="9"><circle cx="111" cy="101" r="12"/><circle cx="199" cy="101" r="12"/><circle cx="266" cy="101" r="12"/></g>
    <text x="180" y="58" font-size="15" font-weight="900" fill="#ffe160">U1</text></svg></section>
    <section class="planner"><div class="route"><div class="mode"><span>${t('Set on map','Pilih pada peta')}</span>
    <button data-mode="from" aria-pressed="true">${t('From','Dari')}</button><button data-mode="to" aria-pressed="false">${t('To','Ke')}</button></div>
    ${transitMap(stops)}<div class="legend"><span>${t('Your route','Laluan pilihan')}</span><span>${t('Other stops','Hentian lain')}</span></div></div>
    <div class="inputs"><h2>${t('Plan a ride','Rancang perjalanan')}</h2><div class="places">
    <label>${t('From','Dari')}<select id="from">${options(0)}</select></label><button id="swap" aria-label="${t('Reverse direction','Tukar arah')}">⇅</button>
    <label>${t('To','Ke')}<select id="to">${options(5)}</select></label></div>
    <label>${t('Ready to leave at','Bersedia bertolak pada')}<select id="after">${times.map(time=>`<option ${time==='08:00'?'selected':''}>${time}</option>`).join('')}</select></label>
    <div class="ticket" aria-live="polite"><strong id="headsign"></strong><div><b id="departure"></b> → <b id="arrival"></b></div><span id="duration"></span></div></div></section>
    <section id="schedule"><h2>${t('Upcoming departures','Waktu bertolak seterusnya')}</h2><p id="direction"></p><ol id="trips"></ol>
    <p>${t('Buses leave both terminals every day from 07:00 to 21:30. Times at intermediate stops include travel from the terminal.','Bas bertolak dari kedua-dua terminal setiap hari dari 07:00 hingga 21:30. Waktu di hentian lain mengambil kira perjalanan dari terminal.')}</p></section></main>
    <footer>Lintas U1 &nbsp; · &nbsp; ${t('Fictional campus and sample timetable. Map not to scale.','Kampus rekaan dan contoh jadual bas. Peta tidak mengikut skala.')}</footer>`
  const css=`
    body{background:#f6f9fc;color:#102744;font-variant-numeric:tabular-nums}
    header,.mast,.planner,#schedule,footer{padding-inline:max(5vw,calc((100vw - 1170px)/2))}
    header,.mast,.legend,.mode,ol{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
    header,.mast{background:#102744;color:white;justify-content:space-between}header{padding-block:17px;border-bottom:1px solid #314864}
    header b{letter-spacing:.08em;font-size:20px}header i{font-style:normal;background:#00dbbc;color:#102744;padding:1px 7px;border-radius:6px}
    a{color:white;text-decoration:none;font-weight:650;font-size:15px}a:hover{text-decoration:underline}
    .mast{padding-block:30px 36px}.mast svg{width:31%}small{color:#61f3d9;font:bold 14px/1.5 monospace;letter-spacing:.08em}
    h1{font-size:clamp(37px,6vw,80px);line-height:1.04;letter-spacing:-.06em;margin:6px 0 14px}h2{font-size:clamp(23px,2.5vw,30px);letter-spacing:-.04em}
    .planner{display:grid;grid-template-columns:1.7fr 1fr;gap:clamp(18px,3vw,46px);padding-block:36px;align-items:center;background:white}
    button{background:white;font-weight:700;border:1px solid #9fb1c3;padding:7px 14px;border-radius:8px}
    .mode,.legend{font-size:14px;font-weight:650;gap:8px}.mode span{margin-right:auto}.mode [aria-pressed=true],button:hover{background:#102744;color:white}
    .map{position:relative;isolation:isolate;margin:14px 0;background:#e0f0ec;border-radius:14px}.map svg{width:100%;border-radius:inherit}
    .pin{position:absolute;transform:translate(-50%,-50%);border:3px solid #607790;color:#344962;font-size:clamp(13px,1.28vw,18px);padding:0;border-radius:50%;width:clamp(25px,5.9%,44px);aspect-ratio:1;box-shadow:0 2px 5px #15335522}
    .pin.active{background:#1281f2;color:white;border-color:white}.pin.end{background:#102744;color:white;border-color:#ffb944}.pin:hover{background:#ffd657;border-color:#102744;color:#102744}
    .legend{gap:16px}.legend span:before{content:"";display:inline-block;width:18px;height:5px;background:#1581ef;border-radius:3px;vertical-align:middle;margin-right:6px}.legend span+span:before{background:#97acc1}
    .places{display:grid;grid-template-columns:1fr auto;column-gap:10px}.places label{grid-column:1}.places button{grid-column:2;grid-row:1/3;align-self:center;font-size:24px;margin-top:20px;padding:6px 12px}
    label{display:block;margin-top:14px;font-weight:650;font-size:14px}select{display:block;background:#f6f9fc;border:1px solid #aabad0;border-radius:7px;width:100%;padding:11px 8px;margin-top:3px;font-size:16px}
    .ticket{margin-top:20px;border-radius:10px;background:#c6f8ed;padding:17px 20px;border-left:6px solid #009880}.ticket div{font-size:clamp(24px,2.4vw,32px);font-weight:700}
    #schedule{padding-block:35px}#direction{margin-top:6px}ol{margin:20px 0;list-style:none;gap:10px}li{display:grid;flex:1 0 min(155px,100%);padding:15px;background:white;border-radius:8px;border-top:4px solid #0ab19f}li b{font-size:19px}li span{color:#41607e;font-size:14px}
    footer{background:#102744;color:white;padding-block:22px;font-size:14px}
    @media(max-width:870px){.planner{grid-template-columns:1fr}.inputs{display:grid;grid-template-columns:1fr 1fr;gap:0 22px}.inputs h2{grid-column:1/-1}.places{grid-row:2/4}.ticket{padding:10px;margin-top:12px}}
    @media(max-width:610px){.mast{padding-block:22px 10px}.mast svg{width:min(80%,260px);margin-left:auto}.inputs{display:block}.mode button{padding:7px 11px}.ticket{padding:16px}.planner{padding-block:22px}.legend{gap:9px;font-size:13px}.pin{border-width:2px}header b{font-size:17px}header a{font-size:14px}}
  `
  const script=`
    const names=${JSON.stringify(stops.map(s=>s[0]))};
    const byId=id=>document.getElementById(id), from=byId('from'), to=byId('to'), after=byId('after');
    let mode='from';
    function setMode(key){
      mode=key;
      document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    }
    function clock(m){
      return [Math.floor(m/60)%24,m%60].map(n=>String(n).padStart(2,'0')).join(':');
    }
    function update(){
      const start=Number(from.value),end=Number(to.value),low=Math.min(start,end),high=Math.max(start,end);
      const forward=start<end,mins=(high-low)*4;
      document.querySelectorAll('[data-section]').forEach((line,i)=>line.setAttribute('stroke',i>=low&&i<high?'#1581ef':'#97acc1'));
      document.querySelectorAll('[data-stop]').forEach((b,i)=>{
        b.classList.toggle('active',i>=low&&i<=high);
        b.classList.toggle('end',i===start||i===end);
        b.setAttribute('aria-label',names[i]+(i===start?' · ${t('From','Dari')}':i===end?' · ${t('To','Ke')}':''));
      });
      const [hour,minute]=after.value.split(':').map(Number);
      const first=420+(forward?start:5-start)*4;
      let run=Math.max(0,Math.ceil((hour*60+minute-first)/30));
      let tomorrow=run>29;
      if(tomorrow)run=0;
      const dep=first+30*run;
      const heading='${t('Towards','Arah')} '+names[forward?5:0];
      byId('headsign').textContent=heading+(tomorrow?' · ${t('Tomorrow','Esok')}':'');
      byId('departure').textContent=clock(dep);
      byId('arrival').textContent=clock(dep+mins);
      byId('duration').textContent=mins+' ${t('minutes','minit')} · '+names[start]+' → '+names[end];
      byId('direction').textContent=names[start]+' → '+names[end]+' · '+heading;
      const list=byId('trips');
      list.replaceChildren();
      for(let i=0;i<5;i++){
        if(run>29){tomorrow=true;run=0;}
        const m=first+30*run++;
        const li=document.createElement('li'), time=document.createElement('b'), day=document.createElement('span');
        time.textContent=clock(m)+' → '+clock(m+mins);
        day.textContent=tomorrow?'${t('Tomorrow','Esok')}':'${t('Today','Hari ini')}';
        li.append(time,day);list.append(li);
      }
    }
    function choose(key,value){
      const field=byId(key),other=key==='from'?to:from;
      if(other.value===value) other.value=field.dataset.last;
      field.value=value;
      refresh();
    }
    function refresh(){
      from.dataset.last=from.value;to.dataset.last=to.value;update();
    }
    document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
    document.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{
      choose(mode,b.dataset.stop);
      setMode(mode==='from'?'to':'from');
    });
    from.onchange=()=>choose('from',from.value);
    to.onchange=()=>choose('to',to.value);
    after.onchange=update;
    byId('swap').onclick=()=>{[from.value,to.value]=[to.value,from.value];refresh();};
    refresh();
  `
  return {title,body,css,script}
}

function roomArt(index) {
  const [wall,wood,leaf,fabric]=[
    ['#e8ba76','#964f32','#3d7352','#345644'],
    ['#b3c4ae','#573d3a','#35634b','#b14938'],
    ['#d59873','#633e30','#265f55','#f3b956']
  ][index]
  const shelf=[0,1,2,3].map(r=>`<g transform="translate(25 ${24+r*44})"><path d="M0 40h97" stroke="${wood}" stroke-width="6"/>
    ${Array.from({length:10},(_,i)=>`<rect x="${4+i*9}" y="${6+(i+r*3)*7%14}" width="7" height="${31-(i+r*3)*7%14}" fill="${[leaf,'#efb84f','#f8ebc8','#aa5035',wood][(i+r*2)%5]}"/>`).join('')}</g>`).join('')
  const chair=(x,y)=>`<g transform="translate(${x} ${y})"><rect width="62" height="69" rx="20" fill="${fabric}"/><path stroke="${wood}" stroke-width="7" d="M9 43V103M53 43V103"/></g>`
  return `<svg viewBox="0 0 480 300" aria-hidden="true"><rect width="480" height="300" fill="${wall}"/>
    <path d="M0 230H480V300H0" fill="#d5a372"/><path d="M0 230H480" stroke="${wood}" stroke-width="7"/>
    <path d="M152 182V99a89 89 0 0 1 178 0v83Z" fill="#fcf0cc"/>
    <path d="M163 173V99a78 78 0 0 1 156 0v74Z" fill="#badecf"/>
    <circle cx="216" cy="83" r="29" fill="#fff4c0"/>
    <path d="M163 173V125Q181 84 206 129T260 120Q296 66 319 105V173Z" fill="#6a9d70"/>
    <path d="M163 173V157Q198 112 236 148T319 133V173Z" fill="${leaf}"/>
    <path d="M241 16V174M161 99H327" stroke="#fcf0cc" stroke-width="8"/>
    <path d="M0 230L159 182H331L221 230" fill="#ffdc8b" opacity=".45"/>
    <rect x="20" y="22" width="108" height="212" fill="${wood}"/><rect x="25" y="28" width="97" height="174" fill="#3f322c"/>${shelf}
    <ellipse cx="259" cy="258" rx="183" ry="30" fill="#efce9b"/>
    <g transform="translate(389 206)"><path d="M10 0Q-42-79-34-116Q14-95 10 0M12 0Q1-93 42-126Q54-76 12 0M9 0Q-36-12-47-67Q-3-61 9 0M11 0Q17-61 65-77Q52-13 11 0" fill="${leaf}"/><path d="M-16-9H42L33 39H-7Z" fill="#bb5734"/></g>
    <path stroke="#62412f" stroke-width="3" d="M${index===2?382:288} 0v58"/><g transform="translate(${index===2?382:288} 55)"><circle r="15" fill="#fff6bf"/><path d="M-36 0a36 28 0 0 1 72 0Z" fill="#225046"/></g>
    ${index===2?`<rect x="94" y="161" width="245" height="90" rx="32" fill="${fabric}"/><rect x="118" y="215" width="196" height="35" rx="10" fill="#ffd378"/><path d="M125 179l47-11 13 45-50 5Z" fill="#953434"/><path d="M257 178l46 6-12 35-40-6Z" fill="#28625b"/><path stroke="${wood}" stroke-width="9" d="M142 250v15m151-15v15m-37-36v45m67-45v45"/><ellipse cx="289" cy="229" rx="65" ry="17" fill="${wood}"/><path d="M256 223h59" stroke="#fcf0cc" stroke-width="7"/>`:`
    ${index===1?chair(153,138)+chair(266,138):''}<path d="M125 195H340L372 220H98Z" fill="#f6cd91"/><path d="M112 218v51M350 218v51M135 195v46M323 195v46" stroke="${wood}" stroke-width="11"/><path d="M98 219H372" stroke="${wood}" stroke-width="13"/>
    <path d="M125 204h41" stroke="#a74d33" stroke-width="11"/><path d="M129 196h41" stroke="#fdf2d6" stroke-width="6"/>
    <path d="M235 207l-22-6 9-15 21 5 24-6 4 17-25 6Z" fill="#fff6dd"/><path stroke="#a96033" stroke-width="2" d="M243 191l3 16"/>
    ${index===1?chair(128,180)+chair(280,180):chair(179,188)}`}</svg>`
}

export function library(t) {
  const title=t('Pustaka Bayu • Study rooms','Pustaka Bayu • Bilik belajar')
  const rooms=[
    ['Meranti','1.04',1,t('A quiet desk by the window for deep reading.','Meja di tepi tingkap untuk membaca dengan tenang.'),t('Desk lamp · Power socket','Lampu meja · Soket elektrik')],
    ['Sentul','2.08',4,t('Spread out your notes for a group discussion.','Susun nota untuk sesi perbincangan berkumpulan.'),t('Whiteboard · HDMI display','Papan putih · Paparan HDMI')],
    ['Keruing','2.10',2,t('A comfortable nook for a reading partner or a tutorial.','Sudut santai untuk membaca berdua atau sesi tutorial.'),t('Sofa · Coffee table','Sofa · Meja kopi')]
  ]
  const days=[t('Mon, 9 Aug','Isn, 9 Ogo'),t('Tue, 10 Aug','Sel, 10 Ogo'),t('Wed, 11 Aug','Rab, 11 Ogo')]
  const slots=['09:00','10:00','11:00','13:00','14:00','15:00']
  const body=`<header><b><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><path d="M1 5Q12 4 17 10V33Q10 27 1 28ZM35 5Q24 4 19 10V33Q26 27 35 28Z" fill="#a34731"/><path d="M18 9Q24-2 29 1Q24 8 18 9" fill="#244c3e"/></svg>Pustaka Bayu</b>
    <a href="#mine">${t('My bookings','Tempahan saya')} (<span id="number">0</span>) ↓</a></header>
    <main><section class="lead"><small>01 &nbsp; / &nbsp; ${t('EXPLORE THE COLLECTION','TEROKA KOLEKSI')}</small>
    <h1>${t('Find your study space','Cari ruang belajar')}</h1>
    <p>${t('Choose a room at Bayu Campus Library, then set aside an hour for your work.','Pilih bilik di Perpustakaan Kampus Bayu dan luangkan sejam untuk belajar.')}</p></section>
    <nav aria-label="${t('Study rooms','Bilik belajar')}">${rooms.map(([name,no,capacity],i)=>`<button data-room="${i}" aria-pressed="${i===0}"><span>${name}</span> <small>${no} · ${capacity} ${t(capacity===1?'seat':'seats','tempat duduk')}</small></button>`).join('')}</nav>
    <div class="spread"><div class="info" aria-live="polite">
    ${rooms.map(([name,no,capacity,desc,features],i)=>`<article data-view="${i}" ${i?'hidden':''}><figure>${roomArt(i)}</figure><div class="caption"><small>${t('ROOM','BILIK')} ${no} &nbsp; / &nbsp; ${capacity} ${t(capacity===1?'seat':'seats','tempat duduk')}</small><h2>${name}</h2><p>${desc}</p><strong>${features}</strong></div></article>`).join('')}</div>
    <section class="reserve"><small>02 &nbsp; / &nbsp; ${t('AUGUST 2027','OGOS 2027')}</small>
    <h2>${t('Pick a time','Pilih waktu')}</h2>
    <div class="days">${days.map((day,i)=>`<button data-day="${i}" aria-pressed="${i===0}">${day}</button>`).join('')}</div>
    <p>${t('One hour per slot. Crossed-out times are taken.','Setiap slot selama sejam. Waktu berpalang sudah ditempah.')}</p>
    <div class="slots">${slots.map((time,i)=>`<button data-slot="${i}" aria-pressed="false">${time}</button>`).join('')}</div>
    <p id="summary" aria-live="polite"></p><button id="book" disabled>${t('Add sample booking','Tambah tempahan contoh')} +</button>
    <p class="fine">${t('Try a fictional booking here. No details are sent to a library. Refreshing clears your list.','Cuba buat tempahan rekaan. Tiada maklumat dihantar ke perpustakaan. Muat semula halaman untuk mengosongkan senarai.')}</p></section></div>
    <section id="mine"><small>03 &nbsp; / &nbsp; ${t('YOUR LIST','SENARAI ANDA')}</small><h2>${t('My bookings','Tempahan saya')}</h2>
    <p id="none">${t('Your first booking will appear here.','Tempahan pertama anda akan muncul di sini.')}</p><ul id="bookings" aria-live="polite"></ul></section></main>
    <footer>Pustaka Bayu &nbsp; ✳ &nbsp; ${t('Reading rooms · Levels 1 & 2','Ruang bacaan · Aras 1 dan 2')}</footer>`
  const css=`
    body{background:#f8f5eb;color:#203e33}
    main,header,footer{width:min(1120px,90%);margin:auto}
    header,header b,li{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    header{padding:22px 0;border-bottom:1px solid #718476}
    header b{font:bold 25px/1.2 Georgia;letter-spacing:-.04em}
    a{color:inherit;text-underline-offset:5px;font-size:15px}small{font-weight:750;letter-spacing:.12em;color:#98402c;font-size:12px}
    .lead{text-align:center;padding:clamp(24px,4vw,60px) 0 28px}
    h1,h2,nav span{font-family:Georgia,serif;font-weight:400;letter-spacing:-.055em;line-height:1.06}
    h1{font-size:clamp(42px,6.1vw,82px);margin:10px 0 14px}
    h2{font-size:clamp(32px,3.6vw,48px);margin:9px 0 12px}
    .lead p{margin:auto;max-width:60ch;color:#42594b;font-size:17px}
    nav,.days,.slots{display:grid;grid-template-columns:repeat(3,1fr)}
    button{padding:12px 8px;background:none;border:1px solid #8e9c8a;border-radius:4px}
    button:hover:enabled{background:#e1e7ce}button[aria-pressed=true],button[aria-pressed=true]:hover{background:#214b3b;color:#fffdeb;border-color:#214b3b}
    nav button{display:grid;text-align:center;gap:6px;padding:17px 5px;border-radius:0}
    nav button+button{border-left:0}nav span{font-size:clamp(22px,2.6vw,34px)}
    nav small{color:inherit;letter-spacing:.02em}
    .spread{display:grid;grid-template-columns:1.05fr 1fr;background:#fffdf7;border:1px solid #8e9c8a;border-top:0}
    .info{display:grid;align-items:center;background:#ebe9d9}.info svg{width:100%}
    .caption,.reserve{padding:clamp(20px,3.1vw,42px)}.caption strong{display:block;font-size:14px;margin-top:14px}
    .reserve{align-self:center}.days,.slots{gap:7px;margin:20px 0;font-size:15px;font-weight:650}
    .days button{padding:10px 5px}.slots button:disabled{text-decoration:line-through;color:#797a6c;border-color:#dfdfd3;background:#efeee7}
    #summary{font-weight:700;font-size:15px;color:#87412b}#book{width:100%;margin:12px 0;background:#9e402c;border:0;color:white;font-weight:700;padding:14px}
    #book:disabled{background:#e4e4d8;color:#5b6258}#book:hover:enabled{background:#7e2c1d}
    .fine{font-size:14px;color:#576151}#mine{padding:38px 0}
    li{border-top:1px solid #b5beae;padding:14px 0}li button{padding:8px 14px;color:#943221}
    footer{border-top:1px solid #718476;padding:22px 0;font-family:Georgia,serif}
    @media(max-width:800px){.spread{grid-template-columns:1fr}.info article{display:grid;grid-template-columns:1fr 1fr;align-items:center}}
    @media(max-width:620px){.info article{display:block}.days,.slots{font-size:14px}.reserve,.caption{padding:20px 15px}nav button{padding:11px 3px}nav small{font-size:11px}nav span{font-size:clamp(18px,4.8vw,25px)}.lead p{font-size:16px}.days,.slots{gap:5px}header{gap:8px;padding-block:15px}}
  `
  const script=`
    const rooms=${JSON.stringify(rooms.map(([name,no])=>name+' '+no))};
    const days=${JSON.stringify(days)},slots=${JSON.stringify(slots)};
    const taken=[[[1,3],[0,2],[4]],[[2,4],[1],[0,3]],[[0,5],[3,4],[1,2]]];
    const byId=id=>document.getElementById(id);
    const bookings=[];
    let room=0,day=0,slot=-1;
    const busy=i=>taken[room][day].includes(i)||bookings.some(b=>b.day===day&&b.slot===i);
    const description=b=>rooms[b.room]+' · '+days[b.day]+' · '+slots[b.slot]+'–'+String(parseInt(slots[b.slot],10)+1)+':00';
    const mark=(kind,value)=>document.querySelectorAll('[data-'+kind+']').forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===value));
    });
    function draw(){
      mark('room',room);mark('day',day);mark('slot',slot);
      document.querySelectorAll('[data-view]').forEach((el,i)=>el.hidden=room!==i);
      document.querySelectorAll('[data-slot]').forEach((el,i)=>el.disabled=busy(i));
      byId('summary').textContent=slot<0?(slots.every((_,i)=>busy(i))?'${t('No times left. Try another day.','Semua slot penuh. Cuba hari lain.')}':'${t('Select an available time to continue.','Pilih waktu yang tersedia untuk meneruskan.')}'):description({room,day,slot});
      byId('book').disabled=slot<0||busy(slot);
    }
    function list(){
      byId('number').textContent=bookings.length;
      byId('none').hidden=bookings.length>0;
      const host=byId('bookings');
      host.replaceChildren();
      bookings.forEach((booking,i)=>{
        const li=document.createElement('li'),button=document.createElement('button'),text=document.createElement('strong');
        text.textContent=description(booking);
        button.textContent='${t('Cancel','Batal')}';
        button.setAttribute('aria-label',button.textContent+' · '+text.textContent);
        button.dataset.undo=i;
        button.onclick=()=>{
          bookings.splice(i,1);
          room=booking.room;day=booking.day;slot=booking.slot;
          list();draw();
        };
        li.append(text,button);host.append(li);
      });
    }
    document.querySelectorAll('[data-room]').forEach((b,i)=>b.onclick=()=>{room=i;slot=-1;draw();});
    document.querySelectorAll('[data-day]').forEach((b,i)=>b.onclick=()=>{day=i;slot=-1;draw();});
    document.querySelectorAll('[data-slot]').forEach((b,i)=>b.onclick=()=>{slot=i;draw();});
    byId('book').onclick=()=>{
      if(slot<0||busy(slot))return;
      bookings.push({room,day,slot});
      bookings.sort((a,b)=>a.day-b.day||a.slot-b.slot);
      slot=-1;
      list();draw();
      byId('mine').scrollIntoView({block:'nearest'});
    };
    draw();
  `
  return {title,body,css,script}
}
