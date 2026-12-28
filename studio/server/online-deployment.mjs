import { Buffer } from "node:buffer";
import { assetType } from "../shared/project-paths.js";
import { projectMediaBytes, uploadImageBytes, validUploadImage } from "../shared/upload-image.js";
import { validateApp } from "./app-data.js";
import { cookieHash } from "./auth.js";
import { boundedBytes } from "./binary-body.js";
import { check, fail, json, now, rate, requireAccount, safeFiles } from "./core.js";
import { assetBytes, mediaHash } from "./project-media.js";

const endpoint = "https://platform.buma-ai.com/api/deployment/publish";
const changed = "The project changed. Save the latest revision before deploying.";
const unknown = "Upload unconfirmed. Check the deployment in Buma Platform before trying again.";
const invalidCode = "Get a new one-time code from Buma Platform.";
const tooLarge = "Online uploads allow 4 MiB per image, 12 MiB of images and 24 MiB in total.";
const fields = ["accountId", "revision", "confirmed", "mode", "subdomain", "code"];
const pending = new Set();
const invalidProject = "Check the saved project for unsupported files or invalid source.";
const invalidImage = "Use valid PNG, JPEG, WebP or GIF images for online deployment.";

// The host's credentials and activity tables are never included. Also catch
// common pasted secrets and credential files in otherwise valid project source.
function checkSource(files, metadata, code) {
  const privateFile = /(?:^|\/)(?:credentials?|secrets?|tokens?|service[-_]account|id_rsa|auth[-_]state|creds|session|cookies|auth|pairing|workspace|package(?:-lock)?)\.(?:json|txt|md|sql)$/i;
  const privateFolder = /^(?:node_modules|secrets|pairing|sessions|host)\//i;
  const privateValue = /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_|AKIA|bm_|AIza)[a-zA-Z0-9_-]{16,}|\bBearer\s+[a-zA-Z0-9._~-]{16,}/i;
  const assignment = /\b(?:[\w-]{0,40}api[_-]?key|password|passwd|[\w-]{0,40}secret|(?:access|refresh)[_-]?token|private[_-]?key|chip_secret_key|deploy_worker_token)["']?\s*[:=]\s*["'][^"'\r\n]+["']/i;
  const sensitive = text => text.includes(code) || privateValue.test(text) || assignment.test(text);
  check(!metadata.some(sensitive) && !Object.entries(files).some(([path, value]) => {
    if (privateFolder.test(path) || privateFile.test(path) || sensitive(path)) return true;
    if (assetType(path)) return false;
    // The built-in billing client includes an English or Malay form label.
    return sensitive(path === "assets/billing.js"
      ? value.replace('"password": "Password"', "").replace('"password": "Kata laluan"', "")
      : value);
  }),
    422, "Remove credentials from the saved project before deploying online.");
}

async function snapshot(db, p, { subdomain, mode, code }) {
  const files = safeFiles(JSON.parse(p.files));
  check(/^[\w-]{1,80}$/.test(p.id) && /^[\w-]{1,80}$/.test(p.template) &&
    p.name.length <= 160 && !/\p{C}/u.test(p.name) &&
    !Object.values(files).some(text => text.includes("\0")), 422, invalidProject);
  checkSource(files, [p.id, p.name, p.template, subdomain], code);
  validateApp(files);
  const assets = {}, types = new Map();
  let total = 0;
  for (const [path, ref] of Object.entries(files)) {
    const mime = assetType(path);
    if (!mime) {
      check(!ref.startsWith("asset:"), 422, invalidProject);
      continue;
    }
    // Only typed paths in the saved file map can authorize a blob lookup.
    const hash = ref.slice(6);
    if (types.get(hash) === mime) continue;
    const bytes = await assetBytes(db, hash);
    total += bytes.length;
    check(bytes.length <= uploadImageBytes && total <= projectMediaBytes, 413, tooLarge);
    check(!types.has(hash) && validUploadImage(bytes, mime) && await mediaHash(bytes) === hash,
      422, invalidImage);
    types.set(hash, mime);
    assets[hash] = Buffer.from(bytes).toString("base64");
  }
  const body = JSON.stringify({
    projectId: p.id, name: p.name, revision: p.revision, template: p.template,
    mode, subdomain, files, assets,
  });
  check(Buffer.byteLength(body) <= 24 * 1024 * 1024, 413, tooLarge);
  return body;
}

