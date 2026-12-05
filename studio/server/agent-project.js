import { tool } from "ai";
import { z } from "zod";
import { schemaPath } from "../shared/project-schema.js";
import { assetType } from "../shared/project-paths.js";

const inlineLimit = 90000;
const initialLimit = 32000;
const chunkSize = 12000;
const priority = [
  "index.html",
  schemaPath,
  "database/collections.json",
  "AGENTS.md",
  "README.md",
];

export function projectSource(files) {
  const paths = Object.keys(files);
  const total = paths.reduce((size, path) => size + files[path].length, 0);
  const paged = total > inlineLimit;
  const selected = {};
  let size = 0;
  const ordered = [
    ...new Set([
      ...priority.filter((path) => Object.hasOwn(files, path)),
      ...paths,
    ]),
  ];
  for (const path of ordered) {
    const source = files[path];
    if (paged && size + source.length > initialLimit) continue;
    selected[path] = source;
    size += source.length;
  }
  const fileIndex = paths.map((path) => ({
    path,
    length: files[path].length,
    ...(assetType(path) ? { mediaType: assetType(path) } : {}),
  }));
  return { files: selected, fileIndex, paged };
}

// Only the immutable file map loaded by the authorized project route is in scope.
export function readProjectFile(files) {
  return tool({
    description:
      "Read the saved source of a file in the current project. Use its exact path from fileIndex. Use nextOffset to continue a long file.",
    inputSchema: z.object({
      path: z.string().min(1).max(180),
      offset: z.number().int().nonnegative().optional(),
    }),
    execute: async ({ path, offset = 0 }) => {
      if (!Object.hasOwn(files, path))
        return { error: "File is not in this project." };
      const source = files[path];
      if (offset > source.length)
        return {
          error: "Offset is beyond the end of this file.",
          length: source.length,
        };
      const content = source.slice(offset, offset + chunkSize);
      const end = offset + content.length;
      return {
        path,
        offset,
        content,
        nextOffset: end < source.length ? end : null,
      };
    },
  });
}

// The provider receives schema metadata and editable source. A deployed revision may
// differ from the draft. Customer records, sessions and credentials stay on the host.
function tableNames(source) {
  try {
    return Object.keys(JSON.parse(source || "{}")?.tables || {});
  } catch {
    return [];
  }
}

export async function projectDatabaseContext(db, projectId, files) {
  const deployment = await db.one(
    `SELECT revision, json_extract(files, '$."database/schema.json"') AS schemaText
       FROM deployments WHERE project=? AND published=1`,
    projectId,
  );
  return {
    engine: "SQLite",
    schemaFile: schemaPath,
    draftTables: tableNames(files[schemaPath]),
    seedManifest: "database/collections.json",
    runtime: ["tables.list", "tables.create", "tables.update", "tables.delete"],
    published: deployment
      ? {
          revision: deployment.revision,
          tables: tableNames(deployment.schemaText),
        }
      : null,
  };
}
