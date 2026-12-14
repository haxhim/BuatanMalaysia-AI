export function futures(t) {
  const interests = [
    t("Drawing", "Melukis"), t("Technology", "Teknologi"), t("Storytelling", "Bercerita"),
    t("Nature", "Alam semula jadi"), t("Numbers", "Nombor"), t("Community", "Komuniti"),
  ];
  const jobs = [
    {
      name:t("Sound designer", "Pereka bunyi"), tags:[1,2], color:"#bcb0ff",
      brief:t("Build the sound of a rainy evening for an animated short.", "Cipta suasana senja yang hujan untuk filem animasi pendek."),
      day:[
        t("Watch the silent scene. Mark the moment a bus passes a puddle.", "Tonton babak tanpa bunyi. Tandakan saat bas melalui lopak air."),
        t("Layer the rustle of paper with finger taps to suggest rain.", "Gabungkan bunyi geseran kertas dan ketukan jari untuk meniru hujan."),
        t("Play the scene for the director. Soften the rain so the dialogue comes through.", "Tayangkan babak kepada pengarah. Perlahankan bunyi hujan supaya dialog lebih jelas."),
      ],
      task:[
        t("Choose a scene at a pasar malam.", "Pilih satu suasana di pasar malam."),
        t("Invent three sounds with objects on your desk.", "Cipta tiga bunyi menggunakan barang di atas meja."),
        t("Perform a 20-second sequence. Can you hear a beginning and an ending?", "Persembahkan urutan bunyi selama 20 saat. Boleh dengar permulaan dan pengakhirannya?"),
      ],
      art:`<g transform="translate(160 98) rotate(-18)">
        <path d="M-74 21V2a74 74 0 0 1 148 0V21" fill="none" stroke-width="24"/>
        <path d="M-74 21V2a74 74 0 0 1 148 0V21" fill="none" stroke="#f1ebff" stroke-width="13"/>
        ${[-1,1].map(s => `<g transform="scale(${s} 1)"><rect x="49" y="1" width="43" height="63" rx="20" fill="#6153b4"/><rect x="38" y="-6" width="31" height="76" rx="14" fill="#fff7df"/><path d="M54 5V58" stroke="#9c83d7"/></g>`).join("")}
        <path d="M67 64Q78 91 118 82L144 73" fill="none"/></g>
        <path d="M19 120v-14m11 20V97m11 20v-9m215-33 6-14m1 23 19-16m-10 26 19-6" fill="none"/>`,
    },
    {
      name:t("Urban planner", "Perancang bandar"), tags:[0,5], color:"#a6eaca",
      brief:t("Plan a shady walking route between a school and a library.", "Rancang laluan pejalan kaki yang teduh dari sekolah ke perpustakaan."),
      day:[
        t("Mark crossings, existing trees and bus stops on a neighbourhood map.", "Tandakan lintasan, pokok sedia ada dan hentian bas pada peta kejiranan."),
        t("Compare two route sketches with a group of students.", "Bandingkan dua lakaran laluan bersama sekumpulan murid."),
        t("Update the plan to leave room for wheelchairs beside the benches.", "Kemas kini pelan untuk menyediakan ruang bagi kerusi roda di sebelah bangku."),
      ],
      task:[
        t("Draw an imaginary town with a school, library and park.", "Lukis bandar rekaan dengan sekolah, perpustakaan dan taman."),
        t("Draw a short path and a shady path between two buildings.", "Lukis satu laluan pendek dan satu laluan teduh antara dua bangunan."),
        t("Add a rest stop and explain why it belongs there.", "Tambah tempat rehat dan terangkan sebab kamu memilih kedudukannya."),
      ],
      art:`<path fill="#e1ffae" d="M19 113 151 59 304 110 170 173Z"/>
        <path fill="#fffcdf" d="M56 98 80 88 157 117 240 89 262 97 181 127 213 151 186 164 147 135Z"/>
        <path fill="#58b996" d="M111 87V29L158 12 204 27V87L158 106Z"/>
        <path fill="#fff9da" d="M111 29 158 46V106L111 87Z"/>
        <path d="M111 29 158 46 204 27M126 46V58M142 52V64M126 69V78M142 75V85M173 52V64M189 46V58M173 75V85M189 69V78" fill="none"/>
        ${[[63,85],[250,112],[224,91]].map(([x,y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="-26" rx="17" ry="27" fill="#4fba93"/><path d="M0 7V-25l-8-7" fill="none"/></g>`).join("")}`,
    },
    {
      name:t("Marine researcher", "Penyelidik marin"), tags:[3,4], color:"#88d6ff",
      brief:t("Compare the fish in two sets of reef photographs.", "Bandingkan ikan dalam dua set gambar terumbu karang."),
      day:[
        t("Check that all the photos show the same area of reef.", "Pastikan semua gambar menunjukkan kawasan terumbu yang sama."),
        t("Count fish in each frame. Flag blurry images for a second look.", "Kira ikan dalam setiap gambar. Tandakan gambar kabur untuk disemak semula."),
        t("Chart the counts with the team and list what the photos cannot tell you.", "Bina carta bilangan bersama pasukan dan senaraikan perkara yang tidak dapat diketahui daripada gambar."),
      ],
      task:[
        t("Draw two reefs with different numbers of fish and shells.", "Lukis dua terumbu dengan bilangan ikan dan cangkerang yang berbeza."),
        t("Count each shape and put the totals into a table.", "Kira setiap bentuk dan masukkan jumlahnya dalam jadual."),
        t("Create a bar chart. Write one question the chart leaves open.", "Bina carta palang. Tulis satu soalan yang masih belum terjawab."),
      ],
      art:`<path d="M16 132Q52 111 82 131T147 131 211 131 277 131 312 131" fill="none"/>
        <g transform="rotate(12 159 90)">
          <path d="M99 84Q146 7 208 37L199 65M120 112Q164 168 196 141L203 111" fill="#f76446"/>
          <path fill="#ff8652" d="M86 85Q183-12 258 91Q174 175 86 101L31 131Q52 91 32 53Z"/>
          <path fill="#fff8e5" d="M97 77Q111 90 99 111L119 123Q139 88 120 63ZM175 49Q199 92 182 133L201 128Q220 89 196 53Z"/>
          <circle cx="225" cy="84" r="7" fill="#132039"/><path d="M242 101 230 100"/>
        </g>
        <circle fill="#e6ffff" cx="266" cy="47" r="13"/><circle fill="#e6ffff" cx="242" cy="22" r="7"/>`,
    },
    {
      name:t("Interface designer", "Pereka antara muka"), tags:[0,1], color:"#ffbca3",
      brief:t("Help students find the next bus on a small phone screen.", "Bantu murid menyemak waktu bas seterusnya pada skrin telefon kecil."),
      day:[
        t("List the decisions someone needs to make at a bus stop.", "Senaraikan keputusan yang perlu dibuat oleh penumpang di hentian bas."),
        t("Sketch two screens with large times and simple route symbols.", "Lakar dua skrin dengan paparan waktu yang besar dan simbol laluan yang ringkas."),
        t("Observe a test with a paper prototype and rename any confusing buttons.", "Perhatikan ujian prototaip kertas dan ubah label butang yang mengelirukan."),
      ],
      task:[
        t("Sketch a phone screen for a fictional school bus service.", "Lakar skrin telefon untuk perkhidmatan bas sekolah rekaan."),
        t("Show two routes using both symbols and text.", "Paparkan dua laluan menggunakan simbol serta teks."),
        t("Cover the colours. Can you still find the right route?", "Tutup bahagian berwarna. Masih boleh kenal pasti laluan yang betul?"),
      ],
      art:`<g transform="rotate(-13 148 98)"><rect x="82" y="15" width="124" height="157" rx="19" fill="#ff7844"/>
        <rect x="74" y="7" width="124" height="157" rx="19" fill="#fffcdf"/><path d="M119 19H151"/><rect x="91" y="36" width="90" height="48" rx="9" fill="#a99cff"/>
        <path d="M102 70 125 47 142 65 151 54 168 71M92 104H153M92 119H172M92 137H122" fill="none"/></g>
        <path fill="#dafe84" d="M178 79 265 117 233 125 255 154 235 168 211 140 193 166Z"/>
        <path d="m229 56 18-24m-5 39 35-10M49 97 19 83" fill="none"/>`,
    },
    {
      name:t("Community producer", "Penerbit acara komuniti"), tags:[2,5], color:"#f6db84",
      brief:t("Bring neighbourhood stories to life at a weekend listening event.", "Hidupkan kisah kejiranan dalam acara dengar cerita pada hujung minggu."),
      day:[
        t("Agree on a theme with the youth club and sketch the stage layout.", "Pilih tema bersama kelab belia dan lakar susun atur pentas."),
        t("Arrange three stories in order, with a short pause between each one.", "Susun tiga cerita dengan jeda pendek selepas setiap cerita."),
        t("Run a rehearsal and check whether the audience can read the captions.", "Adakan raptai dan periksa sama ada penonton dapat membaca sari kata."),
      ],
      task:[
        t("Invent three tales about a neighbourhood food stall.", "Reka tiga cerita tentang gerai makanan di kawasan kejiranan."),
        t("Plan a five-minute show, including an introduction and breaks.", "Rancang persembahan lima minit termasuk pengenalan dan waktu rehat."),
        t("Say the introduction aloud. Trim it to fit your plan.", "Baca pengenalan dengan kuat. Pendekkan supaya menepati masa."),
      ],
      art:`<g transform="rotate(-14 153 88)">
        <path fill="#f37b4a" d="M90 114 103 161Q107 172 136 162L123 110Z"/>
        <rect x="45" y="66" width="94" height="54" rx="15" fill="#fffcdf"/>
        <path d="M111 60 214 29V154L111 125Z" fill="#ff7f5b"/><ellipse cx="214" cy="92" rx="25" ry="64" fill="#fff8de"/>
        <ellipse cx="215" cy="92" rx="12" ry="39" fill="#8e6eba"/><path d="M68 83H85M68 100H85M256 65 281 52M260 93H296M255 117 283 130" fill="none"/></g>`,
    },
    {
      name:t("Landscape designer", "Pereka landskap"), tags:[0,3], color:"#b7e384",
      brief:t("Turn a sunny corner of a courtyard into a tiny reading garden.", "Ubah sudut halaman yang cerah menjadi taman bacaan mini."),
      day:[
        t("Study sketches of where sunlight falls at different times.", "Teliti lakaran kawasan yang menerima cahaya matahari pada waktu berbeza."),
        t("Arrange paths, seating and planting areas on a scale plan.", "Susun laluan, tempat duduk dan kawasan tanaman pada pelan berskala."),
        t("Show two designs to the library team and adjust the path width.", "Tunjukkan dua reka bentuk kepada pasukan perpustakaan dan laraskan lebar laluan."),
      ],
      task:[
        t("Draw a courtyard on squared paper. Mark the sunny half.", "Lukis halaman pada kertas petak. Tandakan separuh kawasan yang cerah."),
        t("Place two benches and three plant beds around a path.", "Letakkan dua bangku dan tiga petak tanaman di sekeliling laluan."),
        t("Trace a route from each seat to the exit. Keep the path clear.", "Jejak laluan dari setiap tempat duduk ke pintu keluar. Pastikan laluan lapang."),
      ],
      art:`<path fill="#3bb184" d="M153 110Q73 113 44 26Q143 19 153 110M155 99Q146 3 234 12Q227 93 155 99M162 117Q231 36 286 67Q243 139 162 117"/>
        <path fill="none" d="M82 51Q136 75 155 115Q164 70 202 39M155 125Q190 102 246 83"/>
        <path fill="#f48762" d="M97 108H216L203 170H109Z"/><rect x="89" y="101" width="135" height="22" rx="5" fill="#fff3db"/>
        <path d="M128 137H185M131 154H153" fill="none"/>`,
    }
  ];
  const draw = (job) => `<svg viewBox="0 0 320 184" aria-hidden="true"><g stroke="#142238" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${job.art}</g></svg>`;
  const sky = `<svg viewBox="0 0 400 246" aria-hidden="true"><defs>
    <linearGradient id="sphere" x1=".1" x2=".75" y2=".95"><stop stop-color="#fffde9"/><stop offset=".34" stop-color="#d9ff8f"/><stop offset="1" stop-color="#72bb93"/></linearGradient>
    <linearGradient id="ring"><stop stop-color="#8376f8"/><stop offset=".5" stop-color="#c8baff"/><stop offset="1" stop-color="#9c8dff"/></linearGradient></defs>
    <g transform="translate(202 120) rotate(-24)">
      ${[172,193].map(r => `<ellipse rx="${r}" ry="${r/2.9}" fill="none" stroke="#7971a5" stroke-dasharray="2 6"/>`).join("")}
      <ellipse rx="156" ry="49" fill="none" stroke="url(#ring)" stroke-width="18"/>
      <circle r="90" fill="url(#sphere)"/>
      <g fill="none" stroke="#274445" stroke-opacity=".35" stroke-width="1.5"><ellipse rx="90" ry="31"/><ellipse rx="50" ry="90"/><path d="M-90 0H90M0-90V90"/></g>
      <path d="M-156 0a156 49 0 1 0 312 0" fill="none" stroke="url(#ring)" stroke-width="18"/>
      <circle cx="136" cy="25" r="14" fill="#ffbfa0"/>
      <circle cx="-172" cy="-30" r="8" fill="#bcaffa"/>
    </g>
    <path fill="#fffad2" d="M70 27Q75 66 110 66Q75 70 70 107Q66 70 30 66Q66 64 70 27M330 132Q333 160 361 163Q333 166 330 194Q327 166 300 163Q327 160 330 132"/>
  </svg>`;
  const body = `
    <header>
      <strong class="brand"><svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="#caff85" stroke-width="3" aria-hidden="true"><circle cx="20" cy="20" r="12"/><ellipse cx="20" cy="20" rx="19" ry="6" transform="rotate(-35 20 20)"/></svg>Orbit</strong>
      <span class="kicker">${t("Career explorer","Penerokaan kerjaya")}</span>
      <button id="compare" disabled>${t("Compare", "Bandingkan")} <b id="selected">0 / 2</b></button>
    </header>
    <main>
      <div class="hero">
        <div><h1>${t("Imagine <em>your day.</em>","Bayangkan <em>hari kamu.</em>")}</h1>
          <p>${t("Six fictional workdays. Choose what interests you, compare two careers and try a project at home.", "Enam contoh hari bekerja rekaan. Pilih minat kamu, bandingkan dua kerjaya dan cuba projek di rumah.")}</p>
        </div>
        ${sky}
      </div>
      <section class="matcher">
        <div class="row"><h2>${t("I enjoy…","Saya minat…")}</h2><button id="clear">${t("Reset interests","Padam pilihan minat")}</button></div>
        <div class="tags">${interests.map((name,i) => `<button data-interest="${i}" aria-pressed="false">${name}</button>`).join("")}</div>
        <p id="order" role="status">${t("Choose any number of interests to see the closest matches first.","Pilih seberapa banyak minat yang kamu suka. Padanan terdekat akan muncul dahulu.")}</p>
      </section>
      <div class="row lead"><h2>${t("Explore the roles", "Teroka kerjaya")}</h2><span id="hint" role="status"></span></div>
      <section class="roles" aria-label="${t("Careers","Kerjaya")}">
        ${jobs.map((j,i) => `<article style="--tone:${j.color}">
          <figure>${draw(j)}<span class="rank" hidden></span></figure>
          <div class="content">
            <small>${j.tags.map(n => interests[n]).join(" · ")}</small>
            <h3>${j.name}</h3><p>${j.brief}</p>
            <div class="tools"><button data-view="${i}">${t("See a day","Lihat rutin")} ↘</button>
              <button data-save="${i}" aria-pressed="false" aria-label="${t("Shortlist", "Senarai pendek")} · ${j.name}">${t("+ Pick", "+ Pilih")}</button></div>
          </div>
        </article>`).join("")}
      </section>
      <button id="pair" hidden>${t("Compare selected careers", "Bandingkan kerjaya pilihan")} ↓</button>
      <section id="day" tabindex="-1">
        <div class="row"><h2 id="heading">${t("A sample day","Contoh rutin harian")}</h2><button id="back">↑ ${t("All roles", "Semua kerjaya")}</button></div>
        <div id="plan">
          ${jobs.map((j,i) => `<article style="--tone:${j.color}" ${i ? "hidden":""}>
            <h3>${j.name}</h3><p class="brief">${j.brief}</p>
            <ol>${j.day.map((text,n) => `<li><time>${["09:00","11:30","15:00"][n]}</time><span>${text}</span></li>`).join("")}</ol>
            <div class="task"><div class="row"><h4>${t("Try it at home", "Cuba di rumah")}</h4><b aria-live="polite">0 / 3</b></div>
            ${j.task.map(text => `<label><input type="checkbox"><span>${text}</span></label>`).join("")}</div>
          </article>`).join("")}
        </div>
      </section>
      <footer>${t("The order reflects your interest choices only. Selections and project ticks clear on reload.", "Susunan ini berdasarkan pilihan minat kamu sahaja. Semua pilihan dan tanda semak dipadam apabila halaman dimuat semula.")}</footer>
    </main>`;
  const css = `
    body{background:#0e1321;color:#f7f5ff;--lime:#ccfc8d;--gray:#b5bfd3;--line:#373f55}
    header,main{width:min(1160px,92%);margin:auto}
    header,.row,.tools,.tags,.brand{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
    header,.row,.tools{justify-content:space-between}
    header{padding:18px 0;border-bottom:1px solid var(--line)}
    .brand{font-size:1.7rem;letter-spacing:-.05em;font-weight:810;gap:5px}
    .kicker,small,time,.rank{font:650 .75rem/1.42 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase}
    button{border:1px solid #4d576e;border-radius:50px;padding:11px 16px;background:transparent;font-weight:670;font-size:.91rem;line-height:1.24;min-height:42px}
    button:enabled:hover{border-color:#fff}
    button:disabled{color:#a7b1c8}
    button:focus-visible,input:focus-visible{outline:3px solid #f9b888;outline-offset:3px}
    #compare b{margin-left:5px;white-space:nowrap}
    #compare:enabled,#pair,.tags [aria-pressed=true]{background:var(--lime);color:#0d1823;border-color:var(--lime)}
    .hero{display:grid;grid-template-columns:1.55fr 1fr;align-items:center;gap:30px;padding:clamp(22px,3vw,44px) 0}
    .hero svg{width:100%}
    h1,h2,h3,h4{letter-spacing:-.045em;line-height:1.08;text-wrap:balance}
    h1{font-weight:780;font-size:clamp(3.4rem,7vw,6.2rem);line-height:.98;letter-spacing:-.07em}
    h1 em{font:italic normal 1.02em/.99 Georgia,serif;color:var(--lime);display:block;letter-spacing:-.05em}
    .hero p{font-size:clamp(1rem,1.35vw,1.17rem);margin-top:18px;max-width:51ch;color:#d1d8e8}
    h2{font-size:clamp(1.5rem,2.25vw,2rem)}
    .matcher{background:#1c2335;border-radius:21px;border:1px solid var(--line);padding:clamp(16px,2.1vw,26px)}
    .tags{margin:14px 0 10px;gap:8px}
    .tags button:before{content:"＋";margin-right:6px;color:#c1b8ff}
    .tags [aria-pressed=true]:before{content:"✓";color:inherit}
    #clear{text-decoration:underline;text-underline-offset:4px;color:#d3cbff;background:transparent;border:0;padding:6px 0}
    #order,#hint,footer{font-size:.9rem;color:var(--gray)}
    .lead{margin:36px 0 20px}
    .roles,#plan{display:grid;gap:18px;grid-template-columns:repeat(3,minmax(0,1fr))}
    article{background:#191f30;border-radius:20px;border:1px solid var(--line);overflow:hidden;display:flex;flex-direction:column}
    figure{position:relative;overflow:hidden;background-color:var(--tone);background-image:radial-gradient(#1722322e .8px,transparent 1px);background-size:14px 14px;padding:12px}
    figure svg{width:100%;height:clamp(135px,14vw,172px);filter:drop-shadow(5px 6px 0 #161a3729)}
    .rank{position:absolute;left:10px;top:10px;border-radius:25px;padding:6px 10px;background:#10182b;color:white;font-size:.68rem}
    .content{padding:clamp(16px,1.9vw,24px);display:flex;flex-direction:column;align-items:start;flex:1}
    small{color:var(--tone)}
    h3{font-size:clamp(1.5rem,2vw,1.9rem)}
    .content h3{margin:9px 0}
    .content p,.brief{color:#c5cee1;font-size:.96rem;line-height:1.52;margin-bottom:20px}
    .tools{width:100%;margin-top:auto;gap:7px}
    .tools button{padding:10px 14px;font-size:.87rem}
    [data-view],[data-save][aria-pressed=true]{background:var(--tone);color:#111b30;border-color:transparent}
    [data-save]:disabled{opacity:.58}
    .picked{border-color:var(--tone);box-shadow:0 0 0 2px var(--tone)}
    #pair{display:block;margin:26px auto 0}
    #day{padding-top:42px;outline:none}
    #plan{margin-top:20px;grid-template-columns:1fr}
    #plan.two{grid-template-columns:repeat(2,minmax(0,1fr))}
    #plan article{padding:clamp(18px,2.7vw,34px)}
    #plan h3{color:var(--tone);margin-bottom:9px}
    ol{list-style:none;margin:0 0 20px;padding:0}
    li,label{display:flex;align-items:flex-start;gap:14px;padding:12px 0}
    li{border-top:1px solid var(--line)}
    time{color:var(--tone);font-size:.87rem;flex:none;padding-top:2px}
    .task{background:#0f1524;border-radius:14px;padding:clamp(14px,1.9vw,23px);margin-top:auto}
    h4{font-size:1.3rem}
    .task b{color:var(--tone);font-size:.9rem}
    .task .row{margin-bottom:7px}
    label{font-size:.95rem;cursor:pointer}
    input{width:20px;height:20px;accent-color:var(--tone);flex:none;margin:2px 0 0;cursor:pointer}
    :checked+span{text-decoration:line-through;color:var(--gray)}
    footer{margin:27px 0 40px}
    @media(max-width:905px){
      .roles{grid-template-columns:repeat(2,minmax(0,1fr))}
      .hero{grid-template-columns:1.25fr 1fr}
      h1{font-size:clamp(3.1rem,7.8vw,5.7rem)}
    }
    @media(max-width:670px){
      .hero{display:flex;flex-direction:column;align-items:start;gap:4px;padding:30px 0 14px}
      .hero svg{width:min(78%,300px);align-self:center}
      .kicker{display:none}
      .tags button{padding:9px 11px;font-size:.86rem}
      #plan.two{grid-template-columns:1fr}
      #compare{padding:10px 12px;font-size:.82rem}
      .brand{font-size:1.3rem}
      .brand svg{width:29px}
      .row{gap:6px}
      h1{font-size:clamp(2.6rem,11vw,4rem)}
    }
    @media(max-width:570px){
      .roles{grid-template-columns:1fr}
      figure svg{height:165px}
      li{flex-direction:column;gap:5px}
      #plan article{padding:14px}
    }`;
  const script = `
    (() => {
      const tags = ${JSON.stringify(jobs.map(j=>j.tags))};
      const get = id => document.getElementById(id);
      const cards = [...document.querySelectorAll('.roles article')];
      const profiles = [...document.querySelectorAll('#plan article')];
      const choices = [...document.querySelectorAll('[data-interest]')];
      const saves = [...document.querySelectorAll('[data-save]')];
      const picked = new Set();
      const startText = get('order').textContent;
      let active = 0;
      function order() {
        const on = choices.map(btn => btn.getAttribute('aria-pressed') === 'true');
        const scores = tags.map(pair => pair.filter(i => on[i]).length);
        const ranked = cards.map((_,i)=>i).sort((a,b) => scores[b]-scores[a]);
        ranked.forEach(i => {
          const badge = cards[i].querySelector('.rank');
          badge.hidden = !scores[i];
          badge.textContent = '+ ' + scores[i] + ' / 2';
          document.querySelector('.roles').append(cards[i]);
        });
        get('order').textContent = on.some(Boolean)
          ? ${JSON.stringify(t("Sorted by your interests. Each role has two interests. Top match", "Disusun mengikut minat kamu. Setiap kerjaya ada dua minat. Padanan teratas"))} + ' · ' + cards[ranked[0]].querySelector('h3').textContent
          : startText;
      }
      function view(index, scroll = true) {
        active = index;
        const pair = index === -1;
        get('plan').classList.toggle('two',pair);
        get('heading').textContent = pair ? ${JSON.stringify(t("Two workdays","Dua rutin kerja"))} : ${JSON.stringify(t("A sample day","Contoh rutin harian"))};
        profiles.forEach((item,i) => { item.hidden = pair ? !picked.has(i) : index !== i; });
        if (scroll) {
          get('day').focus();
          get('day').scrollIntoView({block:'start'});
        }
      }
      function shortlist() {
        const full = picked.size === 2;
        saves.forEach((btn,i) => {
          const yes = picked.has(i);
          btn.disabled = full && !yes;
          btn.setAttribute('aria-pressed',yes);
          btn.textContent = yes ? ${JSON.stringify(t("− Remove","− Buang"))} : ${JSON.stringify(t("+ Pick","+ Pilih"))};
          cards[i].classList.toggle('picked',yes);
        });
        get('selected').textContent = picked.size + ' / 2';
        get('compare').disabled = !full;
        get('pair').hidden = !full;
        get('hint').textContent = full
          ? ${JSON.stringify(t("Compare now or remove a pick to swap.", "Bandingkan sekarang atau buang satu pilihan untuk menukarnya."))}
          : picked.size === 1 ? ${JSON.stringify(t("Choose one more career.", "Pilih satu lagi kerjaya."))}
          : ${JSON.stringify(t("Pick two to compare.", "Pilih dua untuk dibandingkan."))};
        if (!full && active === -1) view([...picked][0] ?? 0, false);
      }
      choices.forEach(btn => btn.onclick = () => {
        btn.setAttribute('aria-pressed',btn.getAttribute('aria-pressed') !== 'true');
        order();
      });
      get('clear').onclick = () => { choices.forEach(btn => btn.setAttribute('aria-pressed','false')); order(); };
      saves.forEach((btn,i) => btn.onclick = () => {
        if (picked.has(i)) picked.delete(i);
        else if (picked.size < 2) picked.add(i);
        shortlist();
      });
      cards.forEach((card,i) => card.querySelector('[data-view]').onclick = () => view(i));
      profiles.forEach(item => item.onchange = () => {
        item.querySelector('.task b').textContent = item.querySelectorAll('input:checked').length + ' / 3';
      });
      get('pair').onclick = get('compare').onclick = () => { if (picked.size === 2) view(-1); };
      get('back').onclick = () => {
        const first = document.querySelector('.roles [data-view]');
        first.focus({preventScroll:true});
        document.querySelector('.lead').scrollIntoView({block:'start'});
      };
      shortlist();
    })();`;
  return {body,css,script};
}
