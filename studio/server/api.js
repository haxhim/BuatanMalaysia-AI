import { TEMPLATES, templatesFor } from "../shared/templates.js";
import {
  check,
  dbOps,
  json,
  id,
  now,
  string,
  owned,
  safeFiles,
  PUBLIC_PROJECT,
  allowedModes,
} from "./core.js";
import { identify, publicUser, authRoute, cookieHash } from "./auth.js";
import { automationRoute } from "./automation.js";
import { adminRoute } from "./admin.js";
import { systemSettings } from "./system-settings.js";
import { businessHook } from "./business-whatsapp.js";
import { leadForm } from "./business-forms.js";
import { modelList } from "./providers.js";
import {
  listConnections,
  connectionsRoute,
  personalWorkspace,
} from "./connections.js";
import { classroomRoute, assignmentRoute, invitation } from "./classrooms.js";
import { manageDeployment } from "./deployment.js";
import { inspectSource } from "./agent-tools.js";
import { agentRoute, history, cleanRuns } from "./agent.js";
import {
  serveProjectAsset,
  checkMediaEdits,
  uploadProjectImage,
} from "./project-media.js";
import { projectDatabase } from "./project-database.js";
import { projectArchive, starterDatabase } from "./project-archive.js";
import { guardSchemaChange } from "./project-tables.js";
import { templateLibraryRoute } from "./template-library.js";
import {
  enabledIntegrations,
  integrationProject,
  integrationsRoute,
} from "./integrations.js";

