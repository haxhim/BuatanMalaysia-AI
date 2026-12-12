// The layered river valley is authored in a 720 × 320 coordinate system.
// Movement is calculated in those same coordinates at any display size.
function valley(sunset = false) {
  return `<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop id="zenith" stop-color="${sunset ? "#8465c4" : "#6ed7ff"}"/><stop offset="1" stop-color="${sunset ? "#ffad79" : "#eaffd4"}"/></linearGradient>
</defs>
<rect width="720" height="320" fill="url(#sky)"/>
<g id="sun" transform="translate(545 84)">
  <circle r="61" fill="#ffeda2" opacity=".32"/><circle r="45" fill="#ffdf69"/><circle r="36" fill="#fff5b7"/>
</g>
<g fill="#fff" opacity=".86" id="clouds">
  <path d="M35 86q2-16 25-16a25 25 0 0 1 48 0q29-5 33 16Zm244-23q2-11 18-11a16 16 0 0 1 30 0q19-5 27 11ZM578 137q3-16 22-16a26 26 0 0 1 47-7q30 3 34 23Z"/>
</g>
<path d="M0 196Q82 135 145 169T275 158Q375 95 480 180T720 121V320H0Z" fill="#729fab"/>
<path d="M0 170Q111 143 241 205Q288 224 411 186T593 189Q660 207 720 160V320H0Z" fill="#33877c"/>
<path d="M0 203Q170 174 367 211T720 191V320H0Z" fill="#98c955"/>
<path d="M0 224Q280 184 720 226V320H0Z" fill="#d8dd68"/>
<g transform="translate(98 184)" stroke="#2d3340" stroke-width="3" stroke-linejoin="round">
  <path d="M6 4v28m56-29v29m26-28v28" fill="none"/>
  <path d="M0 18v-32h95v32Z" fill="#ffe69f"/>
  <path d="M0 18v-32l26-23 27 23v32Z" fill="#f6bf71"/>
  <path d="M-9-10 25-42h52l28 32H53L25-35 1-10Z" fill="#cb5543"/>
  <path d="M16 17V-4h14v21m37-21h15V7H67Z" fill="#784447"/>
</g>
<g fill="#115f55">
  <path d="M56 215q23-40 14-84l5-1q12 51-4 82ZM636 218q-4-30 18-60l6 2q-19 28-12 59Z"/>
  <path d="M73 133q-23-40-50-4 23-4 41 6-35-6-42 31 27-18 45-27-24 20-12 41l18-42q25 5 36 28 3-24-27-33 21-17 43-10-27-25-49 4-2-34-32-34 19 9 29 40Z"/>
  <path d="M656 161q-8-33-42-20l33 20q-32-12-43 18l48-14 17 36q5-24-7-37 26 6 36 18-3-26-33-24 9-20 31-17-31-15-40 20Z"/>
</g>`;
}

