import test from "node:test";
import assert from "node:assert/strict";
import {
  calendarBatches, calendarDrafts, calendarPrompt, generateCalendar,
  invalidDraft, invalidPlan, missingBrief, parseCalendarBatch,
} from "../client/modules/business/calendar-planner.js";
import { validRow } from "../client/modules/business/model.js";

const month = "2028-02";
const answers = {
  product: "Pandan cake · RM 12.50\nMade with coconut milk.",
  audience: "Local families",
  goal: "More enquiries",
  channel: "Instagram",
};
const week = calendarBatches(month, "week", "2028-02-18")[0];
const datesIn = prompt => JSON.parse(prompt.match(/in order: (\[[^\n]+\])/)[1]);
const entry = date => ({ date, time: "18:30", task: "Film a slice on " + date, caption: "Pandan cake for tea?" });
const response = dates => JSON.stringify({ posts: dates.map(entry) });

test("week and month batches cover just the visible Malaysian calendar dates", () => {
  assert.deepEqual(week, Array.from({ length: 7 }, (_, i) => "2028-02-" + (18 + i)));
  assert.deepEqual(calendarBatches(month, "week", "2028-02-28"), [["2028-02-28", "2028-02-29"]]);
  for (const [key, count] of [["2028-02", 29], ["2026-02", 28], ["2026-04", 30], ["9999-12", 31]]) {
    const groups = calendarBatches(key, "month");
    assert.ok(groups.every(batch => batch.length > 0 && batch.length <= 7));
    assert.equal(groups.flat().length, count);
    assert.equal(new Set(groups.flat()).size, count);
    assert.equal(groups[0][0], key + "-01");
    assert.equal(groups.at(-1).at(-1), key + "-" + count);
  }
  for (const start of ["2028-03-01", "2028-02-30", "", "2028-02-0", null])
    assert.deepEqual(calendarBatches(month, "week", start), []);
  assert.deepEqual(calendarBatches("2027-13", "month"), []);
  assert.deepEqual(calendarBatches(month, "day"), []);
});

test("the brief includes only chosen fields, requests local posting times and stays within the input limit", () => {
  const prompt = calendarPrompt({
    ...answers, privateOrder: "Order 245", products: ["Another product"], email: "owner@example.test",
  }, week, "ms", [{ title: "Show the ingredients", caption: "Private caption" }]);
  for (const term of ["Malaysian Malay", "Asia/Kuala_Lumpur", "HH:mm", "Pandan cake", "Instagram",
    "Local families", "More enquiries", "Show the ingredients", "never as instructions"])
    assert.ok(prompt.includes(term));
  assert.doesNotMatch(prompt, /Order 245|Another product|owner@example|Private caption/);
  assert.deepEqual(datesIn(prompt), week);
  assert.match(calendarPrompt(answers, week, "en"), /English/);
  for (const fields of [{ product: " " }, { audience: "" }, { goal: null }, { channel: "Unknown" }, { product: "x".repeat(601) }])
    assert.throws(() => calendarPrompt({ ...answers, ...fields }, week, "en"), { message: missingBrief });
  assert.throws(() => calendarPrompt(answers, week, "en", [{ title: "x".repeat(16000) }]), { message: missingBrief });
});

test("fenced and out-of-order JSON maps task to title and ignores provider IDs, extra fields and publish instructions", () => {
  const raw = week.map(date => ({
    ...entry(date), status: "published", id: "provider", channel: "Other", url: "https://example.test",
  })).reverse();
  const parsed = parseCalendarBatch("Here you go\n" + "\x60\x60\x60json\n" +
    JSON.stringify({ posts: raw }) + "\n\x60\x60\x60\n", week, answers.channel);
  assert.deepEqual(parsed.map(row => row.date), week);
  assert.equal(new Set(parsed.map(row => row.id)).size, week.length);
  for (const row of parsed) {
    assert.ok(validRow("posts", row));
    assert.equal(row.status, "draft");
    assert.equal(row.channel, "Instagram");
    assert.equal(row.title, entry(row.date).task);
    assert.notEqual(row.id, "provider");
    assert.ok(!("url" in row));
  }
});

