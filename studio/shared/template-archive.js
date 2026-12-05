import { crc32 } from "./checksum.js";
import { Inflate } from "fflate";
import { assetType, validProjectPath, maxAssetBytes } from "./project-paths.js";
import { isArtworkPath } from "../public/app-files.js";

const MiB = 1024 * 1024;
export const archiveLimits = Object.freeze({
  compressed: 16 * MiB,
  expanded: 24 * MiB,
  file: maxAssetBytes,
  entries: 256,
  sourceFiles: 64,
  sourceText: 100000,
  sourceMap: 360000,
});
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const encoder = new TextEncoder();
const signature = {
  end: 0x06054b50,
  central: 0x02014b50,
  local: 0x04034b50,
  descriptor: 0x08074b50,
};
function reject(message, status = 422) {
  throw Object.assign(new Error(message), { status });
}
function requireZip(
  condition,
  message = "The ZIP directory is incomplete or invalid.",
) {
  if (!condition) reject(message);
}
function decode(bytes, name) {
  try {
    return decoder.decode(bytes);
  } catch {
    reject("Use UTF-8 text for " + name + ".");
  }
}
function label(name) {
  return name.replace(/[\x00-\x1f\x7f]/g, "").slice(0, 170);
}
function safeName(name) {
  const plain = name.endsWith("/") ? name.slice(0, -1) : name;
  requireZip(
    plain.length > 0 &&
      plain.length <= 320 &&
      !/[\\:\x00-\x1f\x7f]/.test(plain) &&
      plain.split("/").every((part) => part && part !== "." && part !== ".."),
    "Use relative paths inside the ZIP. Check " + label(name) + ".",
  );
  requireZip(
    plain
      .split("/")
      .every(
        (part) =>
          !/[<>|?*]|[. ]$/.test(part) &&
          !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
      ),
    "Choose a filename that works on Windows, Mac and Linux. Check " +
      label(name) +
      ".",
  );
  return plain;
}

function directory(bytes) {
  if (bytes.length > archiveLimits.compressed)
    reject("Import a ZIP of 16 MiB or less.", 413);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (p) => view.getUint16(p, true),
    u32 = (p) => view.getUint32(p, true);
  let end = bytes.length - 22;
  const first = Math.max(0, end - 65535);
  while (
    end >= first &&
    !(u32(end) === signature.end && end + 22 + u16(end + 20) === bytes.length)
  )
    end--;
  requireZip(end >= first, "Select a complete, single-volume ZIP file.");
  const count = u16(end + 10),
    centralSize = u32(end + 12),
    central = u32(end + 16);
  requireZip(
    !u16(end + 4) && !u16(end + 6) && u16(end + 8) === count,
    "Multi-volume ZIPs are unsupported.",
  );
  if (count > archiveLimits.entries)
    reject("Use a ZIP with at most 256 entries.", 413);
  requireZip(count && central + centralSize === end);
  let position = central,
    total = 0;
  const entries = [],
    names = new Map(),
    ranges = [];
  for (let i = 0; i < count; i++) {
    requireZip(position + 46 <= end && u32(position) === signature.central);
    const flags = u16(position + 8),
      method = u16(position + 10),
      crc = u32(position + 16),
      packed = u32(position + 20),
      size = u32(position + 24),
      nameSize = u16(position + 28),
      extra = u16(position + 30),
      comment = u16(position + 32),
      external = u32(position + 38),
      local = u32(position + 42),
      next = position + 46 + nameSize + extra + comment;
    requireZip(
      next <= end && nameSize > 0 && nameSize <= 640 && !u16(position + 34),
    );
    const name = decode(
      bytes.subarray(position + 46, position + 46 + nameSize),
      "ZIP filenames",
    );
    const plain = safeName(name),
      key = plain.normalize("NFC").toLowerCase(),
      folder = name.endsWith("/");
    requireZip(!names.has(key), "Duplicate ZIP path: " + label(plain) + ".");
    names.set(key, folder);
    const mode = (external >>> 16) & 0xf000;
    requireZip(
      (!mode || mode === (folder ? 0x4000 : 0x8000)) &&
        (!(external & 0x10) || folder),
      "Use regular files and directories. Check " + label(plain) + ".",
    );
    requireZip(
      !(flags & ~0x080e) && (method === 0 || method === 8),
      "Use stored or deflated ZIP entries without encryption. Check " +
        label(plain) +
        ".",
    );
    requireZip((method !== 0 || size === packed) && (!folder || size === 0));
    total += size;
    if (total > archiveLimits.expanded)
      reject("The ZIP expands beyond 24 MiB.", 413);
    requireZip(
      local + 30 <= central &&
        u32(local) === signature.local &&
        u16(local + 6) === flags &&
        u16(local + 8) === method &&
        u16(local + 26) === nameSize,
    );
    const start = local + 30 + nameSize + u16(local + 28),
      stop = start + packed;
    requireZip(
      stop <= central &&
        decode(
          bytes.subarray(local + 30, local + 30 + nameSize),
          "ZIP filenames",
        ) === name,
    );
    let nextLocal = stop;
    if (flags & 8) {
      // A streamed ZIP can omit the descriptor signature. Its three values must still match.
      const match = (p) =>
        p + 12 <= central &&
        u32(p) === crc &&
        u32(p + 4) === packed &&
        u32(p + 8) === size;
      if (match(stop)) nextLocal += 12;
      else {
        requireZip(
          stop + 16 <= central &&
            u32(stop) === signature.descriptor &&
            match(stop + 4),
        );
        nextLocal += 16;
      }
    } else
      requireZip(
        u32(local + 14) === crc &&
          u32(local + 18) === packed &&
          u32(local + 22) === size,
      );
    ranges.push([local, nextLocal]);
    if (!folder) entries.push({ name, start, stop, size, method, crc });
    position = next;
  }
  requireZip(position === end);
  ranges.sort((a, b) => a[0] - b[0]);
  let expected = 0;
  for (const [a, b] of ranges) {
    requireZip(a === expected);
    expected = b;
  }
  requireZip(expected === central);
  for (const key of names.keys()) {
    let cut = key.indexOf("/");
    while (cut !== -1) {
      requireZip(
        names.get(key.slice(0, cut)) !== false,
        "A ZIP directory conflicts with a file.",
      );
      cut = key.indexOf("/", cut + 1);
    }
  }
  return entries;
}

