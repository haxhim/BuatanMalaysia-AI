import { cookieHash } from "./auth.js";
import { check, json, now, rate } from "./core.js";
import release from "../release.json" with { type: "json" };

const ownProjects = " AND project IN (SELECT id FROM projects WHERE owner=?)";

export async function systemSettings(parts, body, { db, req, u, env }) {
  const controls = env.installationControl;
  const session = controls ? await cookieHash(req) : null;
  const action = parts.slice(1).join("/");
  const operator = controls?.authorized(session) === true;
  // A local power action never grants access to other host controls.
  const canControlPower = Boolean(
    !env.HOSTED &&
      session &&
      (operator || controls.localRequest(req, env.CLIENT_IP)),
  );
  const canShutdown = canControlPower && typeof env.requestShutdown === "function";
  const canPause = canControlPower && typeof env.pauseStudio === "function";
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
    // Even an unlocked operator only sees their own app names and URLs.
    const apps = await db.all(
      "SELECT d.id,p.name,d.revision,d.updated,d.published FROM deployments d JOIN projects p ON p.id=d.project WHERE p.owner=? ORDER BY p.name COLLATE NOCASE,d.id",
      u.id,
    );
    const active = operator
      ? (await db.one("SELECT COUNT(*) AS count FROM deployments WHERE published=1")).count
      : apps.filter(app => app.published).length;
    return json({
      operator,
      local: Boolean(controls),
      canShutdown,
      canPause,
      host:
        env.STUDIO_DEPLOY_TARGET === "docker"
          ? "docker"
          : env.HOSTED
            ? "hosted"
            : "node",
      active,
      apps: apps.map(app => ({
        ...app, published: Boolean(app.published), path: "/apps/" + app.id + "/",
      })),
    });
  }
  check(req.method === "POST", 405, "Use POST for this action.");
  if (action === "app") {
    const { id, published, revision, updated } = body;
    check(
      typeof id === "string" && id.length <= 100 &&
        typeof published === "boolean" &&
        Number.isSafeInteger(revision) && Number.isSafeInteger(updated),
      400, "Choose an app and its current deployment.",
    );
    // Only an actual deployment has a row. Never copy draft files or create
    // a deployment here, even when the project has a newer saved revision.
    const result = await db.run(
      "UPDATE deployments SET published=?,updated=MAX(updated+1,?) WHERE id=? AND published=? AND revision=? AND updated=?" + ownProjects,
      Number(published), now(), id, Number(!published), revision, updated, u.id,
    );
    check(result.meta.changes === 1, 409, "This deployment changed or is unavailable. Refresh the list and try again.");
    return json({ published });
  }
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
  if (action === "shutdown") {
    check(canShutdown, 403, "Studio shutdown is unavailable on this host.");
    check(body.confirm === true, 400, "Confirm before turning off Studio.");
    await env.requestShutdown();
    return json({ stopping: true }, 202);
  }
  if (action === "pause") {
    check(canPause, 403, "Studio shutdown is unavailable on this host.");
    check(req.headers.get("origin") === new URL(req.url).origin, 403, "Open this action from your workspace.");
    check(body.confirm === true, 400, "Confirm before turning off Studio.");
    await env.pauseStudio(session);
    return json({ paused: true });
  }
  check(
    operator,
    403,
    "Unlock host controls to manage the whole installation.",
  );
  if (action === "lock") {
    controls.lock(session);
    return json({ ok: true });
  }
  if (action === "updates/automatic") {
    check(typeof env.studioUpdater?.setAutomatic === "function" && typeof env.requestUpdate === "function",
      409, "Updates are unavailable on this host.");
    check(typeof body.enabled === "boolean", 400, "Choose whether to enable automatic updates.");
    return json(await env.studioUpdater.setAutomatic(body.enabled));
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
  check(false, 404, "Page unavailable.");
}
