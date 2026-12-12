// Emit just the selected exercise. Static HTML also gives the visual editor
// access to each item when it disables scripts in the editable preview.
function quiz(items, t) {
  return {
    label: t("Questions answered", "Soalan dijawab"),
    guide: t(
      "Use one article per question. Put data-answer on the correct choice only. Try a wrong answer and check the explanation, then finish and check the score.",
      "Gunakan satu article untuk setiap soalan. Letakkan data-answer pada pilihan yang betul sahaja. Cuba jawapan yang salah, semak penerangan dan habiskan kuiz untuk melihat skor.",
    ),
    content: items.map((item, i) => `    <article${i ? " hidden" : ""}>
      <h2 tabindex="-1">${item.text}</h2>
      <div class="answers">
${item.choices.map((choice, j) => `        <button${j === item.answer ? " data-answer" : ""}><b aria-hidden="true">${String.fromCharCode(65+j)}</b><span>${choice}</span></button>`).join("\n")}
      </div>
      <section class="feedback" hidden>
        <strong class="correct">${t("Spot on!", "Tepat sekali!")}</strong>
        <strong class="incorrect">${t("The answer is", "Jawapan yang betul ialah")} <span></span></strong>
        <p>${item.detail}</p>
        <button class="primary">${i+1 === items.length ? t("See score", "Lihat skor") : t("Next question", "Soalan seterusnya")} →</button>
      </section>
    </article>`).join("\n"),
    finish: t("Quiz complete!", "Kuiz selesai!"),
    score: t("Your score", "Skor anda"),
    code: `  const questions = all("article");
  let score = 0;
  progress(0, questions.length);
  questions.forEach((question, i) => {
    const feedback = question.querySelector(".feedback");
    const answer = question.querySelector("[data-answer]");
    const options = question.querySelectorAll(".answers button");
    for (const option of options) {
      option.onclick = () => {
        const correct = option === answer;
        if (correct) score++;
        for (const button of options) button.disabled = true;
        answer.classList.add("right");
        answer.querySelector("b").textContent = "✓";
        if (!correct) {
          option.classList.add("wrong");
          option.querySelector("b").textContent = "×";
        }
        feedback.querySelector(".correct").hidden = !correct;
        feedback.querySelector(".incorrect").hidden = correct;
        feedback.querySelector(".incorrect span").textContent = answer.querySelector("span").textContent;
        feedback.hidden = false;
        progress(i + 1, questions.length);
        focusOn(feedback);
      };
    }
    feedback.querySelector("button").onclick = () => {
      question.hidden = true;
      if (questions[i+1]) {
        questions[i+1].hidden = false;
        focusOn(questions[i+1].querySelector("h2"));
      } else {
        one("#score").textContent = score + " / " + questions.length;
        complete(true);
        focusOn(one("#finish"));
      }
    };
  });`,
  };
}

function cards(items, t) {
  return {
    label: t("Cards mastered", "Kad dikuasai"),
    guide: t(
      "Each article is a flashcard. Edit the prompt in .front and the explanation in .back. Flip a card, send it to the end of the deck and mark it as mastered when it returns.",
      "Setiap article ialah kad imbas. Sunting soalan dalam .front dan penerangan dalam .back. Balikkan kad, alihkannya ke belakang dan tandakan sebagai dikuasai apabila kad itu muncul semula.",
    ),
    content: items.map((item,i) => `    <article${i ? " hidden" : ""}>
      <button class="flash" aria-expanded="false">
        <span class="front">${item.text}</span>
        <span class="back" hidden>${item.detail}</span>
        <small>↻ ${t("Flip card", "Balikkan kad")}</small>
      </button>
    </article>`).join("\n") + `
    <div id="rating" hidden>
      <button id="again">${t("Review again", "Ulang kaji lagi")}</button>
      <button id="got" class="primary">✓ ${t("Got it", "Saya faham")}</button>
    </div>`,
    finish: t("You mastered the deck!", "Semua kad dikuasai!"),
    code: `  const deck = all("article");
  const total = deck.length;
  progress(0, total);
  const rating = one("#rating");
  function turn(card, reveal) {
    card.querySelector(".front").hidden = reveal;
    card.querySelector(".back").hidden = !reveal;
    card.querySelector(".flash").setAttribute("aria-expanded", String(reveal));
    rating.hidden = !reveal;
    if (reveal) rating.scrollIntoView({ block: "nearest" });
  }
  for (const card of deck) {
    card.querySelector(".flash").onclick = () => turn(card, card.querySelector(".back").hidden);
  }
  function rate(mastered) {
    const card = deck.shift();
    card.hidden = true;
    turn(card, false);
    if (!mastered) deck.push(card);
    progress(total - deck.length, total);
    if (deck.length) {
      deck[0].hidden = false;
      focusOn(deck[0].querySelector(".flash"));
    } else {
      complete(true);
      focusOn(one("#finish"));
    }
  }
  one("#again").onclick = () => rate(false);
  one("#got").onclick = () => rate(true);`,
  };
}

