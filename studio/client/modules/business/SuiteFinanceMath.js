import { decimal, net, parseRM, rm, validDate } from "./model.js";

export const money = (sen) => (sen < 0 ? "−" : "") + rm(Math.abs(sen));
export const sum = (items, get = item => item.amountSen) => items.reduce((a, b) => a + get(b), 0);
export const outstanding = (d) => d.amountSen - (d.creditSen || 0) - (d.paidSen || 0);
export const posted = (d) => d.type !== "quote" && ["issued", "partial", "paid"].includes(d.status);
export const categoryNames = [
  "Supplies", "Packaging", "Delivery", "Marketing", "Platform fees", "Rent", "Meals", "Travel",
  "Utilities", "Software", "Bank charges", "Other",
];
export const typeNames = { invoice: "Invoice", quote: "Quotation", bill: "Supplier bill", expense: "Paid expense" };
export const states = { draft: "Draft", issued: "Issued", partial: "Part paid", paid: "Settled", void: "Voided" };
export const taxTypes = { "06": "No SST", "01": "Sales tax", "02": "Service tax" };

export function nextNumber(type, rows, date) {
  const prefix = ({ invoice: "INV", quote: "QT", bill: "BILL", expense: "EXP" })[type] + "-" + date.slice(0,4) + "-";
  const numbers = new Set(rows.flatMap(row => [row.data.number, row.data.quote?.number]));
  for (let i = 1; ; i++) {
    const ref = prefix + String(i).padStart(4, "0");
    if (!numbers.has(ref)) return ref;
  }
}

// MYR is stored as integer sen. The rate is a percentage with at most two decimal places.
export function invoiceTotals(items) {
  if (!Array.isArray(items) || !items.length || items.length > 50) return null;
  const lines = [];
  for (const item of items) {
    const unitSen = parseRM(String(item.price));
    const quantity = Number(item.quantity);
    const rate = item.taxType === "06" ? 0 : parseRM(String(item.rate));
    const baseSen = unitSen * quantity;
    if (unitSen === null || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999999 ||
        !Object.hasOwn(taxTypes, item.taxType) || rate === null || rate > 10000 || baseSen > 9999999999) return null;
    const taxSen = Math.round(baseSen * rate / 10000);
    lines.push({ ...item, unitSen, quantity, baseSen, rate: decimal(rate), taxSen, amountSen: baseSen + taxSen });
  }
  const amountSen = sum(lines);
  if (amountSen <= 0 || amountSen > 9999999999) return null;
  return { items: lines, amountSen, taxSen: sum(lines, item => item.taxSen) };
}

export function purchaseTotals(amount, tax) {
  const amountSen = parseRM(String(amount)), taxSen = parseRM(String(tax || "0"));
  if (!amountSen || taxSen === null || taxSen > amountSen) return null;
  return { amountSen, taxSen };
}

// A credit reduces revenue and the receivable. Refund only the portion already collected.
export function applyEntry(doc, entry, today) {
  const { amountSen, date, kind } = entry;
  const prev = doc.payments ?? [];
  if (!posted(doc) || !validDate(date) || date < doc.date || date > today || prev.some(e => e.date > date) ||
      !Number.isSafeInteger(amountSen) || amountSen < 1 || !String(entry.account || "").trim()) return null;
  let creditSen = doc.creditSen || 0, paidSen = doc.paidSen || 0;
  if (kind === "credit") {
    if (doc.type !== "invoice" || amountSen > doc.amountSen - creditSen || !entry.reference?.trim()) return null;
    const refundSen = Math.max(0, amountSen - outstanding(doc));
    // Allocate just the difference between the rounded cumulative tax amounts.
    const proportional = (sen) => Number((BigInt(sen) * BigInt(doc.taxSen) + BigInt(Math.floor(doc.amountSen / 2))) / BigInt(doc.amountSen));
    const taxSen = proportional(creditSen + amountSen) - proportional(creditSen);
    entry = { ...entry, creditSen: amountSen, taxSen, amountSen: -refundSen };
    creditSen += amountSen;
    paidSen -= refundSen;
  } else if (kind === "payment" && amountSen <= outstanding(doc)) {
    paidSen += amountSen;
  } else return null;
  return { ...doc, paidSen, creditSen, payments: [...prev, entry],
    status: paidSen + creditSen === doc.amountSen ? "paid" : "partial" };
}

