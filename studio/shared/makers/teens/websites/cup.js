const teams = [
  ["Rimau", "#fc865e", "Kimi", "Zara", "M6 9L18 14L25 9H39L46 14L58 9L54 34L42 50L32 56L22 50L10 34ZM22 20L27 29L16 25ZM42 20L37 29L48 25ZM25 36L32 44L39 36Z"],
  ["Nuri", "#b79bf7", "Jing", "Iman", "M11 54L17 34L8 24L22 26Q25 4 42 9L58 23H44Q43 40 27 41L21 55ZM29 22H37V15H29Z"],
  ["Pari", "#6dd3ee", "Isa", "Nila", "M31 9L38 17L60 11L47 34L35 39L32 60L29 39L17 34L4 11L26 17ZM19 21L27 30L27 23ZM45 21L37 30L37 23Z"],
  ["Rusa", "#ffda58", "Dayang", "Ash", "M5 7L15 16L18 6L23 24H41L46 6L49 16L59 7L56 23L47 29L51 39L32 58L13 39L17 29L8 23ZM21 32L29 40L28 33ZM43 32L35 40L36 33Z"],
];
const badge = i => `<svg class="badge" viewBox="0 0 64 64" aria-hidden="true">
  <rect width="64" height="64" rx="20" fill="${teams[i][1]}"/>
  <path fill="#0a302b" fill-rule="evenodd" d="${teams[i][4]}"/>
</svg>`;
const shuttle = `<svg viewBox="0 0 544 323" aria-hidden="true">
  <defs>
    <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#bdfff1"/></pattern>
    <pattern id="net" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M0 0H19V19H0Z" fill="none" stroke="#224537" stroke-width="2"/></pattern>
  </defs>
  <path d="M29 320L244 24H525L581 350M211 333L359 25M177 116H567M85 243H595" stroke="#3a655a" stroke-width="2" fill="none"/>
  <ellipse cx="346" cy="166" rx="178" ry="143" transform="rotate(-22 346 166)" fill="url(#dots)" opacity=".63"/>
  <g transform="translate(375 90) rotate(31)">
    <path d="M-54 377V74H8V377" fill="#ad93fa" stroke="#0b3029" stroke-width="10"/>
    <ellipse rx="122" ry="166" fill="#caff66" stroke="#152c25" stroke-width="9"/>
    <ellipse rx="105" ry="147" fill="url(#net)" stroke="#152c25" stroke-width="6"/>
  </g>
  <g fill="#c1f962" stroke="#142e24" stroke-width="5">
    <path d="M75 276L270 198L302 223Z"/><path d="M40 244L222 188L230 200Z"/><path d="M151 293L301 232L291 248Z"/>
  </g>
  <g transform="translate(196 240) rotate(-35)" stroke="#142e24" stroke-linejoin="round">
    <path d="M0 -44L211 -106Q230 -83 219 -58Q244 -41 229 -23Q249 0 229 23Q244 41 219 58Q230 83 211 106L0 44Z" fill="#fff9d8" stroke-width="8"/>
    <path d="M0 -35L180 -71L221 -58M0 -14L184 -22L230 -23M0 14L184 22L230 23M0 35L180 71L221 58" fill="none" stroke-width="5"/>
    <path d="M36 -54L36 54L55 60L55 -60ZM128 -82L128 82L138 85L138 -85Z" fill="#b19af4" stroke-width="5"/>
    <path d="M-4 -47H14V47H-4A47 47 0 0 1 -4 -47Z" fill="#faf7da" stroke-width="8"/>
    <path d="M-5 -47H15V47H-5Z" fill="#ff7144" stroke-width="5"/>
    <path d="M-36 0Q-32 -19 -18 -24" stroke="#baa3f6" stroke-width="7" fill="none"/>
  </g>
  <path fill="#b596ff" d="M107 20Q107 73 155 73Q107 73 107 126Q107 73 59 73Q107 73 107 20M481 184Q481 217 507 217Q481 217 481 250Q481 217 455 217Q481 217 481 184"/>
</svg>`;
export function cup(t) {
  const stages = [t("Semi-final 1","Separuh akhir 1"),t("Semi-final 2","Separuh akhir 2"),t("Final","Akhir")];
  const profiles = [
    t("Front-court feints and quick finishes.","Gerak tipu di depan jaring dan penyudah pantas."),
    t("Long rallies and patient defence.","Rali panjang dan pertahanan yang sabar."),
    t("Cross-court drops and surprise returns.","Pukulan silang gelanggang dan balasan mengejut."),
    t("Fast drives and a strong backhand.","Pukulan deras dan kilas yang mantap."),
  ];
  const players = teams.map(([name,,first,second],i)=>`<div class="lineup">${badge(i)}<div><h3>${name}</h3><p>${first} + ${second}</p></div></div>`).join("");
  return {
    body: `<div class="stadium">
  <header class="wrap">
    <b class="brand"><i>///</i> ${t("Court","Gelanggang")} 15</b>
    <button id="roster">${t("Team guide","Kenali pasukan")} ↘</button>
  </header>
  <section class="hero wrap">
    <div>
      <p class="tag">${t("Badminton • Mixed doubles","Badminton • Beregu campuran")}</p>
      <h1>${t("House<br><em>shuttle cup</em>","Piala<br><em>antara rumah</em>")}</h1>
      <p>22 ${t("August","Ogos")} 2027 &nbsp; / &nbsp; Dewan Seri Jaya</p>
    </div>
    ${shuttle}
  </section>
</div>
<main class="wrap">
  <div class="row">
    <h2>${t("Match centre","Pusat perlawanan")}</h2>
    <button id="reset">↺ ${t("Reset draw","Set semula")}</button>
  </div>
  <div class="row confirm" id="confirm" hidden>
    <strong>${t("Restore the opening scores?","Pulihkan mata permulaan?")}</strong>
    <button id="yes">${t("Restore","Pulihkan")}</button>
    <button id="no">${t("Cancel","Batal")}</button>
  </div>
  <div class="matches">
    <div class="draw">
      ${stages.map((name,i)=>`<button class="fixture">
        <span class="stage">${name} <b>${["09:00","09:45","11:00"][i]}</b></span>
        <span class="names"></span><strong class="result"></strong>
      </button>`).join("")}
    </div>
    <section class="scoreboard">
      <div class="row"><b id="match" class="tag"></b><span id="progress"></span></div>
      <div id="sides">
        ${[0,1].map(()=>`<div class="side">${players}
          <strong class="score"></strong>
          <button class="rally">+1 ${t("point","mata")}</button>
        </div>`).join("")}
      </div>
      <div id="notice" role="status"></div>
      <div class="row board-tools"><button id="undo">↶ ${t("Undo point","Batal mata")}</button>
      <button id="next" hidden>${t("Next match","Perlawanan seterusnya")} ↗</button></div>
    </section>
  </div>
  <p class="rule">${t("House rules · First to 15 wins, even at 14–14. Add one point for each rally. Both winners advance to the final.","Peraturan sekolah · Pasukan pertama mencapai 15 mata menang, termasuk ketika seri 14–14. Tambah satu mata bagi setiap rali. Kedua-dua pemenang mara ke akhir.")}</p>
  <section id="teams">
    <h2>${t("Meet the pairs","Kenali beregu")}</h2>
    <div class="pairs">
      ${teams.map(([name,,first,second],i)=>`<article>${badge(i)}<h3>${name}</h3><b>${first} + ${second}</b><p>${profiles[i]}</p></article>`).join("")}
    </div>
  </section>
</main>`,
    css: `:root{--base:#0b3029;--lime:#cdff6c;--paper:#f7f7ec;--border:#d9ded0}
body{color:var(--base);background:var(--paper)}
.wrap{width:min(1120px,91%);margin:auto}
.stadium{color:#fffbee;background:var(--base);overflow:hidden}
header,.row,.stage,.lineup{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}
header{padding:19px 0;border-bottom:1px solid #fff3}
.brand{font-size:20px;font-weight:880;letter-spacing:-.05em}
.brand i{font:italic 900 24px Arial;color:var(--lime);margin-right:6px;letter-spacing:-.1em}
button{padding:8px 13px;min-height:39px;border-radius:7px;background:none;border:1px solid var(--border);font-size:14px;font-weight:740}
button:enabled:hover{box-shadow:0 0 0 2px #8063cc}
button:disabled{opacity:.45}
header button{border-color:#ffffff59}
.hero{display:grid;grid-template-columns:1.08fr 1fr;align-items:center;gap:12px}
.hero>div{padding:34px 0}
.hero svg{width:100%;align-self:end}
.tag,.stage{font:bold 12px/1.45 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.065em}
.tag{color:var(--lime)}
h1{font:italic 1000 clamp(35px,5.5vw,66px)/.94 "Arial Black",Arial,sans-serif;text-transform:uppercase;letter-spacing:-.068em;margin:15px 0 21px}
h1 em{color:var(--lime)}
main.wrap{padding-block:29px 60px}
h2{font-size:clamp(23px,3vw,31px);line-height:1.12;letter-spacing:-.055em}
.confirm{margin-top:15px;background:#ebdfff;padding:15px}
.matches{margin-top:17px;display:grid;grid-template-columns:1fr 2.1fr;gap:20px}
.draw{display:grid;gap:9px}
.fixture{display:grid;grid-template-columns:1fr auto;align-content:center;align-items:center;gap:7px;text-align:left;padding:17px;background:#fff}
.stage{grid-column:1/-1;color:#495b50}
.fixture[aria-pressed=true]{background:var(--lime);border-color:var(--base)}
.names{font-size:16px}
.result{font:800 16px monospace}
.scoreboard{border-radius:13px;color:white;background:var(--base);padding:clamp(16px,2.2vw,28px);display:flex;flex-direction:column;justify-content:space-between}
#progress,.board-tools button{font-size:13px}
#sides{display:grid;grid-template-columns:1fr 1fr;margin-block:14px}
.side{text-align:center;padding:0 8px}
.side+.side{border-left:1px dashed #ffffff54}
.lineup{justify-content:center;text-align:left;gap:10px}
.badge{width:46px;flex-shrink:0}
.lineup p{font-size:13px;color:#c5dad3}
h3{font-size:20px;line-height:1.1;letter-spacing:-.03em}
.score{display:block;font:bold clamp(56px,8vw,92px)/1 Arial,sans-serif;color:var(--lime);font-variant-numeric:tabular-nums;margin:8px 0}
.rally{width:min(100%,145px);background:#f6f9ec;color:var(--base);border:0}
#notice{font-weight:700;color:#f0e5ff;text-align:center}
#notice:not(:empty){padding:15px 0}
.board-tools{padding-top:12px;border-top:1px solid #ffffff38}
.board-tools button{color:var(--lime);border:0;padding-inline:2px}
#next{background:var(--lime);color:var(--base);padding-inline:12px}
.rule{font-size:14px;margin:14px 0 32px;max-width:87ch;color:#496059}
.pairs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:18px}
article{padding:20px;border:1px solid var(--border);border-radius:14px;background:white}
article h3{margin:18px 0 4px}
article p{color:#52655d;margin-top:10px;font-size:14px}
@media(max-width:820px){
  .matches{grid-template-columns:1fr;gap:12px}
  .draw{grid-template-columns:repeat(3,1fr)}
  .fixture{padding:10px;grid-template-columns:1fr}
  .stage{font-size:11px;gap:4px}
  .pairs{grid-template-columns:repeat(2,1fr)}
  .hero>div{padding-block:24px}
}
@media(max-width:600px){
  header{gap:6px}
  .brand{font-size:16px}
  header button{font-size:12px;padding:7px}
  .hero{grid-template-columns:1fr;gap:0}
  .hero>div{padding-bottom:0}
  .hero svg{width:70%;justify-self:end;margin-top:-10px}
  h1{font-size:9.4vw;margin:10px 0}
  .draw{gap:5px}
  .fixture{padding:8px;align-content:start}
  .names,.result{font-size:13px}
  .stage{font-size:10px}
  .lineup{flex-direction:column;text-align:center}
  .side{display:grid;justify-items:center;grid-template-rows:1fr auto auto}
  .pairs{gap:7px}
  article{padding:12px}
}
@media(max-width:360px){.pairs{grid-template-columns:1fr}.fixture .stage b{display:none}}`,
    script: `const names = ${JSON.stringify(teams.map(team=>team[0]))};
const stages = ${JSON.stringify(stages)};
const get = key => document.getElementById(key);
const fixtures = [...document.querySelectorAll(".fixture")];
const sides = [...document.querySelectorAll(".side")];
const points = [...document.querySelectorAll(".rally")];
const initial = () => [[13,12],[14,14],[0,0]];
let scores = initial(), current = 0;
const historyStack = [];

function winner(i) {
  const side = scores[i].indexOf(15);
  return side < 0 ? null : teamsIn(i)[side];
}
function teamsIn(i) {
  return i === 2 ? [winner(0),winner(1)] : [2*i,2*i+1];
}
function render(){
  fixtures.forEach((button,i)=>{
    const pair=teamsIn(i);
    button.setAttribute("aria-pressed", i===current);
    button.querySelector(".names").textContent=pair.map(n=>names[n] || "—").join(" × ");
    button.querySelector(".result").textContent=pair.includes(null)?"":scores[i].join("–");
  });
  const pair=teamsIn(current), victor=winner(current);
  const ready=!pair.includes(null);
  get("match").textContent=stages[current];
  get("progress").textContent=!ready?"${t("Pending","Menunggu")}":victor!==null?"${t("Full time","Tamat")}":"${t("First to 15","Sasaran 15")}";
  get("sides").hidden=!ready;
  sides.forEach((side,i)=>{
    side.querySelectorAll(".lineup").forEach((el,n)=>el.hidden=n!==pair[i]);
    side.querySelector(".score").textContent=scores[current][i];
    points[i].disabled=!ready || victor!==null;
    points[i].setAttribute("aria-label","+1 "+(names[pair[i]]||""));
  });
  get("notice").textContent=!ready?"${t("Finish both semi-finals to reveal the finalists.","Lengkapkan kedua-dua separuh akhir untuk melihat finalis.")}":
    victor===null?"":current===2?"★ ${t("Cup champions","Juara piala")} · "+names[victor]:names[victor]+" ${t("advance to the final!","mara ke akhir!")}";
  get("next").hidden=ready && (victor===null || current===2);
  get("undo").disabled=historyStack.length===0;
}
function select(i){
  current=i;
  get("confirm").hidden=true;
  render();
}
fixtures.forEach((btn,i)=>btn.onclick=()=>select(i));
points.forEach((btn,side)=>btn.onclick=()=>{
  if(teamsIn(current).includes(null)||winner(current)!==null)return;
  historyStack.push({game:current,side});
  scores[current][side]++;
  render();
});
get("undo").onclick=()=>{
  const last=historyStack.pop();
  if(last){scores[last.game][last.side]--;select(last.game)}
};
get("next").onclick=()=>select([0,1,2].find(i=>winner(i)===null)??2);
get("reset").onclick=()=>get("confirm").hidden=false;
get("no").onclick=()=>get("confirm").hidden=true;
get("yes").onclick=()=>{scores=initial();historyStack.length=0;select(0)};
get("roster").onclick=()=>get("teams").scrollIntoView({block:"start"});
render();`,
  };
}
