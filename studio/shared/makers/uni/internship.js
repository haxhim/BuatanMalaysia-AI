import { copyBox } from "./shared.js";

export function internship(t) {
  const title = t("Internship portfolio","Portfolio latihan industri");
  return { title, body: `
<header class="row split">
  <h1>${title}</h1>
  <button id="present" class="primary">${t("Present portfolio","Bentang portfolio")} ↗</button>
</header>
<nav id="projects" class="row" aria-label="${t("Projects","Projek")}"></nav>
<div id="layout" class="duo">
  <section id="editor" class="card stack">
    <div class="row split"><h2>${t("Case study","Kajian kes")}</h2>
      <button id="add">＋ ${t("New project","Projek baharu")}</button></div>
    <small>${t("Use role titles and generalised examples. Omit personal and confidential details.","Gunakan nama peranan dan contoh umum. Elakkan maklumat peribadi dan sulit.")}</small>
    <div id="fields" class="stack"></div>
    <div class="row split"><button class="quiet" id="remove">${t("Remove project","Buang projek")}</button>
      <button id="undo" hidden>${t("Undo","Buat asal")}</button></div>
  </section>
  <article class="stack">
    <div id="cover">
      <div class="row split"><span class="kicker" id="number"></span>
        <svg width="112" viewBox="0 0 140 92" aria-hidden="true">
          <path fill="#c9fb68" d="M0 0h44v44H0zM48 0h44v44H48zM96 0h44v44H96zM0 48h44v44H0z"/>
          <path fill="#ffe3dc" d="M70 48a22 22 0 1 0 0 44 22 22 0 1 0 0-44M96 92V48h44Z"/>
          <path fill="#26399a" d="M0 0a44 44 0 0 1 44 44H0Zm48 0 44 44H48Z"/>
          <circle cx="118" cy="22" r="16" fill="#26399a"/>
        </svg>
      </div>
      <h2 id="headline"></h2><p id="role"></p><div class="row" id="skills"></div>
    </div>
    <div id="story" class="stack"></div>
    <div class="row split"><output id="completion"></output><button class="primary" id="copy">${t("Copy case study","Salin kajian kes")}</button></div>
    ${copyBox(t)}
  </article>
</div>`,
    css: `
:root { --paper:#f1f0ed; --surface:#fff; --ink:#181f39; --accent:#26399a; --radius:6px; --line:#ccd0da }
header { padding:12px 0 20px; border-bottom:2px solid }
h1 { font-size:clamp(1.7rem,4vw,3rem); letter-spacing:-.06em }
#projects { margin:20px 0 }
#projects button { border-radius:25px }
#editor { gap:12px }
#editor textarea { min-height:85px; font-size:15px }
#present { border-radius:24px }
#cover { padding:clamp(20px,3vw,34px); background:var(--accent); color:white; border-radius:10px }
#cover .kicker { color:#c9fb68 }
#cover svg { max-width:34% }
#headline { font:500 clamp(2rem,4.9vw,3.75rem)/1.05 var(--serif); margin:20px 0 12px; letter-spacing:-.045em }
#skills { margin-top:17px }
#skills span { background:#d7fba0; color:#243320; border-radius:30px; padding:5px 11px; font-size:13px; font-weight:600 }
#story { gap:0; background:#fff; padding:4px clamp(14px,2vw,25px); border-radius:10px }
#story section { padding:21px 0; display:grid; grid-template-columns:40px minmax(0,1fr); gap:10px }
#story section+section { border-top:1px solid var(--line) }
#story b { font:italic 34px var(--serif); color:var(--accent) }
#story h3 { margin:3px 0 6px }
#story p { white-space:pre-wrap }
#story section:nth-child(4) b { background:#dcf8a8; border-radius:50%; text-align:center; height:40px }
#layout.presenting { display:block; max-width:810px; margin:auto }
#completion { color:var(--accent); font-weight:700 }
#copy-status:empty { display:none }
#remove { color:#a12743 }
`,
    script: String.raw`
const fields = [
  ["name","${t("Project title","Tajuk projek")}","${t("A specific project","Nama khusus projek")}"],
  ["role","${t("Role and period","Peranan dan tempoh")}","${t("Design intern · 6 weeks","Pelatih reka bentuk · 6 minggu")}"],
  ["skills","${t("Skills, separated by commas","Kemahiran, asingkan dengan koma")}","${t("Research, prototyping","Penyelidikan, prototaip")}"],
  ["s","${t("Situation","Situasi")}","${t("What was happening?","Apakah keadaan ketika itu?")}"],
  ["t","${t("Task","Tugasan")}","${t("What were you responsible for?","Apakah tanggungjawab anda?")}"],
  ["a","${t("Action","Tindakan")}","${t("Describe the steps you took.","Huraikan langkah yang anda ambil.")}"],
  ["r","${t("Result","Hasil")}","${t("Give an achievement you can substantiate.","Nyatakan pencapaian yang boleh dibuktikan.")}"],
  ["reflection","${t("Reflection","Refleksi")}","${t("What would you do differently?","Apakah yang akan anda ubah?")}"]
];
const projects = [
  {name:"${t("A faster library search","Carian perpustakaan lebih pantas")}", role:"${t("Product design intern · 6 weeks","Pelatih reka bentuk produk · 6 minggu")}",
   skills:"${t("Prototyping, Usability testing","Prototaip, Ujian kebolehgunaan")}",
   s:"${t("Students had to open each record to see whether a book was available.","Pelajar perlu membuka setiap rekod untuk menyemak ketersediaan buku.")}",
   t:"${t("I was asked to make availability easier to spot.","Saya ditugaskan untuk memudahkan semakan status buku.")}",
   a:"${t("I added a status label to each search result and tested two layouts with sample records.","Saya meletakkan label status pada setiap hasil carian dan menguji dua susun atur dengan rekod contoh.")}",
   r:"${t("The prototype reduced the steps needed to find an available title from four to two.","Prototaip mengurangkan langkah untuk mencari buku yang tersedia daripada empat kepada dua.")}",
   reflection:"${t("Next time I would test the labels with screen readers from the first draft.","Pada masa akan datang, saya akan menguji label dengan pembaca skrin sejak draf pertama.")}"},
  {name:"${t("Stock check","Semakan stok")}",role:"${t("Operations intern · 4 weeks","Pelatih operasi · 4 minggu")}",skills:"${t("Data cleaning, Spreadsheets","Pembersihan data, Hamparan")}",
   s:"${t("Two stock lists used different product codes.","Dua senarai stok menggunakan kod produk berbeza.")}",
   t:"${t("I needed to reconcile both lists.","Saya perlu memadankan kedua-dua senarai.")}",
   a:"${t("I built a lookup table and flagged uncertain matches.","Saya membina jadual rujukan dan menandakan padanan yang meragukan.")}",
   r:"${t("I matched 47 of 50 items and documented three exceptions.","Saya memadankan 47 daripada 50 item dan merekodkan tiga pengecualian.")}",
   reflection:"${t("I would agree on a shared code list before data entry.","Saya akan menyelaraskan senarai kod sebelum memasukkan data.")}"}
];
let selected = 0;
let removed = null;
const inputs = {};
const untitled = "${t("Untitled project","Projek tanpa tajuk")}";
fields.forEach(([key,label,placeholder],i) => {
  const field = el(i<3?"input":"textarea",{id:"field-"+key,placeholder,maxlength:i<3?140:800});
  inputs[key] = field;
  field.addEventListener("input",()=>{
    projects[selected][key] = field.value;
    render();
  });
  $("#fields").append(el("label",{},label,field));
});
function select(index) {
  selected = index;
  for (const [key] of fields) inputs[key].value = projects[index][key];
  render();
}
function render() {
  clearCopy();
  const item = projects[selected];
  $("#projects").replaceChildren(...projects.map((project,i)=>{
    const btn = action(String(i+1).padStart(2,"0")+" / "+(project.name.trim()||untitled),()=>select(i),"");
    btn.setAttribute("aria-pressed",String(i===selected));
    return btn;
  }));
  $("#number").textContent = "${t("Project","Projek")} "+String(selected+1).padStart(2,"0");
  $("#headline").textContent = item.name.trim() || untitled;
  $("#role").textContent = item.role;
  $("#skills").replaceChildren(...item.skills.split(",").map(s=>s.trim()).filter(Boolean).map(s=>el("span",{},s)));
  $("#story").replaceChildren();
  const story = fields.slice(3);
  for (const [i,[key,label,placeholder]] of story.entries()) {
    const text = item[key].trim();
    const body = el("div",{},el("h3",{},label),el("p",{class:text?"":"muted"},text || placeholder));
    $("#story").append(el("section",{},el("b",{"aria-hidden":"true"},"STAR✦"[i]),body));
  }
  $("#completion").textContent = "STAR · "+story.slice(0,4).filter(([key])=>item[key].trim()).length+"/4";
  $("#remove").disabled = projects.length===1;
  $("#undo").hidden = !removed || projects.length>=12;
  $("#add").disabled = projects.length>=12;
  $("#copy").disabled = !fields.some(([key])=>item[key].trim());
}
$("#add").addEventListener("click",()=>{
  projects.push(Object.fromEntries(fields.map(([key])=>[key,""])));
  select(projects.length-1);
  inputs.name.focus();
});
$("#remove").addEventListener("click",()=>{
  removed = projects.splice(selected,1)[0];
  select(Math.min(selected,projects.length-1));
});
$("#undo").addEventListener("click",()=>{
  projects.push(removed);
  removed = null;
  select(projects.length-1);
});
$("#present").addEventListener("click",()=>{
  const show = $("#layout").classList.toggle("presenting");
  $("#editor").hidden = show;
  $("#present").textContent = show ? "← ${t("Edit portfolio","Sunting portfolio")}" : "${t("Present portfolio","Bentang portfolio")} ↗";
});
$("#copy").addEventListener("click",()=>{
  const item = projects[selected];
  copyText(fields.filter(([key])=>item[key].trim()).map(([key,label])=>label+"\n"+item[key].trim()).join("\n\n"));
});
select(0);
` };
}