export function ageBucket(due, day) {
  const days = (Date.parse(day) - Date.parse(due)) / 86400000;
  return days <= 0 ? "Current" : days <= 30 ? "1–30 days" : days <= 60 ? "31–60 days" : days <= 90 ? "61–90 days" : "Over 90 days";
}

// Keep source references on both sides of every entry so a report can be traced to its document.
export function journal(rows, books) {
  const entries = [], cash = [];
  function add(row, date, debit, credit, amountSen, category = "") {
    if (!amountSen) return;
    const { number, party } = row.data;
    entries.push({ id: row.id, date, debit, credit, amountSen, number, party, category });
  }
  const docs = rows.filter(r => ["invoice", "bill", "receipt"].includes(r.kind) && r.data.type !== "quote" &&
    (posted(r.data) || (r.data.status === "void" && r.data.voidDate)));
  if (books) {
    for (const [kind, list] of [["sales", books.sales], ["expenses", books.expenses]]) {
      for (const record of list) {
        const amountSen = net(record), paid = record.status !== "pending";
        docs.push({ id: kind + record.id, data: {
          type: kind === "sales" ? "invoice" : "expense", date: record.date, due: record.date,
          number: record.id, party: record.title, category: record.category, amountSen, taxSen: 0,
          payments: paid ? [{ date: record.date, amountSen, account: "", id: kind + record.id }] : [],
        } });
      }
    }
  }
  for (const row of docs) {
    const d = row.data, sale = d.type === "invoice";
    if (sale) {
      add(row, d.date, "Receivables", "Revenue", d.amountSen - d.taxSen);
      add(row, d.date, "Receivables", "SST on sales", d.taxSen);
    } else add(row, d.date, "Expenses", "Payables", d.amountSen, d.category);
    for (const p of d.payments ?? []) {
      if (p.creditSen) {
        add(row, p.date, "Revenue", "Receivables", p.creditSen - p.taxSen);
        add(row, p.date, "SST on sales", "Receivables", p.taxSen);
      }
      if (!p.amountSen) continue;
      const amountSen = sale ? p.amountSen : -p.amountSen;
      const counter = sale ? "Receivables" : "Payables";
      add(row, p.date, amountSen > 0 ? "Cash" : counter, amountSen > 0 ? counter : "Cash", Math.abs(amountSen));
      cash.push({ ...p, amountSen, party: d.party, number: d.number, sourceId: row.id });
    }
    // Only unpaid, unadjusted documents can be voided. Preserve the original entry as of earlier cutoffs.
    if (d.voidDate) {
      if (sale) {
        add(row, d.voidDate, "Revenue", "Receivables", d.amountSen - d.taxSen);
        add(row, d.voidDate, "SST on sales", "Receivables", d.taxSen);
      } else add(row, d.voidDate, "Payables", "Expenses", d.amountSen, d.category);
    }
  }
  return { entries, cash, docs };
}

export function report(ledger, start, end) {
  const entries = ledger.entries.filter(e => e.date >= start && e.date <= end);
  const cumulative = ledger.entries.filter(e => e.date <= end);
  const balance = (account, all = cumulative) => sum(all, e => e.debit === account ? e.amountSen : e.credit === account ? -e.amountSen : 0);
  const revenue = 0 - balance("Revenue", entries), expenses = balance("Expenses", entries);
  const cash = balance("Cash"), receivables = balance("Receivables"), payables = 0 - balance("Payables");
  const sst = 0 - balance("SST on sales"), earnings = 0 - balance("Revenue") - balance("Expenses");
  const movement = ledger.cash.filter(e => e.date >= start && e.date <= end);
  const ageing = [], taxes = [];
  for (const { data: d, id } of ledger.docs) {
    if (d.date > end) continue;
    const sale = d.type === "invoice";
    const pending = d.amountSen - sum((d.payments || []).filter(p => p.date <= end), p => p.amountSen + (p.creditSen || 0));
    if (pending && (!d.voidDate || d.voidDate > end)) ageing.push({ id, sale, number: d.number, party: d.party,
      due: d.due, bucket: ageBucket(d.due, end), amountSen: pending });
    const addTax = (date, taxType, rate, baseSen, taxSen) => {
      if (date && date >= start && date <= end) taxes.push({ id, number: d.number, date, sale, taxType, rate, baseSen, taxSen });
    };
    if (sale) {
      for (const item of d.items || []) {
        addTax(d.date, taxTypes[item.taxType], item.rate, item.baseSen, item.taxSen);
        addTax(d.voidDate, taxTypes[item.taxType], item.rate, -item.baseSen, -item.taxSen);
      }
      for (const p of d.payments || []) if (p.creditSen)
        addTax(p.date, "Credit note", "", p.taxSen - p.creditSen, -p.taxSen);
    } else {
      addTax(d.date, "Supplier SST", "", d.amountSen - d.taxSen, d.taxSen);
      addTax(d.voidDate, "Supplier SST", "", d.taxSen - d.amountSen, -d.taxSen);
    }
  }
  return { entries, movement, ageing, taxes, revenue, expenses, net: revenue - expenses,
    cash, receivables, payables, sst, earnings, assets: cash + receivables, liabilities: payables + sst };
}

