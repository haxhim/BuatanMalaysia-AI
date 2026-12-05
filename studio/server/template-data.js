import { check, emailOf, id, now, rate, string } from "./core.js";
import { premiumWorkshopGuides } from "../shared/workshop-guides.js";

const manifestPath = "database/collections.json";
function parseFile(files, path, fallback) {
  if (!Object.hasOwn(files, path)) return fallback;
  try {
    return JSON.parse(files[path]);
  } catch {
    check(false, 422, "Check the JSON in " + path + ".");
  }
}
export function seedList(files, name) {
  const rows = parseFile(files, "data/" + name + ".json", []);
  check(Array.isArray(rows), 422, "A seed collection must contain an array.");
  return rows;
}
export function collectionRules(files) {
  if (!Object.hasOwn(files, manifestPath)) return {};
  const manifest = parseFile(files, manifestPath);
  check(
    manifest?.version === 1 &&
      manifest.collections &&
      typeof manifest.collections === "object" &&
      !Array.isArray(manifest.collections),
    422,
    "Check the version and collections in database/collections.json.",
  );
  for (const [name, access] of Object.entries(manifest.collections)) {
    check(
      /^[a-z][a-z0-9_-]{0,59}$/.test(name) &&
        ["public", "member", "catalog"].includes(access) &&
        (name !== "resources" || access === "member") &&
        (name === "catalog" ? access === "catalog" : access !== "catalog"),
      422,
      "Check the collection name and access in database/collections.json.",
    );
  }
  return manifest.collections;
}
export function validateSeeds(files) {
  for (const name of Object.keys(collectionRules(files))) {
    check(
      Object.hasOwn(files, "data/" + name + ".json"),
      422,
      "Add the seed file for " + name + ".",
    );
    const rows = seedList(files, name);
    check(
      rows.every(
        (row) =>
          row &&
          typeof row.id === "string" &&
          /^[a-zA-Z0-9_-]{1,80}$/.test(row.id),
      ) && new Set(rows.map((row) => row.id)).size === rows.length,
      422,
      "Give each seed row a unique ID in " + name + ".",
    );
    if (name === "editions") rows.forEach(validateEdition);
  }
}
export async function seedState(ctx, name) {
  // Unsaved, translated starter samples and legacy projects retain their original data contract.
  const source = ctx.localizedSample || !Object.hasOwn(ctx.files, manifestPath)
    ? seedList(ctx.files,name)
    : (await ctx.db.all(
    "SELECT data FROM app_seed_rows WHERE project=? AND stage=? AND collection=? ORDER BY position",
    ctx.pid,
    ctx.stage,
    name,
  )).map(row => JSON.parse(row.data));
  const overrides = await ctx.db.all(
    "SELECT row_id,data,version FROM app_seed_overrides WHERE project=? AND stage=? AND collection=? ORDER BY created,row_id",
    ctx.pid,ctx.stage,name);
  const merged = new Map(source.map(data => [typeof data?.id==="string" ? data.id : Symbol(),{id:data?.id,data,version:null}]));
  if (name === "resources" && !ctx.files["data/plans.json"] && merged.has("workshop-plan") && merged.has("peer-review") && ctx.files["pages/shelf.html"]) {
    const language = /<html\b[^>]*\blang=["']ms/i.test(ctx.files["index.html"]) ? "ms" : "en";
    for (const data of premiumWorkshopGuides(language)) {
      if (!merged.has(data.id)) merged.set(data.id, { id: data.id, data, version: null });
    }
  }
  for (const row of overrides) {
    if (row.data === null) merged.delete(row.row_id);
    else merged.set(row.row_id,{id:row.row_id,data:JSON.parse(row.data),version:row.version});
  }
  return {rows:[...merged.values()],overrides};
}
export async function storedSeed(ctx,name) {
  return (await seedState(ctx,name)).rows.map(row=>row.data);
}
export async function readCollection(ctx, name, member) {
  const rules = collectionRules(ctx.files);
  check(
    typeof name === "string" &&
      Object.hasOwn(rules, name) &&
      name !== "resources" &&
      name !== "catalog",
    404,
    "Collection unavailable.",
  );
  check(
    rules[name] === "public" || member,
    403,
    "Sign in to this app to continue.",
  );
  return { items: await storedSeed(ctx, name) };
}
function validateEdition(edition) {
  check(
    typeof edition?.name === "string" &&
      edition.name.trim() &&
      edition.name.length <= 160 &&
      Number.isSafeInteger(edition.price) &&
      edition.price > 0 &&
      edition.price <= 10000000 &&
      Number.isSafeInteger(edition.initialsPrice) &&
      edition.initialsPrice >= 0 &&
      edition.initialsPrice <= 10000000,
    422,
    "Check edition names and prices in data/editions.json.",
  );
}
export async function reserveEdition(ctx, visitor, ip, b) {
  const { db, pid, stage, files } = ctx;
  check(
    collectionRules(files).editions === "public",
    404,
    "Reservations are unavailable.",
  );
  const name = string(b.name, "name", 100),
    email = emailOf(b.email),
    editionId = string(b.edition, "edition", 80),
    requestId = string(b.requestId, "reservation reference", 100),
    initials = string(b.initials ?? "", "initials", 3, 0),
    note = string(b.note ?? "", "note", 800, 0);
  check(
    /^[A-Z]{0,3}$/.test(initials) &&
      Number.isInteger(b.quantity) &&
      b.quantity >= 1 &&
      b.quantity <= 10,
    400,
    "Choose 1 to 10 copies and up to three uppercase initials.",
  );
  const existing = () =>
    db.one(
      "SELECT id,total,edition,quantity,initials FROM app_reservations WHERE project=? AND stage=? AND visitor=? AND request=?",
      pid,
      stage,
      visitor,
      requestId,
    );
  const result = (record) => {
    check(
      record &&
        record.edition === editionId &&
        record.quantity === b.quantity &&
        record.initials === initials,
      409,
      "Start a new reservation for the changed selection.",
    );
    return { id: record.id, total: record.total };
  };
  const old = await existing();
  if (old) return result(old);
  await rate(db, "app-reserve:" + pid + ":" + stage + ":" + ip, 30, 3600000);
  const edition = (await storedSeed(ctx, "editions")).find(
    (row) => row.id === editionId,
  );
  check(edition, 409, "This edition has changed. Refresh the offer.");
  validateEdition(edition);
  const total =
    b.quantity * (edition.price + (initials ? edition.initialsPrice : 0));
  check(
    b.quotedTotal === total,
    409,
    "The price has changed. Refresh the offer.",
  );
  const ref = id(),
    time = now();
  const ms = /<html[^>]+lang\s*=\s*["']ms/i.test(files["index.html"] || "");
  const topic = ms ? "Tempahan buku nota" : "Fieldbook reservation";
  const line =
    b.quantity +
    " × " +
    edition.name +
    (initials ? " · " + initials : "") +
    " · MYR " +
    (total / 100).toFixed(2);
  await db.batch([
    [
      "INSERT OR IGNORE INTO app_reservations(id,project,stage,visitor,request,edition,quantity,initials,price,initials_price,total,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
      ref,
      pid,
      stage,
      visitor,
      requestId,
      editionId,
      b.quantity,
      initials,
      edition.price,
      edition.initialsPrice,
      total,
      time,
    ],
    [
      "INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) SELECT ?,?,?,?,?,?,?,? WHERE changes()>0",
      ref,
      pid,
      stage,
      name,
      email,
      topic,
      line + (note ? "\n" + note : ""),
      time,
    ],
  ]);
  return result(await existing());
}
