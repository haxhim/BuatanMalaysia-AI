import { parseRM, validDate } from "./model.js";

export const localMinute = (now = Date.now()) => new Date(now + 8 * 3600000).toISOString().slice(0, 16);
const minute = value => Date.parse(value + ":00+08:00") / 60000;
export const displayDuration = minutes => Math.floor(minutes / 60) + "h " + String(minutes % 60).padStart(2, "0") + "m";
export const calendarDays = (from, to) => validDate(from) && validDate(to) && from <= to
  ? 1 + (Date.parse(to) - Date.parse(from)) / 86400000 : 0;

export function shiftRange({ date, start, end }) {
  if (!validDate(date) || !start || !end || start === end) return null;
  const from = minute(date + "T" + start);
  const to = minute(date + "T" + end) + (end < start ? 1440 : 0);
  return Number.isFinite(to - from) && to > from ? { from, to } : null;
}

export function checkTime(entry, rows, previous, now = localMinute()) {
  const { employeeId, clockIn, clockOut } = entry;
  const from = minute(clockIn), to = clockOut ? minute(clockOut) : Infinity;
  const rest = Number(entry.breakMinutes || 0);
  // A real clock-out may happen in the same displayed minute as a clock-in.
  const immediate = previous?.data.status === "open" && previous.data.clockIn === now && clockIn === now && clockOut === now;
  if (!Number.isFinite(from) || Number.isNaN(to) || clockIn > now || clockOut > now || (!immediate && to <= from))
    throw new Error("Check the times. The end must follow the start and neither can be in the future.");
  if (!Number.isInteger(rest) || rest < 0 || (rest > 0 && rest >= to - from))
    throw new Error("Breaks must be shorter than the time worked.");
  if (rows.some(row => row.id !== previous?.id && row.data.employeeId === employeeId &&
    minute(row.data.clockIn) < to && (!row.data.clockOut || minute(row.data.clockOut) > from)))
    throw new Error("This person already has an overlapping time entry.");
  return { ...entry, status: clockOut ? "closed" : "open", date: clockIn.slice(0, 10),
    minutes: clockOut ? to - from - rest : 0 };
}

export function checkLeave(data, rows, previous) {
  const days = Number(data.days), max = calendarDays(data.date, data.end);
  if (!max || data.date.slice(0, 4) !== data.end.slice(0, 4))
    throw new Error("Check the leave dates. Use a separate request for each calendar year.");
  if (days <= 0 || days > max || !Number.isInteger(days * 2))
    throw new Error("Enter full or half days within this date range.");
  if (rows.some(row => row.id !== previous?.id && row.data.employeeId === data.employeeId &&
    row.data.status === "approved" && data.date <= row.data.end && row.data.date <= data.end))
    throw new Error("An approved request overlaps these dates.");
  return { ...data, days };
}

export function leaveUsed(rows, employeeId, year, excludeId) {
  return rows.reduce((sum, row) => {
    const d = row.data;
    return row.id !== excludeId && d.employeeId === employeeId && d.type === "annual" &&
      d.status === "approved" && d.date?.startsWith(year) ? sum + Number(d.days) : sum;
  }, 0);
}

export const payLines = {
  earnings: { base: "Basic pay", allowance: "Allowances", extra: "Overtime pay", bonus: "Bonus" },
  deductions: { epf: "EPF", socso: "SOCSO", eis: "EIS", pcb: "PCB / MTD", other: "Other deductions" },
  employer: { companyEpf: "EPF", companySocso: "SOCSO", companyEis: "EIS" },
};

// Inputs are reviewed amounts in ringgit. All sums are in integer sen. No rates are inferred.
export function payrollTotals(data) {
  function sum(group) {
    return Object.keys(payLines[group]).reduce((total, key) => {
      const amount = parseRM(String(data[key] || "0"));
      if (amount === null) throw new Error("Enter amounts with up to two decimal places.");
      return total + amount;
    }, 0);
  }
  const grossSen = sum("earnings"), deductionSen = sum("deductions"), employerSen = sum("employer");
  const netSen = grossSen - deductionSen;
  if (netSen < 0) throw new Error("Deductions exceed gross pay.");
  return { grossSen, deductionSen, employerSen, netSen, costSen: grossSen + employerSen };
}

export function scoreAssessment(items) {
  if (!items.length) throw new Error("Add a skill or a question first.");
  let earned = 0, possible = 0, complete = true;
  for (const item of items) {
    const score = Number(item.score), max = Number(item.max);
    if (!item.skill?.trim() || !Number.isInteger(max) || max < 1 || max > 1000 ||
        !Number.isInteger(score) || score < 0 || score > max)
      throw new Error("Give each skill a name and a score within its maximum.");
    complete &&= item.score !== "" && item.score != null;
    possible += max;
    earned += score;
  }
  return { earned, possible, percentage: complete ? Math.round(100 * earned / possible) : null };
}

// Only these aggregate counts can enter the AI context. Free-text records never cross this boundary.
export function peopleCounts(rows, today) {
  const count = (kind, keep) => rows.filter(row => row.kind === kind && keep(row.data)).length;
  const hired = new Set(rows.filter(row => row.kind === "employee" && row.data.candidateId).map(row => row.data.candidateId));
  return {
    staff: count("employee", d => d.status !== "inactive"),
    present: count("attendance", d => d.status === "open"),
    away: count("leave", d => d.status === "approved" && d.date <= today && d.end >= today),
    leave: count("leave", d => d.status === "pending"),
    claims: count("claim", d => d.status === "pending"),
    jobs: count("job", d => d.status === "open"),
    candidates: rows.filter(row => row.kind === "candidate" && !hired.has(row.id) &&
      !["rejected", "hired", "withdrawn"].includes(row.data.status)).length,
    payroll: count("payroll", d => d.status === "draft"),
  };
}

export function digestTranscript(text) {
  const sentences = text.split(/\n+|(?<=[.!?])\s+/u).map(line => line.trim()).filter(Boolean);
  const decisions = sentences.filter(s => /\b(decid(ed|e)|decision|agreed|approved|setuju|keputusan|lulus|diluluskan)\b/i.test(s));
  const tasks = sentences.filter(s => /\b(todo|action|follow[ -]?up|will|must|due|tindakan|susulan|akan|perlu|mesti)\b/i.test(s));
  const overview = [...new Set([...decisions, ...sentences])].slice(0, 4).join("\n");
  return { summary: overview.slice(0, 3000), tasks: tasks.slice(0, 12).join("\n").slice(0, 3000) };
}
