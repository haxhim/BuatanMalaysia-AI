import { evaluateSteps } from "./automation-steps.js";
import { triggerTypes, validateWorkflow } from "../shared/automation.js";
import { check, id, now, rate } from "./core.js";
import { automationConnection, automationText } from "./automation-ai.js";

export const stale = "This workflow changed. Reload before continuing.";
export const interrupted =
  "The workflow was interrupted. Review it before running again.";
export const triggerOf = (flow) =>
  flow.nodes.find((n) => triggerTypes.includes(n.type));
export const usesAI = (flow) => flow.nodes.some((n) => n.type === "ai");
export function readWorkflow(row, options) {
  const { id, revision, enabled, updated, name, nodes, edges } = row;
  return {
    id,
    revision,
    enabled: !!enabled,
    updated,
    ...validateWorkflow(
      { name, nodes: JSON.parse(nodes), edges: JSON.parse(edges) },
      options,
    ),
  };
}
export function readRun(row) {
  return {
    ...row,
    steps: JSON.parse(row.steps),
    inbox: !!row.inbox,
    automatic: !!row.automatic,
  };
}

export async function checkProject({ db, u }, flow) {
  const pid = triggerOf(flow).config.projectId;
  if (pid)
    check(
      await db.one(
        "SELECT 1 FROM projects WHERE id=? AND owner=? AND assignment IS NULL",
        pid,
        u.id,
      ),
      404,
      "Project unavailable. Return to Projects.",
    );
}

export async function reapRuns(db, owner) {
  await db.run(
    `UPDATE automation_runs SET status='failed',error=? WHERE status='running'
    AND created<? AND workflow IN (SELECT id FROM automation_workflows WHERE owner=?)`,
    interrupted,
    now() - 180000,
    owner,
  );
}

// The event cursor and running row are a single compare-and-set. A missed
// response or process crash cannot submit an already claimed event again.
async function claim(ctx, flow, trigger, advance) {
  const { db, u, automatic } = ctx;
  const runId = id(),
    created = now();
  const fields = [
    runId,
    flow.id,
    flow.revision,
    trigger.type,
    automatic ? 1 : 0,
    created,
  ];
  const insert = `INSERT OR IGNORE INTO automation_runs(id,workflow,revision,trigger,automatic,status,created)
    SELECT ?,?,?,?,?,'running',? WHERE `;
  const guard = `id=? AND owner=? AND revision=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND disabled=0)
    AND (? IS NULL OR EXISTS(SELECT 1 FROM projects WHERE id=? AND owner=? AND assignment IS NULL))
    AND NOT EXISTS(SELECT 1 FROM automation_runs WHERE workflow=? AND status='running')`;
  const pid = trigger.config.projectId || null;
  const params = [flow.id, u.id, flow.revision, u.id, pid, pid, u.id, flow.id];
  if (automatic) {
    const [updated, inserted] = await db.batch([
      [
        `UPDATE automation_workflows SET due=?,cursor_time=?,cursor_row=?
        WHERE enabled=1 AND due=? AND cursor_time IS ? AND cursor_row IS ? AND ` +
          guard,
        advance.next,
        advance.time,
        advance.row,
        advance.due,
        advance.previousTime,
        advance.previousRow,
        ...params,
      ],
      [insert + "changes()=1", ...fields],
    ]);
    if (!updated.meta.changes || !inserted.meta.changes) return null;
  } else {
    const result = await db.run(
      insert + "EXISTS(SELECT 1 FROM automation_workflows WHERE " + guard + ")",
      ...fields,
      ...params,
    );
    check(
      result.meta.changes,
      409,
      "This workflow is already running or has changed. Reload and try again.",
    );
  }
  return {
    id: runId,
    workflow: flow.id,
    revision: flow.revision,
    trigger: trigger.type,
    automatic: !!automatic,
    created,
    status: "running",
    steps: [],
    inbox: false,
    title: "",
    output: "",
    error: "",
  };
}

export async function executeWorkflow(ctx, flow, event, binding, advance) {
  const { db, u, automatic } = ctx;
  const trigger = triggerOf(flow);
  await checkProject(ctx, flow);
  if (usesAI(flow)) {
    const connection = await automationConnection(ctx, binding);
    binding = {
      connectionId: connection.id,
      connectionRevision: connection.revision,
      model: connection.model,
    };
  }
  await reapRuns(db, u.id);
  await rate(
    db,
    (automatic ? "automation-auto:" : "automation-run:") + u.id,
    30,
    60000,
  );
  const run = await claim(ctx, flow, trigger, advance);
  if (!run) return;
  const signal = AbortSignal.any(
    [ctx.env.studioSignal, ctx.signal, AbortSignal.timeout(120000)].filter(
      Boolean,
    ),
  );
  const checkActive = async () => {
    check(
      !signal.aborted &&
        (await db.one(
          `SELECT 1 FROM automation_workflows w
      JOIN users u ON u.id=w.owner AND u.disabled=0 JOIN automation_runs r ON r.workflow=w.id
      WHERE w.id=? AND w.revision=? AND w.owner=? AND (w.enabled=1 OR ?=0) AND r.id=? AND r.status='running'`,
          flow.id,
          flow.revision,
          u.id,
          automatic ? 1 : 0,
          run.id,
        )),
      409,
      interrupted,
    );
    await checkProject(ctx, flow);
    check(!signal.aborted, 409, interrupted);
  };
  try {
    await evaluateSteps(flow, trigger, run, event, checkActive, (prompt) =>
      automationText({ ...ctx, signal, checkActive }, binding, prompt),
    );
  } catch (error) {
    run.status =
      signal.aborted || error.message === interrupted ? "skipped" : "failed";
    run.error = error.status && !signal.aborted ? error.message : interrupted;
    run.inbox = false;
    run.title = "";
    const step = run.steps.at(-1);
    if (step?.status === "running")
      Object.assign(step, { status: run.status, error: run.error });
  }
  const [saved] = await db.batch([
    [
      `UPDATE automation_runs SET status=?,error=?,steps=?,output=?,inbox=?,title=?
      WHERE id=? AND status='running' AND EXISTS(SELECT 1 FROM automation_workflows WHERE id=? AND owner=? AND revision=?)`,
      run.status,
      run.error,
      JSON.stringify(run.steps),
      run.output,
      +run.inbox,
      run.title,
      run.id,
      flow.id,
      u.id,
      flow.revision,
    ],
    [
      `DELETE FROM automation_runs WHERE id IN (SELECT r.id FROM automation_runs r JOIN automation_workflows w ON r.workflow=w.id
      WHERE w.owner=? AND r.status!='running' ORDER BY r.created DESC,r.rowid DESC LIMIT -1 OFFSET 50)`,
      u.id,
    ],
  ]);
  check(saved.meta.changes, 409, stale);
  return run;
}
