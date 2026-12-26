const one = (q) => document.querySelector(q);
const action = (type, value) => window.desktop.action(type, value);
const button = (key) => one('[data-action="' + key + '"]');
const labels = [...document.querySelectorAll("[data-ms]")].map((el) => [
  el,
  el.textContent,
]);
const problems = {
  "docker-missing": [
    "Install Docker with Compose, or enter a running Studio port.",
    "Pasang Docker dengan Compose atau masukkan port Studio yang aktif.",
  ],
  docker: ["Start Docker and scan again.", "Mulakan Docker dan cari semula."],
  remote: ["Select a local Docker context.", "Pilih konteks Docker tempatan."],
  port: [
    "Choose a port between 1024 and 65535.",
    "Pilih port antara 1024 dan 65535.",
  ],
  manual: [
    "Start this installation with its original launcher.",
    "Mulakan pemasangan ini menggunakan pelancar asal.",
  ],
  exists: [
    "Studio already exists. Scan again to select it.",
    "Studio sudah ada. Cari semula untuk memilihnya.",
  ],
  volume: [
    "Studio data already exists. Start the original installation before connecting.",
    "Data Studio sudah ada. Mulakan pemasangan asal sebelum menyambung.",
  ],
  unavailable: [
    "No Studio response. Check the port and Docker status.",
    "Studio tidak memberi respons. Semak port dan status Docker.",
  ],
  create: [
    "Check your network, Docker Compose and port 4173. Scan again before retrying.",
    "Semak rangkaian, Docker Compose dan port 4173. Cari semula sebelum mencuba lagi.",
  ],
  occupied: [
    "Private port 16483 is in use. Existing routing is unchanged.",
    "Port peribadi 16483 sedang digunakan. Tetapan asal dikekalkan.",
  ],
  tailscale: [
    "Check the Tailscale CLI, sign-in and HTTPS Serve settings.",
    "Semak CLI Tailscale, log masuk dan tetapan HTTPS Serve.",
  ],
};
for (const svg of document.querySelectorAll("svg"))
  svg.setAttribute("viewBox", "0 0 24 24");
for (const el of document.querySelectorAll("[data-action]"))
  el.onclick = () => action(el.dataset.action, el.dataset.value);
one("form").onsubmit = (e) => {
  e.preventDefault();
  action("open", one("#port").value);
};
document.onkeydown = (e) => {
  if (e.key === "Escape" && !button("resume").hidden) action("resume");
};
let previous;
window.desktop.listen((s) => {
  const ms = s.lang === "ms";
  const text = (en, my) => (ms ? my : en);
  document.documentElement.lang = s.lang;
  document.body.classList.toggle("mac", s.mac);
  for (const [el, en] of labels) el.textContent = text(en, el.dataset.ms);
  for (const el of document.querySelectorAll("[data-tip]")) {
    el.title = text(...el.dataset.tip.split("|"));
    el.setAttribute("aria-label", el.title);
  }
  for (const id of ["loading", "choose", "phone"])
    one("#" + id).hidden = s.screen !== id;
  one("main").hidden = s.screen === "studio";
  button("lang").textContent = ms ? "EN" : "BM";
  button("resume").hidden =
    !s.connected || s.screen === "loading" || s.screen === "studio";
  button("phone").classList.toggle("active", !!s.active);
  for (const key of ["phone", "browser", "reload"])
    button(key).disabled = !s.connected;
  button("back").disabled = !s.back;
  button("forward").disabled = !s.forward;
  button("pair").disabled = !!s.busy;
  one("#status").textContent = s.connected
    ? "127.0.0.1:" + s.port
    : text("Local", "Tempatan");
  one("#version").textContent = "· " + s.version;
  one("#error").hidden = !s.problem;
  one("#error").textContent = s.problem ? text(...problems[s.problem]) : "";
  one("#intro").hidden = !!s.active;
  one("#active").hidden = !s.active;
  one("#qr").hidden = !s.qr;
  if (s.qr) one("#qr").src = s.qr;
  else one("#qr").removeAttribute("src");
  one("#paired").hidden = !s.paired;
  if (s.screen === "choose") {
    if (s.screen !== previous)
      one("#port").value = s.port || s.hosts[0]?.port || 4173;
    one("#hosts").replaceChildren(
      ...s.hosts.map((h) => {
        const el = document.createElement("button");
        el.textContent =
          h.project +
          " · " +
          h.port +
          "   " +
          (h.running ? text("Open", "Buka") : text("Start", "Mulakan")) +
          " →";
        el.onclick = () => action("open", h.port);
        return el;
      }),
    );
    button("create").disabled = !!s.hosts.length;
  }
  previous = s.screen;
});
