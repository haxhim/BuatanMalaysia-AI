import assert from "node:assert/strict";
import test from "node:test";
import { fields, newProduct } from "../client/modules/business/questions.js";
import {
  checkBrief, coachPrompt, guideSteps, manualText, metrics, newGuide, objectives,
} from "../client/modules/business/meta-guide.js";

const t = (value) => value;
const answers = {
  ...newProduct().answers, name: "Kopi ais", region: "Melaka", budget: "32.15", days: "7",
  offer: "Fresh coffee", price: "RM 5.00", audience: "Local office teams", angle: "Lunch break",
};

test("all six objectives produce complete offline guides, including a tailored route and review", () => {
  assert.deepEqual(Object.keys(objectives), fields.objective.options);
  for (const [objective, goal] of Object.entries(objectives)) {
    const steps = guideSteps({ ...answers, objective, metric: goal.metric }, t);
    assert.equal(steps.length, 11);
    assert.equal(steps[2].lines[1], goal.path);
    assert.equal(steps.at(-1).lines[0], goal.test);
    assert.ok(steps.every((s) => s.title && s.question && s.lines.length === 3 && s.link.startsWith("https://")));
    const text = manualText(steps);
    for (const key of ["MYR", "Kuala Lumpur", "Kopi ais", "Melaka", "RM 5.00", "Local office teams",
      "Lunch break", "Delivery", "Publish", goal.cta, goal.metric]) assert.ok(text.includes(key), key);
    assert.doesNotMatch(text, /undefined|\{\w+\}/);
  }
});

test("daily budgets are estimates in sen and lifetime amounts are never multiplied", () => {
  const daily = guideSteps(answers, t)[3].lines[1];
  assert.match(daily, /RM 225.05/);
  assert.match(daily, /average/);
  const lifetime = guideSteps({ ...answers, period: "Entire campaign" }, t)[3].lines[1];
  assert.match(lifetime, /RM 32.15/);
  assert.doesNotMatch(lifetime, /225.05/);
  assert.equal(checkBrief(answers), "");
  for (const patch of [{ name: "" }, { audience: " " }, { region: "" }, { budget: "2.432" }, { days: "0" }])
    assert.ok(checkBrief({ ...answers, ...patch }));
});

test("the analysis checks missing totals, zero outcomes, traffic clicks and invalid data", () => {
  const report = { spent: "60.20", clicks: "50", impressions: "1000", results: "4" };
  assert.deepEqual(metrics(report, "Sales"), { ctr: "5.00%", cpm: "RM 60.20", cost: "RM 15.05", zero: false });
  assert.equal(metrics(report, "Traffic").cost, "RM 1.20");
  assert.equal(metrics(newGuide().report, "Leads").cost, "—");
  assert.deepEqual(metrics({ ...report, results: "0", impressions: "0" }, "Sales"),
    { ctr: "—", cpm: "—", cost: "—", zero: true });
  for (const patch of [{ spent: "-2" }, { clicks: "3.7" }, { impressions: "bad" }, { results: "1e3" }])
    assert.ok(metrics({ ...report, ...patch }, "Sales").error);
});

test("chat binds the current step, excludes other customer data and bounds recent context", () => {
  const current = guideSteps(answers, t)[3];
  const history = Array.from({ length: 9 }, (_, i) => ({ question: "Q" + i, reply: "R" + i, step: "Phase" + i }));
  const args = {
    answers: { ...answers, sales: "private orders", contact: "private contact", secret: "private key" },
    current, question: "Should I use daily?", history, lang: "ms", t,
  };
  const prompt = coachPrompt(args);
  assert.match(prompt, /Malaysian Malay/);
  assert.match(prompt, /RM 225.05/);
  assert.match(prompt, /Should I use daily/);
  assert.match(prompt, /Phase8/);
  assert.doesNotMatch(prompt, /private|Phase4|report":/);
  const large = coachPrompt({ ...args, lang: "en", report: { ...newGuide().report, spent: "123.45", secret: "private" },
    history: history.map((item) => ({ ...item, reply: "x".repeat(50000) })) });
  assert.ok(large.length <= 16000);
  assert.match(large, /English/);
  assert.match(large, /123.45/);
  assert.doesNotMatch(large, /private/);
  assert.equal(coachPrompt({ ...args, question: "x".repeat(17000) }), null);
});
