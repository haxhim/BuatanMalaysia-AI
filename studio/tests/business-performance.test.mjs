import test from "node:test";
import assert from "node:assert/strict";
import { demoBooks, monthDays, readBooks } from "../client/modules/business/model.js";
import { axisTicks, monthlyPerformance, trendPath } from "../client/modules/business/performance.js";

const month = "2028-02";
const sale = (id, date, channel, amountSen, returnSen = 0, status = "paid") =>
  ({ id, title: "Kuih", date, channel, amountSen, returnSen, status });
const { books } = readBooks({
  sales: [
    sale("a", "2028-02-01", "Shopee", 3500, 129),
    sale("b", "2028-02-07", "Shopee", 15),
    sale("c", "2028-02-07", "Lazada", 3550, 0, "pending"),
    sale("d", "2028-02-08", "Web store", 5000, 5000),
    sale("e", "2028-02-29", "WhatsApp", 1000),
    sale("f", "2028-02-29", "Shopee", 101),
    sale("g", "2028-03-01", "Other", 7500),
  ],
  expenses: [
    { id: "x", date: "2028-02-08", title: "Box", category: "Packaging", amountSen: 931 },
    { id: "y", date: "2028-01-31", title: "Rice", category: "Supplies", amountSen: 132 },
  ],
});

test("net paid sales align across days, weeks and channels, excluding other months and unpaid orders", () => {
  const daily = monthlyPerformance(books, month, false);
  assert.equal(daily.points.length, 29);
  assert.equal(daily.points[0].sales, 3371);
  assert.equal(daily.points[28].sales, 1101);
  assert.equal(daily.peak, 3371);
  const weekly = monthlyPerformance(books, month, true);
  assert.deepEqual(weekly.points, [
    { first: 1, last: 7, sales: 3386, expenses: 0 },
    { first: 8, last: 14, sales: 0, expenses: 931 },
    { first: 15, last: 21, sales: 0, expenses: 0 },
    { first: 22, last: 28, sales: 0, expenses: 0 },
    { first: 29, last: 29, sales: 1101, expenses: 0 },
  ]);
  assert.equal(weekly.peak, 3386);
  assert.deepEqual(daily.channels, weekly.channels);
  assert.deepEqual(weekly.channels, [
    { name: "Shopee", amount: 3487, fraction: 3487 / 4487, start: 0 },
    { name: "WhatsApp", amount: 1000, fraction: 1000 / 4487, start: 3487 / 4487 },
  ]);
  for (const data of [daily, weekly]) {
    assert.equal(data.total, 4487);
    assert.equal(data.points.reduce((sum, item) => sum + item.sales, 0), data.total);
    assert.equal(data.points.reduce((sum, item) => sum + item.expenses, 0), 931);
  }
});

test("empty and expenses-only months have no fabricated revenue or sectors", () => {
  const empty = monthlyPerformance(books, "2027-02", true);
  assert.equal(empty.peak, 0);
  assert.equal(empty.points.length, 4);
  assert.deepEqual(empty.channels, []);
  assert.equal(empty.total, 0);
  const expenses = monthlyPerformance(books, "2028-01", false);
  assert.equal(expenses.peak, 132);
  assert.deepEqual(expenses.channels, []);
  assert.equal(expenses.points[30].expenses, 132);
  const single = monthlyPerformance(books, "2028-03", true);
  assert.deepEqual(single.channels, [{ name: "Other", amount: 7500, fraction: 1, start: 0 }]);
});

test("weekly coverage ends on the final day for every month length and agrees with the kuih demo", () => {
  for (const period of ["2027-02", "2028-02", "2028-04", "2028-05"]) {
    const data = monthlyPerformance(demoBooks(period, (s) => s), period, true);
    assert.equal(data.points.at(-1).last, monthDays(period));
    assert.equal(data.total, 59400);
    assert.deepEqual(data.channels.map(({ name, amount }) => [name, amount]),
      [["Shopee", 32000], ["WhatsApp", 21000], ["Web store", 6400]]);
    assert.equal(data.points.reduce((sum, item) => sum + item.expenses, 0), 15200);
  }
});

test("axis labels remain distinct in sen and chart paths stay within bounds at every scale", () => {
  for (const peak of [0, 1, 3, 25, 103, 85400, 9999999999, 225000000000]) {
    const ticks = axisTicks(peak);
    assert.ok(ticks[0] >= peak);
    assert.equal(ticks.at(-1), 0);
    assert.ok(ticks.every((value, i) => Number.isInteger(value) && (!i || value < ticks[i - 1])));
    const path = trendPath([{ sales: 0 }, { sales: peak }, { sales: 0 }], "sales", ticks[0]);
    assert.match(path, /^M0 100 C.+ 100 100$/);
    assert.doesNotMatch(path, /NaN|Infinity/);
    assert.ok(path.match(/[\d.]+/g).every((n) => Number(n) <= 100));
  }
});
