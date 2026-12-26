import { createHash, randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { crc32, inflateRawSync } from "node:zlib";

export const repository = "haxhim/BuatanMalaysia-AI";
const assetName = "BuatanMalaysia-AI.zip";
const projectUrl = "https://github.com/" + repository;
const latestUrl =
  "https://api.github.com/repos/" + repository + "/releases/latest";
const archiveLimit = 96 * 1024 * 1024;
const expandedLimit = 256 * 1024 * 1024;
const fileLimit = 48 * 1024 * 1024;
const entryLimit = 4096;
const hour = 60 * 60_000;
const minRefresh = 15_000;
export const automaticIdleMs = 30 * 60_000;
const validVersion = /^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/;
const validDigest = /^[a-f0-9]{64}$/;

function failure(status, message) {
  return Object.assign(new Error(message), { status });
}
function requireValue(condition, status, message) {
  if (!condition) throw failure(status, message);
}
export function isStudioVersion(value) {
  return typeof value === "string" && validVersion.test(value);
}
export function compareVersions(left, right) {
  if (!isStudioVersion(left) || !isStudioVersion(right))
    throw new Error("Unrecognised Studio release version.");
  const a = left.split(".").map(Number),
    b = right.split(".").map(Number);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}
export function verifyRelease(manifest) {
  requireValue(
    manifest?.repository === repository && isStudioVersion(manifest.version),
    422,
    "The package does not identify a supported official Studio release.",
  );
  return manifest.version;
}
export async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== undefined) return fallback;
    throw error;
  }
}

