import { createHash, createHmac } from "node:crypto";
import { safeFiles } from "../server/core.js";
import { validateApp } from "../server/app-data.js";
import { assetType } from "../shared/project-paths.js";
import { validUploadImage, projectMediaBytes } from "../shared/upload-image.js";

export const zone = "haxlabs.cloud";
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export const derive = (key, value) =>
  createHmac("sha256", key).update(value).digest("hex");
export const endpoint = (label) => `https://${label}.${zone}`;
const reserved = new Set(
  (
    "www mp01server mail admin dev api dokploy traefik db platform " +
    "supabase app ns1 ns2 internal localhost studio deploy control buma auth ftp smtp pop imap webmail " +
    "status cdn autodiscover autoconfig panel ssh wp proxy wildcard root mx ns docs assets test"
  ).split(" "),
);

export function validLabel(label) {
  return (
    typeof label === "string" &&
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label) &&
    !label.startsWith("xn--") &&
    !reserved.has(label)
  );
}

export function hostnameLabel(host) {
  const [label] = String(host).split(".");
  return validLabel(label) && host === label + "." + zone ? label : null;
}

export function required(name, min = 1) {
  const value = process.env[name];
  if (!value || value.length < min || /[\r\n]/.test(value))
    throw new Error("Missing or invalid " + name);
  return value;
}

// Accept data and browser files only. Neither an archive nor a build instruction
// from a customer can become a command, image, volume, network or project path.
export function checkJob(job) {
  const ids = [job.id, job.ownerId, job.projectId];
  if (
    !ids.every((id) => typeof id === "string" && /^[\w-]{1,80}$/.test(id)) ||
    !["docker", "serverless"].includes(job.mode) ||
    !validLabel(job.subdomain) ||
    !["publish", "remove"].includes(job.action)
  )
    throw new Error("Invalid deployment identity");
  if (job.action === "remove") return;
  if (
    !Number.isSafeInteger(job.revision) ||
    job.revision < 0 ||
    typeof job.name !== "string" ||
    !job.name.trim() ||
    job.name.length > 160 ||
    typeof job.template !== "string" ||
    !/^[a-zA-Z0-9_-]{1,80}$/.test(job.template) ||
    !job.assets ||
    Array.isArray(job.assets) ||
    typeof job.assets !== "object"
  )
    throw new Error("Invalid release");
  const files = safeFiles(job.files);
  if (!Object.hasOwn(files, "index.html")) throw new Error("Missing index");
  validateApp(files);
  const referenced = new Set();
  let size = 0;
  for (const [path, ref] of Object.entries(files)) {
    const type = assetType(path);
    if (!type) continue;
    const hash = ref.slice(6),
      encoded = job.assets[hash];
    if (typeof encoded !== "string" || encoded.length > 5600000)
      throw new Error("Invalid media");
    const bytes = Buffer.from(encoded, "base64");
    if (
      bytes.toString("base64") !== encoded ||
      digest(bytes) !== hash ||
      !validUploadImage(bytes, type)
    )
      throw new Error("Invalid media");
    if (!referenced.has(hash)) size += bytes.length;
    referenced.add(hash);
  }
  if (
    size > projectMediaBytes ||
    referenced.size !== Object.keys(job.assets).length
  )
    throw new Error("Unexpected media");
}

export function revisionProof(site) {
  return digest(
    JSON.stringify([
      site.id,
      site.subdomain,
      site.revision,
      site.release,
      ...(site.mode === "docker" ? ["private-postgres-v1"] : []),
    ]),
  );
}
