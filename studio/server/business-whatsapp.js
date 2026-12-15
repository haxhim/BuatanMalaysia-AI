import {
  check,
  digest,
  fail,
  id,
  json,
  now,
  protect,
  rate,
  requireAccount,
  string,
  token,
} from "./core.js";
import { boundedBytes } from "./binary-body.js";
import { personalWorkspace } from "./connections.js";

const day = 24 * 60 * 60 * 1000;
const encode = new TextEncoder();
const invalid = "Invalid WhatsApp webhook.";
const changed = "This inbox changed. Refresh and try again.";
const uncertain =
  "Delivery could not be confirmed. Check WhatsApp before replying again.";
const rejected =
  "WhatsApp rejected the reply. Check the number, token and messaging window.";
const seal = (env, data) => protect(env.STUDIO_SECRET, JSON.stringify(data));
const open = async (env, data) =>
  JSON.parse(await protect(env.STUDIO_SECRET, data, true));

async function verifySignature(req, bytes, secret) {
  const match = /^sha256=([0-9a-f]{64})$/i.exec(
    req.headers.get("x-hub-signature-256"),
  );
  if (!match) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encode.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(match[1].match(/../g), (x) => parseInt(x, 16)),
    bytes,
  );
}

// Only this endpoint needs a public HTTPS reverse proxy. There is no Studio
// session on the inbound path. Only a new signed event can enter a previously
// enabled local owner session. The stored inbound message fixes its recipient.
export async function businessHook(hook, req, db, env) {
  check(
    !env.HOSTED && env.installationControl && /^[0-9a-f-]{36}$/.test(hook),
    404,
    invalid,
  );
  const row = await db.one(
    "SELECT c.* FROM business_channels c JOIN user_integrations i ON i.id=c.integration WHERE c.hook=? AND i.enabled=1 AND i.module_id='buma-business' AND json_extract(i.manifest,'$.workspace')='business'",
    hook,
  );
  check(row, 404, invalid);
  if (req.method === "GET") {
    const query = new URL(req.url).searchParams;
    const challenge = query.get("hub.challenge");
    check(
      query.get("hub.mode") === "subscribe" &&
        /^\d{1,100}$/.test(challenge) &&
        (await digest(query.get("hub.verify_token") || "")) === row.verify,
      403,
      invalid,
    );
    await db.run("UPDATE business_channels SET confirmed=1 WHERE hook=?", hook);
    return new Response(challenge, {
      headers: { "content-type": "text/plain", "cache-control": "no-store" },
    });
  }
  check(req.method === "POST" && row.confirmed, 403, invalid);
  const bytes = await boundedBytes(req, 450000, invalid, invalid);
  const config = await open(env, row.secret);
  check(await verifySignature(req, bytes, config.appSecret), 403, invalid);
  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    fail(400, invalid);
  }
  check(
    data?.object === "whatsapp_business_account" && Array.isArray(data.entry),
    400,
    invalid,
  );
  const writes = [], incoming=[];
  for (const entry of data.entry) {
    if (!Array.isArray(entry?.changes)) continue;
    for (const { field, value } of entry.changes) {
      if (
        field !== "messages" ||
        value?.metadata?.phone_number_id !== config.phone ||
        !Array.isArray(value.messages)
      )
        continue;
      for (const m of value.messages) {
        const received = Number(m?.timestamp) * 1000;
        if (
          m?.type !== "text" ||
          typeof m.text?.body !== "string" ||
          !m.text.body.trim() ||
          typeof m.id !== "string" ||
          !m.id ||
          m.id.length > 512 ||
          typeof m.from !== "string" ||
          !/^\d{6,16}$/.test(m.from) ||
          !Number.isSafeInteger(received) ||
          received > now() + 60000 ||
          received <= now() - day
        )
          continue;
        const message = {
          from: m.from,
          text: m.text.body.slice(0, 4096),
          wamid: m.id,
        };
        const id=await digest(m.id);
        incoming.push({...message,id,received});
        writes.push([
          "INSERT OR IGNORE INTO business_messages(integration,id,received,secret) SELECT integration,?,?,? FROM business_channels WHERE hook=?",
          id,
          received,
          await seal(env, message),
          hook,
        ]);
      }
    }
  }
  if (writes.length) {
    writes.push([
      "DELETE FROM business_messages WHERE integration=? AND id NOT IN (SELECT id FROM business_messages WHERE integration=? ORDER BY received DESC,rowid DESC LIMIT 200)",
      row.integration,
      row.integration,
    ]);
    const saved=await db.batch(writes);
    incoming.forEach((item,i)=>{
      if(!saved[i].meta.changes)return;
      const current = () => db.one("SELECT 1 FROM business_messages m JOIN business_channels c ON m.integration=c.integration WHERE c.hook=? AND c.revision=? AND m.id=? AND m.status='new'",row.hook,row.revision,item.id);
      env.automation?.receive(row.integration,"meta",{
        account:row.hook,profile:config.profile,item,current,
        markManual:()=>db.run("UPDATE business_messages SET status='manual' WHERE integration=? AND id=? AND status='new'",row.integration,item.id),
        async send(text,signal) {
          const owner=await db.one("SELECT owner FROM user_integrations WHERE id=?",row.integration);
          check(owner && !signal.aborted,409,changed);
          return reply({db,env,u:{id:owner.owner}},row,{id:item.id,text},signal);
        }
      });
    });
  }
  return json({ ok: true });
}

