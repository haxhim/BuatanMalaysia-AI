import { tool } from "ai";
import { z } from "zod";
import { assetType } from "../shared/project-paths.js";
import { check, now, safeFiles } from "./core.js";
import { checkMediaEdits } from "./project-media.js";
import { guardSchemaChange } from "./project-tables.js";
import { reviewProposal } from "./file-proposal.js";

export const workflowInstructions = {
  plan: "Plan only. Read relevant source, explain the current behavior and give an ordered implementation plan with file paths, dependencies, risks and acceptance tests. Do not implement or propose file changes. ",
  review: "Review only. Inspect relevant code for concrete defects and regressions. Prioritize findings by impact with a path, line, reproduction, expected behavior and test. Distinguish verified facts from hypotheses. Do not propose file changes. ",
  complete: "Complete the code at the caret. Call replace_selection once with a short insertion (up to 8 lines, 600 characters), without repeating the prefix, suffix, existing closing brackets or surrounding code. Return executable source for that position, no fences. ",
  inline: "Call replace_selection once with only the replacement for the editor selection. An empty selection means insert at the caret. Preserve surrounding indentation. Do not return a patch, fences or the rest of the file. ",
};

// Editor positions count a CRLF as one character. Resolve them against the
// server's saved source so surrounding text (including line endings) is exact.
function rawOffset(source, position) {
  let raw = 0;
  for (let i = 0; i < position && raw < source.length; i++)
    raw += source[raw] === "\r" && source[raw + 1] === "\n" ? 2 : 1;
  return raw;
}

export function selectionContext(files, target) {
  const { path, from, to } = target || {};
  check(
    typeof path === "string" && Object.hasOwn(files, path) && !assetType(path) &&
    Number.isSafeInteger(from) && Number.isSafeInteger(to) &&
    from >= 0 && from <= to && to - from <= 16000 &&
    to <= files[path].replace(/\r\n/g, "\n").length,
    400, "Select up to 16,000 characters in one source file.",
  );
  const source = files[path], start = rawOffset(source, from), end = rawOffset(source, to);
  for (const pos of [start, end])
    check(!/^[\uDC00-\uDFFF]$/.test(source[pos] || ""), 400, "Select whole characters.");
  return {
    path, start, end,
    line: source.slice(0, start).split(/\r\n?|\n/).length,
    before: source.slice(Math.max(0, start - 1600), start),
    selected: source.slice(start, end),
    after: source.slice(end, end + 1600),
  };
}

export function editorRequest(body, p) {
  const workflow = body.workflow ?? "build";
  check(typeof workflow === "string" && (workflow === "build" ||
    (body.mode === "developer" && Object.hasOwn(workflowInstructions, workflow))),
    400, "Choose an available coding action.");
  if (workflow !== "inline" && workflow !== "complete") return { workflow, target: null };
  check(body.revision === p.revision, 409, "The selection is out of date. Select the code again.");
  selectionContext(JSON.parse(p.files), body.target);
  const { path, from, to } = body.target;
  check(workflow !== "complete" || from === to, 400, "Place the cursor without selecting text.");
  return { workflow, target: JSON.stringify({ path, from, to }) };
}

export const replaceSelection = tool({
  description: "Submit replacement text only for the selected range, for review.",
  inputSchema: z.object({ summary: z.string(), replacement: z.string().max(100000) }),
});

export function inlineProposal(files, selection, calls) {
  const call = calls[0];
  check(calls.length === 1 && !call.invalid && call.toolName === "replace_selection",
    422, "The model did not return one replacement. Try again.");
  const { path, start, end } = selection, source = files[path];
  const { replacement, summary } = call.input;
  const lineBreak = source.match(/\r\n?|\n/)?.[0] || "\n";
  const content = source.slice(0, start) + replacement.replace(/\r\n?|\n/g, lineBreak) + source.slice(end);
  check(content !== source, 422, "The suggested code is identical to the selection.");
  return reviewProposal(files, [{
    toolName: "propose_files", input: { summary, files: [{ name: path, content }] },
  }]);
}

// The client chooses names only. Neither proposed nor restored contents are
// read from the approval request. Keep one reverse patch off the history API.
export async function applyProposal(db, p, r, requested) {
  const before = JSON.parse(p.files), offered = JSON.parse(r.changes);
  const names = requested === undefined ? Object.keys(offered) : requested;
  check(Array.isArray(names) && names.length > 0 && names.length <= 64 &&
    names.every(name => typeof name === "string" && Object.hasOwn(offered, name)) &&
    new Set(names).size === names.length, 400, "Select one or more proposed files.");
  const accepted = Object.fromEntries(names.map(name => [name, offered[name]]));
  const reverse = Object.fromEntries(names.map(name => [name, before[name] ?? null]));
  const files = safeFiles({ ...before, ...accepted });
  checkMediaEdits(before, files);
  const guard = await guardSchemaChange({ db, pid: p.id, stage: "preview" }, before, files);
  const results = await db.batch([
    [
      "UPDATE projects SET files=?,revision=revision+1,updated=?,sample=0 WHERE id=? AND owner=? AND revision=? AND EXISTS(SELECT 1 FROM runs WHERE id=? AND state='approval') AND (" + guard.sql + ")",
      JSON.stringify(files), now(), p.id, r.user, r.revision, r.id, ...guard.args,
    ],
    [
      "UPDATE runs SET state='completed',changes=?,checkpoint=?,events=json_insert(events,'$[#]','Files updated','$[#]','Completed'),updated=? WHERE id=? AND state='approval' AND changes()>0",
      JSON.stringify(accepted), JSON.stringify(reverse), now(), r.id,
    ],
    [
      "UPDATE runs SET checkpoint=NULL WHERE project=? AND id<>? AND checkpoint IS NOT NULL AND changes()>0",
      p.id, r.id,
    ],
  ]);
  check(results[0].meta.changes, 409,
    "Files changed since this proposal. Discard it and retry against the latest version.");
}

export async function undoProposal(db, p, r) {
  const conflict = "Only the latest applied AI edit can be undone before another save.";
  check(r.state === "completed" && r.checkpoint && p.revision === r.revision + 1, 409, conflict);
  const before = JSON.parse(p.files), files = { ...before };
  for (const [name, value] of Object.entries(JSON.parse(r.checkpoint))) {
    if (value === null) delete files[name];
    else files[name] = value;
  }
  safeFiles(files);
  checkMediaEdits(before, files);
  const guard = await guardSchemaChange({ db, pid: p.id, stage: "preview" }, before, files);
  const results = await db.batch([
    [
      "UPDATE projects SET files=?,revision=revision+1,updated=? WHERE id=? AND owner=? AND revision=? AND NOT EXISTS(SELECT 1 FROM runs WHERE project=? AND state IN ('queued','running','question','approval')) AND (" + guard.sql + ")",
      JSON.stringify(files), now(), p.id, r.user, p.revision, p.id, ...guard.args,
    ],
    [
      "UPDATE runs SET checkpoint=NULL,events=json_insert(events,'$[#]','AI changes undone'),updated=? WHERE id=? AND changes()>0",
      now(), r.id,
    ],
  ]);
  check(results[0].meta.changes, 409, conflict);
}