export function game(t) {
  return {
    title: t("Star Chaser Kite", "Wau Kejar Bintang"),
    label: t("Kedah · Sky games", "Kedah · Permainan langit"),
    intro: t("Catch seven stars in 45 seconds. Tap the sky or steer your kite with the arrow keys.", "Kutip tujuh bintang dalam 45 saat. Sentuh langit atau gunakan kekunci anak panah untuk mengawal wau."),
    body: `  <section class="stack">
    <div class="bar split">
      <strong id="score" role="status">★ 0 / 7</strong>
      <strong id="clock">45 s</strong>
      <button id="play" class="primary">${t("Fly", "Terbang")} ▶</button>
      <button id="reset">${t("Reset", "Set semula")}</button>
    </div>
    <div class="field">
      <svg viewBox="0 0 720 320" tabindex="0" role="img" aria-label="${t("Kite over rice paddies", "Wau di atas sawah padi")}" id="skyfield">
        ${valley()}
        <path d="M0 269Q190 211 396 250T720 237V320H0Z" fill="#68ac57"/>
        <path d="M0 292Q216 233 433 278T720 253V320H0Z" fill="#398662"/>
        <path d="M0 300q270-72 510 20m9 0q125-20 201-55M92 320l38-33m59 33 40-49" fill="none" stroke="#8bc957" stroke-width="4"/>
        <path id="line" d="M360 320Q348 200 218 125" fill="none" stroke="#fff" stroke-width="2"/>
        <g id="star" transform="translate(534 141)">
          <circle r="31" fill="#fff8a6" opacity=".6"/>
          <path d="M0-26 7-9 25-8 12 4 16 22 0 12-16 22-12 4-25-8-7-9Z" fill="#ffce20" stroke="#663721" stroke-width="3" stroke-linejoin="round"/>
          <path d="M-5-4v4M5-4v4" stroke="#533027" stroke-width="3.5" stroke-linecap="round"/>
        </g>
        <g id="kite" transform="translate(218 125)" stroke="#322753" stroke-width="2.5" stroke-linejoin="round">
          <path fill="#f64c53" d="M-36 7Q0 30 36 7Q30 35 0 42Q-30 35-36 7Z"/>
          <path fill="#ffb722" d="M-56-7Q0-65 56-7Q39 12 0 4Q-36 13-56-7Z"/>
          <path fill="#674cd9" d="M0-43Q20-16 7 11L15 27 0 38-15 27-7 11Q-20-16 0-43Z"/>
          <path d="M-39-7l10-10 10 10-10 7Zm58 0 10-10 10 10-10 7Z" fill="#fff1a9"/>
          <circle cy="-7" r="14" fill="#ff615d"/><path d="M0-17 8-7 0 3-8-7Z" fill="#fffbd7"/>
          <path d="M-56-6v20m112-20v20M0 42v16" fill="none"/>
          <path fill="#ff475a" d="M-56 8l5 17-13-1ZM56 8l7 16-13 1ZM0 52l7 16h-14Z"/>
        </g>
      </svg>
      <p id="result" role="status" hidden></p>
    </div>
    <div class="bar pad">
${[["Left","Kiri","←"],["Up","Atas","↑"],["Down","Bawah","↓"],["Right","Kanan","→"]].map(([en,ms,arrow]) => `      <button data-key="Arrow${en}" aria-label="${t(en,ms)}">${arrow}</button>`).join("\n")}
    </div>
  </section>`,
    css: `
.field { position: relative; }
#skyfield { border: 3px solid var(--ink); border-radius: 22px; box-shadow: 0 5px var(--ink); touch-action: none; cursor: crosshair; }
#score { color: var(--accent); font-size: 1.3rem; }
#clock { font-variant-numeric: tabular-nums; }
#result { position: absolute; inset: 50% auto auto 50%; transform: translate(-50%,-50%); width: max-content; max-width: 88%; text-align: center; font-weight: 800; border: 2px solid var(--ink); border-radius: 18px; background: white; padding: 14px 22px; pointer-events: none; }
.pad { justify-content: center; margin-top: 5px; }
.pad button { width: clamp(52px, 14vw, 78px); font-size: 1.45rem; }
`,
    script: `
const field = one("#skyfield");
const play = one("#play");
const result = one("#result");
const targets = [[534,141],[98,72],[608,220],[330,70],[100,201],[595,68],[344,170]];
const arrows = { ArrowLeft: [-1,0], ArrowUp: [0,-1], ArrowDown: [0,1], ArrowRight: [1,0] };
let x, y, goalX, goalY, vx, vy, score, seconds, running, ended, last, frame;

function place() {
  one("#kite").setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + vx/28 + ")");
  one("#line").setAttribute("d", "M360 320 Q" + (x+44) + " " + (y+116) + " " + x + " " + y);
}
function counter() {
  one("#score").textContent = "★ " + score + " / " + targets.length;
  one("#clock").textContent = Math.ceil(seconds) + " s";
  if (score < targets.length) one("#star").setAttribute("transform", "translate(" + targets[score].join(" ") + ")");
}
function resetGame() {
  cancelAnimationFrame(frame);
  x = goalX = 218; y = goalY = 125; vx = vy = score = 0;
  seconds = 45; ended = running = false;
  result.hidden = true;
  one("#star").removeAttribute("display");
  play.textContent = "${t("Fly", "Terbang")} ▶";
  place();
  counter();
}
function stopGame(message, finished) {
  cancelAnimationFrame(frame);
  running = false;
  ended = finished;
  result.textContent = message;
  result.hidden = false;
  play.textContent = ended ? "${t("Play again", "Main lagi")}" : "${t("Resume", "Sambung")} ▶";
}
function step(now) {
  const elapsed = Math.max(0, (now - last) / 1000);
  last = now;
  const dt = Math.min(elapsed, 0.04);
  seconds = Math.max(0, seconds - elapsed);
  counter();
  if (!seconds) return stopGame("${t("Time’s up! Stars collected", "Masa tamat! Bintang dikutip")} " + score, true);
  vx += ((goalX - x) * 78 - vx * 17) * dt;
  vy += ((goalY - y) * 78 - vy * 17) * dt;
  x += vx * dt;
  y += vy * dt;
  place();
  const [sx, sy] = targets[score];
  if (Math.hypot(x - sx, y - sy) < 39) {
    score++;
    counter();
    if (score === targets.length) {
      one("#star").setAttribute("display", "none");
      return stopGame("${t("You caught every star!", "Semua bintang berjaya dikutip!")} ★", true);
    }
  }
  frame = requestAnimationFrame(step);
}
function fly() {
  if (ended) resetGame();
  result.hidden = true;
  running = true;
  play.textContent = "${t("Pause", "Jeda")}";
  last = performance.now();
  frame = requestAnimationFrame(step);
}
function steer(nextX, nextY) {
  if (ended) return;
  if (!running) fly();
  goalX = Math.max(55, Math.min(665, nextX));
  goalY = Math.max(45, Math.min(251, nextY));
}
function move(key) {
  const [dx,dy] = arrows[key];
  steer(goalX + dx*45, goalY + dy*39);
}
field.onpointerdown = event => {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(field.getScreenCTM().inverse());
  steer(point.x, point.y);
};
document.onkeydown = event => {
  if (Object.hasOwn(arrows, event.key)) {
    event.preventDefault();
    move(event.key);
  }
};
for (const button of all("[data-key]")) button.onclick = () => move(button.dataset.key);
play.onclick = () => running ? stopGame("${t("Paused", "Dijeda")}", false) : fly();
one("#reset").onclick = resetGame;
document.onvisibilitychange = () => { if (running && document.hidden) play.click(); };
resetGame();
`,
  };
}

