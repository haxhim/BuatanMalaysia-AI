import { check, json, string } from "./core.js";
import { businessProducts } from "../shared/business-products.js";

const changed = "This entry changed. Refresh before saving.";
const granted =
  "SELECT id FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND module_id='buma-business'";

// The router verifies the installed manifest. Bind each SQL statement to its
// current owner too, including edits arriving after a concurrent uninstall.
export async function libraryAction(key, kind, body, { req, db, u }) {
  const product = kind === "products";
  if (req.method === "GET") {
    const cursor = new URL(req.url).searchParams.get("after") || "";
    check(/^[\w-]{0,64}$/.test(cursor), 400, "Invalid request.");
    const rows = await db.all(
      "SELECT id,name,description,revision" +
        (product ? ",price_sen AS priceSen" : "") +
        " FROM business_library WHERE integration=(" +
        granted +
        ") AND kind=? AND id>? ORDER BY id LIMIT 101",
      key,
      u.id,
      kind,
      cursor,
    );
    return json({
      items: rows.slice(0, 100),
      next: rows.length > 100 ? rows[99].id : null,
    });
  }
  const { id, revision } = body;
  check(
    typeof id === "string" && /^[\w-]{1,64}$/.test(id),
    400,
    "Invalid request.",
  );
  const create = req.method === "POST";
  check(
    create || (Number.isSafeInteger(revision) && revision > 0),
    400,
    "Invalid request.",
  );
  if (req.method === "DELETE") {
    const removed = await db.run(
      "DELETE FROM business_library WHERE integration=(" +
        granted +
        ") AND kind=? AND id=? AND revision=?",
      key,
      u.id,
      kind,
      id,
      revision,
    );
    check(removed.meta.changes, 409, changed);
    return json({ ok: true });
  }
  check(create || req.method === "PUT", 405, "Invalid request.");
  const item = product
    ? businessProducts([body])[0]
    : {
        id,
        name: string(body.name, "topic", 120),
        description: string(body.description, "answer", 2000),
      };
  check(item, 400, "Invalid request.");
  const fields = [item.name, item.description, item.priceSen ?? null];
  const result = create
    ? await db.run(
        "INSERT OR IGNORE INTO business_library(kind,id,name,description,price_sen,integration) SELECT ?,?,?,?, ?,id FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND module_id='buma-business'",
        kind,
        id,
        ...fields,
        key,
        u.id,
      )
    : await db.run(
        "UPDATE business_library SET name=?,description=?,price_sen=?,revision=revision+1 WHERE integration=(" +
          granted +
          ") AND kind=? AND id=? AND revision=?",
        ...fields,
        key,
        u.id,
        kind,
        id,
        revision,
      );
  check(result.meta.changes, 409, changed);
  return json({ item: { ...item, revision: create ? 1 : revision + 1 } });
}

// Bound context per request, never the number of products a shop can store.
// Prefer a name match, then related details. Do not send unrelated records,
// account data, contact IDs or private ledger fields to a provider.
export async function businessContext(
  db,
  key,
  owner,
  question,
  includeProducts = true,
) {
  const tokens = [
    ...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []),
  ]
    .filter(
      (token) =>
        ![
          "the",
          "dan",
          "yang",
          "nak",
          "apa",
          "untuk",
          "saya",
          "and",
          "can",
          "you",
          "how",
          "is",
          "are",
          "ada",
        ].includes(token),
    )
    .slice(includeProducts ? 0 : -80, includeProducts ? 16 : undefined);
  const result = {};
  for (const kind of includeProducts
    ? ["knowledge", "products"]
    : ["knowledge"]) {
    const hits = await db.all(
      "SELECT name,description,price_sen, (SELECT coalesce(sum(CASE WHEN instr(lower(name),t.value)>0 THEN 4 WHEN instr(lower(description),t.value)>0 THEN 1 ELSE 0 END),0) FROM json_each(?) t) AS score FROM business_library WHERE integration=(" +
        granted +
        ") AND kind=? ORDER BY score DESC,rowid DESC LIMIT ?",
      JSON.stringify(tokens),
      key,
      owner,
      kind,
      kind === "products" ? 10 : 5,
    );
    result[kind] = hits
      .filter((row) => row.score > 0 || !hits[0].score)
      .map((row) => ({
        name: row.name,
        description: row.description,
        ...(kind === "products"
          ? { priceMYR: (row.price_sen / 100).toFixed(2) }
          : {}),
      }));
  }
  return result;
}
