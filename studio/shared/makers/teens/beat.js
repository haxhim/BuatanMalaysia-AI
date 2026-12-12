export function beat(t) {
  const tracks = [
    t("Kick", "Dram bes"), t("Clap", "Tepukan"), t("Hi-hat", "Simbal"),
    t("Bass", "Bes"), t("Chords", "Kord"), t("Bells", "Loceng"),
  ];
  return {
    title: t("Denyut · Beat maker", "Denyut · Studio rentak"),
    body: `<header class="row split">
  <div><div class="mono">● 06 / 16 &nbsp; ${t("Drum machine", "Mesin rentak")}</div><h1>DENYUT<span>.</span></h1></div>
  <canvas id="scope" width="520" height="116" aria-hidden="true"></canvas>
</header>
<section class="deck stack">
  <div class="row split">
    <div class="row transport">
      <button id="play">▶ ${t("Play", "Main")}</button>
      <button id="stop" disabled>■ ${t("Stop", "Henti")}</button>
    </div>
    <label class="tempo"><span>${t("Tempo", "Tempo")} · <output id="bpm">112</output> BPM</span>
      <input id="tempo" type="range" min="65" max="175" value="112"></label>
    <label class="tempo"><span>${t("Swing", "Ayunan")} · <output id="feel">10</output>%</span>
      <input id="swing" type="range" min="0" max="45" value="10"></label>
    <label class="tempo"><span>${t("Volume", "Kelantangan")} · <output id="level">60</output>%</span>
      <input id="volume" type="range" min="0" max="100" value="60"></label>
  </div>
  <div class="row split banks">
    <div class="row"><span class="mono">${t("Pattern", "Corak")}</span>
      <button id="a">A</button><button id="b">B</button>
      <button id="copy">A → B</button><button id="chain" aria-pressed="false">${t("Loop A + B", "Ulang A + B")}</button>
    </div>
    <select id="preset" aria-label="${t("Load a groove", "Pilih rentak")}">
      <option disabled selected>${t("Load a groove", "Pilih rentak")}</option>
      <option value="0">${t("Night market", "Pasar malam")}</option>
      <option value="1">${t("Island pop", "Pop pulau")}</option>
      <option value="2">${t("Orbit", "Orbit")}</option>
    </select>
  </div>
  <div id="grid"></div>
  <div class="row split"><span id="position" class="mono" aria-live="off">A · 01 / 16</span>
    <button id="clear">${t("Clear pattern", "Kosongkan corak")}</button></div>
</section>
<p id="help" role="status">${t("Tap a pad to change the rhythm. Tap a track name to mute it. Play starts the audio.", "Tekan petak untuk ubah rentak. Tekan nama trek untuk senyapkan bunyi. Tekan Main untuk mendengar.")}</p>`,
    css: `:root { --bg:#15151a; --ink:#fff7ed; --line:#48484d; --accent:#ff713b; color-scheme:dark; }
header { margin-bottom:24px; }
header .mono, h1 span, #position { color:#ff9565; }
h1 { letter-spacing:-.085em; font-weight:950; font-style:italic; }
#scope { width:min(38%,280px); background:#0c1112; border:1px solid #394140; border-radius:9px; }
.deck { padding:clamp(12px,2.4vw,26px); background:#24242a; box-shadow:inset 0 2px 1px #ffffff20,0 8px 0 #09090b; border:1px solid #36363f; border-radius:19px; }
.tempo { flex:1 1 110px; gap:1px; color:#e1dfd8; }
#play { color:#201108; background:var(--accent); border-color:var(--accent); }
.banks { padding:15px 0; border-block:1px solid var(--line); }
.banks .row { gap:6px; }
.banks button { font:700 13px monospace; padding:8px 10px; }
.banks button[aria-pressed=true] { background:#b7fbe8; color:#122f29; }
.banks select { width:auto; max-width:100%; background:#15151a; font-size:14px; }
#grid { display:grid; gap:10px; }
.track { display:grid; align-items:center; grid-template-columns:90px 1fr; gap:10px; }
.track>button { color:var(--voice); padding:5px; border:0; border-left:4px solid; border-radius:0; text-align:left; font:700 13px monospace; }
.track>button[aria-pressed=true] { text-decoration:line-through; opacity:.6; }
.steps { display:grid; grid-template-columns:repeat(16, 1fr); gap:clamp(3px,.6vw,7px); }
.steps button { border:1px solid #454550; border-radius:6px; background:#35353e; min-height:32px; aspect-ratio:1; padding:0; box-shadow:0 3px 0 #131318; }
.steps button:nth-child(8n+1), .steps button:nth-child(8n+2), .steps button:nth-child(8n+3), .steps button:nth-child(8n+4) { background:#42424d; }
.steps button[aria-pressed=true] { background:var(--voice); border-color:#ffffff36; box-shadow:0 3px 0 #0005,inset 0 2px 0 #ffffff42; }
.steps button.now { outline:2px solid white; outline-offset:1px; }
#help { margin-top:24px; color:#c2c0cc; font-size:14px; }
@media(max-width:745px) {
  .steps { grid-template-columns:repeat(8,1fr); gap:5px; }
  .steps button { min-height:22px; aspect-ratio:auto; height:clamp(22px,6vw,34px); }
  .track { grid-template-columns:63px 1fr; gap:6px; }
  .track>button { font-size:12px; padding:4px; }
  .transport { width:100%; }
  .tempo { flex-basis:94px; }
  #scope { width:min(100%,230px); }
}
@media(max-width:360px){.track {grid-template-columns:1fr;gap:3px}.track>button { min-height:25px; }.tempo:last-child { display:flex; align-items:center; gap:8px }.tempo:last-child input{flex:1} }`,
    script: `const tracks = ${JSON.stringify(tracks)};
const colors = ["#ff763f","#ffca66","#b5ec72","#54e0c3","#99a5ff","#f58fbf"];
const grooves = [
  [[0,4,8,12],[4,12],[2,6,10,14,15],[0,3,7,10,13],[2,10],[7,14]],
  [[0,6,8,11],[4,12,15],[2,5,7,10,13],[0,5,8,14],[4,7,12],[2,10,13]],
  [[0,3,8,10,14],[4,11],[0,2,4,6,8,10,12,14],[0,6,11],[1,8,13],[2,5,10,15]]
];
const sequence = i => grooves[i].map(hits => Array.from({length:16}, (_,n) => hits.includes(n)));
const banks = [sequence(0),sequence(1)];
const muted = tracks.map(() => false);
let bank = 0, chain = false, playing = false, step = 0, cursor = -1;
const pads = tracks.map((name, row) => {
  const line = el("div", null, "track");
  line.style.setProperty("--voice", colors[row]);
  const mute = button(name, () => {
    muted[row] = !muted[row];
    mute.setAttribute("aria-pressed", muted[row]);
  }, "${t("Mute","Senyapkan")} " + name);
  mute.setAttribute("aria-pressed", false);
  const group = el("div", null, "steps");
  line.append(mute,group);
  id("grid").append(line);
  return Array.from({length:16}, (_,n) => {
    const pad = button("", () => {
      banks[bank][row][n] = !banks[bank][row][n];
      refresh();
    }, name + " · " + (n+1));
    group.append(pad);
    return pad;
  });
});
function refresh() {
  id("a").setAttribute("aria-pressed",bank === 0);
  id("b").setAttribute("aria-pressed",bank === 1);
  id("chain").setAttribute("aria-pressed",chain);
  id("copy").textContent = bank ? "B → A" : "A → B";
  pads.forEach((row,r) => row.forEach((pad,n) => {
    pad.setAttribute("aria-pressed",banks[bank][r][n]);
    pad.classList.toggle("now",cursor===n);
  }));
  id("position").textContent = (bank ? "B" : "A") + " · " + String(Math.max(0,cursor)+1).padStart(2,"0") + " / 16";
}
["a","b"].forEach((name,i) => id(name).onclick = () => { bank=i; refresh(); });
id("chain").onclick = () => {chain=!chain; refresh();};
id("copy").onclick = () => {
  banks[1-bank] = banks[bank].map(row => row.slice());
  bank=1-bank;
  refresh();
};
id("preset").onchange = e => { banks[bank]=sequence(+e.target.value); e.target.selectedIndex=0; refresh(); };
id("clear").onclick = () => { banks[bank].forEach(row => row.fill(false)); refresh(); };

// The audio graph is created only after pressing Play.
let audio, master, meter, noise, timer, next, animation;
function setup() {
  audio = new AudioContext();
  master = audio.createGain();
  master.gain.value = +id("volume").value / 140;
  meter = audio.createAnalyser();
  meter.fftSize = 512;
  master.connect(meter).connect(audio.destination);
  noise = audio.createBuffer(1,audio.sampleRate/4,audio.sampleRate);
  const data = noise.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
}
function hit(row, n, when) {
  function voice(shape, hz, length, strength) {
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0.0001,when);
    envelope.gain.exponentialRampToValueAtTime(strength,when+.006);
    envelope.gain.exponentialRampToValueAtTime(.0001,when+length);
    envelope.connect(master);
    const hiss = shape === "noise";
    const source = hiss ? audio.createBufferSource() : audio.createOscillator();
    if(hiss) {
      source.buffer = noise;
      const filter = audio.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = hz;
      source.connect(filter).connect(envelope);
    } else {
      source.type = shape;
      source.frequency.setValueAtTime(hz,when);
      if(row===0) source.frequency.exponentialRampToValueAtTime(42,when+.12);
      source.connect(envelope);
    }
    source.start(when);
    source.stop(when+length);
  }
  const root = [55,65.41,49,73.42][Math.floor(n/4)];
  if(row===0) voice("sine",155,.32,.7);
  if(row===1) voice("noise",1300,.19,.34);
  if(row===2) voice("noise",7000,.075,.19);
  if(row===3) voice("triangle",root,.38,.36);
  if(row===4) [4,4.75,6].forEach(ratio => voice("triangle",root*ratio,.48,.095));
  if(row===5) voice("sine",root*(n%2 ? 16 : 12),.45,.14);
}
function tick() {
  if (!playing) return;
  const now = audio.currentTime;
  if (now >= next - .018) {
    if (step===0 && cursor===15 && chain) bank=1-bank;
    cursor=step;
    const at = Math.max(now+.002,next);
    banks[bank].forEach((row,r) => { if(row[step] && !muted[r]) hit(r,step,at); });
    next = at + 15 / +id("tempo").value * (1+(step%2 ? -1 : 1)*id("swing").value/100);
    step = (step+1)%16;
    refresh();
  }
  timer=setTimeout(tick,10);
}
const ctx = id("scope").getContext("2d");
const wave = new Uint8Array(512);
function scope() {
  ctx.clearRect(0,0,520,116);
  if(playing) meter.getByteTimeDomainData(wave);
  ctx.strokeStyle="#9fffcf";
  ctx.lineWidth=3;
  ctx.beginPath();
  for(let x=0;x<512;x++) ctx.lineTo(x+4,58+(playing ? (wave[x]-128)*.45 : Math.sin(x/7)*Math.cos(x/38)*38));
  ctx.stroke();
  if(playing) animation=requestAnimationFrame(scope);
}
function stop() {
  playing=false;
  clearTimeout(timer);
  cancelAnimationFrame(animation);
  if(audio) audio.close().catch(() => {});
  audio=null;
  master=null;
  cursor=-1;
  step=0;
  id("play").disabled=false;
  id("stop").disabled=true;
  refresh();
  scope();
}
id("play").onclick = async () => {
  id("play").disabled=true;
  try {
    if(!audio) setup();
    await audio.resume();
    if(document.hidden) return stop();
    playing=true;
    id("stop").disabled=false;
    next=audio.currentTime+.01;
    tick();
    scope();
  } catch {
    stop();
    id("help").textContent="${t("Audio unavailable. Allow sound in your browser and retry.","Audio tidak tersedia. Benarkan bunyi dalam pelayar dan cuba lagi.")}";
  }
};
id("stop").onclick=stop;
document.addEventListener("visibilitychange", () => { if(document.hidden) stop(); });
for (const [slider,readout] of [["tempo","bpm"],["swing","feel"],["volume","level"]]) {
  id(slider).oninput = e => {
    id(readout).textContent=e.target.value;
    if(slider==="volume" && master) master.gain.setTargetAtTime(+e.target.value/140,audio.currentTime,.01);
  };
}
refresh();
scope();`,
  };
}
