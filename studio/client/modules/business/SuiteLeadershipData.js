import { channels, net, parseRM, total, validDate } from "./model.js";
import { journal, money, report } from "./SuiteFinanceMath.js";
import { peopleCounts } from "./SuitePeopleData.js";
import { openDeal, stages } from "./SuiteSalesModel.js";
import { directory } from "./SuiteHomeData.js";

export const roles = ["ceo", "cmo", "chro", "cfo"];
const shift = (day, offset) => new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0, 10);
const isAmount = value => Number.isSafeInteger(value) && value >= 0;
const amount = value => isAmount(value) ? value : 0;
const sum = (list, get) => list.reduce((acc, item) => acc + get(item), 0);
const percent = (a, b) => b > 0 ? (100 * a / b).toFixed(1) + "%" : "—";
const stat = (name, value, target) => ({ name, value, target });

function series(label, today, days, facts, currency = true) {
  const start = shift(today, 1 - days);
  const prior = shift(start, -days);
  const sums = new Map();
  for (const [date, n] of facts) sums.set(date, (sums.get(date) || 0) + n);
  const list = Array.from({ length: days }, (_, i) => {
    const date = shift(start, i), before = shift(prior, i);
    return { date, before, current: sums.get(date) || 0, previous: sums.get(before) || 0 };
  });
  const current = sum(list, d => d.current), previous = sum(list, d => d.previous);
  return { label, start, prior, list, current, previous, currency, today };
}

// Map only known numeric fields into briefings. Free-form record fields and identifiers
// must never flow into the provider prompt, including through the finance report.
function finance(rows, books, today, days) {
  let incomplete = false;
  const safe = rows.filter(row => {
    if (!["invoice", "bill", "receipt"].includes(row.kind)) return false;
    const d = row.data;
    if (d.type === "quote" || !["paid", "partial", "issued", "void"].includes(d.status)) return false;
    const valid = validDate(d.date) && isAmount(d.amountSen) && isAmount(d.taxSen ?? 0)
      && (d.payments == null || (Array.isArray(d.payments) && d.payments.every(p =>
        validDate(p?.date) && Number.isSafeInteger(p.amountSen) && isAmount(p.creditSen ?? 0) && isAmount(p.taxSen ?? 0))));
    if (!valid) incomplete = true;
    return valid;
  }).map(row => {
    const d = row.data;
    return { id: row.id, kind: row.kind, data: {
      type: row.kind === "invoice" ? "invoice" : row.kind, status: d.status, date: d.date,
      due: validDate(d.due) ? d.due : undefined, voidDate: validDate(d.voidDate) ? d.voidDate : undefined,
      amountSen: d.amountSen, taxSen: d.taxSen || 0,
      payments: (d.payments || []).map(p => ({ date: p.date, amountSen: p.amountSen,
        creditSen: p.creditSen || 0, taxSen: p.taxSen || 0 })),
    } };
  });
  const ledger = journal(safe, books);
  const month = report(ledger, today.slice(0, 8) + "01", today);
  const overdue = month.ageing.filter(item => item.due && item.due < today);
  const trailing = ledger.cash.filter(item => item.date >= shift(today, -29) && item.date <= today);
  const incoming = sum(trailing, item => Math.max(0, item.amountSen));
  const outgoing = sum(trailing, item => Math.max(0, -item.amountSen));
  const priority = overdue.length
    ? stat("Check overdue balances against payment records.", overdue.length, "reports")
    : outgoing > incoming
      ? stat("Cash out exceeded cash in over the last 30 days. Check the largest payments.", money(outgoing - incoming), "reports")
      : stat("Reconcile recorded payments with your statement before relying on the balance.", "", "banking");
  return {
    incomplete, incoming, outgoing, priority,
    note: "This month’s posted revenue and expenses include unpaid items. Cash counts payments only. Check for duplicates between documents and business records.",
    source: "Finance journal and business records",
    metrics: [
      stat("Revenue this month", money(month.revenue), "reports"),
      stat("Expenses this month", money(month.expenses), "reports"),
      stat("Net this month", money(month.net), "reports"),
      stat("Net margin", percent(month.net, month.revenue), "reports"),
    ],
    actions: [
      stat("Overdue receivables", money(sum(overdue.filter(e => e.sale), e => e.amountSen)), "reports"),
      stat("Overdue payables", money(sum(overdue.filter(e => !e.sale), e => e.amountSen)), "reports"),
      stat("Total receivables", money(month.receivables), "invoices"),
      stat("Total payables", money(month.payables), "bills"),
    ],
    chart: series("Net cash movement", today, days, ledger.cash.map(item => [item.date, item.amountSen])),
    details: [
      stat("Cash in over 30 days", money(incoming), "reports"),
      stat("Cash out over 30 days", money(outgoing), "reports"),
      stat("Net cash over 30 days", money(incoming - outgoing), "reports"),
    ],
    suggestion: "Which payment dates and cash movements should I verify first?",
    empty: !ledger.entries.some(e => e.date <= today),
  };
}

