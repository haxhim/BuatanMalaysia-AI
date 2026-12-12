export function brief(t) {
  const title = t("Campaign studio", "Studio kempen");
  const channels = ["Instagram", "TikTok", "WhatsApp"];
  const fields = [
    ["product",t("Product","Produk"),t("Kopi Bukit drip bags","Kopi Bukit dalam uncang")],
    ["audience",t("Audience","Sasaran"),t("coffee lovers on the go","peminat kopi yang sibuk")],
    ["benefit",t("Main benefit","Kelebihan utama"),t("Fresh coffee in three minutes","Kopi segar dalam tiga minit")],
    ["offer",t("Offer","Tawaran"),t("Five bags for RM25","Lima uncang pada harga RM25")],
    ["cta",t("Call to action","Seruan tindakan"),t("Choose your roast","Pilih tahap panggang anda")],
  ];
  return {
    title,
    body: `
<header>
  <div>
    <div class="kicker">Siar! / ${t("Copy desk","Meja kreatif")}</div>
    <h1>${title}</h1>
    <p>${t("Turn five prompts into a brief and three editable captions using local templates.","Bina ringkasan dan tiga kapsyen boleh sunting daripada lima input menggunakan templat tempatan.")}</p>
  </div>
  <svg viewBox="0 0 240 172" width="244" aria-hidden="true">
    <g transform="rotate(-14 120 80)" stroke="#21182f" stroke-linejoin="round" stroke-width="4">
      <path d="M44 86h25l18 58H60Z" fill="#deb4ff"/>
      <path d="M28 64H86V103H28Q8 84 28 64Z" fill="#ff775d"/>
      <path d="M78 64 162 20V150L78 103Z" fill="#ffadd4"/>
      <ellipse cx="162" cy="85" rx="19" ry="65" fill="#ff795c"/>
      <ellipse cx="161" cy="85" rx="9" ry="30" fill="#291834"/>
      <path d="M195 85h34m-38-22 25-18m-24 61 23 19" stroke="#e1ff60" stroke-width="8"/>
    </g>
    <path d="M45 13Q48 37 68 38Q46 40 45 63Q42 41 19 38Q42 35 45 13" fill="#edffa3"/>
  </svg>
</header>
<div class="desk">
<section class="box stack">
  <h2>01 / ${t("The idea","Idea")}</h2>
  ${fields.map(([id,label,value])=>`<label>${label}<input id="${id}" maxlength="105" value="${value}"></label>`).join("\n  ")}
  <label>${t("Tone","Nada")}<select id="tone"><option>${t("Friendly","Mesra")}</option><option>${t("Direct","Terus")}</option><option>${t("Playful","Ceria")}</option></select></label>
  <p id="problem" role="alert"></p>
  <button class="primary" id="build">${t("Build drafts","Bina draf")} ↗</button>
  <small class="muted">${t("Generating again replaces your edits.","Penjanaan semula menggantikan suntingan anda.")}</small>
</section>
<div class="stack">
  <section class="box stack summary">
    <div class="row between"><h2>02 / ${t("Creative brief","Ringkasan kempen")}</h2><button id="selectBrief">${t("Select text","Pilih teks")}</button></div>
    <textarea aria-label="${t("Creative brief","Ringkasan kempen")}" id="summary" rows="6"></textarea>
  </section>
  <section class="box stack copy">
    <div class="row between"><h2>03 / ${t("Channel copy","Kapsyen saluran")}</h2><button id="alternate">${t("Next variation","Variasi seterusnya")} ↻</button></div>
    <div class="row">${channels.map((name,i)=>`<button data-channel="${i}" aria-pressed="${i===0}">${name}</button>`).join("")}</div>
    <p class="muted" id="hint"></p>
    <textarea id="caption" aria-label="${t("Caption","Kapsyen")}" rows="6"></textarea>
    <div class="row between"><small id="length" aria-live="polite"></small><button class="primary" id="selectText">${t("Select caption","Pilih kapsyen")}</button></div>
  </section>
</div>
</div>`,
    css: `
:root{--ink:#23182e;--paper:#f3eefc;--line:#d4c8df;--muted:#615570;--card:#fff;--action:#5832bd;--radius:22px}
header{background:#402087;color:white;border-radius:24px;display:grid;grid-template-columns:1fr auto;align-items:center;padding:clamp(20px,4vw,46px);gap:10px;margin-bottom:22px}
header .kicker{color:#e0ff84}
header h1{font-weight:900;font-size:clamp(2.25rem,5.4vw,4.5rem);letter-spacing:-.065em;margin:10px 0}
header p{max-width:55ch;color:#eee8ff}
.desk{display:grid;grid-template-columns:1fr 1.6fr;gap:20px;align-items:start}
.summary{background:#e4ff91;border-color:#d6ef90}
.summary textarea{background:transparent;border:none;padding:0;line-height:1.6}
.summary button{border:0;border-radius:30px}
.copy{background:#fff9fd}
.copy button{border-radius:24px}
[data-channel][aria-pressed=true]{background:#21182f;color:white}
#alternate{background:#ffd5ec;border-color:#fabbdc}
#build{min-height:48px}
@media(max-width:770px){.desk{grid-template-columns:1fr}header svg{width:145px}}
@media(max-width:500px){header{grid-template-columns:1fr}header svg{width:115px;justify-self:end}button{font-size:.8rem;padding-inline:10px}}`,
    script: `
const fields = ["product","audience","benefit","offer","cta"];
const labels = ${JSON.stringify(fields.map(([,label])=>label))};
const hints = ${JSON.stringify(t(["Start with the offer or a benefit. Pair the caption with a close-up.","Open with a short hook. Show the product in use.","Keep it personal. Send only to people who asked for updates."], ["Mulakan dengan tawaran atau manfaat. Gunakan gambar jarak dekat.","Mulakan dengan ayat pancingan ringkas. Tunjukkan cara menggunakan produk.","Gunakan sapaan mesra. Hantar hanya kepada mereka yang meminta maklumat."]))};
const greetings = ${JSON.stringify(t(["Hello!", "In brief.", "Guess what?"],["Hai!", "Ringkasnya.", "Cuba teka!"]))};
let channel = 0;
let drafts = [];
let choice = [0,0,0];

function count() {
  $("length").textContent = (choice[channel]+1) + "/3  ·  " + Array.from($("caption").value).length + " ${t("characters","aksara")}";
}
function show(index) {
  channel = index;
  document.querySelectorAll("[data-channel]").forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.channel) === channel));
  $("hint").textContent = hints[channel];
  $("caption").value = drafts[channel][choice[channel]];
  count();
}
function generate() {
  const parts = fields.map(id => $(id).value.trim());
  if (parts.some(value => !value)) {
    $("problem").textContent = "${t("Complete all five fields first.","Lengkapkan kelima-lima medan dahulu.")}";
    return;
  }
  $("problem").textContent = "";
  const [product, audience, benefit, offer, action] = parts;
  const greeting = greetings[$("tone").selectedIndex];
  const target = "${t("For ","Untuk ")}" + audience;
  const line = "\\n";
  $("summary").value = parts.map((value,i) => labels[i] + " — " + value).join(line)
    + line + "${t("Tone","Nada")} — " + $("tone").value;
  const post = (...lines) => lines.join(line + line);
  const video = (...lines) => lines.join(line);
  drafts = [
    [
      post(greeting + " " + target + ".", product + " · " + benefit + ".", offer + ". " + action + "."),
      post(benefit + "!", greeting + " " + product + " · " + target + ".", offer, action + " →"),
      post(offer + " · " + product, target + ". " + benefit + ".", greeting + " " + action + "!")
    ],
    [
      video(greeting + " " + benefit + "?", product + " · " + offer, "→ " + action),
      video(target + "!", greeting + " " + product + " · " + benefit, action + " → " + offer),
      video(offer + "!", product + " · " + target, greeting + " " + action)
    ],
    [
      video(greeting + " " + target + ", " + product + ".", benefit + ". " + offer + ".", action + "."),
      video(greeting + " " + product + " — " + offer + ".", target + " · " + benefit + ".", action + "!"),
      video(greeting + " " + benefit + ".", product + " · " + target + ".", offer + ". " + action + ".")
    ]
  ];
  choice = [0,0,0];
  show(channel);
}
$("caption").oninput = () => {
  drafts[channel][choice[channel]] = $("caption").value;
  count();
};
document.querySelectorAll("[data-channel]").forEach(b => b.onclick = () => show(Number(b.dataset.channel)));
$("alternate").onclick = () => {
  choice[channel] = (choice[channel] + 1) % 3;
  show(channel);
};
$("selectBrief").onclick = () => $("summary").select();
$("selectText").onclick = () => $("caption").select();
$("build").onclick = generate;
generate();`,
  };
}