function platformError(result, status) {
  // Never reflect provider text, URLs, codes or upstream exception messages.
  const code = result?.error?.code ?? result?.code ?? result?.error;
  switch (code) {
    case "INVALID_CODE":
      return fail(400, invalidCode);
    case "SUBDOMAIN_TAKEN":
      return fail(409, "This address is taken. Choose a different subdomain.");
    case "INVALID_SUBDOMAIN":
      return fail(400, "Choose a different subdomain for this app.");
    case "HOSTING_CREDITS":
      return fail(409, "Not enough hosting credits. Check your balance in Buma Platform.");
    case "DEPLOYMENT_LIMIT":
      return fail(409, "Deployment limit reached. Manage your apps in Buma Platform.");
    case "DEPLOYMENT_BINDING":
      return fail(409, "Use the original address, hosting option and account for this project.");
    case "DEPLOYMENT_BUSY":
      return fail(409, "Another deployment is in progress. Check its status in Buma Platform.");
    case "INVALID_SNAPSHOT":
      return fail(422, invalidProject);
    case "INVALID_ASSET":
      return fail(422, invalidImage);
    case "DEPLOYMENT_UNAVAILABLE":
    case "MAINTENANCE":
      return fail(503, "Online deployment is temporarily unavailable. Try again later.");
    default:
      if (status === 413) fail(413, tooLarge);
      if (status === 429) fail(429, "Too many attempts. Try again later.");
      fail(502, unknown);
  }
}

async function upload(body, { code, mode, subdomain, revision }, stop) {
  const timeout = AbortSignal.timeout(60_000);
  let response, result;
  try {
    response = await fetch(endpoint, {
      method: "POST", redirect: "error", credentials: "omit",
      headers: { Authorization: "Bearer " + code, "Content-Type": "application/json" },
      body, signal: stop ? AbortSignal.any([stop, timeout]) : timeout,
    });
    const bytes = await boundedBytes(response, 16_384, unknown, unknown);
    result = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    fail(502, unknown);
  }
  if (!response.ok) platformError(result, response.status);
  const url = "https://" + subdomain + ".haxlabs.cloud";
  check(typeof result?.id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(result.id) &&
    !result.id.includes(code) && result.url === url && result.subdomain === subdomain &&
    result.mode === mode && result.revision === revision &&
    ["queued", "deploying", "live", "failed", "removing"].includes(result.status),
    502, unknown);
  return json({ id: result.id, url, status: result.status, mode, subdomain, revision });
}

export async function publishOnline(p, b, { req, db, u, env }) {
  requireAccount(u);
  check(b.accountId === u.id && u.id === p.owner && !env.HOSTED &&
    env.installationControl.localRequest(req, env.CLIENT_IP),
    403, "Open Studio on this computer to deploy online.");
  check(!p.assignment, 403, "Classroom assignments cannot be published from the student workspace.");
  check(!p.sample, 409, "Edit and save this sample before deploying online.");
  check(b.confirmed === true && Object.keys(b).every(key => fields.includes(key)) &&
    ["serverless", "docker"].includes(b.mode), 400, "Confirm the saved project and hosting option.");
  check(b.revision === p.revision, 409, changed);
  check(typeof b.subdomain === "string" && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(b.subdomain),
    400, "Use 1–63 lowercase letters, numbers or hyphens. Start and end with a letter or number.");
  check(typeof b.code === "string" && /^[a-zA-Z0-9_-]{43}$/.test(b.code) && !b.subdomain.includes(b.code.toLowerCase()),
    400, invalidCode);
  check(!pending.has(p.id), 409, "This project is already uploading.");
  pending.add(p.id);
  try {
    await rate(db, "online-deployment:" + u.id, 12, 60_000);
    const body = await snapshot(db, p, b);
    // Media reads are async. Check both consent boundaries again immediately
    // before sending the immutable snapshot to the fixed Platform endpoint.
    check(await db.one(
      "SELECT 1 FROM projects p JOIN users u ON u.id=p.owner JOIN sessions s ON s.user=u.id " +
      "WHERE p.id=? AND p.owner=? AND p.revision=? AND p.assignment IS NULL AND p.sample=0 " +
      "AND u.disabled=0 AND u.role!='guest' AND s.hash=? AND s.expires>?",
      p.id, u.id, b.revision, await cookieHash(req), now()), 409, changed);
    return await upload(body, b, env.studioSignal);
  } finally {
    pending.delete(p.id);
  }
}
