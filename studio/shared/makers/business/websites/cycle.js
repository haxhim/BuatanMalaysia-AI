export function cycle(t) {
  const bikes=[
    ['Kilat 01',t('Road','Jalan raya'),'#ccff39','2 × 10','700 × 28c','9.8',3690,t('A compact road frame, drop bars and a close set of gears for long mornings on tarmac.','Rangka kompak, hendal jatuh dan nisbah gear rapat untuk kayuhan jauh di jalan berturap.')],
    ['Lintas 02',t('Gravel','Kerikil'),'#ff7948','1 × 11','700 × 42c','10.9',3190,t('A wide fork, flared bars and extra tyre clearance for a mix of tarmac and gravel.','Garpu lebar, hendal kembang dan ruang tayar tambahan untuk kayuhan di atas tar dan kerikil.')],
    ['Kota 03',t('City','Bandar'),'#89c6ff','1 × 8','650 × 38b','12.1',1690,t('Upright bars, a low top tube and a luggage rack for coffee runs and short commutes.','Hendal tegak, tiub atas rendah dan rak bagasi untuk perjalanan ke kedai kopi atau pejabat.')]
  ]
  const rides=[
    [t('Saturday','Sabtu'),'07.15','18 km',t('Coffee spin','Kayuhan kopi'),t('A relaxed social ride and breakfast with the shop crew.','Kayuhan santai dan sarapan bersama kru kedai.')],
    [t('Sunday','Ahad'),'06.45','46 km',t('Long miles','Kayuhan jarak jauh'),t('A longer group session with a mid-ride break and a finish at the shop.','Kayuhan berkumpulan jarak jauh dengan waktu rehat di pertengahan dan tamat di kedai.')]
  ]
  const wheel=(x,i)=>`<g transform="translate(${x} 276)"><circle r="120" fill="none" stroke="#101110" stroke-width="${[17,24,21][i]}"/><circle r="116" stroke="${i===1?'#be8658':'#686962'}" stroke-width="3" fill="none"/><circle r="109" stroke="#222" stroke-width="10" fill="none"/><g stroke="#444" stroke-width="1.3">${Array.from({length:12},(_,j)=>`<path d="M-4 0L20 -109M4 0L-20 -109" transform="rotate(${j*30})"/>`).join('')}</g><circle r="29" fill="#8c8e87" stroke="#424540" stroke-width="2" stroke-dasharray="2 3"/><circle r="22" stroke="#ddd" stroke-width="6" stroke-dasharray="5 6" fill="#393936"/><circle r="11" fill="#20231f"/><path d="M-85 -82l15-13m4-2 6-4M85 82L70 95m-4 2-6 4" stroke="#fff" stroke-width="4"/></g>`
  const bike=(i)=>`<svg viewBox="0 0 790 446" aria-hidden="true">
    <ellipse fill="#161812" opacity=".18" cx="397" cy="405" rx="357" ry="12"/>${wheel(167,i)}${wheel(619,i)}
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
    ${i===2?'<path d="M167 276L101 125H251L167 276M75 125H251" stroke="#121212" stroke-width="6"/>':''}
    <path stroke="#141615" stroke-width="14" d="M297 166L262 ${i===2?69:41}M547 131l-20-65 60-16"/>
    <path d="M206 ${i===2?60:34}q7-13 25-10l109 8q5 9-9 10h-46q-30 17-69 4Z" fill="#191b18" transform="translate(0 ${i===2?-1:0})"/>
    <path d="M251 ${i===2?68:42}l11 9 32-12" stroke="#222" stroke-width="4"/>
    <path d="M${i===2?'298 177':'282 112'}L167 276l176 17" stroke="#202121" stroke-width="15"/>
    <path d="M${i===2?'298 177':'282 112'}L167 276l176 17" stroke="var(--accent)" stroke-width="8"/>
    <path d="M343 293L274 88M${i===2?'313 201':'282 112'}L534 87L557 148 343 293" stroke="#191a16" stroke-width="29"/>
    <path d="M343 293L274 88M${i===2?'313 201':'282 112'}L534 87L557 148 343 293" stroke="var(--accent)" stroke-width="22"/>
    <path d="M557 148L619 276" stroke="#191b19" stroke-width="21"/><path d="M557 148L619 276" stroke="var(--accent)" stroke-width="14"/>
    <path d="M574 171l-12 7m19 6-12 7M274 105l13-5" stroke="#171a13" stroke-width="6"/>
    <path d="M567 56Q625 112 540 135" stroke="#333" stroke-width="2"/>
    <path d="${i===2?'M574 55L534 20 475 34':'M571 53h32q35 0 35 28t-27 26h-26'}" stroke="#171a14" stroke-width="16"/>
    <path d="${i===2?'M502 27l-22 5':'M593 53h23m-8 54h-21'}" stroke="#666" stroke-width="12" stroke-dasharray="2 4"/>
    ${i===2?'':'<path d="M621 51l12-10 19 43" stroke="#30322f" stroke-width="8"/>'}
    <path stroke="#333" stroke-width="4" d="M165 259L343 254M170 311l173 20M156 263l9 51"/><circle cx="167" cy="276" r="15" fill="#222" stroke="#98998f" stroke-width="4"/>
    <circle cx="343" cy="293" r="37" fill="#222" stroke="#444" stroke-width="6" stroke-dasharray="2 3"/><circle cx="343" cy="293" r="27" stroke="#94978f" stroke-width="9" stroke-dasharray="25 8"/><path d="M343 293l41 36" stroke="#111" stroke-width="12"/><path d="M374 332h26" stroke="#444" stroke-width="8"/><circle cx="343" cy="293" r="5" fill="#aaa"/>
    </g><text x="407" y="257" fill="#151613" transform="rotate(-34 407 257)" font-family="Arial,sans-serif" font-weight="900" font-style="italic" font-size="17">RODA KECIL</text>
    </svg>`
  const brand=`<a class="brand" href="#top"><svg viewBox="0 0 58 32" width="54" aria-hidden="true"><path fill="#ccff39" d="M0 32L18 0h10L10 32Zm15 0L33 0h22L39 14l3 18H31l-2-11-5 11Z"/></svg> RODA KECIL</a>`
  const body=`<header id="top">${brand}<nav><a href="#bikes">${t('Bikes','Basikal')}</a><a href="#rides">${t('Club rides','Kayuhan')}</a><a href="#shop">${t('Shop','Kedai')}</a></nav></header>
    <main><section id="bikes"><div class="picker"><span>01 — ${t('The collection','Koleksi kami')}</span><div>${bikes.map((b,i)=>`<button data-model="${i}" aria-pressed="${!i}">${b[1]}</button>`).join('')}</div></div>
    <div aria-live="polite">${bikes.map(([name,type,color,gears,tyres,kg,rm,description],i)=>`<article class="model" style="--accent:${color}" ${i?'hidden':''}><div class="copy"><strong>RK • 0${i+1} / 03</strong><h1>${name.split(' ')[0]}<br><i>0${i+1}.</i></h1><p>${description}</p><b>RM ${rm.toLocaleString('en-US')}</b></div><figure><div class="stripe"></div><span>${type}</span>${bike(i)}<small>RK—0${i+1}　 /　 ${t('Side profile','Pandangan sisi')}</small></figure><dl>${[[t('Gearing','Gear'),gears],[t('Tyres','Tayar'),tyres],[t('Weight','Berat'),kg+' kg'],[t('Frame','Rangka'),'Aluminium']].map(([dt,dd])=>`<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('')}</dl></article>`).join('')}</div></section>
    <section id="rides"><span>02 — ${t('Roda Kecil club','Kelab Roda Kecil')}</span><h2>${t('Weekend rides','Kayuhan hujung minggu')}</h2><p>${t('Meet outside our shop in Ipoh. Open either ride to see the start time and format.','Berkumpul di hadapan kedai kami di Ipoh. Pilih kayuhan untuk melihat waktu mula dan jenis aktiviti.')}</p>${rides.map(([day,hour,km,title,info])=>`<details><summary><b>${day}</b><em>${title}</em><b>${km}</b></summary><p>${hour} · ${info}</p></details>`).join('')}</section>
    <section id="shop"><div><span>03 — Ipoh, Perak</span><h2>${t('The shop','Kedai kami')}</h2></div><p>26, Jalan Roda Indah,<br>30300 Ipoh, Perak<br>kru@rodakecil.example</p><p>${t('Tuesday – Sunday','Selasa – Ahad')}<br>10.00 – 19.00</p></section></main><footer>${brand}<a href="#top">${t('Back to top','Kembali ke atas')} ↑</a></footer>`
  const css=`
    body{background:#111210;color:#f3f4ed;font:16px/1.5 Arial,sans-serif}a{color:inherit;text-decoration:none}header,footer,nav,.brand,.picker,.picker>div,#shop{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
    header,footer{padding:22px 5vw;border-bottom:1px solid #41423c}.brand{font:bold italic 24px/.92 Arial,sans-serif;letter-spacing:-1.6px;gap:8px}nav a,.picker,span,small,dt,button,footer>a:last-child{font:bold 13px/1.3 monospace;text-transform:uppercase;letter-spacing:.04em}nav a:hover,footer a:hover{color:#ccff39}
    .picker{padding:24px 5vw}.picker>div{gap:6px}button{border:1px solid #62635f;background:transparent;border-radius:25px;padding:10px 19px}button:hover{border-color:white}button[aria-pressed=true]{color:#12140c;background:#ccff39;border-color:#ccff39}
    .model{display:grid;grid-template-columns:36fr 64fr;align-items:center}.copy{padding:3vw 2vw 3vw 5vw}strong{font:bold 14px monospace;color:var(--accent)}h1,h2{font:italic 1000 8.1vw/.84 Arial,sans-serif;text-transform:uppercase;letter-spacing:-.075em}h1{margin:1.7vw 0 2vw}h1 i{color:var(--accent)}.copy p{max-width:345px;color:#cbccc6}.copy b{display:block;font-size:clamp(24px,2.1vw,39px);margin-top:18px;letter-spacing:-1px}
    figure{background:#e4e4da;color:#191c12;position:relative;isolation:isolate;overflow:hidden;align-self:stretch;display:grid;align-items:center;padding:2vw}.stripe{position:absolute;inset:0 19% 0 33%;transform:skew(-28deg);background:var(--accent);z-index:-1;border-left:7px solid #e4e4da;box-shadow:-15px 0 var(--accent),-20px 0 #e4e4da,-27px 0 var(--accent)}figure span,small{position:absolute;top:19px;left:22px;font-size:12px}small{inset:auto 22px 16px auto}figure svg{width:100%;filter:drop-shadow(2px 5px 2px #1112)}
    dl{margin:0;display:grid;grid-column:1/-1;grid-template-columns:repeat(4,1fr);border-top:1px solid #474844}dl div{padding:24px 5vw;border-right:1px solid #474844}dt{color:#a9ada3}dd{font-weight:800;font-size:clamp(19px,2vw,38px);letter-spacing:-.05em;margin:4px 0 0}
    section:not(#bikes){padding:6vw 5vw}#rides{background:#ccff39;color:#10120e}h2{font-size:clamp(37px,6vw,95px);margin:18px 0;line-height:.96}#rides>p{max-width:520px;margin:20px 0 35px}details{border-top:2px solid}summary{display:grid;grid-template-columns:1fr 3fr 1fr 30px;align-items:center;gap:12px;padding:18px 0;list-style:none}summary:after{content:'+';font-size:32px}details[open] summary:after{content:'−'}summary em{font-size:clamp(23px,2.7vw,48px);letter-spacing:-.05em;font-weight:bold}details p{padding-bottom:20px}footer{border-top:1px solid #454743}
    @media(max-width:875px){.model{grid-template-columns:1fr}.copy{padding:24px 5vw}.copy p{max-width:100%;margin:12px 0}.copy b{margin:0}h1{font-size:12vw;margin:12px 0}h1 br{display:none}h1 i{margin-left:.22em}figure{padding:28px 3vw}.picker{gap:12px;padding-bottom:0}dl div{padding:20px 3vw}.copy strong{display:none}section:not(#bikes){padding:50px 5vw}}
    @media(max-width:610px){header,footer{justify-content:center;gap:14px}dl{grid-template-columns:1fr 1fr}dl div{border-bottom:1px solid #474844;padding:14px 5vw}summary{grid-template-columns:1fr 1fr 24px;gap:0}summary em{grid-row:2;grid-column:1/4}button{padding:9px 12px}nav a,button,.picker span{font-size:12px}figure span,small{font-size:10px;top:10px;left:12px}small{inset:auto 12px 8px auto}#shop{flex-direction:column;align-items:flex-start}.picker>div{gap:4px}}
  `
  const script=`(()=>{
    const buttons=document.querySelectorAll('[data-model]');
    buttons.forEach((button,i)=>button.onclick=()=>{
      buttons.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
      document.querySelectorAll('.model').forEach((el,j)=>el.hidden=i!==j);
    });
  })();`
  return {body,css,script}
}
