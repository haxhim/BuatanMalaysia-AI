// Editable source returned by the deterministic test provider for a membership project.
export const attendancePrompt =
  "Tambah jadual kehadiran dan tugasan untuk ahli kelas Merlimau.";
export const attendanceSchema = {
  version: 1,
  tables: {
    attendance: {
      label: "Kehadiran",
      access: "private",
      fields: {
        day: { label: "Tarikh", type: "date", required: true },
        status: {
          label: "Status",
          type: "enum",
          choices: ["hadir", "tidak_hadir"],
          required: true,
        },
      },
    },
    assignments: {
      label: "Tugasan",
      access: "members",
      fields: {
        title: { label: "Tajuk tugasan", type: "text", required: true },
      },
    },
  },
};

const html = `<!doctype html>
<html lang="ms">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kehadiran ahli · Kelas Merlimau</title><link rel="stylesheet" href="../assets/site.css"></head>
<body>
<header class="wrap"><nav aria-label="Navigasi kelas"><a href="../index.html">Kelas Merlimau</a></nav></header>
<main class="wrap section"><h1>Kehadiran ahli</h1>
<p id="feedback" role="status" aria-live="polite"></p>
<div id="guest" hidden><p>Log masuk untuk merekod kehadiran dan melihat tugasan.</p>
<a class="button" href="signup.html">Daftar ahli</a> <a href="login.html">Log masuk ahli</a></div>
<div id="member" hidden><form id="attendance">
<label class="field"><span>Tarikh kehadiran</span><input required name="day" type="date"></label>
<label class="field"><span>Status kehadiran</span><select name="status" required>
<option value="hadir">Hadir</option><option value="tidak_hadir">Tidak hadir</option></select></label>
<button type="submit" class="button">Simpan kehadiran</button></form>
<section><h2>Rekod saya</h2><ul id="records" aria-label="Rekod kehadiran"></ul></section>
<section><h2>Tugasan kelas</h2><ul id="assignments" aria-label="Tugasan kelas"></ul></section></div>
</main><script src="../assets/kehadiran.js"></script></body></html>\n`;

const script = `const app = window.StudioApp;
const byId = (id) => document.getElementById(id);
const feedback = byId("feedback");
function show(target, rows, describe, empty) {
  target.replaceChildren();
  for (const line of rows.length ? rows.map(row => describe(row.data)) : [empty]) {
    const item = document.createElement("li");
    item.textContent = line;
    target.append(item);
  }
}
async function load() {
  const [attendance, assignments] = await Promise.all([
    app.request("tables.list", { table: "attendance", offset: 0, limit: 30 }),
    app.request("tables.list", { table: "assignments", offset: 0, limit: 30 }),
  ]);
  show(byId("records"), attendance.rows,
    row => row.day + " · " + (row.status === "hadir" ? "Hadir" : "Tidak hadir"), "Belum ada rekod kehadiran.");
  show(byId("assignments"), assignments.rows, row => row.title, "Belum ada tugasan.");
}
async function start() {
  const { user } = await app.request("session");
  byId("guest").hidden = Boolean(user);
  if (!user) return;
  const form = byId("attendance");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    if (button.disabled || !form.reportValidity()) return;
    button.disabled = true;
    try {
      await app.request("tables.create", { table: "attendance", data: Object.fromEntries(new FormData(form)) });
      await load();
      feedback.textContent = "Kehadiran disimpan.";
    } catch {
      feedback.textContent = "Kehadiran tidak dapat disimpan. Cuba lagi.";
    } finally { button.disabled = false; }
  });
  await load();
  byId("member").hidden = false;
}
start().catch(() => { feedback.textContent = "Rekod kelas tidak dapat dimuatkan."; });
`;

export function attendanceProposal() {
  const entry = (path) =>
    '<section class="section wrap"><a class="button" href="' +
    path +
    '">Buka kehadiran</a></section></main>';
  return {
    summary:
      "Menambah kehadiran peribadi dan tugasan yang boleh dibaca oleh ahli kelas.",
    files: [
      {
        name: "database/schema.json",
        content: JSON.stringify(attendanceSchema, null, 2) + "\n",
      },
      { name: "pages/kehadiran.html", content: html },
      { name: "assets/kehadiran.js", content: script },
    ],
    edits: [
      {
        name: "index.html",
        find: "</main>",
        replace: entry("pages/kehadiran.html"),
      },
      {
        name: "pages/dashboard.html",
        find: "</main>",
        replace: entry("kehadiran.html"),
      },
    ],
  };
}
