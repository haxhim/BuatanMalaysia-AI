import { websiteListing, websiteStarter } from "../shared/module-websites.js";
import { allMakerKinds, websiteModules } from "../shared/maker-kinds.js";
import { businessPos } from "../shared/business-pos.js";
import { businessAction } from "./business.js";
import { z } from "zod";
import { builderProject, moduleProject } from "../shared/module-project.js";
import { boundedBytes } from "./binary-body.js";
import { check, digest, fail, id, json, now, rate, safeFiles } from "./core.js";

const marketplace = "haxhim/Buma-Marketplace";
// Local archives remain readable. The public catalogue no longer installs these packs.
const retired = new Set(["buma-kids", "buma-teens", "buma-uni"]);
const manifestLimit = 64 * 1024;
const manifestSizeError = "Use a buma.json file of 64 KiB or less.";
const invalidManifest = "Choose a valid Buma module manifest.";
const githubError = "Could not read the GitHub repository. Check the URL or try again later.";
const changedModule = "The module changed. Review it again before installing.";
const unavailable = "Module unavailable.";
const slug = /^[a-z][a-z0-9-]{1,49}$/;
const hash = /^[0-9a-f]{64}$/;
const utf8 = new TextEncoder();

// Modules contain only data for Studio's own activities. Every object is closed,
// including nested translations and the items specific to each activity.
const text = (min, max) =>
  z
    .string()
    .max(max)
    .refine((s) => s.trim().length >= min && !/[<>\0]/.test(s));
const localized = (min, max) => z.object({ ms: text(min, max), en: text(min, max) }).strict();
const item = z.object({ text: localized(1, 140), detail: localized(1, 250) }).strict();
const quizItem = item
  .extend({
    choices: z.array(localized(1, 85)).min(2).max(4),
    answer: z.number().int().nonnegative(),
  })
  .refine((v) => v.answer < v.choices.length);
const budgetItem = item.extend({ amount: z.number().int().min(0).max(1000000) });
const builder = z
  .object({
    kind: z.enum(allMakerKinds),
    name: localized(2, 55),
    goal: localized(3, 160),
    prompt: localized(30, 500),
    ideas: z.array(localized(5, 200)).length(2),
  })
  .strict();
const template = (activity, entry) =>
  z
    .object({
      id: z.string().regex(slug),
      name: localized(2, 65),
      goal: localized(3, 220),
      prompt: localized(30, 420).optional(),
      activity,
      items: z.array(entry).min(2).max(12),
    })
    .strict();
const moduleSchema = z
  .object({
    schema: z.literal(1),
    id: z.string().regex(slug),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    name: text(2, 54),
    summary: localized(3, 240),
    theme: z.enum(["sun", "violet", "ocean", "jade", "rose", "amber"]),
    workspace: z.enum(["learn", "kids", "teens", "uni", "business", "accounting", "marketing"]),
    builders: z
      .array(builder)
      .min(1)
      .max(12)
      .refine((rows) => new Set(rows.map((entry) => entry.kind)).size === rows.length)
      .optional(),
    templates: z
      .array(
        z.discriminatedUnion("activity", [
          template(z.literal("quiz"), quizItem),
          template(z.literal("budget"), budgetItem),
          template(z.enum(["cards", "checklist", "board", "sequence"]), item),
        ]),
      )
      .min(1)
      .max(20)
      .refine((rows) => new Set(rows.map((t) => t.id)).size === rows.length),
  })
  .strict();

function boundedJson(value, limit, message) {
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch {
    fail(400, "Invalid request data.");
  }
  check(utf8.encode(serialized).length <= limit, 413, message);
  return serialized;
}

async function review(source, value, expectedId) {
  boundedJson(value, manifestLimit, manifestSizeError);
  const result = moduleSchema.safeParse(value);
  check(result.success && (!expectedId || result.data.id === expectedId), 422, invalidManifest);
  const manifest = result.data;
  return { source, digest: await digest(JSON.stringify(manifest)), manifest, ...websiteListing(manifest) };
}

