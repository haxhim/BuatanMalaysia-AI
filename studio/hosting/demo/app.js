const get = (id) => document.getElementById(id);
const drinks = { teh: "Teh tarik", kopi: "Kopi O", milo: "Milo ais" };
let ms = false,
  busy = false,
  state = null,
  failed = false;
const t = (en, my) => (ms ? my : en);
const options = Object.entries(drinks).map(([key, name]) => {
  const button = document.createElement("button");
  button.className = "option";
  button.innerHTML =
    '<span aria-hidden="true" class="mark"></span><span>' +
    name +
    '</span><span class="percent"></span>';
  button.onclick = () => load(key);
  get("options").append(button);
  return { key, button };
});
function paint() {
  document.documentElement.lang = ms ? "ms" : "en";
  get("language").textContent = t("Bahasa Melayu", "English");
  get("language").lang = t("ms", "en");
  get("eyebrow").textContent = t("THE KOPITIAM POLL", "UNDIAN KOPITIAM");
  get("title").innerHTML = t(
    "What’s your<br>usual order?",
    "Selalu pesan<br>air apa?",
  );
  get("intro").textContent = t(
    "Pick a drink to add your vote.",
    "Pilih minuman untuk mengundi.",
  );
  get("results").textContent = t("Live results", "Keputusan semasa");
  get("footer").textContent = t(
    "A Buma Serverless demo · One vote per browser session",
    "Demo Buma Serverless · Satu undian bagi setiap sesi pelayar",
  );
  const count = state
    ? Object.values(state.totals).reduce((a, b) => a + b, 0)
    : 0;
  get("total").textContent = state
    ? count + t(count === 1 ? " vote" : " votes", " undian")
    : "—";
  get("refresh").textContent = t("Refresh", "Muat semula");
  get("refresh").disabled = busy;
  for (const { key, button } of options) {
    const pct =
      (count ? Math.round((100 * state.totals[key]) / count) : 0) + "%";
    button.disabled = busy || !state;
    const chosen = state?.choice === key;
    button.setAttribute("aria-pressed", String(chosen));
    button.querySelector(".mark").textContent = chosen ? "✓" : "";
    button.querySelector(".percent").textContent = state ? pct : "—";
    button.style.setProperty("--pct", pct);
  }
  get("note").textContent = failed
    ? t(
        "Couldn’t sync. Try refreshing.",
        "Gagal disegerakkan. Cuba muat semula.",
      )
    : busy
      ? t("Updating…", "Mengemas kini…")
      : state?.choice
        ? t(
            "Vote saved. You can change it.",
            "Undian disimpan. Anda boleh mengubahnya.",
          )
        : "";
}
async function load(choice) {
  if (busy) return;
  busy = true;
  failed = false;
  paint();
  try {
    state = await StudioApp.request(
      choice ? "poll.vote" : "poll.results",
      choice ? { choice } : {},
    );
  } catch {
    failed = true;
  } finally {
    busy = false;
    paint();
  }
}
get("language").onclick = () => {
  ms = !ms;
  paint();
};
get("refresh").onclick = () => load();
load();
