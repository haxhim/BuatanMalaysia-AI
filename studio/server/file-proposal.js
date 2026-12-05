import { tool } from "ai";
import { z } from "zod";
import { assetType } from "../shared/project-paths.js";
import { check, safeFiles } from "./core.js";
import { checkMediaEdits } from "./project-media.js";

const proposalError =
  "The model returned an incomplete file proposal. Try asking for one specific change.";
const matchError =
  "A proposed edit did not match the saved source exactly. Try naming the page and the text to change.";

export const proposeFiles = tool({
  description:
    "Propose edits for review. Use exact text edits for existing files and full contents for new or fully rewritten files. Include only changed files.",
  inputSchema: z.object({
    summary: z.string(),
    files: z
      .array(z.object({ name: z.string(), content: z.string() }))
      .max(40)
      .optional(),
    edits: z
      .array(
        z.object({
          name: z.string(),
          find: z.string().min(1),
          replace: z.string(),
          all: z
            .boolean()
            .optional()
            .describe(
              "Set true only to change every exact occurrence in this file. By default find must match once.",
            ),
        }),
      )
      .max(128)
      .optional(),
  }),
});

function replaceText(source, edit) {
  const parts = source.split(edit.find);
  const count = parts.length - 1;
  check(count > 0 && (edit.all || count === 1), 422, matchError);
  // Bound the expanded result before allocating a repeated replacement. safeFiles checks UTF-8 bytes.
  check(
    source.length + count * (edit.replace.length - edit.find.length) <= 100000,
    422,
    "The proposed changes exceed the file size limit. Try a smaller edit.",
  );
  return parts.join(edit.replace);
}

export function reviewProposal(original, calls) {
  const changes = Object.create(null);
  const summaries = [];
  for (const call of calls) {
    check(
      call.toolName === "propose_files" && !call.invalid,
      502,
      proposalError,
    );
    const { summary, files = [], edits = [] } = call.input;
    check(files.length || edits.length, 502, proposalError);
    if (summary.trim()) summaries.push(summary.trim());
    for (const file of files) {
      check(!Object.hasOwn(changes, file.name), 502, proposalError);
      changes[file.name] = file.content;
    }
    for (const edit of edits) {
      check(
        Object.hasOwn(original, edit.name) && !assetType(edit.name),
        422,
        matchError,
      );
      changes[edit.name] = replaceText(
        changes[edit.name] ?? original[edit.name],
        edit,
      );
    }
  }
  safeFiles({ ...original, ...changes });
  checkMediaEdits(original, changes);
  return {
    changes,
    summary: summaries.join("\n\n") || "Review the proposed file changes.",
  };
}
