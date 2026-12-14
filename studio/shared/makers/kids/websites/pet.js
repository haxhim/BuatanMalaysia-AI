export default function pet(t) {
  const care = [
    [t("Snack","Snek"),t("Tummy","Kenyang"),"#ff9057",'<path d="M21 10C2 9 4 34 17 33Q28 36 32 21Q34 9 21 10Z" fill="#ff7654"/><path d="M19 12Q12 1 29 3Q28 11 19 12Z" fill="#67c586"/>'],
    [t("Play","Main"),t("Joy","Ceria"),"#ef749c",'<circle cx="19" cy="19" r="15" fill="#ffa9cc"/><path d="M4 18Q23 21 20 4M28 31Q15 24 21 16Q28 11 34 21" fill="#fff1ad"/>'],
    [t("Wash","Mandi"),t("Freshness","Bersih"),"#60bfff",'<path d="M19 2Q41 28 19 35Q-3 28 19 2Z" fill="#6bdbff"/><path d="M12 21Q10 27 17 28" fill="none" stroke="white"/>'],
    [t("Nap","Tidur"),t("Energy","Tenaga"),"#a48aff",'<path d="M15 3A16 16 0 1 0 34 23A16 16 0 0 1 15 3Z" fill="#ffcf49"/><path d="M29 3L31 8 36 10 31 12 29 17 27 12 22 10 27 8Z" fill="#ffeb87"/>']
  ];
  const hatNames=[t("Leaf","Daun"),t("Bow","Reben"),t("Crown","Mahkota")];
  const sky=`<svg class="sky" viewBox="0 0 680 530" preserveAspectRatio="none" aria-hidden="true">
    <circle cx="546" cy="123" r="65" fill="#fffc9c" opacity=".34"/><circle cx="546" cy="123" r="48" fill="#ffdf75"/>
    <path d="M-80 232Q-31 140 48 174C71 115 169 119 188 186Q221 169 257 208Q385 271 493 218Q518 166 598 184Q622 137 700 165V600H-80" fill="#fff" fill-opacity=".52"/>
    <path d="M-50 301Q54 222 141 303Q245 257 297 335Q402 249 490 301Q570 212 730 277V620H-50" fill="#fff7f3"/>
    <path d="M-36 426Q54 292 166 392Q307 453 441 399Q603 324 700 384V600H-36" fill="#dbdeff"/>
    <path d="M-45 458Q40 368 136 419Q255 373 412 429Q565 376 710 436V607H-45" fill="#ffc2d4"/>
    <path d="M-55 475Q98 403 228 451Q346 480 524 438Q617 424 710 461V600H-55" fill="#ffedcf"/>
    ${[[123,108],[589,218],[121,330],[565,361],[439,48],[64,274],[236,53]].map(([x,y],i)=>`<path transform="translate(${x} ${y}) scale(${i%2?1:.65})" d="M0-22Q3-3 19 0Q3 3 0 22Q-4 4-19 0Q-3-3 0-22" fill="#fff"/>`).join("")}
  </svg>`;
  const cub=`<svg class="cub" viewBox="0 0 420 406" aria-hidden="true">
    <defs><linearGradient id="fluff" x2="0" y2="1"><stop stop-color="#fffdf0"/><stop offset=".55" stop-color="#fffbec"/><stop offset="1" stop-color="#f7c99e"/></linearGradient></defs>
    <g stroke="#4c3256" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      <g id="wings" fill="#72dfcc">
        <path d="M80 192Q-9 165 20 220Q4 260 75 272L104 245Z"/>
        <path d="M340 192Q429 165 400 220Q416 260 345 272L316 245Z"/>
        <path d="M32 219L70 234M388 219L350 234" fill="none"/>
      </g>
      <g fill="#ffb46d"><ellipse cx="128" cy="344" rx="37" ry="21"/><ellipse cx="292" cy="344" rx="37" ry="21"/></g>
      <path d="M77 186C37 147 83 88 139 114C156 60 257 59 281 114C340 89 379 153 345 186C401 215 387 276 357 287C354 339 308 354 274 342C247 379 180 373 149 342C107 355 64 331 64 286C20 268 27 214 77 186Z" fill="url(#fluff)"/>
      <path d="M81 170Q72 133 109 131M162 123Q174 98 200 98" stroke="#fff" fill="none" stroke-width="14"/>
      <g fill="#ffb1a3" stroke="none"><ellipse cx="104" cy="235" rx="28" ry="14"/><ellipse cx="316" cy="235" rx="28" ry="14"/></g>
      <g id="eyes" fill="#4c3256" stroke="none">
        ${[139,281].map(x=>`<g transform="translate(${x} 194)"><ellipse rx="17" ry="24"/><circle cx="-5" cy="-8" r="7" fill="white"/><circle cx="6" cy="8" r="3" fill="#ffd79a"/></g>`).join("")}
      </g>
      <path id="dream" d="M119 201Q139 219 159 201M261 201Q281 219 301 201" fill="none"/>
      <path d="M185 221Q211 235 235 221Q211 275 185 221Z" fill="#f57987"/>
      <path d="M86 244Q117 224 144 267Q134 298 94 285M334 244Q303 224 276 267Q286 298 326 285" fill="#fff2d8"/>
      <g id="leaf"><path d="M210 85Q201 60 217 44" fill="none"/><path d="M208 67Q199 15 127 32Q152 82 208 67M211 67Q218 10 289 23Q273 76 211 67Z" fill="#74df9b"/><path d="M162 46L206 67L257 39" stroke-width="4" fill="none"/></g>
      <g id="bow" fill="#ff7897"><path d="M208 81Q98 8 146 128Q165 138 208 89Q260 146 278 111Q298 7 208 81Z"/><circle cx="210" cy="85" r="21" fill="#ffdc6d"/></g>
      <g id="crown"><path d="M153 94L133 31L180 56L210 9L240 56L286 31L268 94Q210 77 153 94Z" fill="#ffd244"/><path d="M211 42L227 61L211 78L195 61Z" fill="#ff769a"/></g>
    </g>
  </svg>`;
  const heading=t("Amir’s Cloud Cub","Si Gebu Kesayangan Amir");
  return {
    body:`<header><div class="sun">✦</div><h1>${heading}</h1></header>
    <div class="home">
      <section id="nest" aria-label="${heading}">${sky}
        <div id="petArt">${cub}</div><span id="reaction"></span>
        <output id="talk" aria-live="polite"></output>
      </section>
      <aside>
        <h2>${t("How is Gebu?","Apa khabar Gebu?")}</h2>
        <div class="stats">${care.map(([,name,hue])=>`<div><label>${name}<span></span></label><div class="bar"><i style="background:${hue}"></i></div></div>`).join("")}</div>
        <div class="care">${care.map(([action,,,art])=>`<button><svg aria-hidden="true" viewBox="0 0 38 38"><g fill="none" stroke="#40264d" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>${action}</button>`).join("")}</div>
        <div class="closet"><h2>${t("Dress up","Aksesori")}</h2>
          <p id="tip"></p>
          <div class="hats">${hatNames.map(n=>`<button>${n}</button>`).join("")}</div>
        </div>
      </aside>
    </div>`,
    css:`body{background:#fff5e8;color:#3e2b59;background-image:radial-gradient(#f5c6a350 1.2px,transparent 1.2px);background-size:17px 17px}
header{display:flex;align-items:center;gap:14px;margin-bottom:22px}
h1{font-weight:950;letter-spacing:-.055em;font-size:clamp(1.72rem,4.3vw,3rem);line-height:1.04}
.sun{font-size:1.8rem;line-height:48px;width:48px;text-align:center;color:#693c59;border-radius:48% 52% 56% 44%;background:#ffd95a;flex-shrink:0;transform:rotate(-11deg)}
.home{display:grid;grid-template-columns:1.6fr 1fr;gap:18px}
#nest,aside{border:2px solid #492953;border-radius:28px;box-shadow:0 5px #492953;overflow:hidden}
#nest{position:relative;isolation:isolate;min-height:450px;background:linear-gradient(#8ddcff,#8de9f5 46%,#fff2ea);display:grid;place-items:center}
.sky{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
#petArt{position:absolute;inset:7% 9% 17%;display:grid;place-items:center;pointer-events:none}
#petArt:before{content:"";position:absolute;width:59%;height:9%;bottom:0;background:#ad578638;border-radius:100%;filter:blur(3px)}
.cub{height:100%;width:100%;position:absolute;animation:bob 4s ease-in-out infinite}
#talk{position:absolute;bottom:4.6%;background:#fffcf8;padding:10px 17px;max-width:91%;font-size:clamp(.85rem,1.4vw,.98rem);text-align:center;font-weight:750;border:2px solid;border-radius:23px;box-shadow:0 3px #4b245330}
#reaction{position:absolute;top:19%;right:13%;width:14%;filter:drop-shadow(0 3px 2px #78344d25)}
#reaction svg{animation:pop .55s ease-out}
#dream,#bow,#crown{display:none}
#nest[data-mood="3"] #eyes{display:none}
#nest[data-mood="3"] #dream{display:block}
#nest[data-mood="3"] {background:linear-gradient(#7360b0,#99cfff)}
#nest[data-mood="1"] #wings{animation:wave .4s alternate 6;transform-origin:center}
aside{background:#fffdfb;padding:clamp(15px,2.2vw,24px);display:grid;gap:18px;align-content:center}
h2{font-size:1.32rem;letter-spacing:-.04em;font-weight:850}
.stats{display:grid;gap:12px}
label{display:flex;justify-content:space-between;gap:8px;font-size:.85rem;font-weight:750}
label span{font-variant-numeric:tabular-nums}
.bar{height:13px;margin-top:4px;background:#f0e9f7;border-radius:20px;overflow:hidden}
.bar i{height:100%;display:block;border-radius:inherit;transition:width .32s}
.care,.hats{display:grid;grid-template-columns:1fr 1fr;gap:10px}
button{background:#fff2cc;box-shadow:0 3px #4b325d;border:1.7px solid #4b325d;transition:transform .15s}
button:enabled:hover{transform:translateY(-2px)}
button:active{transform:translateY(2px)}
.care button{display:flex;align-items:center;justify-content:center;gap:8px;padding:9px 4px}
.care svg{width:30px}
.care button:nth-child(2){background:#ffdae5}
.care button:nth-child(3){background:#d9f6ff}
.care button:nth-child(4){background:#ebdfff}
.closet{border-top:2px dashed #e9dced;padding-top:14px}
p{margin:4px 0 12px;font-size:.87rem;color:#6f537c}
.hats{grid-template-columns:repeat(3,1fr);gap:6px}
.hats button{font-size:.84rem;padding:5px;background:white;border-width:1px;box-shadow:none}
.hats [aria-pressed=true]{background:#623f9a;color:white}
@keyframes bob{50%{transform:translateY(-3%) rotate(-2deg)}}
@keyframes pop{0%{transform:scale(.1)}60%{transform:scale(1.2) rotate(16deg)}}
@keyframes wave{to{transform:scaleX(1.06) rotate(6deg)}}
@media(max-width:735px){.home{grid-template-columns:1fr}#nest{min-height:clamp(300px,85vw,480px)}header{margin-bottom:16px}.stats{grid-template-columns:repeat(2,1fr)}#petArt{bottom:23%}.sun{width:38px;line-height:38px}}`,
    script:`const mood=[48,69,63,75];
const messages=${JSON.stringify([
  t("Crunch, crunch! What a juicy treat.","Krup, krup! Sedapnya buah ini."),
  t("Wheeee! My wings can dance!","Wah! Sayap saya boleh menari!"),
  t("Splash! I smell like fresh rain.","Percik! Harumnya macam hujan."),
  t("Zzz… I’m dreaming of stars.","Zzz… Saya bermimpi tentang bintang.")
])};
const tried=new Set();
const hats=all(".hats button");
const accessories=["leaf","bow","crown"];
let wearing=0;
function refresh() {
  all(".bar i").forEach((bar,i)=>{
    bar.style.width=mood[i]+"%";
    all(".stats span")[i].textContent=mood[i]+"%";
  });
  hats.forEach((button,i)=>{
    button.disabled=tried.size<i*2;
    button.setAttribute("aria-pressed",i===wearing);
    $(accessories[i]).style.display=i===wearing?"block":"none";
  });
  $("tip").textContent=tried.size===4?"${t("The whole wardrobe is open!","Semua aksesori sudah tersedia!")}":
    "${t("Try different care actions. Earn a bow at 2 and a crown at 4.","Cuba cara penjagaan berbeza. Dapatkan reben pada 2 dan mahkota pada 4.")} ("+tried.size+"/4)";
}
all(".care button").forEach((button,i)=>button.onclick=()=>{
  tried.add(i);
  mood[i]=Math.min(100,mood[i]+26);
  const other=(i+1)%4;
  mood[other]=Math.max(35,mood[other]-5);
  $("nest").dataset.mood=i;
  $("reaction").replaceChildren(button.querySelector("svg").cloneNode(true));
  $("talk").textContent=messages[i];
  refresh();
});
hats.forEach((button,i)=>button.onclick=()=>{wearing=i;refresh();});
$("talk").textContent="${t("Hi Amir! Can we play?","Hai Amir! Jom main bersama!")}";
refresh();`
  };
}