export async function syncDirectory(folder) {
  // Windows does not expose directory fsync through Node. Renames on the same volume are atomic.
  if (process.platform === "win32") return;
  const directory = await open(folder, "r");
  try {
    await directory.sync();
  } finally {
    await directory.close();
  }
}
export async function writeAtomic(file, contents) {
  const temporary = file + "." + randomUUID() + ".tmp";
  const handle = await open(temporary, "wx", 0o600);
  try {
    try {
      await handle.writeFile(contents);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename(temporary, file);
    await syncDirectory(path.dirname(file));
  } finally {
    await rm(temporary, { force: true });
  }
}
// The SQLite file lock is released by the operating system when a process or
// container dies. Concurrent supervisors on the same volume cannot migrate it.
export async function lockUpdates(folder, kind) {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const lock = new DatabaseSync(path.join(folder, kind + "-lock.sqlite"));
  try {
    lock.exec("PRAGMA busy_timeout=0; BEGIN IMMEDIATE");
  } catch (error) {
    lock.close();
    if (error.errcode === 5 || error.errcode === 6)
      throw failure(
        409,
        "Another Studio operation is using this data directory.",
      );
    throw error;
  }
  return () => lock.close();
}

const unsafePackage = () =>
  failure(
    422,
    "The release archive is invalid or exceeds the installation limits.",
  );
function validZip(condition) {
  if (!condition) throw unsafePackage();
}
function zipName(buffer) {
  let name;
  try {
    name = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw unsafePackage();
  }
  const normalized = name.endsWith("/") ? name.slice(0, -1) : name;
  validZip(
    normalized.length > 0 &&
      normalized.length <= 320 &&
      !/[\\:\x00-\x1f\x7f<>"|?*]/u.test(name),
  );
  const segments = normalized.split("/");
  validZip(
    segments.length <= 32 &&
      segments.every(
        (segment) =>
          segment.length > 0 &&
          segment.length <= 180 &&
          segment !== "." &&
          segment !== ".." &&
          !/[. ]$/.test(segment) &&
          !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(segment),
      ),
  );
  return name;
}
function zipEntries(zip) {
  validZip(zip.length >= 22 && zip.length <= archiveLimit);
  let end = zip.length - 22;
  const earliest = Math.max(0, end - 65535);
  while (
    end >= earliest &&
    (zip.readUInt32LE(end) !== 0x06054b50 ||
      end + 22 + zip.readUInt16LE(end + 20) !== zip.length)
  )
    end--;
  validZip(
    end >= earliest &&
      zip.readUInt16LE(end + 4) === 0 &&
      zip.readUInt16LE(end + 6) === 0,
  );
  const count = zip.readUInt16LE(end + 10),
    central = zip.readUInt32LE(end + 16);
  validZip(
    count > 0 &&
      count <= entryLimit &&
      count === zip.readUInt16LE(end + 8) &&
      central + zip.readUInt32LE(end + 12) === end,
  );
  const entries = [],
    names = new Set();
  let pos = central,
    expanded = 0;
  for (let i = 0; i < count; i++) {
    validZip(pos + 46 <= end && zip.readUInt32LE(pos) === 0x02014b50);
    const flags = zip.readUInt16LE(pos + 8),
      method = zip.readUInt16LE(pos + 10);
    const checksum = zip.readUInt32LE(pos + 16),
      compressed = zip.readUInt32LE(pos + 20);
    const size = zip.readUInt32LE(pos + 24),
      nameLength = zip.readUInt16LE(pos + 28);
    const next =
      pos +
      46 +
      nameLength +
      zip.readUInt16LE(pos + 30) +
      zip.readUInt16LE(pos + 32);
    const offset = zip.readUInt32LE(pos + 42),
      attrs = zip.readUInt32LE(pos + 38);
    const mode = (attrs >>> 16) & 0o170000;
    validZip(
      next <= end &&
        zip.readUInt16LE(pos + 34) === 0 &&
        offset + 30 <= central &&
        (flags & ~0x80e) === 0 &&
        (method === 0 || method === 8) &&
        size <= fileLimit &&
        (mode === 0 || mode === 0o100000 || mode === 0o040000) &&
        !(attrs & 0x400),
    );
    const nameBytes = zip.subarray(pos + 46, pos + 46 + nameLength);
    const name = zipName(nameBytes);
    const key = name.replace(/\/$/, "").normalize("NFC").toLowerCase();
    const directory = name.endsWith("/");
    validZip(
      !names.has(key) &&
        (!directory || (size === 0 && mode !== 0o100000)) &&
        (directory || mode !== 0o040000),
    );
    names.add(key);
    expanded += size;
    validZip(
      expanded <= expandedLimit &&
        zip.readUInt32LE(offset) === 0x04034b50 &&
        zip.readUInt16LE(offset + 6) === flags &&
        zip.readUInt16LE(offset + 8) === method &&
        zip.readUInt16LE(offset + 26) === nameLength,
    );
    const start = offset + 30 + nameLength + zip.readUInt16LE(offset + 28);
    validZip(
      start + compressed <= central &&
        zip.subarray(offset + 30, offset + 30 + nameLength).equals(nameBytes),
    );
    if (!(flags & 8))
      validZip(
        zip.readUInt32LE(offset + 14) === checksum &&
          zip.readUInt32LE(offset + 18) === compressed &&
          zip.readUInt32LE(offset + 22) === size,
      );
    entries.push({
      name,
      directory,
      method,
      checksum,
      compressed,
      size,
      offset,
      start,
      executable: Boolean((attrs >>> 16) & 0o111),
    });
    pos = next;
  }
  validZip(pos === end);
  // Two names pointing into the same compressed data could multiply work or mask another header.
  let consumed = 0;
  for (const entry of [...entries].sort((a, b) => a.offset - b.offset)) {
    validZip(entry.offset >= consumed);
    consumed = entry.start + entry.compressed;
  }
  return entries;
}

export async function extractStudioRelease(zip, folder, version) {
  folder = path.resolve(folder);
  const entries = zipEntries(zip),
    prefix = "BuatanMalaysia-AI/";
  const wrapped = entries.every((entry) => entry.name.startsWith(prefix));
  const files = new Set(
    entries
      .filter((entry) => !entry.directory)
      .map((entry) => (wrapped ? entry.name.slice(prefix.length) : entry.name)),
  );
  validZip(
    [
      "release.json",
      "scripts/local-server.mjs",
      "local-dist/index.html",
      "package.json",
    ].every((name) => files.has(name)),
  );
  // Only the application's own new staging tree is writable. Never extract into the data directory.
  await mkdir(folder, { mode: 0o700 });
  const directories = new Set([folder]);
  for (const entry of entries) {
    const relative = wrapped ? entry.name.slice(prefix.length) : entry.name;
    if (!relative) continue;
    const file = path.join(folder, relative);
    for (
      let parent = entry.directory ? file : path.dirname(file);
      parent !== folder;
      parent = path.dirname(parent)
    )
      directories.add(parent);
    if (entry.directory) {
      await mkdir(file, { recursive: true, mode: 0o700 });
      continue;
    }
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    const packed = zip.subarray(entry.start, entry.start + entry.compressed);
    let bytes;
    try {
      bytes =
        entry.method === 0
          ? packed
          : inflateRawSync(packed, {
              maxOutputLength: Math.max(1, entry.size),
            });
    } catch {
      throw unsafePackage();
    }
    validZip(bytes.length === entry.size && crc32(bytes) === entry.checksum);
    await writeFile(file, bytes, {
      flag: "wx",
      mode: entry.executable ? 0o700 : 0o600,
      flush: true,
    });
  }
  let manifest, pkg;
  try {
    manifest = await readJson(path.join(folder, "release.json"));
    pkg = await readJson(path.join(folder, "package.json"));
  } catch {
    throw unsafePackage();
  }
  requireValue(
    verifyRelease(manifest) === version,
    422,
    "The package version does not match its GitHub release.",
  );
  // Portable releases declare their Node floor as >=N or >=N.N.N. Future
  // packages can still be checked by the trial launch for other requirements.
  const minimum =
    typeof pkg?.engines?.node === "string" &&
    /^>=\s*(\d{1,3})(?:\.(\d{1,4}))?(?:\.(\d{1,4}))?$/.exec(pkg.engines.node);
  if (minimum) {
    const required = [minimum[1], minimum[2] ?? "0", minimum[3] ?? "0"].join(
      ".",
    );
    requireValue(
      compareVersions(process.versions.node.split("-")[0], required) >= 0,
      409,
      "This release needs a newer Node.js runtime. Upgrade Node.js or the Docker image first.",
    );
  }
  for (const dir of [...directories].sort((a, b) => b.length - a.length))
    await syncDirectory(dir);
}

function trustedAssetLocation(url, initial) {
  if (url.href === initial) return true;
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.port &&
    !url.hash &&
    [
      "release-assets.githubusercontent.com",
      "objects.githubusercontent.com",
      "github-releases.githubusercontent.com",
    ].includes(url.hostname) &&
    /^\/github-production-release-asset(?:-[a-z0-9]+)?\/[A-Za-z0-9_./%-]+$/.test(
      url.pathname,
    )
  );
}
async function request(fetchImpl, url, accept, signal) {
  try {
    return await fetchImpl(url, {
      method: "GET",
      redirect: "manual",
      credentials: "omit",
      signal,
      headers: {
        Accept: accept,
        "User-Agent": "BuatanMalaysia-AI-Studio-Updater",
      },
    });
  } catch {
    throw failure(502, "The GitHub release service could not be reached.");
  }
}
async function limitedBody(response, limit) {
  const length = response.headers.get("content-length");
  requireValue(
    length === null || (/^\d+$/.test(length) && Number(length) <= limit),
    422,
    "The GitHub response exceeds the permitted size.",
  );
  requireValue(response.body, 502, "GitHub returned an empty response.");
  const chunks = [];
  let received = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      received += result.value.byteLength;
      requireValue(
        received <= limit,
        422,
        "The GitHub response exceeds the permitted size.",
      );
      chunks.push(Buffer.from(result.value));
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error.status) throw error;
    throw failure(502, "The GitHub download was interrupted.");
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, received);
}
async function latestRelease(fetchImpl) {
  const response = await request(
    fetchImpl,
    latestUrl,
    "application/vnd.github+json",
    AbortSignal.timeout(12_000),
  );
  if (response.status === 404) {
    await response.body?.cancel();
    return null;
  }
  requireValue(
    response.status === 200,
    502,
    "GitHub could not provide the latest release.",
  );
  let data;
  const body = await limitedBody(response, 1024 * 1024);
  try {
    data = JSON.parse(body.toString("utf8"));
  } catch {
    throw failure(502, "GitHub returned invalid release metadata.");
  }
  const version =
    typeof data?.tag_name === "string" && data.tag_name.startsWith("v")
      ? data.tag_name.slice(1)
      : null;
  requireValue(
    isStudioVersion(version) &&
      data.draft === false &&
      data.prerelease === false,
    422,
    "GitHub did not provide a stable Studio release.",
  );
  const assets = Array.isArray(data.assets)
    ? data.assets.filter((asset) => asset?.name === assetName)
    : [];
  const asset = assets[0],
    url = projectUrl + "/releases/download/v" + version + "/" + assetName;
  requireValue(
    assets.length === 1 &&
      asset.browser_download_url === url &&
      typeof asset.digest === "string" &&
      asset.digest.startsWith("sha256:") &&
      validDigest.test(asset.digest.slice(7)) &&
      Number.isSafeInteger(asset.size) &&
      asset.size > 0 &&
      asset.size <= archiveLimit,
    422,
    "The official release has no verifiable Studio ZIP.",
  );
  return { version, url, size: asset.size, digest: asset.digest.slice(7) };
}
async function downloadRelease(fetchImpl, release) {
  let url = new URL(release.url);
  const signal = AbortSignal.timeout(90_000);
  for (let redirects = 0; redirects <= 3; redirects++) {
    requireValue(
      trustedAssetLocation(url, release.url),
      422,
      "GitHub redirected the ZIP to an untrusted location.",
    );
    const response = await request(
      fetchImpl,
      url.href,
      "application/octet-stream",
      signal,
    );
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      const location = response.headers.get("location");
      try {
        url = new URL(location || "", url);
      } catch {
        throw failure(422, "GitHub returned an invalid release location.");
      }
      requireValue(location, 422, "GitHub returned an empty release location.");
      continue;
    }
    requireValue(
      response.status === 200,
      502,
      "The Studio release ZIP could not be downloaded.",
    );
    const bytes = await limitedBody(response, release.size);
    requireValue(
      bytes.length === release.size &&
        createHash("sha256").update(bytes).digest("hex") === release.digest,
      422,
      "The Studio release did not match its GitHub size and SHA-256 digest.",
    );
    return bytes;
  }
  throw failure(422, "GitHub returned too many release redirects.");
}