function expand(bytes, entry) {
  const input = bytes.subarray(entry.start, entry.stop);
  let output = input;
  if (entry.method === 8) {
    // fflate's streaming API lets us verify actual output before accepting each small input block.
    output = new Uint8Array(entry.size);
    let written = 0;
    const stream = new Inflate((chunk) => {
      requireZip(
        written + chunk.length <= entry.size,
        "Incorrect expanded size for " + label(entry.name) + ".",
      );
      output.set(chunk, written);
      written += chunk.length;
    });
    try {
      if (!input.length) stream.push(input, true);
      for (let i = 0; i < input.length; i += 2048)
        stream.push(input.subarray(i, i + 2048), i + 2048 >= input.length);
    } catch (error) {
      if (error.status) throw error;
      reject("Invalid compressed data in " + label(entry.name) + ".");
    }
    requireZip(written === entry.size);
  }
  requireZip(
    crc32(output) === entry.crc,
    "The checksum does not match for " + label(entry.name) + ".",
  );
  return output;
}

function recognizableAsset(path, bytes) {
  const ascii = (offset, size) =>
    String.fromCharCode(...bytes.subarray(offset, offset + size));
  const head = (...p) => p.every((value, i) => bytes[i] === value);
  switch (assetType(path)) {
    case "image/png":
      return head(137, 80, 78, 71, 13, 10, 26, 10) && ascii(12, 4) === "IHDR";
    case "image/jpeg":
      return bytes.length >= 4 && head(255, 216, 255);
    case "image/gif":
      return /^(GIF87a|GIF89a)$/.test(ascii(0, 6)) && bytes.length >= 13;
    case "image/webp":
      return (
        ascii(0, 4) === "RIFF" &&
        ascii(8, 4) === "WEBP" &&
        ["VP8 ", "VP8L", "VP8X"].includes(ascii(12, 4))
      );
    case "image/avif": {
      if (bytes.length < 16 || ascii(4, 4) !== "ftyp") return false;
      const boxLength = new DataView(
        bytes.buffer,
        bytes.byteOffset,
        4,
      ).getUint32(0);
      if (boxLength < 16 || boxLength > bytes.length) return false;
      if (["avif", "avis"].includes(ascii(8, 4))) return true;
      for (let pos = 16; pos + 4 <= boxLength; pos += 4)
        if (["avif", "avis"].includes(ascii(pos, 4))) return true;
      return false;
    }
    case "image/svg+xml": {
      // The host exposes an SVG exclusively as opaque image data, even if the original markup is active.
      const xml = decode(bytes, path)
        .replace(/^\uFEFF/, "")
        .trimStart();
      const root = xml.replace(
        /^(?:(?:<\?xml\s[^?]*\?>|<!--[\s\S]*?-->|<!DOCTYPE\s+svg\b[^>]*>)\s*)*/i,
        "",
      );
      return /^<svg(?:\s|\/?>)/.test(root) && !xml.includes("\0");
    }
    case "image/x-icon":
      return head(0, 0, 1, 0) && bytes.length >= 22 && (bytes[4] || bytes[5]);
    case "font/woff2":
      return bytes.length >= 48 && ascii(0, 4) === "wOF2";
    case "font/woff":
      return bytes.length >= 44 && ascii(0, 4) === "wOFF";
    case "font/ttf":
      return bytes.length >= 12 && (head(0, 1, 0, 0) || ascii(0, 4) === "true");
    case "font/otf":
      return bytes.length >= 12 && ascii(0, 4) === "OTTO";
    default:
      return false;
  }
}

