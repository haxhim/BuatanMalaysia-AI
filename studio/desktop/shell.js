const one = (q) => document.querySelector(q);
const action = (type, value) => window.desktop.action(type, value);
const button = (key) => one('[data-action="' + key + '"]');
const labels = [...document.querySelectorAll("[data-ms]")].map((el) => [
  el,
  el.textContent,
]);
const problems = {
  unavailable: [
    "Check that the app is installed and your workspace folder is writable, then try again.",
    "Pastikan aplikasi dipasang dan folder ruang kerja boleh ditulis. Kemudian cuba lagi.",
  ],
  network: [
    "Check your private network and firewall, then reopen Phone.",
    "Semak rangkaian peribadi dan tembok api, kemudian buka semula Telefon.",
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
  el.onclick = () =>
    action(
      el.dataset.action,
      el.dataset.value === "lan" ? one("#network").value : el.dataset.value,
    );
document.onkeydown = (e) => {
  if (e.key === "Escape" && !button("resume").hidden) action("resume");
};
let networkList;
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
  for (const id of ["loading", "failed", "stopped", "phone"])
    one("#" + id).hidden = s.screen !== id;
  one("main").hidden = s.screen === "studio";
  button("lang").textContent = ms ? "EN" : "BM";
  button("resume").hidden = !s.connected || s.screen !== "phone";
  button("phone").classList.toggle("active", !!s.active);
  for (const key of ["phone", "reload"]) button(key).disabled = !s.connected;
  button("back").disabled = !s.back;
  button("forward").disabled = !s.forward;
  button("start").hidden = !["failed", "stopped"].includes(s.screen);
  const available = s.networks || [];
  const network = one("#network");
  if (JSON.stringify(available) !== networkList) {
    network.replaceChildren(
      ...available.map(
        (item) => new Option(item.name + " · " + item.address, item.address),
      ),
    );
    networkList = JSON.stringify(available);
  }
  one("#no-net").hidden = !!available.length;
  network.hidden = !available.length;
  one("[data-value=lan]").hidden = !available.length;
  for (const item of document.querySelectorAll("[data-action=pair]"))
    item.disabled = !!s.busy;
  one("#tls").hidden = !s.fingerprint;
  one("#fingerprint").textContent = s.fingerprint || "";
  one("#error").hidden = !s.problem;
  one("#error").textContent = s.problem ? text(...problems[s.problem]) : "";
  one("#intro").hidden = !!s.active;
  one("#active").hidden = !s.active;
  one("#qr").hidden = !s.qr;
  if (s.qr) one("#qr").src = s.qr;
  else one("#qr").removeAttribute("src");
  one("#paired").hidden = !s.paired;
});
