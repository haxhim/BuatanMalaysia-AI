// Times in the exercise are minutes after 08:00. The last passenger
// arrives at 08:07 and can board a bus leaving in the same minute.
export const arrivals = [1, 4, 7];
export const firstBus = arrivals.at(-1);
export const lastBus = 15;
export const referenceBus = 10;
export const average = (bus) =>
  arrivals.reduce((total, minute) => total + bus - minute, 0) / arrivals.length;
export const clock = (minute) => `08:${String(minute).padStart(2, "0")}`;

export const maxItems = 32;
export const titleLimit = 100;
export const questionLimit = 200;
export const noteLimit = 360;
export const maxBytes = 95 * 1024;

export function localDay() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 10);
}

function plusDays(day, amount) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function validDay(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000")) return false;
  const date = new Date(day + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function newItem(id, due, sample = "", milestone = false, status = "todo", bus = null) {
  return { id, due, sample, milestone, status, bus, title: sample ? null : "", note: "" };
}

function validBus(bus) {
  return Number.isInteger(bus) && bus >= firstBus && bus <= lastBus;
}

// A null title means the translated example is still in use. Never
// translate or regenerate a student's own text when the UI language changes.
export function readProject(value, today) {
  const project = {
    title: null,
    question: null,
    presentation: plusDays(today, 28),
    bus: 8,
    items: [
      newItem(1, today, "question", true, "done"),
      newItem(2, plusDays(today, 4), "compare", false, "doing"),
      newItem(3, plusDays(today, 10), "review", true),
      newItem(4, plusDays(today, 21), "report"),
    ],
  };
  if (!value || !Array.isArray(value.items)) return project;
  if (typeof value.title === "string") project.title = value.title.slice(0, titleLimit);
  if (typeof value.question === "string") project.question = value.question.slice(0, questionLimit);
  if (validDay(value.presentation)) project.presentation = value.presentation;
  if (validBus(value.bus)) project.bus = value.bus;
  const ids = new Set();
  project.items = value.items.slice(0, maxItems).flatMap((entry, i) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const bus = validBus(entry.bus) ? entry.bus : null;
    const sample = bus !== null ? "run" :
      ["question", "compare", "review", "report"].includes(entry.sample) ? entry.sample : "";
    if (!sample && typeof entry.title !== "string") return [];
    let id = Number.isSafeInteger(entry.id) && entry.id > 0 && entry.id < 1e9 ? entry.id : i + 1;
    while (ids.has(id)) id++;
    ids.add(id);
    return [{
      id, sample, bus,
      title: typeof entry.title === "string" ? entry.title.slice(0, titleLimit) : null,
      note: typeof entry.note === "string" ? entry.note.slice(0, noteLimit) : "",
      due: validDay(entry.due) ? entry.due : "",
      milestone: entry.milestone === true,
      status: ["todo", "doing", "done"].includes(entry.status) ? entry.status : "todo",
    }];
  });
  return project;
}

export function nextId(items) {
  let id = 1;
  while (items.some((item) => item.id === id)) id++;
  return id;
}

export function dateWarning(item, project, today, t) {
  if (!validDay(item.due)) return t("Set a due date");
  if (validDay(project.presentation) && item.due > project.presentation) return t("After presentation");
  if (item.status !== "done" && item.due < today) return t("Overdue");
  return "";
}
