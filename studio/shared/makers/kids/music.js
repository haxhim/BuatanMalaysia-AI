export function music(t) {
  const title = t("Kompang Club","Kelab Kompang");
  const sounds = [t("Deep","Bum"),t("Rim","Pak"),t("Clap","Tepuk"),t("Shaker","Goncang")];
  const beats = [t("Parade","Perarakan"),t("Skips","Lompat"),t("Festival","Pesta")];
  return { title,
    body: `<header class="row spread">
  <div><div class="kicker">● ${t("Eight steps","Lapan langkah")}</div><h1>${title}</h1></div>
  <svg viewBox="0 0 180 110" aria-hidden="true">
    <g fill="#fc589c"><path d="M22 28V6l28-5v26a9 6 0 1 1-5-6V10l-18 3v13a9 6 0 1 1-5-4Z"/></g>
    <g transform="rotate(-18 97 57)" stroke="#291441" stroke-width="4">
      <path d="M32 44v18a65 35 0 0 0 130 0V44" fill="#f27838"/>
      <path d="M43 56l10 31 15-15 12 23 20-20 16 18 10-20 15 12 9-27" fill="none" stroke="#ffdd66"/>
      <ellipse cx="97" cy="44" rx="65" ry="35" fill="#ffd353"/>
      <ellipse cx="97" cy="44" rx="55" ry="27" fill="#fff3c8"/>
      <path d="M83 39v5m26-5v5m-20 7q8 10 17 0" stroke-linecap="round" fill="none"/>
    </g>
    <path d="M155 14l6-10m2 20l13-4M7 72l13 4" stroke="#fcef90" stroke-width="5" stroke-linecap="round"/>
  </svg>
</header>
<section>
  <div class="row spread">
    <button id="play">▶ ${t("Play","Main")}</button>
    <label><output id="bpm">108</output> BPM <input id="tempo" aria-label="Tempo" type="range" min="60" max="175" value="108"></label>
  </div>
  <p>${t("Tap a pad to change the beat. Tap a sound name to hear it.","Tekan petak untuk ubah rentak. Tekan nama bunyi untuk mendengarnya.")}</p>
  <div class="steps" aria-hidden="true">${Array.from({length:8},(_,i)=>`<b>${i+1}</b>`).join("")}</div>
  ${sounds.map((name,i)=>`<div class="track" style="--pad:${["#ffb844","#f779ac","#57e4c4","#ab95ff"][i]}">
    <button class="sample">${name}</button>
    ${Array.from({length:8},(_,k)=>`<button class="pad" aria-label="${name} ${k+1}"></button>`).join("")}
  </div>`).join("\n")}
  <div class="row presets">${beats.map(name=>`<button>${name}</button>`).join("")}<button id="clear">${t("Clear","Kosongkan")}</button></div>
  <p id="status" role="status"></p>
</section>`,
    css: `body{background:radial-gradient(ellipse at top,#492373,#170f2f 75%),#170f2f;min-height:100vh;color:#fff7df}
main{max-width:880px}
header{margin-bottom:20px}
header svg{width:21%;max-width:160px}
.kicker{color:#ffabdd;margin-bottom:9px}
section{background:#251e3e;border:2px solid #574879;border-radius:26px;box-shadow:0 9px #100929;padding:clamp(12px,3vw,27px)}
#play{background:#ffca55;color:#251438;font-size:1.1rem;border:none;box-shadow:0 4px #cd7028;min-width:110px}
label{display:flex;gap:8px;align-items:center;font-weight:800;flex-wrap:wrap}
input{accent-color:#ffca55;width:clamp(95px,20vw,200px)}
output{font-variant-numeric:tabular-nums}
p{margin:20px 0;color:#cdc1e7;font-size:.94rem}
#status:empty{display:none}
.steps,.track{display:grid;grid-template-columns:1.7fr repeat(8,1fr);gap:clamp(4px,1vw,10px);margin-bottom:12px}
.steps b{text-align:center;color:#baafd4;font-size:.9rem}
.steps b:first-child{grid-column:2}
.steps .now{color:#ffcf60}
.sample{color:var(--pad);border:0;text-align:left;padding:0}
.pad{padding:0;aspect-ratio:1;border:0;background:#403758;box-shadow:0 4px #150e27;border-radius:18%}
.pad[aria-pressed=true]{background:var(--pad);box-shadow:0 4px color-mix(in srgb,var(--pad) 58%,#100929),inset 0 3px #ffffff4a}
.pad.now{outline:2px solid white;outline-offset:2px}
.presets{margin-top:24px}
.presets button{border-color:#786992;flex:1 1 95px}
.presets [aria-pressed=true]{background:#eee5ff;color:#24183a}
@media(max-width:620px){
  header svg{width:20%} header h1{font-size:clamp(1.55rem,7.4vw,2.25rem)}
  .track,.steps{grid-template-columns:repeat(8,1fr);margin:0 0 6px}
  .sample{grid-column:1/-1;min-height:34px}
  .steps b:first-child{grid-column:1}
  .pad{aspect-ratio:auto;min-height:clamp(38px,10vw,55px);border-radius:8px}
}`,
    script: `const patterns = [
  ["10001000","00100010","00001000","10101010"],
  ["10010010","00100100","00001001","10110101"],
  ["11001010","00110101","00100010","11111111"]
];
const pads = all(".pad");
let audio, noise, timer, step = 0;

function preset(index) {
  pads.forEach((pad, i) => pad.setAttribute("aria-pressed", patterns[index]?.[Math.floor(i / 8)][i % 8] === "1"));
  all(".presets button").forEach((button, i) => button.setAttribute("aria-pressed", i === index));
}

// The first tap unlocks local audio. No sound files or microphone are needed.
function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    byId("status").textContent = "${t("Sound is unavailable. Follow the moving lights.","Bunyi tidak tersedia. Ikut lampu yang bergerak.")}";
    return;
  }
  if (!audio) {
    audio = new Audio();
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .19), audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
  }
  if (audio.state === "suspended") audio.resume();
}

function strike(row) {
  if (!audio) return;
  const now = audio.currentTime;
  const envelope = audio.createGain();
  const length = [.24,.13,.13,.065][row];
  envelope.gain.setValueAtTime([.36,.23,.24,.15][row], now);
  envelope.gain.exponentialRampToValueAtTime(.0001, now + length);
  envelope.connect(audio.destination);
  let source;
  if (row < 2) {
    source = audio.createOscillator();
    source.type = row === 0 ? "sine" : "triangle";
    source.frequency.setValueAtTime(row ? 430 : 185, now);
    source.frequency.exponentialRampToValueAtTime(row ? 245 : 80, now + .07);
    source.connect(envelope);
  } else {
    source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = row === 2 ? "bandpass" : "highpass";
    filter.frequency.value = row === 2 ? 1350 : 5200;
    source.connect(filter).connect(envelope);
  }
  source.start(now);
  source.stop(now + length);
}

function tick() {
  pads.forEach((pad,i) => {
    const current = i%8 === step;
    pad.classList.toggle("now",current);
    if (current && pad.getAttribute("aria-pressed") === "true") strike(Math.floor(i/8));
  });
  all(".steps b").forEach((n,i)=>n.classList.toggle("now",i===step));
  step = (step+1)%8;
  timer = setTimeout(tick,30000 / Number(byId("tempo").value));
}

function stop() {
  clearTimeout(timer);
  timer = null;
  step = 0;
  byId("play").textContent = "▶ ${t("Play","Main")}";
  all(".now").forEach(el=>el.classList.remove("now"));
}

byId("play").onclick = () => {
  if (timer) return stop();
  unlock();
  byId("play").textContent = "■ ${t("Stop","Henti")}";
  tick();
};
byId("tempo").oninput = e => byId("bpm").textContent = e.target.value;
pads.forEach((pad,i) => pad.onclick = () => {
  const on = pad.getAttribute("aria-pressed") !== "true";
  pad.setAttribute("aria-pressed",on);
  all(".presets button").forEach(el=>el.setAttribute("aria-pressed",false));
  if (on && !timer) { unlock(); strike(Math.floor(i/8)); }
});
all(".sample").forEach((el,i)=>el.onclick=()=>{unlock();strike(i);});
all(".presets button").forEach((el,i)=>el.onclick=()=>preset(i));
window.addEventListener("pagehide",stop);
preset(0);`
  };
}
