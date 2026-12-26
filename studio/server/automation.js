import { validateWorkflow } from "../shared/automation.js";
import { dockerPreset } from "./automation-docker.js";
import { cookieHash } from "./auth.js";
import { check, id, json, now, rate } from "./core.js";
import { automationConnection, designWorkflow } from "./automation-ai.js";
import {
  checkProject,
  executeWorkflow,
  interrupted,
  readRun,
  readWorkflow,
  reapRuns,
  stale,
  triggerOf,
  usesAI,
} from "./automation-run.js";

const unavailable = "Workflow unavailable.";
const localOnly = "Open the local Studio to enable automatic runs.";
const byOwner = "SELECT * FROM automation_workflows WHERE owner=? AND id=?";
const clear =
  "enabled=0,due=NULL,cursor_time=NULL,cursor_row=NULL,connection=NULL,connection_revision=NULL,model=NULL";
const bindings = (flow) => [
  flow.name,
  JSON.stringify(flow.nodes),
  JSON.stringify(flow.edges),
];
const current = (ctx, wid) => ctx.db.one(byOwner, ctx.u.id, wid);

async function overview(ctx, automatic) {
  const { db, u, env } = ctx;
  await reapRuns(db, u.id);
  if (env.workflowScheduler) await env.workflowScheduler.review(u.id);
  const flows = await db.all(
    "SELECT * FROM automation_workflows WHERE owner=? ORDER BY updated DESC,rowid DESC",
    u.id,
  );
  const history = await db.all(
    `SELECT r.* FROM automation_runs r JOIN automation_workflows w ON w.id=r.workflow
    WHERE w.owner=? ORDER BY r.created DESC,r.rowid DESC LIMIT 50`,
    u.id,
  );
  return json({
    workflows: flows.map((row) => readWorkflow(row)),
    runs: history.map(readRun),
    automatic,
  });
}

// Edits, toggles and deletion all require the revision last seen by the owner.
// A run already awaiting a provider cannot publish its result over a new draft.
async function change(ctx, row, sql, args) {
  const where = [row.id, row.owner, row.revision];
  const [result] = await ctx.db.batch([
    [sql + " WHERE id=? AND owner=? AND revision=?", ...args, ...where],
    [
      "UPDATE automation_runs SET status='skipped',error=? WHERE changes()=1 AND workflow=? AND revision=? AND status='running'",
      interrupted,
      row.id,
      row.revision,
    ],
  ]);
  check(result.meta.changes, 409, stale);
  ctx.env.workflowScheduler?.forget(row.id, row.revision);
}

export async function pauseWorkflow(ctx, row) {
  await change(
    ctx,
    row,
    "UPDATE automation_workflows SET " +
      clear +
      ",updated=?,revision=revision+1",
    [now()],
  );
}

// Take the event watermark inside the activation write. Existing live records,
// even those created within the same millisecond, must never be replayed.
async function enable(ctx, row, b, automatic) {
  const flow = readWorkflow(row, { runnable: true });
  const trigger = triggerOf(flow);
  check(trigger.type !== "manual", 400, "Use Run now for a manual workflow.");
  check(automatic, 403, localOnly);
  await checkProject(ctx, flow);
  const c = usesAI(flow)
    ? await automationConnection({ ...ctx, automatic: true }, b)
    : null;
  const at = now(),
    schedule = trigger.type === "schedule";
  let cursor = "cursor_time=NULL,cursor_row=NULL";
  const args = [
    at,
    at + (schedule ? trigger.config.minutes * 60000 : 0),
    c?.id ?? null,
    c?.revision ?? null,
    c?.model ?? null,
    ctx.language,
  ];
  if (!schedule) {
    const table = trigger.type === "enquiry" ? "app_enquiries" : "app_orders";
    const query = ` FROM ${table} WHERE project=? AND stage='live' ORDER BY created DESC,rowid DESC LIMIT 1`;
    cursor = `cursor_time=MAX(?,COALESCE((SELECT created${query}),0)),cursor_row=COALESCE((SELECT rowid${query}),0)`;
    args.push(at, trigger.config.projectId, trigger.config.projectId);
  }
  await change(
    ctx,
    row,
    `UPDATE automation_workflows SET enabled=1,revision=revision+1,updated=?,due=?,
    connection=?,connection_revision=?,model=?,language=?,${cursor}`,
    args,
  );
  if (c)
    ctx.env.workflowScheduler.approve(
      row.id,
      row.revision + 1,
      row.owner,
      ctx.session,
      ctx.env.studioSignal,
    );
}

export async function automationRoute(parts, b, ctx) {
  const [, wid, action] = parts;
  const { req, db, env, u } = ctx;
  const method = req.method;
  const automatic = !!(
    !env.HOSTED &&
    env.workflowScheduler &&
    env.installationControl?.localRequest(req, env.CLIENT_IP)
  );
  check(parts.length <= 3, 404, unavailable);
  if (!wid && method === "GET") return overview(ctx, automatic);
  await rate(db, "automation-write:" + u.id, 100, 60000);
  if (wid === "docker" && !action && method === "POST") {
    return dockerPreset(ctx, b.workflow);
  }
  ctx = { ...ctx, session: env.HOSTED ? null : await cookieHash(req) };
  if (!wid && method === "POST") {
    const flow = validateWorkflow(b);
    await checkProject(ctx, flow);
    const key = id();
    const created = await db.run(
      `INSERT INTO automation_workflows(id,owner,name,nodes,edges,updated)
      SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM automation_workflows WHERE owner=?)<40`,
      key,
      u.id,
      ...bindings(flow),
      now(),
      u.id,
    );
    check(
      created.meta.changes,
      409,
      "Remove an unused workflow before adding another.",
    );
    return json(readWorkflow(await current(ctx, key)), 201);
  }
  if (wid === "design" && !action && method === "POST") {
    const draft = b.workflow == null ? undefined : validateWorkflow(b.workflow);
    if (draft) await checkProject(ctx, draft);
    return json(await designWorkflow(ctx, b, draft));
  }
  const row = wid && (await current(ctx, wid));
  check(row, 404, unavailable);
  check(row.revision === b.revision, 409, stale);
  if (!action && method === "DELETE") {
    await change(ctx, row, "DELETE FROM automation_workflows", []);
    return json({ ok: true });
  }
  if (!action && method === "PATCH") {
    const flow = validateWorkflow(b);
    await checkProject(ctx, flow);
    await change(
      ctx,
      row,
      "UPDATE automation_workflows SET " +
        clear +
        ",name=?,nodes=?,edges=?,updated=?,revision=revision+1",
      [...bindings(flow), now()],
    );
  } else if (action === "toggle" && method === "POST") {
    check(typeof b.enabled === "boolean", 400, "Invalid request.");
    if (b.enabled) await enable(ctx, row, b, automatic);
    else await pauseWorkflow(ctx, row);
  } else if (action === "run" && method === "POST") {
    check(
      typeof b.input === "string" &&
        b.input.length <= 4000 &&
        !b.input.includes("\0"),
      400,
      "Enter up to 4000 characters of sample input.",
    );
    const flow = readWorkflow(row, { runnable: true, sample: true });
    return json(await executeWorkflow(ctx, flow, { input: b.input }, b));
  } else check(false, 404, unavailable);
  const updated = await current(ctx, wid);
  check(updated, 409, stale);
  return json(readWorkflow(updated));
}
