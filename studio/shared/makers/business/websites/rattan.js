export function rattan(t) {
  const items = [
    [t('Bayu lounge chair','Kerusi santai Bayu'),t('The high, fan-shaped back catches the breeze. A removable cotton cushion settles into a low oval seat.','Penyandar tinggi berbentuk kipas membenarkan angin lalu. Kusyen kapas di atas tempat duduk bujur boleh ditanggalkan.'),'72 × 78 × 98',890,t('Open hexagonal cane','Anyaman mata punai')],
    [t('Ruas sideboard','Kabinet Ruas'),t('Two airy woven doors hide a full-width adjustable shelf. Designed for table linen, ceramics and everyday treasures.','Dua pintu beranyam menyembunyikan satu rak lebar yang boleh dilaras. Sesuai untuk menyimpan alas meja dan pinggan mangkuk.'),'134 × 44 × 80',1590,t('Double diagonal weave','Anyaman serong berganda')],
    [t('Temu coffee table','Meja kopi Temu'),t('A raised lip frames the round tabletop. Tuck a weekend read onto the lower shelf and keep the top clear for tea.','Bibir meja membingkai permukaan bulat. Simpan bahan bacaan di rak bawah supaya ada ruang untuk hidangan minum petang.'),'86 × 86 × 45',680,t('Tight basket weave','Anyaman bakul rapat')]
  ]
  const finishes = [t('Honey','Madu'),t('Walnut','Walnut'),t('Charcoal','Arang')]
  const pieces = [
    `<path d="M162 268Q0 7 300 17Q600 7 438 268Z" fill="url(#cane)"/>
    <path d="M162 268Q0 7 300 17Q600 7 438 268M171 260Q24 21 300 32Q576 21 429 260M300 26V220M209 38L261 225M391 38L339 225" class="rod"/>
    <path class="leg" d="M215 284L198 403M386 284L403 403M174 263L139 441M426 263L461 441M156 356Q300 399 444 356"/>
    <path d="M142 250V299C142 374 458 374 458 299V250" fill="url(#cane)" class="rim"/>
    <path d="M141 246V274C141 347 459 347 459 274V246" fill="#e3ceb0" stroke="#b19a79" stroke-width="3"/>
    <ellipse cx="300" cy="246" rx="159" ry="55" fill="#fff0d5" stroke="#dac098" stroke-width="3"/>
    <path class="rod" d="M137 178Q57 152 104 260L159 337M463 178Q543 152 496 260L441 337M158 330Q300 393 442 330"/>`,
    `<path class="leg" d="M88 345L78 413M512 345L522 413M138 325V389M462 325V389"/>
    <rect x="50" y="124" width="500" height="232" rx="24" fill="url(#wood)" class="rim"/>
    <rect x="68" y="142" width="225" height="196" rx="17" fill="url(#diagonal)" class="rim"/>
    <rect x="307" y="142" width="225" height="196" rx="17" fill="url(#diagonal)" class="rim"/>
    <path class="rod" d="M266 222V254M334 222V254M54 125H546"/>
    <path d="M154 125Q112 97 149 66V51H178V66Q215 97 173 125Z" fill="#a35233"/>
    <path d="M165 59Q167 16 113 12Q111 36 158 42M167 48Q223 49 224 10Q177 7 167 48" fill="#6c723e"/>
    <path d="M392 124Q338 122 332 93H481Q475 122 421 124Z" fill="#fff3d8"/>`,
    `<path class="leg" d="M103 146L78 373M497 146L522 373"/>
    <ellipse cx="300" cy="324" rx="213" ry="62" fill="url(#basket)" class="rim"/>
    <path class="leg" d="M184 192L162 419M416 192L438 419"/>
    <path d="M43 145V184C43 302 557 302 557 184V145" fill="url(#diagonal)" class="rim"/>
    <ellipse cx="300" cy="145" rx="257" ry="85" fill="url(#basket)" class="rim"/>
    <ellipse cx="300" cy="145" rx="243" ry="75" fill="none" stroke="var(--dark)" stroke-width="3"/>
    <ellipse cx="353" cy="142" rx="64" ry="19" fill="#efe2be"/><path d="M323 90V126Q353 159 383 126V90" fill="#9e4429"/><ellipse cx="353" cy="90" rx="30" ry="8" fill="#50291c"/><path d="M382 95q45-3 1 26" fill="none" stroke="#9e4429" stroke-width="7"/>`
  ]
  const art = `<svg viewBox="0 0 600 480" aria-hidden="true">
  <defs>
    <linearGradient id="wood" x2="0" y2="1"><stop stop-color="var(--glow)"/><stop offset=".5" stop-color="var(--tan)"/><stop offset="1" stop-color="var(--dark)"/></linearGradient>
    <pattern id="cane" width="16" height="16" patternUnits="userSpaceOnUse"><path fill="var(--dark)" opacity=".24" d="M0 0H16V16H0Z"/><path d="M0 4H16M4 0V16M12 0V16M0 12H16M0 0L16 16M16 0L0 16" stroke="var(--tan)" stroke-width="2.5"/><path d="M0 5H16M5 0V16M13 0V16M0 13H16" stroke="var(--glow)"/></pattern>
    <pattern id="diagonal" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="var(--dark)"/><path d="M0 0L12 12M0 12L12 0" stroke="var(--tan)" stroke-width="6"/><path d="M0 12L12 0" stroke="var(--glow)" stroke-width="2"/></pattern>
    <pattern id="basket" width="22" height="12" patternUnits="userSpaceOnUse"><rect width="22" height="12" fill="var(--tan)"/><path d="M0 3H11M11 9H22" stroke="var(--glow)" stroke-width="5"/><path d="M0 0H22M0 6H22" stroke="var(--dark)"/></pattern>
    ${pieces.map((p,i)=>`<g id="p${i}">${p}</g>`).join('')}
  </defs>
  <ellipse cx="300" cy="414" rx="235" ry="35" fill="#654224" opacity=".12"/>
  ${pieces.map((_,i)=>`<use href="#p${i}" class="piece p${i}"/>`).join('')}</svg>`
  const body = `<header><b>∿ lilit</b><a href="#collection">${t('Furniture','Perabot')}</a><a href="#process">${t('Craft','Kraf')}</a><a href="#studio">${t('Studio visit','Lawatan studio')} ↘</a></header>
    <main><section id="collection" data-item="0" data-tone="0"><div class="gallery"><small>01 — 03 &nbsp; / &nbsp; ${t('The Veranda series','Siri Serambi')}</small>${art}<div class="picker">${items.map(([name],i)=>`<button data-product="${i}" aria-pressed="${i===0}"><svg viewBox="0 0 600 480" width="96" aria-hidden="true"><use href="#p${i}"/></svg>${name.split(' ').find(s=>['Bayu','Temu','Ruas'].includes(s))}</button>`).join('')}</div></div>
    <div class="copy" aria-live="polite"><small id="index">LILIT / 01</small><h1 id="product">${items[0][0]}</h1><p id="notes">${items[0][1]}</p><strong id="price">RM 890</strong>
    <div class="finish"><small>${t('Finish','Kemasan')}</small><div>${finishes.map((f,i)=>`<button data-finish="${i}" aria-pressed="${i===0}">${f}</button>`).join('')}</div></div>
    <details open><summary>${t('Product details','Butiran perabot')}</summary><p>${t('Width × depth × height','Lebar × kedalaman × tinggi')}<br><b id="size">${items[0][2]} cm</b></p><p id="weave">${items[0][4]}</p></details>
    <a class="cta" href="#studio">${t('See it in person','Lihat di studio')} <span>↘</span></a></div></section>
    <section id="process"><small>${t('The workshop','Bengkel kami')}</small><h2>${t('From cane to curve','Dari rotan ke perabot')}</h2><div class="steps">${t([
      ['01 / Select','We sort each length of rattan by diameter and flexibility, saving the thicker stems for the frame.'],
      ['02 / Bend','Steam softens the poles. We shape them around wooden moulds and leave them to cool overnight.'],
      ['03 / Weave','Fine strips cross the frame by hand. We bind the joints and brush on your chosen finish.']
    ],[
      ['01 / Pilih','Kami mengasingkan rotan mengikut garis pusat dan kelenturan. Batang tebal dijadikan rangka.'],
      ['02 / Lentur','Rotan dikukus hingga lembut, dilentur mengikut acuan kayu lalu dibiarkan sejuk semalaman.'],
      ['03 / Anyam','Jalur halus dianyam pada rangka dengan tangan. Kami mengikat sambungan dan menyapu kemasan pilihan anda.']
    ]).map(([name,info])=>`<article><h3>${name}</h3><p>${info}</p></article>`).join('')}</div></section></main>
    <footer id="studio"><div><h2>Studio Lilit</h2><p>8, Lorong Anyaman, 31400 Ipoh, Perak<br>${t('Thursday – Sunday, 11 am – 5 pm','Khamis – Ahad, 11 pagi – 5 petang')}</p></div><div><small>${t('Your selection','Pilihan anda')}</small><h3 id="selection">${items[0][0]} / ${finishes[0]}</h3><p>${t('Email us with your selection to arrange a visit. Each piece takes six weeks to make.','E-mel pilihan anda untuk menetapkan waktu lawatan. Setiap perabot mengambil masa enam minggu untuk disiapkan.')}</p><b>studio@lilit.example</b></div></footer>`
  const css = `
    body{font:16px/1.58 Arial,sans-serif;color:#303920;background:#faf6e9}a{color:inherit;text-decoration:none}header,.picker,.finish div,.cta{display:flex;align-items:center;flex-wrap:wrap;gap:18px}header{background:#303920;color:#fbf3d9;padding:15px 5vw;gap:10px 3vw;font-size:14px}header b{font:bold 42px/1 Georgia;letter-spacing:-.07em;color:#ffc467;margin-right:auto}header a:hover{text-decoration:underline}
    #collection{display:grid;grid-template-columns:56% 44%;--glow:#ffd17d;--tan:#b4722f;--dark:#733f19}#collection[data-tone="1"]{--glow:#bd875a;--tan:#774125;--dark:#462310}#collection[data-tone="2"]{--glow:#827664;--tan:#494133;--dark:#211f18}
    .gallery{display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:38px 4vw;background:linear-gradient(113deg,#fff5 18%,transparent 18% 29%,#fff2 29% 48%,transparent 48%),linear-gradient(#e6ce99 67%,#d2af77 67%,#f5d99e)}.gallery>small{align-self:flex-start}.gallery>svg{width:100%;max-height:565px;margin:18px 0}.rod,.leg,.rim{stroke:var(--dark);stroke-linecap:round;stroke-linejoin:round;stroke-width:8}.rod,.leg{fill:none}.leg{stroke-width:17}.piece{display:none}[data-item="0"] .p0,[data-item="1"] .p1,[data-item="2"] .p2{display:inline}
    small,summary{font:bold 12px/1.5 Arial;letter-spacing:.13em;text-transform:uppercase}button{background:transparent;border:1px solid transparent;padding:7px;font-size:14px}.picker{flex-wrap:nowrap;gap:10px}.picker button{background:#fffaea8a;border-radius:7px}.picker [aria-pressed=true],button:hover{border-color:currentColor}.picker svg{width:clamp(55px,7vw,110px)}
    .copy{align-self:center;padding:clamp(32px,5vw,115px)}h1,h2{font:normal clamp(48px,5.6vw,105px)/.99 Georgia;letter-spacing:-.055em;max-width:13ch;margin:20px 0}p{max-width:45ch;opacity:.85}strong{display:block;margin:15px 0;font-size:24px}details,.finish{border-top:1px solid #bdbba5;padding:17px 0}.finish div{gap:9px;margin-top:9px}.finish button{display:flex;align-items:center;gap:6px;border-radius:4px}.finish button:before{content:"";height:19px;width:19px;border-radius:50%;background:#b4722f}[data-finish="1"]:before{background:#774125!important}[data-finish="2"]:before{background:#494133!important}.finish [aria-pressed=true]{border-color:#303920}details p{margin-top:6px;font-size:14px}.cta{padding:14px 20px;background:#303920;color:#fff6db;justify-content:space-between}.cta:hover{background:#545c34}
    #process,footer{padding:clamp(42px,7vw,120px) 6vw}#process{background:#303920;color:#fff3d7}h2{font-size:clamp(40px,5vw,86px);max-width:none}h3{font:normal 27px Georgia;margin:14px 0}.steps,footer{display:grid;grid-template-columns:repeat(3,1fr);gap:34px;margin-top:45px}article{border-top:1px solid #9a9c74}article h3{color:#ffca73}footer{grid-template-columns:1fr 1fr;margin:0}footer b{display:block;margin-top:12px}
    @media(max-width:780px){#collection,.steps,footer{grid-template-columns:1fr}.gallery{padding:22px 5vw}.gallery>svg{max-height:380px}.copy{padding:36px 6vw}header b{font-size:33px;flex-basis:100%}header{font-size:13px}.picker svg{width:clamp(54px,18vw,95px)}}
  `
  const script = `(() => {
    const items=${JSON.stringify(items)}, finishes=${JSON.stringify(finishes)}
    const view=document.getElementById('collection')
    function set(id,value){document.getElementById(id).textContent=value}
    for(const [key,attr] of [['item','product'],['tone','finish']]){
      const choices=view.querySelectorAll('[data-'+attr+']')
      choices.forEach(choice=>choice.addEventListener('click',()=>{
        view.dataset[key]=choice.dataset[attr]
        choices.forEach(other=>other.setAttribute('aria-pressed',String(other===choice)))
        const [name,notes,size,price,weave]=items[view.dataset.item]
        set('index','LILIT / 0'+(+view.dataset.item+1))
        set('product',name)
        set('notes',notes)
        set('size',size+' cm')
        set('price','RM '+price)
        set('weave',weave)
        set('selection',name+' / '+finishes[view.dataset.tone])
      }))
    }
  })()`
  return {body,css,script}
}
