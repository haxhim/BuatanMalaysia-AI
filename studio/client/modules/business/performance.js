import { monthDays, net } from "./model.js";

// The ledger groups weeks from the start of the month. Never mix adjacent months.
export function monthlyPerformance(books, month, weekly) {
  const days = monthDays(month);
  const step = weekly ? 7 : 1;
  const points = Array.from({ length: Math.ceil(days / step) }, (_, i) => ({
    first: i * step + 1, last: Math.min((i + 1) * step, days), sales: 0, expenses: 0,
  }));
  const amounts = new Map();
  let total = 0;
  for (const group of ["sales", "expenses"]) {
    for (const row of books[group]) {
      if (!row.date.startsWith(month + "-") || (group === "sales" && row.status !== "paid")) continue;
      const amount = net(row);
      if (!amount) continue;
      points[Math.floor((Number(row.date.slice(-2)) - 1) / step)][group] += amount;
      if (group === "sales") {
        total += amount;
        amounts.set(row.channel, (amounts.get(row.channel) || 0) + amount);
      }
    }
  }
  let offset = 0;
  const channels = [...amounts].sort((a, b) => b[1] - a[1]).map(([name, amount]) => {
    const share = { name, amount, fraction: amount / total, start: offset / total };
    offset += amount;
    return share;
  });
  const peak = Math.max(...points.map((p) => Math.max(p.sales, p.expenses)));
  return { points, channels, total, peak };
}

// Use integer sen even for an axis that covers just a few sen.
export function axisTicks(peak) {
  const min = peak ? Math.ceil(peak / 4) : 2500;
  const unit = 10 ** Math.floor(Math.log10(min));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
    .map((n) => Math.ceil(n * unit)).find((n) => n >= min);
  return [4, 3, 2, 1, 0].map((n) => n * step);
}

// Horizontal tangents keep each curve between its actual endpoints, even at zero.
export function trendPath(points, field, ceiling) {
  const width = 100 / (points.length - 1);
  const y = (i) => 100 * (1 - points[i][field] / ceiling);
  let path = "M0 " + y(0);
  for (let i = 1; i < points.length; i++) {
    const middle = (i - 0.5) * width;
    path += " C" + middle + " " + y(i - 1) + " " + middle + " " + y(i) + " " + (i * width) + " " + y(i);
  }
  return path;
}
