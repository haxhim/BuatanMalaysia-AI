import test from "node:test";
import assert from "node:assert/strict";
import { directory, filterTools, groups } from "../client/modules/business/SuiteHomeData.js";
import {
  advisorPrompt, briefText, buildBrief, roles, runway,
} from "../client/modules/business/SuiteLeadershipData.js";

const t = key => key;
const today = "2026-03-03";
const yesterday = "2026-03-02";
const tomorrow = "2026-03-04";
const person = "PRIVATE_123";
const sale = (date, amountSen, status = "paid", returnSen = 0) =>
  ({ title: person, amountSen, date, status, returnSen, channel: "Shopee" });
const books = {
  sales: [sale(today, 10201, "paid", 200), sale(yesterday, 1200, "pending"),
    sale("2026-02-24", 5600), sale(tomorrow, 90000)],
  expenses: [{ title: person, date: today, amountSen: 2001 }],
  posts: [{ date: today, status: "draft", caption: person }, { date: today, status: "published" }],
};
const row = (kind, data) => ({ kind, id: person, data: { name: person, ...data } });
const rows = [
  row("employee", { status: "active" }), row("employee", { status: "inactive" }),
  row("attendance", { date: yesterday, status: "open" }),
  row("attendance", { date: today, status: "closed" }),
  row("leave", { date: yesterday, end: tomorrow, status: "approved" }),
  row("leave", { date: today, status: "pending" }), row("claim", { status: "pending" }),
  row("deal", { stage: "new", due: yesterday, amountSen: 30000 }),
  row("deal", { stage: "won", due: yesterday, amountSen: 90000 }),
  row("deal", { stage: "proposal", due: tomorrow, amountSen: 15000 }),
  row("ad", { spendSen: 5000, results: 0 }), row("lead", { notes: person }),
];
const scope = { books, rows, today, products: [{ name: person, priceSen: 200 }, { name: person, priceSen: 1234 }] };
const values = items => items.map(d => d.value);

test("the directory matches all routes and supports combined, localized and exact searches", () => {
  const expected = [
    "ceo cmo chro cfo voice", "ads creatives deals leads chatbot automations campaigns",
    "staff attendance payroll claims recruit assessments hrchat meetings", "invoices einvoice bills banking receipts reports telegram",
  ].join(" ").split(" ");
  assert.deepEqual(groups.map(group => group.items.length), [5, 7, 8, 7]);
  assert.deepEqual([...directory.keys()], expected);
  const find = query => filterTools(query, label => label === "Lead forms" ? "Borang prospek" : label)
    .flatMap(d => d.items.map(([id]) => id));
  assert.deepEqual(find(""), expected);
  assert.deepEqual(find("Voice"), ["voice"]);
  assert.deepEqual(find(" borang  PROSPEK  "), ["leads"]);
  assert.deepEqual(find("HR payroll deductions"), ["payroll"]);
  assert.deepEqual(find("missing_xyz"), []);
});

test("CEO daily briefing deducts returns once, separates pending and excludes future sales", () => {
  const brief = buildBrief("ceo", scope);
  assert.deepEqual(values(brief.metrics), ["RM 100.01", "RM 20.01", "RM 80.00", "RM 12.00"]);
  assert.deepEqual(values(brief.actions), [1, 1, 1, 1]);
  assert.deepEqual(values(brief.details), [1, 1, 2, "RM 2.00 – RM 12.34"]);
  assert.equal(brief.chart.start, "2026-02-25");
  assert.equal(brief.chart.current, 10001);
  assert.equal(brief.chart.previous, 5600);
  assert.equal(brief.chart.list.at(-1).before, "2026-02-24");
});

test("CMO keeps open opportunities, historical spend and recorded channel sales separate", () => {
  const brief = buildBrief("cmo", { ...scope, days: 30 });
  assert.deepEqual(values(brief.metrics), [1, 2, "RM 450.00", "RM 50.00"]);
  assert.deepEqual(brief.mix, [{ name: "Shopee", value: 15601 }]);
  assert.deepEqual(values(brief.actions), [1, 1, 1, 0]);
  assert.equal(brief.chart.list.length, 30);
});

test("CHRO separates open shifts across midnight, active staff and approved leave", () => {
  const brief = buildBrief("chro", scope);
  assert.deepEqual(values(brief.metrics), [1, 1, 1, 0]);
  assert.deepEqual(values(brief.details), [1, 1, 0]);
  assert.equal(brief.chart.current, 2);
  assert.equal(brief.chart.currency, false);
});

test("CFO recognises accruals, taxes, partial payments, due dates and actual cash without quotes", () => {
  const doc = { number: person, party: person, status: "partial", type: "invoice", date: yesterday, due: yesterday,
    amountSen: 10800, taxSen: 800, payments: [{ date: today, amountSen: 2000 }, { date: tomorrow, amountSen: 5000 }] };
  const entries = [...rows, row("invoice", doc), row("invoice", { ...doc, type: "quote" }),
    row("bill", { ...doc, type: "bill", status: "issued", amountSen: 1000, taxSen: 0, payments: [] })];
  const brief = buildBrief("cfo", { ...scope, rows: entries });
  assert.deepEqual(values(brief.metrics), ["RM 212.01", "RM 30.01", "RM 182.00", "85.8%"]);
  assert.deepEqual(values(brief.actions), ["RM 100.00", "RM 10.00", "RM 100.00", "RM 10.00"]);
  assert.equal(brief.incoming, 17601);
  assert.equal(brief.outgoing, 2001);
  assert.equal(brief.chart.current, 10000);
  assert.ok(!JSON.stringify(brief).includes(person));
  const malformed = row("invoice", { ...doc, payments: {} });
  assert.equal(buildBrief("cfo", { ...scope, rows: [malformed] }).incomplete, true);
});

test("runway uses entered cash in sen and an explicit outflow adjustment", () => {
  assert.equal(runway("300", 10000, 20000), 3);
  assert.equal(runway("300", 10000, 20000, 50), 1.5);
  assert.equal(runway("300", 10000, 20000, -50), Infinity);
  assert.equal(runway("0", 0, 5000), 0);
  assert.equal(runway("99.001", 0, 5000), null);
  assert.equal(runway("", 0, 5000), null);
});

test("briefings contain aggregates only and provider prompts are empty of figures until opted in", () => {
  for (const role of roles) {
    const brief = buildBrief(role, scope);
    const context = briefText(brief, t);
    assert.ok(!JSON.stringify(brief).includes(person));
    assert.ok(!context.includes(person));
    const input = { role, lang: "ms", question: "Apa keutamaan hari ini?" };
    const bare = advisorPrompt(input, t);
    assert.ok(!bare.includes("RM ") && !bare.includes(today));
    assert.match(bare, /Bahasa Melayu/);
    const consented = advisorPrompt({ ...input, context }, t);
    assert.ok(consented.includes(today));
    assert.ok(!consented.includes(person));
    const empty = buildBrief(role, { rows: [], products: [], books: { sales: [], expenses: [], posts: [] }, today });
    assert.equal(empty.empty, true);
    assert.doesNotMatch(briefText(empty, t), /NaN|undefined|Infinity/);
  }
});