function checklist(items, t) {
  return {
    label: t("Tasks completed", "Tugas selesai"),
    guide: t(
      "Each label contains a checkbox and a task. Check every task, then uncheck one to verify the progress bar.",
      "Setiap label mengandungi kotak semak dan tugas. Tandakan semua tugas, kemudian nyahpilih satu tugas untuk menyemak bar kemajuan.",
    ),
    content: items.map((item) => `    <label class="row">
      <input type="checkbox">
      <span><strong>${item.text}</strong><small>${item.detail}</small></span>
    </label>`).join("\n"),
    finish: t("All tasks complete!", "Semua tugas selesai!"),
    code: `  const boxes = all("input");
  function update() {
    const done = boxes.filter(box => box.checked).length;
    progress(done, boxes.length);
    complete(done === boxes.length);
  }
  for (const box of boxes) box.onchange = update;
  update();`,
  };
}

function budget(items, t) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  return {
    guide: t(
      "Edit the value of #limit and the .cost inputs in whole ringgit. Set costs above and below the limit and check the balance.",
      "Sunting nilai #limit dan input .cost dalam ringgit penuh. Tetapkan kos melebihi dan di bawah had untuk menyemak baki.",
    ),
    content: `    <div class="totals">
      <label>${t("Budget (RM)", "Bajet (RM)")}<input type="number" inputmode="numeric" id="limit" min="0" max="12000000" required value="${total}"></label>
      <div>${t("Expenses", "Perbelanjaan")}<strong id="spent"></strong></div>
      <div id="balance" role="status">
        <span id="left">${t("Remaining", "Baki")}</span>
        <span id="over" hidden>${t("Over budget", "Melebihi bajet")}</span>
        <strong id="remaining"></strong>
      </div>
    </div>
    <p class="error" role="alert" hidden>${t("Enter whole ringgit from 0 to 1,000,000 per item and up to 12,000,000 for the budget.", "Masukkan ringgit penuh dari 0 hingga 1,000,000 setiap item dan hingga 12,000,000 untuk bajet.")}</p>
${items.map((item) => `    <label class="row">
      <span><strong>${item.text}</strong><small>${item.detail}</small></span>
      <span class="amount">RM <input type="number" inputmode="numeric" class="cost" min="0" max="1000000" required value="${item.amount}"></span>
    </label>`).join("\n")}`,
    code: `  const money = amount => "RM " + amount.toLocaleString("${t("en-MY", "ms-MY")}");
  function calculate() {
    const invalid = all("input").some(field => !field.validity.valid);
    const spent = all(".cost").reduce((sum, field) => sum + field.valueAsNumber, 0);
    const balance = one("#limit").valueAsNumber - spent;
    const over = !invalid && balance < 0;
    one(".error").hidden = !invalid;
    one("#spent").textContent = invalid ? "—" : money(spent);
    one("#remaining").textContent = invalid ? "—" : money(Math.abs(balance));
    one("#balance").classList.toggle("excess", over);
    one("#left").hidden = over;
    one("#over").hidden = !over;
  }
  for (const field of all("input")) field.oninput = calculate;
  calculate();`,
  };
}

function board(items, t) {
  const lanes = [t("To do", "Belum mula"), t("In progress", "Sedang dibuat"), t("Done", "Selesai")];
  const options = lanes.map((lane) => `<option>${lane}</option>`).join("");
  const tasks = items.map((item) => `        <article>
          <label><strong>${item.text}</strong><small>${item.detail}</small>
            <select>${options}</select>
          </label>
        </article>`).join("\n");
  return {
    label: t("Tasks completed", "Tugas selesai"),
    guide: t(
      "Add an article to the first .lane for each task. Keep the select options in lane order. Move tasks between columns and check the counts.",
      "Tambah satu article dalam .lane pertama bagi setiap tugas. Kekalkan susunan pilihan select mengikut lajur. Alihkan tugas antara lajur dan semak bilangannya.",
    ),
    content: `    <div class="board">
${lanes.map((lane,i) => `      <section class="lane">
        <h2>${lane} <span>${i ? 0 : items.length}</span></h2>
${i ? "" : tasks}
      </section>`).join("\n")}
    </div>`,
    finish: t("Board complete!", "Semua tugas selesai!"),
    code: `  const lanes = all(".lane");
  function update() {
    const total = all("article").length;
    const done = lanes[2].querySelectorAll("article").length;
    for (const lane of lanes) {
      lane.querySelector("h2 span").textContent = lane.querySelectorAll("article").length;
    }
    progress(done, total);
    complete(done === total);
  }
  for (const select of all("select")) {
    select.onchange = () => {
      lanes[select.selectedIndex].append(select.closest("article"));
      update();
      focusOn(select);
    };
  }
  update();`,
  };
}

