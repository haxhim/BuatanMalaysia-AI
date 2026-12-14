export function stay(t) {
  const rooms = [
    ['Suri', 2, 290, t('On the sand', 'Di tepi pantai'), t('A queen bed, a deep verandah and the sound of waves a few steps away.', 'Katil saiz queen dan serambi luas, hanya beberapa langkah dari gigi air.')],
    ['Nibung', 4, 430, t('In the grove', 'Di celah pohon'), t('Two airy bedrooms with a shared deck facing the coconut grove.', 'Dua bilik tidur yang nyaman dan anjung bersama menghadap kebun kelapa.')],
    ['Bayu', 6, 640, t('Above the cove', 'Di atas teluk'), t('Three rooms around a long dining table, with a view across the entire bay.', 'Tiga bilik dan meja makan panjang untuk seisi keluarga, dengan pemandangan seluruh teluk.')]
  ]
  const plans = [
    [t('Morning','Pagi'), '07.30', t('Breakfast by the jetty','Sarapan di jeti'), t('Open a banana leaf parcel of nasi dagang at the long table. Watch the first fishing boats return with the tide.', 'Buka bungkusan nasi dagang di meja panjang sambil melihat bot nelayan pulang ketika air pasang.'), t('Jetty kitchen · 45 minutes','Dapur jeti · 45 minit')],
    [t('Afternoon','Petang'), '15.00', t('Print a little batik', 'Canting batik'), t('Join Kak Ani on the shaded deck. Draw a wax outline, add sea colours and take home a square of cotton.', 'Temani Kak Ani di anjung redup. Lakarkan corak dengan lilin, warnakan dengan rona laut dan bawa pulang hasil batik anda.'),t('Craft hut · 90 minutes','Pondok kraf · 90 minit')],
    [t('Evening','Malam'), '20.00', t('Stories under the stars','Cerita di bawah bintang'), t('Pull up a mat under the palms for stories of the islands, with a pot of hot lemongrass tea to share.', 'Bentangkan tikar di bawah pokok kelapa dan dengarkan kisah kepulauan sambil menikmati teh serai panas.'),t('Coconut grove · 60 minutes', 'Kebun kelapa · 60 minit')]
  ]
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('')
  const palm = (x,y,s,r=0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-9 174 Q-9 60 36 0 Q0 65 11 174Z"/><g transform="translate(35 2)">${[-34,3,42,77,123,158,194].map((a,i)=>`<path transform="rotate(${a}) scale(${i%2?1:.82})" d="M0 0Q36 -58 109 2 L82 -9 85 -2 67 -12 69 -6 50 -13 51 -8 35 -10 Q13 -6 0 0"/>`).join('')}</g></g>`
  const hut = (x,y,s,color) => `<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#623f31" stroke-width="6" d="M5 0v20M55 0v20M110 0v20"/><path d="M0 0v-51l30-35 32 35V0Z" fill="#f9dfac"/><path d="M61 0v-52h55V0Z" fill="#ac6344"/><path d="M-10 -45L30 -95H95L127 -45H59L30 -83 0 -45Z" fill="${color}"/><path d="M18 0v-36h24V0M72 -18v-19h12v19m9 0v-19h12v19" fill="#153c41"/><path d="M-8 -1h133M-5 -16h65m-60 0v15m50 0v-16" fill="none" stroke="#6f4432" stroke-width="4"/><path d="M12 2h33m-36 6h39M6 14h45" stroke="#efaf71" stroke-width="4"/></g>`
  const boat = (x,y,s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="65" cy="14" rx="89" ry="4" fill="#07575f" opacity=".5"/><path fill="#fff5d0" d="M0 -14L147 -8 126 8H27Z"/><path fill="#dc533a" d="M8 -5L139 -2 126 10H28Z"/><path fill="#093b48" d="M30 7h100l-8 5H36Z"/><path stroke="#093b48" stroke-width="3" fill="none" d="M34 -10v-23h70v26M83 -9v-59l-8 35"/><path fill="#fc9d69" d="M24 -35h86l9 6H28ZM84 -67l23 7-23 5Z"/></g>`
  const logo = `<svg aria-hidden="true" viewBox="0 0 54 45" width="46"><circle cx="27" cy="19" r="15" fill="#f17b57"/><path d="M1 24Q8 19 17 24T35 24T53 24M1 31Q8 26 17 31T35 31T53 31M8 36Q16 41 26 36T46 36" stroke="currentColor" fill="none" stroke-width="3"/></svg>Teluk Lima`
  const art = `<svg class="bay" viewBox="0 0 1440 730" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
    <linearGradient id="sunrise" x2=".1" y2="1"><stop stop-color="#84ced3"/><stop offset=".47" stop-color="#ffe9bd"/><stop offset=".65" stop-color="#ffa67a"/></linearGradient>
    <linearGradient id="water" x2=".1" y2="1"><stop stop-color="#168698"/><stop offset=".55" stop-color="#39c1b6"/><stop offset="1" stop-color="#04747a"/></linearGradient>
    <linearGradient id="shade"><stop stop-color="#fff3d1" stop-opacity=".85"/><stop offset=".62" stop-color="#fff3d1" stop-opacity="0"/></linearGradient>
    </defs><rect width="1440" height="730" fill="url(#sunrise)"/><circle cx="1020" cy="258" r="136" fill="#ffeab6" opacity=".35"/><circle cx="1020" cy="258" r="107" fill="#fffbde"/>
    <path fill="#fff7db" opacity=".7" d="M480 115q75-14 118-5 52-37 97 0l105 5ZM1160 185q62-23 87-15 38-45 93-7l100 19ZM670 247q48-9 102-5 25-22 66-3l87 8Z"/>
    <path fill="#84ada6" d="M0 296Q159 247 304 330T588 351T800 340T1010 377Q1102 310 1187 350T1440 312V445H0Z"/>
    <path fill="#397e81" d="M0 328Q114 277 262 362T551 387Q637 355 712 392L835 416H0ZM977 414Q1068 360 1104 376Q1150 282 1244 299L1440 249V436Z"/>
    <rect y="409" width="1440" height="321" fill="url(#water)"/>
    ${repeat(27,i=>`<ellipse cx="${1020+Math.sin(i*4)*46}" cy="${416+i*7}" rx="${28+i*1.9}" ry="1.8" fill="#ffe7ab" opacity="${.95-i*.03}"/>`)}
    ${repeat(90,i=>`<path d="M${i*143%1453} ${415+i*i%309}h${7+i%8*6}" stroke="#dcffec" stroke-width="${i%3+1}" opacity=".5"/>`)}
    <path fill="#10595c" d="M1095 442Q1121 412 1150 411Q1210 334 1290 348Q1376 243 1440 287V453Z"/><path fill="#ffdea0" d="M1070 445Q1180 428 1440 434V471Q1383 447 1070 445"/>
    <g fill="#0d4e53">${palm(1325,330,.6,-6)}${palm(1230,340,.53,9)}${palm(1380,288,.9,2)}</g>
    ${hut(1190,427,.55,'#db6a42')}${hut(1290,427,.82,'#d66443')}
    <rect width="1440" height="475" fill="url(#shade)"/>
    ${boat(737,514,1.1)}${boat(491,458,.42)}<path d="M808 206q10-8 21 4 4-15 18-15M860 170q11-6 19 5 4-13 15-11M779 162q9-3 15 5 4-10 13-9" stroke="#194952" fill="none" stroke-width="3"/>
    <path fill="#ffdda2" d="M0 490Q113 491 249 606Q365 677 717 730H0Z"/><path d="M0 502Q113 507 234 612Q354 685 668 730" stroke="#fff5d5" stroke-width="10" fill="none"/>
    <g fill="#0f5250">${palm(42,358,1.32,12)}${palm(112,430,.82,5)}<path d="M0 495Q143 561 178 730H0Z"/></g>
    <g fill="#073c42">${palm(1315,148,2.85,-18)}${palm(1328,492,1.32,4)}<path d="M977 730Q1060 624 1182 663Q1245 557 1340 584L1440 525V730Z"/></g>
    ${repeat(15,i=>`<path transform="translate(${1130+i*24} 731) rotate(${i*47%120-63})" d="M0 0Q-40 -50 0 -${60+i%5*26}Q30 -50 0 0" fill="${['#0b6562','#064e51','#0b3642'][i%3]}"/>`)}
    </svg>`
  const body = `<header><a class="logo" href="#bay">${logo}</a><nav><a href="#stay">${t('Cottages','Chalet')}</a><a href="#day">${t('Island life','Di pulau')}</a><a href="#visit">${t('Visit','Kunjungi')}</a></nav></header>
    <main><section class="hero" id="bay">${art}<div class="intro"><p class="tag">Terengganu &nbsp; / &nbsp; Malaysia</p><h1>${t('A slower<br>kind of <i>island.</i>','Di sini,<br><i>masa terhenti.</i>')}</h1><a class="btn" href="#stay">${t('Find your cottage','Cari chalet anda')} &nbsp; ↓</a></div></section>
    <section id="stay" class="wrap"><p class="tag">${t('Stay by the sea','Inap di tepi laut')}</p><div class="top"><h2>${t('Our cottages','Chalet kami')}</h2><div class="controls"><span>${t('Guests','Tetamu')}</span><button id="less" aria-label="${t('Fewer guests','Kurangkan tetamu')}">−</button><output id="guests">2</output><button id="more" aria-label="${t('More guests','Tambah tetamu')}">+</button></div></div>
    <div class="rooms">${rooms.map(([name,n,price,where,desc],i)=>`<article data-capacity="${n}"><svg viewBox="0 0 360 196" aria-hidden="true"><rect width="360" height="196" fill="${['#92cfcf','#f7c895','#9fc7d5'][i]}"/><circle cx="${245-i*60}" cy="63" r="37" fill="#fff4d5"/><path d="M0 144Q120 36 206 104T360 74V182H0Z" fill="#4e9181"/><path fill="#107170" d="M0 129h360v68H0Z"/><path fill="${i===1?'#8ba869':'#f6cd93'}" d="M0 155Q92 ${90+i*20} 360 145v60H0Z"/><g fill="#15554f">${palm(34,34,.72)}${palm(300,60,.49,-20)}${palm(330,21,.82)}</g>${hut(130-i*28,139,.83+i*.17,['#ba503b','#573b2c','#b94832'][i])}${i===2?hut(205,145,.82,'#d46638'):''}<path fill="#0c4a48" d="M0 140q22 0 42 33l-5-18 58 41H0ZM360 123l-39 55 3-28-51 46h87Z"/></svg><div><p class="tag">${where}</p><h3>${name}</h3><p>${desc}</p></div><aside><b>RM ${price}</b> / ${t('night','malam')} &nbsp; · &nbsp; ${t('Up to','Maksimum')} ${n}</aside></article>`).join('')}</div>
    <p class="note" id="results" aria-live="polite"></p></section>
    <section id="day"><div class="wrap"><div><p class="tag">${t('Island life','Di pulau')}</p><h2>${t('A day in the bay','Sehari di teluk')}</h2><div class="times">${plans.map(([name],i)=>`<button data-time="${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div></div><div aria-live="polite">${plans.map(([,time,title,desc,note],i)=>`<article class="plan" ${i?'hidden':''}><em>${time}</em><h3>${title}</h3><p>${desc}</p><b>${note}</b></article>`).join('')}</div></div></section></main>
    <footer class="wrap" id="visit"><a class="logo" href="#bay">${logo}</a><p>Lot 5, Pulau Rumbia,<br>21090 Kuala Terengganu</p><p>${t('Island desk · Daily','Kaunter pulau · Setiap hari')}<br>08.00 – 20.00</p><p>hello@teluklima.example</p></footer>`
  const css = `
    body{background:#fff9ec;color:#083e49;font:16px/1.6 Arial,sans-serif}a{color:inherit;text-decoration:none}
    header,footer,.top,.controls,.times,nav,.logo{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
    header,footer,.top{justify-content:space-between}header{padding:16px 7vw}nav{gap:3vw;font-size:15px}nav a:hover{text-decoration:underline}
    .logo{gap:10px;font: bold 30px Georgia,serif;letter-spacing:-1.7px}.hero{overflow:hidden;height:clamp(560px,51vw,890px);position:relative;isolation:isolate;background:#f7ecc4}.bay{position:absolute;inset:0;width:100%;height:100%;z-index:-1}.intro{padding:clamp(44px,6vw,112px) 0 0 9vw}
    .tag{text-transform:uppercase;font:bold 12px/1.5 Arial,sans-serif;letter-spacing:.18em}h1,h2,h3,em{font:normal 5vw/.98 Georgia,serif;letter-spacing:-.054em}h1{font-size:clamp(62px,7vw,120px);margin:20px 0 32px}i{color:#0a605f}
    .btn{display:inline-block;background:#093e47;color:#fff9ec;padding:14px 22px;border-radius:35px;font-weight:bold;font-size:15px}.btn:hover{background:#9f4228}
    .wrap{max-width:1450px;margin:auto;padding:clamp(48px,6vw,108px) 7vw}.top{margin:12px 0 32px}h2{font-size:clamp(40px,4.6vw,78px)}h3{font-size:36px;margin:8px 0 12px}.controls{gap:12px;font-weight:bold}button{background:none;border-radius:32px;border:1px solid;padding:7px 14px}.controls button{font-size:23px;width:42px;height:42px;line-height:1;padding:0}button:disabled{opacity:.35;cursor:default}.controls button:enabled:hover{background:#f9b286}
    .rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:24px}.rooms article{max-width:620px;border:1px solid #d0dacb;border-radius:9px;overflow:hidden;display:flex;flex-direction:column}.rooms svg{width:100%;max-height:340px;background:#e1e9d7;object-fit:cover}.rooms article>div{padding:23px;flex:1}.rooms .tag{color:#9a4326}aside{border-top:1px solid #d0dacb;padding:14px 23px;font-size:14px}aside b{font-size:18px}.note{margin-top:18px;font-size:14px}
    #day{background:#073d47;color:#fff6e1}#day .wrap{display:grid;grid-template-columns:1fr 1fr;gap:6vw;align-items:center}#day h2{margin:12px 0 32px}.times{gap:8px}.times button{font-size:14px}.times button[aria-pressed=true]{background:#ffab82;color:#103742;border-color:#ffab82}.times button:hover{text-decoration:underline}.plan{padding-left:5vw;border-left:1px solid #55929a}.plan b,.plan em{color:#ffac84}.plan em{font-size:54px;font-style:italic}.plan b{display:block;margin-top:16px;font-size:14px}footer{font-size:14px}
    @media(max-width:840px){#day .wrap{grid-template-columns:1fr;gap:40px}.hero{height:560px;background:linear-gradient(#b6ddcb,#ffebc3)}.bay{height:480px;top:auto;mask-image:linear-gradient(transparent,#000 34%)}.intro{padding:35px 6vw}h1{font-size:clamp(42px,8vw,62px);margin:14px 0 22px}.tag{font-size:10px}.btn{font-size:14px;padding:11px 18px}}
    @media(max-width:600px){header{justify-content:center;gap:10px}nav{width:100%;justify-content:center;gap:6vw;font-size:14px}.hero{height:515px}.bay{height:390px;max-width:none;width:146%;left:-46%}.intro{text-align:center}.times button{padding:6px 10px;font-size:13px}.controls{gap:9px}h3{font-size:32px}.plan{padding-left:18px}footer{align-items:flex-start;flex-direction:column}}
  `
  const script = `(()=>{
    let count=2;
    const less=document.querySelector('#less'),more=document.querySelector('#more');
    function adjust(n){
      count=Math.max(1,Math.min(6,count+n));
      less.disabled=count===1;more.disabled=count===6;
      document.querySelector('#guests').textContent=count;
      let total=0;
      document.querySelectorAll('[data-capacity]').forEach(el=>{el.hidden=Number(el.dataset.capacity)<count;if(!el.hidden)total++;});
      document.querySelector('#results').textContent='${t('Cottages that fit your group','Chalet yang sesuai untuk kumpulan anda')} · '+total+' / 3';
    }
    less.onclick=()=>adjust(-1);more.onclick=()=>adjust(1);adjust(0);
    const tabs=document.querySelectorAll('[data-time]');
    tabs.forEach((button,i)=>button.onclick=()=>{
      tabs.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
      document.querySelectorAll('.plan').forEach((el,j)=>el.hidden=i!==j);
    });
  })();`
  return {body,css,script}
}
