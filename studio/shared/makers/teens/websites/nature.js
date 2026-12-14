export function nature(t) {
  const marks = [
    t("Beak", "Paruh"), t("Long tail", "Ekor panjang"), t("Clear wings", "Sayap jernih"),
    t("Antennae", "Sesungut"), t("Four legs", "Empat kaki"),
  ];
  const colours = [
    [t("Orange", "Jingga"), "#eb752c"], [t("Blue", "Biru"), "#2575b1"],
    [t("Green", "Hijau"), "#50824a"], [t("Black", "Hitam"), "#182928"],
  ];
  // Draw each animal once, then reuse the same plate for the key and the journal.
  const plates = [
    {
      name: t("Hornbill", "Burung enggang"), marks: [0, 1], colours: [0, 3],
      note: t("Look for a second curve above the bill and a bold black band across the white tail.", "Perhatikan lengkung di atas paruh serta jalur hitam lebar pada ekor putihnya."),
      art: `<path fill="#fff9db" d="M119 119 21 215 80 234 156 137Z"/><path fill="#112d2a" d="m50 187 55 13-13 18-59-15Z"/>
        <path fill="#112d2a" d="M73 174Q81 143 125 92C141 75 132 42 158 32Q182 18 207 45L214 64C193 90 228 140 182 175Q134 201 73 174"/>
        <path fill="#fff8d9" d="M122 179Q188 162 199 136Q200 182 157 185Z"/>
        <path fill="#254943" d="M68 175Q114 94 153 91C203 87 181 163 68 175"/>
        <path stroke="#68917c" stroke-linecap="round" stroke-width="3" fill="none" d="M104 148Q133 137 153 112M95 158Q134 146 145 133M116 130Q132 121 138 110"/>
        <path fill="#ffbd32" d="M193 43Q287 27 308 92Q283 66 200 83Q212 60 193 43"/>
        <path fill="#ed6a27" d="M194 43Q210 15 249 27Q275 35 280 10Q298 38 260 45Z"/>
        <path fill="#a7391b" d="m203 40 19-12q-1 10 20 14M205 72Q262 57 302 85Q264 69 201 83Z"/>
        <circle cx="178" cy="51" r="10" fill="#ff772b"/><circle cx="179" cy="50" r="6" fill="#101f21"/><circle cx="182" cy="48" r="2" fill="white"/>
        <path d="M136 185l-5 12m28-15-5 12" stroke="#433826" stroke-width="7" stroke-linecap="round"/>`,
    },
    {
      name: t("Kingfisher", "Burung pekaka"), marks: [0], colours: [0, 1],
      note: t("Trace the pointed bill back to the blue cap. Notice the orange chest and short tail.", "Lihat paruh runcing dan kepala birunya. Dada berwarna jingga dan ekornya pendek."),
      art: `<path fill="#164562" d="M128 115 46 198 104 193 147 151Z"/>
        <path fill="#176da0" d="M77 172Q82 129 122 86L99 67Q115 61 108 52Q176-1 225 73L207 97Q223 178 147 181Z"/>
        <path fill="#f18b42" d="M156 111Q175 114 203 92Q238 172 150 185L99 173Z"/>
        <path fill="#fff5d8" d="m147 87 35 2 23-12-8 28-33 21Z"/>
        <path fill="#214151" d="m179 71 120 20-93 1Z"/>
        <path fill="#38b4ca" d="M75 169Q113 83 171 107Q161 148 75 169"/>
        <path stroke="#185386" stroke-width="5" fill="none" stroke-linecap="round" d="M97 153 139 127M120 149l22-12M132 51l3 6m12-13 3 5m12-6 2 6"/>
        <circle cx="177" cy="69" r="9" fill="#f9dfa9"/><circle cx="178" cy="69" r="6" fill="#142f41"/><circle cx="179" cy="67" r="2" fill="white"/>
        <path d="m141 181-4 15m23-15-3 11" stroke="#bc4d25" stroke-width="6" stroke-linecap="round"/>`,
    },
    {
      name: t("Tree frog", "Katak pokok"), marks: [4], colours: [2],
      note: t("Spot the wide toe pads and folded back legs. Follow the pale line from the eye to the shoulder.", "Cari hujung jari yang lebar dan kaki belakang yang berlipat. Ikuti garis cerah dari mata ke bahu."),
      art: `<path fill="#32664e" d="M115 179Q47 155 69 125Q96 108 151 151L198 179Z"/>
        <path fill="#7aaa4a" d="M89 160Q112 74 187 78Q196 42 222 65L250 102Q245 169 180 178Z"/>
        <path fill="#e9ea9a" d="M124 173Q169 147 161 111Q193 125 250 102Q236 190 124 173"/>
        <path fill="#48844b" d="M115 172Q46 130 81 108Q102 94 152 158L75 200Q60 190 115 172M167 135Q154 143 191 180L242 174Q242 192 181 195Q128 152 167 135"/>
        <path fill="#75a14e" d="M196 133 218 157 246 149 253 155 221 173Z"/>
        <circle cx="184" cy="79" r="26" fill="#508041"/><circle cx="184" cy="79" r="19" fill="#edcf6b"/><ellipse cx="184" cy="79" rx="14" ry="7" fill="#173629"/><circle cx="190" cy="76" r="3" fill="white"/>
        <path stroke="#fff0ba" stroke-width="4" fill="none" d="M115 115Q146 87 167 102Q190 122 244 104"/>
        <g fill="#79a446"><circle cx="76" cy="197" r="7"/><circle cx="88" cy="200" r="6"/><circle cx="243" cy="182" r="7"/><circle cx="228" cy="188" r="6"/></g>`,
    },
    {
      name: t("Butterfly", "Rama-rama"), marks: [3], colours: [0, 3],
      note: t("Compare the two wing tips. Look for rows of cream spots and dark veins on both sides.", "Bandingkan kedua-dua hujung sayap. Cari bintik krim dan urat gelap pada kedua-dua belah sayap."),
      art: `<g transform="rotate(-12 160 120)">${[1, -1].map(s => `<g transform="translate(160 0) scale(${s} 1)">
        <path fill="#182e2b" d="M0 119C33 44 147-8 132 61Q121 115 85 131C140 205 30 238 0 142"/>
        <path fill="#ee7637" d="M7 119Q69 46 95 59Q105 99 7 129M9 132Q95 114 77 173Q32 207 9 132"/>
        <path stroke="#24332b" stroke-width="4" fill="none" d="M4 129 101 75M7 130l76 24M13 134l36 59M0 94Q12 57 32 55"/>
        <g fill="#fff0b3">${[[104, 45],[118, 55],[113, 73],[101, 95],[91, 112],[90, 153],[80, 183],[62, 192],[31, 186]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g></g>`).join("")}<ellipse fill="#182e2b" cx="160" cy="129" rx="9" ry="46"/></g>`,
    },
    {
      name: t("Dragonfly", "Pepatung"), marks: [1, 2], colours: [1, 3],
      note: t("Count four transparent wings. Look for a long, slim body with blue bands.", "Kira empat sayap lutsinar. Perhatikan badannya yang panjang dan ramping dengan jalur biru."),
      art: `<g transform="rotate(29 160 120)">
        ${[1,-1].map(s => `<g transform="translate(160 0) scale(${s} 1)" stroke="#357777" stroke-width="2">
          <path fill="#dffff9" fill-opacity=".78" d="M3 90C121 9 160 46 113 67Q64 87 3 90M2 96C169 72 147 129 102 126Q50 123 2 96"/>
          <path fill="none" d="M4 89 115 52M5 96l110 17M60 70l22 6m-22 28 9-12m3-26-2-10m20 55-14 9"/></g>`).join("")}
        <path stroke="#122831" stroke-width="11" stroke-linecap="round" d="M160 63V224"/><path stroke="#177dab" stroke-width="10" stroke-dasharray="13 4" d="M160 124V221"/>
        <ellipse cx="160" cy="93" rx="13" ry="27" fill="#1b85ad"/><circle cx="151" cy="61" r="12" fill="#153943"/><circle cx="169" cy="61" r="12" fill="#153943"/><circle cx="155" cy="56" r="4" fill="#8adcd9"/><circle cx="173" cy="56" r="4" fill="#8adcd9"/></g>`,
    },
    {
      name: t("Squirrel", "Tupai"), marks: [1, 4], colours: [0],
      note: t("Find the bushy tail curling over the back. The front paws sit close together.", "Cari ekor kembang yang melengkung di atas belakangnya. Kedua-dua kaki hadapannya rapat."),
      art: `<path fill="#b8582a" d="M149 181C37 210 8 90 56 44C99 7 145 32 160 70Q125 46 108 75Q83 117 149 181"/>
        <path stroke="#f8ac55" stroke-width="5" fill="none" stroke-linecap="round" d="M96 161Q32 95 85 61M111 176Q47 147 53 96M66 62Q95 37 119 46"/>
        <path fill="#dc7936" d="M108 169Q100 137 166 103L184 83 182 51Q199 46 208 69Q239 61 261 100Q258 112 218 118Q230 167 189 187Q117 203 108 169"/>
        <path fill="#fff1c9" d="M172 182Q200 158 204 111Q231 104 256 103Q247 116 219 119Q232 178 172 182"/>
        <path fill="#ba5827" d="M118 167Q132 126 170 141Q183 160 159 180L189 189Q143 202 118 167M188 121 239 150Q240 160 224 157L181 139Z"/>
        <circle cx="223" cy="89" r="8" fill="#321f15"/><circle cx="225" cy="87" r="3" fill="white"/><circle cx="259" cy="101" r="6" fill="#321f15"/>`,
    },
  ];
  const icon = (i) => `<svg viewBox="0 0 320 240" aria-hidden="true"><use href="#animal${i}"/></svg>`;
  const botanical = `<g id="frond"><path d="M0 0Q25-56 7-165Q38-60 0 0"/>${Array.from({length: 6}, (_,i) => `<g transform="translate(${i < 3 ? 14 : 15} ${-23-i*22}) scale(${1 - i*.095})"><path d="M0 0Q-58-12-64-69Q-15-43 0 0M0 3Q67-9 73-55Q25-42 0 3"/></g>`).join("")}</g>`;
  const body = `
    <svg class="library" width="0" height="0" aria-hidden="true"><defs>
      ${botanical}${plates.map((p,i) => `<symbol id="animal${i}" viewBox="0 0 320 240">${p.art}</symbol>`).join("")}
    </defs></svg>
    <header>
      <strong class="brand"><svg width="38" height="40" viewBox="0 0 38 40" aria-hidden="true"><path fill="currentColor" d="M4 37Q10 28 13 25Q-1 6 37 1Q39 30 16 28L8 39Z"/><path stroke="#f7f4df" stroke-width="2" d="m12 28 16-17M18 21l-1-9m5 5 8-1" fill="none"/></svg>Rimba</strong>
      <span class="cap edition">${t("Malaysia · Field guide 01", "Malaysia · Panduan lapangan 01")}</span>
      <button id="jump">${t("Journal", "Jurnal")} <b id="total">0</b> ↓</button>
    </header>
    <main>
      <section class="atlas">
        <div class="finder">
          <div class="cap red">✳ &nbsp; ${t("Wildlife finder", "Kenali hidupan liar")}</div>
          <h1>${t("What did you spot?", "Apa yang kamu nampak?")}</h1>
          <p>${t("Pick clues to narrow down the six drawings. Watch from a distance.", "Pilih ciri untuk menapis enam ilustrasi ini. Perhatikan dari jauh.")}</p>
          <fieldset><legend>${t("Features", "Ciri fizikal")}</legend><div class="chips">${marks.map((m,i) => `<button data-mark="${i}" aria-pressed="false">${m}</button>`).join("")}</div></fieldset>
          <fieldset><legend>${t("Main colours", "Warna utama")}</legend><div class="chips">${colours.map(([name,colour],i) => `<button data-colour="${i}" aria-pressed="false"><i style="--swatch:${colour}"></i>${name}</button>`).join("")}</div></fieldset>
          <div class="line"><strong aria-live="polite">${t("Matches", "Padanan")} <span id="matches">6 / 6</span></strong><button id="clear">${t("Clear clues", "Padam pilihan")}</button></div>
          <div class="choices">${plates.map((p,i) => `<button data-pick="${i}" title="${p.name}" aria-label="${p.name}" aria-pressed="${i === 0}">${icon(i)}</button>`).join("")}</div>
          <p id="empty" hidden>${t("No drawing has all these clues. Remove a clue to look again.", "Tiada ilustrasi yang sepadan dengan semua ciri. Buang satu ciri dan cuba lagi.")}</p>
        </div>
        <figure>
          <svg class="scene" viewBox="0 0 540 345" aria-hidden="true">
            <rect width="540" height="345" fill="#b9d5b1"/><circle fill="#f7dd85" cx="287" cy="161" r="147"/>
            <circle fill="none" stroke="#f9f0b6" stroke-width="1.5" cx="287" cy="161" r="155"/>
            <path fill="#95b888" d="M0 168 67 208 117 178 203 253 324 229 485 130 540 175V345H0Z"/>
            <g fill="#689a6d"><use href="#frond" transform="translate(0 267) rotate(24) scale(1.45)"/><use href="#frond" transform="translate(565 256) rotate(-34) scale(1.48)"/></g>
            <path d="M-5 329Q240 284 552 243" stroke-width="22" stroke="#614632" fill="none"/><path d="M0 319Q195 281 540 234" stroke-width="6" stroke="#916747" fill="none"/>
            <use id="wild" href="#animal0" width="413" height="310" x="57" y="33"/>
            <g fill="#255a43"><use href="#frond" transform="translate(42 387) rotate(-15) scale(1.2)"/><use href="#frond" transform="translate(540 403) rotate(-27) scale(1.2)"/></g>
            <g fill="#174737"><use href="#frond" transform="translate(-26 397) rotate(56) scale(1.4)"/><use href="#frond" transform="translate(514 400) rotate(-63) scale(1.27)"/></g>
          </svg>
          <span id="number" class="cap">01 / 06</span>
          <figcaption>
            <div aria-live="polite"><h2 id="animal">${plates[0].name}</h2><p id="note">${plates[0].note}</p></div>
            <div class="log"><button id="record">＋ ${t("Log sighting", "Catat penemuan")}</button><small id="logged" role="status"></small></div>
          </figcaption>
        </figure>
      </section>
      <section id="journal" tabindex="-1">
        <h2>${t("My field journal", "Jurnal lapangan saya")}</h2>
        <p>${t("Counts only. No locations or names. Everything clears when you reload.", "Bilangan sahaja. Tiada lokasi atau nama. Semua catatan dipadam apabila halaman dimuat semula.")}</p>
        <p id="blank">${t("Your first sighting will appear here.", "Penemuan pertama kamu akan muncul di sini.")}</p>
        <div class="entries">${plates.map((p,i) => `<div class="entry" hidden>${icon(i)}<strong>${p.name}</strong><button data-less="${i}" aria-label="${t("Subtract one", "Tolak satu")} · ${p.name}">−</button><b aria-live="polite">0</b><button data-more="${i}" aria-label="${t("Add one", "Tambah satu")} · ${p.name}">+</button></div>`).join("")}</div>
      </section>
    </main>`;
  const css = `
    body{background:#f6f4e8;color:#183f31}
    header,main{width:min(1180px,91%);margin:auto}
    header,.line,.log,.entry,.brand,#jump,.chips,.chips button{display:flex;align-items:center;gap:9px}
    header,.line{justify-content:space-between}
    header{border-bottom:1px solid #9aaf99;padding:18px 0}
    h1,h2,.brand{font:normal clamp(2.6rem,5vw,4.65rem)/.99 Georgia,serif;letter-spacing:-.055em;text-wrap:balance}
    .brand{font-size:2.1rem;font-style:italic;font-weight:bold;gap:3px}
    .cap{font:700 .73rem/1.4 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase}
    .red{color:#a54322;margin-bottom:13px}
    .library{position:absolute}
    button{cursor:pointer;background:none;color:inherit;border:1px solid #9daf99;border-radius:40px;padding:9px 15px;font:600 .9rem/1.27 system-ui,sans-serif;min-height:40px}
    button:hover{background:#e4ead3;border-color:#183f31}
    button:focus-visible{outline:3px solid #e67237;outline-offset:2px}
    #jump b{background:#f0d581;min-width:1.65rem;border-radius:20px;padding:3px}
    .atlas{display:grid;grid-template-columns: .88fr 1.12fr;align-items:center;gap:clamp(20px,5vw,76px);padding:clamp(28px,4vw,58px) 0}
    p{color:#4e6555;font-size:.97rem;line-height:1.55}
    .finder>p, #journal>p,figcaption p{margin-top:12px}
    fieldset{margin:20px 0 0;padding:0;border:0}
    legend,.line{font-weight:730;font-size:.91rem;padding:0 0 8px}
    .chips{flex-wrap:wrap;gap:7px}
    .chips i{background:var(--swatch);width:14px;height:14px;border:1px solid #ffffff70;border-radius:50%}
    .chips button[aria-pressed=true]{background:#194934;color:white;border-color:#194934}
    .line{margin-top:20px;border-top:1px solid #c3ceba;padding-top:8px}
    #clear{text-decoration:underline;text-underline-offset:3px;border:0;padding:6px 2px}
    .choices{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
    .choices button{border-radius:10px;background:#e8ebd8;border:2px solid transparent;padding:3px}
    .choices button[aria-pressed=true],.choices button:hover{border-color:#245941;background:#f6dc8f}
    figure{position:relative;background:#113e30;color:#fffce9;border-radius:50% 50% 22px 22px / 22% 22% 22px 22px;overflow:hidden}
    .scene{width:100%}
    #number{position:absolute;left:6%;top:21%;background:#fff8dc;padding:7px 10px;border-radius:4px;color:#1e4f35;transform:rotate(-6deg)}
    figcaption{padding:clamp(20px,3vw,36px)}
    h2{font-size:clamp(2.05rem,3.3vw,3rem)}
    figcaption p{color:#dee9d3;max-width:51ch}
    .log{flex-wrap:wrap;margin-top:22px;gap:15px}
    #record{background:#ffde82;border:0;padding:14px 20px;color:#183f31;font-weight:750}
    #record:hover{background:#ffebaf}
    #record:disabled{opacity:.55;cursor:default}
    #journal{padding:35px 0 64px;border-top:1px solid #a6bda1}
    #blank{font-style:italic}
    .entries{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px;margin-top:22px}
    .entry{border-top:1px solid #a6bda1;padding:10px 0;font-size:.95rem}
    .entry svg{width:clamp(40px,7vw,80px);flex:none}
    .entry strong{flex:1}
    .entry button{padding:4px;min-width:40px}
    @media(max-width:820px){
      .atlas{grid-template-columns:1fr;gap:25px}
      main{max-width:595px}
      .edition{display:none}
      .choices{max-width:435px}
      figure{border-radius:22px}
      #number{top:3%;left:4%;font-size:.64rem}
    }
    @media(max-width:420px){
      .brand{font-size:1.6rem}
      .brand svg{width:27px}
      #jump,.chips button{font-size:.83rem;padding:8px 10px}
      h1{font-size:2.35rem}
      .choices{gap:3px}
      .choices button{padding:0}
      .entry{gap:6px}
    }`;
  const script = `
    (() => {
      const plates = ${JSON.stringify(plates.map(({name, marks, colours, note}) => ({name, marks, colours, note})))};
      const byId = id => document.getElementById(id);
      const controls = [...document.querySelectorAll('[data-mark], [data-colour]')];
      const picks = [...document.querySelectorAll('[data-pick]')];
      const entries = [...document.querySelectorAll('.entry')];
      const counts = plates.map(() => 0);
      let current = 0;
      function showCount() {
        byId('logged').textContent = current < 0 ? '' : ${JSON.stringify(t("In journal", "Dalam jurnal"))} + ' · ' + counts[current];
      }
      function select(i) {
        current = i;
        picks.forEach((btn,n) => btn.setAttribute('aria-pressed', n === i));
        const plate = plates[i];
        byId('wild').setAttribute('href', plate ? '#animal' + i : '');
        byId('number').textContent = plate ? '0' + (i + 1) + ' / 06' : '— / 06';
        byId('animal').textContent = plate ? plate.name : ${JSON.stringify(t("No match yet", "Belum ada padanan"))};
        byId('note').textContent = plate ? plate.note : byId('empty').textContent;
        byId('record').disabled = !plate;
        showCount();
      }
      function filter() {
        const clues = controls.filter(btn => btn.getAttribute('aria-pressed') === 'true');
        const matched = [];
        plates.forEach((p,i) => {
          const match = clues.every(btn => btn.hasAttribute('data-mark') ? p.marks.includes(+btn.dataset.mark) : p.colours.includes(+btn.dataset.colour));
          picks[i].hidden = !match;
          if (match) matched.push(i);
        });
        byId('empty').hidden = matched.length > 0;
        byId('matches').textContent = matched.length + ' / 6';
        select(matched.includes(current) ? current : (matched[0] ?? -1));
      }
      function change(i, step) {
        if (i < 0) return;
        counts[i] = Math.max(0,counts[i] + step);
        entries[i].hidden = counts[i] === 0;
        entries[i].querySelector('b').textContent = counts[i];
        const sum = counts.reduce((a,b) => a+b,0);
        byId('total').textContent = sum;
        byId('blank').hidden = sum > 0;
        showCount();
      }
      picks.forEach((btn,i) => btn.onclick = () => select(i));
      controls.forEach(btn => btn.onclick = () => {
        btn.setAttribute('aria-pressed',btn.getAttribute('aria-pressed') !== 'true');
        filter();
      });
      byId('clear').onclick = () => { controls.forEach(btn => btn.setAttribute('aria-pressed','false')); filter(); };
      byId('record').onclick = () => change(current,1);
      byId('jump').onclick = () => { byId('journal').focus(); byId('journal').scrollIntoView({block:'start'}); };
      entries.forEach((row,i) => {
        row.querySelector('[data-less]').onclick = () => change(i,-1);
        row.querySelector('[data-more]').onclick = () => change(i,1);
      });
      select(0);
    })();`;
  return {body, css, script};
}