function sequence(items, t) {
  return {
    label: t("Steps in place", "Langkah betul"),
    guide: t(
      "Write the steps in the correct order in the ordered list. The script shuffles them on each reset. Move a step with the arrows and check the order.",
      "Tulis langkah dalam urutan yang betul di dalam senarai bernombor. Skrip akan mengocok langkah setiap kali aktiviti dimulakan semula. Alihkan langkah dengan anak panah dan semak urutan.",
    ),
    content: `    <ol>
${items.map((item) => `      <li class="row">
        <span><strong>${item.text}</strong><small hidden>${item.detail}</small></span>
        <div>
          <button class="up" aria-label="${t("Move up", "Alih ke atas")} · ${item.text}">↑</button>
          <button class="down" aria-label="${t("Move down", "Alih ke bawah")} · ${item.text}">↓</button>
        </div>
      </li>`).join("\n")}
    </ol>
    <button id="check" class="primary">${t("Check order", "Semak urutan")} →</button>
    <p id="hint" role="status" hidden>${t("Move the steps marked × and try again.", "Alihkan langkah bertanda × dan cuba lagi.")}</p>`,
    finish: t("Everything in order!", "Urutan tepat!"),
    code: `  const answer = all("li");
  const order = [...answer];
  for (let i = order.length-1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((row, i) => row === answer[i])) order.push(order.shift());
  one("ol").append(...order);
  function update(check) {
    let correct = 0;
    all("li").forEach((row, i) => {
      const right = check && answer[i] === row;
      if (right) correct++;
      row.classList.toggle("right", right);
      row.classList.toggle("wrong", check && !right);
      row.querySelector("small").hidden = !right;
      row.querySelector(".up").disabled = !i;
      row.querySelector(".down").disabled = i === answer.length - 1;
    });
    one("#hint").hidden = !check || correct === answer.length;
    progress(correct, answer.length);
    complete(correct === answer.length);
  }
  for (const row of answer) {
    for (const button of row.querySelectorAll("button")) {
      button.onclick = () => {
        if (button.matches(".up")) row.previousElementSibling.before(row);
        else row.nextElementSibling.after(row);
        update(false);
        focusOn(button.disabled ? row.querySelector("button:enabled") : button);
      };
    }
  }
  one("#check").onclick = () => update(true);
  update(false);`,
  };
}

const activities = { quiz, cards, checklist, budget, board, sequence };

export function activityPage(kind, items, t) {
  if (!Object.hasOwn(activities, kind)) throw new RangeError("Unknown module template.");
  const { label, guide, content, code, finish, score } = activities[kind](items, t);
  const meter = label ? `    <div class="meter">
      <label for="progress">${label}</label>
      <progress id="progress" value="0" max="${items.length}"></progress>
      <strong id="count" role="status">0 / ${items.length}</strong>
    </div>
` : "";
  const result = finish ? `
    <section id="finish" role="status" hidden>
      <strong>★ ${finish}</strong>${score ? `<p>${score} <b id="score"></b></p>` : ""}
      <button class="primary" id="repeat">${t("Start again", "Mula semula")}</button>
    </section>` : "";
  const script = `"use strict";

const original = document.getElementById("activity").cloneNode(true);
function focusOn(element) {
  if (element.tabIndex < 0) element.tabIndex = -1;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: "nearest" });
}
function reset() {
  document.getElementById("activity").replaceWith(original.cloneNode(true));
  start();
  focusOn(document.querySelector("h1"));
}
function start() {
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
${label ? `  function progress(done, total) {
    one("#progress").max = total;
    one("#progress").value = done;
    one("#count").textContent = done + " / " + total;
  }
  function complete(done) {
    one("#finish").hidden = !done;
    document.body.classList.toggle("complete", done);
  }
  one("#repeat").onclick = reset;
  complete(false);
` : ""}
${code}
}
document.getElementById("reset").onclick = reset;
start();
`;
  return { content: meter + content + result, script, guide };
}