function repository(value) {
  // Build all outbound URLs from two path components on fixed GitHub hosts.
  const match =
    typeof value === "string" &&
    value
      .trim()
      .match(
        /^(?:https:\/\/github\.com\/)?([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,100}?)(?:\.git)?\/?$/i,
      );
  check(match && !/^\.+$/.test(match[2]), 400, "Enter a public GitHub repository URL.");
  const source = match[1] + "/" + match[2];
  return source.toLowerCase() === marketplace.toLowerCase() ? marketplace : source;
}

async function githubJson(url, limit, signal) {
  try {
    const response = await fetch(url, {
      redirect: "error",
      signal,
      headers: { "User-Agent": "Buma-AI-Studio", Accept: "application/json" },
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 404) return null;
      fail(502, githubError);
    }
    if (Number(response.headers.get("content-length")) > limit) {
      await response.body?.cancel();
      fail(413, manifestSizeError);
    }
    const bytes = await boundedBytes(response, limit, manifestSizeError, invalidManifest);
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    if (error.status === 413 && limit === manifestLimit) throw error;
    if (error instanceof SyntaxError && limit === manifestLimit) fail(422, invalidManifest);
    fail(502, githubError);
  }
}

function raw(source, moduleId, signal) {
  const folder = moduleId ? "modules/" + moduleId + "/" : "";
  return githubJson(
    "https://raw.githubusercontent.com/" + source + "/HEAD/" + folder + "buma.json",
    manifestLimit,
    signal,
  );
}

let catalogCache;
async function discover(source, refresh = false) {
  if (!refresh && source === marketplace && catalogCache?.expires > now())
    return catalogCache.value;
  const signal = AbortSignal.timeout(12000);
  // A standalone module needs only the raw file, even if the repository also
  // has a modules/ directory for its own implementation.
  if (source !== marketplace) {
    const root = await raw(source, null, signal);
    if (root) return { modules: [await review(source, root)], skipped: 0 };
  }
  const entries = await githubJson(
    "https://api.github.com/repos/" + source + "/contents/modules",
    1024 * 1024,
    signal,
  );
  if (!entries && source !== marketplace)
    fail(404, "No Buma modules were found in this repository.");
  check(Array.isArray(entries), 502, githubError);
  // Bound the number of outbound requests and concurrent downloads per review.
  const dirs = [
    ...new Set(
      entries
        .filter((e) => e?.type === "dir" && typeof e.name === "string" && slug.test(e.name))
        .map((e) => e.name)
        .filter((id) => source !== marketplace || !retired.has(id)),
    ),
  ].slice(0, 32);
  const modules = [];
  for (let i = 0; i < dirs.length && !signal.aborted; i += 4) {
    const results = await Promise.allSettled(
      dirs.slice(i, i + 4).map(async (dir) => review(source, await raw(source, dir, signal), dir)),
    );
    for (const result of results) if (result.status === "fulfilled") modules.push(result.value);
  }
  const value = { modules, skipped: entries.length - modules.length };
  if (source === marketplace)
    catalogCache = { expires: now() + (modules.length ? 120000 : 15000), value };
  return value;
}