function picture(i) {
  return `<svg viewBox="0 0 240 190" aria-hidden="true">
  <rect class="backdrop" width="240" height="190"/>
  <circle cx="174" cy="77" r="29" fill="#fff4ac" opacity=".38"/>
  <path d="M0 21q42 13 39 98l19 48H0ZM240 12q-34 52-24 123l-30 38h54Z" fill="#234a50"/>
  <path d="M0 28q42-3 59 39-33-2-59-39m240 39q-45 0-44 28 27-3 44-28" fill="#258574"/>
  <path d="M0 144q135-29 240 6v40H0Z" fill="#6db748"/>
  <ellipse cx="99" cy="167" rx="74" ry="10" fill="#317958"/>
  <g transform="translate(${i===1 ? 13 : 0} ${i===2 ? -6 : 0})" fill="#282544" stroke="#282544" stroke-width="4" stroke-linejoin="round">
    <path d="M40 166V114Q43 75 80 76T122 111V166H103V144H65V166Z"/>
    <path d="M60 82Q86 62 112 84L94 140H68Z" fill="#fffefa"/>
    <g transform="rotate(${[0,-9,-19][i]} 130 105)">
      <ellipse cx="103" cy="73" rx="10" ry="15" fill="#ffe8d2"/>
      <ellipse cx="137" cy="66" rx="10" ry="13" fill="#ffe8d2"/>
      <path d="M94 104Q93 72 119 72Q143 63 162 96Q168 116 182 123Q184 140 156 133L141 126Q104 151 94 104Z"/>
      <circle cx="137" cy="98" r="7" fill="white"/>
      <circle cx="139" cy="97" r="2"/>
      <ellipse cx="124" cy="111" rx="9" ry="5" stroke="none" fill="#ff947d"/>
    </g>
  </g>
  <g transform="translate(${[182,193,168][i]} ${[77,99,63][i]})" stroke="#252541" stroke-width="2.5">
    <circle r="25" fill="#ffdc23" opacity=".48" stroke="none"/>
    <ellipse cx="-13" cy="-9" rx="12" ry="6" fill="white" transform="rotate(20)"/>
    <ellipse cx="13" cy="-9" rx="12" ry="6" fill="white" transform="rotate(-20)"/>
    <circle r="12" fill="#ffdf43"/><path d="M-4-4v4m7-4v4m-6 4q3 4 6 0" fill="none"/>
  </g>
</svg>`;
}

