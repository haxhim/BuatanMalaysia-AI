import { check, json, now, safeFiles } from "./core.js";
import { boundedBytes } from "./binary-body.js";
import {
  projectMediaBytes,
  uploadImageBytes,
  uploadExtension,
  validUploadImage,
} from "../shared/upload-image.js";
import { assetReference, assetType } from "../shared/project-paths.js";

export async function mediaHash(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (n) => n.toString(16).padStart(2, "0")).join("");
}
export function assetStatements(hash, bytes, guard) {
  const insert =
    "INSERT OR IGNORE INTO template_asset_parts(hash,part,content) " +
    (guard
      ? "SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND owner=? AND revision=?)"
      : "VALUES(?,?,?)");
  const statements = [],
    size = 256 * 1024;
  for (let offset = 0; offset < bytes.length; offset += size)
    statements.push([
      insert,
      hash,
      offset / size,
      Uint8Array.from(bytes.subarray(offset, offset + size)).buffer,
      ...(guard || []),
    ]);
  return statements;
}
export async function storeAsset(db, bytes) {
  const hash = await mediaHash(bytes);
  check(bytes.length, 422, "The imported asset is empty.");
  await db.batch(assetStatements(hash, bytes));
  return "asset:" + hash;
}
export async function assetBytes(db, hash) {
  check(/^[a-f0-9]{64}$/.test(hash), 404, "Asset unavailable.");
  const rows = await db.all(
    "SELECT content FROM template_asset_parts WHERE hash=? ORDER BY part",
    hash,
  );
  check(rows.length, 404, "Asset unavailable.");
  const parts = rows.map((r) => new Uint8Array(r.content));
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}
export async function sourceEntries(db, files) {
  const result = {},
    encoder = new TextEncoder();
  for (const [name, content] of Object.entries(files)) {
    result[name] = assetType(name)
      ? await assetBytes(db, content.slice(6))
      : encoder.encode(content);
  }
  return result;
}
export function checkMediaEdits(before, after) {
  const existing = new Set(
    Object.entries(before)
      .filter(([name]) => assetType(name))
      .map(([name, content]) => assetType(name) + " " + content),
  );
  for (const [name, content] of Object.entries(after))
    if (assetType(name))
      check(
        existing.has(assetType(name) + " " + content),
        400,
        "Upload the image with the preview pencil or import the asset in a template ZIP.",
      );
}
export async function serveProjectAsset(db, files, path) {
  const type = path && assetType(path),
    ref = files[path];
  check(
    type && Object.hasOwn(files, path) && assetReference.test(ref),
    404,
    "Asset unavailable.",
  );
  return new Response(await assetBytes(db, ref.slice(6)), {
    headers: {
      "content-type": type,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "cache-control": "private, no-cache",
    },
  });
}

const conflict =
  "This project changed in another tab. Copy your edits, then reload the latest version.";

function uploadPath(name, hash, extension, files) {
  const slug =
    name
      .replace(/\.[^.]*$/, "")
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 42)
      .replace(/-+$/, "") || "image";
  const base = "assets/uploads/" + slug + "-" + hash.slice(0, 12),
    paths = new Set(Object.keys(files).map((path) => path.toLowerCase()));
  let path = base + "." + extension;
  for (let i = 2; paths.has(path); i++) path = base + "-" + i + "." + extension;
  return path;
}

export async function uploadProjectImage(project, { db, req, u }) {
  const query = new URL(req.url).searchParams;
  const name = query.get("name") || "image";
  check(
    name.length <= 255 && !/[\\/\x00-\x1f\x7f]/.test(name),
    400,
    "Use an image filename without a folder path.",
  );
  const revisionValue = query.get("revision"),
    revision = Number(revisionValue);
  check(
    revisionValue !== null &&
      /^[1-9]\d*$/.test(revisionValue) &&
      Number.isSafeInteger(revision),
    400,
    "Provide the saved project revision.",
  );
  check(revision === project.revision, 409, conflict);
  const mime = (req.headers.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase(),
    extension = uploadExtension(mime);
  check(extension, 415, "Choose a PNG, JPEG, WebP or GIF image.");
  const bytes = await boundedBytes(
    req,
    uploadImageBytes,
    "Choose an image of 4 MiB or less.",
    "Choose an image to upload.",
  );
  check(
    validUploadImage(bytes, mime),
    422,
    "Choose a valid image of the selected type, up to 64 megapixels.",
  );
  const hash = await mediaHash(bytes),
    reference = "asset:" + hash,
    files = JSON.parse(project.files);
  const existing = Object.entries(files).find(
    ([path, value]) => assetType(path) === mime && value === reference,
  );
  const guard = [project.id, u.id, revision];
  if (existing) {
    check(
      await db.one(
        "SELECT id FROM projects WHERE id=? AND owner=? AND revision=?",
        ...guard,
      ),
      409,
      conflict,
    );
    return json({ path: existing[0], reference, revision, created: false });
  }
  const path = uploadPath(name, hash, extension, files);
  const serialized = JSON.stringify(safeFiles({ ...files, [path]: reference }));
  const hashes = [
    ...new Set(
      Object.entries(files)
        .filter(
          ([name, value]) => assetType(name) && assetReference.test(value),
        )
        .map(([, value]) => value.slice(6)),
    ),
  ];
  const current = hashes.length
    ? await db.one(
        "SELECT COALESCE(SUM(length(content)),0) bytes FROM template_asset_parts WHERE hash IN (" +
          hashes.map(() => "?").join(",") +
          ")",
        ...hashes,
      )
    : { bytes: 0 };
  check(
    current.bytes + bytes.length <= projectMediaBytes,
    413,
    "Upload supports 12 MiB of distinct images and fonts per project.",
  );
  // All blob parts and the new mapping observe the same revision inside this transaction.
  const writes = assetStatements(hash, bytes, guard);
  writes.push([
    "UPDATE projects SET files=?,name=?,description=?,sample=0,revision=revision+1,updated=? WHERE id=? AND owner=? AND revision=?",
    serialized,
    project.name,
    project.description,
    now(),
    ...guard,
  ]);
  const results = await db.batch(writes);
  check(results.at(-1).meta.changes, 409, conflict);
  return json({ path, reference, revision: revision + 1, created: true }, 201);
}
