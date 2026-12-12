export function research(t) {
  const examples = [
    [t("Pilot A · 8:10 bus", "Rintis A · Bas 8.10"), t("Three riders waited an average of six minutes.", "Tiga penumpang menunggu purata enam minit."), t("Small sample from one morning.", "Sampel kecil daripada satu pagi.")],
    [t("Model B · 8:08 bus", "Model B · Bas 8.08"), t("The same riders could save two minutes each.", "Penumpang yang sama boleh menjimatkan dua minit setiap seorang."), t("Check if any riders would miss the earlier departure.", "Semak jika ada penumpang yang akan terlepas bas awal.")],
  ];
  const statuses = [t("Reviewed", "Disemak"), t("To check", "Perlu disemak")];
  return {
    title: t("Evidence matrix", "Matriks bukti"),
    label: t("Campus mobility · Sample project", "Mobiliti kampus · Projek contoh"),
    intro: t("Trace every claim to its source and record its limits. The two bus studies below are fictional examples.", "Jejaki sumber dan batasan setiap dapatan. Dua kajian bas di bawah ialah contoh rekaan."),
    body: `  <section class="stack">
    <div class="bar">
      <input class="grow" id="search" type="search" aria-label="${t("Search evidence", "Cari bukti")}" placeholder="${t("Search evidence", "Cari bukti")}">
      <button id="pending" aria-pressed="false">${statuses[1]}</button>
      <button id="add" class="primary">+ ${t("Source", "Sumber")}</button>
    </div>
    <form class="panel stack" hidden>
      <label>${t("Source and page", "Sumber dan halaman")}<input id="source" maxlength="180" required></label>
      <div class="grid">
        <label>${t("Claim", "Dapatan")}<textarea id="claim" maxlength="400" required></textarea></label>
        <label>${t("Limit or next check", "Batasan atau semakan seterusnya")}<textarea id="limit" maxlength="400" required></textarea></label>
      </div>
      <div class="bar">
        <button class="primary" type="button" data-save>${t("Save", "Simpan")}</button>
        <button type="button" id="cancel">${t("Cancel", "Batal")}</button>
        <button type="button" id="remove">${t("Remove", "Buang")}</button>
      </div>
    </form>
    <p class="muted" role="status" id="count"></p>
    <div class="matrix">
${examples.map(([source,claim,limit],i) => `      <article class="panel stack">
        <div class="bar split">
          <h2>${source}</h2>
          <button class="edit">${t("Edit", "Sunting")}</button>
        </div>
        <div class="columns">
          <div><strong>${t("Claim", "Dapatan")}</strong><p class="claim">${claim}</p></div>
          <div><strong>${t("Limits", "Batasan")}</strong><p class="limit">${limit}</p></div>
        </div>
        <label>${t("Review", "Semakan")}
          <select>${statuses.map((s,j) => `<option${j===i ? " selected" : ""}>${s}</option>`).join("")}</select>
        </label>
      </article>`).join("\n")}
    </div>
  </section>`,
    css: `
.matrix { display: grid; gap: 14px; }
article { border-left: 5px solid var(--accent) !important; }
article.pending { border-left-color: #e59722 !important; }
article h2 { font-size: 1.18rem; }
.columns { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.columns strong { font-size: .78rem; text-transform: uppercase; letter-spacing: .07em; color: var(--accent); }
article label { display: flex; gap: 10px; align-items: center; }
article select { width: auto; }
@media (max-width: 460px) { .columns { grid-template-columns: 1fr; } }
`,
    script: `
const matrix = one(".matrix");
const blank = one("article").cloneNode(true);
const editor = one("form");
const pending = one("#pending");
let editing;
function refresh() {
  const query = one("#search").value.toLowerCase().trim();
  const rows = all("article");
  let shown = 0;
  for (const row of rows) {
    const unchecked = row.querySelector("select").selectedIndex === 1;
    row.classList.toggle("pending", unchecked);
    const content = ["h2", ".claim", ".limit"].map(s => row.querySelector(s).textContent).join(" ");
    row.hidden = !content.toLowerCase().includes(query) || (!unchecked && pending.ariaPressed === "true");
    if (!row.hidden) shown++;
  }
  one("#count").textContent = "${t("Sources shown", "Sumber dipaparkan")} " + shown + " / " + rows.length;
}
function edit(row) {
  editing = row;
  one("#source").value = row ? row.querySelector("h2").textContent : "";
  one("#claim").value = row ? row.querySelector(".claim").textContent : "";
  one("#limit").value = row ? row.querySelector(".limit").textContent : "";
  one("#remove").hidden = !row;
  editor.hidden = false;
  one("#source").focus();
}
bindForm(editor, () => {
  const row = editing || blank.cloneNode(true);
  row.querySelector("h2").textContent = one("#source").value;
  row.querySelector(".claim").textContent = one("#claim").value;
  row.querySelector(".limit").textContent = one("#limit").value;
  if (!editing) {
    row.querySelector("select").selectedIndex = 1;
    matrix.prepend(row);
  }
  one("#search").value = "";
  editor.hidden = true;
  refresh();
});
matrix.onclick = event => { if (event.target.matches(".edit")) edit(event.target.closest("article")); };
matrix.onchange = refresh;
one("#add").onclick = () => edit(null);
one("#cancel").onclick = () => editor.hidden = true;
one("#remove").onclick = () => { editing.remove(); editor.hidden = true; refresh(); };
one("#search").oninput = refresh;
pending.onclick = () => { pending.ariaPressed = String(pending.ariaPressed !== "true"); refresh(); };
refresh();
`,
  };
}

