import { cookieHash } from "./auth.js";
import { check, json, now, rate } from "./core.js";
import release from "../release.json" with { type: "json" };

const ownProjects = " AND project IN (SELECT id FROM projects WHERE owner=?)";

export async function systemSettings(parts, body, { db, req, u, env }) {
  const controls = env.installationControl;
  const session = controls ? await cookieHash(req) : null;
  const action = parts.slice(1).join("/");
  if (action === "updates" && req.method === "GET") {
    if (env.studioUpdater) {
      const query = new URL(req.url).searchParams;
      return json(await env.studioUpdater.status({
        refresh: query.get("refresh") === "1",
        localOnly: query.get("poll") === "1",
      }));
    }
    return json({ currentVersion: release.version, repository: release.repository,
      supported: false, available: false, latestVersion: null, releaseUrl: null, checkedAt: null });
  }
  if (!action && req.method === "GET") {
    const operator = controls?.authorized(session) === true;
    const scope = operator ? [] : [u.id];
    const { count } = await db.one(
      "SELECT COUNT(*) AS count FROM deployments WHERE published=1" +
        (operator ? "" : ownProjects),
      ...scope,
    );
    return json({
      operator,
      local: Boolean(controls),
      canShutdown: Boolean(
        controls && typeof env.requestShutdown === "function",
      ),
      host:
        env.STUDIO_DEPLOY_TARGET === "docker"
          ? "docker"
          : env.HOSTED
            ? "hosted"
            : "node",
      active: count,
    });
  }
  check(req.method === "POST", 405, "Use POST for this action.");
  if (action === "deactivate" && body.scope === "mine") {
    const result = await db.run(
      "UPDATE deployments SET published=0,updated=? WHERE published=1" +
        ownProjects,
      now(),
      u.id,
    );
    return json({ changed: result.meta.changes });
  }
  check(
    controls && session,
    403,
    "Host controls require access to the Studio installation.",
  );
  if (action === "unlock") {
    await rate(db, "system-unlock:" + u.id, 12, 600000);
    check(
      controls.unlock(session, body.code),
      403,
      "The host code is invalid or expired. Generate a new code in your terminal.",
    );
    return json({ ok: true });
  }
  check(
    controls.authorized(session),
    403,
    "Unlock host controls to manage the whole installation.",
  );
  if (action === "lock") {
    controls.lock(session);
    return json({ ok: true });
  }
  if (action === "updates") {
    check(typeof env.requestUpdate === "function", 409, "Updates are unavailable on this host.");
    check(typeof body.version === "string" && /^\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(body.version),
      400, "Choose an available Studio version.");
    return json(await env.requestUpdate(body.version), 202);
  }
  if (action === "deactivate") {
    check(
      body.scope === "installation",
      400,
      "Choose which deployments to deactivate.",
    );
    const result = await db.run(
      "UPDATE deployments SET published=0,updated=? WHERE published=1",
      now(),
    );
    return json({ changed: result.meta.changes });
  }
  if (action === "shutdown") {
    check(
      typeof env.requestShutdown === "function",
      409,
      "Studio shutdown is unavailable on this host.",
    );
    await env.requestShutdown();
    return json({ stopping: true }, 202);
  }
  check(false, 404, "Page unavailable.");
}