export function cartoon(t) {
  const lines = [
    t("Who switched the stars on?", "Siapa pasang lampu bintang?"),
    t("It’s my tiny lantern!", "Ini tanglung kecil saya!"),
    t("Let’s light the way home!", "Jom suluh jalan pulang!"),
  ];
  return {
    title: t("Tapir and Twinkle", "Si Tapir dan Kelip"),
    label: t("Forest comic · Three panels", "Komik rimba · Tiga panel"),
    intro: t("Pick a panel and write your own ending for these two forest friends.", "Pilih panel dan reka sendiri pengakhiran cerita dua sahabat rimba ini."),
    body: `  <div class="strip">
${lines.map((line,i) => `    <button class="frame" aria-pressed="${i===0}" data-colour="${i}" data-speaker="${i%2}">
      <span class="bubble">${line}</span>
      ${picture(i)}
    </button>`).join("\n")}
  </div>
  <section class="panel stack">
    <div class="bar split">
      <h2 id="panel">${t("Panel", "Panel")} 1</h2>
      <button id="next">${t("Next panel", "Panel seterusnya")} →</button>
    </div>
    <label>${t("Speech bubble", "Dialog")}<input id="speech" maxlength="65" value="${lines[0]}"></label>
    <div class="grid">
      <label>${t("Speaker", "Watak")}<select id="speaker"><option>Tapir</option><option>${t("Twinkle", "Kelip")}</option></select></label>
      <label>${t("Sky", "Langit")}<select id="colour"><option>${t("Afternoon", "Petang")}</option><option>${t("Sunset", "Senja")}</option><option>${t("Night", "Malam")}</option></select></label>
    </div>
  </section>`,
    css: `
.strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 10px 0 22px; }
.frame, .frame[aria-pressed] { display: flex; flex-direction: column; padding: 0; justify-content: space-between; background: var(--sky); color: var(--ink); border: 3px solid var(--ink); border-radius: 16px; overflow: hidden; }
.frame[aria-pressed=true] { box-shadow: 0 0 0 4px var(--highlight); }
.frame[data-colour="0"] { --sky: #91e5e6; }
.frame[data-colour="1"] { --sky: #ffab77; }
.frame[data-colour="2"] { --sky: #453971; }
.backdrop { fill: var(--sky); }
.bubble { display: grid; place-items: center; margin: 10px 8px 0; padding: 10px; min-height: 58px; width: calc(100% - 16px); border-radius: 18px; border: 2px solid var(--ink); background: white; position: relative; }
.bubble::after { content: ""; position: absolute; width: 14px; height: 14px; background: white; transform: skew(-20deg) rotate(45deg); left: 38%; bottom: -9px; border: solid var(--ink); border-width: 0 2px 2px 0; }
[data-speaker="1"] .bubble::after { left: 79%; }
@media (max-width: 520px) { .strip { grid-template-columns: 1fr; } .frame { width: 100%; } .frame[aria-pressed=false] { display: none; } }
`,
    script: `
const panels = all(".frame");
let active = 0;
function selectPanel(index) {
  active = index;
  panels.forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
  const panel = panels[index];
  one("#speech").value = panel.querySelector(".bubble").textContent;
  one("#speaker").selectedIndex = Number(panel.dataset.speaker);
  one("#colour").selectedIndex = Number(panel.dataset.colour);
  one("#panel").textContent = "${t("Panel", "Panel")} " + (index + 1) + " / " + panels.length;
}
panels.forEach((panel,i) => panel.onclick = () => selectPanel(i));
one("#next").onclick = () => selectPanel((active + 1) % panels.length);
one("#speech").oninput = event => panels[active].querySelector(".bubble").textContent = event.target.value;
one("#speaker").onchange = event => panels[active].dataset.speaker = event.target.selectedIndex;
one("#colour").onchange = event => panels[active].dataset.colour = event.target.selectedIndex;
selectPanel(0);
`,
  };
}