async function install(b, { db, u }) {
  const source = b.source === "local" ? "local" : repository(b.source);
  check(source !== marketplace || !retired.has(b.moduleId), 404, unavailable);
  const candidate = await review(source, b.manifest);
  check(b.moduleId === candidate.manifest.id && b.digest === candidate.digest, 409, changedModule);
  const updating = b.previousDigest !== undefined;
  check(
    !updating || (typeof b.previousDigest === "string" && hash.test(b.previousDigest)),
    400,
    "Invalid request.",
  );
  // Never trust a claimed GitHub origin or a cached catalog at installation time.
  if (source !== "local") {
    await rate(db, "module-install:" + u.id, 60, 60000);
    const signal = AbortSignal.timeout(10000);
    const root = source !== marketplace && (await raw(source, null, signal));
    const remote = root || (await raw(source, b.moduleId, signal));
    const current = remote && (await review(source, remote)).digest;
    // After a changed release, reviewing again must fetch the new preview.
    if (
      source === marketplace &&
      catalogCache?.value.modules.some(
        (entry) => entry.manifest.id === b.moduleId && entry.digest !== current,
      )
    )
      catalogCache = undefined;
    check(current === candidate.digest, 409, changedModule);
  }
  const manifest = JSON.stringify(candidate.manifest);
  const row = updating
    ? await db.one(
        "UPDATE user_integrations SET manifest=?,digest=?,enabled=1,updated=?,revision=revision+1 WHERE owner=? AND module_id=? AND source=? AND digest=? RETURNING id",
        manifest,
        candidate.digest,
        now(),
        u.id,
        b.moduleId,
        source,
        b.previousDigest,
      )
    : await db.one(
        "INSERT INTO user_integrations(id,owner,module_id,source,digest,manifest,updated) VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner,module_id) DO NOTHING RETURNING id",
        id(),
        u.id,
        b.moduleId,
        source,
        candidate.digest,
        manifest,
        now(),
      );
  check(
    row,
    409,
    "A module with this ID is already installed or has changed. Refresh your modules.",
  );
  return json({ id: row.id }, 201);
}

export async function enabledIntegrations(db, owner) {
  const rows = await db.all(
    "SELECT id,module_id,json_extract(manifest,'$.name') AS name,json_extract(manifest,'$.theme') AS theme,json_extract(manifest,'$.workspace') AS workspace FROM user_integrations WHERE owner=? AND enabled=1 AND NOT (source=? AND module_id IN (?,?,?)) ORDER BY name,id",
    owner, marketplace, ...retired,
  );
  return rows.map(({ module_id, ...pack }) => ({
    ...pack, ...websiteListing({ id: module_id, workspace: pack.workspace }),
  }));
}

async function activePack(key, { db, u }) {
  check(typeof key === "string", 400, "Invalid request.");
  const row = await db.one(
    "SELECT manifest,digest FROM user_integrations WHERE id=? AND owner=? AND enabled=1",
    key,
    u.id,
  );
  check(row, 404, unavailable);
  return { manifest: JSON.parse(row.manifest), digest: row.digest };
}

function website(manifest, id, language, preview) {
  const project = websiteStarter(manifest, id, language, preview);
  check(project, 400, "Choose a template from this module.");
  return project;
}

function requireBusiness(manifest) {
  check(manifest.id === websiteModules.business && manifest.workspace === "business", 404, unavailable);
}

export async function integrationProject(b, ctx) {
  const { manifest, digest } = await activePack(b.integration, ctx);
  const { language } = ctx;
  const selectors = ["moduleBuilder", "moduleTemplate", "moduleWebsite", "modulePos"]
    .filter((key) => Object.hasOwn(b, key));
  check(selectors.length === 1, 400, "Invalid request.");
  if (selectors[0] === "modulePos") {
    requireBusiness(manifest);
    check(b.modulePos === true, 400, "Invalid request.");
    const project = businessPos(language);
    project.files["data/buma-pos.json"] = JSON.stringify({ version: 1 });
    return { ...project, files: safeFiles(project.files), digest };
  }
  if (selectors[0] === "moduleWebsite") {
    const project = website(manifest, b.moduleWebsite, language, false);
    return { ...project, files: safeFiles(project.files), digest };
  }
  const fromBuilder = selectors[0] === "moduleBuilder";
  if (fromBuilder)
    check(
      manifest.builders?.some((entry) => entry.kind === b.moduleBuilder),
      400,
      "Choose a builder from this module.",
    );
  else
    check(
      manifest.templates.some((entry) => entry.id === b.moduleTemplate),
      400,
      "Choose a template from this module.",
    );
  // Creating a project only copies the chosen starter. A prompt is a suggestion
  // for the user to edit and submit separately through Studio's usual AI flow.
  const project = fromBuilder
    ? builderProject(manifest, b.moduleBuilder, language)
    : moduleProject(manifest, b.moduleTemplate, language);
  return { ...project, files: safeFiles(project.files), digest };
}

