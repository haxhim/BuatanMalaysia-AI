export const MAX_BYTES = 95 * 1024;
export const MIN_DATE = "1900-01-01";
export const MAX_DATE = "9999-12-31";

export const channels = {
  sales: ["Shopee", "TikTok Shop", "Lazada", "WhatsApp", "Web store", "In person", "Other"],
  posts: ["Instagram", "TikTok", "Facebook", "WhatsApp", "YouTube", "Shopee", "Other"],
};
export const categories = ["Supplies", "Packaging", "Delivery", "Marketing", "Platform fees", "Other"];
export const statuses = {
  sales: { paid: "Paid", pending: "Pending" },
  posts: { draft: "Draft", ready: "Ready", published: "Published" },
};

// Keep calendar days in Malaysia independent of the computer's time zone.
export const todayMY = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
export const dayOf = (month, n) => month + "-" + String(n).padStart(2, "0");
export function shiftMonth(month, delta) {
  const date = new Date(month + "-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}
export function monthDays(month) {
  const date = new Date(month + "-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.getUTCDate();
}
export function validDate(s) {
  return typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)
    && s >= MIN_DATE && s <= MAX_DATE && Number(s.slice(-2)) <= monthDays(s.slice(0, 7));
}
export function formatDay(date, lang, fields = { day: "numeric", month: "short" }) {
  return new Date(date + "T00:00:00Z").toLocaleDateString(
    lang === "ms" ? "ms-MY" : "en-GB", { timeZone: "UTC", ...fields },
  );
}

// Parse decimal text directly. Never round an over-precise price or store floats.
const maxSen = 9999999999;
export function parseRM(text) {
  const match = /^(\d{1,8}|\d{1,2}(?:,\d{3}){1,2}|\d{3},\d{3})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const amount = Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return amount <= maxSen ? amount : null;
}
export const decimal = (sen) => Math.floor(sen / 100) + "." + String(sen % 100).padStart(2, "0");
export const rm = (sen) => "RM " + decimal(sen).replace(/\B(?=(\d{3})+\.)/g, ",");
export const net = (row) => row.amountSen - (row.returnSen || 0);
export const total = (rows) => rows.reduce((sum, row) => sum + net(row), 0);

const validText = (v, max) => typeof v === "string" && v.trim() && v.length <= max;
const validSen = (v) => Number.isSafeInteger(v) && v >= 0 && v <= maxSen;
export function validRow(group, row) {
  if (!row || !validText(row.id, 64) || !validText(row.title, 80) || !validDate(row.date)) return false;
  if (group === "posts") {
    return channels.posts.includes(row.channel) && typeof row.status === "string" && Object.hasOwn(statuses.posts, row.status)
      && typeof row.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)
      && validText(row.caption, 1500);
  }
  if (!validSen(row.amountSen) || !row.amountSen) return false;
  if (group === "expenses") return categories.includes(row.category) && !row.returnSen && row.status === undefined;
  return channels.sales.includes(row.channel) && typeof row.status === "string" && Object.hasOwn(statuses.sales, row.status)
    && validSen(row.returnSen ?? 0) && (!row.returnSen || (row.status === "paid" && row.returnSen <= row.amountSen));
}

// Read only known fields in the UI. Avoid replacing unreadable data on the next save.
export function readBooks(value) {
  let damaged = !value || typeof value !== "object" || Array.isArray(value);
  const books = {};
  for (const group of ["sales", "expenses", "posts"]) {
    const rows = value?.[group];
    const seen = new Set();
    if (rows !== undefined && !Array.isArray(rows)) damaged = true;
    books[group] = (Array.isArray(rows) ? rows : []).filter((row) => {
      if (!validRow(group, row) || seen.has(row.id)) {
        damaged = true;
        return false;
      }
      seen.add(row.id);
      return true;
    });
  }
  return { books, damaged };
}

export function breakdown(rows, sales) {
  const amounts = new Map();
  for (const row of rows) {
    if (sales && row.status !== "paid") continue;
    const name = sales ? row.title : row.category;
    amounts.set(name, (amounts.get(name) || 0) + net(row));
  }
  return [...amounts.entries()].sort((a, b) => b[1] - a[1]);
}

// Each bucket covers the labelled dates within one month, including leap days.
export function byDate(rows, month) {
  const days = monthDays(month);
  const groups = Array.from({ length: Math.ceil(days / 7) }, (_, index) => ({
    first: index * 7 + 1, last: Math.min(index * 7 + 7, days), paid: 0, pending: 0,
  }));
  for (const row of rows) {
    const group = groups[Math.floor((Number(row.date.slice(-2)) - 1) / 7)];
    if (row.status === "pending") group.pending += net(row);
    else group.paid += net(row);
  }
  return groups;
}

export function demoBooks(month, t) {
  const date = (n) => dayOf(month, n);
  const tart = t("Pineapple tarts"), semperit = t("Semperit biscuits"), bahulu = t("Kuih bahulu");
  return {
    sales: [
      [2, tart, 12000, "Shopee"], [5, semperit, 9000, "WhatsApp"],
      [9, bahulu, 6400, "Web store"], [12, tart, 12000, "Shopee"],
      [16, bahulu, 4800, "TikTok Shop", "pending"], [18, semperit, 12000, "WhatsApp"],
      [22, bahulu, 8000, "Shopee"], [25, tart, 6000, "Lazada", "pending"],
    ].map(([d, title, amountSen, channel, status = "paid"]) => ({
      id: "s" + d, date: date(d), title, amountSen, channel, status, returnSen: 0,
    })),
    expenses: [
      [2, t("Flour and butter"), 8350, "Supplies"], [11, t("Biscuit tins"), 3200, "Packaging"],
      [17, t("Courier"), 2450, "Delivery"], [24, t("Gift boxes"), 1200, "Packaging"],
    ].map(([d, title, amountSen, category]) => ({
      id: "e" + d, date: date(d), title, amountSen, category,
    })),
    posts: [
      [5, tart, "10:00", "Instagram", "published", t("Fresh pineapple tarts, baked in small batches. Which tin would you pick?")],
      [18, semperit, "15:30", "TikTok", "ready", t("Watch us pipe each buttery semperit flower by hand.")],
      [26, bahulu, "18:00", "WhatsApp", "draft", t("Weekend orders are open. Choose a box of six or twelve kuih bahulu.")],
    ].map(([d, title, time, channel, status, caption]) => ({
      id: "p" + d, date: date(d), title, time, channel, status, caption,
    })),
  };
}

export function makeId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
}
