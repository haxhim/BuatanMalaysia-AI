export default function radio(t) {
  const title=t("Rainforest Radio","Radio Hutan Hujan");
  const names=t(["Rain","Wind","Waves","Crickets"],["Hujan","Angin","Ombak","Cengkerik"]);
  const mixes=t(["Forest cabin","Coast","Night garden"],["Pondok rimba","Pesisir","Taman malam"]);
  return {
    body:`<header><div><span>◉　${t("Nature sound studio","Studio bunyi alam")}</span><h1>${title}</h1></div>
      <button id="power" aria-pressed="false"></button>
    </header>
    <div class="radio">
      <section class="scene">
        <svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop id="skyTop" stop-color="#327079"/><stop offset=".74" id="skyBottom" stop-color="#ffde96"/>
            </linearGradient>
            <path id="fern" d="M0 0Q-2-29-49-136Q-17-122-9-107L-15-139Q26-115 19-58Q25-97 67-116Q58-58 0 0Z"/>
          </defs>
          <rect width="600" height="520" fill="url(#sky)"/>
          <circle cx="357" cy="168" r="121" fill="#fffcbb" opacity=".12"/>
          <circle cx="357" cy="168" r="90" fill="#fffcbb" opacity=".22"/>
          <circle cx="357" cy="168" r="64" fill="#fff5b3"/>
          <path d="M0 213L83 168L136 188L215 123L359 253L453 196L514 208L600 158V514H0Z" fill="#35565f" opacity=".58"/>
          <path d="M0 235Q201 153 359 276L600 202V520H0" fill="#295957"/>
          <path d="M0 231Q200 210 323 299Q533 216 600 231V520H0Z" fill="#174146"/>
          <path d="M0 320L600 304V520H0" fill="#4ba7a0"/>
          <g id="ripples" stroke-linecap="round" stroke="#d9eaaa" stroke-width="4">
            ${Array.from({length:16},(_,i)=>`<path d="M${240+i*29%163} ${320+i*7}h${60-i*3}"/>`).join("")}
          </g>
          <path d="M0 298Q283 333 370 505Q440 414 600 397V520H0" fill="#0e363b"/>
          <path d="M-37-20L289-20Q163 24 60 21Q121 174 97 392H0ZM600 0H461Q552 37 565 100Q469 330 503 461H610Z" fill="#0e3036"/>
          <path d="M79 44Q75 186 225 184M530 93Q550 198 445 215" fill="none" stroke="#113639" stroke-width="11"/>
          ${[-1,1].map(s=>`<g transform="translate(${s===-1?600:0} 492) scale(${s} 1)">
            ${Array.from({length:7},(_,i)=>`<use href="#fern" transform="translate(${i*38} 0) rotate(${i*7}) scale(${1.9-i*.2})" fill="${["#156357","#0c4340","#0c2f37"][i%3]}"/>`).join("")}
          </g>`).join("")}
          <g id="rain" stroke="#edfaff" stroke-width="2">${Array.from({length:49},(_,i)=>`<path d="M${(i*113)%600} ${(i*47)%370}l-7 19"/>`).join("")}</g>
          <g fill="#c8ff79" id="flies">${Array.from({length:16},(_,i)=>`<circle cx="${(i*137+41)%600}" cy="${183+i*99%228}" r="3.5"/>`).join("")}</g>
        </svg>
        <output id="clock"></output>
      </section>
      <aside>
        <div class="mixes">${mixes.map(m=>`<button>${m}</button>`).join("")}</div>
        ${names.map((name,i)=>`<label>${name}<output></output><input aria-label="${name}" type="range" min="0" max="100" step="1" id="level${i}"></label>`).join("")}
        <h2>${t("Stop after","Henti selepas")}</h2>
        <div class="timer">${[0,5,10,20].map(m=>`<button data-time="${m}">${m?m+" "+t("min","min"):t("Off","Tiada")}</button>`).join("")}</div>
        <p id="hint" role="status"></p>
      </aside>
    </div>`,
    css:`body{background:#102a2e;color:#fffae9}
header{display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap;margin:4px 0 24px}
header span{font-size:.8rem;letter-spacing:.13em;font-weight:750;text-transform:uppercase;color:#bfee96}
h1{font:600 clamp(2rem,5vw,3.35rem)/1.16 Georgia,serif;letter-spacing:-.05em;margin-top:6px}
#power{background:#dbf594;color:#143c36;border-radius:40px;padding:14px 25px;font-size:1.1rem}
#power[aria-pressed=true]{background:#ffcf86}
.radio{display:grid;grid-template-columns:1.6fr 1fr;border-radius:30px;overflow:hidden;background:#1a3d42}
.scene{position:relative;isolation:isolate;min-height:350px;background:#184146}
.scene svg{position:absolute;inset:0;width:100%;height:100%}
#clock{position:absolute;bottom:6%;left:6%;font:700 1.45rem ui-monospace,monospace;text-shadow:0 1px 8px #115347}
.playing #rain{animation:drip .78s linear infinite}
.playing #flies{animation:float 3s alternate ease-in-out infinite}
.playing #ripples{animation:wave 4s alternate ease infinite}
@keyframes drip{to{transform:translate(-24px,70px)}}
@keyframes float{to{transform:translate(8px,-17px)}}
@keyframes wave{to{transform:translateX(54px)}}
aside{padding:clamp(16px,3vw,30px);display:grid;gap:14px}
.mixes,.timer{display:flex;gap:5px}
aside button{background:#285459;flex:1;font-size:.82rem;padding:10px 5px}
aside button[aria-pressed=true]{background:#d3f2b6;color:#183633}
label{display:grid;font-weight:680;grid-template-columns:1fr auto;align-items:center}
label output{font-size:.88rem;font-variant-numeric:tabular-nums;color:#cce7d7}
input{grid-column:1/-1;accent-color:#b6df7d;margin:0;min-height:29px;cursor:pointer}
h2{font-size:.95rem;border-top:1px solid #456263;padding-top:16px}
p{font-size:.88rem;color:#d3e4dd}
@media(max-width:740px){.radio{grid-template-columns:1fr}.scene{min-height:clamp(200px,67vw,360px)}#power{font-size:.93rem;min-height:40px;padding:9px 18px}aside{gap:10px}header{margin-bottom:14px}}`,
    script:`// All four layers are synthesised locally after Play.
const inputs=all("input");
const presets=[[68,34,0,23],[0,34,86,5],[14,25,0,80]];
const skies=[["#327079","#ffde96"],["#4b94d5","#ffc97b"],["#0d123d","#807ba3"]];
let context,channels=[],playing=false,preset=0;
let minutes=0,remaining=0,startAt=0,interval;
const initial="${t("Press play to hear the mix. No microphone needed.","Tekan main untuk dengar gabungan bunyi. Mikrofon tidak diperlukan.")}";
function makeAudio(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  context=new Audio();
  const buffer=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
  for(let i=0;i<4;i++){
    const source=i===3?context.createOscillator():context.createBufferSource();
    if(i===3)source.frequency.value=3310;
    else{source.buffer=buffer;source.loop=true;}
    const filter=context.createBiquadFilter();
    filter.type=i===0?"highpass":"lowpass";
    filter.frequency.value=[1700,370,910,4300][i];
    const pulse=context.createGain();
    pulse.gain.value=.55;
    const lfo=context.createOscillator();
    lfo.frequency.value=[.23,.17,.115,5.6][i];
    const depth=context.createGain();
    depth.gain.value=[.08,.25,.43,.55][i];
    lfo.connect(depth).connect(pulse.gain);
    const channel=context.createGain();
    channel.gain.value=0;
    source.connect(filter).connect(pulse).connect(channel).connect(context.destination);
    source.start();lfo.start();channels.push(channel);
  }
}
function mix(){
  inputs.forEach((el,i)=>{
    const amount=Number(el.value)/100;
    el.previousElementSibling.textContent=el.value+"%";
    if(channels[i])channels[i].gain.setTargetAtTime(amount*[.13,.65,.35,.028][i],context.currentTime,.03);
  });
  $("rain").style.opacity=Number(inputs[0].value)*.009;
  $("ripples").style.opacity=.22+Number(inputs[2].value)*.007;
  $("flies").style.opacity=Number(inputs[3].value)*.01;
  all(".mixes button").forEach((b,i)=>b.setAttribute("aria-pressed",i===preset));
}
function display(){
  $("power").textContent=playing?"Ⅱ ${t("Pause","Jeda")}":"▶ ${t("Play","Main")}";
  $("power").setAttribute("aria-pressed",playing);
  document.body.classList.toggle("playing",playing);
  const seconds=Math.ceil(remaining/1000);
  $("clock").textContent=minutes?String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0"):"";
}
function pause(){
  clearInterval(interval);
  playing=false;
  if(context)context.suspend();
  display();
}
function tick(){
  if(!minutes)return;
  const now=performance.now();
  remaining=Math.max(0,remaining-(now-startAt));
  startAt=now;
  if(remaining===0){pause();$("hint").textContent="${t("Time is up. Play again whenever you like.","Masa tamat. Main semula bila-bila masa.")}";}
  display();
}
$("power").onclick=async()=>{
  if(playing){tick();pause();return;}
  try{
    $("power").disabled=true;
    if(!context)makeAudio();
    await context.resume();
    if(!remaining)remaining=minutes*60000;
    startAt=performance.now();
    playing=true;
    $("hint").textContent="${t("Move a slider to make your own mix.","Gerakkan pelaras untuk cipta gabungan sendiri.")}";
    mix();display();
    interval=setInterval(tick,250);
  }catch{
    $("hint").textContent="${t("Sound unavailable. Check the browser’s audio permission.","Bunyi tidak tersedia. Semak kebenaran audio pelayar.")}";
  }finally{$("power").disabled=false;}
};
inputs.forEach(el=>el.oninput=()=>{preset=-1;mix();});
all(".mixes button").forEach((b,i)=>b.onclick=()=>{
  preset=i;
  inputs.forEach((el,j)=>el.value=presets[i][j]);
  $("skyTop").setAttribute("stop-color",skies[i][0]);
  $("skyBottom").setAttribute("stop-color",skies[i][1]);
  mix();
});
all(".timer button").forEach(b=>b.onclick=()=>{
  minutes=Number(b.dataset.time);
  remaining=minutes*60000;
  startAt=performance.now();
  all(".timer button").forEach(el=>el.setAttribute("aria-pressed",b===el));
  display();
});
window.addEventListener("pagehide",pause);
$("hint").textContent=initial;
all(".mixes button")[0].click();
all(".timer button")[0].click();`
  };
}
