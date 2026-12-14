export function florist(t) {
  const occasions = [
    [t('Birthday','Hari lahir'),t('A birthday in bloom','Mekar hari lahirmu'),t('Coral & marigold','Karang dan jingga'),t('May this year surprise you in all the best ways. Happy birthday!','Semoga tahun ini penuh kejutan manis. Selamat hari lahir!')],
    [t('Thank you','Terima kasih'),t('A little gratitude','Tanda penghargaan'),t('Lilac & peach','Ungu lembut dan pic'),t('You made a big difference. Thank you for being there.','Kehadiranmu amat bermakna. Terima kasih kerana sentiasa di sisi.')],
    [t('Just because','Saja nak beri'),t('Thinking of you','Teringat padamu'),t('Rose & buttercream','Merah jambu dan krim'),t('A few flowers to brighten an ordinary day.','Bunga kecil ini untuk menceriakan harimu.')]
  ]
  const sizes = [
    [t('Posy','Mini'),7,68],
    [t('Signature','Klasik'),12,108],
    [t('Grand','Istimewa'),18,158]
  ]
  const ring=(count,shape)=>Array.from({length:count},(_,i)=>`<g transform="rotate(${360*i/count})">${shape}</g>`).join('')
  const bloom = `<svg viewBox="-52 -52 104 104" aria-hidden="true">${ring(8,'<ellipse cy="-26" rx="15" ry="24" fill="currentColor"/>')}<circle r="15" fill="#ffca55"/></svg>`
  const flowers = [
    [160,118,-18,1.02],[341,130,6,1.15],[257,135,-25,1],[155,230,22,1.22],[320,236,18,1.1],[220,286,-8,.85],[234,198,-6,1.11],
    [88,162,-18,.87],[407,194,25,.96],[123,302,-33,.92],[369,295,7,.86],[280,318,7,.85],
    [69,247,13,.8],[423,263,7,.77],[312,62,-7,.82],[204,59,-16,.79],[164,352,9,.7],[329,357,11,.67]
  ]
  const bouquet = `<svg class="bouquet" viewBox="0 0 490 600" role="img" aria-label="${t('Hand-tied bouquet of gerberas and daisies with eucalyptus sprigs','Sejambak gerbera dan daisi dengan ranting kayu putih')}">
    <defs>
      <g id="leaf"><path d="M0 0Q-47-52 4-113Q46-42 0 0Z" fill="currentColor"/><path d="M0 0L4-96" stroke="#f7e4ae" stroke-width="1.5" opacity=".65"/></g>
      <g id="sprig"><path d="M0 0Q-15-87 0-192" stroke="#41624b" stroke-width="3" fill="none"/>${Array.from({length:5},(_,i)=>`<ellipse cx="-26" cy="${-38-i*31}" rx="24" ry="14" transform="rotate(36 -26 ${-38-i*31})" fill="#598369"/><ellipse cx="9" cy="${-51-i*31}" rx="21" ry="13" transform="rotate(-33 9 ${-51-i*31})" fill="#7b9b77"/>`).join('')}</g>
      <g id="disc"><circle r="19" fill="#663027"/>${ring(13,'<circle cy="-14" r="2.8" fill="#ffb026"/>')}<circle r="8" fill="#a4481d"/>${ring(6,'<circle cy="-6" r="1.8" fill="#ffcd49"/>')}</g>
      <g id="gerbera">${ring(18,'<path d="M0 0Q-19-58-2-63Q16-61 0 0Z" fill="var(--deep)"/>')}${ring(15,'<path d="M0 0Q-23-51 0-56Q19-55 0 0Z" fill="var(--petal)"/><path d="M0-8L-2-47" stroke="var(--deep)" stroke-width="1.2"/>')}${ring(13,'<ellipse cy="-21" rx="6" ry="15" fill="var(--deep)"/>')}<use href="#disc"/></g>
      <g id="daisy">${ring(11,'<ellipse cy="-29" rx="12" ry="31" fill="#fff9df" stroke="#edd2ad" stroke-width="1.2"/><path d="M0-15L0-44" stroke="#efc593"/>')}<use href="#disc"/></g>
      <g id="poppy">${ring(6,'<path d="M0 0C-22-12-53-53-20-56Q12-71 33-49Q43-31 0 0Z" fill="var(--sun)" stroke="var(--accent)" stroke-width="1.6"/><path d="M0 0L-11-45M0 0L6-49M0 0L20-41" stroke="var(--accent)" stroke-width="2" opacity=".65"/>')}<use href="#disc"/></g>
    </defs>
    <ellipse cx="256" cy="567" rx="121" ry="13" fill="#b9533d" opacity=".16"/>
    <path d="M240 453L21 225L240 86L476 206L272 459Z" fill="#e6a16f"/>
    ${flowers.map(([x,y],i)=>`<path class="f${i<7?0:i<12?1:2}" d="M${x} ${y}Q240 421 ${177+(i*31)%142} ${540+(i*19)%35}" fill="none" stroke="${['#3e684d','#789549','#5c813d'][i%3]}" stroke-width="6"/>`).join('')}
    ${[[-52,172,184],[-21,186,211],[14,265,218],[41,315,231],[72,290,326],[-75,184,340]].map(([r,x,y])=>`<use href="#sprig" transform="translate(${x} ${y}) rotate(${r})"/>`).join('')}
    ${[-83,-62,-40,-27,-8,16,38,51,72,88].map((r,i)=>`<use href="#leaf" color="${i%2?'#28533d':'#47734b'}" transform="translate(245 272) rotate(${r}) translate(0 -84) scale(1.3)"/>`).join('')}
    <path d="M33 273L206 450L181 526L305 539L280 447L462 273L267 372Z" fill="#fff6df"/>
    <path d="M41 289L235 459L326 525L304 442L442 310L224 382Z" fill="#f4c99e"/>
    <path d="M237 436L181 525L231 514L258 440L397 333Z" fill="#fff3db"/>
    ${flowers.map(([x,y,a,s],i)=>`<use class="f${i<7?0:i<12?1:2}" href="#${['gerbera','poppy','daisy','poppy','gerbera','daisy','gerbera'][i%7]}" transform="translate(${x} ${y}) rotate(${a}) scale(${s} ${s*.92})"/>`).join('')}
    <path d="M216 437L285 439M246 437Q132 365 142 435Q167 488 246 437Q333 362 345 419Q356 464 246 437Q181 455 138 507M246 437Q300 464 360 509" fill="none" stroke="var(--deep)" stroke-width="15" stroke-linecap="round"/>
    <ellipse cx="246" cy="437" rx="15" ry="13" fill="var(--petal)"/>
  </svg>`
  const body = `<header><a class="logo" href="#choose">${bloom}kuntum</a><nav><a href="#gift">${t('Gift card','Kad ucapan')}</a><a href="#care">${t('Care','Penjagaan')}</a><a href="#visit">${t('Find us','Lokasi')} ↘</a></nav></header>
    <main><section id="choose" data-occasion="0" data-size="1">
    <figure>${bouquet}<figcaption id="palette">${occasions[0][2]}</figcaption></figure>
    <div class="shop"><small>${t('Cut fresh in Petaling Jaya','Dipetik segar di Petaling Jaya')}</small><h1 id="title">${occasions[0][1]}</h1>
    <p>${t('Gerberas, poppies and daisies, tied by hand with eucalyptus and a satin bow. Each bouquet includes a handwritten note.','Gerbera, popi dan daisi diikat dengan ranting kayu putih dan reben satin. Setiap jambangan disertakan kad bertulis tangan.')}</p>
    <fieldset><legend>${t('What’s the occasion?','Untuk majlis apa?')}</legend><div class="occasions">${occasions.map(([name],i)=>`<button data-for="${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div></fieldset>
    <fieldset><legend>${t('Pick a size','Pilih saiz')}</legend><div class="sizes">${sizes.map(([name,count],i)=>`<button data-count="${i}" aria-pressed="${i===1}"><b>${name}</b>${count} ${t('stems','tangkai')}</button>`).join('')}</div></fieldset>
    <a class="next" href="#gift">${t('Write a card','Tulis kad')} ↓ <strong id="total" aria-live="polite">RM 108</strong></a></div></section>
    <section id="gift"><div><small>${t('The finishing touch','Sentuhan akhir')}</small><h2>${t('In your words','Kata-kata anda')}</h2>
    <label for="note">${t('Personal message','Pesanan peribadi')}</label><textarea rows="4" id="note" maxlength="160">${occasions[0][3]}</textarea>
    <div class="tools"><button id="suggest">${t('Use suggested message','Guna cadangan ucapan')}</button><span id="chars">${occasions[0][3].length} / 160</span></div></div>
    <div><div class="paper">${bloom}<p id="preview">${occasions[0][3]}</p><b>kuntum</b></div><p id="choice">${occasions[0][2]} · ${sizes[1][0]} · RM 108</p><a class="link" href="#visit">${t('How to order','Cara menempah')} ↘</a></div></section>
    <section id="care"><h2>${t('Keep them lovely','Kekalkan kesegaran')}</h2><div>${t([
      ['When the bouquet arrives','Remove the paper and ribbon. Snip about 2 cm off each stem at an angle and place the flowers in a clean vase.'],
      ['A good spot','Pick a cool corner with indirect light, away from ripening fruit and hot windows.'],
      ['Fresh water daily','Remove leaves below the waterline. Rinse the vase each morning and fill it with fresh water.']
    ],[
      ['Apabila bunga tiba','Tanggalkan kertas dan reben. Potong kira-kira 2 cm dari hujung setiap tangkai secara menyerong dan masukkan ke dalam pasu bersih.'],
      ['Tempat yang sesuai','Pilih sudut yang sejuk dengan cahaya tidak langsung. Jauhkan bunga daripada buah yang sedang masak dan tingkap panas.'],
      ['Air bersih setiap hari','Buang daun yang terendam. Bilas pasu dan isikan air bersih setiap pagi.']
    ]).map(([title,desc],i)=>`<details ${i===0?'open':''}><summary>${title}</summary><p>${desc}</p></details>`).join('')}</div></section></main>
    <footer id="visit"><div><small>${t('Studio pickup','Ambil di studio')}</small><h2>Kuntum PJ</h2><p>16, Jalan Kelopak, Seksyen 14<br>46100 Petaling Jaya, Selangor<br>${t('Tuesday – Sunday, 10 am – 6 pm','Selasa – Ahad, 10 pagi – 6 petang')}</p></div>
    <div><h3>hello@kuntum.example</h3><p>${t('To order, email your selection, card message and pickup date at least two days ahead. This preview stays on this page.','Untuk menempah, e-mel pilihan bunga, ucapan dan tarikh pengambilan sekurang-kurangnya dua hari lebih awal. Pratonton ini kekal di halaman ini sahaja.')}</p></div></footer>`
  const css = `
    body{background:#fff8ed;color:#562c25;font:16px/1.55 Arial,sans-serif}header,.logo,nav,.next,.tools,.occasions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}header,.next,.tools{justify-content:space-between}header{padding:18px 6vw;border-bottom:1px solid #f0bc9f}.logo{font:bold 39px/1 Georgia;letter-spacing:-.07em;color:#ba3826;gap:5px}.logo svg,.paper svg{width:42px}a{color:inherit;text-decoration:none}nav{gap:clamp(14px,3vw,52px);font-weight:bold;font-size:14px}nav a:hover,.link,#suggest{text-decoration:underline;text-underline-offset:4px}
    section,footer{display:grid;align-items:center;grid-template-columns:1fr 1fr;gap:6vw;padding:clamp(36px,6vw,100px) max(6vw,calc((100vw - 1280px)/2))}#choose{--petal:#ff7862;--deep:#bc301f;--sun:#ffc339;--accent:#ef7822;padding-block:4vw}#choose[data-occasion="1"]{--petal:#d2a8ee;--deep:#744993;--sun:#ffad84;--accent:#ed6758}#choose[data-occasion="2"]{--petal:#fca5b4;--deep:#af254c;--sun:#ffdf85;--accent:#eea735}
    figure{position:relative;background:#ffd8b8;border-radius:50% 50% 15px 15px;padding:5% 2% 24px;text-align:center}[data-occasion="1"] figure{background:#eee1f7}[data-occasion="2"] figure{background:#f8d4d1}.bouquet{width:100%;max-height:660px}[data-size="0"] .f1,[data-size="0"] .f2,[data-size="1"] .f2{display:none}figcaption{font:italic 22px Georgia;color:var(--deep)}
    h1,h2,h3{font:bold clamp(50px,6vw,97px)/.98 Georgia;letter-spacing:-.055em;margin:14px 0 20px}h1,h2,small{color:#b53824}h2{font-size:clamp(39px,5vw,76px)}h3{font-size:clamp(25px,3vw,45px)}small{font-weight:bold;letter-spacing:.11em;text-transform:uppercase;font-size:12px}p{max-width:51ch}fieldset{margin:22px 0;padding:0;border:none}legend,label{padding:0 0 10px;font-weight:bold;display:block}
    button{background:none;border:1px solid #d6a28e;border-radius:28px;padding:10px 15px;font-size:14px}.occasions{gap:8px}button[aria-pressed=true]{background:#ffe0c8;border-color:#bb3827;box-shadow:inset 0 0 0 1px #bb3827}button:hover{background:#ffeada}.sizes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sizes button{padding:12px 4px;border-radius:14px;font-size:13px}.sizes b{display:block;font-size:16px}
    .next{padding:14px 23px;background:#b73822;color:white;border-radius:30px;font-weight:bold}.next:hover{background:#8b2a1a}.next strong{font-size:20px}
    #gift{background:#ffd1af}textarea{resize:vertical;width:100%;padding:16px;border:1px solid #b76952;border-radius:16px;background:#fff8ef}.tools{font-size:14px}#suggest{padding:4px 0;border:0}#gift>div+div{text-align:center}.paper{border:1px solid #f2b599;outline:1px solid #efa18b;outline-offset:-10px;background:#fff9ed;box-shadow:0 12px 24px #6b190e1a;transform:rotate(-2deg);padding:36px 9%;color:#b53824}.paper svg{margin:auto}.paper p{white-space:pre-wrap;font:italic clamp(20px,2vw,31px)/1.4 Georgia;min-height:4em;margin:20px auto;color:#562c25}.paper b{font:bold 22px Georgia;letter-spacing:-.06em}#choice{margin:30px auto 8px}
    details{border-top:1px solid #dab198;padding:18px 0}summary{font-weight:bold}details p{padding-top:9px}footer{background:#812f21;color:#fff4df}footer small,footer h2{color:#ffce9e}
    @media(max-width:790px){section,footer{grid-template-columns:1fr;gap:35px}#choose{padding-block:26px 44px;gap:20px}figure{padding:13px 0 18px;border-radius:140px 140px 14px 14px}.bouquet{max-height:360px}.shop{max-width:550px}h1{font-size:clamp(42px,9vw,67px)}.sizes b{font-size:14px}.sizes button{font-size:12px}.sizes{gap:5px}nav{font-size:13px}}
  `
  const script = `(() => {
    const occasions=${JSON.stringify(occasions)},sizes=${JSON.stringify(sizes)}
    const get=id=>document.getElementById(id)
    const main=get('choose'), note=get('note')
    let edited=false
    function preview(){
      get('preview').textContent=note.value
      get('chars').textContent=note.value.length+' / 160'
    }
    function suggest(){
      edited=false
      note.value=occasions[main.dataset.occasion][3]
      preview()
    }
    get('suggest').addEventListener('click',suggest)
    note.addEventListener('input',()=>{edited=true;preview()})
    for(const [key,attr] of [['occasion','for'],['size','count']]){
      const buttons=main.querySelectorAll('[data-'+attr+']')
      buttons.forEach(button=>button.addEventListener('click',()=>{
        main.dataset[key]=button.dataset[attr]
        buttons.forEach(other=>other.setAttribute('aria-pressed',String(other===button)))
        const occasion=occasions[main.dataset.occasion], size=sizes[main.dataset.size]
        get('title').textContent=occasion[1]
        get('palette').textContent=occasion[2]
        get('total').textContent='RM '+size[2]
        get('choice').textContent=occasion[2]+' · '+size[0]+' · RM '+size[2]
        if(!edited)suggest()
      }))
    }
  })()`
  return {body,css,script}
}