export function study(t) {
  const examples = [
    [t("What is the mean of 9, 6 and 3 minutes?", "Berapakah min bagi 9, 6 dan 3 minit?"),t("6 minutes. Divide the total of 18 by three.", "6 minit. Bahagikan jumlah 18 dengan tiga.")],
    [t("What is a sampling bias?", "Apakah bias persampelan?"),t("A selection process that systematically favours certain members of the population.", "Proses pemilihan yang secara sistematik memihak kepada anggota populasi tertentu.")],
    [t("How can an earlier bus increase waiting time?", "Bagaimanakah bas awal boleh menambah masa menunggu?"),t("A rider who misses it may wait an entire service interval.", "Penumpang yang terlepas bas mungkin menunggu sepanjang sela perkhidmatan.")],
  ];
  return {
    title: t("Recall lab", "Makmal ingatan"),
    label: t("Study deck · Methods", "Kad ulang kaji · Kaedah"),
    intro: t("Answer from memory before revealing each card. Put difficult questions back in the queue.", "Jawab daripada ingatan sebelum melihat jawapan. Ulang soalan yang sukar."),
    body: `  <div class="stack">
    <div class="bar split">
      <strong role="status" id="count"></strong>
      <button id="restart">↺ ${t("Restart", "Mula semula")}</button>
    </div>
    <div id="cards">
${examples.map(([q,a],i) => `      <article${i ? " hidden" : ""}>
        <h2>${q}</h2>
        <p hidden>${a}</p>
      </article>`).join("\n")}
      <h2 id="complete" role="status" hidden>${t("All cards recalled!", "Semua kad dikuasai!")}</h2>
    </div>
    <button class="primary" id="show">${t("Reveal answer", "Lihat jawapan")}</button>
    <div class="bar" hidden id="rate">
      <button class="grow" id="again">${t("Review again", "Ulang lagi")}</button>
      <button class="grow primary" id="known">✓ ${t("I knew it", "Saya ingat")}</button>
    </div>
    <details class="panel">
      <summary>+ ${t("Add a card", "Tambah kad")}</summary>
      <form class="stack">
        <label>${t("Question", "Soalan")}<input id="question" required maxlength="180"></label>
        <label>${t("Answer", "Jawapan")}<textarea id="answer" required maxlength="430"></textarea></label>
        <button class="primary" type="button" data-save>${t("Add to deck", "Masukkan kad")}</button>
      </form>
    </details>
  </div>`,
    css: `
#cards { display: grid; place-items: center; background: #153977; border-radius: 20px; border: 1px solid #143262; color: white; padding: clamp(22px, 5vw, 54px); min-height: 235px; text-align: center; box-shadow: 0 5px #a8cdff; }
#cards h2 { font: 600 clamp(1.45rem, 4vw, 2.4rem)/1.16 Georgia, serif; max-width: 30ch; }
#cards p { margin-top: 20px; padding-top: 20px; border-top: 1px solid #7398ca; color: #d1e9ff; }
summary { color: var(--accent); font-weight: 700; cursor: pointer; }
form { margin-top: 15px; }
`,
    script: `
let queue = all("article");
function refresh() {
  const cards = all("article");
  for (const card of cards) card.hidden = card !== queue[0];
  one("#complete").hidden = !!queue.length;
  one("#show").hidden = !queue.length || !queue[0].querySelector("p").hidden;
  one("#rate").hidden = !queue.length || !one("#show").hidden;
  one("#count").textContent = "${t("Recalled", "Dikuasai")} " + (cards.length - queue.length) + " / " + cards.length;
}
function rate(known) {
  const card = queue.shift();
  card.querySelector("p").hidden = true;
  if (!known) queue.push(card);
  refresh();
  one(queue.length ? "#show" : "#restart").focus();
}
one("#show").onclick = () => {
  queue[0].querySelector("p").hidden = false;
  refresh();
  one("#again").focus();
};
one("#known").onclick = () => rate(true);
one("#again").onclick = () => rate(false);
one("#restart").onclick = () => {
  queue = all("article");
  for (const card of queue) card.querySelector("p").hidden = true;
  refresh();
};
bindForm(one("form"), form => {
  const card = node("article");
  const answer = node("p", one("#answer").value);
  answer.hidden = true;
  card.append(node("h2", one("#question").value), answer);
  one("#cards").append(card);
  queue.push(card);
  form.reset();
  one("details").open = false;
  refresh();
});
refresh();
`,
  };
}

