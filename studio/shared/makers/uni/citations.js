import { copyBox } from "./shared.js";

export function citations(t) {
  const title = t("Reference desk", "Meja rujukan");
  return { title, body: `
<header class="row split">
  <div><p class="kicker">Folio &nbsp; / &nbsp; ${t("Academic writing","Penulisan akademik")}</p>
    <h1>${title}</h1></div>
  <svg viewBox="0 0 176 96" width="162" aria-hidden="true" fill="none" stroke="#442f26" stroke-width="2">
    <path d="M31 83h124V58H31a13 13 0 0 0 0 25" fill="#bf5c40"/>
    <path d="M150 63H35q-12 8 0 15h115" fill="#fff7de"/>
    <path d="M22 34h108q25 12 0 24H22Z" fill="#356557"/>
    <path d="M25 39h102q14 7 0 14H25" fill="#fff7de"/>
    <path d="M44 32 146 7l4 17-102 10z" fill="#e2aa54"/>
    <path d="M87 70v22l9-7 9 7V70" fill="#e2aa54"/>
    <path d="M4 84h168M16 8l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fbd786"/>
  </svg>
</header>
<div class="duo">
  <form id="source" class="card stack">
    <div class="row split"><h2 id="form-title">${t("New source","Sumber baharu")}</h2>
      <button class="quiet" type="button" id="clear">${t("Clear form","Kosongkan borang")}</button></div>
    <div class="grid">
      <label>${t("Source type","Jenis sumber")}<select id="kind">
        <option value="book">${t("Book","Buku")}</option>
        <option value="paper">${t("Journal article","Artikel jurnal")}</option>
        <option value="web">${t("Web page","Halaman web")}</option>
      </select></label>
      <label>${t("Year","Tahun")}<input id="year" required type="number" min="1000" max="9999" value="2025"></label>
    </div>
    <label>${t("Authors in publication order","Penulis mengikut susunan penerbitan")}
      <input id="author" required maxlength="240" value="Nur Seri; Lee, M."></label>
    <small>${t("Keep names as printed. Separate authors with a semicolon.","Kekalkan ejaan asal nama. Pisahkan penulis dengan koma bertitik.")}</small>
    <label>${t("Title","Tajuk")}<input required id="title" maxlength="300" value="${t("Mapping the morning commute","Memetakan perjalanan pagi")}"></label>
    <label><span id="publication-label"></span><input id="publication" required maxlength="160" value="${t("Lantern Campus Press","Penerbit Kampus Pelita")}"></label>
    <div id="journal" class="grid" hidden>
      <label>${t("Volume (issue)","Jilid (isu)")}<input id="volume" maxlength="25" placeholder="12(3)"></label>
      <label>${t("Pages","Halaman")}<input id="pages" maxlength="30" placeholder="42–51"></label>
    </div>
    <label><span id="locator-label"></span><input id="locator" maxlength="400" placeholder="https://…"></label>
    <p id="problem" class="error" role="alert"></p>
    <button type="button" class="primary" id="submit">${t("Add reference","Tambah rujukan")}</button>
  </form>
  <section class="card paper stack">
    <div class="row split"><h2>${t("Bibliography","Bibliografi")} <sup id="count"></sup></h2>
      <select aria-label="${t("Citation format","Format rujukan")}" id="format">
        <option value="date">${t("Author–year","Penulis–tahun")}</option>
        <option value="number">${t("Numbered","Bernombor")}</option>
      </select>
    </div>
    <div id="list"></div>
    <button id="copy-all">${t("Copy bibliography","Salin bibliografi")}</button>
    ${copyBox(t)}
    <p class="muted">${t("Two plain-text formats. Check punctuation against your faculty guide.","Dua format teks biasa. Semak tanda baca dengan panduan fakulti anda.")}</p>
  </section>
</div>`,
    css: `
:root { --paper:#f6efe1; --ink:#36281e; --muted:#6c5649; --accent:#933d26; --line:#dfd1b9; --surface:#fffdf7; --radius:7px }
main { max-width:1080px }
header { padding-bottom:18px; border-bottom:3px double #b79a7d; margin-bottom:24px }
header .kicker,sup { color:var(--accent) }
h1,h2 { font-family:var(--serif); font-weight:500 }
h1 { margin-top:5px; font-style:italic }
#format { width:auto; font-size:14px }
#source { gap:12px }
#source small { margin-top:-6px }
.paper { border-top:5px solid #316055; box-shadow:0 6px 0 -2px #fffaf1,0 7px 0 -2px #ccb99c,0 18px 34px #6e49200e }
article { border-top:1px solid var(--line); padding:16px 0 8px }
article p { font:18px/1.6 var(--serif); padding-left:22px; text-indent:-22px; white-space:pre-wrap }
article .row { justify-content:flex-end; margin-top:7px; gap:3px }
#copy-all { color:#225849; border-color:#abc2b9; background:#f0f6ef }
#copy-status:empty { display:none }
@media(max-width:520px){ header { flex-wrap:nowrap!important } header svg { width:25% } }
`,
    script: String.raw`
const sources = [
  {kind:"paper", author:"Tan, A.", year:"2024", title:"${t("Shade along campus paths","Teduhan di laluan kampus")}", publication:"${t("Campus Ecology Review","Jurnal Ekologi Kampus")}", volume:"5(2)", pages:"18–26", locator:""},
  {kind:"book", author:"Ayu Lestari", year:"2023", title:"${t("A field guide to small cities","Panduan lapangan bandar kecil")}", publication:"${t("Rain Tree Press","Penerbit Pokok Hujan")}", volume:"", pages:"", locator:""}
];
const fields = ["kind","author","year","title","publication","volume","pages","locator"];
let editing = null;
const publications = {
  book: "${t("Publisher","Penerbit")}", paper:"${t("Journal","Jurnal")}", web:"${t("Website","Laman web")}"
};
function changeType() {
  const kind = $("#kind").value;
  $("#journal").hidden = kind !== "paper";
  $("#publication-label").textContent = publications[kind];
  $("#locator").required = kind === "web";
  $("#locator-label").textContent = kind === "web" ? "URL" : "${t("DOI or URL (optional)","DOI atau URL (pilihan)")}";
}
function edit(item) {
  editing = item;
  for (const key of fields) $("#" + key).value = item ? item[key] : "";
  if (!item) $("#kind").value = "book";
  $("#problem").textContent = "";
  $("#form-title").textContent = item ? "${t("Edit source","Sunting sumber")}" : "${t("New source","Sumber baharu")}";
  $("#submit").textContent = item ? "${t("Update reference","Kemas kini rujukan")}" : "${t("Add reference","Tambah rujukan")}";
  changeType();
  $("#author").focus();
}
const sentence = text => /[.?!]$/.test(text) ? text : text + ".";
function format(item, index) {
  const names = item.author.split(";").map(s => s.trim()).filter(Boolean);
  const last = names.pop();
  const authors = names.length ? names.join(", ") + " & " + last : last;
  const venue = [item.publication, item.volume, item.pages].filter(Boolean).join(", ");
  const text = $("#format").value === "date"
    ? sentence(authors) + " (" + item.year + "). " + sentence(item.title) + " " + sentence(venue)
    : "[" + (index + 1) + "] " + authors + ", “" + item.title + ",” " + venue + ", " + item.year + ".";
  return text + (item.locator ? " " + item.locator : "");
}
function render() {
  clearCopy();
  const entries = sources.slice();
  if ($("#format").value === "date") entries.sort((a,b) => a.author.localeCompare(b.author) || a.year - b.year);
  const list = $("#list");
  list.replaceChildren();
  $("#count").textContent = entries.length;
  $("#copy-all").disabled = !entries.length;
  if (!entries.length) list.append(el("p",{class:"muted"},"${t("Add a source to begin.","Tambah sumber untuk bermula.")}"));
  entries.forEach((item, index) => {
    const text = format(item, index);
    const tools = el("div", {class:"row"},
      action("${t("Copy","Salin")}", () => copyText(text)),
      action("${t("Edit","Sunting")}", () => edit(item)),
      action("${t("Remove","Buang")}", () => {
        sources.splice(sources.indexOf(item),1);
        if (editing === item) edit(null);
        render();
      }));
    list.append(el("article",{},el("p",{},text),tools));
  });
}
bindForm("#source", "#submit", () => {
  const item = Object.fromEntries(fields.map(key => [key, $("#" + key).value.trim()]));
  if (!item.author.split(";").some(name => name.trim()) || !item.title || !item.publication) {
    $("#problem").textContent = "${t("Complete the author, title and publication.","Lengkapkan penulis, tajuk dan penerbitan.")}";
    return;
  }
  if (item.kind !== "paper") item.volume = item.pages = "";
  if (item.kind !== "web" && /^10\.\d{4,9}\/\S+$/i.test(item.locator)) item.locator = "https://doi.org/" + item.locator;
  if ((item.locator || item.kind === "web") && !/^https?:\/\/[^\s/]+(?:\/\S*)?$/i.test(item.locator)) {
    $("#problem").textContent = "${t("Use a full web address or a DOI for a book or journal article.","Gunakan alamat web penuh atau DOI untuk buku atau artikel jurnal.")}";
    return;
  }
  if (editing) Object.assign(editing, item);
  else sources.push(item);
  edit(null);
  render();
});
$("#copy-all").addEventListener("click", () => copyText(Array.from(document.querySelectorAll("article p"), p => p.textContent).join("\n\n")));
$("#kind").addEventListener("change",changeType);
$("#format").addEventListener("change",render);
$("#clear").addEventListener("click",() => edit(null));
changeType();
render();
` };
}
