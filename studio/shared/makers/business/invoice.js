export function invoice(t) {
  const title = t("Quotes & invoices", "Sebut harga & invois");
  const item = t("Description", "Keterangan");
  const qty = t("Qty", "Kuantiti");
  const unit = t("Unit price (RM)", "Harga seunit (RM)");
  return {
    title,
    body: `
<header class="row between">
  <div><div class="kicker">Laras • 01</div><h1>${title}</h1></div>
  <div class="row">
    <button id="view">${t("Print preview", "Pratonton cetak")}</button>
    <button class="primary" id="print">${t("Print document", "Cetak dokumen")}</button>
  </div>
</header>
<div class="workspace">
  <aside class="box stack">
    <h2>${t("Document details", "Butiran dokumen")}</h2>
    <label>${t("Type", "Jenis")}<select id="type"><option>${t("Quotation", "Sebut harga")}</option><option>${t("Invoice", "Invois")}</option></select></label>
    <label>${t("Reference", "Rujukan")}<input id="ref" maxlength="30" value="LR-026"></label>
    <label>${t("From", "Daripada")}<input id="from" maxlength="70" value="Atelier Laras"></label>
    <label>${t("Prepared for", "Disediakan untuk")}<input id="to" maxlength="70" value="Kedai Rona"></label>
    <label>${t("Issue date", "Tarikh dikeluarkan")}<input type="date" id="issued"></label>
    <label>${t("Notes", "Catatan")}<textarea rows="3" maxlength="400" id="notes">${t("Includes one round of revisions.", "Termasuk satu pusingan pindaan.")}</textarea></label>
  </aside>
  <article class="box stack">
    <section class="row between">
      <svg aria-hidden="true" viewBox="0 0 100 100" width="87" fill="none" stroke="currentColor">
        ${Array.from({length: 16}, (_, i) => `<ellipse cx="50" cy="50" rx="17" ry="46" transform="rotate(${i*11.25} 50 50)"/>`).join("")}
        <circle cx="50" cy="50" r="9" fill="#d5913f" stroke="none"/>
      </svg>
      <div class="right"><h2 id="heading"></h2><b id="reference"></b><p id="date"></p></div>
    </section>
    <section class="parties">
      <div><small>${t("Issued by", "Dikeluarkan oleh")}</small><h3 id="issuer"></h3></div>
      <div><small>${t("Prepared for", "Disediakan untuk")}</small><h3 id="recipient"></h3></div>
    </section>
    <div class="columns kicker"><span>${item}</span><span>${qty}</span><span>${unit}</span><span>${t("Amount", "Amaun")}</span></div>
    <div id="items"></div>
    <div class="row between">
      <button id="add">+ ${t("Add line", "Tambah baris")}</button>
      <div class="total"><small>${t("Total", "Jumlah")}</small><strong id="total" aria-live="polite"></strong></div>
    </div>
    <p id="error" role="alert"></p>
    <p id="memo"></p>
  </article>
</div>`,
    css: `
:root{--ink:#183153;--paper:#eceff3;--card:#fff;--line:#ced6de;--muted:#526478;--action:#193862;--radius:5px;--r:4px}
header{margin-bottom:25px}
h1,#heading{font-family:Georgia,serif;font-weight:500}
#heading{font-size:clamp(1.65rem,4vw,2.6rem)}
.workspace{display:grid;grid-template-columns:minmax(245px, .82fr) minmax(0,2fr);gap:24px;align-items:start}
aside.box{background:#f8f9fa;border:0}
article.box{padding:clamp(16px,3.6vw,42px);border-top:6px solid var(--ink);box-shadow:0 10px 32px #14274a0d;gap:24px}
.right{text-align:right}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:16px;border-top:1px solid var(--line);padding:20px 0 8px}
h3{letter-spacing:-.025em;margin-top:4px}
.columns,.line{display:grid;grid-template-columns:2fr .75fr 1.3fr 1.3fr 34px;align-items:center;gap:8px}
.columns{font-size:.68rem;letter-spacing:.05em;border-bottom:2px solid;padding-bottom:10px;margin-bottom:-24px}
.line{padding:14px 0;border-bottom:1px solid var(--line)}
.line input{font-size:.92rem;padding:7px;background:#f6f8fa}
.line label span,.line output small,.line .plain{display:none}
.line button{padding:4px;font-size:1.25rem}
.total{background:#edf2f8;padding:14px 20px;margin-left:auto}
.total strong{display:block;font-size:1.55rem;letter-spacing:-.035em}
#memo{white-space:pre-wrap;font-size:.88rem}
.preview aside,.preview article button,.preview .line label{display:none}
.preview .workspace{display:block;max-width:850px;margin:auto}
.preview .line .plain{display:block}
@media screen and (max-width:880px){.workspace{grid-template-columns:1fr}aside.box{grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))}aside h2{grid-column:1/-1}}
@media screen and (max-width:570px){
  .line{grid-template-columns:1fr 1fr}.line>:first-child{grid-column:1/-1}
  .columns{display:none}.line label span,.line output small{display:block;font-size:.72rem}.line button{justify-self:end;width:44px}
  .parties{grid-template-columns:1fr}.preview .line{grid-template-columns:1fr 1fr}.preview .plain:first-of-type,.preview output{grid-column:1/-1}.preview .plain:nth-of-type(2)::before{content:"${qty} × "}.right{text-align:left}
}
@media print{
  body{background:white}main{padding:0}header,aside.box,footer,button,.line label{display:none}
  .workspace{display:block}article.box{padding:0;border:0;box-shadow:none}.line .plain{display:block}
  .line,.total,.parties{break-inside:avoid}
}`,
    script: `
$("issued").value = localDay();
const lines = [];
function update() {
  $("heading").textContent = $("type").value;
  for (const [field, output] of [["ref","reference"],["from","issuer"],["to","recipient"],["issued","date"],["notes","memo"]]) {
    $(output).textContent = $(field).value;
  }
  let total = 0;
  let valid = ["ref","from","to","issued"].every(id => $(id).value.trim());
  for (const { name, count, price, amount, print, remove } of lines) {
    const cents = inSen(price.value);
    const units = Number(count.value);
    const ok = name.value.trim() && cents !== null && /^[1-9][0-9]{0,3}$/.test(count.value);
    if (ok) total += units * cents;
    else valid = false;
    amount.textContent = ok ? rm(units * cents) : "—";
    print[0].textContent = name.value;
    print[1].textContent = count.value;
    print[2].textContent = cents === null ? "—" : rm(cents);
    remove.disabled = lines.length === 1;
  }
  $("error").textContent = valid ? "" : "${t("Complete the details and each line. Use 1–9999 units and up to two decimals for prices.", "Lengkapkan butiran dan setiap baris. Gunakan 1–9999 unit dan harga sehingga dua tempat perpuluhan.")}";
  $("total").textContent = valid ? rm(total) : "—";
  $("print").disabled = !valid;
  $("add").disabled = lines.length >= 50;
}
function addLine(description, units, value) {
  const line = el("div", null, "line");
  function field(title, value, length, mode) {
    const label = el("label");
    const input = el("input");
    input.maxLength = length;
    input.inputMode = mode;
    input.value = value;
    label.append(el("span", title), input);
    input.setAttribute("aria-label", title);
    line.append(label);
    return input;
  }
  const name = field("${item}", description, 90, "text");
  const count = field("${qty}", units, 4, "numeric");
  const price = field("${unit}", value, 11, "decimal");
  const amount = el("strong");
  const output = el("output");
  output.append(el("small","${t("Amount", "Amaun")}"),amount);
  const print = [name,count,price].map(() => el("span", "", "plain"));
  const remove = button("×", () => {
    lines.splice(lines.findIndex(item => item.name === name), 1);
    line.remove();
    update();
  });
  remove.setAttribute("aria-label","${t("Remove line", "Buang baris")}");
  line.append(...print, output, remove);
  $("items").append(line);
  lines.push({ name, count, price, amount, print, remove });
  update();
  return name;
}
addLine("${t("Logo design", "Reka bentuk logo")}", 1, "850.00");
addLine("${t("Label artwork", "Rekaan label")}", 3, "125.00");
document.addEventListener("input", update);
$("add").onclick = () => addLine("", 1, "0.00").focus();
$("view").onclick = () => {
  const preview = document.body.classList.toggle("preview");
  $("view").textContent = preview ? "${t("Edit document", "Sunting dokumen")}" : "${t("Print preview", "Pratonton cetak")}";
};
$("print").onclick = () => window.print();`,
  };
}