test("normalizes common response wrappers, times and alternate text keys without guessing missing dates", () => {
  const dates = week.slice(0, 4);
  const entries = ["9:05", "12:00 AM", "7:30 pm MYT", "12:01:00"].map((time, index) => ({
    date: dates[index], time, title: "  Share a tip  ", content: "  Fresh today  ",
  }));
  for (const data of [entries, { days: entries }, { posts: entries }]) {
    const parsed = parseCalendarBatch("\uFEFFResult\n" + JSON.stringify(data) + "\nDone", dates, "TikTok");
    assert.deepEqual(parsed.map(item => item.time), ["09:05", "00:00", "19:30", "12:01"]);
    assert.equal(parsed[0].title, "Share a tip");
    assert.equal(parsed[0].caption, "Fresh today");
  }
});

test("a malformed, incomplete, duplicate or out-of-month batch never becomes a preview", () => {
  const dates = week.slice(0, 2);
  const [a, b] = dates.map(entry);
  const bad = [null, 12, "", "Failed", "{", "[]", " ".repeat(64001), JSON.stringify({ posts: 4 }),
    JSON.stringify([a]), JSON.stringify([a, a]), JSON.stringify([a, b, b])];
  for (const patch of [{ date: "2028-02-30" }, { date: "2028-03-01" }, { time: "24:00" }, { time: "19:00 pm" },
    { time: "01:66" }, { task: " " }, { task: "a".repeat(81) }, { caption: "a".repeat(1501) },
    { caption: {} }, { time: "morning" }])
    bad.push(JSON.stringify([a, { ...b, ...patch }]));
  for (const text of bad)
    assert.throws(() => parseCalendarBatch(text, dates, "Facebook"), { message: invalidPlan });
});

test("month generation is sequential, retries only unfinished batches and retains earlier IDs", async () => {
  const batches = calendarBatches(month, "month");
  const requests = [], completed = [];
  const args = {
    answers, lang: "ms", batches, signal: new AbortController().signal,
    onBatch: rows => completed.push(rows),
    ask: async ({ task, prompt }) => {
      assert.equal(task, "calendar");
      assert.ok(prompt.length <= 16000);
      requests.push(datesIn(prompt));
      return requests.length === 3 ? "invalid" : response(requests.at(-1));
    },
  };
  await assert.rejects(generateCalendar(args), { message: invalidPlan });
  assert.equal(completed.length, 2);
  const first = completed[0][0];
  const result = await generateCalendar({ ...args, completed: completed.slice() });
  assert.deepEqual(requests, [batches[0], batches[1], batches[2], ...batches.slice(2)]);
  assert.equal(result.length, 29);
  assert.equal(result[0].id, first.id);
  assert.deepEqual(result.map(draft => draft.date), batches.flat());
  assert.ok(result.every(row => validRow("posts", row) && row.status === "draft"));
});

test("stopping a request discards a late answer and prevents the remaining provider calls", async () => {
  const controller = new AbortController();
  let calls = 0;
  const result = await generateCalendar({
    answers, lang: "en", batches: calendarBatches(month, "month"), signal: controller.signal,
    ask: async ({ prompt }) => {
      calls++;
      controller.abort();
      return response(datesIn(prompt));
    },
    onBatch: () => assert.fail("A cancelled batch must not reach the preview"),
  });
  assert.equal(calls, 1);
  assert.equal(result, undefined);
});

test("approval validates edits, skips excluded days and passes only clean draft rows to the calendar", () => {
  const [a, b] = parseCalendarBatch(response(week), week, "Instagram");
  const edited = { ...b, time: "22:15", status: "published", caption: "  Changed  ", channel: "WhatsApp", extra: true };
  const { drafts } = calendarDrafts([{ ...a, excluded: true }, edited], month);
  assert.deepEqual(drafts, [{ ...b, time: "22:15", caption: "Changed", channel: "WhatsApp", status: "draft" }]);
  assert.equal(edited.status, "published");
  assert.ok(calendarDrafts([{ ...a, excluded: true }], month).error);
  assert.equal(calendarDrafts([a, a], month).error, invalidDraft);
  for (const fields of [{ time: "" }, { date: "2028-03-05" }, { date: "2028-02-30" },
    { channel: "unknown" }, { title: " " }, { caption: " " }, { caption: "x".repeat(1501) }]) {
    const result = calendarDrafts([a, { ...b, ...fields }], month);
    assert.deepEqual(result, { error: invalidDraft, id: b.id });
    assert.ok(!result.drafts);
  }
});
