const form = document.getElementById("minat");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.getElementById("status");
  const button = form.querySelector("button[type=submit]");
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = "Sedang menyimpan pendaftaran…";
  try {
    const result = await window.StudioApp.request("enquiry", Object.fromEntries(new FormData(form)));
    status.textContent = "Minat anda telah direkodkan. Nombor rujukan " + result.id + ".";
    form.reset();
  } catch {
    status.textContent = "Pendaftaran belum disimpan. Semak sambungan anda dan cuba lagi.";
  } finally { button.disabled = false; }
});
