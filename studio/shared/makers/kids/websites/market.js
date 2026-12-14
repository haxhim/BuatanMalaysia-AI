const plates = [
  // A pair of layered pandan and rice cakes.
  `<g fill="#fffbea" stroke="#dccaa1" stroke-width="1.4" stroke-linejoin="round">
    <path d="M60 45l51 23v39L60 83Z"/><path d="M111 68l53-23v37l-53 25Z" fill="#dfcc9e"/>
    <path d="M60 62l51 23 53-23V40L60 39Z" fill="#4d9a45"/>
    <path d="M60 42l53-22 51 22-53 26Z" fill="#9bcc51"/>
    <path d="M111 68v17l53-23V42Z" fill="#347443" stroke="none"/>
    <path d="M71 77l4 2m9 4 5 3m10 5 5 3M77 85l5 2m9 4 4 2" stroke="#cdbb90" stroke-linecap="round"/>
  </g>`,
  `<g stroke="#cc5266" stroke-linejoin="round">
    <path d="M53 49l52 21 60-23v35l-60 23-52-21Z" fill="#fb7485"/>
    <path d="M53 49l56-24 56 22-60 23Z" fill="#ffb1ae"/>
    <path d="M61 49l48-19 46 17" fill="none" stroke="#ffcfbf" stroke-width="4"/>
    ${[56,66,76].map(y=>`<path d="M53 ${y}l52 21 60-23" fill="none" stroke="#fff9db" stroke-width="5"/>`).join("")}
    <path d="M105 70l60-23v35l-60 23" fill="#962039" opacity=".23"/>
  </g>`,
  `<g fill="#72bd49" stroke="#4f8a36" stroke-width="2">
    ${[[108,46],[77,72],[139,72],[110,83]].map(([x,y])=>`<g transform="translate(${x} ${y})">
      <circle r="23"/><path d="M-20 9Q3 24 21-6Q18 24 0 23Q-12 23-20 9" fill="#458547" stroke="none"/>
      <path d="M-18-2l6-7m4-6 3 1m6 4 4-6m3 7 6 6m-11 5 7 3m-16 4-6 2m7-15 2 4m17 6-3 3m-12 4-5 3" stroke="#fff8dd" stroke-width="3" stroke-linecap="round" fill="none"/>
    </g>`).join("")}</g>`,
  `<g fill="#ef8c25" stroke="#ac5018" stroke-width="2" transform="rotate(-12 110 65)">
    <path d="M35 62Q90-15 165 56Q85 86 35 62Z"/>
    <path d="M37 77Q110-26 180 71Q111 117 37 77Z" fill="#ffc552"/>
    <path d="M39 75q8 16 17 8q7 14 17 6q9 13 18 4q9 12 18 0q10 10 18 0q11 6 18-6q11 6 18-6q10 2 17-10" stroke-width="6" stroke="#dd7624" fill="none"/>
    <path d="M69 57Q107 21 139 48" stroke="#ffe29a" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path d="M95 67l2 1m11-7 2 1m11 9 2 1m15-8 2 1m-57 10 2 1" stroke-linecap="round"/>
  </g>`,
  `<g transform="rotate(-17 110 68)" stroke="#37854e" stroke-width="2">
    ${[35,67].map((y,i)=>`<g transform="translate(${45+i*17} ${y})">
      <rect width="110" height="34" rx="11" fill="#82ce62"/>
      <path d="M3 23Q56 31 100 20L96 34H14Q5 34 3 23Z" stroke="none" fill="#57ad55"/>
      <path d="M18 5h45" stroke="#b8e985" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="101" cy="17" rx="12" ry="17" fill="#adce58"/>
      <ellipse cx="102" cy="17" rx="7" ry="12" fill="#9f532f" stroke="none"/>
      <path d="M100 12l3 3m-3 5 4 3" stroke="#edbb6a"/>
    </g>`).join("")}</g>`,
  `<g stroke-linecap="round">
    ${[[94,52],[131,78]].map(([x,y])=>`<g transform="translate(${x} ${y})">
      <ellipse cy="8" rx="34" ry="18" stroke="#994819" stroke-width="24" fill="none"/>
      <ellipse rx="34" ry="18" stroke="#d8853a" stroke-width="24" fill="none"/>
      <path d="M-34 1C-35-26 26-21 31-6M-28 8Q-2 27 31 5" stroke="#ffe9bc" stroke-width="6" fill="none"/>
      <path d="M-36-9l-4 5m20-14 6 3m20-6 4-1m10 8 5 2m12 12-2 4m-43 13-6 5" stroke="#fffefa" stroke-width="4"/>
    </g>`).join("")}</g>`
];

