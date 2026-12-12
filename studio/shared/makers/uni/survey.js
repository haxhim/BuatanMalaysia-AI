export function survey(t) {
  const title = t("Survey studio", "Studio soal selidik");
  return { title, body: `
<header class="row split">
  <div class="row">
    <svg width="64" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="20" fill="#45298f"/>
      <path d="M14 21a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H30L19 53V44a7 7 0 0 1-5-7Z" fill="#c1f8de"/>
      <path d="m23 29 6 6 12-13" fill="none" stroke="#35266d" stroke-width="4" stroke-linecap="round"/>
    </svg>
    <h1>${title}</h1>
  </div>
  <button id="mode">${t("Try the form","Cuba borang")} →</button>
</header>
<div class="duo" id="workspace">
  <section class="stack" id="builder">
    <label>${t("Survey title","Tajuk soal selidik")}<input id="topic" maxlength="120" value="${t("Your campus library","Perpustakaan kampus anda")}"></label>
    <div class="row split"><h2>${t("Questions","Soalan")}</h2><button id="add" class="primary">＋ ${t("Add question","Tambah soalan")}</button></div>
    <div id="tabs" class="row"></div>
    <div class="card stack">
      <label>${t("Question text","Teks soalan")}<textarea id="prompt" maxlength="240"></textarea></label>
      <label>${t("Answer type","Jenis jawapan")}
        <select id="type">
          <option value="single">${t("Choose one","Pilih satu")}</option>
          <option value="multiple">${t("Choose several","Pilih beberapa")}</option>
          <option value="rating">${t("Rating 1–5","Skala 1–5")}</option>
          <option value="text">${t("Written response","Jawapan bertulis")}</option>
        </select>
      </label>
      <label id="option-box">${t("Options, one per line","Pilihan, satu setiap baris")}<textarea id="options" rows="4" maxlength="1000"></textarea></label>
      <label class="row"><input type="checkbox" id="required">${t("Require an answer","Wajib dijawab")}</label>
      <div class="row split"><div class="row"><button id="up">↑ ${t("Up","Naik")}</button><button id="down">↓ ${t("Down","Turun")}</button></div>
        <button id="remove" class="quiet">${t("Remove","Buang")}</button></div>
    </div>
  </section>
  <section class="card stack" id="preview">
    <div class="banner"><span class="kicker">${t("Interactive preview","Pratonton interaktif")}</span><h2 id="heading"></h2>
      <p id="total"></p></div>
    <p class="muted">${t("Use test answers only. Editing a question resets the preview.","Gunakan jawapan percubaan sahaja. Suntingan soalan menetapkan semula pratonton.")}</p>
    <form id="trial" class="stack">
      <div id="questions"></div>
      <p class="error" role="alert" id="error"></p>
      <button type="button" class="primary" id="test">${t("Review my test response","Semak jawapan percubaan")}</button>
    </form>
    <section hidden id="result" class="stack" tabindex="-1"><h3>${t("Response summary","Ringkasan jawapan")}</h3>
      <div id="summary" class="stack"></div>
      <div class="row"><button id="back">${t("Edit answers","Sunting jawapan")}</button><button id="reset">${t("Start again","Cuba lagi")}</button></div>
    </section>
  </section>
</div>`,
    css: `
:root { --paper:#f3f0fb; --ink:#302550; --line:#dbd4ef; --accent:#5735aa; --muted:#675f7d; --radius:22px }
body { background-image:radial-gradient(#6951a614 1px,transparent 1px); background-size:16px 16px }
header { margin:0 0 26px }
h1 { font-size:clamp(1.6rem,4.4vw,2.7rem) }
button { border-radius:24px; padding:9px 16px }
#builder { padding:12px 0 }
#tabs button { width:40px; padding:0; border-radius:13px }
#preview { box-shadow:0 15px 44px #36226110 }
.banner { position:relative; isolation:isolate; padding:22px; color:white; border-radius:15px; background:#392479; overflow:hidden }
.banner:after { content:""; position:absolute; width:190px; height:190px; border-radius:50%; bottom:-95px; right:-48px; z-index:-1; background:repeating-radial-gradient(circle,#987fe575 0 7px,transparent 8px 16px) }
.banner .kicker { color:#c1f8de }
.banner h2 { font-size:clamp(1.5rem,3.5vw,2.25rem); margin:12px 0 }
#questions fieldset { border:0; border-top:1px solid var(--line); padding:13px 0 }
legend { padding:0 10px 0 0; font-size:16px; font-weight:700 }
#questions label { font-size:15px; font-weight:450; padding:8px; cursor:pointer; border-radius:12px }
#questions label:has(:checked) { background:#e3fbf0; color:#154d3b }
#trial .rating { display:grid; grid-template-columns:repeat(5,1fr); gap:4px }
#trial .rating label { border:1px solid var(--line); justify-items:center; padding:9px 2px }
#workspace.trying { display:block; max-width:650px; margin:auto }
#summary p { background:#ecfbf4; padding:12px; border-radius:12px; white-space:pre-wrap }
#remove { color:#ad3152 }
@media(max-width:520px){ header svg { width:42px } .banner { padding:15px } }
`,
    script: String.raw`
const defaultOptions = "${t("Yes\\nNo","Ya\\nTidak")}";
const items = [
  {prompt:"${t("Where do you prefer to study?","Di manakah anda suka belajar?")}", type:"single", options:"${t("Quiet floor\\nGroup room\\nOutdoor terrace","Aras senyap\\nBilik kumpulan\\nTeres luar")}", required:true},
  {prompt:"${t("Rate the lighting from poor to excellent.","Nilai pencahayaan daripada lemah hingga cemerlang.")}", type:"rating", options:defaultOptions, required:true},
  {prompt:"${t("What would you change?","Apakah yang boleh ditambah baik?")}", type:"text", options:defaultOptions, required:false}
];
let selected = 0;
const typesWithOptions = ["single","multiple"];
function title() {
  $("#heading").textContent = $("#topic").value.trim() || "${t("Untitled survey","Soal selidik tanpa tajuk")}";
}
function preview() {
  title();
  $("#trial").hidden = false;
  $("#result").hidden = true;
  $("#summary").replaceChildren();
  $("#questions").replaceChildren();
  $("#error").textContent = "";
  $("#total").textContent = "${t("Questions","Soalan")} · " + items.length + "    /    * ${t("Required","Wajib")}";
  items.forEach((q, i) => {
    const name = "q" + i;
    const prompt = q.prompt.trim();
    const legend = el("legend", {}, (i+1) + ". " + (prompt || "…") + (q.required ? " *" : ""));
    const field = el("fieldset", {}, legend);
    const choices = q.options.split("\n").map(line => line.trim()).filter(Boolean);
    if (!prompt || (typesWithOptions.includes(q.type) && (choices.length < 2 || new Set(choices).size !== choices.length))) {
      field.append(el("p", {class:"error"}, "${t("Enter a question and at least two distinct choices for a choice field.","Masukkan soalan dan sekurang-kurangnya dua pilihan berbeza untuk soalan pilihan.")}"));
    } else if (q.type === "text") {
      field.append(el("textarea", {name, maxlength:500, "aria-label":prompt}));
    } else {
      const group = el("div", {class:q.type === "rating" ? "rating" : ""});
      const options = q.type === "rating" ? ["1","2","3","4","5"] : choices;
      for (const value of options) {
        const input = el("input", {type:q.type === "multiple" ? "checkbox" : "radio", name, value});
        group.append(el("label", {class:q.type === "rating" ? "" : "row"}, input, value));
      }
      field.append(group);
    }
    $("#questions").append(field);
  });
  $("#test").disabled = Boolean($("#questions .error"));
}
function select(index) {
  selected = index;
  $("#tabs").replaceChildren(...items.map((q,i) => {
    const btn = action(String(i+1), () => select(i), "");
    btn.setAttribute("aria-pressed", String(i === index));
    btn.title = q.prompt;
    return btn;
  }));
  const item = items[index];
  $("#prompt").value = item.prompt;
  $("#type").value = item.type;
  $("#required").checked = item.required;
  $("#options").value = item.options;
  $("#option-box").hidden = !typesWithOptions.includes(item.type);
  $("#up").disabled = !index;
  $("#down").disabled = index === items.length - 1;
  $("#remove").disabled = items.length === 1;
  $("#add").disabled = items.length >= 30;
}
$("#topic").addEventListener("input",title);
for (const key of ["prompt","type","options","required"]) {
  $("#" + key).addEventListener("input", e => {
    items[selected][key] = key === "required" ? e.target.checked : e.target.value;
    $("#tabs").children[selected].title = items[selected].prompt;
    $("#option-box").hidden = !typesWithOptions.includes(items[selected].type);
    preview();
  });
}
$("#add").addEventListener("click", () => {
  items.push({prompt:"",type:"single",options:defaultOptions,required:true});
  select(items.length - 1);
  preview();
  $("#prompt").focus();
});
$("#remove").addEventListener("click", () => {
  items.splice(selected,1);
  select(Math.min(selected,items.length-1));
  preview();
});
function move(step) {
  const target = selected + step;
  items.splice(target,0,...items.splice(selected,1));
  select(target);
  preview();
}
$("#up").addEventListener("click",() => move(-1));
$("#down").addEventListener("click",() => move(1));
$("#mode").addEventListener("click", () => {
  const trying = $("#workspace").classList.toggle("trying");
  $("#builder").hidden = trying;
  $("#mode").textContent = trying ? "← ${t("Edit survey","Sunting borang")}" : "${t("Try the form","Cuba borang")} →";
});
bindForm("#trial", "#test", form => {
  const answers = new FormData(form);
  $("#summary").replaceChildren();
  for (const [i,item] of items.entries()) {
    const text = answers.getAll("q" + i).join(", ").trim();
    if (item.required && !text) {
      $("#error").textContent = "${t("Answer the required question","Jawab soalan wajib")} " + (i+1) + ".";
      $("#questions").children[i].querySelector("input,textarea").focus();
      return;
    }
    $("#summary").append(el("strong",{},item.prompt),el("p",{},text || "—"));
  }
  $("#error").textContent = "";
  $("#trial").hidden = true;
  $("#result").hidden = false;
  $("#result").focus();
});
$("#back").addEventListener("click", () => {
  $("#trial").hidden = false;
  $("#result").hidden = true;
});
$("#reset").addEventListener("click", preview);
select(0);
preview();
` };
}
