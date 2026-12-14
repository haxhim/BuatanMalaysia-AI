function breakfast(t) {
  const toast = (x,y,angle) => `<g transform="translate(${x} ${y}) rotate(${angle})" stroke="#5f2b1d" stroke-width="4" stroke-linejoin="round">
    <path d="M0 0L149 -17L202 75V94L49 112L0 20Z" fill="#b25825"/>
    <path d="M0 3L49 94L202 75L196 86L52 106L-1 11Z" fill="#fbc968"/>
    <path d="M-2 0Q2 -12 18 -10L140 -25Q155 -28 163 -13L202 59Q218 82 186 82L57 98Q44 99 37 82Z" fill="#e59643"/>
    <path d="M12 3L147 -15L191 67L53 85Z" fill="#ffd382" stroke="#a55024"/>
    <path d="M26 7L142 -7L179 62L60 76Z" fill="#c37d36" stroke="none"/>
    <path d="M51 16L142 4M67 31L150 20M77 48L154 36M85 63L162 51" stroke="#94512a" stroke-width="6" stroke-linecap="round"/>
    <path d="M86 24L131 17L151 45L102 53L86 33Z" fill="#fdb63f" stroke-width="2"/>
    <path d="M86 24L130 15L149 36L101 45Z" fill="#fff1aa" stroke-width="2"/>
  </g>`;
  return `<svg class="breakfast" viewBox="0 0 580 438" role="img" aria-label="${t("Striped porcelain cup of kopi with buttered kaya toast","Secawan kopi dalam cawan porselin berjalur bersama roti bakar kaya mentega")}">
    <defs>
      <pattern id="tile" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
        <path fill="#ec795a" d="M0 0H22V22H0ZM22 22H44V44H22Z"/>
      </pattern>
      <clipPath id="cup"><path d="M39 153Q49 297 164 295Q277 292 288 153Z"/></clipPath>
    </defs>
    <path d="M26 164Q67 36 219 48Q465 -8 528 135Q594 281 472 377Q363 428 144 394Q-36 363 26 164" fill="#ffcc81"/>
    <path d="M14 256Q43 218 122 223L541 254Q555 333 472 377Q363 428 144 394Q-7 369 14 256Z" fill="url(#tile)"/>
    <g transform="translate(24 -6) rotate(-6 163 212)" stroke="#602716" stroke-width="5">
      <ellipse cx="171" cy="310" rx="160" ry="44" fill="#aa5634" stroke="none"/>
      <ellipse cx="167" cy="289" rx="156" ry="55" fill="#a5c5ac"/>
      <ellipse cx="164" cy="276" rx="161" ry="55" fill="#fdf6dc"/>
      <ellipse cx="164" cy="276" rx="139" ry="42" fill="none" stroke="#1e735e"/>
      <path d="M274 176Q350 143 342 191Q339 237 243 245" fill="none" stroke-width="28"/>
      <path d="M274 176Q350 143 342 191Q339 237 243 245" fill="none" stroke="#fff3cf" stroke-width="17"/>
      <g clip-path="url(#cup)">
        <rect x="38" y="153" width="255" height="143" fill="#fff9df" stroke="none"/>
        <path d="M239 158Q227 292 123 294L299 306V155Z" fill="#ded6ac" stroke="none"/>
        <path d="M37 177Q168 248 295 176M40 185Q168 256 290 184M42 245Q162 310 295 237" fill="none" stroke="#18715b" stroke-width="4"/>
        ${Array.from({length:7},(_,i)=>`<path transform="translate(${66+i*33} ${220+24*Math.sin(i*Math.PI/6)})" fill="#aa3828" stroke="none" d="M0 -14L9 0L0 14L-9 0Z"/>`).join("")}
      </g>
      <path d="M39 153Q49 297 164 295Q277 292 288 153Z" fill="none"/>
      <ellipse cx="163" cy="150" rx="125" ry="46" fill="#fffbe1"/>
      <ellipse cx="163" cy="151" rx="110" ry="34" fill="#ac5c32"/>
      <ellipse cx="165" cy="155" rx="104" ry="28" fill="#432014" stroke="none"/>
      <path d="M76 154Q90 133 164 133M173 172Q218 171 241 159" fill="none" stroke="#eda65a" stroke-linecap="round"/>
      <path d="M135 100C78 68 169 44 122 14M184 90C151 68 217 52 194 29" fill="none" stroke="#fffef4" stroke-width="11" stroke-linecap="round"/>
    </g>
    <ellipse cx="397" cy="353" rx="153" ry="54" fill="#7a3b26"/>
    <ellipse cx="391" cy="341" rx="162" ry="57" fill="#fffae5" stroke="#5f2b1d" stroke-width="5"/>
    <ellipse cx="391" cy="341" rx="142" ry="43" fill="none" stroke="#297561" stroke-width="4"/>
    ${toast(290,252,4)}${toast(283,233,-13)}
    <g transform="translate(457 96) rotate(9)">
      <path d="${Array.from({length:32},(_,i)=>{const a = Math.PI*i/16;const r=i%2?66:76;return (i?"L":"M")+Math.round(Math.cos(a)*r)+" "+Math.round(Math.sin(a)*r);}).join("")}Z" fill="#aa2922" stroke="#fff5d5" stroke-width="3"/>
      <text text-anchor="middle" fill="#fff5d5" font-family="Georgia,serif" font-size="19" y="-12">${t("Kaya set","Set kaya")}</text>
      <text text-anchor="middle" fill="#fff5d5" font-family="Georgia,serif" font-size="27" font-weight="bold" y="20">RM8.90</text>
    </g>
  </svg>`;
}

