export function nursery(t) {
  const light = t(['Soft light','Bright light'],['Cahaya redup','Cahaya terang'])
  const care = t(['Easy','Regular care'],['Mudah','Penjagaan berkala'])
  const plants = [
    ['Monstera', 'Monstera deliciosa',1,1,65,t('Give its long stems a moss pole. Water when the top of the soil feels dry.','Sediakan tiang lumut untuk batangnya memanjat. Siram apabila permukaan tanah kering.')],
    [t('Snake plant','Lidah jin'), 'Dracaena trifasciata',0,0,29,t('Use a pot with good drainage. Allow the soil to dry between waterings.','Gunakan pasu bersaliran baik. Biarkan tanah kering sebelum disiram semula.')],
    [t('Rubber plant','Getah hiasan'), 'Ficus elastica',1,0,48,t('Keep near a bright, curtained window. Wipe the glossy leaves with a damp cloth.','Letakkan berhampiran tingkap terang yang berlangsir. Lap daun berkilat dengan kain lembap.')],
    ['Calathea','Goeppertia makoyana',0,1,39,t('Keep the soil lightly moist. Pick a sheltered spot away from air conditioners.','Pastikan tanah agak lembap. Pilih sudut terlindung yang jauh daripada penyaman udara.')],
    [t('Jade pothos','Sirih gading'), 'Epipremnum aureum',0,0,19,t('Let the vines spill over a shelf. Pinch the tips to encourage fuller growth.','Biarkan sulur berjuntai dari rak. Cubit pucuk supaya daun tumbuh lebih rimbun.')],
    [t('Fiddle-leaf fig','Ara biola'),'Ficus lyrata',1,1,89,t('Find a bright corner with filtered light. Turn the pot regularly for even growth.','Pilih penjuru terang dengan cahaya bertapis. Putar pasu secara berkala supaya pokok tumbuh sekata.')]
  ]
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const leaf=(i,k)=>{
    const shades=[['#174d32','#256e3e'],['#246831','#38823d'],['#0a412f','#106049'],['#3e803f','#649a43'],['#235d30','#44883d'],['#18462c','#367546']][i]
    const outlines=[
      'M0 0 C-16 25-49 8-39-22L-8-31-41-31Q-51-53-34-66L-8-55-32-73Q-23-89 0-98',
      'M0 0Q-19-39 0-130',
      'M0 0C-55-33-25-96 0-104',
      'M0 0Q-55-55 0-112',
      'M0 0C-26 28-77-9 0-93',
      'M0 0Q-40-20-24-40C-13-59-69-99 0-102'
    ]
    const angle=[-42,32,-17,58,-62,7,41,-28,16][k]*(i===1?.52:1)
    const h=[67,84,96,54,40,105,30,42,26][k]*(i===1?.24:1)
    const x=angle*.72
    return `<g transform="translate(175 249)"><path d="M0 0Q${x*.35} -${h*.87} ${x} -${h}" stroke="#15452a" stroke-width="4" fill="none"/><g transform="translate(${x} -${h}) rotate(${angle}) scale(${k%3===0?.87:1})">${[1,-1].map((s,n)=>`<g transform="scale(${s} 1)"><path d="${outlines[i]}Z" fill="${shades[(n+k)%2]}"/>${i===1?'<path d="M0 0Q-19-39 0-130" stroke="#c9d45d" stroke-width="3" fill="none"/>':`<path d="M0-15Q-15-17-21-29M0-38Q-19-41-22-51M0-61L-12-74" stroke="#bad074" fill="none" opacity=".55" stroke-width="${i===3?6:1.4}"/>`}</g>`).join('')}<path d="M0 0V-89" stroke="#b2cf69" stroke-width="1.6"/></g></g>`
  }
  const plant=(i)=>`<svg viewBox="0 0 350 365" aria-hidden="true"><ellipse fill="#203918" opacity=".15" cx="186" cy="332" rx="107" ry="10"/>${repeat(9,k=>leaf(i,k))}<path fill="${['#ef7136','#d19761','#dbad46','#f98a58','#b46642','#dd7e2d'][i]}" d="M105 235h140l-17 95q-54 14-106 0Z"/><path d="M105 238h140l-2 16-128 42Z" opacity=".12"/><rect x="96" y="227" width="158" height="22" rx="6" fill="#fa975f"/><path stroke="#ffd7a1" stroke-width="3" opacity=".68" d="M123 266l11 12 11-12 11 12 11-12 11 12 11-12 11 12 11-12 11 12 9-12"/><circle cx="175" cy="303" r="12" fill="#ffe7b8"/></svg>`
  const brand=`<a class="brand" href="#home"><svg width="40" viewBox="0 0 44 44" aria-hidden="true"><path fill="#f07130" d="M21 39Q-2 36 0 11Q25 13 21 39M23 43Q16 9 43 0Q47 33 23 43"/></svg>Teduh.</a>`
  const body=`<header id="home">${brand}<nav><a href="#plants">${t('Find a plant','Cari pokok')}</a><a href="#garden">${t('Visit us','Kunjungi kami')}</a></nav></header>
  <main><section class="intro"><div class="words"><strong>${t('Plant nursery','Nurseri tanaman')} &nbsp; ✳ &nbsp; Taiping</strong><h1>${t('Room for<br><i>one more?</i>','Ada ruang<br><i>untuk hijau?</i>')}</h1><p>${t('From a shady shelf to a sunny balcony, meet the plants we grow in our little corner of Taiping.','Dari rak yang redup hingga balkoni yang cerah, kenali pokok yang kami tanam di kebun kecil kami di Taiping.')}</p><a class="cta" href="#plants">${t('Find my plant','Cari pokok saya')}　↘</a></div><figure><div class="sun"></div>${plant(0)}<b>01 / 06<br>Monstera</b><span>✳</span></figure></section>
    <section id="plants"><strong>${t('Plant finder','Pemilih tanaman')}</strong><h2>${t('What suits your space?','Apa yang sesuai untuk ruang anda?')}</h2>
    <div class="filters">${[light,care].map((arr,i)=>`<label>${i?t('Care','Penjagaan'):t('Light','Cahaya')}<select id="${i?'care':'light'}"><option value="">${t('All','Semua')}</option>${arr.map((v,k)=>`<option value="${k}">${v}</option>`).join('')}</select></label>`).join('')}<button id="reset">${t('Reset','Set semula')}</button><output id="total" aria-live="polite"></output></div>
    <div class="grid">${plants.map(([name,bio,l,c,rm,info],i)=>`<article data-light="${l}" data-care="${c}"><figure style="--paper:${['#e0e9c7','#eedbbf','#fcdbb9','#eae5b4','#d8e6d7','#f4d9c9'][i]}">${plant(i)}<small>0${i+1}</small></figure><div class="title"><h3>${name}</h3><b>RM${rm}</b></div><i>${bio}</i><p>${light[l]} · ${care[c]}</p><details><summary>${t('Care notes','Panduan penjagaan')}</summary><p>${info}</p></details></article>`).join('')}</div></section>
    <section id="garden"><div><strong>Taiping ✳ Perak</strong><h2>${t('Come pot with us.','Jom tanam bersama.')}</h2><p>${t('Every Saturday at 10 am we open our potting bench. Bring a pot and try repotting a plant with our growers.','Setiap Sabtu jam 10 pagi kami buka ruang menanam. Bawa pasu sendiri dan belajar menukar pasu bersama pekebun kami.')}</p></div><address>17, Lorong Embun Daun,<br>34000 Taiping, Perak<br><br>${t('Tuesday – Sunday','Selasa – Ahad')} · 09.00 – 17.00<br>hai@teduh.example</address></section></main><footer>${brand}<a href="#home">${t('Back to top','Kembali ke atas')} ↑</a></footer>`
  const css=`
    body{background:#faf7e9;color:#133e2d;font:16px/1.55 Arial,sans-serif}a{color:inherit;text-decoration:none}header,footer,nav,.brand,.filters,.title{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
    header,footer{padding:19px 6vw}.brand{font:bold 41px/.95 Georgia,serif;letter-spacing:-3px;gap:8px}nav{font-weight:bold;font-size:15px;gap:4vw}nav a:hover,summary:hover{text-decoration:underline}
    .intro,#garden{margin:0 3vw;display:grid;grid-template-columns:1fr 1fr;align-items:center;border-radius:30px;background:#153f2c;color:#fff8e6;overflow:hidden}.words{padding:5vw}.intro p,#garden p{max-width:420px}strong{font-size:12px;text-transform:uppercase;letter-spacing:.14em}.intro strong,#garden strong{color:#d1ed80}h1,h2,h3{font:normal 6.6vw/.99 Georgia,serif;letter-spacing:-.06em}h1{margin:24px 0}h1 i{color:#d1ed80}.cta{display:inline-block;background:#d0eb74;color:#133e2d;padding:13px 22px;border-radius:32px;font-weight:bold;margin-top:28px}.cta:hover{background:white}
    figure{position:relative;isolation:isolate;overflow:hidden;background:var(--paper,#d7ea83)}.intro figure{align-self:stretch;display:grid;place-items:center;background:repeating-linear-gradient(83deg,#d8ed89 0,#d8ed89 4vw,#cee880 4vw,#cee880 8vw)}.sun{position:absolute;inset:7% 12% 0;background:#fff1cc;border-radius:50% 50% 0 0;z-index:-1}figure svg{width:100%;max-height:660px}.intro figure b,small{position:absolute;top:6%;left:5%;font:13px/1.4 monospace;color:#133e2d}.intro span{position:absolute;right:6%;bottom:6%;color:#f07130;font-size:9vw;line-height:1}
    #plants{padding:6vw;max-width:1560px;margin:auto}h2{font-size:clamp(38px,4.6vw,70px);margin:12px 0 28px}.filters{justify-content:flex-start;margin-bottom:26px;font-size:14px}.filters label{display:flex;align-items:center;gap:8px;font-weight:bold}select,button{border-radius:9px;border:1px solid #aaba96;background:transparent;padding:10px}button{border:none;text-decoration:underline}output{margin-left:auto}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:38px 24px}.grid figure{border-radius:18px}.grid svg{max-height:335px}.title{margin:18px 0 5px;font-size:18px}h3{font-size:32px}.grid i{font:italic 17px Georgia,serif;color:#657253}.grid p{margin:10px 0;font-size:14px}details{border-top:1px solid #c5cbb4;padding-top:10px}summary{font-weight:bold;font-size:15px;list-style:none}summary:after{content:'+';float:right}details[open] summary:after{content:'−'}#garden{padding:5vw;gap:5vw}address{font-style:normal;border-left:1px solid #809c80;padding:3vw 0 3vw 5vw}
    @media(max-width:900px){.grid{grid-template-columns:1fr 1fr}.intro p{font-size:15px}.words{padding:5vw 3.5vw}.filters label{align-items:flex-start;flex-direction:column}}
    @media(max-width:670px){.intro,#garden{grid-template-columns:1fr}.words,#garden{padding:32px 6vw}h1{font-size:clamp(42px,11vw,70px);margin:16px 0}.intro figure svg{width:86%}.intro span{font-size:18vw}.filters{gap:9px}.filters label{flex:1 1 125px}select{width:100%;padding:9px 5px}header,footer{justify-content:center}.brand{font-size:36px}nav{font-size:14px;gap:24px}#plants{padding:48px 6vw}address{border:0;padding:0;margin-top:10px}.intro figure b{font-size:11px}}
    @media(max-width:535px){.grid{grid-template-columns:1fr}.filters label{flex:1 1 100%;gap:4px}}
  `
  const script=`(()=>{
    const light=document.querySelector('#light'),care=document.querySelector('#care');
    function filter(){
      let count=0;
      document.querySelectorAll('[data-light]').forEach(el=>{
        el.hidden=!!((light.value&&el.dataset.light!==light.value)||(care.value&&el.dataset.care!==care.value));
        if(!el.hidden)count++;
      });
      document.querySelector('#total').textContent='${t('Matches','Padanan')} · '+count+' / 6';
    }
    light.onchange=care.onchange=filter;
    document.querySelector('#reset').onclick=()=>{light.value='';care.value='';filter()};
    filter();
  })();`
  return {body,css,script}
}