function plate(index) {
  return `<svg viewBox="0 0 220 132" aria-hidden="true">
    <ellipse cx="111" cy="83" rx="96" ry="40" fill="#7a543529"/>
    <ellipse cx="110" cy="74" rx="96" ry="40" fill="#fffdf2" stroke="#ecd8b3" stroke-width="2"/>
    <ellipse cx="110" cy="74" rx="85" ry="32" fill="#f4e8cd"/>
    <path d="M37 69l97-30 53 40-97 27Z" fill="#248254"/>
    <path d="M56 73l86-26M68 83l86-25M82 95l89-26" stroke="#41985a" stroke-width="4"/>
    ${plates[index]}</svg>`;
}

export default function market(t) {
  const title = t("Little Kuih Market","Pasar Kuih Mini");
  const menu = [
    ["Seri muka",150,"#d9ebc3"],["Kuih lapis",100,"#ffdbd2"],["Onde-onde",50,"#ffe9a3"],
    [t("Curry puff","Karipap"),120,"#ffdab0"],["Ketayap",130,"#cbe7e6"],["Keria",100,"#f2dcec"]
  ];
  const body = `<header class="stall">
    <div class="cloth" aria-hidden="true"></div>
    <div class="shop-name"><div>
      <span class="tag">${t("Play shop · Stall 07","Main kedai · Gerai 07")}</span>
      <h1>${title}</h1>
      <p>${t("Fill a basket with up to RM10 of kuih. Pay with play money and check your change.","Pilih kuih hingga RM10. Bayar dengan wang mainan dan semak baki kamu.")}</p>
    </div>
    <div class="budget"><span>${t("Budget","Bajet")}</span>RM10</div></div>
  </header>
  <div class="shop">
    <section class="menu">
      <h2>${t("Fresh from the stall","Pilihan hari ini")}</h2>
      <div class="goods">
        ${menu.map(([name,price,tint],i)=>`<button type="button" id="add${i}" class="kuih" style="--tint:${tint}" aria-label="${t("Add","Tambah")} ${name}, RM${(price/100).toFixed(2)}">
          ${plate(i)}<strong>${name}</strong><span>RM${(price/100).toFixed(2)}</span><i aria-hidden="true">+</i><b hidden></b>
        </button>`).join("\n")}
      </div>
      <div class="mission"><strong>✦ ${t("Mini challenge","Cabaran mini")}</strong>
        <span id="target"></span>
        <button type="button" id="challenge">${t("Next challenge","Cabaran seterusnya")} ↻</button>
      </div>
    </section>
    <aside>
      <div class="bill-head"><h2 id="bill">${t("My basket","Bakul saya")}</h2>
      <button type="button" id="clear">${t("Clear","Kosongkan")}</button></div>
      <p id="empty">${t("Tap a kuih to put it in the basket.","Tekan kuih untuk memasukkannya ke dalam bakul.")}</p>
      <div id="list">
        ${menu.map(([name])=>`<div hidden class="item">
          <button type="button" aria-label="${t("Remove one","Keluarkan satu")} ${name}">−</button>
          <span>${name} × <b></b></span><strong></strong>
        </div>`).join("\n")}
      </div>
      <div class="amount grand"><b>${t("Total","Jumlah")}</b><output id="total"></output></div>
      <div id="wallet"><h3>${t("Play money","Wang mainan")}</h3>
        <div class="notes">${[50,100,500,1000].map((n,i)=>`<button type="button" id="cash${n}" data-sen="${n}" style="--color:${["#ffe199","#abd7ef","#aedfae","#f7bbb5"][i]}">${n===50?"50 sen":"RM"+n/100}</button>`).join("")}</div>
        <button type="button" id="return">${t("Take money back","Ambil semula wang")}</button>
      </div>
      <div class="amount"><span>${t("Paid","Bayaran")}</span><output id="paid"></output></div>
      <div class="amount"><span id="balance"></span><output id="change"></output></div>
      <p id="notice" role="status"></p>
      <button type="button" id="pay">${t("Finish purchase","Selesaikan belian")}</button>
      <button type="button" id="again" hidden>${t("Shop again","Beli lagi")}</button>
    </aside>
  </div>`;
  const css = `body{background:#fdf7e7;color:#15433a}
main{max-width:1140px}
.stall{overflow:hidden;border-radius:22px 22px 0 0}
.cloth{height:32px;background:repeating-linear-gradient(90deg,#e55437 0 39px,#ffc88c 39px 78px);mask:radial-gradient(circle at 50% 8px,#000 19.5px,transparent 20px) 0 0/39px 100%,linear-gradient(#000 0 0) top/100% 9px no-repeat}
.shop-name,.bill-head,.amount,.item,.mission{display:flex;justify-content:space-between;align-items:center;gap:10px}
.shop-name{padding:18px 0 26px}
.tag{font-size:.75rem;text-transform:uppercase;letter-spacing:.14em;font-weight:880;color:#b33821}
h1,h2{font-family:Georgia,serif;letter-spacing:-.045em;line-height:1.05}
h1{font-size:clamp(2rem,5vw,3.8rem);margin:7px 0}
h2{font-size:clamp(1.45rem,3vw,1.85rem)}
.shop-name p{max-width:58ch;font-size:.95rem}
.budget{width:110px;aspect-ratio:1;flex:none;display:grid;place-content:center;text-align:center;border:2px dashed #387540;border-radius:50%;background:#f9d450;font-size:1.8rem;font-weight:940;transform:rotate(8deg);box-shadow:inset 0 0 0 5px #f9d450,inset 0 0 0 7px #fff1a6}
.budget span{font-size:.96rem;line-height:1}
.shop{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(310px,1fr);gap:clamp(16px,3vw,34px);align-items:start}
.goods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin-top:18px}
.kuih{position:relative;display:grid;align-content:start;justify-items:start;padding:0 0 12px;overflow:hidden;background:#fffef9;border:1px solid #e7dcc0;border-radius:17px;box-shadow:0 4px #eadec5;text-align:left}
.kuih svg{width:100%;background:var(--tint);margin-bottom:11px}
.kuih strong,.kuih span{margin-left:12px;line-height:1.4}
.kuih strong{font-size:1.04rem}
.kuih span{color:#a33821;font-weight:710;font-variant-numeric:tabular-nums}
.kuih i,.kuih b{position:absolute;border-radius:50%;background:#12654e;color:white;display:grid;place-items:center}
.kuih i{bottom:10px;right:10px;width:33px;height:33px;font:700 1.5rem system-ui}
.kuih b{right:8px;top:8px;width:27px;height:27px;font-size:.86rem}
.kuih:hover{outline:2px solid #196749}
.kuih:active{transform:translateY(3px)}
.mission{margin-top:22px;border-radius:14px;padding:12px 16px;background:#ffebae;flex-wrap:wrap;gap:7px 13px;font-size:.94rem}
.mission button,#clear,#return{background:none;text-decoration:underline;text-underline-offset:3px;padding:4px;font-size:.82rem}
.mission button{margin-left:auto}
aside{background:#fffef8;border:1px solid #e7dcc0;border-radius:15px;padding:clamp(14px,2vw,22px);box-shadow:0 5px #eee2c8}
#empty{color:#775c47;background:#f8f3e8;border-radius:10px;padding:16px;margin:10px 0;font-size:.95rem}
.item{font-size:.9rem;gap:7px;padding:2px 0}
.item button{background:#fae5d6;padding:2px;width:35px;min-height:35px;color:#a53725;font-size:1.2rem}
.item span{flex:1}
.amount{margin-top:7px;font-size:.97rem}
.amount output,.item strong{font-variant-numeric:tabular-nums;font-weight:790}
.grand{font-size:1.25rem;border-block:2px dashed #decdaa;margin:14px 0;padding:9px 0}
h3{font-size:1rem;font-weight:800}
.notes{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:7px}
.notes button{background:var(--color);border:1px solid #51351521;padding:4px;font-size:.86rem;border-radius:6px;box-shadow:inset 0 0 0 3px #ffffff60}
.notes button:first-child{border-radius:30px}
#notice{font-size:.91rem;color:#97381b;margin:12px 0;font-weight:670}
#pay,#again{width:100%;color:white;background:#12654e;min-height:49px}
button:disabled{opacity:.56;cursor:default}
@media(max-width:910px){.goods{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:720px){.shop{grid-template-columns:1fr}.goods{grid-template-columns:repeat(3,minmax(0,1fr))}.budget{display:none}.shop-name{padding:12px 0 19px}.mission{padding:10px}}
@media(max-width:515px){.goods{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.kuih i{width:25px;height:25px;right:7px;bottom:7px;font-size:1.1rem}.kuih strong,.kuih span{margin-left:8px;font-size:.88rem}.kuih b{width:23px;height:23px;right:4px;top:4px}.mission button{margin:0}} `;
  const script = `// Prices and payments use whole sen.
const price = ${JSON.stringify(menu.map(row => row[1]))};
const quantities = price.map(() => 0);
const goals = [500, 370, 800, 660];
const money = value => "RM" + (value / 100).toFixed(2);
const sum = () => quantities.reduce((total,qty,i) => total + qty * price[i],0);
let cash = 0, round = 0, finished = false;
const items = all(".item");
const cakes = all(".kuih");
const notes = all("[data-sen]");
function refresh(message) {
  const total = sum();
  const ready = total > 0 && cash >= total;
  const goal = goals[round];
  $("total").textContent = money(total);
  $("empty").hidden = total > 0;
  $("paid").textContent = money(cash);
  $("balance").textContent = total > cash ? "${t("Still needed","Belum cukup")}" : "${t("Change","Baki")}";
  $("change").textContent = money(Math.abs(cash - total));
  $("target").textContent = (total === goal ? "✓ ${t("Target reached!","Sasaran tercapai!")}" : "${t("Spend exactly","Belanjakan tepat")}") + " " + money(goal);
  $("bill").textContent = finished ? "${t("My receipt","Resit saya")}" : "${t("My basket","Bakul saya")}";
  $("pay").disabled = !ready;
  $("pay").hidden = finished;
  $("again").hidden = !finished;
  $("wallet").hidden = $("clear").hidden = $("challenge").hidden = finished;
  $("clear").disabled = total === 0;
  $("return").disabled = !cash;
  notes.forEach(b => b.disabled = ready || total === 0);
  quantities.forEach((qty,i) => {
    const badge = cakes[i].querySelector("b");
    badge.textContent = qty;
    badge.hidden = qty === 0;
    cakes[i].disabled = finished;
    items[i].hidden = qty === 0;
    items[i].querySelector("button").hidden = finished;
    items[i].querySelector("b").textContent = qty;
    items[i].querySelector("strong").textContent = money(qty * price[i]);
  });
  $("notice").textContent = message || (ready ? "${t("All set! Check your change.","Dah cukup! Semak baki kamu.")}" :
    total ? "${t("Tap the play money to pay.","Tekan wang mainan untuk membayar.")}" : "");
}
function reset() {
  quantities.fill(0);
  cash = 0;
  finished = false;
  refresh();
}
cakes.forEach((button,i) => {
  button.onclick = () => {
    if(sum() + price[i] > 1000) {
      refresh("${t("Over RM10. Remove a kuih or choose another.","Lebih RM10. Keluarkan satu kuih atau pilih yang lain.")}");
      return;
    }
    quantities[i]++;
    refresh();
  };
  items[i].querySelector("button").onclick = () => {
    if(quantities[i] > 0) quantities[i]--;
    if(sum() === 0) cash = 0;
    refresh();
  };
});
notes.forEach(b => b.onclick = () => { cash += Number(b.dataset.sen); refresh(); });
$("return").onclick = () => { cash = 0; refresh(); };
$("clear").onclick = reset;
$("challenge").onclick = () => { round = (round + 1) % goals.length; refresh(); };
$("pay").onclick = () => {
  finished = true;
  refresh("✓ ${t("Thank you! Here is your change.","Terima kasih! Ini baki kamu.")} " + money(cash - sum()));
  $("again").focus();
};
$("again").onclick = () => {
  round = (round + 1) % goals.length;
  reset();
  cakes[0].focus();
};
refresh();`;
  return { body, css, script };
}
