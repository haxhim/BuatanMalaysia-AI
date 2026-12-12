import { creatures, plants } from "./art.js";

export function storybook(t){
  const title=t("Kancil and the Lost Light","Si Kancil dan Cahaya yang Hilang");
  const book=[
    [t("A night without lanterns","Malam tanpa pelita"),
      t("The river lanterns went dark just before the forest parade. Kancil heard a tiny bell on the hill and saw a glimmer beneath the bridge. Which clue should he follow?","Pelita di sungai terpadam sebelum perarakan rimba. Kancil terdengar loceng kecil di bukit dan ternampak kilauan di bawah jambatan. Petunjuk mana patut diikutinya?"),
      "deer", [[1,t("Climb the hill","Naik ke bukit")],[2,t("Look under the bridge","Jenguk bawah jambatan")]]],
    [t("A bell in the leaves","Loceng di celah daun"),
      t("Frog rang a little bell. He was trying to guide a family of fireflies home. The wind had scattered them across the hill.","Katak membunyikan loceng kecil. Dia mahu memandu sekawan kelip-kelip pulang. Angin telah meniup mereka ke serata bukit."),
      "frog",[[3,t("Make a rhythm with Frog","Cipta rentak bersama Katak")],[4,t("Build a shelter","Bina tempat berteduh")]]],
    [t("A silver ripple","Riak perak"),
      t("Otter lifted a shiny shell out of the water. It reflected the moon! On the far bank, a few fireflies blinked in time with a distant bell.","Memerang mengangkat cangkerang berkilau dari air. Cangkerang itu memantulkan cahaya bulan! Di seberang, kelip-kelip berkelip mengikut rentak loceng dari jauh."),
      "otter",[[5,t("Collect more shells","Kumpul cangkerang lagi")],[3,t("Follow the bell","Ikut bunyi loceng")]]],
    [t("Two taps and a pause","Dua ketukan dan satu jeda"),
      t("Ting, ting… Kancil tapped a bamboo stem twice. The fireflies answered with two flashes. What should he ask them to do?","Ting, ting… Kancil mengetuk batang buluh dua kali. Kelip-kelip membalas dengan dua kerlipan. Apa yang harus dimintanya?"),
      "frog",[[6,t("Lead the parade","Pimpin perarakan")],[7,t("Put on a light show","Adakan pertunjukan cahaya")]]],
    [t("A roof of ferns","Bumbung paku pakis"),
      t("Kancil tucked broad leaves into the branches. The fireflies settled beneath them. Through the gaps, Kancil saw hundreds of tiny stars.","Kancil menyelitkan daun lebar di celah dahan. Kelip-kelip berteduh di bawahnya. Dari celah daun, Kancil nampak ratusan bintang kecil."),
      "deer",[[8,t("Invite everyone inside","Jemput semua berteduh")],[7,t("Turn the leaves into a screen","Jadikan daun sebagai layar")]]],
    [t("A basket of moons","Sebakul bulan"),
      t("Otter and Kancil gathered empty shells. They held one up, and a patch of moonlight danced on a leaf. They had enough for the whole riverbank.","Memerang dan Kancil mengumpul cangkerang kosong. Apabila mereka mengangkat satu, cahaya bulan menari di atas daun. Cangkerang mereka cukup untuk sepanjang tebing."),
      "otter",[[9,t("Line the path with shells","Susun di tepi laluan")],[8,t("Make a moonlit roof","Bina bumbung bercahaya")]]],
    [t("The glowing parade","Perarakan bercahaya"),
      t("Two flashes, then two steps. The forest friends followed the fireflies all the way home. Nobody needed a lantern when they walked together.","Dua kerlipan, kemudian dua langkah. Sahabat rimba mengikut kelip-kelip hingga pulang. Apabila berjalan bersama, mereka tak perlukan pelita lagi."),"frog"],
    [t("The dancing shadows","Bayang menari"),
      t("Kancil danced in front of the lights. His long ears cast two giant shadows. Frog laughed so hard that his bell rang all night.","Kancil menari di depan cahaya. Telinganya membentuk dua bayang gergasi. Katak ketawa hingga locengnya berbunyi sepanjang malam."),"deer"],
    [t("A sky of their own","Langit milik mereka"),
      t("The friends lay side by side under their glowing roof. Each made up a story about a tiny star. The last story ended at sunrise.","Sahabat rimba berbaring di bawah bumbung bercahaya. Masing-masing mencipta cerita tentang satu bintang kecil. Cerita terakhir tamat ketika matahari terbit."),"otter"],
    [t("A ribbon of silver","Jalur perak"),
      t("Moonlight bounced from shell to shell. A silver ribbon wound along the river. Every year since, Otter and Kancil have laid that path together.","Cahaya bulan memantul dari satu cangkerang ke cangkerang lain. Jalur perak berliku di tebing sungai. Sejak itu, Memerang dan Kancil menyusun laluan itu bersama setiap tahun."),"otter"]
  ];
  return {title,
    body: `<header class="row spread"><h1>${title}</h1><strong id="collection"></strong></header>
<article>
  <svg id="picture" viewBox="0 0 480 510" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop id="dusk" stop-color="#302252"/><stop offset="1" stop-color="#f29b83"/>
      </linearGradient>
    </defs>
    <rect width="480" height="510" fill="url(#sky)"/>
    <circle cx="313" cy="119" r="76" fill="#ffe7a0" opacity=".26"/>
    <circle cx="313" cy="119" r="54" fill="#fff2b1"/>
    <path fill="#284d60" d="M0 198Q50 102 201 215Q370 96 480 189V370H0Z"/>
    <path fill="#173947" d="M0 148Q143 216 229 259Q425 190 480 209V370H0Z"/>
    <path fill="#4cb0b4" d="M0 349Q400 265 480 320V510H0Z"/>
    <path d="M278 324h60m-40 23h60m-96 28h48m-82 67h126M298 405h29" stroke="#fff8bd" stroke-width="7" stroke-linecap="round"/>
    <path d="M-30 290Q220 201 490 292" stroke="#662f46" stroke-width="29" fill="none"/>
    <path d="M-30 279Q220 190 490 281" stroke="#cf8962" stroke-width="8" fill="none"/>
    <path fill="#14283b" d="M0 0H202Q98 36 59 56Q51 131 82 308L0 375ZM480 0H383Q470 143 428 356H480Z"/>
    <g transform="translate(38 376) scale(1.6)">${plants.fern}</g>
    <g transform="translate(452 377) scale(-1.6 1.6)">${plants.fern}</g>
    <path fill="#15313a" d="M0 333Q308 333 295 510H0ZM480 330Q358 332 352 510H480Z"/>
    <g transform="translate(42 110) scale(1.9)">
      <ellipse cx="51" cy="106" rx="30" ry="36" fill="#d98346" stroke="#392637" stroke-width="3"/>
      <ellipse cx="51" cy="107" rx="18" ry="26" fill="#ffe2ae"/>${creatures.deer}
    </g>
    <g id="friend" transform="translate(330 198) scale(1.35)">
      <g>${creatures.frog}</g><g>${creatures.otter}</g>
    </g>
    <g id="lights" fill="#ffef70">${Array.from({length:34},(_,i)=>`<circle cx="${18+(i*61)%442}" cy="${26+(i*77)%410}" r="${3+i%3}"/>`).join("")}</g>
  </svg>
  <section aria-live="polite">
    <div id="chapter" class="kicker"></div>
    <h2 id="heading"></h2>
    <p id="story"></p>
    <div id="choices"></div>
  </section>
</article>
<footer class="row spread"><button id="back">← ${t("Go back","Kembali")}</button><button id="again">↻ ${t("Read from the start","Baca dari awal")}</button></footer>
<p id="found"></p>`,
    css: `body{background:#f9edda;color:#3a2132}
h1,h2,#story{font-family:Georgia,serif}
h1{font-size:clamp(1.85rem,4vw,2.7rem)}
#collection{color:#795039}
article{display:grid;grid-template-columns:1fr 1fr;background:#fffcf4;border-radius:6px 24px 24px 6px;box-shadow:0 6px #e8d0a7,0 12px 28px #62321121;overflow:hidden;margin:22px 0}
#picture{height:100%;background:#162438}
section{padding:clamp(16px,4vw,42px);background:linear-gradient(90deg,#eee2cd,transparent 6%)}
#chapter{color:#99512c}
h2{margin:16px 0;font-size:clamp(1.6rem,3.7vw,2.55rem)}
#story{font-size:clamp(1.04rem,2vw,1.26rem);line-height:1.55;margin-bottom:24px}
#choices{display:grid;gap:10px}
#choices button{background:#185349;color:#fff6d5;display:flex;justify-content:space-between;align-items:center;text-align:left;gap:9px;padding:14px 17px}
#choices button::after{content:"→";font-size:1.3rem}
footer button{border:none;padding:5px}
#found{font:italic 1.1rem Georgia;color:#805433;margin:14px 0}
#lights circle{animation:glow 2s alternate infinite}
#lights circle:nth-child(even){animation-delay:-2s}
@keyframes glow{to{opacity:.3;transform:translate(10px,-12px)}}
@media(max-width:720px){article{grid-template-columns:1fr;margin-top:14px}#picture{height:clamp(220px,64vw,300px)}section{background:none}footer button{font-size:.82rem}}`,
    script: `// Page entries contain the title, story, companion and an optional list of branches.
const book=${JSON.stringify(book,null,2)};
const visited=[0];
const endings=new Set();
function show(){
  const index=visited[visited.length-1];
  const [title,text,animal,choices]=book[index];
  if(!choices) endings.add(index);
  byId("collection").textContent="${t("Endings","Pengakhiran")} "+endings.size+" / "+book.filter(page=>!page[3]).length;
  byId("found").textContent=Array.from(endings,i=>"✦ "+book[i][0]).join("   ");
  byId("chapter").textContent=choices ? "${t("Page","Halaman")} "+visited.length : "${t("The end","Tamat")}";
  byId("heading").textContent=title;
  byId("story").textContent=text;
  byId("back").disabled=visited.length===1;
  byId("dusk").setAttribute("stop-color",["#392757","#193671","#126277","#483755","#276254","#34487d","#812b63","#4c2992","#ee8051","#126f7c"][index]);
  all("#friend > g").forEach((el,i)=>{
    el.style.display=animal===["frog","otter"][i]?"":"none";
  });
  all("#lights circle").forEach((el,i)=>el.style.display=i<(!choices?34:3+index*3)?"":"none");
  byId("choices").replaceChildren();
  for(const [next,label] of (choices || [[0,"${t("Find another ending","Cari pengakhiran lain")}"]])){
    const button=document.createElement("button");
    button.textContent=label;
    button.onclick=()=>{
      if(next===0) visited.length=1;
      else visited.push(next);
      show();
      byId("chapter").scrollIntoView({block:"nearest"});
    };
    byId("choices").append(button);
  }
}
byId("back").onclick=()=>{if(visited.length>1)visited.pop();show();};
byId("again").onclick=()=>{visited.length=1;show();};
show();`};
}
