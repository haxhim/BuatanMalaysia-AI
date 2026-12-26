// Shared by the public form and the installation's private CRM. Never spread
// fields supplied by a public visitor into the saved lead.
export const outreachChannels = ["WhatsApp", "Email", "SMS"];
export const purchaseWindows = { now: "Ready now", month: "Within a month", later: "Exploring" };

export function leadRating(intent, budgetSen, thresholdSen, answer) {
  const timing = intent === "now" ? 50 : intent === "month" ? 30 : 10;
  const budget = budgetSen > 0 ? (budgetSen >= thresholdSen ? 30 : 10) : 0;
  return timing + budget + (answer.trim() ? 20 : 0);
}

export function captureLead(formRow, input) {
  const fail = () => { throw new Error("Check the contact details, budget and permissions."); };
  if (!input || typeof input !== "object" || Array.isArray(input)) fail();
  const read = (key, limit) => {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.length > limit) fail();
    return value.trim();
  };
  const name = read("name", 100), phone = read("phone", 40), email = read("email", 254);
  const answer = read("answer", 1200), intent = read("intent", 8);
  const { budgetSen = 0, consent = [] } = input;
  if (!name || (!phone && !email) || !Object.hasOwn(purchaseWindows, intent)
    || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    || (phone && !destination({ phone }, "WhatsApp"))
    || !Number.isSafeInteger(budgetSen) || budgetSen < 0 || budgetSen > 9999999999
    || !Array.isArray(consent) || consent.length > outreachChannels.length
    || consent.some(item => !outreachChannels.includes(item) || !(item === "Email" ? email : phone))) fail();
  const { thresholdSen, priorityOwner, owner, adId, source, question } = formRow.data;
  const score = leadRating(intent, budgetSen, thresholdSen || 0, answer);
  return {
    name, phone, email, answer, budgetSen, intent, consent: [...new Set(consent)],
    formId: formRow.id || "", adId: adId || "", source: source || "", question: question || "",
    thresholdSen: thresholdSen || 0, owner: score >= 70 && priorityOwner ? priorityOwner : owner || "",
    score, created: new Date(Date.now() + 28800000).toISOString().slice(0, 10),
  };
}

export function destination(data, channel) {
  if (channel === "Email") return typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (!["SMS", "WhatsApp"].includes(channel) || typeof data.phone !== "string"
    || !/^\+?[\d ()-]+$/.test(data.phone)) return "";
  const digits = data.phone.replace(/\D/g, "");
  // Treat national numbers as Malaysian. Preserve explicit international numbers.
  const international = data.phone.startsWith("+") ? digits : digits.startsWith("00")
    ? digits.slice(2) : digits.startsWith("0") ? "6" + digits : digits;
  return /^[1-9]\d{6,14}$/.test(international) ? international : "";
}

export function personalised(text, lead) {
  return text.replace(/\{(name|owner|source)\}/g, (_, key) => lead[key] || "");
}

// A repeated address with conflicting consent is held for manual review.
// This also suppresses earlier snapshots if the contact withdraws permission.
export function audience(leads, deals, filter) {
  const { channel, owner, source, minScore, stage, recipients } = filter;
  const selected = recipients ? new Set(recipients) : null;
  const stageLeads = stage && new Set(deals.filter(row => row.data.stage === stage).map(row => row.data.leadId));
  const blocked = new Set(leads.filter(row => !Array.isArray(row.data.consent) || !row.data.consent.includes(channel))
    .map(row => destination(row.data, channel)));
  const seen = new Set(), eligible = [];
  let skipped = 0;
  for (const lead of leads) {
    const data = lead.data;
    if ((selected && !selected.has(lead.id)) || (stage && !stageLeads.has(lead.id))
      || (owner && data.owner !== owner) || (source && data.source !== source)
      || data.score < Number(minScore || 0)) continue;
    const address = destination(data, channel);
    if (!address || blocked.has(address) || seen.has(address)) {
      skipped++;
      continue;
    }
    seen.add(address);
    eligible.push(lead);
  }
  return { eligible, skipped };
}

const validDate = s => typeof s==="string" && /^\d{4}-\d\d-\d\d$/.test(s) &&
  s>="1900-01-01" && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const openDeal = ({stage}) => !["won","lost"].includes(stage);

export function triggerDate(rule,event) {
  const data=event.data;
  if(rule.trigger==="lead")return event.kind==="lead"?data.created:null;
  if(event.kind!=="deal")return null;
  if(rule.trigger==="won")return data.stage==="won"?data.history?.at(-1)?.date:null;
  return rule.trigger==="due" && openDeal(data) ? data.due : null;
}

export function followupQueue(rule, leads, deals, today) {
  const { eligible } = audience(leads, deals, rule);
  const delay = Number(rule.delay) || 0;
  if (!Number.isInteger(delay) || delay < 0 || delay > 365) return [];
  const queue = [];
  for (const lead of eligible) {
    const events = rule.trigger === "lead" ? [lead] : deals.filter(row => row.data.leadId === lead.id &&
      (rule.trigger === "won" ? row.data.stage === "won" : openDeal(row.data)));
    for (const row of events) {
      const start = triggerDate(rule,row);
      if (!validDate(start)) continue;
      const due = new Date(Date.parse(start) + delay * 86400000).toISOString().slice(0, 10);
      if (!validDate(due)) continue;
      const key = row.id + "/" + start;
      queue.push({ key, due, lead, event: row, status: rule.log?.[key]?.status || (due <= today ? "due" : "waiting") });
    }
  }
  return queue.sort((a, b) => a.due.localeCompare(b.due));
}
