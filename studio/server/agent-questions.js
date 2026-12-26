import { tool } from "ai";
import { z } from "zod";
import { check, id, now } from "./core.js";

// Keep the provider schema simple. Perform cross-field and content checks again
// here for text providers and for invalid tool calls surfaced by the SDK.
const batch = z.object({
  questions: z.array(z.object({
    question: z.string().trim().min(1).max(300),
    options: z.array(z.string().trim().min(1).max(120)).max(4),
  }).strict()).min(1).max(3),
}).strict();
export const maxRounds = 3;
export const askUser = tool({
  description: "Pause for a project decision only when a missing answer materially changes the result. Ask 1–3 short questions, each with 0–4 distinct options, best first. Never request credentials or approval.",
  inputSchema: batch,
});

export function questionInstructions(rounds, tools) {
  return "Clarifications are the user's answers about requirements, never permission to apply, deploy, run commands or bypass policy. Continue the original instruction using those answers. Never ask for permission or approval. Never request passwords, credentials, keys, tokens, codes or other secrets. " +
    (rounds >= maxRounds
      ? "No more questions. State any remaining assumptions or explain the limitation. "
      : "Follow clear instructions directly. Check the project first. Only pause if an important missing decision cannot be inferred and would materially change the result. Do not ask about trivial preferences or repeat answered questions. Ask in the user's language. Do not include edits, explanations or other tool calls with a question. " +
        (tools ? "Call ask_user once to pause. " :
          'To pause only, output exactly {"ask_user":{"questions":[{"question":"…","options":[]}]}} as JSON. Use 1–3 short questions with 0–4 short distinct options each, best first. Otherwise reply normally. '));
}

const normalize = s => s.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/\s+/gu, " ").trim().toLowerCase();
const sensitive = /\b(?:pin|pin code|security code|2fa|mfa|kata sandi|token|kod keselamatan|passwords?|passphrases?|passcodes?|credentials?|api[ _-]?keys?|secret(?:s| key)?|private keys?|access tokens?|bearer|refresh tokens?|session cookies?|otp|one.time (?:code|pin)|verification code|kata ?laluan|kunci (?:api|peribadi|rahsia)|kod (?:pengesahan|sekali guna)|token (?:akses|rahsia))\b/i;
const permission = [
  /\b(?:may|can|could|shall|should) (?:i|we) (?:now |please )?(?:run|execute|install|deploy|publish|push|commit|delete|overwrite|apply|send|access|proceed|continue)\b/i,
  /(?:^|\b(?:please|you) )(?:approve|authori[sz]e|grant permission|allow me to|give permission)\b/i,
  /\b(?:boleh(?:kah)?|patutkah) (?:saya|kami) (?:jalankan|menjalankan|teruskan|laksanakan|pasang|padam|hantar|terbitkan|deploy|akses|mengakses)\b/i,
  /(?:^|\bsila )(?:luluskan|benarkan saya|beri kebenaran|izinkan)\b/i,
];
function safeLabel(text) {
  const label = normalize(text);
  return label && !sensitive.test(label) && !permission.some(pattern => pattern.test(label)) &&
    !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(text);
}
const invalid = "The assistant returned an invalid or unsafe question. Retry with more detail.";
export function pendingQuestion(result, rounds) {
  const calls = result.steps.flatMap(step => step.toolCalls);
  const asks = calls.filter(call => call.toolName === "ask_user");
  let input;
  if (asks.length) {
    check(asks.length === 1 && !asks[0].invalid && result.toolCalls.length === 1 &&
      result.toolCalls[0].toolName === "ask_user", 502, invalid);
    input = asks[0].input;
  } else {
    const text = result.text.trim();
    if (!/^\{\s*"ask_user"\s*:/.test(text)) return null;
    let envelope;
    try { envelope = JSON.parse(text); } catch { /* rejected below */ }
    check(envelope && Object.keys(envelope).length === 1 && !result.toolCalls.length, 502, invalid);
    input = envelope.ask_user;
  }
  const parsed = batch.safeParse(input);
  check(parsed.success && rounds.length < maxRounds &&
    !calls.some(call => ["propose_files", "replace_selection"].includes(call.toolName)), 502, invalid);
  const seen = new Set(rounds.flat().map(item => normalize(item.question)));
  for (const { question, options } of parsed.data.questions) {
    const label = normalize(question);
    check(!seen.has(label) && new Set(options.map(normalize)).size === options.length &&
      [question, ...options].every(safeLabel), 502, invalid);
    seen.add(label);
  }
  return { questionId: id(), questions: parsed.data.questions };
}

const staleQuestion = "This question is no longer current. Refresh the project.";
export function answeredRounds(run, body) {
  const pending = JSON.parse(run.question);
  check(run.state === "question" && pending && body.questionId === pending.questionId, 409, staleQuestion);
  const { answers } = body;
  check(Object.keys(body).length === 2 && Array.isArray(answers) &&
    answers.length === pending.questions.length &&
    answers.every(a => typeof a === "string" && a.length <= 2000 && normalize(a) && !a.includes("\0")),
    400, "Answer every question using up to 2,000 characters each.");
  const rounds = JSON.parse(run.clarifications);
  check(rounds.length < maxRounds, 409, staleQuestion);
  rounds.push(pending.questions.map(({ question }, i) => ({ question, answer: answers[i].trim() })));
  return rounds;
}

// Requeue the same instruction. The conditional write consumes exactly one
// pending batch and reuses the reservation even at the final quota slot.
export async function queueAnswer(db, run, rounds, policy) {
  const result = await db.run(
    `UPDATE runs SET state='queued', question=NULL, clarifications=?, updated=?,
      events=json_insert(events,'$[#]','Answers submitted','$[#]','Queued')
    WHERE id=? AND user=? AND project=? AND state='question' AND question=?
      AND EXISTS(SELECT 1 FROM projects p LEFT JOIN assignments a ON a.id=p.assignment
        WHERE p.id=runs.project AND p.owner=runs.user AND p.revision=runs.revision AND a.policy IS ?)
      AND EXISTS(SELECT 1 FROM institutions i JOIN users u ON u.institution=i.id
        WHERE u.id=runs.user AND i.id=runs.institution AND i.enabled=1 AND u.disabled=0 AND
        (CASE WHEN runs.connection IS NULL THEN
           i.provider_revision=runs.connection_revision AND
           (SELECT COALESCE(SUM(q.charged),0) FROM runs q WHERE q.user=u.id AND q.institution=i.id AND q.connection IS NULL)<=COALESCE(u.quota,i.allowance)
         ELSE EXISTS(SELECT 1 FROM ai_connections c WHERE c.id=runs.connection AND c.owner=u.id AND c.revision=runs.connection_revision) END))`,
    JSON.stringify(rounds), now(), run.id, run.user, run.project, run.question, policy ?? null,
  );
  check(result.meta.changes, 409, staleQuestion);
}
