export function debate(t) {
  // One motion contains two cases. Each point includes a challenge and a possible response.
  const motions = [
    {
      topic:t("School life","Kehidupan sekolah"),
      motion:t("This house would keep weekends homework-free.","Dewan ini mahu hujung minggu bebas daripada kerja rumah."),
      context:t("No assignments would be set on Friday for Monday. Voluntary reading and revision would still be welcome.","Guru tidak akan memberi tugasan pada hari Jumaat untuk dihantar pada hari Isnin. Murid masih boleh membaca atau mengulang kaji secara sukarela."),
      cases:[
        [
          [t("Time belongs to everyone","Masa untuk semua"),t("A pupil who helps at a family stall has less free time on Saturday. Giving the class time to practise in school gives both pupils a chance to ask for help.","Murid yang membantu di gerai keluarga kurang masa lapang pada hari Sabtu. Jika latihan dibuat di sekolah, semua murid berpeluang meminta bantuan."),
          t("What if the lesson runs out of time?","Bagaimana jika waktu kelas tidak cukup?"),t("Reserve ten minutes for one challenging question instead of setting a whole worksheet.","Peruntukkan sepuluh minit untuk satu soalan mencabar sebagai ganti satu lembaran latihan.")],
          [t("Learning beyond school","Belajar di luar sekolah"),t("Two days without deadlines leave room for a long rehearsal, a family trip or a community project.","Dua hari tanpa tarikh akhir memberi ruang untuk latihan persembahan, lawatan keluarga atau projek komuniti."),
          t("Does the rule discourage independent study?","Adakah peraturan ini menghalang pembelajaran kendiri?"),t("Leave practice materials available. Adjust deadlines and keep the work available.","Sediakan bahan latihan untuk sesiapa yang mahu. Ubah tarikh akhir dan kekalkan akses kepada latihan.")]
        ],[
          [t("Room for choice","Ruang untuk memilih"),t("Some pupils share a computer on weekdays. A weekend option lets them use it when it is free.","Sesetengah murid berkongsi komputer pada hari persekolahan. Pilihan hujung minggu membolehkan mereka menggunakannya ketika lapang."),
          t("Why should everyone have a Monday deadline?","Mengapa semua murid perlu menghantar tugasan pada hari Isnin?"),t("Offer a week-long window with a choice of hand-in days.","Beri tempoh seminggu dan benarkan murid memilih hari penghantaran.")],
          [t("Practice with a purpose","Latihan bermakna"),t("A short observation task can depend on the weekend market. A blanket rule could prevent a class from using that opportunity.","Tugasan pemerhatian ringkas mungkin memerlukan kunjungan ke pasar hujung minggu. Larangan menyeluruh boleh menutup peluang itu."),
          t("Could the class observe a weekday market instead?","Bolehkah kelas melawat pasar pada hari biasa?"),t("Offer both settings and let each pupil choose the one they can reach.","Tawarkan kedua-dua pilihan supaya murid boleh memilih tempat yang mudah dikunjungi.")]
        ]
      ]
    },
    {
      topic:t("Design","Reka bentuk"),
      motion:t("This house would turn five parking bays into a garden.","Dewan ini mahu mengubah lima petak parkir menjadi kebun."),
      context:t("A fictional school has space for just one new outdoor project. Accessible parking stays as it is.","Sebuah sekolah rekaan hanya mempunyai ruang untuk satu projek luar. Petak parkir OKU dikekalkan."),
      cases:[
        [
          [t("A living classroom","Bilik darjah hidup"),t("Different classes could measure, draw and write about the same plot across a term.","Kelas berlainan boleh mengukur, melukis dan menulis tentang kebun yang sama sepanjang penggal."),
          t("Who looks after it during breaks?","Siapa yang menjaganya ketika cuti?"),t("Start with one planter and agree on a holiday rota before expanding.","Mulakan dengan satu bekas tanaman dan tetapkan giliran semasa cuti sebelum menambah tanaman.")],
          [t("A place to meet","Tempat bertemu"),t("A bench and herb beds could give pupils who prefer a quiet break somewhere to sit.","Bangku di sisi batas herba boleh menjadi tempat berehat untuk murid yang gemarkan suasana tenang."),
          t("Would it have room for everyone?","Adakah ruang itu cukup untuk semua?"),t("Keep a clear central path and rotate small groups for activities.","Biarkan laluan tengah terbuka dan gilirkan kumpulan kecil untuk aktiviti.")]
        ],[
          [t("Compare the alternatives","Bandingkan pilihan"),t("A vertical garden on an empty wall would keep the bays free for school visitors.","Kebun menegak pada dinding kosong membolehkan pelawat terus menggunakan petak itu."),
          t("Can pupils reach a wall garden?","Bolehkah murid mencapai kebun menegak?"),t("Place planting pockets at several accessible heights.","Pasang poket tanaman pada beberapa ketinggian yang mudah dicapai.")],
          [t("Who does the work?","Siapa yang mengurusnya?"),t("The proposal needs people to do regular upkeep even after the first group graduates.","Kebun perlu dijaga secara berkala walaupun kumpulan pertama sudah tamat sekolah."),
          t("Would a club be enough?","Adakah sebuah kelab memadai?"),t("Ask for a handover plan and a named group for each term before giving up the bays.","Minta pelan serah tugas dan senarai kumpulan setiap penggal sebelum melepaskan petak parkir.")]
        ]
      ]
    },
    {
      topic:t("Technology","Teknologi"),
      motion:t("This house would replace school notices with a digital board.","Dewan ini mahu menggantikan notis sekolah dengan papan digital."),
      context:t("One display at the canteen would replace paper announcements. Nobody would need a personal phone.","Satu skrin di kantin menggantikan pengumuman bercetak. Murid tidak perlu menggunakan telefon sendiri."),
      cases:[
        [
          [t("One current version","Satu versi terkini"),t("If the drama rehearsal changes rooms, one edit can replace the outdated venue.","Jika latihan drama berpindah bilik, satu suntingan cukup untuk mengemas kini lokasi."),
          t("What if two organisers edit together?","Bagaimana jika dua penganjur menyunting serentak?"),t("Give each group a slot and ask one editor to check updates.","Tetapkan ruang bagi setiap kumpulan dan lantik seorang penyunting untuk menyemak perubahan.")],
          [t("Different formats","Pelbagai format"),t("An art group could show its work next to the exhibition details and a map.","Kumpulan seni boleh memaparkan karya bersama butiran pameran dan peta."),
          t("Will a moving display be hard to read?","Adakah paparan bergerak sukar dibaca?"),t("Use still panels with large text and a permanent block for urgent notices.","Gunakan paparan pegun dengan tulisan besar dan ruang tetap untuk notis penting.")]
        ],[
          [t("Who walks past?","Siapa yang lalu?"),t("Pupils who eat elsewhere may never pass the screen. Paper copies can reach every classroom.","Murid yang makan di tempat lain mungkin tidak melalui skrin. Salinan kertas boleh sampai ke setiap kelas."),
          t("Could class representatives help?","Bolehkah wakil kelas membantu?"),t("That adds a second communication channel and extra work for each class.","Cara itu menambah satu lagi saluran maklumat dan tugas untuk setiap kelas.")],
          [t("Room for every voice","Ruang untuk semua suara"),t("A single screen limits how many posters are visible at once. A wall can show every club together.","Satu skrin mengehadkan bilangan poster yang boleh dilihat serentak. Satu dinding boleh memuatkan poster semua kelab."),
          t("Could notices rotate?","Bolehkah notis dipaparkan secara bergilir?"),t("A pupil with a short break might leave before the notice appears.","Murid yang mempunyai waktu rehat singkat mungkin beredar sebelum notis muncul.")]
        ]
      ]
    },
  ];
  const sides=[t("Proposition","Kerajaan"),t("Opposition","Pembangkang")];
  const artwork=`<svg viewBox="0 0 415 276" aria-hidden="true">
    <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#211f1f"/></pattern></defs>
    <circle cx="210" cy="143" r="126" fill="#f3b6cb"/>
    <g transform="rotate(-9 110 80)">
      <path d="M17 32H205V146H90L47 185V146H17Z" fill="#231f20" transform="translate(7 7)"/>
      <path d="M17 32H205V146H90L47 185V146H17Z" fill="#f95425" stroke="#231f20" stroke-width="4"/>
      <path d="M60 91Q62 56 103 56V70Q84 71 85 87H102V122H60ZM118 91Q120 56 161 56V70Q142 71 143 87H160V122H118Z" fill="#fff9e9"/>
    </g>
    <g transform="rotate(8 287 137)">
      <path d="M191 108H385V218H343V252L293 218H191Z" fill="#231f20" transform="translate(6 6)"/>
      <path d="M191 108H385V218H343V252L293 218H191Z" fill="#fffdf3" stroke="#231f20" stroke-width="4"/>
      <path d="M215 133H355V145H215ZM215 159H355V171H215ZM215 185H310V197H215Z" fill="url(#hatch)"/>
    </g>
    <path d="M259 88L283 22M281 97L339 46M236 77V34" stroke="#231f20" stroke-width="7"/>
    <path d="M133 158Q141 203 188 209Q141 212 133 265Q127 212 74 209Q127 204 133 158" fill="#242122"/>
  </svg>`;
  return {
    body: `<header>
  <div class="head wrap">
    <b class="title">dewan<span>.</span></b>
    <span class="meta">${t("Youth debate society","Persatuan debat remaja")}</span>
    <button id="notes">${t("My brief","Nota saya")} ↘</button>
  </div>
</header>
<main class="wrap">
  <nav aria-label="${t("Choose a motion","Pilih usul")}">
    ${motions.map((m,i)=>`<button class="topic">0${i+1} &nbsp; ${m.topic}</button>`).join("")}
  </nav>
  <section class="feature">
    <div>
      <b class="meta" id="label"></b>
      <h1 id="motion"></h1>
      <p id="context"></p>
    </div>
    ${artwork}
  </section>
  <section class="house">
    <div class="bar">
      <h2>${t("Build your case","Bina hujah anda")}</h2>
      <div class="switch">${sides.map(s=>`<button class="side">${s}</button>`).join("")}</div>
    </div>
    <p>${t("Choose your side, pick a point and see how the other team might challenge it.","Pilih pihak dan hujah anda. Lihat cara pasukan lawan mungkin mencabar hujah itu.")}</p>
    <div class="arguments">
      ${[0,1].map(i=>`<article>
        <div class="bar"><span class="mark">0${i+1}</span><button class="pin"></button></div>
        <h3></h3><p class="case"></p>
        <details><summary>${t("Face a challenge","Cuba soalan balas")}</summary>
          <p class="challenge"></p>
          <button class="reveal" aria-expanded="false">${t("See a possible reply","Lihat contoh jawapan")}</button>
          <p class="reply" hidden></p>
        </details>
      </article>`).join("")}
    </div>
  </section>
  <section id="brief" tabindex="-1">
    <div class="bar"><h2>${t("Speaking brief","Nota perbahasan")}</h2><b id="team" class="meta"></b></div>
    <h3 id="subject"></h3>
    <ol id="outline"></ol>
    <p id="empty">${t("Add a point above to include it in your brief.","Tambah hujah di atas untuk memasukkannya ke dalam nota.")}</p>
    <label for="note">${t("Your closing argument","Hujah penutup anda")}</label>
    <textarea id="note" rows="3" maxlength="550" placeholder="${t("What should the judges remember?","Apakah yang patut diingati oleh para hakim?")}"></textarea>
    <div class="bar">
      <small>${t("Each side has its own notes for this session.","Setiap pihak mempunyai nota tersendiri untuk sesi ini.")}</small>
      <button id="read">${t("Read the brief","Baca nota")} ↗</button>
    </div>
  </section>
</main>
<dialog id="reader" aria-labelledby="reading">
  <div class="bar"><b class="meta" id="position"></b><button id="close">${t("Close","Tutup")} ×</button></div>
  <h2 id="reading"></h2><div id="speech"></div>
</dialog>`,
    css: `:root{--paper:#f9f5e9;--ink:#222126;--red:#c03614;--coral:#ff6035;--lilac:#e4ddff}
body{background:var(--paper);color:var(--ink)}
.wrap{width:min(1100px,91%);margin:auto}
.head,.bar,nav,.switch{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.head{padding:16px 0;border-bottom:3px solid}
.title{font:1000 40px/.98 Arial,sans-serif;letter-spacing:-.09em}
.title span{color:var(--coral)}
.meta,.mark{font:800 12px/1.4 ui-monospace,monospace;letter-spacing:.09em;text-transform:uppercase}
button{background:transparent;border:1px solid currentColor;border-radius:4px;font-weight:720;font-size:14px;min-height:39px;padding:8px 13px}
button:enabled:hover,.pin[aria-pressed=true]{background:var(--coral);color:#1e1614}
nav{justify-content:start;gap:9px;padding:20px 0}
button[aria-pressed=true],#read{background:var(--ink);color:var(--paper)}
.feature{display:grid;grid-template-columns:1.65fr 1fr;gap:20px;align-items:center;padding:18px 0 36px;border-bottom:1px solid}
#label{color:var(--red)}
h1,h2,h3{font-family:Georgia,serif;line-height:1.08;letter-spacing:-.049em}
h1{font-size:clamp(33px,4.8vw,60px);margin:13px 0 18px;text-wrap:balance}
h2{font-size:clamp(26px,3vw,40px)}
h3{font-size:clamp(22px,2.6vw,31px);margin:18px 0 12px}
.house{margin:30px 0}
.house>p,#context{color:#514c49;max-width:69ch}
.house>p{margin-top:10px}
.switch{gap:6px}
.arguments{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:20px}
article,#brief,dialog{border:1.5px solid var(--ink);padding:clamp(16px,2.5vw,29px)}
article{background:#fffcf4;box-shadow:4px 4px var(--ink)}
.mark{font-size:20px;color:var(--red)}
details{border-top:1px dashed #8d8b82;margin-top:18px;padding-top:14px}
summary{cursor:pointer;font-weight:720}
details p{margin:13px 0}
.reply{padding:13px;background:var(--lilac)}
#brief{background:var(--lilac);margin:20px 0 48px}
#outline{padding-left:20px}
#outline li{margin:9px 0}
#outline li::marker{font-weight:bold}
#empty{margin:14px 0}
label{font-weight:bold}
textarea{display:block;width:100%;margin:8px 0 14px;padding:12px;background:#fffdf7;border:1px solid;resize:vertical}
dialog{margin:auto;width:min(92%,640px);max-height:85dvh;background:var(--paper);color:var(--ink)}
dialog::backdrop{background:#221f2bbb}
#reading{margin:24px 0}
#speech p{margin:18px 0;font:20px/1.5 Georgia,serif;white-space:pre-wrap}
@media(max-width:680px){
  .head .meta{display:none}
  nav{gap:5px;padding:13px 0}
  button{font-size:13px;padding:7px 10px}
  .feature,.arguments{grid-template-columns:1fr}
  .feature svg{width:min(70%,266px);justify-self:center}
  .feature{gap:12px;padding:10px 0 20px}
  .house{margin:22px 0}
  .switch{width:100%}
  .side{flex:1}
}`,
    script: `const motions=${JSON.stringify(motions)};
const positions=${JSON.stringify(sides)};
const byId=key=>document.getElementById(key);
const each=sel=>[...document.querySelectorAll(sel)];
const cards=each("article");
const topics=each(".topic");
const sides=each(".side");
const briefs=motions.map(()=>positions.map(()=>({points:[],text:""})));
let motion=0,side=0;
const draft=()=>briefs[motion][side];
const point=i=>motions[motion].cases[side][i];
function writeBrief(){
  const list=byId("outline");
  list.replaceChildren();
  const selected=draft().points;
  cards.forEach((card,i)=>{
    const btn=card.querySelector(".pin");
    btn.setAttribute("aria-pressed",selected.includes(i));
    btn.textContent=selected.includes(i)?"✓ ${t("Added","Ditambah")}":"+ ${t("Add point","Tambah hujah")}";
  });
  selected.forEach(i=>{
    const li=document.createElement("li");
    li.textContent=point(i)[0];
    list.append(li);
  });
  byId("empty").hidden=selected.length>0;
  byId("read").disabled=!selected.length&&!draft().text.trim();
}
function view(){
  const data=motions[motion];
  topics.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===motion));
  sides.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===side));
  byId("label").textContent="${t("Motion","Usul")} 0"+(motion+1)+" / 03";
  byId("motion").textContent=byId("subject").textContent=data.motion;
  byId("context").textContent=data.context;
  byId("team").textContent=positions[side];
  byId("note").value=draft().text;
  cards.forEach((card,i)=>{
    const [name,body,challenge,reply]=point(i);
    card.querySelector("h3").textContent=name;
    card.querySelector(".case").textContent=body;
    card.querySelector(".challenge").textContent=challenge;
    card.querySelector(".reply").textContent=reply;
    card.querySelector(".reply").hidden=true;
    card.querySelector(".reveal").setAttribute("aria-expanded",false);
    card.querySelector(".reveal").textContent="${t("See a possible reply","Lihat contoh jawapan")}";
    card.querySelector("details").open=false;
  });
  writeBrief();
}
topics.forEach((btn,i)=>btn.onclick=()=>{motion=i;view()});
sides.forEach((btn,i)=>btn.onclick=()=>{side=i;view()});
cards.forEach((card,i)=>{
  card.querySelector(".pin").onclick=()=>{
    const items=draft().points;
    if(items.includes(i))items.splice(items.indexOf(i),1);else items.push(i);
    writeBrief();
  };
  const reveal=card.querySelector(".reveal");
  reveal.onclick=()=>{
    const reply=card.querySelector(".reply");
    reply.hidden=!reply.hidden;
    reveal.setAttribute("aria-expanded",!reply.hidden);
    reveal.textContent=reply.hidden?"${t("See a possible reply","Lihat contoh jawapan")}":"${t("Hide reply","Sorok jawapan")}";
  };
});
byId("note").oninput=e=>{draft().text=e.target.value;writeBrief()};
byId("notes").onclick=()=>byId("brief").focus();
byId("read").onclick=()=>{
  byId("reading").textContent=motions[motion].motion;
  byId("position").textContent=positions[side];
  const speech=byId("speech");
  speech.replaceChildren();
  function paragraph(text){
    const p=document.createElement("p");
    p.textContent=text;
    speech.append(p);
  }
  draft().points.forEach(i=>paragraph(point(i)[1]));
  if(draft().text.trim())paragraph(draft().text);
  byId("reader").showModal();
};
byId("close").onclick=()=>byId("reader").close();
view();`,
  };
}