async function overview({ db, u, env }) {
  const org = await db.one(
    "SELECT * FROM institutions WHERE id=?",
    u.institution,
  );
  if (u.role === "guest") {
    const replacements = {
      club: "membership",
      quiz: "corporate",
      planner: "shop",
    };
    for (const old of await db.all(
      "SELECT id,template FROM projects WHERE owner=? AND sample=1 AND revision=1 AND template IN ('club','quiz','planner') AND NOT EXISTS (SELECT 1 FROM runs WHERE project=projects.id) AND NOT EXISTS(SELECT 1 FROM deployments WHERE project=projects.id)",
      u.id,
    )) {
      const key = replacements[old.template],
        starter = TEMPLATES[key];
      await db.run(
        "UPDATE projects SET template=?,name=?,description=?,files=? WHERE id=? AND sample=1 AND revision=1 AND NOT EXISTS(SELECT 1 FROM runs WHERE project=projects.id)",
        key,
        starter.name,
        starter.description,
        JSON.stringify(starter.files),
        old.id,
      );
    }
  }
  const [projects, classrooms, assignments, usage, connections, integrations] =
    await Promise.all([
      db.all(
        "SELECT " +
          PUBLIC_PROJECT +
          " FROM projects WHERE owner=? ORDER BY updated DESC,id",
        u.id,
      ),
      db.all(
        "SELECT c.id,c.name,c.description,c.created,m.kind,(SELECT COUNT(*) FROM members m2 WHERE m2.classroom=c.id AND m2.kind='student') AS students FROM classrooms c LEFT JOIN members m ON m.classroom=c.id AND m.user=? WHERE c.institution=? AND (m.user IS NOT NULL OR ?='admin') ORDER BY c.created DESC",
        u.id,
        u.institution,
        u.role,
      ),
      db.all(
        "SELECT a.id,a.classroom,a.title,a.deadline,a.policy,c.name AS classroomName,s.created AS submitted,s.grade FROM assignments a JOIN classrooms c ON c.id=a.classroom LEFT JOIN members m ON m.classroom=c.id AND m.user=? LEFT JOIN submissions s ON s.assignment=a.id AND s.user=? WHERE c.institution=? AND (m.user IS NOT NULL OR ?='admin') ORDER BY a.deadline",
        u.id,
        u.id,
        u.institution,
        u.role,
      ),
      db.one(
        "SELECT COALESCE(SUM(charged),0) AS used FROM runs WHERE user=? AND institution=? AND connection IS NULL",
        u.id,
        u.institution,
      ),
      listConnections(db, u.id, env),
      enabledIntegrations(db, u.id),
    ]);
  return json({
    personalAI: personalWorkspace(u),
    onlineDeployment: !env.HOSTED && typeof env.onlineDeployment === "function",
    mcp: personalWorkspace(u) && !!env.mcp && !env.HOSTED,
    chatGPT: personalWorkspace(u) && !!env.chatGPT && !env.HOSTED,
    baileys: personalWorkspace(u) && !!env.baileys && !env.HOSTED,
    connections,
    integrations,
    preferredConnection: u.preferred_connection,
    user: publicUser(u),
    institution: org.name,
    projects,
    classrooms,
    assignments,
    usage: {
      used: usage.used,
      limit: u.role === "guest" ? 0 : (u.quota ?? org.allowance),
    },
    models: modelList(org, env),
    configured: !!(
      org.secret ||
      (org.id === "personal" &&
        org.provider === (env.AI_BASE_URL || "https://api.openai.com/v1") &&
        env.AI_API_KEY)
    ),
    enabled: !!org.enabled,
    hosted: !!env.HOSTED,
    desktop: true,
  });
}
async function projects(parts, b, ctx) {
  const { db, req, u, language } = ctx,
    [, pid, action, ...rest] = parts,
    m = req.method;
  if (!pid && m === "POST") {
    const integration = Object.hasOwn(b, "integration") ||
      Object.hasOwn(b, "moduleTemplate") || Object.hasOwn(b, "moduleBuilder") ||
      Object.hasOwn(b, "moduleWebsite") || Object.hasOwn(b, "modulePos")
      ? await integrationProject(b, ctx)
      : null;
    const key = integration ? "blank" : b.template || "blank";
    check(Object.hasOwn(TEMPLATES, key), 400, "Choose a supported template.");
    const pid = id();
    const files = JSON.stringify(
      integration?.files ?? templatesFor(language)[key].files,
    );
    // Recheck the installed revision in the write, in case it was disabled or
    // replaced while Studio was generating the project.
    const guard = integration
      ? " AND EXISTS(SELECT 1 FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND digest=?)"
      : "";
    const batch = [
      [
        "INSERT INTO projects(id,owner,name,description,template,files,updated) SELECT ?,?,?,?,?,?,? WHERE (?<>'guest' OR (SELECT COUNT(*) FROM projects WHERE owner=?)<12)" + guard,
        pid,
        u.id,
        string(b.name ?? integration?.name, "project name", 100),
        string(
          b.description ?? integration?.description ?? "",
          "project goal",
          2500,
          0,
        ),
        key,
        files,
        now(),
        u.role,
        u.id,
        ...(integration ? [b.integration, u.id, integration.digest] : []),
      ],
    ];
    if (integration && b.modulePos === true)
      batch.push([
        "INSERT INTO business_counters(project,integration) SELECT id,? FROM projects WHERE id=? AND owner=?",
        b.integration, pid, u.id,
      ]);
    if (b.deploy === true)
      batch.push([
        "INSERT INTO deployments(project,id,files,revision,updated) SELECT id,?,files,1,? FROM projects WHERE id=?",
        id(),
        now(),
        pid,
      ]);
    const [inserted] = await db.batch(batch);
    if (integration && !inserted.meta.changes)
      check(
        await db.one(
          "SELECT 1 FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND digest=?",
          b.integration,
          u.id,
          integration.digest,
        ),
        409,
        "Module unavailable.",
      );
    check(inserted.meta.changes, 409, "Sign in to create more projects.");
    return json({ id: pid }, 201);
  }
  const p = await owned(db, u, pid);
  // Resolve the stored snapshot before any localized sample substitution.
  if (action === "online-deployment" && !rest.length && m === "POST") {
    check(!ctx.env.HOSTED && typeof ctx.env.onlineDeployment === "function",
      403, "Open Studio on this computer to deploy online.");
    return ctx.env.onlineDeployment(p, b, ctx);
  }
  if (action === "database") return projectDatabase(p,rest,b,ctx);
  if (p.sample && Object.hasOwn(TEMPLATES, p.template)) {
    const template = templatesFor(language)[p.template];
    p.name = template.name;
    p.description = template.description;
    p.files = JSON.stringify(template.files);
  }
  if (["deployment", "payments", "payment-check", "runtime"].includes(action))
    return manageDeployment(p, action, b, ctx);
  if (action === "check" && m === "POST") {
    // Work on a bounded draft without sending it to an AI provider or saving it.
    return json(inspectSource(safeFiles(b.files)));
  }
  if (action === "runs") return agentRoute(p, rest, b, ctx);
  if (action === "media-upload" && !rest.length && m === "POST")
    return uploadProjectImage(p, ctx);
  if (action === "media" && m === "GET")
    return serveProjectAsset(
      db,
      JSON.parse(p.files),
      new URL(req.url).searchParams.get("file"),
    );
  if (action === "thumbnail" && m === "GET") {
    const f = JSON.parse(p.files);
    const styles = Object.entries(f)
      .filter(([name]) => name.endsWith(".css"))
      .map(([, source]) => source.replace(/<\/style/gi, "<\\/style"))
      .join("\n");
    const csp =
      "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'";
    return json({
      markup: f["index.html"]
        ? '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
          csp +
          '"><style>' +
          styles +
          "</style>" +
          f["index.html"]
        : null,
    });
  }
  if (!action && m === "GET") {
    await cleanRuns(db, u.id);
    return json({
      project: {
        ...p,
        files: JSON.parse(p.files),
        modes: allowedModes(p.policy),
      },
      runs: await history(db, pid),
    });
  }
  if (
    ["package", "template-export", "export"].includes(action) &&
    m === "GET"
  ) {
    return projectArchive(JSON.parse(p.files), p, ctx, action === "export");
  }
  if (action === "starter-database" && m === "GET")
    return starterDatabase(JSON.parse(p.files), p, ctx);
  if (action === "duplicate" && m === "POST") {
    check(
      !p.assignment,
      403,
      "Use the assignment workspace for assessed work.",
    );
    if (u.role === "guest")
      check(
        (await db.one("SELECT COUNT(*) n FROM projects WHERE owner=?", u.id))
          .n < 12,
        409,
        "Sign in to create more projects.",
      );
    const copy = id();
    await db.run(
      "INSERT INTO projects(id,owner,name,description,template,files,updated) VALUES(?,?,?,?,?,?,?)",
      copy,
      u.id,
      p.name.slice(0, 90) + " (copy)",
      p.description,
      p.template,
      p.files,
      now(),
    );
    return json({ id: copy }, 201);
  }
  if (!action && m === "PATCH") {
    const draft = b.files ? safeFiles(b.files) : null;
    const previous = JSON.parse(p.files);
    if (draft) checkMediaEdits(previous, draft);
    const guard = draft ? await guardSchemaChange({ db, pid, stage: "preview" }, previous, draft) : {sql:"1",args:[]};
    const files = draft ? JSON.stringify(draft) : p.files,
      name = b.name ? string(b.name, "project name", 100) : p.name;
    const r = await db.run(
      "UPDATE projects SET files=?,name=?,revision=revision+1,sample=0,updated=? WHERE id=? AND owner=? AND revision=? AND (" + guard.sql + ")",
      files,
      name,
      now(),
      pid,
      u.id,
      b.revision ?? -1,
      ...guard.args,
    );
    check(
      r.meta.changes,
      409,
      "This project changed in another tab. Copy your edits, then reload the latest version.",
    );
    return json({ revision: p.revision + 1 });
  }
  if (!action && m === "DELETE") {
    check(
      !p.assignment,
      403,
      "Assignment work stays attached to its classroom.",
    );
    await db.batch([
      [
        "UPDATE runs SET prompt='',target=NULL,checkpoint=NULL,attachments='[]',question=NULL,clarifications='[]',changes='{}',message='',events='[]',charged=CASE WHEN state IN ('queued','running','question') THEN 0 ELSE charged END,state=CASE WHEN state IN ('queued','running','question','approval') THEN 'stopped' ELSE state END WHERE project=?",
        pid,
      ],
      ["DELETE FROM projects WHERE id=? AND owner=?", pid, u.id],
    ]);
    return json({ ok: true });
  }
  check(false, 404, "Project action unavailable.");
}
export async function api(req, env) {
  try {
    const url = new URL(req.url),
      parts = url.pathname
        .replace(/^\/api\/?/, "")
        .split("/")
        .filter(Boolean);
    const db = dbOps(env.DB);
    if (parts[0] === "lead-forms" && parts.length === 2)
      return await leadForm(req, db, env, parts[1]);
    if (parts[0] === "business-hook" && parts.length === 2)
      return await businessHook(parts[1], req, db, env);
    let b = {};
    if (!["GET", "HEAD"].includes(req.method)) {
      const importZip =
        req.method === "POST" && parts.join("/") === "templates/import";
      const imageUpload =
        req.method === "POST" &&
        parts.length === 3 &&
        parts[0] === "projects" &&
        parts[2] === "media-upload";
      const origin = req.headers.get("origin");
      check(
        !origin || origin === url.origin,
        403,
        "Open this action from your workspace.",
      );
      check(
        req.headers.get("x-studio-request") === "1" &&
          (imageUpload ||
            req.headers.get("content-type")?.includes(importZip ? "application/zip" : "application/json")),
        415,
        "Use the workspace to submit this action.",
      );
      if (!importZip && !imageUpload) {
        const raw = await req.text();
        check(raw.length <= 420000, 413, "This request is too large.");
        try {
          b = JSON.parse(raw || "{}");
        } catch {
          check(false, 400, "Invalid request data.");
        }
        check(
          b && typeof b === "object" && !Array.isArray(b),
          400,
          "Invalid request.",
        );
      }
    }
    const language =
      (req.headers.get("x-studio-language") || url.searchParams.get("lang")) ===
      "ms"
        ? "ms"
        : "en";
    const u = await identify(db, req, env),
      ctx = { db, req, u, env, language };
    if (parts[0] === "auth") return await authRoute(parts[1], b, ctx);
    if (parts[0] === "invites") return await invitation(parts, b, ctx);
    check(u, 401, "Your session has expired. Sign in again to continue.");
    if (parts[0] === "mcp") {
      check(
        !env.HOSTED && env.mcp && personalWorkspace(u) && b.accountId === u.id &&
          req.method === "POST" && req.headers.get("origin") === url.origin,
        403,
        "MCP is only available in a local personal workspace.",
      );
      check(parts.length === 2 && ["servers", "connect", "call", "disconnect"].includes(parts[1]), 404, "Unavailable.");
      const session = await cookieHash(req);
      check(session, 401, "Your session has expired. Sign in again to continue.");
      const result = await env.mcp.handle(parts[1], b, session, Number(url.port));
      return json(result, result.error ? 400 : 200);
    }
    if (parts[0] === "automation") return await automationRoute(parts,b,ctx);
    if (parts[0] === "system") return await systemSettings(parts, b, ctx);
    if (parts[0] === "overview" && req.method === "GET")
      return await overview(ctx);
    if (parts[0] === "connections")
      return await connectionsRoute(parts, b, ctx);
    if (parts[0] === "integrations")
      return await integrationsRoute(parts, b, ctx);
    if (parts[0] === "projects") return await projects(parts, b, ctx);
    if (parts[0] === "templates")
      return await templateLibraryRoute(parts, b, ctx, projectArchive);
    if (parts[0] === "classrooms") return await classroomRoute(parts, b, ctx);
    if (parts[0] === "assignments") return await assignmentRoute(parts, b, ctx);
    if (parts[0] === "admin") return await adminRoute(parts, b, ctx);
    check(false, 404, "Page unavailable.");
  } catch (e) {
    if (!e.status)
      console.error(
        "Workspace operation failed",
        e.name,
        String(e.message)
          .replace(/VALUES[^\n]*/gi, "[values omitted]")
          .slice(0, 160),
      );
    return json(
      {
        error: e.status
          ? e.message
          : "The server could not complete this operation. Try again.",
      },
      e.status || 500,
    );
  }
}