export function animation(t) {
  return {
    title: t("The Sunset Boat", "Perahu Senja"),
    label: t("River studio · Animation", "Studio sungai · Animasi"),
    intro: t("Direct a river crossing at dusk. Choose a duration or scrub through the frames.", "Arahkan perjalanan perahu menyusuri sungai. Pilih tempoh atau gerakkan peluncur untuk melihat setiap babak."),
    body: `  <section class="stack">
    <svg id="scene" viewBox="0 0 720 320" role="img" aria-label="${t("A boat passing a riverside village", "Perahu melalui kampung di tebing sungai")}">
      ${valley(true)}
      <path d="M0 220Q235 204 409 223T720 204V320H0Z" fill="#467398"/>
      <g id="ripples" fill="none" stroke="#95bfd6" stroke-width="3" stroke-linecap="round">
        <path d="M-12 257h63m52 36h86m23-53h95m9 37h71m-9 24h30m146-60h120m-82 36h82m-42 30h122"/>
        <path stroke="#ffe59d" d="M473 244h95m-78 15h62m-48 14h61m-51 14h27"/>
      </g>
      <g id="birds" fill="none" stroke="#49365d" stroke-width="4" stroke-linecap="round"><path d="M310 90q9-3 16 6 4-11 15-13M340 109q8-3 14 5 4-10 14-12"/></g>
      <g id="boat" transform="translate(104 258)" stroke="#382e49" stroke-width="3.5" stroke-linejoin="round">
        <path d="M-75-4 76-12Q56 15 22 18H-45Z" fill="#e45135"/>
        <path d="M-70 1 68-5" stroke="#ffd26a" stroke-width="6"/>
        <path d="M-9-7V-111" fill="none"/>
        <path d="M-3-101Q30-81 57-23L-4-16Z" fill="#fff0c8"/>
        <path d="M-4-72Q23-60 39-49L43-42-3-53Z" stroke="none" fill="#ef7144"/>
        <path d="M-17-85Q-59-62-55-20L-17-18Z" fill="#fdb531"/>
        <path d="M-10-112l-38 5 38 12Z" fill="#f04753"/>
      </g>
      <path d="M0 292q84-12 147 3t155 0 175 2 151-4 100-2V320H0Z" fill="#2a597a"/>
    </svg>
    <div class="panel stack">
      <label>${t("Timeline", "Garis masa")}<input id="seek" type="range" min="0" max="1000" value="0"></label>
      <div class="bar split">
        <button class="primary" id="play">▶ ${t("Play", "Main")}</button>
        <button id="rewind">↺ ${t("Rewind", "Undur")}</button>
        <output id="time">0.0 / 8 s</output>
        <label>${t("Duration in seconds", "Tempoh dalam saat")}<select id="duration"><option>4</option><option selected>8</option><option>12</option><option>20</option></select></label>
      </div>
    </div>
  </section>`,
    css: `
#scene { border: 3px solid var(--ink); border-radius: 22px; }
#time { font-weight: 750; font-variant-numeric: tabular-nums; color: var(--accent); }
`,
    script: `
const play = one("#play");
let position = 0, last, frame, running = false;
const duration = () => Number(one("#duration").value);
function draw() {
  const phase = 8 * Math.PI * position;
  const x = 104 + 512 * position;
  const y = 258 + 4 * Math.sin(phase);
  one("#boat").setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + Math.cos(phase)*2.8 + ")");
  one("#birds").setAttribute("transform", "translate(" + (232*position) + " " + (-54*position + 3*Math.cos(phase)) + ")");
  one("#clouds").setAttribute("transform", "translate(" + (-52*position) + " 0)");
  one("#sun").setAttribute("transform", "translate(" + (545-38*position) + " " + (84+102*position) + ")");
  one("#ripples").setAttribute("transform", "translate(" + 18*Math.sin(phase/2) + " 0)");
  one("#zenith").setAttribute("stop-color", "hsl(258 42% " + (58-position*35) + "%)");
  one("#seek").value = Math.round(position*1000);
  one("#time").textContent = (duration()*position).toFixed(1) + " / " + duration() + " s";
}
function pause() {
  running = false;
  cancelAnimationFrame(frame);
  play.textContent = "▶ ${t("Play", "Main")}";
}
function tick(now) {
  position = Math.min(1, position + Math.max(0, now-last) / (1000*duration()));
  last = now;
  draw();
  if (position === 1) pause();
  else frame = requestAnimationFrame(tick);
}
play.onclick = () => {
  if (running) return pause();
  if (position === 1) position = 0;
  running = true;
  last = performance.now();
  play.textContent = "Ⅱ ${t("Pause", "Jeda")}";
  frame = requestAnimationFrame(tick);
};
one("#seek").oninput = event => { pause(); position = Number(event.target.value)/1000; draw(); };
one("#rewind").onclick = () => { pause(); position = 0; draw(); };
one("#duration").onchange = draw;
document.onvisibilitychange = () => { if (document.hidden) pause(); };
draw();
`,
  };
}
