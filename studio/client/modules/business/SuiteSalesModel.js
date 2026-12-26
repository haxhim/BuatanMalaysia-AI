import { captureLead, destination } from "../../../shared/business-leads.js";
import { csvRows } from "./SuiteFinanceMath.js";
export { audience, destination, personalised, followupQueue } from "../../../shared/business-leads.js";

export const stages = {
  new: "New", qualified: "Qualified", proposal: "Proposal", won: "Won", lost: "Lost",
};
export const openDeal = ({ stage }) => stage !== "won" && stage !== "lost";
export const grade = (score) => score >= 70 ? "Priority" : score >= 40 ? "Warm" : "Early";
export const entries = (rows, kind) => rows.filter(row => row.kind === kind);
export const matches = (search, ...values) => values.join(" ").toLowerCase().includes(search.trim().toLowerCase());
export const sum = (rows, key) => rows.reduce((acc, row) => acc + (Number(row.data[key]) || 0), 0);

export function recordStage(data, previous, today, ruleId = "") {
  if (!Object.hasOwn(stages, data.stage)) throw new Error("Select a sales stage.");
  const prior = previous?.data;
  const history = prior?.history || [];
  if (prior?.stage === data.stage) return { ...data, history };
  return { ...data, history: [...history.slice(-99), { stage: data.stage, date: today, ruleId }] };
}

export function safeMedia(url) {
  try {
    const value = new URL(url);
    return value.protocol === "https:" && !value.username && !value.password ? value.href : "";
  } catch {
    return "";
  }
}

export function adStats({ spendSen, budgetSen, results, targetSen, clicks, impressions }) {
  const costSen = results > 0 ? Math.round(spendSen / results) : null;
  const ctr = impressions > 0 ? (clicks / impressions * 100).toFixed(2) + "%" : "—";
  const used = budgetSen ? Math.round(spendSen / budgetSen * 100) : 0;
  const decision = budgetSen && spendSen >= budgetSen ? "Budget reached. Hold further spend."
    : !results && budgetSen && spendSen * 10 >= budgetSen * 3 ? "No results after 30% of budget. Test a new angle."
    : results > 0 && targetSen && costSen > targetSen ? "Cost is above target. Revisit the audience or offer."
    : results > 0 && targetSen && spendSen > 0 ? "Within target. Keep monitoring cost."
    : "Add spend and results to review performance.";
  return { costSen, ctr, used, decision };
}

export function qualifyMessage(text) {
  const stopped = /\b(stop|unsubscribe|admin|human|staff|agent|operator|manusia|ejen|staf|berhenti|jangan balas|jangan mesej|opt out)\b/i.test(text);
  const intent = /\b(now|today|tomorrow|sekarang|hari ini|esok)\b/i.test(text) ? "now" :
    /\b(month|week|minggu|bulan)\b/i.test(text) ? "month" : "later";
  const amount = text.match(/\b(?:rm|myr)\s*(\d{1,8}(?:\.\d{1,2})?)(?![\d.,]\d|\d)/i);
  return { stopped, intent, budgetSen: amount ? Math.round(Number(amount[1]) * 100) : "" };
}

export function contactSheet(source) {
  const [columns, ...rows] = csvRows(source.trim());
  if (!rows.length || rows.length > 200 || columns.length > 40) throw new Error("Use a CSV file with headers and up to 200 contacts.");
  const names = columns.map(name => name.toLowerCase().replace(/[-_ ]/g, ""));
  const aliases = {
    name: ["name", "contactname", "fullname", "nama", "namapenuh"],
    email: ["email", "emel", "emailaddress", "alamatemel"],
    phone: ["phone", "mobile", "telefon", "tel", "phonenumber", "notelefon", "nombortelefon"],
    source: ["source", "leadsource", "sumber"], owner: ["owner", "salesowner", "pegawai", "pic"],
  };
  const mapping = Object.fromEntries(Object.entries(aliases).map(([field, accepted]) =>
    [field, names.findIndex(name => accepted.includes(name))]));
  return { columns, rows, mapping };
}

// Never infer permission from a spreadsheet. Recheck the preview against the
// saved contacts so a partial import can be resumed without duplicating rows.
export function contactPreview({ columns, rows, mapping }, existing) {
  const accepted = [], rejected = [];
  const keys = data => ["Email", "WhatsApp"].map(channel => destination(data, channel)).filter(Boolean);
  const seen = new Set(existing.flatMap(row => keys(row.data)));
  rows.forEach((row, i) => {
    const cell = field => row[mapping[field]] || "";
    try {
      const data = { source: cell("source") || "CSV", owner: cell("owner") };
      const lead = captureLead({ data }, {
        name: cell("name"), phone: cell("phone"), email: cell("email"), intent: "later",
      });
      const addresses = keys(lead);
      if (row.length !== columns.length || data.source.length > 100 || data.owner.length > 100
        || addresses.some(value => seen.has(value))) rejected.push(i + 2);
      else {
        addresses.forEach(value => seen.add(value));
        accepted.push(lead);
      }
    } catch { rejected.push(i + 2); }
  });
  return { accepted, rejected };
}
