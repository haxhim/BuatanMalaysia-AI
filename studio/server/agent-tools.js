import { parse as parseJS } from "acorn";
import { tool } from "ai";
import { parse } from "parse5";
import postcss from "postcss";
import { z } from "zod";
import { isArtworkPath, pageFile, pageRoute, visibleSource } from "../public/app-files.js";
import { assetType } from "../shared/project-paths.js";
import { proposeFiles, reviewProposal } from "./file-proposal.js";

const matchLimit = 20;
const diagnosticLimit = 16;
const messages = {
  js: "Check the JavaScript syntax.",
  css: "Check the CSS syntax.",
  json: "Check the JSON syntax.",
  html: "Check the HTML syntax.",
  link: "This local page was not found.",
  asset: "This local asset was not found.",
  parse: "This file could not be checked.",
};

function location(source, offset) {
  const lines = source.slice(0, offset).split(/\r\n?|\n/);
  return { line: lines.length, column: lines.at(-1).length + 1 };
}

export function searchProject(files) {
  return tool({
    description:
      "Find literal text across saved project sources, ignoring case by default. Supply an exact path to narrow results. Follow nextOffset for more matches. Each match has a one-based line and column and a zero-based read_project_file offset.",
    inputSchema: z.object({
      query: z.string().min(1).max(160),
      path: z.string().min(1).max(180).optional(),
      caseSensitive: z.boolean().optional(),
      offset: z.number().int().min(0).max(360000).optional(),
    }),
    execute: async ({ query, path, caseSensitive = false, offset = 0 }) => {
      if (path !== undefined && (!Object.hasOwn(files, path) || assetType(path)))
        return { error: "Choose a text file from the project file index." };
      const matches = [];
      // Escape every metacharacter. The i flag folds case without changing source offsets.
      const literal = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(literal, caseSensitive ? "gu" : "giu");
      let skipped = 0, size = 0;
      for (const name of path === undefined ? Object.keys(files) : [path]) {
        if (assetType(name)) continue;
        const source = files[name];
        for (const hit of source.matchAll(pattern)) {
          if (skipped++ < offset) continue;
          const match = {
            path: name,
            ...location(source, hit.index),
            offset: hit.index,
            text: source.slice(Math.max(0, hit.index - 40), hit.index + hit[0].length + 60),
          };
          size += JSON.stringify(match).length;
          if (matches.length === matchLimit || size > 10000)
            return { matches, nextOffset: offset + matches.length };
          matches.push(match);
        }
      }
      return { matches, nextOffset: null };
    },
  });
}

// Parse untrusted source only. Never execute scripts, resolve source maps or fetch URLs.
function syntax(type, source, report, start = 0, sourceType = "script") {
  try {
    if (type === "js") parseJS(source, { ecmaVersion: "latest", sourceType });
    else if (type === "css") postcss.parse(source, { map: false });
    else JSON.parse(source);
  } catch (error) {
    if (type === "css" && error.name === "CssSyntaxError")
      return report(type, start + (error.input?.offset ?? 0));
    if (!(error instanceof SyntaxError)) return report("parse", start);
    // Avoid returning parser errors, which can include the file text.
    const at = /position (\d+)/.exec(error.message);
    const offset = error.pos ?? (at ? Number(at[1]) : source.length);
    report(type, start + Math.min(source.length, offset));
  }
}

const origin = "https://studio-project.invalid";
function missingReference(pages, base, value, isPage) {
  if (!value || value.startsWith("#")) return false;
  try {
    const url = new URL(value, base);
    if (url.origin !== origin) return false;
    const path = decodeURIComponent(url.pathname);
    return isPage
      ? !pageFile(pages, path)
      : !isArtworkPath(path) && !Object.hasOwn(pages, path.slice(1));
  } catch {
    return true;
  }
}

function inspectHTML(pages, path, source, report) {
  const root = parse(source, {
    sourceCodeLocationInfo: true,
    onParseError(error) {
      // Studio also accepts HTML fragments without a doctype.
      if (error.code !== "missing-doctype") report("html", error.startOffset);
    },
  });
  const base = new URL(pageRoute(path), origin + "/");
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    for (let i = (node.childNodes?.length ?? 0) - 1; i >= 0; i--)
      stack.push(node.childNodes[i]);
    const tag = node.tagName, loc = node.sourceCodeLocation;
    if (!tag || !loc) continue;
    const attr = (name) => node.attrs.find((a) => a.name === name)?.value;
    const anchor = tag === "a";
    const sheet = tag === "link" && /\bstylesheet\b/i.test(attr("rel") || "");
    const key = anchor || sheet ? "href" : "src";
    if ((anchor || sheet || tag === "script" || tag === "img") &&
        missingReference(pages, base, attr(key), anchor))
      report(anchor ? "link" : "asset", loc.attrs[key].startOffset);
    const type = (attr("type") || "").trim().toLowerCase();
    const inline = tag === "script" && !attr("src") &&
      ["", "text/javascript", "application/javascript", "module"].includes(type);
    if (tag === "style" || inline) {
      const start = loc.startTag.endOffset;
      syntax(
        inline ? "js" : "css",
        source.slice(start, loc.endTag?.startOffset ?? loc.endOffset),
        report,
        start,
        type === "module" ? "module" : "script",
      );
    }
  }
}

// The same checks serve the local diagnostics panel and the model's dry run.
// Only public files can satisfy a browser reference (e.g. data/*.json stays private).
export function inspectSource(files) {
  const pages = visibleSource(files);
  const diagnostics = [];
  let checked = 0, truncated = false;
  for (const [path, source] of Object.entries(files)) {
    const type = path.split(".").at(-1);
    if (!["js", "css", "html", "json"].includes(type)) continue;
    const report = (code, offset) => {
      if (diagnostics.length >= diagnosticLimit) {
        truncated = true;
        return;
      }
      diagnostics.push({ path, ...location(source, offset), code, message: messages[code] });
    };
    checked++;
    try {
      if (type === "html") inspectHTML(pages, path, source, report);
      else syntax(type, source, report);
    } catch {
      report("parse", 0);
    }
    if (truncated) break;
  }
  return { ok: diagnostics.length === 0, checked, diagnostics, truncated };
}

export function checkProject(files, onResult) {
  return tool({
    description:
      "Run static syntax and local reference checks on the saved project with {}, or test a temporary proposal using the same files and edits as propose_files. This does not execute or change files. Correct issues and call propose_files separately for review.",
    inputSchema: proposeFiles.inputSchema.partial(),
    execute: async (input) => {
      let result;
      try {
        const changes = input.files?.length || input.edits?.length
          ? reviewProposal(files, [{
              toolName: "propose_files",
              input: { summary: "", ...input },
            }]).changes
          : {};
        result = inspectSource({ ...files, ...changes });
      } catch (error) {
        if (!error.status) throw error;
        result = {
          ok: false, checked: 0, diagnostics: [], truncated: false,
          error: error.message.slice(0, 400),
        };
      }
      await onResult?.(result);
      return result;
    },
  });
}
