import test from "node:test";
import assert from "node:assert/strict";
import {
  calendarDays, checkLeave, checkTime, digestTranscript, displayDuration, leaveUsed, localMinute,
  payrollTotals, peopleCounts, scoreAssessment, shiftRange,
} from "../client/modules/business/SuitePeopleData.js";

const row = (kind, id, data) => ({ kind, id, data, version: 1 });

test("Malaysia clock crosses midnight, supports overnight shifts and deducts breaks", () => {
  assert.equal(localMinute(Date.parse("2026-12-31T16:01Z")), "2027-01-01T00:01");
  const range = shiftRange({ date: "2026-12-31", start: "23:15", end: "07:45" });
  assert.equal(range.to - range.from, 510);
  assert.equal(shiftRange({ date: "2026-12-31", start: "09:00", end: "09:00" }), null);
  const entry = checkTime({ clockIn: "2026-12-31T23:15", clockOut: "2027-01-01T07:45",
    breakMinutes: 30 }, [], null, "2027-01-01T07:45");
  assert.equal(entry.date, "2026-12-31");
  assert.equal(entry.status, "closed");
  assert.equal(displayDuration(entry.minutes), "8h 00m");
});

test("time and leave checks distinguish duplicates from edits and unrelated employees", () => {
  const now = "2026-02-21T12:00";
  const open = checkTime({ employeeId: "a", clockIn: now }, [], null, now);
  const entry = row("attendance", "1", open);
  assert.throws(() => checkTime(open, [entry], null, now), /overlapping/);
  assert.equal(checkTime({ ...open, clockOut: now }, [entry], entry, now).minutes, 0);
  assert.throws(() => checkTime({ ...open, clockIn: "2026-02-21T12:01" }, [], null, now), /future/);
  assert.throws(() => checkTime({ ...open, clockIn: "2026-02-21T11:00", clockOut: now, breakMinutes: 60 }, [], null, now), /Breaks/);
  assert.equal(checkTime({ ...open, employeeId: "b" }, [entry], null, now).status, "open");
  assert.equal(calendarDays("2028-02-28", "2028-03-01"), 3);
  assert.equal(calendarDays("2027-02-29", "2027-03-01"), 0);
  const request = { employeeId: "a", type: "annual", status: "approved", date: "2026-02-01", end: "2026-02-02", days: "1.5" };
  const leave = row("leave", "2", checkLeave(request, []));
  assert.equal(leaveUsed([leave], "a", "2026"), 1.5);
  assert.equal(leaveUsed([leave], "b", "2026"), 0);
  assert.equal(leaveUsed([leave], "a", "2027"), 0);
  assert.equal(leaveUsed([leave], "a", "2026", "2"), 0);
  assert.throws(() => checkLeave(request, [leave]), /overlaps/);
  assert.throws(() => checkLeave({ ...request, days: .75 }, []), /half days/);
  assert.throws(() => checkLeave({ ...request, end: "2027-01-01" }, []), /calendar year/);
  assert.equal(checkLeave(request, [leave], leave).days, 1.5);
});

test("payroll uses only manually supplied amounts in sen and keeps employer costs separate", () => {
  const pay = { base: "3000.01", allowance: "50", extra: "125", bonus: "0.99",
    epf: "300", socso: "15", eis: "6.70", pcb: "80.10", other: "0.20",
    companyEpf: "200.60", companySocso: "50", companyEis: "6.70" };
  assert.deepEqual(payrollTotals(pay), {
    grossSen: 317600, deductionSen: 40200, netSen: 277400, employerSen: 25730, costSen: 343330,
  });
  assert.equal(payrollTotals({ base: "5000" }).deductionSen, 0);
  for (const base of ["-1", "3.123", "1e5", "NaN"]) assert.throws(() => payrollTotals({ base }), /decimal/);
  assert.throws(() => payrollTotals({ base: "1.00", pcb: "1.01" }), /exceed/);
});

test("review scoring respects different skill maxima, missing answers and valid zero", () => {
  const items = [{ skill: "Editing", score: "6", max: "8" }, { skill: "Proofreading", score: "0", max: "2" }];
  assert.deepEqual(scoreAssessment(items), { earned: 6, possible: 10, percentage: 60 });
  assert.equal(scoreAssessment([{ ...items[0], score: "" }]).percentage, null);
  assert.throws(() => scoreAssessment([{ ...items[1], score: "3" }]), /maximum/);
  assert.throws(() => scoreAssessment([]), /skill/);
});

test("only aggregate HR counts reach a briefing, with no names, salaries or double-counted hires", () => {
  const rows = [
    row("employee", "e1", { status: "active", candidateId: "c1", name: "Private Name", base: "8757.43" }),
    row("employee", "e2", { status: "inactive" }),
    row("candidate", "c1", { status: "offer" }),
    row("candidate", "c2", { status: "interview", notes: "never share" }),
    row("candidate", "c3", { status: "withdrawn" }),
    row("job", "j1", { status: "open" }),
    row("claim", "l1", { status: "pending", amountSen: 800540 }),
    row("attendance", "t1", { status: "open" }),
    row("leave", "l2", { status: "approved", date: "2026-02-20", end: "2026-02-22" }),
    row("leave", "l3", { status: "pending" }),
    row("payroll", "p1", { status: "draft" }),
  ];
  assert.deepEqual(peopleCounts(rows, "2026-02-22"), {
    staff: 1, present: 1, away: 1, leave: 1, claims: 1, jobs: 1, candidates: 1, payroll: 1,
  });
  assert.equal(peopleCounts(rows, "2026-02-23").away, 0);
});

test("local meeting extracts prioritise decisions and isolate Malay and English follow-ups", () => {
  const text = "Minutes from Monday. We agreed to publish on Friday.\nJamal akan semak jadual. Ona will proofread.";
  const result = digestTranscript(text);
  assert.match(result.summary, /^We agreed/);
  assert.equal(result.tasks, "Jamal akan semak jadual.\nOna will proofread.");
  assert.deepEqual(digestTranscript(""), { summary: "", tasks: "" });
});
