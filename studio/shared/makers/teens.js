function art(index) {
  const designs = [
    `<rect width="320" height="208" fill="#ff663b"/>
    <circle cx="154" cy="110" r="90" fill="#23193a"/>
    <g fill="none" stroke="#9d80e9" stroke-width="2">
      <circle cx="154" cy="110" r="78"/><circle cx="154" cy="110" r="70"/>
      <circle cx="154" cy="110" r="62"/><circle cx="154" cy="110" r="54"/>
    </g>
    <circle cx="154" cy="110" r="40" fill="#ffe667"/><circle cx="154" cy="110" r="8" fill="#23193a"/>
    <path d="M66 7Q66 60 15 60Q66 60 66 113Q66 60 117 60Q66 60 66 7ZM249 85Q249 148 187 148Q249 148 249 201Q249 148 311 148Q249 148 249 85Z" fill="#fff0c0"/>
    <path d="M232 38h39v35M45 140v34h38" fill="none" stroke="#fff0c0" stroke-width="10"/>`,
    `<rect width="320" height="208" fill="#eddefe"/>
    <g transform="translate(160 104)">
      ${Array.from({ length: 8 }, (_,i) => `<g transform="rotate(${i*45})"><path d="M0 0Q-70-85 0-118Q70-85 0 0Z" fill="${i%2 ? "#263caf" : "#9556ec"}"/><path d="M0-40Q-24-80 0-99Q24-80 0-40Z" fill="#fda65e"/></g>`).join("")}
      <circle r="42" fill="#fcdf70"/><path d="M0-32 8-8 31 0 8 8 0 32-8 8-31 0-8-8Z" fill="#332861"/>
    </g>`,
    `<rect width="320" height="208" fill="#4cc5ae"/>
    <circle cx="214" cy="67" r="46" fill="#ffeb87"/>
    <path d="M0 77 127 17 272 151 320 111V208H0Z" fill="#1b625c"/>
    <path d="M0 126 96 54 274 208H0Z" fill="#162f48"/>
    <path d="M0 194 230 115 320 102V208H0Z" fill="#ede4c9"/>
    <path d="M35 171h146l-10 30H19Zm186-31h46l19 60h-50Z" fill="#ff7249"/>
    <path d="M57 171v-25h73v25m100-30V62" fill="none" stroke="#191a3a" stroke-width="7"/>`,
  ];
  return `<svg viewBox="0 0 320 208" aria-hidden="true">${designs[index]}</svg>`;
}

export function poster(t) {
  const heading = "Festival Irama";
  const venue = t("Seni Hall · Ipoh", "Dewan Seni · Ipoh");
  const date = t("Saturday · 4 PM", "Sabtu · 4 petang");
  return {
    title: t("Gig poster studio", "Studio poster muzik"),
    label: t("Print club · Ipoh", "Kelab cetak · Ipoh"),
    intro: t("Design a poster for a local gig. Try a new palette and adjust the type to fit the bill.", "Reka poster untuk persembahan tempatan. Cuba palet baharu dan sesuaikan saiz tajuk."),
    body: `  <div class="pair">
    <section id="poster" data-theme="0">
      <div id="venue">${venue}</div>
      <h2 id="headline">${heading}</h2>
      <div class="record">${art(0)}</div>
      <strong id="date">${date}</strong>
    </section>
    <section class="panel stack" id="tools">
      <label>${t("Headline", "Tajuk")}<input id="title" maxlength="54" value="${heading}"></label>
      <label>${t("Venue", "Tempat")}<input id="place" maxlength="50" value="${venue}"></label>
      <label>${t("Date and time", "Tarikh dan masa")}<input id="when" maxlength="50" value="${date}"></label>
      <label>${t("Type size", "Saiz tulisan")}<input type="range" min="8" max="25" value="15" id="size"></label>
      <label>${t("Palette", "Palet")}<select id="theme"><option>${t("Chilli red", "Merah cili")}</option><option>${t("Pandan", "Pandan")}</option><option>${t("Dusk", "Senja")}</option></select></label>
      <button id="view" class="primary">${t("View poster", "Lihat poster")}</button>
    </section>
  </div>
  <button id="edit" hidden>← ${t("Edit poster", "Sunting poster")}</button>`,
    css: `
#poster { container-type: inline-size; display: grid; gap: 8px; align-content: space-between; padding: clamp(16px, 3vw, 32px); background: #ff663b; color: #21173b; border: 2px solid #21173b; box-shadow: 5px 6px #21173b; }
#poster[data-theme="1"] { background: #95f5be; }
#poster[data-theme="1"] svg { filter: hue-rotate(138deg); }
#poster[data-theme="2"] { color: #ffe990; background: #402f86; }
#poster[data-theme="2"] svg { filter: hue-rotate(242deg); }
#headline { font: 950 var(--size, 15cqw)/.95 system-ui,sans-serif; letter-spacing: -.065em; text-transform: uppercase; }
#venue, #date { border-block: 2px solid; padding: 6px 0; text-transform: uppercase; font: bold 5cqw/1.2 ui-monospace, monospace; }
.record { border: 2px solid; }
main.preview { max-width: 680px; }
.preview .pair { display: block; }
.preview header { display: none; }
#edit { margin: 22px auto; }
`,
    script: `
const poster = one("#poster");
for (const [input, target] of [["title", "headline"], ["place","venue"], ["when","date"]]) {
  one("#" + input).oninput = event => one("#" + target).textContent = event.target.value;
}
one("#size").oninput = event => poster.style.setProperty("--size", event.target.value + "cqw");
one("#theme").onchange = event => poster.dataset.theme = event.target.selectedIndex;
function preview(visible) {
  one("main").classList.toggle("preview", visible);
  one("#tools").hidden = visible;
  one("#edit").hidden = !visible;
  (visible ? poster : one("#tools")).scrollIntoView({ block: "start" });
}
one("#view").onclick = () => preview(true);
one("#edit").onclick = () => preview(false);
`,
  };
}

export function chat(t) {
  const rules = [
    [t("when","bila"),t("We meet every Wednesday at 3 pm.","Kami berjumpa setiap Rabu jam 3 petang.")],
    [t("where","mana"),t("Meet in the art room next to the library.","Kita jumpa di bilik seni di sebelah perpustakaan.")],
  ];
  return {
    title: t("Arts club chat", "Sembang kelab seni"),
    label: t("Offline prototype · Keyword replies", "Prototaip luar talian · Balasan kata kunci"),
    intro: t("Teach the demo a reply, then test it in the chat. Messages stay on this page.", "Cipta balasan dan uji dalam ruang sembang. Mesej kekal di halaman ini sahaja."),
    body: `  <div class="pair">
    <section class="chat panel stack">
      <h2><span aria-hidden="true">✿</span> ${t("Club desk", "Meja kelab")}</h2>
      <div id="log" role="log" aria-live="polite">
        <p>${t("Hi! Ask me when or where the club meets.", "Hai! Tanya saya bila atau di mana kelab bertemu.")}</p>
      </div>
      <div id="quick" class="bar"></div>
      <form id="ask" class="bar">
        <input id="message" maxlength="250" class="grow" required aria-label="${t("Message","Mesej")}" placeholder="${t("Your message","Mesej anda")}">
        <button class="primary" type="button" data-save>${t("Send", "Hantar")} ↑</button>
      </form>
    </section>
    <section class="panel stack">
      <h2>${t("Auto replies", "Balasan automatik")}</h2>
      <form id="teach" class="stack">
        <label>${t("Keyword", "Kata kunci")}<input id="keyword" maxlength="36" required placeholder="${t("fees", "yuran")}"></label>
        <label>${t("Reply", "Balasan")}<textarea id="answer" required maxlength="240" placeholder="${t("Membership is free.", "Keahlian percuma.")}"></textarea></label>
        <button class="primary" type="button" data-save>${t("Save reply", "Simpan balasan")}</button>
      </form>
      <div id="rules" class="stack"></div>
    </section>
  </div>`,
    css: `
.chat { background: #faf7ff; border-color: #b7a8da; }
.chat h2 span { color: var(--accent); font-size: 1.6rem; }
#log { display: flex; flex-direction: column; padding: 5px 2px; gap: 10px; height: clamp(140px, 36vh, 390px); overflow: auto; }
#log p { padding: 12px 15px; background: var(--tint); width: fit-content; max-width: 86%; border-radius: 18px 18px 18px 4px; }
#log p.mine { align-self: flex-end; border-radius: 18px 18px 4px; color: white; background: var(--accent); }
#quick button { min-height: 38px; border-radius: 22px; border-color: #ab95dd; color: var(--accent); }
#rules article { border-top: 1px solid var(--line); padding-top: 8px; }
`,
    script: `
const replies = new Map(${JSON.stringify(rules,null,2)});
const log = one("#log");
function send(message) {
  const text = message.trim();
  if (!text) return;
  const key = [...replies.keys()].sort((a,b) => b.length-a.length)
    .find(word => text.toLowerCase().includes(word));
  const answer = key ? replies.get(key) : "${t("I don't have a rule for that. Add a keyword and a reply.", "Tiada balasan untuk mesej itu. Tambah kata kunci dan balasan.")}";
  log.append(node("p", text, "mine"), node("p", answer));
  log.scrollTop = log.scrollHeight;
}
function showRules() {
  const quick = one("#quick"), list = one("#rules");
  quick.replaceChildren();
  list.replaceChildren();
  for (const [key,value] of replies) {
    const tryIt = node("button", key);
    tryIt.onclick = () => send(key);
    quick.append(tryIt);
    const row = node("article");
    const line = node("div", null, "bar split");
    const remove = node("button", "${t("Remove", "Buang")}");
    remove.onclick = () => { replies.delete(key); showRules(); };
    line.append(node("strong", key), remove);
    row.append(line, node("p", value, "muted"));
    list.append(row);
  }
}
bindForm(one("#teach"), form => {
  const key = one("#keyword").value.trim().toLowerCase();
  const value = one("#answer").value.trim();
  if (!key || !value) return;
  replies.set(key, value);
  form.reset();
  showRules();
});
bindForm(one("#ask"), form => {
  send(one("#message").value);
  form.reset();
  one("#message").focus();
});
showRules();
`,
  };
}

export function portfolio(t) {
  const titles = [t("Sound of Ipoh", "Bunyi Ipoh"), t("Eight petals", "Lapan kelopak"), t("By the river", "Di tepi sungai")];
  const captions = [
    t("An album cover built from a record and two flashes of stage light.", "Kulit album berasaskan piring hitam dan dua pancaran lampu pentas."),
    t("A flower repeats in eight directions, inspired by batik blocks.", "Bunga berulang dalam lapan arah, diinspirasikan oleh blok batik."),
    t("A quiet harbour made with cut paper and three layers of colour.", "Pelabuhan tenang daripada potongan kertas dengan tiga lapisan warna."),
  ];
  const types = [t("Music", "Muzik"), t("Pattern", "Corak"), t("Landscape", "Landskap")];
  const options = types.map(type => `<option>${type}</option>`).join("");
  return {
    title: t("Aina’s print room", "Ruang cetak Aina"),
    label: t("Portfolio · Perak", "Portfolio · Perak"),
    intro: t("Three experiments with rhythm, repetition and colour. Open a piece to read its story.", "Tiga eksperimen dengan irama, pengulangan dan warna. Buka karya untuk membaca ceritanya."),
    body: `  <div class="bar split tools">
    <select id="filter" aria-label="${t("Filter artwork", "Tapis karya")}"><option>${t("All works", "Semua karya")}</option>${options}</select>
    <button id="view" aria-pressed="false">${t("Exhibition", "Pameran")}</button>
    <button id="new" class="primary">+ ${t("New work", "Karya baharu")}</button>
  </div>
  <form class="panel stack" id="editor" hidden>
    <div class="grid">
      <label>${t("Title", "Tajuk")}<input id="title" maxlength="65" required></label>
      <label>${t("Cover design", "Reka bentuk muka depan")}<select id="design">${options}</select></label>
    </div>
    <label>${t("Story", "Cerita")}<textarea id="story" maxlength="320" required></textarea></label>
    <div class="bar">
      <button class="primary" type="button" data-save>${t("Save", "Simpan")}</button>
      <button id="cancel" type="button">${t("Cancel", "Batal")}</button>
    </div>
  </form>
  <div class="gallery">
${titles.map((title,i) => `    <article class="panel" data-design="${i}">
      ${art(i)}
      <details>
        <summary>${title}</summary>
        <p>${captions[i]}</p>
        <div class="bar">
          <button type="button" class="edit">${t("Edit work", "Sunting karya")}</button>
          <button type="button" class="first">${t("Move to front", "Alih ke depan")}</button>
        </div>
      </details>
    </article>`).join("\n")}
  </div>`,
    css: `
.tools { margin-bottom: 16px; }
#filter { width: auto; }
.gallery { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 185px),1fr)); align-items: start; }
.gallery article { padding: 0; overflow: hidden; border-color: #c2b6df; }
.exhibition .gallery article { grid-column: 1 / -1; }
.exhibition details .bar, .exhibition #new { display: none; }
details { padding: 14px; }
summary { font-size: 1.12rem; color: var(--accent); font-weight: 750; cursor: pointer; }
details p { font-size: .92rem; margin: 13px 0; }
#editor { margin-bottom: 20px; }
`,
    script: `
const covers = all("article svg").map(art => art.cloneNode(true));
const editor = one("#editor");
const filter = one("#filter");
let editing = null;
function applyFilter() {
  for (const work of all("article")) {
    work.hidden = filter.selectedIndex > 0 && Number(work.dataset.design) !== filter.selectedIndex-1;
  }
}
function edit(work) {
  editing = work;
  editor.hidden = false;
  one("#title").value = work ? work.querySelector("summary").textContent : "";
  one("#story").value = work ? work.querySelector("p").textContent : "";
  one("#design").selectedIndex = work ? Number(work.dataset.design) : 0;
  one("#title").focus();
}
function connect(work) {
  work.querySelector(".edit").onclick = () => edit(work);
  work.querySelector(".first").onclick = () => {
    one(".gallery").prepend(work);
    work.querySelector("summary").focus();
  };
}
bindForm(editor, () => {
  const work = editing || one("article").cloneNode(true);
  const index = one("#design").selectedIndex;
  work.dataset.design = index;
  work.querySelector("svg").replaceWith(covers[index].cloneNode(true));
  work.querySelector("summary").textContent = one("#title").value;
  work.querySelector("p").textContent = one("#story").value;
  if (!editing) {
    one(".gallery").prepend(work);
    connect(work);
  }
  editor.hidden = true;
  filter.selectedIndex = 0;
  applyFilter();
  work.querySelector("details").open = true;
  work.scrollIntoView({ block: "nearest" });
});
for (const work of all("article")) connect(work);
one("#new").onclick = () => edit(null);
one("#view").onclick = event => {
  const visible = one("main").classList.toggle("exhibition");
  event.currentTarget.setAttribute("aria-pressed", String(visible));
  if (visible) editor.hidden = true;
  for (const details of all("details")) details.open = visible;
};
one("#cancel").onclick = () => editor.hidden = true;
filter.onchange = applyFilter;
`,
  };
}