const wrappers = new Set([
  "app.json",
  "README.md",
  "AGENTS.md",
  ".env.example",
  ".dockerignore",
  "Dockerfile",
  "compose.yaml",
  "package.json",
  "database/schema.sql",
  "database/seed.sql",
  "database/starter.sqlite",
  "_host/start.mjs",
  "_host/activity.mjs",
  "_host/members.mjs",
  "_host/app-files.js",
  "_host/app-runtime.js",
]);
function isWrapper(path) {
  return wrappers.has(path) || /^drizzle\/[a-zA-Z0-9_-]+\.sql$/.test(path);
}

export function readTemplateArchive(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let entries = directory(bytes),
    folderName = "";
  while (
    entries.length &&
    !entries.some(
      (entry) => entry.name === "index.html" || entry.name === "app.json",
    )
  ) {
    const first = entries[0].name.split("/")[0];
    if (!entries.every((entry) => entry.name.startsWith(first + "/"))) break;
    folderName = first;
    entries = entries.map((entry) => ({
      ...entry,
      name: entry.name.slice(first.length + 1),
    }));
  }
  const byName = new Map(entries.map((e) => [e.name, e]));
  const native = [
    "source/index.html",
    "app.json",
    "package.json",
    "_host/start.mjs",
  ].every((name) => byName.has(name));
  if (!native && !byName.has("index.html")) {
    const nested = entries.filter((entry) =>
      entry.name.endsWith("/index.html"),
    );
    if (nested.length === 1) {
      const prefix = nested[0].name.slice(0, -"index.html".length);
      const extra = entries.find((entry) => !entry.name.startsWith(prefix));
      if (extra)
        reject(
          "Keep the project in a single folder, including index.html. File outside that folder: " +
            label(extra.name) +
            ".",
        );
    }
    reject(
      "Include a static index.html at the project root or inside one enclosing folder.",
    );
  }
  const sources = [],
    companions = [],
    metadata = {};
  let sourceSize = 0;
  for (const entry of entries) {
    if (native && !entry.name.startsWith("source/")) {
      if (entry.name.startsWith("_host/art/")) {
        const name = entry.name.slice(6);
        const media = Boolean(assetType(name));
        requireZip(
          isArtworkPath("/" + name) ||
            /^art\/fonts\/[a-z-]+-LICENSE\.txt$/.test(name),
          "Place custom assets in the Studio source folder. Check " +
            label(entry.name) +
            ".",
        );
        if (
          entry.size > (media ? archiveLimits.file : archiveLimits.sourceText)
        )
          reject(
            "The packaged artwork or licence is too large: " +
              label(entry.name) +
              ".",
            413,
          );
        companions.push({ entry, name, media });
        continue;
      }
      requireZip(
        isWrapper(entry.name),
        "Unsupported file outside the Studio source folder: " +
          label(entry.name) +
          ".",
      );
      continue;
    }
    const name = native ? entry.name.slice(7) : entry.name;
    requireZip(
      validProjectPath(name),
      "Unsupported source path: " +
        label(name) +
        ". Use static project files. Put SQL inside database/.",
    );
    const media = Boolean(assetType(name));
    if (entry.size > (media ? archiveLimits.file : archiveLimits.sourceText))
      reject(
        label(name) +
          (media
            ? " exceeds the 4 MiB media limit."
            : " exceeds the 100 KB text file limit."),
        413,
      );
    sourceSize += encoder.encode(name).length + (media ? 70 : entry.size);
    if (sourceSize > archiveLimits.sourceMap)
      reject("Project source text and media references exceed 360 KB.", 413);
    sources.push({ entry, name, media });
  }
  if (sources.length > archiveLimits.sourceFiles)
    reject("A project supports at most 64 source files.", 413);
  if (native) {
    const app = byName.get("app.json");
    requireZip(app.size <= 32768, "The Studio app.json metadata is too large.");
    let value;
    try {
      value = JSON.parse(
        decode(expand(bytes, app), "app.json").replace(/^\uFEFF/, ""),
      );
    } catch {
      reject("Check the Studio package metadata in app.json.");
    }
    requireZip(
      value && typeof value === "object" && !Array.isArray(value),
      "Check the Studio package metadata in app.json.",
    );
    if (Object.hasOwn(value, "format"))
      requireZip(
        value.format === "buatanmalaysia-template" && value.version === 1,
        "Use a supported Studio template format and version.",
      );
    for (const key of ["name", "description", "template", "language"]) {
      if (Object.hasOwn(value, key)) {
        requireZip(
          typeof value[key] === "string",
          "Check " + key + " in app.json.",
        );
        metadata[key] = value[key];
      }
    }
  }
  function readSource({ entry, name, media }) {
    const content = expand(bytes, entry);
    if (media) {
      requireZip(
        recognizableAsset(name, content),
        "The contents of " + label(name) + " do not match its media type.",
      );
      return content;
    } else {
      const text = decode(content, name);
      requireZip(
        !text.includes("\0"),
        "Use UTF-8 text without binary data in " + label(name) + ".",
      );
      return text;
    }
  }
  const files = Object.fromEntries(
    sources.map((record) => [record.name, readSource(record)]),
  );
  const artwork = new Map(
    companions.map((record) => [record.name, readSource(record)]),
  );
  requireZip(files["index.html"]?.trim(), "Include a nonempty index.html.");
  return { files, metadata, folderName, artwork };
}
