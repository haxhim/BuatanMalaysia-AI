import { integrationProject } from "./integrations.js";
import { boundedBytes } from "./binary-body.js";
import { unzipSync } from "fflate";
import {
  archiveLimits,
  readTemplateArchive,
} from "../shared/template-archive.js";
import { TEMPLATES, templatesFor } from "../shared/templates.js";
import { check, id, json, now, owned, safeFiles, string } from "./core.js";
import { validateApp } from "./app-data.js";
import { assetStatements, mediaHash } from "./project-media.js";

const publicFields = "id,name,description,template,language,updated";
function pageLanguage(files, fallback) {
  const root = (files["index.html"] || "").match(/<html\b[^>]*>/i)?.[0] || "";
  const value = root.match(/\blang\s*=\s*["']?(ms|en)(?=[-_"'\s>])/i)?.[1];
  return value ? value.toLowerCase() : fallback;
}
function htmlTitle(files) {
  const title =
    (files["index.html"] || "").match(
      /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i,
    )?.[1] || "";
  const entities = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  return title
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, key) => entities[key])
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

async function requestBytes(req) {
  const limit = archiveLimits.compressed;
  check(
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ===
      "application/zip",
    415,
    "Upload a ZIP file.",
  );
  return boundedBytes(
    req,
    limit,
    "Import a ZIP of 16 MiB or less.",
    "Select a ZIP file to import.",
  );
}

async function snapshot(db, owner, values, files, assets = new Map(), pack = null) {
  const row = {
    id: id(),
    name: string(values.name, "template name", 100),
    description: string(values.description, "template description", 2500, 0),
    template: values.template,
    language: values.language,
    updated: now(),
  };
  const source = JSON.stringify(safeFiles(files));
  const writes = [];
  for (const [hash, bytes] of assets)
    writes.push(...assetStatements(hash, bytes));
  const guard = pack
    ? " WHERE EXISTS (SELECT 1 FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND digest=?)"
    : "";
  writes.push([
    "INSERT INTO user_templates(id,owner,name,description,template,language,files,updated) SELECT ?,?,?,?,?,?,?,?" + guard,
    row.id,
    owner,
    row.name,
    row.description,
    row.template,
    row.language,
    source,
    row.updated,
    ...(pack ? [pack.id, owner, pack.digest] : []),
  ]);
  const results = await db.batch(writes);
  if (pack) check(results.at(-1).meta.changes, 409, "Module unavailable.");
  return json(row, 201);
}

async function fromProject(body, { db, u, language }) {
  const project = await owned(db, u, string(body.projectId, "project ID", 100));
  check(
    !project.assignment,
    403,
    "Use the assignment workspace for assessed work.",
  );
  const starter =
    project.sample && Object.hasOwn(TEMPLATES, project.template)
      ? templatesFor(language)[project.template]
      : null;
  const files = starter?.files || JSON.parse(project.files);
  return snapshot(
    db,
    u.id,
    {
      name: body.name ?? starter?.name ?? project.name,
      description:
        body.description ?? starter?.description ?? project.description,
      template: project.template,
      language: pageLanguage(files, language),
    },
    files,
  );
}

function bytesOf(value) {
  return typeof value === "string" ? new TextEncoder().encode(value) : value;
}
function sameBytes(a, b) {
  return (
    a &&
    b &&
    a.length === b.length &&
    a.every((byte, index) => byte === b[index])
  );
}

async function preserveArtwork(incoming, artwork, env) {
  if (!artwork.size) return;
  const stock = env.loadAppKit
    ? unzipSync(new Uint8Array(await env.loadAppKit()), {
        filter: (entry) =>
          entry.name.startsWith("_host/art/") &&
          artwork.has(entry.name.slice(6)),
      })
    : {};
  for (const [path, value] of artwork) {
    const imported = bytesOf(value),
      canonical = stock["_host/" + path];
    if (Object.hasOwn(incoming, path)) {
      check(
        sameBytes(imported, bytesOf(incoming[path])) ||
          sameBytes(imported, canonical),
        422,
        "The packaged artwork conflicts with source/" + path + ".",
      );
    } else if (!sameBytes(imported, canonical)) {
      incoming[path] = value;
    }
  }
}

async function importArchive({ db, env, u, req, language }) {
  const {
    files: incoming,
    metadata,
    folderName,
    artwork,
  } = readTemplateArchive(await requestBytes(req));
  check(
    !metadata.template || Object.hasOwn(TEMPLATES, metadata.template),
    422,
    "Choose a supported base template in app.json.",
  );
  check(
    !metadata.language || ["en", "ms"].includes(metadata.language),
    422,
    "Use en or ms for language in app.json.",
  );
  await preserveArtwork(incoming, artwork, env);
  const files = Object.create(null),
    assets = new Map();
  for (const [path, content] of Object.entries(incoming)) {
    if (typeof content === "string") files[path] = content;
    else {
      const hash = await mediaHash(content);
      files[path] = "asset:" + hash;
      assets.set(hash, content);
    }
  }
  const query = new URL(req.url).searchParams;
  return snapshot(
    db,
    u.id,
    {
      name:
        query.get("name") ||
        metadata.name ||
        htmlTitle(files) ||
        folderName.slice(0, 100) ||
        (language === "ms" ? "Templat diimport" : "Imported template"),
      description: query.get("description") ?? metadata.description ?? "",
      template: metadata.template || "blank",
      language: metadata.language || pageLanguage(files, language),
    },
    files,
    assets,
  );
}

async function createFromTemplate(row, body, { db, u, env }) {
  const name = string(body.name ?? row.name, "project name", 100);
  const description = string(
    body.description ?? row.description,
    "project goal",
    2500,
    0,
  );
  const project = id(),
    time = now(),
    source = row.files;
  const deploy =
    (body.deploy ?? env.STUDIO_DEPLOY_TARGET === "docker") === true;
  if (deploy) validateApp(safeFiles(JSON.parse(source)));
  // Checking the guest limit inside the same write makes simultaneous requests observe one another.
  const writes = [
    [
      "INSERT INTO projects(id,owner,name,description,template,files,updated) SELECT ?,?,?,?,?,?,? WHERE ?<>'guest' OR (SELECT COUNT(*) FROM projects WHERE owner=?)<12",
      project,
      u.id,
      name,
      description,
      row.template,
      source,
      time,
      u.role,
      u.id,
    ],
  ];
  if (deploy)
    writes.push([
      "INSERT INTO deployments(project,id,files,revision,updated) SELECT id,?,files,1,? FROM projects WHERE id=? AND owner=?",
      id(),
      time,
      project,
      u.id,
    ]);
  const [result] = await db.batch(writes);
  check(result.meta.changes, 409, "Sign in to create more projects.");
  return json({ id: project }, 201);
}

export async function templateLibraryRoute(parts, body, ctx, projectArchive) {
  const { db, u, req } = ctx,
    [, key, action] = parts;
  if (parts.length === 1 && req.method === "GET") {
    const templates = await db.all(
      "SELECT " +
        publicFields +
        " FROM user_templates WHERE owner=? ORDER BY updated DESC,id",
      u.id,
    );
    return json({ templates });
  }
  if (parts.length === 2 && key === "from-website" && req.method === "POST") {
    check(body && Object.hasOwn(body, "moduleWebsite"), 400, "Invalid request.");
    const { name, description, files, digest } = await integrationProject(body, ctx);
    return snapshot(db, u.id, {
      name, description, template: "blank", language: pageLanguage(files, ctx.language),
    }, files, undefined, { id: body.integration, digest });
  }
  if (parts.length === 2 && key === "from-project" && req.method === "POST")
    return fromProject(body || {}, ctx);
  if (parts.length === 2 && key === "import" && req.method === "POST")
    return importArchive(ctx);
  const create = action === "create" && req.method === "POST",
    download = action === "export" && req.method === "GET";
  check(
    parts.length === 3 && (create || download),
    404,
    "Template action unavailable.",
  );
  const row = await db.one(
    "SELECT " +
      publicFields +
      ",files FROM user_templates WHERE id=? AND owner=?",
    key,
    u.id,
  );
  check(row, 404, "Template unavailable.");
  if (create) return createFromTemplate(row, body || {}, ctx);
  const { name, description, template, language } = row;
  const archive = await projectArchive(
    JSON.parse(row.files),
    { id: row.id, name, description, template, language },
    ctx,
  );
  if (archive instanceof Response && !archive.ok) return archive;
  const filename =
    (name
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "template") + ".zip";
  return new Response(archive instanceof Response ? archive.body : archive, {
    headers: {
      "content-type": "application/zip",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": 'attachment; filename="' + filename + '"',
    },
  });
}