export function runway(balance, incoming, outgoing, change = 0) {
  const cash = parseRM(balance);
  if (cash === null) return null;
  const burn = Math.round(outgoing * (100 + change) / 100) - incoming;
  return burn <= 0 ? Infinity : cash / burn;
}

export function buildBrief(role, { books, rows, products, today, days = 7 }) {
  if (!roles.includes(role) || !validDate(today) || ![7, 30].includes(days)) throw new Error("Invalid briefing scope");
  const data = rows.filter(row => row?.data && typeof row.data === "object" && !Array.isArray(row.data));
  const collect = kind => data.filter(row => row.kind === kind).map(row => row.data);
  const result = { role, today, days };
  if (role === "cfo") return { ...result, ...finance(data, books, today, days) };
  const team = peopleCounts(data, today);
  if (role === "chro") {
    const shifts = collect("attendance").filter(item => validDate(item.date));
    const carried = shifts.filter(d => d.date < today && d.status === "open").length;
    const priority = carried ? stat("Check earlier shifts that are still open before preparing payroll.", carried, "attendance")
      : team.leave ? stat("Check staffing cover for pending leave requests.", team.leave, "attendance")
        : team.claims ? stat("Check the supporting details for pending claims.", team.claims, "claims")
          : stat("Check the staff list before planning the next shift.", "", "staff");
    return {
      ...result, priority,
      note: "Open shifts can span midnight. Leave counts approved requests covering today. Each shift is counted on its start date.",
      source: "Staff, attendance, recruitment, claims and payroll",
      metrics: [
        stat("Active staff", team.staff, "staff"), stat("Open shifts", team.present, "attendance"),
        stat("On leave today", team.away, "attendance"), stat("Open roles", team.jobs, "recruit"),
      ],
      actions: [
        stat("Pending leave requests", team.leave, "attendance"),
        stat("Claims awaiting review", team.claims, "claims"),
        stat("Draft pay runs", team.payroll, "payroll"),
        stat("Candidates in progress", team.candidates, "recruit"),
      ],
      chart: series("Shift starts", today, days, shifts.map(item => [item.date, 1]), false),
      details: [
        stat("Shifts started today", shifts.filter(d => d.date === today).length, "attendance"),
        stat("Earlier shifts still open", carried, "attendance"),
        stat("Leave starting in the next 7 days", collect("leave").filter(d =>
          d.status === "approved" && validDate(d.date) && d.date > today && d.date <= shift(today, 7)).length, "attendance"),
      ],
      suggestion: "How should I organise this week’s staffing review without identifying anyone?",
      empty: !data.some(row => ["employee", "attendance", "leave", "job", "claim", "payroll", "candidate"].includes(row.kind)),
    };
  }
  const paid = books.sales.filter(d => d.status === "paid" && d.date <= today);
  const pending = books.sales.filter(d => d.status === "pending" && d.date <= today);
  const content = books.posts.filter(d => d.status !== "published" && d.date === today);
  const deals = collect("deal").filter(d => Object.hasOwn(stages, d.stage) && openDeal(d));
  const due = deals.filter(d => validDate(d.due) && d.due <= today).length;
  const chart = series("Paid sales after returns", today, days, paid.map(d => [d.date, net(d)]));
  const prices = products.map(d => d?.priceSen).filter(isAmount);
  const catalog = [stat("Products in catalog", products.length, "catalog")];
  if (prices.length) catalog.push(stat("Catalog price range", money(Math.min(...prices)) + " – " + money(Math.max(...prices)), "catalog"));
  const open = stat("Deal follow-ups due", due, "deals");
  const posts = stat("Unpublished posts today", content.length, "posts");
  if (role === "cmo") {
    const ads = collect("ad");
    const spend = sum(ads, d => amount(d.spendSen));
    const mix = channels.sales.map(name => ({ name, value: total(paid.filter(d =>
      d.date >= chart.start && d.channel === name)) })).filter(d => d.value).sort((a, b) => b.value - a.value);
    return {
      ...result, chart, mix,
      priority: ads.some(d => amount(d.spendSen) && d.results === 0)
        ? stat("Check tracking for ads with spend and no recorded results.", money(sum(ads.filter(d => d.results === 0), d => amount(d.spendSen))), "ads")
        : due ? stat("Review open deals due for follow-up today or earlier.", due, "deals")
          : mix.length ? stat("Compare your leading sales channel with the content you published.", mix[0].name, "posts")
            : stat("Plan the next post around a product in your catalog.", "", "marketing"),
      note: "Sales are grouped by recorded channel. Ad spend and results are lifetime entries. A sale cannot be attributed to an ad from these totals.",
      source: "Sales, leads, deals, ads, campaigns, calendar and catalog",
      metrics: [
        stat("Leads on file", collect("lead").length, "leads"),
        stat("Open deals", deals.length, "deals"),
        stat("Open pipeline value", money(sum(deals, d => amount(d.amountSen))), "deals"),
        stat("Recorded ad spend", money(spend), "ads"),
      ],
      actions: [open, posts,
        stat("Ads with spend and no results", ads.filter(d => amount(d.spendSen) && d.results === 0).length, "ads"),
        stat("Campaigns on file", collect("campaign").length, "campaigns"),
      ],
      details: [
        stat("Posts published in period", books.posts.filter(d => d.status === "published" && d.date >= chart.start && d.date <= today).length, "posts"),
        stat("Ads on file", ads.length, "ads"), ...catalog,
      ],
      suggestion: "Which channel should I test next and what evidence is missing?",
      empty: !paid.length && !products.length && !books.posts.length && !data.some(r => ["lead", "deal", "ad", "campaign"].includes(r.kind)),
    };
  }
  const sales = total(paid.filter(d => d.date === today));
  const costs = total(books.expenses.filter(d => d.date === today));
  const oldest = pending.map(d => d.date).sort()[0];
  const priority = due ? stat("Review open deals due for follow-up today or earlier.", due, "deals")
    : oldest ? stat("Check the oldest pending sale before following up.", "", "pending")
      : content.length ? stat("Check today’s unpublished posts against your schedule.", content.length, "posts")
        : costs > sales ? stat("Recorded costs exceeded paid sales today. Check the expense entries.", money(costs - sales), "expenses")
          : stat("Check that today’s paid orders and returns are up to date.", "", "sales");
  return {
    ...result, chart, priority, oldestMonth: oldest?.slice(0, 7),
    note: "Today’s balance is paid sales less returns and expenses in business records. Invoices and bills are covered in CFO insights.",
    source: "Business records, deals, calendar, staff requests and catalog",
    metrics: [
      stat("Paid sales today", money(sales), "sales"), stat("Expenses today", money(costs), "expenses"),
      stat("Today’s balance", money(sales - costs), "sales"), stat("Pending sales to date", money(total(pending)), "pending"),
    ],
    actions: [open, posts, stat("Pending leave requests", team.leave, "attendance"), stat("Claims awaiting review", team.claims, "claims")],
    details: [
      stat("Paid orders today", paid.filter(d => d.date === today).length, "sales"),
      stat("Pending orders to date", pending.length, "pending"), ...catalog,
    ],
    suggestion: "What should I prioritise today and what should I check first?",
    empty: !paid.length && !pending.length && !books.expenses.length && !books.posts.length && !products.length && !data.length,
  };
}