async function inbox(db, env, row) {
  if (!row) return json({ channel: null, messages: [] });
  const { phone, profile } = await open(env, row.secret);
  const rows = await db.all(
    "SELECT id,received,secret,status,reply,auto FROM business_messages WHERE integration=? ORDER BY received DESC,rowid DESC LIMIT 200",
    row.integration,
  );
  const messages = await Promise.all(
    rows.map(async ({ secret, reply, ...message }) => {
      const { from, text } = await open(env, secret);
      return {
        ...message,
        auto:!!message.auto,
        from,
        text,
        expired: now() >= message.received + day,
        reply: reply && (await open(env, reply)),
      };
    }),
  );
  return json({
    channel: {
      phone,
      profile,
      confirmed: !!row.confirmed,
      revision: row.revision,
      callback: "/api/business-hook/" + row.hook,
    },
    messages,
  });
}

async function reply(ctx, row, b, signal) {
  const { db, env } = ctx;
  const key = row.integration;
  const text = string(b.text, "reply", 4096);
  const mid = string(b.id, "message", 64);
  const m = await db.one(
    "SELECT * FROM business_messages WHERE integration=? AND id=?",
    key,
    mid,
  );
  check(m && row.confirmed && (m.status === "new" || (!signal && m.status === "manual")), 409, changed);
  check(m.received > now() - day, 409, "The 24-hour reply window has closed.");
  const { from, wamid } = await open(env, m.secret);
  const { phone, access } = await open(env, row.secret);
  // Claim exactly once before contacting Meta. Timeouts are ambiguous, so
  // only a definite rejection can make this message eligible for retry.
  const claimed = await db.run(
    "UPDATE business_messages SET status='sending',reply=?,auto=? WHERE integration=? AND id=? AND status=? AND received>? AND EXISTS (SELECT 1 FROM business_channels c JOIN user_integrations i ON c.integration=i.id WHERE c.hook=? AND c.revision=? AND i.enabled=1 AND i.owner=?)",
    await seal(env, text),
    signal?1:0,
    key,
    mid,
    m.status,
    now() - day,
    row.hook,
    row.revision,
    ctx.u.id,
  );
  check(claimed.meta.changes, 409, changed);
  let status = "unknown";
  try {
    const result = await fetch(
      "https://graph.facebook.com/v27.0/" + phone + "/messages",
      {
        method: "POST",
        redirect: "error",
        signal: signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),
        headers: {
          "content-type": "application/json",
          authorization: "Bearer " + access,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: from,
          context: { message_id: wamid },
          type: "text",
          text: { preview_url: false, body: text },
        }),
      },
    );
    if (result.ok && (await result.json())?.messages?.[0]?.id)
      status = "accepted";
    else if (
      result.status >= 400 &&
      result.status < 500 &&
      result.status !== 408
    )
      status = "new";
  } catch {
    /* Never log a provider response, access token or customer message. */
  }
  await db.run(
    "UPDATE business_messages SET status=?,reply=CASE WHEN ?='new' THEN NULL ELSE reply END WHERE integration=? AND id=? AND status='sending'",
    status,
    status,
    key,
    mid,
  );
  check(status === "accepted", 502, status === "new" ? rejected : uncertain);
  return json({ status });
}

export async function channelAction(key, action, b, ctx) {
  const { req, db, env, u } = ctx;
  requireAccount(u);
  check(
    personalWorkspace(u) &&
      !env.HOSTED &&
      env.installationControl?.localRequest(req, env.CLIENT_IP),
    403,
    "Open the local Studio on this device to manage WhatsApp.",
  );
  const row = await db.one(
    "SELECT * FROM business_channels WHERE integration=?",
    key,
  );
  if (action === "inbox" && req.method === "GET") return inbox(db, env, row);
  await rate(db, "whatsapp:" + u.id, 30, 60000);
  if (action === "inbox" && req.method === "POST") {
    check(!row, 409, changed);
    const phone = string(b.phone, "phone number ID", 32);
    const access = string(b.access, "access token", 4096, 10);
    const appSecret = string(b.appSecret, "app secret", 256, 12);
    const profile = string(b.profile, "business profile", 3000, 0);
    check(
      /^\d{5,32}$/.test(phone) && !/\s/.test(access + appSecret),
      400,
      "Check the WhatsApp credentials.",
    );
    const verify = token();
    const saved = await db.run(
      "INSERT OR IGNORE INTO business_channels(integration,hook,verify,secret) VALUES(?,?,?,?)",
      key,
      id(),
      await digest(verify),
      await seal(env, { phone, access, appSecret, profile }),
    );
    check(saved.meta.changes, 409, changed);
    return json({ verify }, 201);
  }
  check(
    row &&
      row.revision === b.revision &&
      b.callback === "/api/business-hook/" + row.hook,
    409,
    changed,
  );
  if (action === "reply" && req.method === "POST") return reply(ctx, row, b);
  check(action === "inbox", 404, "Invalid request.");
  let updated;
  if (req.method === "DELETE") {
    env.automation?.stop(key,"meta");
    updated = await db.run(
      "DELETE FROM business_channels WHERE hook=? AND revision=?",
      row.hook,
      row.revision,
    );
  } else if (req.method === "PUT") {
    const config = await open(env, row.secret);
    config.profile = string(b.profile, "business profile", 3000, 0);
    if (b.access) {
      config.access = string(b.access, "access token", 4096, 10);
      check(!/\s/.test(config.access), 400, "Check the WhatsApp credentials.");
    }
    updated = await db.run(
      "UPDATE business_channels SET secret=?, revision=revision+1 WHERE hook=? AND revision=?",
      await seal(env, config),
      row.hook,
      row.revision,
    );
  }
  check(updated?.meta.changes, 409, changed);
  return json({ ok: true });
}
