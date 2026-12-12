export function crm(t) {
  const title = t("Sales pipeline","Saluran jualan");
  const stages = t(["New","Proposal","Won","Lost"],["Baharu","Cadangan","Berjaya","Tidak berjaya"]);
  const deal = t("Opportunity","Peluang jualan");
  const next = t("Next step","Langkah seterusnya");
  const stage = t("Stage","Peringkat");
  return {
    title,
    body: `
<header class="row between">
  <div class="row">
    <svg width="53" viewBox="0 0 56 56" aria-hidden="true">
      <rect width="56" height="56" rx="15" fill="#2751db"/>
      <path d="M11 39Q27 39 27 26T45 13M27 26Q27 39 45 39" stroke="white" stroke-width="4" fill="none"/>
      <circle cx="43" cy="13" r="6" fill="#d4fa70"/><circle cx="43" cy="39" r="6" fill="#f49e80"/>
    </svg>
    <strong>Alur CRM</strong>
  </div>
  <button class="primary" id="new">+ ${t("New opportunity","Peluang baharu")}</button>
</header>
<section class="headline">
  <div><h1>${title}</h1><p class="muted">${t("Track opportunities by project, using aliases only.","Jejak peluang mengikut projek menggunakan nama rekaan sahaja.")}</p></div>
  <div class="metrics">
    <div><small>${t("Open value","Nilai aktif")}</small><b id="open"></b></div>
    <div><small>${t("Won value","Nilai berjaya")}</small><b id="won"></b></div>
  </div>
</section>
<div id="editor" class="box stack" hidden>
  <div class="row between"><h2 id="formTitle"></h2><button id="cancel">${t("Cancel","Batal")}</button></div>
  <div class="fields">
    <label>${deal}<input id="name" maxlength="60" placeholder="${t("Studio A","Studio A")}"></label>
    <label>${t("Value (RM)","Nilai (RM)")}<input id="amount" inputmode="decimal"></label>
    <label>${stage}<select id="stage">${stages.map((s,i)=>`<option value="${i}">${s}</option>`).join("")}</select></label>
    <label>${next}<input id="next" maxlength="120"></label>
  </div>
  <p id="error" role="alert"></p>
  <div class="row between"><button class="primary" id="save">${t("Save opportunity","Simpan peluang")}</button>
    <button id="remove">${t("Remove","Padam")}</button></div>
</div>
<div class="row between filters"><input id="search" type="search" aria-label="${t("Search projects","Cari projek")}" placeholder="${t("Search projects…","Cari projek…")}">
  <p id="feedback" role="status"></p>
</div>
<section id="board"></section>`,
    css: `
:root{--ink:#172547;--paper:#f6f8ff;--card:#fff;--line:#d9deec;--muted:#596581;--action:#274ece}
main{max-width:1420px}
header{border-bottom:1px solid var(--line);padding-bottom:20px;font-size:1.3rem;letter-spacing:-.04em}
.headline{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;margin:34px 0}
h1{font-size:clamp(2rem,4vw,3.2rem);margin-bottom:8px}
.metrics{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.metrics div{padding:16px 23px;background:#152964;color:white;border-radius:18px}
.metrics div+div{background:#d5f587;color:#233926}
.metrics b{display:block;font-size:clamp(1.05rem,2vw,1.55rem);letter-spacing:-.04em}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:14px}
.filters{margin:22px 0}#search{width:min(290px,100%)}#remove{color:#a42d26}
#board{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.lane{border-radius:18px;background:#e9edfa;border-top:4px solid #3466ed;padding:16px 12px}
.lane:nth-child(2){background:#f4edfc;border-color:#8952cb}
.lane:nth-child(3){background:#e4f4e8;border-color:#37a77a}
.lane:nth-child(4){background:#f6ebe9;border-color:#e69778}
.lane h2{font-size:1rem}
.lane span{background:#ffffffac;border-radius:6px;padding:2px 7px}
article{display:grid;gap:11px;padding:15px;border-radius:12px;background:white;box-shadow:0 3px 8px #111b4210;margin-top:14px}
article button{border:none;background:#f4f7fb;min-height:32px;padding:6px 9px;color:var(--action)}
article b{font-size:1.26rem;letter-spacing:-.04em}
article select{font-size:.88rem}
article p{font-size:.86rem;min-height:40px}
@media(max-width:990px){#board{grid-template-columns:1fr 1fr}}
@media(max-width:540px){#board,.metrics{grid-template-columns:1fr}.metrics{width:100%}.metrics div{padding:12px 16px}}`,
    script: `
const stages = ${JSON.stringify(stages)};
const deals = [
  ["Batik Nuri", 320000, 0, "${t("Confirm the collection size","Sahkan saiz koleksi")}"],
  ["Kafe Pagi", 150000, 0, "${t("Plan a tasting","Rancang sesi merasa")}"],
  ["Laman Studio", 265000, 1, "${t("Review the estimate","Semak anggaran")}"],
  ["Kertas & Co.", 413000, 2, "${t("Arrange handover","Atur serahan")}"],
  ["Pesta Rimba", 90000, 3, "${t("Closed for this season","Ditutup untuk musim ini")}"]
].map(([name, value, stage, next]) => ({name, value, stage, next}));
let editing = null;
function render() {
  const sum = rows => rm(rows.reduce((n,d) => n + d.value, 0));
  const shown = deals.filter(d => d.name.toLowerCase().includes($("search").value.trim().toLowerCase()));
  $("open").textContent = sum(shown.filter(d=>d.stage < 2));
  $("won").textContent = sum(shown.filter(d=>d.stage === 2));
  $("board").replaceChildren();
  stages.forEach((label, stage) => {
    const matches = shown.filter(d => d.stage === stage);
    const lane = el("div",null,"lane");
    const top = el("div",null,"row between");
    top.append(el("h2",label),el("span",matches.length));
    lane.append(top, el("small",sum(matches),"muted"));
    matches.forEach(d => {
      const card = el("article");
      const heading = el("div",null,"row between");
      heading.append(el("h3",d.name),button("${t("Edit","Sunting")}", () => edit(d)));
      const select = el("select");
      select.setAttribute("aria-label","${stage} · " + d.name);
      stages.forEach((s,i) => select.add(new Option(s, i)));
      select.value = d.stage;
      select.onchange = () => {
        d.stage = Number(select.value);
        $("feedback").textContent = d.name + " → " + stages[d.stage];
        render();
      };
      card.append(heading,el("b",rm(d.value)),el("p",d.next || "—","muted"),select);
      lane.append(card);
    });
    $("board").append(lane);
  });
}
function edit(deal) {
  editing = deal;
  $("editor").hidden = false;
  $("board").inert = true;
  $("new").disabled = true;
  $("formTitle").textContent = deal ? "${t("Edit opportunity","Sunting peluang")}" : "${t("New opportunity","Peluang baharu")}";
  $("name").value = deal?.name || "";
  $("amount").value = deal ? (deal.value/100).toFixed(2) : "";
  $("stage").value = deal?.stage ?? 0;
  $("next").value = deal?.next || "";
  $("remove").hidden = !deal;
  $("remove").textContent = "${t("Remove","Padam")}";
  $("error").textContent = "";
  $("name").focus();
}
function closeEditor() {
  $("board").inert = false;
  $("editor").hidden = true;
  $("new").disabled = false;
  editing = null;
  render();
}
$("save").onclick = () => {
  const name = $("name").value.trim();
  const value = inSen($("amount").value);
  if (!name || value === null) {
    $("error").textContent = "${t("Enter a project name and a non-negative value with up to two decimals.","Isikan nama projek dan nilai sifar atau positif sehingga dua tempat perpuluhan.")}";
    return;
  }
  const data = {name, value, stage:Number($("stage").value), next:$("next").value.trim()};
  if (editing) Object.assign(editing, data);
  else deals.unshift(data);
  $("search").value = "";
  $("feedback").textContent = name + " → " + stages[data.stage];
  closeEditor();
};
$("remove").onclick = () => {
  const confirmText = "${t("Confirm removal","Sahkan padam")}";
  if ($("remove").textContent !== confirmText) {
    $("remove").textContent = confirmText;
    return;
  }
  deals.splice(deals.indexOf(editing),1);
  $("feedback").textContent = "";
  closeEditor();
};
$("search").oninput = render;
$("new").onclick = () => edit(null);
$("cancel").onclick = closeEditor;
render();`,
  };
}