async function moduleState(key, b, { db, u, req }) {
  if (req.method === "PUT") {
    check(
      b.state &&
        typeof b.state === "object" &&
        !Array.isArray(b.state) &&
        Number.isSafeInteger(b.revision) &&
        b.revision >= 0,
      400,
      "Invalid request.",
    );
    const state = boundedJson(b.state, 128 * 1024, "Module data cannot exceed 128 KiB.");
    const changed = await db.one(
      "UPDATE user_integrations SET state=?,revision=revision+1,updated=? WHERE id=? AND owner=? AND enabled=1 AND revision=? RETURNING revision",
      state,
      now(),
      key,
      u.id,
      b.revision,
    );
    if (changed) return json(changed);
  }
  const row = await db.one(
    "SELECT state,revision FROM user_integrations WHERE id=? AND owner=? AND enabled=1",
    key,
    u.id,
  );
  check(row, 404, unavailable);
  check(req.method === "GET", 409, "Module data changed in another tab. Reload before saving.");
  return json({ state: JSON.parse(row.state), revision: row.revision });
}

export async function integrationsRoute(parts, b, ctx) {
  const { db, u, req } = ctx;
  const [, key, action] = parts;
  const method = req.method;
  if (!key && method === "GET") {
    const rows = await db.all(
      "SELECT id,source,digest,enabled,manifest FROM user_integrations WHERE owner=? ORDER BY module_id",
      u.id,
    );
    return json({
      installed: rows.map((row) => {
        const manifest = JSON.parse(row.manifest);
        return { ...row, enabled: !!row.enabled, manifest, ...websiteListing(manifest) };
      }),
    });
  }
  if (!key && method === "POST") return install(b, ctx);
  if (parts.length === 2 && key === "catalog" && method === "GET") {
    const refresh = new URL(req.url).searchParams.get("refresh") === "1";
    if (refresh) await rate(db, "module-refresh:" + u.id, 6, 60000);
    return json(await discover(marketplace, refresh));
  }
  if (parts.length === 2 && key === "review" && method === "POST") {
    check(Object.hasOwn(b, "manifest") !== Object.hasOwn(b, "repository"), 400, "Invalid request.");
    if (Object.hasOwn(b, "manifest"))
      return json({ modules: [await review("local", b.manifest)], skipped: 0 });
    const source = repository(b.repository);
    await rate(db, "module-review:" + u.id, 20, 60000);
    return json(await discover(source));
  }
  if (parts.length === 4 && action === "business") {
    const { manifest } = await activePack(key, ctx);
    requireBusiness(manifest);
    return businessAction(key, parts[3], b, ctx);
  }
  if (parts.length === 4 && action === "websites" && method === "GET") {
    const { manifest } = await activePack(key, ctx);
    return json(website(manifest, parts[3], ctx.language, true));
  }
  if (parts.length === 3 && action === "state" && ["GET", "PUT"].includes(method))
    return moduleState(key, b, ctx);
  check(parts.length === 2 && ["PATCH", "DELETE"].includes(method), 404, unavailable);
  const remove = method === "DELETE";
  check(remove || typeof b.enabled === "boolean", 400, "Invalid request.");
  const result = remove
    ? await db.run("DELETE FROM user_integrations WHERE id=? AND owner=?", key, u.id)
    : await db.run(
        "UPDATE user_integrations SET enabled=?,updated=? WHERE id=? AND owner=?",
        Number(b.enabled),
        now(),
        key,
        u.id,
      );
  check(result.meta.changes, 404, unavailable);
  if (remove || !b.enabled) await ctx.env.dropWhatsApp?.(key);
  return json({ ok: true });
}
