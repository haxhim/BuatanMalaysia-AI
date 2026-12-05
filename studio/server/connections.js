import { rate, check, id, json, now, protect, string } from "./core.js";

import { connectionEndpoint, discoverModels, testModel } from "./providers.js";

export function personalWorkspace(user, project) {
  return user.institution === "personal" && !project?.assignment;
}

export const listConnections = (db, owner) =>
  db.all(
    "SELECT id,kind,endpoint,model,revision FROM ai_connections WHERE owner=? ORDER BY created,id",
    owner,
  );

export async function ownedConnection(db, owner, cid) {
  const connection = await db.one(
    "SELECT * FROM ai_connections WHERE id=? AND owner=?",
    string(cid, "connection ID", 80),
    owner,
  );
  check(
    connection,
    404,
    "This AI connection is unavailable. Choose another connection.",
  );
  return connection;
}

function apiKey(value) {
  const key = string(value, "API key", 4000);
  check(
    !/[\s\x00-\x1f\x7f]/.test(key),
    400,
    "Enter the API key without spaces or line breaks.",
  );
  return key;
}

export async function connectionsRoute(parts, b, { db, u, req, env }) {
  const [, cid, action] = parts;
  const method = req.method;
  if (!cid && method === "GET")
    return json({ connections: await listConnections(db, u.id) });
  if (cid && method === "DELETE" && !action) {
    await ownedConnection(db, u.id, cid);
    await db.batch([
      ["DELETE FROM ai_connections WHERE id=? AND owner=?", cid, u.id],
      [
        "UPDATE users SET preferred_connection=NULL WHERE id=? AND preferred_connection=?",
        u.id,
        cid,
      ],
      [
        "UPDATE runs SET state='failed',charged=0,events=json_insert(events,'$[#]','Failed'),message='This AI connection was removed. Choose another connection.',updated=? WHERE user=? AND connection=? AND state IN ('queued','running')",
        now(),
        u.id,
        cid,
      ],
    ]);
    return json({ ok: true });
  }
  check(
    personalWorkspace(u),
    403,
    "Your institution manages AI connections for this workspace.",
  );
  if (cid === "default" && method === "PUT") {
    if (b.connectionId) await ownedConnection(db, u.id, b.connectionId);
    else
      check(
        u.role !== "guest",
        403,
        "Connect your own API key to use the assistant without signing in.",
      );
    const updated = await db.run(
      "UPDATE users SET preferred_connection=? WHERE id=? AND (? IS NULL OR EXISTS(SELECT 1 FROM ai_connections WHERE id=? AND owner=?))",
      b.connectionId || null,
      u.id,
      b.connectionId || null,
      b.connectionId || null,
      u.id,
    );
    check(
      updated.meta.changes,
      404,
      "This AI connection is unavailable. Choose another connection.",
    );
    return json({ ok: true });
  }
  if (cid === "discover" && method === "POST") {
    await rate(db, "ai-discover:" + u.id, 45, 600000);
    const saved = b.id ? await ownedConnection(db, u.id, b.id) : null;
    const endpoint =
      saved?.endpoint || connectionEndpoint(b.kind, b.endpoint, env);
    const key = b.apiKey
      ? apiKey(b.apiKey)
      : saved
        ? await protect(env.STUDIO_SECRET, saved.secret, true)
        : apiKey("");
    return json({ available: await discoverModels(endpoint, key, env) });
  }
  if (!cid && method === "POST") {
    const endpoint = connectionEndpoint(b.kind, b.endpoint, env);
    const model = string(b.model, "model ID", 200);
    const secret = await protect(env.STUDIO_SECRET, apiKey(b.apiKey));
    const next = id();
    const result = await db.batch([
      [
        "INSERT INTO ai_connections(id,owner,kind,endpoint,model,secret,created) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM ai_connections WHERE owner=?)<24",
        next,
        u.id,
        b.kind,
        endpoint,
        model,
        secret,
        now(),
        u.id,
      ],
      [
        "UPDATE users SET preferred_connection=? WHERE id=? AND changes()>0",
        next,
        u.id,
      ],
    ]);
    check(
      result[0].meta.changes,
      409,
      "Remove an unused connection before adding another.",
    );
    return json({ id: next }, 201);
  }
  const saved = await ownedConnection(db, u.id, cid);
  if (method === "PUT" && !action) {
    const model = string(b.model, "model ID", 200);
    const secret = b.apiKey
      ? await protect(env.STUDIO_SECRET, apiKey(b.apiKey))
      : saved.secret;
    const result = await db.batch([
      [
        "UPDATE ai_connections SET model=?,secret=?,revision=revision+1 WHERE id=? AND owner=? AND revision=?",
        model,
        secret,
        cid,
        u.id,
        b.revision ?? -1,
      ],
      [
        "UPDATE runs SET state='failed',charged=0,events=json_insert(events,'$[#]','Failed'),message='The AI connection changed. Send the instruction again.',updated=? WHERE user=? AND connection=? AND state IN ('queued','running') AND connection_revision < (SELECT revision FROM ai_connections WHERE id=?)",
        now(),
        u.id,
        cid,
        cid,
      ],
    ]);
    check(
      result[0].meta.changes,
      409,
      "This connection changed in another tab. Reopen it and try again.",
    );
    return json({ id: cid });
  }
  if (method === "POST" && action === "test") {
    const org = await db.one(
      "SELECT enabled FROM institutions WHERE id=?",
      u.institution,
    );
    check(org.enabled, 403, "AI access is paused by your administrator.");
    await rate(db, "ai-test:" + u.id, 20, 600000);
    await testModel(
      saved,
      await protect(env.STUDIO_SECRET, saved.secret, true),
      env,
    );
    return json({ ok: true, model: saved.model });
  }
  check(false, 404, "AI connection action unavailable.");
}
