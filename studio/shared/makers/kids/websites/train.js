export default function train(t) {
  const name=t("Island Rail Club","Kelab Rel Pulau");
  const stops=[
    [t("Pearl Pier","Jeti Mutiara"),106,274,0],
    [t("Fern Hill","Bukit Paku"),239,161,9],
    [t("Mango Town","Pekan Mangga"),383,256,22],
    [t("Cloud Peak","Puncak Awan"),538,135,37],
    [t("Coral Bay","Teluk Karang"),690,254,48]
  ];
  const options=stops.map(([label],i)=>`<option value="${i}">${i+1} · ${label}</option>`).join("");
  const rails=stops.slice(1).map(([,x,y],i)=>{
    const [,a,b]=stops[i];
    return `<path class="track" d="M${a} ${b} C${a+65} ${b} ${x-65} ${y} ${x} ${y}"/>`;
  }).join("");
  const palm=`<path d="M0 0q16-28 9-62" stroke="#99553d" stroke-width="9" fill="none"/>
    <path d="M9-61Q-26-79-30-40Q-11-52 7-52Q-11-42 0-20Q14-34 13-52Q42-45 43-26Q59-60 18-62Q39-74 50-61Q38-92 11-69Q-8-101-24-74Q-3-77 9-61Z" fill="#127969"/>`;
  const body=`<header>
    <svg viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r="42" fill="#18375b"/>
      <path d="M28 57L17 73M56 57L67 73M22 66H62" fill="none" stroke="#ffc950" stroke-width="5"/>
      <rect x="17" y="13" width="50" height="46" rx="12" fill="#ffbd3f"/>
      <path d="M22 23h17v15H22zM45 23h17v15H45Z" fill="#18375b"/>
      <circle cx="30" cy="48" r="5" fill="#fff8e5"/><circle cx="54" cy="48" r="5" fill="#fff8e5"/>
    </svg>
    <div><h1>${name}</h1>
    <p>${t("Plan a pretend rail trip. Collect a stamp at every destination!","Rancang perjalanan kereta api rekaan. Kumpul cap di setiap destinasi!")}</p></div>
  </header>
  <div class="layout">
    <section class="atlas">
      <div class="key"><b>${t("Island line","Laluan pulau")}</b><span>${t("Tap a stop to choose where to go.","Tekan stesen untuk memilih destinasi.")}</span></div>
      <div id="map">
        <svg viewBox="0 0 800 420" aria-hidden="true">
          <g fill="none" stroke="#eafffa" stroke-width="4" stroke-linecap="round">
            ${[[27,83],[64,58],[83,389],[192,367],[625,379],[717,146],[715,396],[356,48]].map(([x,y])=>`<path d="M${x} ${y}q12 10 24 0q12 10 24 0"/>`).join("")}
          </g>
          <path id="island" d="M47 232Q80 121 186 116C227 15 315 67 354 117Q415 148 460 92C519-13 686 42 661 154Q759 182 747 266T619 337Q535 408 448 368Q374 411 312 346C238 286 170 374 75 334Q16 307 47 232Z" fill="#addd83" stroke="#ffdf8a" stroke-width="18"/>
          <path d="M112 198l62-91 47 90ZM430 191L519 41l61 135ZM498 164l59-99 61 106" fill="#5caf82"/>
          <path d="M149 144l25-37 22 35-21-9-9 8Zm341-53 29-50 21 47-20-13-12 10Zm52 1 15-27 23 41Z" fill="#fffced"/>
          <path d="M296 109Q344 69 404 151L380 181 337 161Z" fill="#78be70"/>
          ${[[85,223,.85],[199,308,.63],[280,281,.7],[638,221,.9],[570,334,.77],[517,289,.48],[473,300,.65]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) scale(${r})">${palm}</g>`).join("")}
          <g transform="translate(326 182)">
            <path d="M0 53V18H81V53Z" fill="#fff2d8"/><path d="M-6 22L12 0H69L87 22Z" fill="#d35036"/>
            <path d="M12 29h13v14H12zm22 0h13v24H34zm22 0h13v14H56z" fill="#244666"/>
          </g>
          <g transform="translate(66 85)">
            <path fill="#fff" d="M31 0V52H0Zm6 12 22 40H37Z"/><path d="M-6 57h75L53 73H7Z" fill="#e55838"/>
          </g>
          <g transform="translate(723 59)">
            <circle r="35" fill="#e5fbf5" stroke="#227d90" stroke-width="2"/>
            <path d="M0-28L10 8 0 0-10 8Z" fill="#ef532c"/><path d="M0 29L10-8 0 0-10-8Z" fill="#18375b"/>
          </g>
          <g stroke-linecap="round" stroke-width="15" stroke="#264260" fill="none">${rails}</g>
          <g stroke-width="7" stroke="#fff6d3" stroke-dasharray="5 6" fill="none">${rails.replaceAll("track","sleepers")}</g>
          <g id="engine" transform="translate(106 274)">
            <g transform="translate(-31 -57)" stroke="#142e4a" stroke-width="3">
              <path d="M4 10Q4 5 10 5H36V16H48Q61 16 61 42H4Z" fill="#f45739"/>
              <rect x="10" y="11" width="17" height="14" rx="2" fill="#fff"/>
              <path d="M45 16V4h9v12M3 5h36" fill="#ffbf45" stroke-linecap="round"/>
              <circle cx="17" cy="42" r="8" fill="#ffdd61"/><circle cx="47" cy="42" r="8" fill="#ffdd61"/>
            </g>
          </g>
        </svg>
        ${stops.map(([label,x,y],i)=>`<button class="stop" data-stop="${i}" style="left:${x/8}%;top:${y/4.2}%" aria-label="${label}">${i+1}<span>${label}</span></button>`).join("")}
      </div>
      <div class="stamps">
        <h2>${t("Travel stamps","Cap perjalanan")} <output id="score"></output></h2>
        <div>${stops.map(([label],i)=>`<span><b>${i+1}</b>${label}</span>`).join("")}</div>
      </div>
    </section>
    <aside>
      <div class="plan">
        <h2>${t("Plan a ride","Rancang perjalanan")}</h2>
        <div class="route">
          <label>${t("From","Dari")}<select id="from">${options}</select></label>
          <button id="reverse" aria-label="${t("Swap stations","Tukar arah")}" title="${t("Swap stations","Tukar arah")}">⇅</button>
          <label>${t("To","Ke")}<select id="to">${options}</select></label>
        </div>
        <label>${t("Departure time","Masa bertolak")}
          <select id="time"><option>08:00</option><option>10:15</option><option>12:30</option><option>15:00</option><option>17:20</option></select>
        </label>
      </div>
      <section id="ticket">
        <div class="strip">${t("Explorer pass","Pas peneroka")} <b id="number"></b></div>
        <h3 id="journey"></h3>
        <div class="stats">
          <span>${t("Duration","Tempoh")}<b id="duration"></b></span>
          <span>${t("Arrival","Tiba")}<b id="arrival"></b></span>
        </div>
        <details><summary>${t("Stop times","Jadual hentian")}</summary><ol id="schedule"></ol></details>
        <p id="status" role="status"></p>
        <button id="depart">${t("All aboard!","Jom naik!")} →</button>
        <button id="arrive" hidden>${t("Skip to arrival","Terus ke destinasi")} →</button>
      </section>
    </aside>
  </div>`;
  const css=`body{background:#f0f6f7;color:#15314d}
header,.key,.stats,.strip,.stamps h2{display:flex;align-items:center;gap:15px}
header{margin-bottom:24px}
header svg{flex-shrink:0;width:clamp(48px,8vw,78px)}
h1{font-weight:910;line-height:1.04;font-size:clamp(1.85rem,4.5vw,3.3rem);letter-spacing:-.058em}
header p{margin-top:6px;color:#445d70}
.layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(295px,.5fr);gap:20px;align-items:start}
.atlas{background:#70d7df;border-radius:22px;box-shadow:0 5px #bcd5d5;overflow:hidden}
.key{padding:16px 20px 4px;justify-content:space-between;font-size:.89rem;flex-wrap:wrap;gap:4px}
.key b{background:#fffcda;border-radius:40px;padding:6px 13px}
#map{position:relative}
#map svg{width:100%}
.track.chosen{stroke:#d8422d}
.stop{transform:translate(-50%,-50%);position:absolute;background:#fff9ed;color:#203955;border:3px solid #18375b;border-radius:50%;width:clamp(27px,4vw,36px);min-height:0;aspect-ratio:1;padding:0;display:grid;place-content:center;font-weight:900}
.stop span{position:absolute;left:50%;top:114%;transform:translateX(-50%);padding:3px 8px;border-radius:7px;font-size:.76rem;background:#fffdf4;white-space:nowrap;box-shadow:0 2px #20495733}
.stop.start{background:#ffc146}
.stop[aria-pressed=true],.stop[aria-pressed=true] span{background:#173452;color:white}
.stop:disabled{opacity:1}
#engine{pointer-events:none}
.stamps{background:#fff;padding:18px}
.stamps h2,.strip,.stats{justify-content:space-between}
h2{font-size:1.2rem;letter-spacing:-.035em}
.stamps div{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:14px}
.stamps span{text-align:center;font-size:.8rem;font-weight:750}
.stamps b{display:grid;place-items:center;margin:0 auto 8px;border:2px dashed #71909f;border-radius:50%;width:43px;height:43px;color:#53738a}
.stamps .visited b{background:#ebfbe8;color:#08653e;border:4px double;transform:rotate(-12deg);font-size:1.25rem}
.plan{background:white;border-radius:19px;padding:18px;box-shadow:0 4px #d9e5e8}
label{font-size:.86rem;font-weight:750;display:grid;gap:4px;margin-top:11px}
select{padding:10px 6px;background:#f1f6fa;border-radius:8px;border:1px solid #c4d7de;min-height:44px;width:100%}
.route{position:relative;padding-right:49px}
#reverse{position:absolute;right:0;top:43%;width:42px;padding:0;font-size:1.4rem;background:#dce8f6}
#ticket{margin-top:17px;background:#fff6d7;border-radius:16px;box-shadow:0 4px #ecd7a3;overflow:hidden}
.strip{background:#ffc649;padding:10px 18px;text-transform:uppercase;letter-spacing:.12em;font-size:.75rem;font-weight:850;border-bottom:2px dashed #997239}
#journey,.stats,details,#status{margin:12px 18px}
#journey{font-size:1.07rem;letter-spacing:-.025em}
.stats span{font-size:.86rem}
.stats b{display:block;font-weight:870;font-size:1.44rem;line-height:1.1}
details{font-size:.89rem}
summary{cursor:pointer;text-decoration:underline;text-underline-offset:3px}
ol{padding-left:17px}
#status{color:#0d5d48;font-size:.93rem;font-weight:790}
#depart,#arrive{background:#173452;color:white;min-height:48px;width:calc(100% - 36px);margin:0 18px 18px}
@media(max-width:850px){.layout{grid-template-columns:minmax(0,1fr)}aside{display:grid;grid-template-columns:repeat(2,1fr);align-items:start;gap:15px}#ticket{margin-top:0}}
@media(max-width:620px){aside{grid-template-columns:1fr}.stop span{display:none}.stamps{padding:13px 9px}.stamps span{font-size:.71rem}.stamps b{width:34px;height:34px}.key{padding:12px;font-size:.82rem}header{align-items:flex-start;gap:9px}header p{font-size:.89rem}h2{font-size:1.06rem}}
@media(max-width:400px){header svg{display:none}.stamps div{grid-template-columns:repeat(3,1fr)}}`;
  const script=`// Each stop has a name, map position and minutes from the first station.
const stops = ${JSON.stringify(stops)};
const tracks = all(".track");
const buttons = all(".stop");
const stamps = new Set();
const clock = mins => String(Math.floor(mins / 60)).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0");
let from, to, animation;
$("to").value = "4";
function engine(x, y) {
  $("engine").setAttribute("transform","translate(" + x + " " + y + ") scale(" + (from < to ? 1 : -1) + " 1)");
}
function update() {
  from = Number($("from").value);
  to = Number($("to").value);
  const [hours,minutes] = $("time").value.split(":").map(Number);
  const departure = hours*60 + minutes;
  const elapsed = index => Math.abs(stops[index][3] - stops[from][3]);
  const valid = from !== to;
  $("number").textContent = "IR " + (from+1) + "–" + (to+1);
  $("journey").textContent = stops[from][0] + " → " + stops[to][0];
  $("duration").textContent = elapsed(to) + " min";
  $("arrival").textContent = clock(departure + elapsed(to));
  $("depart").disabled = !valid;
  $("status").textContent = valid ? "" : "${t("Choose two different stations.","Pilih dua stesen berlainan.")}";
  $("score").textContent = stamps.size + " / " + stops.length;
  $("schedule").replaceChildren();
  const direction = Math.sign(to-from);
  for(let step=0; step<=Math.abs(to-from); step++){
    const i = from + step*direction;
    const item = document.createElement("li");
    item.textContent = clock(departure+elapsed(i)) + " · " + stops[i][0];
    $("schedule").append(item);
  }
  buttons.forEach((button,i)=>{
    button.classList.toggle("start",i===from);
    button.setAttribute("aria-pressed",i===to);
  });
  tracks.forEach((track,i)=>track.classList.toggle("chosen",i>=Math.min(from,to) && i<Math.max(from,to)));
  engine(stops[from][1],stops[from][2]);
}
function lock(running) {
  [...buttons,$("reverse"),$("from"),$("to"),$("time")].forEach(control=>control.disabled=running);
  $("depart").hidden=running;
  $("arrive").hidden=!running;
}
function arrive() {
  cancelAnimationFrame(animation);
  lock(false);
  engine(stops[to][1],stops[to][2]);
  stamps.add(to);
  const stamp=all(".stamps span")[to];
  stamp.classList.add("visited");
  stamp.querySelector("b").textContent="✓";
  $("score").textContent=stamps.size+" / "+stops.length;
  $("status").textContent=stamps.size===stops.length ? "${t("Five stamps! You explored the whole island.","Lima cap! Kamu sudah menjelajah seluruh pulau.")}" : "✓ ${t("Arrived at","Tiba di")} " + stops[to][0] + " · " + $("arrival").textContent;
}
buttons.forEach((button,i)=>button.onclick=()=>{
  $("to").value=String(i);
  update();
});
$("from").onchange=$("to").onchange=$("time").onchange=update;
$("reverse").onclick=()=>{
  $("from").value=String(to);
  $("to").value=String(from);
  update();
};
$("arrive").onclick=arrive;
$("depart").onclick=()=>{
  update();
  if(from===to)return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){arrive();return;}
  lock(true);
  $("status").textContent="${t("On the way to","Dalam perjalanan ke")} " + stops[to][0];
  const start=performance.now();
  const direction=Math.sign(to-from);
  function travel(now) {
    const step=Math.max(0,(now-start)/1050);
    if(step>=Math.abs(to-from)){arrive();return;}
    const index=from+direction*Math.floor(step);
    const track=tracks[direction>0 ? index : index-1];
    const position=step%1;
    const point=track.getPointAtLength(track.getTotalLength()*(direction>0 ? position : 1-position));
    engine(point.x,point.y);
    animation=requestAnimationFrame(travel);
  }
  animation=requestAnimationFrame(travel);
};
update();`;
  return {body,css,script};
}