export function cafe(t) {
  const menu = [
    [t("Toast & eggs","Roti & telur"),[
      [t("Kaya butter toast","Roti bakar kaya mentega"),t("Two slices, pandan kaya and a slab of salted butter.","Dua keping roti, kaya pandan dan mentega masin."),"4.50"],
      [t("Soft-boiled eggs","Telur separuh masak"),t("A pair of eggs with white pepper and light soy sauce.","Dua biji telur bersama lada putih dan kicap cair."),"3.20"],
      [t("Steamed bread","Roti kukus"),t("Fluffy bread with our house coconut spread.","Roti lembut dengan sapuan kaya kelapa buatan sendiri."),"4.20"],
    ]],
    [t("Coffee & tea","Kopi & teh"),[
      ["Kopi O",t("Black coffee, strained through a cloth filter.","Kopi hitam ditapis dengan penapis kain."),"2.60"],
      ["Kopi C",t("Our house roast with evaporated milk.","Kopi panggang kedai dengan susu cair."),"3.20"],
      [t("Milk tea","Teh susu"),t("Full-bodied black tea and condensed milk.","Teh hitam pekat dan susu pekat manis."),"2.90"],
    ]],
    [t("Breakfast sets","Set sarapan"),[
      [t("Kaya set","Set kaya"),t("Kaya butter toast, two eggs and hot kopi O.","Roti bakar kaya mentega, dua biji telur dan kopi O panas."),"8.90"],
      [t("Morning for two","Sarapan berdua"),t("Toast, steamed bread, four eggs and two hot kopi C.","Roti bakar, roti kukus, empat biji telur dan dua kopi C panas."),"18.50"],
    ]],
  ];
  const drink = t("Coffee guide","Panduan kopi");
  const visit = t("Visit us","Singgah");
  return {
    body: `
<div class="checker"></div>
<header id="top" class="wrap">
  <a class="logo" href="#top"><span>BK</span>Batu Kopi</a>
  <nav><a href="#menu">Menu</a><a href="#coffee">${drink}</a><a href="#visit">${visit} ↗</a></nav>
</header>
<main>
  <section class="wrap hero">
    <div>
      <p class="eyebrow">Ipoh · Perak &nbsp; ✦ &nbsp; ${t("Since 1987","Sejak 1987")}</p>
      <h1>${t("Crisp toast.","Roti rangup.")}<br><em>${t("Strong kopi.","Kopi kaw.")}</em></h1>
      <p>${t("First we brew the coffee. Then we toast thick slices of bread over charcoal and spread on the kaya we stir fresh every morning.","Kami bancuh kopi dahulu. Kemudian kami bakar roti tebal di atas arang dan sapukan kaya yang dikacau segar setiap pagi.")}</p>
      <a class="cta" href="#menu">${t("See breakfast","Lihat menu sarapan")} ↓</a>
    </div>
    ${breakfast(t)}
  </section>
  <div class="strip">${t("Tuesday to Sunday","Selasa hingga Ahad")} <b>✦</b> 07:00 – 14:00 <b>✦</b> ${t("Walk-ins welcome","Terus datang, tanpa tempahan")}</div>
  <section class="wrap menu" id="menu">
    <h2>${t("From the kitchen","Dari dapur kami")}</h2>
    <div class="tabs" role="group" aria-label="Menu">${menu.map(([tab],i)=>`<button aria-pressed="${i===0}" aria-controls="list-${i}">${tab}</button>`).join("")}</div>
    ${menu.map(([name,foods],i)=>`<div class="list" id="list-${i}" aria-label="${name}"${i?" hidden":""}>
      ${foods.map(([title,detail,price])=>`<article><h3>${title}</h3><strong>RM ${price}</strong><p>${detail}</p></article>`).join("\n      ")}
    </div>`).join("\n    ")}
  </section>
  <section id="coffee">
    <div class="wrap recipe">
      <div>
        <p class="eyebrow">${drink}</p>
        <h2>${t("How do you take yours?","Nak kopi macam mana?")}</h2>
        <p>${t("Pick your preferences and try saying the order at our counter.","Pilih cita rasa anda dan cuba sebut pesanan di kaunter kami.")}</p>
        <div class="choices">
          <label>${t("Milk","Susu")}<select id="milk"><option value="O">${t("No milk","Tanpa susu")}</option><option value="C">${t("Evaporated milk","Susu cair")}</option></select></label>
          <label>${t("Sugar","Gula")}<select id="sugar"><option value="">${t("Regular","Biasa")}</option><option value=" kurang manis">${t("Less sweet","Kurang manis")}</option><option value=" kosong">${t("No sugar","Tanpa gula")}</option></select></label>
          <label>${t("Serve","Hidangan")}<select id="serve"><option value="">${t("Hot","Panas")}</option><option value=" ais">${t("Iced","Sejuk")} + RM 0.60</option></select></label>
        </div>
      </div>
      <div class="order">
        <svg viewBox="0 0 140 140" width="112" aria-hidden="true">
          <path d="M105 47Q155 43 127 87L104 93" fill="none" stroke="#2c5547" stroke-width="8"/>
          <path fill="#fff5de" stroke="#2c5547" stroke-width="5" d="M22 25H111L102 122Q91 138 33 126Z"/>
          <path fill="#562e1a" id="brew" d="M29 42H104L97 117Q80 127 38 119Z"/>
          <path d="M41 53l5 53" stroke="#ffe7b3" stroke-width="5" opacity=".6"/>
          <g id="ice" fill="#fef7ed" opacity=".8"><rect x="50" y="35" width="24" height="24" rx="5" transform="rotate(14 62 47)"/><rect x="76" y="41" width="20" height="20" rx="5" transform="rotate(-18 86 51)"/></g>
          <path d="M46 18Q35 12 46 3M68 18Q55 12 68 3" id="steam" stroke="#2c5547" stroke-width="4" fill="none"/>
        </svg>
        <output id="phrase" aria-live="polite"></output><b id="cost"></b>
      </div>
    </div>
  </section>
</main>
<footer id="visit" class="wrap"><div><h2>${visit}</h2><p>17, Lorong Batu Pagi<br>30000 Ipoh, Perak</p></div>
  <div><b>${t("Kitchen hours","Waktu dapur")}</b><p>${t("Tue–Sun, 7 am to 2 pm. Closed Mondays.","Selasa–Ahad, 7 pagi hingga 2 petang. Tutup pada Isnin.")}</p>
  <p>hello@batukopi.example</p></div><a href="#top">${t("Back to top","Ke atas")} ↑</a>
</footer>
<div class="checker"></div>`,
    css: `
:root{--paper:#fff7e4;--ink:#44261e;--red:#a72d20;--leaf:#155541}
body{background:var(--paper);color:var(--ink);font:16px/1.55 system-ui,sans-serif}
.wrap{width:min(90%,1160px);margin:auto}
.checker{height:14px;background:repeating-conic-gradient(var(--red) 0 25%,transparent 0 50%) 0 0/28px 28px}
a{color:inherit;text-underline-offset:5px}
header,nav,footer,.logo,.strip,.tabs{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
header,footer{justify-content:space-between}
header{padding:22px 0;border-bottom:1px solid #4d251f3a}
.logo,h1,h2,h3,.order output{font:700 2rem/1 Georgia,serif;letter-spacing:-.05em}
.logo{gap:11px;color:var(--red);text-decoration:none}
.logo span{border:3px double;border-radius:50%;padding:11px 8px;font-size:1rem;transform:rotate(-12deg)}
nav a{font-size:.9rem;font-weight:650;text-decoration:none}nav a:hover{text-decoration:underline}
.hero,.recipe{display:grid;align-items:center;grid-template-columns:1fr 1.15fr;gap:2vw;padding-block:clamp(32px,5vw,76px)}
.hero p{max-width:43ch}
.eyebrow,.strip{font-size:.78rem;letter-spacing:.1em;text-transform:uppercase;font-weight:800;color:var(--leaf)}
h1{font-size:clamp(2.9rem,6.25vw,5.6rem);line-height:.97;margin:20px 0 24px;letter-spacing:-.07em}
em,h3{color:var(--red)}.breakfast{width:100%}
.cta{display:inline-block;padding:14px 24px;border-radius:40px;background:var(--red);color:white;text-decoration:none;margin-top:24px;font-weight:720}
.cta:hover{background:var(--ink)}
.strip{background:var(--leaf);color:var(--paper);justify-content:center;text-align:center;padding:15px 5%;gap:8px 22px}
.strip b{color:#ffbf55}
h2{font-size:clamp(2.1rem,4.5vw,3.6rem);margin-bottom:16px}
.menu{padding:60px 0;max-width:890px}
.menu h2{text-align:center}
.tabs{justify-content:center;gap:7px;margin:24px 0 14px}
button,select{background:none;border:1px solid;border-radius:22px;padding:10px 18px;font-size:.93rem}
button[aria-pressed=true],button:hover{background:var(--leaf);color:white}
article{display:grid;grid-template-columns:1fr auto;gap:6px 10px;padding-block:22px;border-bottom:1px dashed #916b55}
article p{grid-column:1/-1;font-size:.94rem}
h3{font-size:1.48rem}
#coffee{background:#ffdfad}
.recipe{grid-template-columns:1.35fr 1fr;gap:6vw}
.recipe h2{margin-top:12px}
.choices{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
label{flex:1 1 135px;font-size:.83rem;font-weight:650}
select{width:100%;display:block;background:var(--paper);border-radius:7px;margin-top:6px;padding:11px 6px;font-weight:450}
.order{display:grid;place-items:center;gap:14px;background:var(--paper);border:5px double var(--red);padding:25px 14px;text-align:center;transform:rotate(1deg)}
.order output{font-size:clamp(1.6rem,3vw,2.6rem);color:var(--red)}
footer{padding:45px 0;font-size:.92rem}
footer h2{font-size:2rem}
@media(max-width:740px){
  .hero,.recipe{grid-template-columns:1fr;gap:26px}
  .hero h1{font-size:clamp(2.8rem,12vw,4.9rem)}
  .breakfast{width:min(100%,430px);justify-self:center}
  .strip{display:grid;gap:4px}.strip b{display:none}
  header,footer{gap:16px}nav{gap:8px 14px}nav a{font-size:.82rem}
  .menu{padding:36px 0}.tabs button{padding:9px 12px}
  .order{transform:none}
}`,
    script: `
const tabs = document.querySelectorAll(".tabs button");
tabs.forEach(button => {
  button.addEventListener("click", () => {
    tabs.forEach(tab => {
      tab.setAttribute("aria-pressed", tab === button);
      document.getElementById(tab.getAttribute("aria-controls")).hidden = tab !== button;
    });
  });
});

const milk = document.getElementById("milk");
const serve = document.getElementById("serve");
function describeKopi() {
  const white = milk.value === "C";
  const cold = Boolean(serve.value);
  document.getElementById("phrase").textContent = "Kopi " + milk.value + serve.value + document.getElementById("sugar").value;
  const sen = (white ? 320 : 260) + (cold ? 60 : 0);
  document.getElementById("cost").textContent = "RM " + (sen / 100).toFixed(2);
  document.getElementById("brew").setAttribute("fill", white ? "#b66a36" : "#562e1a");
  document.getElementById("ice").style.display = cold ? "" : "none";
  document.getElementById("steam").style.display = cold ? "none" : "";
}
document.querySelectorAll(".choices select").forEach(input => input.addEventListener("change", describeKopi));
describeKopi();`,
  };
}
