import {
  check,
  json,
  string,
  numberOf,
  now,
  id,
  protect,
  requireRole,
} from "./core.js";
import { createInvite } from "./classrooms.js";

import {
  allowedEndpoint,
  providerKey,
  modelList,
  discoverModels,
} from "./providers.js";
import { providers } from "../shared/providers.js";

export async function adminRoute(parts, b, { db, req, env, u }) {
  requireRole(u, "admin");
  const [, action, key] = parts;
  const org = await db.one(
    "SELECT * FROM institutions WHERE id=?",
    u.institution,
  );
  if (!action && req.method === "GET") {
    const users = await db.all(
      "SELECT u.id,u.name,u.email,u.role,u.disabled,u.quota,COALESCE(SUM(r.charged),0) AS used,COALESCE(SUM(r.tokens),0) AS tokens FROM users u LEFT JOIN runs r ON r.user=u.id AND r.institution=u.institution AND r.connection IS NULL WHERE u.institution=? AND u.role!='guest' GROUP BY u.id ORDER BY u.name",
      org.id,
    );
    return json({
      institution: {
        id: org.id,
        name: org.name,
        allowance: org.allowance,
        enabled: !!org.enabled,
        provider: org.provider,
        models: modelList(org, env),
        configured: !!(await providerKey(org, env)),
        origins: [
          ...new Set([
            ...Object.values(providers)
              .filter((p) => p.endpoint)
              .map((p) => new URL(p.endpoint).origin),
            ...(env.PROVIDER_ORIGINS || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          ]),
        ],
      },
      users,
    });
  }
  if (action === "institution" && req.method === "PATCH") {
    await db.run(
      "UPDATE institutions SET name=?,allowance=?,enabled=? WHERE id=?",
      string(b.name, "institution name"),
      numberOf(b.allowance),
      b.enabled ? 1 : 0,
      org.id,
    );
    return json({ ok: true });
  }
  if (action === "institutions" && req.method === "POST") {
    check(
      org.id === "personal",
      403,
      "Only the platform administrator can create an institution.",
    );
    const oid = id(),
      create = [
        "INSERT INTO institutions(id,name,allowance) VALUES(?,?,?)",
        oid,
        string(b.name, "institution name"),
        numberOf(b.allowance),
      ];
    return json(await createInvite(db, oid, b.email, "admin", null, [create]));
  }
  if (action === "invite" && req.method === "POST") {
    check(
      ["student", "lecturer", "admin"].includes(b.role),
      400,
      "Choose a permitted role.",
    );
    return json(await createInvite(db, org.id, b.email, b.role));
  }
  if (action === "users" && req.method === "PATCH") {
    check(
      u.id !== key || (!b.disabled && b.role === "admin"),
      400,
      "Keep your own administrator access enabled.",
    );
    check(
      ["student", "lecturer", "admin"].includes(b.role),
      400,
      "Choose a permitted role.",
    );
    const res = await db.run(
      "UPDATE users SET role=?,quota=?,disabled=? WHERE id=? AND institution=? AND role!='guest'",
      b.role,
      b.quota == null ? null : numberOf(b.quota),
      b.disabled ? 1 : 0,
      key,
      org.id,
    );
    check(res.meta.changes, 404, "User unavailable.");
    if (b.disabled) await db.run("DELETE FROM sessions WHERE user=?", key);
    return json({ ok: true });
  }
  if (action === "provider" && req.method === "PUT") {
    const endpoint = allowedEndpoint(
      string(b.provider, "provider URL", 1000),
      env,
    );
    check(
      Array.isArray(b.models) && b.models.length <= 30,
      400,
      "Select up to 30 models.",
    );
    const models = [
      ...new Set(b.models.map((m) => string(m, "model name", 120))),
    ];
    check(
      endpoint === org.provider || b.apiKey,
      400,
      "Enter the key for the new provider endpoint.",
    );
    const secret = b.apiKey
      ? await protect(env.STUDIO_SECRET, string(b.apiKey, "API key", 4000))
      : org.secret;
    await db.batch([
      [
        `UPDATE institutions SET provider=?,secret=?,models=?,provider_revision=provider_revision+1
         WHERE id=? AND (provider<>? OR secret IS NOT ? OR models<>?)`,
        endpoint, secret, JSON.stringify(models), org.id, endpoint, secret, JSON.stringify(models),
      ],
      [
        `UPDATE runs SET state='failed',question=NULL,charged=0,updated=?,
           events=json_insert(events,'$[#]','Failed'),message='The AI connection changed. Send the instruction again.'
         WHERE changes()>0 AND institution=? AND connection IS NULL AND state IN ('queued','running','question')`,
        now(), org.id,
      ],
    ]);
    return json({ ok: true });
  }
  if (action === "test" && req.method === "POST") {
    const apiKey = await providerKey(org, env);
    check(apiKey, 409, "Save a provider key before testing the connection.");
    return json({ available: await discoverModels(org.provider, apiKey, env) });
  }
  check(false, 404, "Administrative action unavailable.");
}
