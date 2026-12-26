import { dbOps, now } from "./core.js";
import { pauseWorkflow } from "./automation.js";
import { automationConnection } from "./automation-ai.js";
import {
  checkProject,
  executeWorkflow,
  readWorkflow,
  triggerOf,
  usesAI,
} from "./automation-run.js";

const binding = (row) => ({
  connectionId: row.connection,
  connectionRevision: row.connection_revision,
  model: row.model,
});
const interval = 5000;

// Only the local host constructs a scheduler. API keys stay in the regular
// connection store. Consent lives in memory and ends with this Studio session.
export function createWorkflowScheduler(env) {
  const db = dbOps(env.DB),
    grants = new Map();
  let pending,
    closed = false;
  function forget(key, revision) {
    const g = grants.get(key);
    if (g && g.revision <= revision) {
      grants.delete(key);
      g.controller.abort();
    }
  }
  function approve(key, revision, owner, session, studioSignal) {
    if (
      closed ||
      !session ||
      studioSignal?.aborted ||
      grants.get(key)?.revision > revision
    )
      return;
    forget(key, revision);
    const controller = new AbortController();
    const signal = studioSignal
      ? AbortSignal.any([studioSignal, controller.signal])
      : controller.signal;
    const grant = { revision, owner, session, controller, signal };
    grants.set(key, grant);
    signal.addEventListener(
      "abort",
      () => {
        if (grants.get(key) === grant) grants.delete(key);
      },
      { once: true },
    );
  }
  async function pause(row) {
    forget(row.id, row.revision);
    try {
      await pauseWorkflow({ env, db }, row);
    } catch (error) {
      if (error.status !== 409) throw error;
    }
  }
  function context(row, signal) {
    const g = grants.get(row.id);
    const approved = g && g.owner === row.owner && g.revision === row.revision;
    return {
      db,
      env,
      u: { id: row.owner, institution: row.institution },
      language: row.language,
      automatic: true,
      session: approved ? g.session : null,
      signal: AbortSignal.any(
        [signal, approved ? g.signal : null].filter(Boolean),
      ),
    };
  }
  // Revoke stale grants even if the next scheduled call is weeks away.
  async function review(owner) {
    const rows = await db.all(
      `SELECT w.id,w.owner,w.revision,w.connection,w.connection_revision,w.model,u.institution
      FROM automation_workflows w JOIN users u ON w.owner=u.id
      WHERE w.enabled=1 AND w.connection IS NOT NULL` +
        (owner ? " AND w.owner=?" : ""),
      ...(owner ? [owner] : []),
    );
    const approved = new Set();
    for (const row of rows) {
      const ctx = context(row);
      try {
        if (!ctx.session) await pause(row);
        else {
          await automationConnection(ctx, binding(row));
          approved.add(row.id);
        }
      } catch (error) {
        if (!error.status) throw error;
        await pause(row);
      }
    }
    // Guest transfers and deletions can also remove an active binding.
    for (const [key, g] of grants)
      if (
        (!owner || g.owner === owner) &&
        !approved.has(key) &&
        !(await db.one(
          "SELECT 1 FROM automation_workflows WHERE id=? AND owner=? AND enabled=1 AND revision=?",
          key,
          g.owner,
          g.revision,
        ))
      )
        forget(key, g.revision);
  }

  async function dispatch(row, signal) {
    const ctx = context(row, signal);
    if (row.disabled || (row.connection && !ctx.session)) return pause(row);
    const flow = readWorkflow(row, { runnable: true });
    const trigger = triggerOf(flow);
    if (trigger.type === "manual" || usesAI(flow) !== !!row.connection)
      return pause(row);
    await checkProject(ctx, flow);
    const schedule = trigger.type === "schedule";
    for (let count = 0; count < 5 && !ctx.signal.aborted && !closed; count++) {
      const at = now();
      const advance = {
        previousTime: row.cursor_time,
        previousRow: row.cursor_row,
        due: row.due,
        time: null,
        row: null,
        next: at + interval,
      };
      let event;
      if (schedule) {
        // Coalesce missed intervals after downtime. Never issue a burst of AI calls.
        event = { input: new Date(at).toISOString(), created: at };
        advance.next = at + trigger.config.minutes * 60000;
      } else {
        // Neither email nor address, line items or payment metadata are read.
        const order = trigger.type === "order";
        const source = order
          ? "total FROM app_orders"
          : "message,topic FROM app_enquiries";
        event = await db.one(
          `SELECT rowid AS seq,created,name,${source} WHERE project=? AND stage='live'
          AND (created,rowid)>(?,?) ORDER BY created,rowid LIMIT 1`,
          trigger.config.projectId,
          row.cursor_time,
          row.cursor_row,
        );
        if (!event) {
          await db.run(
            `UPDATE automation_workflows SET due=? WHERE id=? AND owner=? AND enabled=1 AND revision=?
            AND due=? AND cursor_time=? AND cursor_row=?`,
            at + interval,
            row.id,
            row.owner,
            row.revision,
            row.due,
            row.cursor_time,
            row.cursor_row,
          );
          return;
        }
        event.input = order
          ? (event.total / 100).toFixed(2)
          : event.message.slice(0, 4000);
        advance.time = event.created;
        advance.row = event.seq;
      }
      if (ctx.signal.aborted || closed) return;
      const run = await executeWorkflow(
        ctx,
        flow,
        event,
        binding(row),
        advance,
      );
      if (!run) return;
      if (run.status !== "success") return pause(row);
      if (schedule) return;
      Object.assign(row, {
        due: advance.next,
        cursor_time: advance.time,
        cursor_row: advance.row,
      });
    }
  }
  async function scan(signal) {
    await review();
    if (closed || signal.aborted) return;
    const rows = await db.all(
      `SELECT w.*,u.disabled,u.institution FROM automation_workflows w JOIN users u ON w.owner=u.id
      WHERE w.enabled=1 AND w.due<=? ORDER BY w.due,w.id LIMIT 24`,
      now(),
    );
    // Keep concurrency small regardless of how many workflows are active.
    async function consume() {
      while (rows.length && !closed && !signal.aborted) {
        const row = rows.shift();
        try {
          await dispatch(row, signal);
        } catch (error) {
          if (error.status === 429) {
            // Leave the event unclaimed for the next rate window.
            await db.run(
              "UPDATE automation_workflows SET due=? WHERE id=? AND revision=? AND due=?",
              now() + 60000,
              row.id,
              row.revision,
              row.due,
            );
          } else if (error.status || error instanceof SyntaxError)
            await pause(row);
          else throw error;
        }
      }
    }
    await Promise.all([consume(), consume()]);
  }
  const lifetime = new AbortController();
  function tick(signal) {
    if (closed) return;
    if (!pending)
      pending = scan(
        AbortSignal.any([lifetime.signal, signal].filter(Boolean)),
      ).finally(() => {
        pending = null;
      });
    return pending;
  }
  async function close() {
    closed = true;
    lifetime.abort();
    for (const [key, g] of grants) forget(key, g.revision);
    await pending;
  }
  return { tick, review, approve, forget, close };
}
