export function repair(t) {
  // All the diagrams use the same paper, marker and fold-line conventions.
  const shape = (points, color = "#fffbed") => `<path d="${points}" fill="${color}"/>`;
  const fold = d => `<path stroke="#1641b8" stroke-dasharray="7 7" fill="none" d="${d}"/>`;
  const marker = d => `<path stroke="#1641b8" fill="none" marker-end="url(#tip)" d="${d}"/>`;
  const flower = (x,y,r=1,color="#ff603e") => `<g transform="translate(${x} ${y}) scale(${r})"><path d="M0-16C-24-49-40-8-17-6C-57 1-30 35-10 14C-22 50 22 50 10 14C30 35 57 1 17-6C40-8 24-49 0-16Z" fill="${color}"/><circle r="11" fill="#ffe477"/></g>`;
  const strip = shape("M40 66H360V176H40Z");
  const pleats = shape("M42 49 117 72 117 195 42 171Z", "#ffbfac") + shape("M117 72 201 45V169L117 195Z") +
    shape("M201 45 281 73 281 196 201 169Z", "#ffbfac") + shape("M281 73 358 42V164L281 196Z");
  const tent = shape("M116 33H314L363 174H167Z", "#bc774a") + shape("M116 33H314L266 202H63Z", "#f3b46d");
  const label = t("READING", "BACA");
  const shirt = shape("M162 29Q199 60 238 29L274 37 332 87 293 128 267 104 267 208H133V104L107 128 68 87 126 37Z", "#9a8aed") +
    shape("M157 32Q198 82 243 31L238 29Q200 56 162 29Z", "#fb765b") + flower(200,122,.85,"#ffe477");
  const roll = shape("M91 66H309V174H91Q50 117 91 66Z", "#a692fd") + `<ellipse cx="309" cy="120" rx="32" ry="54" fill="#7561c8"/><path fill="none" d="M302 66C256 65 278 185 315 158S312 59 296 101Q287 128 311 128"/>`;
  const tube = (x,y) => `<g transform="translate(${x} ${y})">${shape("M-36 0V104Q0 130 36 104V0Z","#f9c186")}<ellipse rx="36" ry="14" fill="#aa653a"/></g>`;
  const boxBack = shape("M58 79 248 55 342 91V184L151 213 58 162Z","#bc7549") + shape("M58 79 151 121V213L58 162Z","#e8914f");
  const boxFront = shape("M151 121 342 91V184L151 213Z","#ffc591");
  const tubes = tube(115,62) + tube(195,52) + tube(273,44);
  const projects = [
    {
      material:t("Paper scraps","Lebihan kertas"), name:t("Pocket comic","Komik poket"), time:10,
      kit:t("One long strip of used paper, a pencil and coloured pencils.","Sejalur panjang kertas terpakai, sebatang pensel dan pensel warna."),
      steps:[
        [t("Pick a strip","Pilih jalur kertas"), t("Turn the blank side up. A strip about four times as long as it is tall gives you four square panels.","Letak bahagian kosong menghadap ke atas. Pilih jalur yang panjangnya empat kali lebarnya supaya setiap petak komik berbentuk segi empat sama."),strip + flower(79,121,.6) + fold("M120 66V176M200 66V176M280 66V176")],
        [t("Find the middle","Cari titik tengah"),t("Bring the short edges together, press the crease and open the strip again.","Temukan kedua-dua hujung pendek, tekan lipatan dan buka semula jalur."),strip+fold("M200 66V176")+marker("M335 102C265 4 117 9 69 100")],
        [t("Make a zigzag","Lipat secara zigzag"),t("Fold each end to the centre. Open out the strip and reverse the middle fold to make a W.","Lipat kedua-dua hujung ke tengah. Buka jalur dan terbalikkan lipatan tengah supaya bentuknya seperti huruf W."),pleats + marker("M35 121H91")+marker("M368 119H315")],
        [t("Draw four frames","Lukis empat babak"),t("Draw a seed, a sprout, a bud and a flower, or tell your own story. Fold it flat to carry it.","Lukis biji benih, tunas, kudup dan bunga, atau reka cerita sendiri. Lipat rata untuk dibawa bersama."),pleats + `<ellipse cx="80" cy="129" rx="10" ry="7" fill="#984630"/><path d="M159 154v-31m80 31v-43m81 39v-39" fill="none"/>` + shape("M159 133Q129 132 137 107Q159 111 159 133Q161 112 184 112Q184 136 159 133","#68ad78") + shape("M239 123Q208 109 239 81Q269 111 239 123","#f86c4a") +flower(320,100,.77)],
      ]
    },
    {
      material:t("Thin cardboard","Kadbod nipis"), name:t("Flip desk sign","Papan tanda dua muka"), time:8,
      kit:t("A clean rectangle of thin packaging card and a thick marker.","Sekeping kadbod pembungkus nipis berbentuk segi empat tepat yang bersih dan pen penanda tebal."),
      steps:[
        [t("Check the card","Periksa kadbod"),t("Choose a flat, flexible piece without staples. Lay it down with the longer edges on the left and right.","Pilih kepingan rata yang boleh dilipat dan tiada kokot. Letakkan sisi panjang di kiri dan kanan."),shape("M123 17H277V221H123Z","#f5b474")+shape("M123 17H277V40H123Z","#da8651")],
        [t("Fold in half","Lipat dua"),t("Bring the short edges together. Press the fold with your fingers and open it halfway.","Temukan kedua-dua sisi pendek. Tekan lipatan dengan jari dan buka separuh."),shape("M123 17H277V221H123Z","#f5b474")+fold("M123 119H277")+marker("M262 30C362 52 365 176 265 198")],
        [t("Stand it up","Tegakkan kadbod"),t("Set both short edges on a desk. Spread them apart until the sign stands steadily like a tent.","Letakkan kedua-dua sisi pendek di atas meja. Jarakkan kedua-duanya sehingga kadbod berdiri kukuh seperti khemah."),tent+marker("M118 214H56")+marker("M307 185H362")],
        [t("Give each side a job","Tulis dua pesanan"),t("Keep the fold at the top when you write. Try “Reading” on one face and “Let’s chat” on the other. Turn the sign to change your message.","Pastikan lipatan di atas semasa menulis. Cuba “Baca” pada satu muka dan “Jom borak” pada muka satu lagi. Pusing papan tanda untuk menukar pesanan."),tent + `<g transform="translate(188 117) skewX(-16)"><text fill="#122b69" stroke="none" font-family="system-ui,sans-serif" font-size="34" font-weight="900" text-anchor="middle">${label}</text><path fill="none" d="M-60 22Q0 11 60 22"/></g>`+flower(249,163,.58)],
      ]
    },
    {
      material:t("Old T-shirt","Kemeja-T lama"), name:t("Mini bolster","Bantal peluk mini"), time:5,
      kit:t("A clean soft T-shirt and two wide, short fabric ribbons.","Sehelai kemeja-T lembut yang bersih dan dua reben kain yang lebar dan pendek."),
      steps:[
        [t("Smooth it out","Ratakan baju"),t("Lay the T-shirt flat and smooth any wrinkles. A thicker shirt makes a firmer roll.","Bentangkan baju dan ratakan kedutan. Baju tebal menghasilkan gulungan yang lebih padat."),shirt],
        [t("Tuck the sleeves in","Lipat lengan ke dalam"),t("Fold both sleeves towards the centre to make a rectangle. Keep the edges straight.","Lipat kedua-dua lengan ke tengah supaya bentuknya menjadi segi empat tepat. Pastikan tepinya lurus."),shirt+fold("M133 38V111M267 38V111")+marker("M80 79Q119 15 169 81")+marker("M320 79Q281 15 231 81")],
        [t("Roll from the collar","Gulung dari kolar"),t("Roll the collar down to the hem with even pressure. Tuck in any loose corners as you go.","Gulung dari kolar hingga ke hujung bawah dengan tekanan sekata. Selitkan bucu yang terkeluar semasa menggulung."),roll+marker("M338 66Q389 119 340 170")],
        [t("Tie two bows","Ikat dua simpulan reben"),t("Wrap a ribbon near each end and tie a bow. Try the cushion under your wrists while sketching. Undo the bows to wash the shirt.","Lilitkan reben berhampiran setiap hujung dan ikat simpulan reben. Alas pergelangan tangan semasa melakar. Buka ikatan untuk membasuh baju."),roll + [126,247].map(x => `<g transform="translate(${x} 0)">${shape("M0 65Q-23 120 0 175H17Q-7 120 17 65Z","#ff764d")}${shape("M8 65Q-42 72-29 41Q-6 27 8 65Q22 27 41 42Q60 71 8 65Z","#ff764d")}</g>`).join("")],
      ],
    },
    {
      material:t("Cardboard tubes","Tiub kadbod"), name:t("Pencil caddy","Bekas alat tulis"), time:12,
      kit:t("Three clean cardboard tubes, a small open box, spare paper and coloured pens.","Tiga tiub kadbod bersih, kotak kecil terbuka, kertas lebihan dan pen warna."),
      steps:[
        [t("Check the fit","Periksa saiz"),t("Pick an open box with a solid base. The tubes should stand taller than its sides.","Pilih kotak terbuka dengan tapak yang kukuh. Pastikan tiub lebih tinggi daripada sisi kotak."),boxBack+boxFront],
        [t("Choose three tubes","Pilih tiga tiub"),t("Stand three tubes side by side. Test a pencil in each one so you can still see the top.","Dirikan tiga tiub bersebelahan. Masukkan sebatang pensel ke dalam setiap tiub dan pastikan hujung atasnya kelihatan."),tubes],
        [t("Fill the gaps","Isi ruang kosong"),t("Place the tubes inside the box. Fold scrap paper and tuck it into gaps until the tubes stay upright.","Letakkan tiub di dalam kotak. Lipat kertas lebihan dan selitkan ke dalam ruang kosong sehingga tiub tegak."),boxBack+tubes+boxFront+marker("M52 36 90 96")],
        [t("Sort and decorate","Asingkan dan hias"),t("Draw a different symbol for each tube on the box. Sort pencils, pens and brushes by symbol. Move the whole set by holding the box.","Lukis lambang berbeza untuk setiap tiub pada kotak. Asingkan pensel, pen dan berus mengikut lambang. Pegang kotak untuk mengalihkan semuanya."),boxBack+tubes+shape("M109 61 93 11 107 8 123 61Z","#8876ee")+shape("M191 51 195 8 210 10 205 51Z","#3dbc7e")+shape("M268 44 290 7 302 15 282 46Z","#ff694b")+boxFront+flower(187,155,.53)+flower(247,145,.53,"#987ee7")+flower(304,139,.53,"#71b279")],
      ]
    }
  ];
  function art(content) {
    return `<svg viewBox="0 0 400 238" aria-hidden="true"><g stroke="#16264e" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">${content}</g></svg>`;
  }
  const body = `
    <svg aria-hidden="true" width="0" height="0" class="defs"><defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#1641b8"/></marker></defs></svg>
    <header><strong><svg width="48" height="48" viewBox="-45 -45 90 90" stroke="#16264e" stroke-width="4" aria-hidden="true">${flower(0,0,1.1)}</svg>Lipat Lab</strong><span>${t("Made", "Siap")} <b id="finished">0 / 4</b></span></header>
    <main>
      <div class="intro"><h1>${t("Give scraps a", "Guna semula")} <em>${t("second life.", "dengan gaya.")}</em></h1>
        <p>${t("Choose something you already have. Follow four illustrated steps at your own pace.", "Pilih bahan yang ada di rumah. Ikut empat langkah bergambar mengikut rentak kamu.")}</p>
      </div>
      <div class="workbench">
        <section class="shelf"><h2>${t("Pick a material", "Pilih bahan")}</h2>
          <div class="materials">${projects.map((a,i) => `<button data-project="${i}" aria-pressed="${i===0}">${art(a.steps[3][2])}<span><b>${a.material}</b><small>${a.name}</small></span><i class="done" hidden>✓</i></button>`).join("")}</div>
        </section>
        <section class="paper" aria-label="${t("Illustrated guide","Panduan bergambar")}">
          ${projects.map((a,i) => `<article ${i ? "hidden" : ""}>
            <div class="title"><h2>${a.name}</h2><span>~${a.time} ${t("min", "minit")}</span></div>
            <p class="kit"><strong>${t("You’ll need", "Bahan")} / </strong>${a.kit}</p>
            <div class="lesson">
              <div class="sheet">
                ${a.steps.map(([name,note,diagram],j) => `<div class="frame" ${j ? "hidden" : ""}>
                  <figure>${art(diagram)}<span>0${j+1}</span></figure>
                  <h3>${name}</h3><p>${note}</p>
                </div>`).join("")}
              </div>
              <div class="index">
                <div class="count">${t("Checklist","Senarai semak")} <b>0 / 4</b></div>
                <progress aria-label="${t("Steps complete", "Langkah selesai")}" max="4" value="0"></progress>
                ${a.steps.map(([name],j) => `<button data-step="${j}" aria-pressed="${j===0}"><span>${j+1}</span>${name}</button>`).join("")}
                <button class="check">✓ ${t("Mark as done", "Tandakan siap")}</button>
                <p class="cheer" role="status"></p>
              </div>
            </div>
          </article>`).join("")}
        </section>
      </div>
      <footer>${t("Your checklist lasts until the page reloads. Pick any completed step to undo it.", "Senarai semak kekal sehingga halaman dimuat semula. Pilih langkah yang sudah siap untuk membatalkan tanda.")}</footer>
    </main>`;
  const css = `
    body{background:#f6f1e6;color:#18274b;background-image:radial-gradient(#d8d4c7 .8px,transparent .9px);background-size:16px 16px}
    header,main{width:min(1180px,92%);margin:auto}
    header,header strong,.title,.count,.intro{display:flex;gap:12px;align-items:center;justify-content:space-between}
    header{padding:15px 0;border-bottom:2px solid}
    header strong{font:900 1.7rem/1.05 system-ui;letter-spacing:-.06em;gap:5px}
    header>span,.title span{font:750 .86rem/1.2 ui-monospace,monospace;background:#ffe37b;border:2px solid;border-radius:50px;padding:8px 13px;transform:rotate(2deg)}
    h1,h2,h3{font-weight:850;letter-spacing:-.047em;line-height:1.08}
    .intro{margin:clamp(28px,4vw,48px) 0;gap:32px}
    h1{font-size:clamp(2.4rem,5.35vw,4.85rem);line-height:1.02;max-width:16ch;letter-spacing:-.065em}
    em{color:#193fc5;font-family:Georgia,serif;font-weight:700}
    .intro p{max-width:32ch;font-size:1.08rem;line-height:1.5;font-weight:540}
    button{color:inherit;background:#fffdf6;border:0;text-align:left;cursor:pointer;line-height:1.27;font-weight:680;border-radius:12px;transition:background .16s}
    button:focus-visible{outline:3px dashed #ad340c;outline-offset:3px}
    button:hover{background:#ffe782}
    .defs{position:absolute}
    .workbench{display:grid;grid-template-columns:minmax(220px,.36fr) 1fr;gap:clamp(18px,2.6vw,35px)}
    .shelf h2{font-size:1.55rem;margin:5px 0 17px}
    .materials{display:grid;gap:12px}
    .materials button{display:flex;align-items:center;gap:8px;position:relative;min-height:92px;padding:11px 13px;border:2px solid;box-shadow:3px 3px #172746}
    .materials svg{width:34%;flex:none;transform:rotate(-5deg)}
    .materials b,.materials small{display:block}
    .materials small{margin-top:5px;font-weight:520}
    .materials button[aria-pressed=true]{background:#ff997f;box-shadow:1px 1px #172746}
    .done{position:absolute;right:-5px;top:-8px;background:#9ce4a4;font:900 14px/24px system-ui;text-align:center;width:28px;border-radius:50%;border:2px solid}
    .paper{position:relative;background:#fffdf5;border:2px solid;border-radius:6px;padding:clamp(16px,2.6vw,32px);box-shadow:5px 6px #18274b}
    .paper:before{content:"";position:absolute;top:-12px;left:55%;width:24%;height:23px;background:repeating-linear-gradient(-55deg,#ad9bef 0 7px,#bbaaf6 7px 10px);transform:rotate(-3deg);opacity:.92}
    .title{flex-wrap:wrap}
    .title h2{font-size:clamp(1.8rem,3.2vw,2.8rem)}
    .title span{background:#c5b9ff;transform:rotate(-3deg)}
    .kit{margin:15px 0 21px;font-size:.96rem;max-width:68ch}
    .kit strong{color:#1942bf}
    .lesson{display:grid;grid-template-columns:1.55fr minmax(189px,1fr);gap:clamp(14px,2vw,30px)}
    .frame figure{background:#dcd7ff;position:relative;border:1.5px solid;border-radius:14px;padding:5% 3%}
    .frame svg{width:100%;filter:drop-shadow(4px 6px 0 #2b28722e)}
    .frame figure span{position:absolute;left:8px;top:8px;background:#18274b;color:white;padding:4px 7px;border-radius:6px;font:750 .82rem/1.2 monospace}
    h3{margin:17px 0 8px;font-size:1.55rem}
    .index{display:grid;align-content:start;gap:7px}
    .count{font-size:.92rem;font-weight:780}
    progress{width:100%;height:12px;accent-color:#1744bd;margin-bottom:6px}
    .index button{display:flex;align-items:center;gap:8px;padding:10px 8px;font-size:.93rem}
    .index [aria-pressed=true]{background:#ffe47e}
    .index button span{flex:none;border:1.5px solid;border-radius:50%;width:26px;line-height:23px;text-align:center;font-size:.84rem}
    .index button.complete span{background:#9ce4a4;font-weight:900}
    .index .check{background:#173fbd;color:white;justify-content:center;text-align:center;padding:14px 10px;margin-top:5px}
    .index .check:hover{background:#162e8d}
    .cheer{font-weight:680;color:#236a48;font-size:.93rem}
    footer{margin:27px 0 42px;font-size:.87rem}
    @media(max-width:940px){
      .workbench{grid-template-columns:1fr}
      .materials{grid-template-columns:repeat(4,minmax(0,1fr))}
      .materials button{flex-direction:column;align-items:start}
      .materials svg{width:74px}
      .intro p{max-width:26ch}
    }
    @media(max-width:650px){
      .intro{display:block;margin:24px 0}
      .intro p{max-width:none;font-size:1rem;margin-top:13px}
      header strong{font-size:1.25rem}
      header svg{width:34px}
      header>span{font-size:.75rem;padding:6px 8px}
      .materials{grid-template-columns:1fr 1fr}
      .materials button{padding:10px;font-size:.9rem;gap:4px}
      .materials svg{width:65px}
      .lesson{grid-template-columns:1fr}
      .sheet{order:0}
      .frame figure{padding:4%}
      .frame figure svg{max-height:215px}
      .index [data-step]{min-height:44px}
      .index{gap:3px}
    }`;
  const script = `
    (() => {
      const controls = [...document.querySelectorAll('[data-project]')];
      const guides = [...document.querySelectorAll('article')];
      const complete = guides.map(() => false);
      controls.forEach((btn,i) => {
        btn.onclick = () => {
          guides.forEach((guide,n) => {
            guide.hidden = n !== i;
            controls[n].setAttribute('aria-pressed', n === i);
          });
        };
      });
      guides.forEach((guide,i) => {
        const frames = [...guide.querySelectorAll('.frame')];
        const choices = [...guide.querySelectorAll('[data-step]')];
        const check = guide.querySelector('.check');
        const done = new Set();
        let active = 0;
        function update() {
          frames.forEach((frame,n) => {
            frame.hidden = active !== n;
            choices[n].setAttribute('aria-pressed', n === active);
            choices[n].classList.toggle('complete',done.has(n));
            choices[n].querySelector('span').textContent = done.has(n) ? '✓' : n+1;
          });
          check.textContent = done.has(active) ? ${JSON.stringify(t("↶ Undo this step","↶ Batal tanda siap"))} : ${JSON.stringify(t("✓ Mark as done","✓ Tandakan siap"))};
          complete[i] = done.size === frames.length;
          guide.querySelector('progress').value = done.size;
          guide.querySelector('.count b').textContent = done.size + ' / 4';
          guide.querySelector('.cheer').textContent = complete[i] ? ${JSON.stringify(t("Made by you! Try it out.","Hasil tangan kamu! Jom cuba."))} : '';
          controls[i].querySelector('.done').hidden = !complete[i];
          document.getElementById('finished').textContent = complete.filter(Boolean).length + ' / 4';
        }
        choices.forEach((btn,n) => btn.onclick = () => { active = n; update(); });
        check.onclick = () => {
          if (done.has(active)) done.delete(active);
          else {
            done.add(active);
            const next = choices.findIndex((_,n) => !done.has(n) && n > active);
            if (next >= 0) active = next;
            else if (done.size < choices.length) active = choices.findIndex((_,n) => !done.has(n));
          }
          update();
        };
      });
    })();`;
  return {body, css, script};
}
