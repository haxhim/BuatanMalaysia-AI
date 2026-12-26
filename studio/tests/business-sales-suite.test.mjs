import { test } from "node:test";
import assert from "node:assert/strict";
import { captureLead, leadRating } from "../shared/business-leads.js";
import {
  adStats, audience, contactPreview, contactSheet, destination, followupQueue, personalised, qualifyMessage, recordStage, safeMedia,
} from "../client/modules/business/SuiteSalesModel.js";

const form = { id: "form", data: { owner: "Team", priorityOwner: "Sales", thresholdSen: 25000,
  adId: "ad", source: "Shop", question: "What do you need?", token: "private" } };
const contact = { name: " Ana ", phone: "+60 12-345 6789", email: "a@example.org",
  answer: " Gift box ", budgetSen: 25000, intent: "month", consent: ["Email", "WhatsApp"] };
const lead = { id: "lead", kind: "lead", data: { ...captureLead(form, contact), created: "2028-02-28" } };
const sale = { id: "sale", kind: "deal", data: { leadId: lead.id, stage: "qualified", due: "2028-02-29" } };

test("captured leads derive attribution, score and routing from the saved form", () => {
  const data = captureLead(form, { ...contact, adId: "other", score: 0, owner: "Other", token: "x", notes: "x" });
  assert.equal(data.name, "Ana");
  assert.equal(data.answer, "Gift box");
  assert.equal(data.formId, "form");
  assert.equal(data.adId, "ad");
  assert.equal(data.score, 80);
  assert.equal(data.owner, "Sales");
  assert.equal(data.token, undefined);
  assert.equal(data.notes, undefined);
  assert.equal(captureLead(form, { ...contact, budgetSen: 24999 }).owner, "Team");
  assert.equal(leadRating("now", 0, 25000, "test"), 70);
  assert.equal(leadRating("later", 0, 0, " "), 10);
  assert.deepEqual(captureLead(form, { name: "Bob", phone: "0131234567", intent: "later" }).consent, []);
});

test("public lead capture rejects malformed fields and permissions without an address", () => {
  for (const input of [{ name: " " }, { email: "bad" }, { name: 5 }, { intent: "constructor" },
    { consent: ["private"] }, { consent: "SMS" }, { email: "" }, { phone: "" }, { budgetSen: -1 },
    { budgetSen: 1.5 }, { phone: "123" }, { budgetSen: 1e10 }, { answer: "a".repeat(1201) }])
    assert.throws(() => captureLead(form, { ...contact, ...input }), /contact details/);
});

test("outreach segments by owner, source, score and stage, then deduplicates and checks current permission", () => {
  const criteria = { channel: "WhatsApp", stage: "qualified", owner: "Sales", source: "Shop", minScore: 80 };
  const testAudience = (filters = {}) => audience([lead], [sale], { ...criteria, ...filters }).eligible;
  assert.deepEqual(testAudience(), [lead]);
  for (const filter of [{ channel: "SMS" }, { stage: "won" }, { owner: "Other" }, { minScore: 81 },
    { source: "other" }, { recipients: ["other"] }]) assert.equal(testAudience(filter).length, 0);
  const sameAddress = { ...lead, id: "two", data: { ...lead.data, phone: "0123456789", email: "A@example.org" } };
  for (const channel of ["WhatsApp", "Email"]) {
    const leads = [lead, sameAddress];
    assert.equal(destination(lead.data, channel), destination(sameAddress.data, channel));
    assert.equal(audience(leads, [], { channel }).eligible.length, 1);
    const revoked = { ...sameAddress, data: { ...sameAddress.data, consent: [] } };
    assert.equal(audience([lead, revoked], [], { channel, recipients: [lead.id] }).eligible.length, 0);
  }
  assert.equal(personalised("{name} · {owner} · {source} · {unknown}", lead.data), "Ana · Sales · Shop · {unknown}");
});

test("follow-ups respect dates, qualifying events, prior reviews and revoked permission", () => {
  const queued = (rule, today = "2028-02-29", deals = [sale]) =>
    followupQueue({ channel: "Email", delay: 1, ...rule }, [lead], deals, today);
  assert.equal(queued({ trigger: "lead" })[0].status, "due");
  assert.equal(queued({ trigger: "lead", channel: "SMS" }).length, 0);
  const [step] = queued({ trigger: "due" });
  assert.equal(step.due, "2028-03-01");
  assert.equal(step.status, "waiting");
  assert.equal(queued({ trigger: "due", log: { [step.key]: { status: "reviewed" } } }, "2028-03-01")[0].status, "reviewed");
  assert.equal(queued({ trigger: "won" }).length, 0);
  const won = { ...sale, data: recordStage({ ...sale.data, stage: "won" }, sale, "2028-02-28") };
  assert.equal(queued({ trigger: "won" }, "2028-02-29", [won])[0].status, "due");
  assert.equal(queued({ trigger: "due" }, "2028-02-29", [won]).length, 0);
  assert.equal(recordStage(won.data, won, "2028-03-01").history.length, 1);
  assert.throws(() => recordStage({ stage: "unknown" }, won, "2028-03-01"), /sales stage/);
});

test("WhatsApp qualification respects both language packs and human handover", () => {
  assert.deepEqual(qualifyMessage("Bajet RM 81.20, esok"), { intent: "now", budgetSen: 8120, stopped: false });
  assert.equal(qualifyMessage("Maybe next week?").intent, "month");
  for (const text of ["STOP", "admin", "Saya mahu ejen", "jangan balas", "unsubscribe"])
    assert.equal(qualifyMessage(text).stopped, true);
  assert.equal(qualifyMessage("RM1,200").budgetSen, "");
});

test("ad review handles zero results, spend limits and safe external references", () => {
  const data = { spendSen: 3000, results: 0, budgetSen: 10000, targetSen: 400, impressions: 200, clicks: 8 };
  const stats = adStats(data);
  assert.equal(stats.costSen, null);
  assert.equal(stats.ctr, "4.00%");
  assert.equal(stats.used, 30);
  assert.match(stats.decision, /30%/);
  assert.equal(adStats({ ...data, results: 7 }).costSen, 429);
  assert.match(adStats({ ...data, results: 7 }).decision, /above target/);
  assert.match(adStats({ ...data, spendSen: 10000 }).decision, /Budget reached/);
  for (const url of ["javascript:alert(1)", "data:text/plain,hi", "https://a:b@example.org/", "//host.test"])
    assert.equal(safeMedia(url), "");
  assert.equal(safeMedia("https://example.org/video.mp4"), "https://example.org/video.mp4");
});

test("contact sheets map bilingual columns, ignore permissions and skip duplicate or incomplete records", () => {
  const sheet = contactSheet('Nama,Telefon,E-mel,Consent\r\n"Lee, Min",01123456789,,SMS\r\nAna,0060123456789,,WhatsApp\r\nAli,,wrong,Email');
  assert.equal(sheet.mapping.name, 0);
  assert.equal(sheet.mapping.phone, 1);
  assert.equal(sheet.mapping.email, 2);
  const { accepted, rejected } = contactPreview(sheet, [lead]);
  assert.equal(accepted.length, 1);
  assert.deepEqual(rejected, [3, 4]);
  assert.equal(accepted[0].name, "Lee, Min");
  assert.deepEqual(accepted[0].consent, []);
  assert.equal(contactPreview(sheet, [lead, { data: accepted[0] }]).accepted.length, 0);
  assert.throws(() => contactSheet('Name\n"Unclosed'), /CSV/);
});
