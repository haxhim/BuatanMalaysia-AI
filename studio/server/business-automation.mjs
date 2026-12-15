import { check, digest, json, now } from "./core.js";
import { cookieHash } from "./auth.js";
import {
  ownedConnection,
  personalWorkspace,
  localChatGPT,
} from "./connections.js";
import { businessContext } from "./business-library.js";

const localOnly = "Open the local Studio on this device to manage WhatsApp.";
const changed = "Your AI connection changed. Reload before generating.";
const failed =
  "AI could not reply. Check the conversation and your AI connection.";
const manual =
  /\b(stop|unsubscribe|admin|human|staff|agent|operator|manusia|ejen|staf|berhenti|jangan balas|jangan mesej|opt out)\b/i;
const resume = /^(start|mula|resume|sambung ai)[.! ]*$/i;

// Grants live on this host only. Bind them to the exact installation, login,
// WhatsApp account and AI connection shown when the owner opted in.
export function createAutomation() {
  const grants = new Map();
  function stop(key, channel) {
    const grant = grants.get(key);
    if (!grant || (channel && grant.channel !== channel)) return;
    grants.delete(key);
    grant.controller.abort();
  }
  async function authorized(g) {
    const row = await g.db.one(
      "SELECT 1 FROM sessions s JOIN users u ON u.id=s.user JOIN institutions org ON u.institution=org.id JOIN user_integrations i ON i.owner=u.id JOIN ai_connections c ON c.owner=u.id AND c.id=u.preferred_connection WHERE s.hash=? AND s.expires>? AND u.id=? AND u.disabled=0 AND org.id='personal' AND org.enabled=1 AND i.id=? AND i.enabled=1 AND i.module_id='buma-business' AND json_extract(i.manifest,'$.workspace')='business' AND c.id=? AND c.revision=?",
      g.session,
      now(),
      g.u.id,
      g.key,
      g.connectionId,
      g.revision,
    );
    if (grants.get(g.key) !== g || g.signal.aborted) return false;
    if (!row) stop(g.key);
    return !!row;
  }
  async function action(key, b, { req, db, env, u, language }, generate) {
    check(
      !env.HOSTED &&
        personalWorkspace(u) &&
        env.installationControl?.localRequest(req, env.CLIENT_IP),
      403,
      localOnly,
    );
    check(["GET", "POST"].includes(req.method), 405, "Invalid request.");
    if (req.method === "POST") {
      check(typeof b.enabled === "boolean", 400, "Invalid request.");
      if (!b.enabled) stop(key);
      else {
        const { connectionId, revision, channel } = b;
        check(
          channel === "baileys" || (channel === "meta" && u.role !== "guest"),
          400,
          "Invalid request.",
        );
        const account =
          channel === "baileys"
            ? env.baileys?.account(key, u.id)
            : (
                await db.one(
                  "SELECT hook FROM business_channels WHERE integration=? AND confirmed=1",
                  key,
                )
              )?.hook;
        check(account, 409, "Connect WhatsApp first.");
        check(
          connectionId && u.preferred_connection === connectionId,
          409,
          changed,
        );
        const c = await ownedConnection(db, u.id, connectionId);
        check(c.revision === revision && c.model, 409, changed);
        if (c.kind === "chatgpt") localChatGPT(env);
        const session = await cookieHash(req);
        check(session && !env.studioSignal?.aborted, 403, localOnly);
        const controller = new AbortController();
        const signal = env.studioSignal
          ? AbortSignal.any([controller.signal, env.studioSignal])
          : controller.signal;
        const grant = {
          key,
          account,
          channel,
          connectionId,
          revision,
          db,
          session,
          controller,
          signal,
          generate,
          language,
          u: {
            id: u.id,
            institution: u.institution,
            preferred_connection: connectionId,
          },
          env: {
            STUDIO_SECRET: env.STUDIO_SECRET,
            PROVIDER_ORIGINS: env.PROVIDER_ORIGINS,
            chatGPT: env.chatGPT,
            studioSignal: signal,
          },
          started: Math.floor(now() / 1000) * 1000,
          tail: Promise.resolve(),
          pending: 0,
          paused: new Set(),
        };
        stop(key);
        grants.set(key, grant);
        signal.addEventListener(
          "abort",
          () => {
            if (grants.get(key) === grant) grants.delete(key);
          },
          { once: true },
        );
      }
    }
    const g = grants.get(key);
    if (g && g.u.id === u.id && (await authorized(g)))
      return json({ enabled: true, channel: g.channel, error: g.error });
    return json({ enabled: false, channel: null });
  }

  async function handle(g, event) {
    const { item, send, current, markManual, profile } = event;
    const contact = await digest(
      JSON.stringify([
        g.env.STUDIO_SECRET,
        g.key,
        g.channel,
        g.account,
        item.from,
      ]),
    );
    if (!(await authorized(g)) || !(await current())) return;
    if (resume.test(item.text.trim())) {
      await g.db.run(
        "DELETE FROM business_handoffs WHERE integration=? AND contact=?",
        g.key,
        contact,
      );
      g.paused.delete(item.from);
      return markManual();
    }
    if (manual.test(item.text)) {
      await g.db.run(
        "INSERT OR IGNORE INTO business_handoffs(integration,contact) VALUES(?,?)",
        g.key,
        contact,
      );
      return markManual();
    }
    const paused = () => g.paused.has(item.from) || g.signal.aborted;
    if (
      paused() ||
      (await g.db.one(
        "SELECT 1 FROM business_handoffs WHERE integration=? AND contact=?",
        g.key,
        contact,
      ))
    )
      return markManual();
    const context = await businessContext(g.db, g.key, g.u.id, item.text);
    if (paused() || !(await current())) return markManual();
    const answer = await g.generate(
      {
        connectionId: g.connectionId,
        revision: g.revision,
        task: "whatsapp",
        prompt: JSON.stringify({
          shop: profile,
          ...context,
          customerMessage: item.text,
        }),
      },
      g,
      false,
    );
    const { text } = await answer.json();
    if (paused() || !(await authorized(g)) || !(await current()) || paused())
      return markManual();
    if (!text || text.length > 3900 || /^HANDOFF\b/i.test(text))
      return markManual();
    const footer =
      g.language === "ms"
        ? "Pembantu AI · ADMIN untuk staf · STOP untuk berhenti"
        : "AI assistant · ADMIN for staff · STOP to opt out";
    await send(text + "\n\n" + footer, g.signal);
    g.error = undefined;
  }

  // Feed only freshly accepted events, never inbox history or browser polls.
  // Queue independently of the socket's key-store lock. A stop command takes
  // effect immediately even while the previous answer is being generated.
  function receive(key, channel, event) {
    const g = grants.get(key);
    if (
      !g ||
      g.channel !== channel ||
      g.account !== event.account ||
      g.signal.aborted ||
      event.item.received < g.started ||
      event.item.received <= now() - 86400000
    )
      return;
    const handoff = manual.test(event.item.text);
    if (handoff) g.paused.add(event.item.from);
    if (g.pending >= 30 && !handoff) {
      g.error = failed;
      void Promise.resolve(event.markManual()).catch(() => {});
      return;
    }
    g.pending++;
    g.tail = g.tail
      .then(() => handle(g, event))
      .catch(async () => {
        g.error = failed;
        await event.markManual();
      })
      .catch(() => {})
      .finally(() => {
        g.pending--;
      });
    return g.tail;
  }
  return { action, receive, stop };
}