export async function installedRuntime(updates, version) {
  requireValue(
    isStudioVersion(version),
    422,
    "Invalid installed release version.",
  );
  const folder = path.join(updates, "versions", version);
  const receipt = await readJson(path.join(folder, "receipt.json"));
  const runtime = path.join(folder, "runtime");
  const manifest = await readJson(path.join(runtime, "release.json"));
  requireValue(
    verifyRelease(receipt) === version &&
      typeof receipt.digest === "string" &&
      validDigest.test(receipt.digest) &&
      verifyRelease(manifest) === version &&
      (await lstat(path.join(runtime, "scripts/local-server.mjs"))).isFile(),
    422,
    "The staged Studio runtime could not be verified.",
  );
  return { runtime, digest: receipt.digest };
}
async function stageRelease(updates, release, fetchImpl) {
  const versions = path.join(updates, "versions");
  await mkdir(versions, { recursive: true, mode: 0o700 });
  // Staging is protected by the install lock, so a remaining temporary tree
  // could only belong to an earlier process interrupted before its rename.
  for (const entry of await readdir(versions, { withFileTypes: true })) {
    if (entry.isDirectory() && /^\.stage-[a-f0-9-]{36}$/.test(entry.name))
      await rm(path.join(versions, entry.name), { recursive: true });
  }
  try {
    const existing = await installedRuntime(updates, release.version);
    requireValue(
      existing.digest === release.digest,
      409,
      "GitHub changed the ZIP for an already staged version.",
    );
    return;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const zip = await downloadRelease(fetchImpl, release);
  const temp = path.join(versions, ".stage-" + randomUUID());
  await mkdir(temp, { mode: 0o700 });
  try {
    await extractStudioRelease(
      zip,
      path.join(temp, "runtime"),
      release.version,
    );
    await writeAtomic(
      path.join(temp, "receipt.json"),
      JSON.stringify({
        repository,
        version: release.version,
        digest: release.digest,
      }),
    );
    await rename(temp, path.join(versions, release.version));
    await syncDirectory(versions);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

// This is an installation preference, never an account or project setting.
// The host CLI and the operator-only API share the same atomic writer.
export async function setAutomaticUpdates(dataDir, enabled) {
  requireValue(typeof enabled === "boolean", 400, "Choose whether to enable automatic updates.");
  const dir = path.join(path.resolve(dataDir), "updates");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await writeAtomic(path.join(dir, "automatic.json"), JSON.stringify({ enabled }));
}

export function createStudioUpdater({
  dataDir,
  release,
  supported = process.env.STUDIO_SUPERVISED === "1" &&
    typeof process.send === "function",
  onPrepared,
  fetchImpl = globalThis.fetch,
  now = Date.now,
}) {
  const currentVersion = verifyRelease(release),
    updates = path.join(path.resolve(dataDir), "updates");
  let cached = null,
    checkedAt = null,
    error = null,
    inFlight,
    installing = false,
    scheduling = false,
    autoFailure = null,
    retryAfter = 0;
  async function automaticEnabled() {
    if (!supported) return false;
    const preference = await readJson(path.join(updates, "automatic.json"), {});
    return preference?.enabled === true;
  }
  async function check() {
    if (inFlight) return inFlight;
    inFlight = (async () => {
      try {
        cached = await latestRelease(fetchImpl);
        error = null;
      } catch (cause) {
        cached = null;
        error = cause.status ? cause.message : "The release check failed.";
        throw failure(cause.status || 502, error);
      } finally {
        checkedAt = now();
      }
      return cached;
    })();
    try {
      return await inFlight;
    } finally {
      inFlight = undefined;
    }
  }
  async function current() {
    const state = await readJson(path.join(updates, "state.json"), {});
    return {
      currentVersion,
      repository,
      supported: Boolean(supported),
      automatic: await automaticEnabled(),
      automaticFailure: autoFailure,
      latestVersion: cached?.version ?? null,
      releaseUrl: cached
        ? projectUrl + "/releases/tag/v" + cached.version
        : null,
      available: Boolean(
        supported &&
        cached &&
        compareVersions(cached.version, currentVersion) > 0,
      ),
      checkedAt: checkedAt === null ? null : new Date(checkedAt).toISOString(),
      error,
      lastFailure: state.lastFailure ?? null,
    };
  }
  const updater = {
    async setAutomatic(enabled) {
      requireValue(supported, 409, "Updates are unavailable on this host.");
      await setAutomaticUpdates(dataDir, enabled);
      autoFailure = null;
      retryAfter = 0;
      return current();
    },
    automaticEnabled,
    // The host calls this without a browser session. The verified GitHub
    // release is the only possible candidate. Never retry a rolled-back build.
    async tickAutomatic({ idle, activate }) {
      if (!supported || scheduling || installing || now() < retryAfter) return;
      scheduling = true;
      try {
        if (!(await automaticEnabled())) return;
        const status = await updater.status();
        if (!status.available || status.lastFailure?.version === status.latestVersion) return;
        if (!(await idle()) || !(await automaticEnabled())) return;
        await activate(status.latestVersion);
        autoFailure = null;
      } catch {
        retryAfter = now() + hour;
        autoFailure = "Automatic update postponed. Studio will retry in an hour.";
      } finally {
        scheduling = false;
      }
    },
    async status({ refresh = false, localOnly = false } = {}) {
      if (
        supported &&
        !localOnly &&
        (checkedAt === null ||
          now() - checkedAt >= (refresh ? minRefresh : error ? 60_000 : hour))
      )
        await check().catch(() => {});
      return current();
    },
    async install(version) {
      requireValue(supported, 409, "Updates are unavailable on this host.");
      requireValue(
        isStudioVersion(version) &&
          compareVersions(version, currentVersion) > 0,
        409,
        "Choose a newer available Studio version.",
      );
      requireValue(
        !installing,
        409,
        "A Studio update is already being prepared.",
      );
      installing = true;
      let unlock;
      try {
        unlock = await lockUpdates(updates, "install");
        const candidate = await check();
        requireValue(
          candidate?.version === version,
          409,
          "The available Studio release has changed. Check again.",
        );
        await stageRelease(updates, candidate, fetchImpl);
        await onPrepared?.({ version });
        return { ...(await current()), prepared: true, version };
      } catch (cause) {
        if (cause.status) throw cause;
        throw failure(
          500,
          "The release could not be staged in the Studio data directory.",
        );
      } finally {
        unlock?.();
        installing = false;
      }
    },
  };
  return updater;
}
