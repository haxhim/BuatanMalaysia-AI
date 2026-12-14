export default function habits(t) {
  const days=t(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],["Isn","Sel","Rab","Kha","Jum","Sab","Ahd"]);
  const tasks=[
    [t("Drink water","Minum air"),t("Refill my water bottle","Isi semula botol air"),"#3caceb","M12 9H38L34 43H16Z M14 20Q20 15 26 20T37 20"],
    [t("Move around","Bergerak"),t("Dance to a favourite song","Menari ikut lagu kegemaran"),"#f77a54","M17 34V13L38 7V29M17 34a6 5 0 1 1-1-2M38 29a6 5 0 1 1-1-2"],
    [t("Take a break","Berehat"),t("Watch clouds or listen to birds","Lihat awan atau dengar kicauan burung"),"#9a79e3","M10 35C-1 28 6 15 15 17C21 1 37 12 36 22C48 18 49 37 39 35Z"],
    [t("Tidy up","Kemas barang"),t("Put away a toy or book","Simpan permainan atau buku"),"#12aa88","M8 14H42V41H8ZM8 22H42M20 29H30"],
    [t("Kind words","Kata-kata baik"),t("Thank someone or give a compliment","Ucap terima kasih atau beri pujian"),"#e75385","M25 41C-12 18 13 0 25 17C38 0 62 18 25 41Z"]
  ];
  return {
    body:`<header><div><h1>${t("My Sunshine Week","Minggu Ceria Saya")}</h1>
      <p>${t("Mark what you did today. Each little habit grows a petal.","Tandakan amalan hari ini. Setiap amalan menambah satu kelopak.")}</p></div><button id="clear">↺ ${t("Clear day","Kosongkan hari")}</button></header>
      <nav>${days.map(day=>`<button>${day}<small></small></button>`).join("")}</nav>
      <div class="spread">
        <section class="garden">
          <svg viewBox="0 0 400 356" aria-hidden="true">
            <g fill="#fffbed"><path d="M-8 76Q5 44 31 59Q45 22 73 55Q92 54 103 76ZM326 108Q337 77 355 92Q380 42 410 102Z"/></g>
            <path fill="#b7cf56" d="M0 286Q67 217 192 288Q337 223 400 255V356H0Z"/>
            <path fill="#5eaa64" d="M0 323Q197 249 400 317V356H0Z"/>
            <path d="M200 330V152" stroke="#20684f" stroke-width="12" stroke-linecap="round"/>
            <path fill="#5fcc87" stroke="#20684f" stroke-width="4" d="M201 299Q120 302 100 242Q182 226 201 299ZM202 282Q209 222 300 217Q288 282 202 282Z"/>
            ${tasks.map((task,i)=>`<g transform="rotate(${72*i} 200 134)"><ellipse class="petal" cx="200" cy="68" rx="44" ry="58" fill="${task[2]}"/></g>`).join("")}
            <circle cx="200" cy="134" r="55" fill="#ffdf4f" stroke="#382e2a" stroke-width="4"/>
            <path d="M182 122v10m36-10v10M183 145Q200 168 217 145" fill="none" stroke="#382e2a" stroke-width="7" stroke-linecap="round"/>
            <path d="M162 143h8M230 143h8" stroke="#ff9151" stroke-width="10" stroke-linecap="round"/>
            ${[22,60,339,370].map((x,i)=>`<path d="M${x} ${302+i%2*24}q15-21 20 6q-9 24-20-6" fill="#fcf7ca"/>`).join("")}
          </svg>
          <div class="daily"><strong id="score"></strong><p id="note" role="status"></p></div>
        </section>
        <section id="list">${tasks.map(([name,action,c,path])=>`<button style="--accent:${c}"><svg viewBox="0 0 50 50" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${name}<small>${action}</small></span><b aria-hidden="true"></b></button>`).join("")}</section>
      </div>
      <footer><strong id="week"></strong><span>${t("This page resets when you reload it.","Tanda dipadam apabila halaman dimuat semula.")}</span></footer>`,
    css:`body{background:#fffae9;color:#184a42}
main{max-width:940px}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1{letter-spacing:-.055em;line-height:1.15;font-size:clamp(1.85rem,4.5vw,3rem)}
header p{margin-top:7px}
#clear{background:#f5efd8;border-radius:24px}
nav{display:grid;grid-template-columns:repeat(7,1fr);gap:clamp(3px,1vw,12px);margin:22px 0}
nav button{padding:9px 2px;background:#fbf0ca;border:1px solid #f2e4b9;border-radius:18px}
nav [aria-pressed=true]{background:#184a42;color:white;border-color:#184a42}
small{display:block;font-size:.85em;font-weight:500}
.spread{display:grid;grid-template-columns:.9fr 1.1fr;gap:18px}
.garden{background:#bceaff;overflow:hidden;border-radius:32px;display:flex;flex-direction:column;justify-content:end}
.garden svg{width:100%}
.petal{stroke:#34443c;stroke-width:2.5;transition:fill .2s}
.petal.missing{fill:#ffffff73;stroke:#fff;stroke-dasharray:6 6}
.daily{display:flex;gap:15px;align-items:center;background:#184a42;color:white;padding:18px 24px}
#score{white-space:nowrap;font-size:1.52rem;color:#ffe66d}
#list{display:grid;gap:10px}
#list button{background:white;border:1px solid #e2ddce;display:grid;grid-template-columns:46px 1fr 28px;align-items:center;gap:12px;text-align:left;padding:13px 15px;border-radius:18px;box-shadow:0 2px #eae5cf;font-size:1.04rem}
#list [aria-pressed=true]{background:#e3f5da;border-color:#8cb37f}
#list svg{width:44px;padding:5px;border-radius:15px;color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,white)}
b{width:26px;height:26px;border-radius:50%;border:2px solid #a8b5a8;color:white;display:grid;place-items:center}
[aria-pressed=true] b{background:#15775a;border-color:#15775a}
[aria-pressed=true] b:after{content:"✓"}
footer{margin-top:16px;font-size:.88rem}
@media(max-width:660px){.spread{grid-template-columns:1fr;gap:12px}.garden{flex-direction:row;align-items:stretch}.garden svg{width:42%;align-self:end}.daily{width:58%;flex-direction:column;justify-content:center;gap:1px;padding:10px;font-size:.85rem}#list button{padding:9px;font-size:.95rem}nav button{border-radius:11px;font-size:.8rem}}`,
    script:`const week=Array.from({length:7},()=>Array(5).fill(false));
const days=all("nav button");
const habits=all("#list button");
const petals=all(".petal");
let current=0;
const count=day=>day.filter(Boolean).length;

function update(){
  const today=week[current];
  const n=count(today);
  days.forEach((el,i)=>{
    el.setAttribute("aria-pressed",i===current);
    el.querySelector("small").textContent=count(week[i])+"/5";
  });
  habits.forEach((button,i)=>{
    button.setAttribute("aria-pressed",today[i]);
    petals[i].classList.toggle("missing",!today[i]);
  });
  $("score").textContent=n+" / 5";
  $("note").textContent=n===0?"${t("Pick one to start.","Pilih satu untuk bermula.")}":n===5?"${t("Your flower is in full bloom!","Bunga kamu mekar penuh!")}":"${t("Look at those petals!","Lihat kelopak itu!")}";
  $("week").textContent="${t("Petals this week","Kelopak minggu ini")} · "+count(week.flat());
  $("clear").disabled=n===0;
}
days.forEach((el,i)=>el.onclick=()=>{current=i;update();});
habits.forEach((el,i)=>el.onclick=()=>{week[current][i]=!week[current][i];update();});
$("clear").onclick=()=>{week[current].fill(false);update();};
update();`
  };
}
