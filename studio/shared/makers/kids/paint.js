export function paint(t) {
  const title=t("Batik Bloom","Batik Mekar");
  const colours=["#ffb63c","#fb6867","#ffabdc","#a6a6ff","#41d4c3","#fcf1cd","#164378","#11214e"];
  const names=[t("Honey","Madu"),t("Coral","Karang"),t("Rose","Mawar"),t("Lilac","Ungu"),t("Mint","Pudina"),t("Cream","Krim"),t("Blue","Biru"),t("Indigo","Nila")];
  return {title,
    body: `<header class="row spread"><div><div class="kicker">✦ ${t("Symmetry studio","Studio simetri")}</div><h1>${title}</h1></div>
  <button id="print">↓ ${t("Save PNG","Simpan PNG")}</button>
</header>
<div class="workspace">
  <div class="fabric">
    <canvas width="1000" height="1000" id="cloth" tabindex="0" aria-label="${t("Symmetrical drawing. Use arrows to move and space to stamp.","Lukisan simetri. Guna kekunci anak panah untuk bergerak dan bar ruang untuk mengecap.")}"></canvas>
  </div>
  <aside>
    <p>${t("Draw on the cloth. Each stroke blooms into a ring of mirror images.","Lukis pada kain. Setiap sapuan akan berkembang menjadi corak simetri.")}</p>
    <h2>${t("Dyes","Pewarna")}</h2>
    <div class="palette">${colours.map((hex,i)=>`<button title="${names[i]}" aria-label="${names[i]}" data-color="${hex}" style="background:${hex}"></button>`).join("")}</div>
    <h2>${t("Brush","Berus")}</h2>
    <div class="choices">${[t("Line","Garis"),t("Dots","Titik"),t("Petal","Kelopak")].map(n=>`<button data-brush>${n}</button>`).join("")}</div>
    <label class="row">${t("Size","Saiz")} <input type="range" id="width" min="4" max="40" value="16"></label>
    <h2>${t("Folds","Lipatan")}</h2>
    <div class="choices"><button data-fold>4</button><button data-fold>6</button><button data-fold>8</button></div>
    <div class="row actions">
      <button id="undo">↶ ${t("Undo","Buat asal")}</button>
      <button id="redo">↷ ${t("Redo","Buat semula")}</button>
      <button id="clear">${t("Blank cloth","Kain kosong")}</button>
      <button id="sample">${t("Sample","Contoh")}</button>
    </div>
  </aside>
</div>`,
    css: `body{color:#11214e;background-color:#fff6e3;background-image:radial-gradient(#b885431c 1px,transparent 1px);background-size:12px 12px}
header{margin-bottom:22px}
h1{font-family:Georgia,serif;font-style:italic}
.kicker{color:#a13d23}
#print{background:#11214e;color:#ffedb6;padding:13px 22px;border-radius:25px}
.workspace{display:grid;grid-template-columns:1fr 310px;gap:24px;align-items:start}
.fabric{border:7px double #e3ac59;box-shadow:0 6px 18px #60371a26;border-radius:12px;background:#11214e}
canvas{touch-action:none;cursor:crosshair;aspect-ratio:1}
aside{background:#fffefa;border:1px solid #efcca6;border-radius:17px;padding:19px}
aside p{font-size:.93rem;line-height:1.45;color:#65412d}
h2{font-size:1.05rem;margin:19px 0 10px}
.palette{display:grid;grid-template-columns:repeat(4,1fr);justify-items:center;gap:10px 5px}
.palette button{width:43px;border-radius:50%;border:1px solid #0002;box-shadow:inset 0 -4px #0001}
.palette [aria-pressed=true]{outline:2px solid #11214e;outline-offset:2px}
.choices{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
button{padding:7px;border-color:#e4c4a1;font-size:.88rem}
.choices [aria-pressed=true]{background:#fcd397;border-color:#794939}
label{font-size:.88rem;margin-top:6px}
input{accent-color:#a33e2b;flex:1}
.actions{border-top:1px dashed #e0b688;padding-top:17px;margin-top:18px}
.actions button{flex:1 1 44%}
@media(max-width:730px){.workspace{grid-template-columns:1fr;gap:12px}aside{padding:14px}.palette{grid-template-columns:repeat(auto-fit,minmax(43px,1fr))}.fabric{width:min(100%,500px);margin:auto}}`,
    script: `const cloth=byId("cloth");
const ctx=cloth.getContext("2d");
let colour,brush,folds,active;
const past=[],future=[];
const cursor=[140,100];
function select(selector,initial,action){
  const buttons=all(selector);
  buttons.forEach((button,i)=>button.onclick=()=>{
    buttons.forEach(b=>b.setAttribute("aria-pressed",button===b));
    action(button,i);
  });
  buttons[initial].click();
}
select("[data-color]",0,b=>colour=b.dataset.color);
select("[data-brush]",0,(_,i)=>brush=i);
select("[data-fold]",1,b=>folds=Number(b.textContent));

// Local coordinates are measured from the centre. Each wedge gets a reflected copy.
function draw(stroke) {
  if(stroke==="blank"){ctx.fillStyle="#11214e";ctx.fillRect(0,0,1000,1000);return;}
  const {ink,points,mode,n,size}=stroke;
  for(let i=0;i<n;i++){
    for(const side of [-1,1]){
      ctx.save();
      ctx.translate(500,500);
      ctx.rotate(i*Math.PI*2/n);
      ctx.scale(side,1);
      ctx.fillStyle=ctx.strokeStyle=ink;
      ctx.lineJoin=ctx.lineCap="round";
      ctx.lineWidth=size;
      if(mode===0 && points.length>1){
        ctx.beginPath();
        for(const [x,y] of points) ctx.lineTo(x,y);
        ctx.stroke();
      }else{
        for(const [x,y] of points){
          ctx.beginPath();
          if(mode===2) ctx.ellipse(x,y,size*1.55,size*.57,Math.atan2(y,x),0,2*Math.PI);
          else ctx.arc(x,y,size/2,0,2*Math.PI);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
}
const example=[
  {ink:"#164378",points:[[110,15],[280,8],[420,100],[420,270],[260,180],[110,15]],mode:0,n:4,size:12},
  {ink:"#41d4c3",points:[[194,29],[345,66],[401,153]],mode:2,n:8,size:31},
  {ink:"#ffb63c",points:[[59,3],[290,40],[391,251]],mode:2,n:8,size:26},
  {ink:"#fb6867",points:[[110,21],[204,96],[348,22]],mode:2,n:8,size:24},
  {ink:"#fcf1cd",points:[[0,0],[152,11],[260,65],[316,130],[385,81],[465,130]],mode:1,n:8,size:15}
];
let layers=example;
function refresh(){
  draw("blank");
  layers.forEach(draw);
  byId("undo").disabled=!past.length;
  byId("redo").disabled=!future.length;
}
function replace(next){
  past.push(layers);
  if(past.length>50) past.shift();
  layers=next;
  future.length=0;
  refresh();
}
function point(e){
  const box=cloth.getBoundingClientRect();
  return [(e.clientX-box.left)*1000/box.width-500,(e.clientY-box.top)*1000/box.height-500];
}
function start(pt){
  return {ink:colour,points:[pt],mode:brush,n:folds,size:Number(byId("width").value)};
}
cloth.onpointerdown=e=>{
  if(active || e.button!==0) return;
  cloth.setPointerCapture(e.pointerId);
  active=start(point(e));
  draw(active);
};
cloth.onpointermove=e=>{
  if(!active || !cloth.hasPointerCapture(e.pointerId)) return;
  const current=point(e);
  const last=active.points.at(-1);
  if(Math.hypot(current[0]-last[0],current[1]-last[1]) < [2,active.size*1.5,active.size*2][active.mode]) return;
  active.points.push(current);
  draw({...active,points:active.mode===0?[last,current]:[current]});
};
cloth.onlostpointercapture=()=>{
  if(active) replace([...layers,active]);
  active=null;
};
cloth.onkeydown=e=>{
  const v={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]}[e.key];
  if(!v && e.key!==" ") return;
  e.preventDefault();
  if(v) v.forEach((d,i)=>cursor[i]=Math.max(-490,Math.min(490,cursor[i]+d)));
  else replace([...layers,start(cursor.slice())]);
  refresh();
  ctx.strokeStyle="#fff";
  ctx.lineWidth=3;
  ctx.strokeRect(490+cursor[0],490+cursor[1],20,20);
};
cloth.onblur=refresh;
byId("undo").onclick=()=>{if(past.length){future.push(layers);layers=past.pop();refresh();}};
byId("redo").onclick=()=>{if(future.length){past.push(layers);layers=future.pop();refresh();}};
byId("clear").onclick=()=>replace([]);
byId("sample").onclick=()=>replace(example);
byId("print").onclick=()=>{
  refresh();
  const file=document.createElement("a");
  file.href=cloth.toDataURL("image/png");
  file.download="batik.png";
  file.click();
};
refresh();`};
}