export function priorityText({ name, value }, t) {
  const detail = channels.sales.includes(value) ? t(value) : value;
  return [t(name), detail].filter(Boolean).join(" · ");
}

export function briefText(brief, t) {
  const { chart, role } = brief;
  const format = n => chart.currency ? money(n) : String(n);
  return [
    t(directory.get(role).name) + " · " + brief.today + " MYT",
    t(brief.source), t(brief.note),
    ...(brief.empty ? [t("No matching records yet. Zero entries do not confirm zero activity.")] : []),
    ...(!brief.empty ? [priorityText(brief.priority, t)] : []),
    ...[...brief.metrics, ...brief.actions, ...brief.details].map(d => t(d.name) + " · " + d.value),
    t(chart.label) + " · " + chart.start + " – " + brief.today + " · " + format(chart.current),
    t(chart.label) + " · " + chart.prior + " – " + chart.list.at(-1).before + " · " + format(chart.previous),
    ...(brief.mix || []).map(d => t(d.name) + " · " + money(d.value)),
  ].join("\n");
}

export function advisorPrompt({ role, lang, question, context = "", previous = "" }, t) {
  return [
    t(directory.get(role).name),
    lang === "ms" ? "Jawab dalam Bahasa Melayu Malaysia." : "Answer in English.",
    t("Use only the figures provided. Distinguish facts, missing evidence and next steps. Never infer personal details or claim to have taken an action."),
    context, previous && t("Previous exchange") + "\n" + previous,
    t("Question") + "\n" + question.trim(),
  ].filter(Boolean).join("\n\n");
}