export function csvRows(source) {
  const rows = [], separator = source.split(/\r?\n/, 1)[0].includes("\t") ? "\t" : ",";
  let quoted = false, value = "", row = [];
  for (let i = 0; i <= source.length; i++) {
    const char = source[i] ?? "\n";
    if (char === '"') {
      if (quoted && source[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === separator || char === "\n")) {
      row.push(value.trim()); value = "";
      if (char === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else value += char;
  }
  return quoted ? [] : rows;
}

export function parseStatement(source) {
  if (!source || source.length > 200000) return null;
  const [head, ...list] = csvRows(source.trim());
  const find = (...names) => head?.findIndex(title => names.includes(title.toLowerCase())) ?? -1;
  const dateIndex = find("date", "transaction date", "tarikh"), refIndex = find("description", "reference", "details", "keterangan", "rujukan");
  const amountIndex = find("amount", "amount (rm)", "jumlah", "amaun"), pos = find("credit", "kredit"), neg = find("debit", "debit (rm)");
  if (dateIndex < 0 || refIndex < 0 || !list.length || list.length > 300 || (amountIndex < 0 && (pos < 0 || neg < 0))) return null;
  const lines = [];
  for (const cells of list) {
    if (cells.length !== head.length) return null;
    const date = cells[dateIndex].replace(/^(\d{2})[/-](\d{2})[/-](\d{4})$/, "$3-$2-$1");
    const reference = cells[refIndex];
    let amountSen;
    if (amountIndex !== -1) {
      const amount = cells[amountIndex].replace(/^RM\s*/i, "");
      const abs = parseRM(amount.replace(/^[+-]/, ""));
      amountSen = amount.startsWith("-") ? -abs : abs;
    } else {
      const credit = parseRM(cells[pos] || "0"), debit = parseRM(cells[neg] || "0");
      if (credit === null || debit === null || (credit && debit)) return null;
      amountSen = credit - debit;
    }
    if (!reference || reference.length > 250 || !amountSen || !validDate(date)) return null;
    lines.push({ date, reference, amountSen });
  }
  return lines;
}

export function asCsv(table) {
  const cell = raw => {
    const text = String(raw ?? "");
    const safe = typeof raw === "string" && /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return "\ufeff" + table.map(row => row.map(cell).join(",")).join("\r\n");
}

export function readReceipt(source) {
  const lines = source.trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const value = /(?:RM\s*)?([0-9,]+\.\d{2})(?!\d|\s*%)/i;
  const amount = lines.findLast(l => /\b(total|jumlah|amount paid|bayaran)\b/i.test(l) && !/\b(sub|tax|sst|change)\b/i.test(l))?.match(value)?.[1];
  const tax = lines.find(l => /\b(sst|tax|cukai)\b/i.test(l))?.match(value)?.[1];
  const date = source.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})\b/)?.[0]?.replace(/^(\d{2})[/-](\d{2})[/-](\d{4})$/, "$3-$2-$1");
  return { party: (lines[0] || "").slice(0,150), amount: amount || "", tax: tax || "", date: validDate(date) ? date : "" };
}

export function receiptSuggestion(response) {
  try {
    const r = JSON.parse(response.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    const amount = parseRM(String(r.amount)), tax = parseRM(String(r.tax));
    if (!amount || (r.currency && r.currency !== "MYR")) return null;
    return { amount: decimal(amount),
      ...(tax !== null && tax <= amount ? { tax: decimal(tax) } : {}),
      ...(typeof r.party === "string" && r.party.trim() ? { party: r.party.trim().slice(0,150) } : {}),
      ...(validDate(r.date) ? { date: r.date } : {}),
      ...(categoryNames.includes(r.category) ? { category: r.category } : {}) };
  } catch { return null; }
}
