import { check, json, now, protect, rate } from "./core.js";
import { identify } from "./auth.js";
import { ownedConnection, personalWorkspace, saveConnection } from "./connections.js";
import { authorization, renew, requireGrant, revoke, signedOut } from "./chatgpt-auth.mjs";
import { chatGPTModels, chatGPTSettings, resource, signInAgain } from "./chatgpt-inference.mjs";

const changed = "This connection changed in another tab. Reopen it and try again.";
const read = async (env, secret) => JSON.parse(await protect(env.STUDIO_SECRET, secret, true));
const seal = (ctx, account) => protect(ctx.env.STUDIO_SECRET, JSON.stringify(account));

async function registration(ctx, cid, revision) {
  const row = await ownedConnection(ctx.db, ctx.u.id, cid);
  check(row.kind === "chatgpt" && row.revision === revision, 409, changed);
  return { row, account: await read(ctx.env, row.secret) };
}

async function finish(ctx, result) {
  const { account, cid, revision } = result;
  const saved = cid && (await registration(ctx, cid, revision));
  let model = saved?.row.model || "";
  let notice;
  if (!account.disabled) {
    try {
      const catalog = await chatGPTModels(account.access);
      const selected = catalog.find((m) => m.id === model) || catalog[0];
      model = selected.id;
      account.modelName = selected.name;
    } catch (error) {
      // Keep the issued registration even when model discovery is offline.
      model = "";
      notice = error.status ? error.message : "Could not load ChatGPT models. Try again.";
    }
  }
  const current = await identify(ctx.db, ctx.req, ctx.env);
  check(current?.id === ctx.u.id && personalWorkspace(current), 403, changed);
  const select = !account.disabled && !!model;
  const welcome = select && !saved?.account.welcomed;
  account.welcomed = saved?.account.welcomed || welcome;
  const connectionId = await saveConnection(ctx, {
    cid,
    revision,
    kind: "chatgpt",
    endpoint: resource,
    model,
    select,
    secret: await seal(ctx, account),
  });
  return json({ id: connectionId, welcome, disabled: account.disabled, notice });
}

export function createChatGPT(folder) {
  const auth = authorization(folder);
  const locks = new Map();
  // The local Studio process owns this host. Serialize rotating refresh tokens,
  // model edits and sign-outs. Always re-read the row once the lock is acquired.
  async function locked(cid, fn) {
    const previous = locks.get(cid) || Promise.resolve();
    const task = previous.catch(() => {}).then(fn);
    locks.set(cid, task);
    try {
      return await task;
    } finally {
      if (locks.get(cid) === task) locks.delete(cid);
    }
  }

  async function active(ctx, saved) {
    const { row, account } = await registration(ctx, saved.id, saved.revision);
    requireGrant(account);
    if (account.expires > now() + 60000) return account;
    const next = await renew(account);
    if (next.signedOut || next.disabled) {
      await saveConnection(ctx, {
        cid: row.id,
        revision: row.revision,
        model: row.model,
        secret: await seal(ctx, next),
        failure: next.signedOut
          ? signInAgain
          : "Enable ChatGPT plan usage in AI connections or choose another connection.",
      });
      requireGrant(next);
    }
    // Rotation alone must not invalidate a queued project run.
    const updated = await ctx.db.run(
      "UPDATE ai_connections SET secret=? WHERE id=? AND owner=? AND revision=? AND secret=?",
      await seal(ctx, next),
      row.id,
      ctx.u.id,
      row.revision,
      row.secret,
    );
    check(updated.meta.changes, 409, changed);
    return next;
  }

  return {
    async route(ctx, action, body) {
      if (ctx.req.method === "GET" && ["authorize", "callback"].includes(action))
        return auth(ctx, action, new URL(ctx.req.url).searchParams.get("state"));
      check(
        ctx.req.method === "POST" && ["start", "finish", "cancel"].includes(action),
        404,
        "AI connection action unavailable.",
      );
      let saved;
      if (action === "start") {
        await rate(ctx.db, "chatgpt-login:" + ctx.u.id, 15, 600000);
        if (body.id) {
          const { row, account } = await registration(ctx, body.id, body.revision);
          saved = { ...account, cid: row.id, revision: row.revision };
        } else {
          const { n } = await ctx.db.one(
            "SELECT COUNT(*) AS n FROM ai_connections WHERE owner=?",
            ctx.u.id,
          );
          check(n < 24, 409, "Remove an unused connection before adding another.");
        }
      }
      const result = await auth(ctx, action, body.state, saved);
      if (!result.account) return json(result);
      return locked(result.cid || ctx.u.id, () => finish(ctx, result));
    },

    async summary(env, secret) {
      const account = await read(env, secret);
      return {
        email: account.email,
        modelName: account.modelName,
        status: account.signedOut ? "signedOut" : account.disabled ? "disabled" : "linked",
      };
    },

    async validate(ctx, row) {
      requireGrant(await read(ctx.env, row.secret));
      check(row.model, 409, "Choose a ChatGPT model in AI connections.");
    },

    settings(ctx, row) {
      return locked(row.id, async () => {
        const account = await active(ctx, row);
        check(row.model, 409, "Choose a ChatGPT model in AI connections.");
        return chatGPTSettings(account.access, row.model);
      });
    },

    models(ctx, row) {
      return locked(row.id, async () => chatGPTModels((await active(ctx, row)).access));
    },

    chooseModel(ctx, row, body) {
      return locked(row.id, async () => {
        check(body.revision === row.revision, 409, changed);
        const account = await active(ctx, row);
        const models = await chatGPTModels(account.access);
        const selected = models.find((m) => m.id === body.model);
        check(selected, 400, "Choose a model available to this ChatGPT account.");
        account.modelName = selected.name;
        await saveConnection(ctx, {
          cid: row.id,
          revision: row.revision,
          model: selected.id,
          secret: await seal(ctx, account),
          select: !row.model,
        });
      });
    },

    signOut(ctx, row, removing = false) {
      return locked(row.id, async () => {
        let account;
        try {
          ({ account } = await registration(ctx, row.id, row.revision));
        } catch (error) {
          if (removing && error.name === "OperationError") return false;
          throw error;
        }
        await saveConnection(ctx, {
          cid: row.id,
          revision: row.revision,
          model: row.model,
          secret: await seal(ctx, signedOut(account)),
        });
        return revoke(account);
      });
    },
  };
}