export function viva(t) {
  const questions = [
    t("Why did you study the campus bus service?", "Mengapa anda mengkaji perkhidmatan bas kampus?"),
    t("How did you select the participants?", "Bagaimanakah anda memilih peserta?"),
    t("Which result surprised you, and why?", "Dapatan manakah yang mengejutkan anda dan mengapa?"),
    t("What would you change in a larger study?", "Apakah yang akan anda ubah dalam kajian lebih besar?"),
  ];
  return {
    title: t("Viva rehearsal", "Latihan viva"),
    label: t("Oral exam · Campus transit", "Ujian lisan · Pengangkutan kampus"),
    intro: t("Pick a question. Speak your answer against the clock, then note one improvement.", "Pilih soalan. Jawab secara lisan mengikut masa, kemudian catat satu penambahbaikan."),
    body: `  <section class="panel stack">
    <div class="bar split">
      <strong id="count"></strong>
      <label>${t("Seconds", "Saat")}<select id="length"><option>30</option><option selected>60</option><option>90</option><option>120</option></select></label>
    </div>
    <div class="rehearsal">
      <div id="dial"><strong id="time" role="timer">1:00</strong></div>
      <div class="stack">
${questions.map((q,i) => `        <h2${i ? " hidden" : ""}>${q}</h2>`).join("\n")}
        <div class="bar">
          <button class="primary" id="play">${t("Start","Mula")}</button>
          <button id="reset">${t("Reset", "Set semula")}</button>
        </div>
        <p role="status" id="ended" hidden>${t("Time is up. Record your feedback below.", "Masa tamat. Catat maklum balas di bawah.")}</p>
      </div>
    </div>
    <label>${t("Notes for this question", "Catatan untuk soalan ini")}<textarea id="notes" maxlength="1000"></textarea></label>
    <div class="bar split">
      <button id="previous">← ${t("Back","Kembali")}</button>
      <button id="next">${t("Next", "Seterusnya")} →</button>
    </div>
  </section>`,
    css: `
.rehearsal { display: flex; align-items: center; gap: 24px; margin: 10px 0; }
#dial { display: grid; place-items: center; flex: none; width: clamp(112px, 22vw, 180px); aspect-ratio: 1; border-radius: 50%; background: conic-gradient(var(--accent) var(--value, 100%), var(--tint) 0); }
#time { display: grid; place-items: center; width: 86%; height: 86%; border-radius: inherit; background: white; font-size: clamp(1.5rem,5vw,2.55rem); letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
#ended { color: var(--accent); font-weight: 650; }
@media (max-width: 470px) { .rehearsal { flex-direction: column; } }
`,
    script: `
const questions = all("h2");
const notes = questions.map(() => "");
const play = one("#play");
const duration = () => Number(one("#length").value);
let index = 0, remaining, deadline, timer;
function display() {
  const seconds = Math.ceil(remaining);
  one("#time").textContent = Math.floor(seconds/60) + ":" + String(seconds%60).padStart(2,"0");
  one("#dial").style.setProperty("--value", remaining/duration()*100 + "%");
  one("#ended").hidden = remaining > 0;
  play.textContent = timer ? "${t("Pause", "Jeda")}" : remaining && remaining < duration() ? "${t("Resume","Sambung")}" : "${t("Start", "Mula")}";
}
function pause() {
  clearInterval(timer);
  timer = null;
  display();
}
function tick() {
  remaining = Math.max(0, (deadline - performance.now())/1000);
  if (!remaining) pause();
  else display();
}
function resetTimer() {
  remaining = duration();
  pause();
}
function show(i) {
  index = (i + questions.length) % questions.length;
  questions.forEach((question, j) => question.hidden = j !== index);
  one("#notes").value = notes[index];
  one("#count").textContent = "${t("Question", "Soalan")} " + (index + 1) + " / " + questions.length;
  resetTimer();
}
play.onclick = () => {
  if (timer) { tick(); return pause(); }
  deadline = performance.now() + (remaining || duration())*1000;
  timer = setInterval(tick, 100);
  tick();
};
one("#notes").oninput = event => notes[index] = event.target.value;
one("#previous").onclick = () => show(index-1);
one("#next").onclick = () => show(index+1);
one("#reset").onclick = resetTimer;
one("#length").onchange = resetTimer;
show(0);
`,
  };
}
