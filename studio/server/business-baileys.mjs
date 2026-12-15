import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { check, fail, id, json, now, protect, rate, string } from "./core.js";
import { personalWorkspace } from "./connections.js";

const changed = "This inbox changed. Refresh and try again.";
const unavailable = "Open the local Studio on this device to manage WhatsApp.";
const failed = "WhatsApp could not connect. Try connecting again.";
const expired = "This QR code expired. Connect again to get a new code.";
const unreadable = "WhatsApp pairing could not be saved or opened. Remove this connection and scan a new QR code.";
const uncertain = "Delivery could not be confirmed. Check WhatsApp before replying again.";
const unlink = "Local pairing removed. Check Linked Devices in WhatsApp and unlink this device if it is still listed.";
const hash = value => createHash("sha256").update(value).digest("hex");
const quiet = {
  level: "silent",
  child() { return this; },
  trace() {}, debug() {}, info() {}, warn() {}, error() {}, fatal() {},
};

// Keep the optional WhatsApp runtime out of Studio startup and the worker.
async function loadDriver() {
  const [lib, { default: qr }] = await Promise.all([
    import("@whiskeysockets/baileys"),
    import("qrcode"),
  ]);
  return { ...lib, encodeQR: value => qr.toDataURL(value, { type: "image/png", width: 320, margin: 4 }) };
}

async function bounded(fn, ms) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(fn),
      new Promise((_, reject) => { timer = setTimeout(() => reject(Error("timeout")), ms); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function initial(key, owner, folder, secret) {
  const scope = JSON.stringify(["studio-whatsapp-v1", key, owner]);
  return {
    key, owner, revision: id(), status: "idle", profile: "",
    file: path.join(folder, hash(key), hash(owner) + ".enc"),
    secret: hash(JSON.stringify([scope, secret])),
    keys: new Map(), messages: [], seen: new Set(), retries: 0,
  };
}

function snapshot(s) {
  return json({
    status: s.status, profile: s.profile, revision: s.revision,
    number: s.number, error: s.error,
    qr: s.status === "qr" && s.expires > now() ? s.qr : undefined,
    messages: s.messages.map(({ id, from, text, received, status, reply, auto, repliedAt }) =>
      ({ id, from, text, received, status, reply, auto, repliedAt, expired: received <= now() - 86400000 })),
  });
}

// Only credentials, Signal state and the owner's profile survive a restart.
// Neither QR challenges nor the inbox enter the filesystem. All changes to an
// integration are serialized, so a pending write cannot resurrect a logout.
async function persist(s) {
  const paired = Boolean(s.creds?.me?.id);
  if (!paired && !s.profile) {
    await rm(s.file, { force: true });
    return;
  }
  const data = JSON.stringify({
    version: 1, profile: s.profile,
    creds: paired ? s.creds : null,
    keys: paired ? [...s.keys] : [],
  }, s.driver?.BufferJSON.replacer);
  const ciphertext = await protect(s.secret, data);
  const temp = s.file + "." + id() + ".tmp";
  await mkdir(path.dirname(s.file), { recursive: true, mode: 0o700 });
  try {
    await writeFile(temp, ciphertext, { flag: "wx", mode: 0o600, flush: true });
    await rename(temp, s.file);
  } finally {
    await rm(temp, { force: true });
  }
}

const phone = jid => /^(\d{5,18})(?::\d+)?@s\.whatsapp\.net$/.exec(jid)?.[1];
function receive(s, { type, messages, requestId }, incoming) {
  if (s.status !== "connected" || type !== "notify" || requestId || !Array.isArray(messages)) return;
  for (const m of messages) {
    const k = m?.key, jid = k?.remoteJid;
    if (!k || k.fromMe !== false || typeof jid !== "string" || !/^\d{5,20}@(s\.whatsapp\.net|lid)$/.test(jid) ||
        typeof k.id !== "string" || !k.id || k.id.length > 512 || m.broadcast) continue;
    const text = m.message?.conversation ?? m.message?.extendedTextMessage?.text;
    const received = Number(m.messageTimestamp) * 1000;
    if (typeof text !== "string" || !text.trim() || !Number.isSafeInteger(received) ||
        received < s.opened || received > now() + 60000) continue;
    const fingerprint = hash(JSON.stringify([jid, k.id]));
    if (s.seen.has(fingerprint)) continue;
    s.seen.add(fingerprint);
    if (s.seen.size > 2048) s.seen.delete(s.seen.values().next().value);
    s.messages.unshift({
      id: id(), jid, from: phone(jid) || phone(k.remoteJidAlt) || jid,
      text: text.slice(0, 4096), received, status: "new",
    });
    if (s.messages.length > 200) s.messages.pop();
    incoming(s.messages[0]);
  }
}

function clearChallenge(s) {
  clearTimeout(s.timer);
  s.timer = undefined;
  s.qr = undefined;
  s.expires = undefined;
}

function detach(s) {
  clearChallenge(s);
  const socket = s.socket;
  s.socket = null;
  s.revision = id();
  for (const [name, listener] of s.listeners || []) socket?.ev.off(name, listener);
  s.listeners = [];
  for (const item of s.messages)
    if (item.status === "sending") item.status = "unknown";
  return socket;
}

async function dispose(socket) {
  if (!socket) return;
  try {
    await bounded(() => socket.end(undefined), 2500);
  } catch {
    // A closed socket can reject end(). Never expose provider diagnostics.
  }
}

export function createBaileys(folder, options = {}) {
  const directory = path.resolve(folder, "business-baileys");
  const sessions = new Map(), queues = new Map();
  const qrMs = options.qrMs ?? 55000;
  const timeout = options.sendMs ?? 20000;
  let closing = false, shutdown, library;
  const driver = () => library ??= options.driver || loadDriver();

  function serial(key, fn) {
    const run = (queues.get(key) || Promise.resolve()).then(fn);
    const tail = run.catch(() => {});
    queues.set(key, tail);
    tail.then(() => {
      if (queues.get(key) === tail) queues.delete(key);
    });
    return run;
  }

  async function read(key, owner, secret) {
    const existing = sessions.get(key);
    if (existing) {
      check(existing.owner === owner, 409, changed);
      return existing;
    }
    const s = initial(key, owner, directory, secret);
    sessions.set(key, s);
    try {
      const ciphertext = await readFile(s.file, "utf8");
      s.driver = await driver();
      const data = JSON.parse(await protect(s.secret, ciphertext, true), s.driver.BufferJSON.reviver);
      if (data.version !== 1 || typeof data.profile !== "string" || !Array.isArray(data.keys))
        throw Error("invalid state");
      s.keys = new Map(data.keys);
      s.creds = data.creds;
      s.profile = data.profile;
      if (s.creds?.me?.id) {
        s.number = phone(s.creds.me.id);
        s.status = "disconnected";
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        s.status = "error";
        s.error = unreadable;
      }
    }
    return s;
  }

  async function stop(s, error) {
    const socket = detach(s);
    s.status = error ? "error" : "disconnected";
    s.error = error;
    await dispose(socket);
  }

  async function save(s) {
    try {
      await persist(s);
    } catch {
      await stop(s, unreadable);
      fail(503, unreadable);
    }
  }

  // A callback can arrive after logout, an operator shutdown or the mandatory
  // post-QR socket replacement. Only the exact active socket may mutate state.
  function current(s, socket) {
    return sessions.get(s.key) === s && s.socket === socket;
  }

  function arm(s, socket, ms, fn) {
    clearTimeout(s.timer);
    const timer = setTimeout(() => {
      void serial(s.key, async () => {
        if (!closing && s.timer === timer && current(s, socket)) await fn();
      }).catch(() => {});
    }, ms);
    s.timer = timer;
    s.timer.unref();
  }

  function keyStore(s, socket) {
    const name = (type, key) => JSON.stringify([type, key]);
    return {
      async get(type, ids) {
        if (!current(s, socket())) return {};
        const result = Object.create(null);
        for (const key of ids) {
          const value = s.keys.get(name(type, key));
          if (value != null) result[key] = type === "app-state-sync-key"
            ? s.driver.proto.Message.AppStateSyncKeyData.fromObject(value) : value;
        }
        return result;
      },
      async set(batch) {
        if (!current(s, socket())) return;
        await serial(s.key, async () => {
          if (!current(s, socket())) return;
          for (const [type, items] of Object.entries(batch)) {
            for (const [key, value] of Object.entries(items)) {
              if (value == null) s.keys.delete(name(type, key));
              else s.keys.set(name(type, key), value);
            }
          }
          await save(s);
        });
      },
    };
  }

  async function forget(s, logout) {
    options.automation?.stop(s.key, "baileys");
    const socket = detach(s);
    sessions.delete(s.key);
    let warn = false;
    if (logout && s.creds?.me?.id) {
      try {
        if (socket) await bounded(() => socket.logout(), 3000);
        else warn = true;
      } catch {
        warn = true;
      }
    }
    await dispose(socket);
    await rm(s.file, { force: true });
    return warn;
  }

  async function connection(s, socket, event) {
    const { connection, qr, lastDisconnect, isNewLogin } = event;
    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;
      const codes = s.driver.DisconnectReason;
      if (reason === codes.loggedOut) {
        await forget(s, false);
        return;
      }
      const restart = reason === codes.restartRequired;
      const retry = ![codes.badSession, codes.connectionReplaced, codes.multideviceMismatch,
        codes.forbidden].includes(reason) && (restart || s.creds.me?.id);
      await stop(s);
      if (retry && !closing && ++s.retries <= 4) {
        s.status = "connecting";
        arm(s, null, restart ? 0 : (options.retryMs ?? 1500) * 2 ** (s.retries - 1),
          () => start(s));
      } else if (reason !== codes.connectionReplaced) s.error = failed;
      return;
    }
    if (connection === "open") {
      const account = socket.user || s.creds.me;
      const number = phone(account?.id);
      if (!number || (s.number && s.number !== number)) {
        await stop(s, unreadable);
        return;
      }
      clearChallenge(s);
      s.creds.me = account;
      s.number = number;
      s.status = "connected";
      s.revision = id();
      s.retries = 0;
      s.opened = Math.floor(now() / 1000) * 1000;
      await save(s);
      return;
    }
    if (isNewLogin) {
      clearChallenge(s);
      s.status = "connecting";
      arm(s, socket, 30000, () => stop(s, failed));
    } else if (qr && !s.creds.me && s.status !== "connected") {
      const expires = now() + qrMs;
      const png = await bounded(() => s.driver.encodeQR(qr), 5000);
      if (!png?.startsWith("data:image/png;base64,")) throw Error("qr");
      if (now() >= expires) return stop(s, expired);
      s.status = "qr";
      s.qr = png;
      s.expires = expires;
      arm(s, socket, expires - now(), () => stop(s, expired));
    }
  }

  async function start(s) {
    clearChallenge(s);
    s.revision = id();
    s.status = "connecting";
    s.error = undefined;
    try {
      const lib = s.driver = await driver();
      if (closing) return;
      // Do not share mutable credentials with an obsolete socket.
      s.creds = s.creds?.me
        ? JSON.parse(JSON.stringify(s.creds, lib.BufferJSON.replacer), lib.BufferJSON.reviver)
        : lib.initAuthCreds();
      if (!s.creds.me) s.keys.clear();
      let socket;
      socket = lib.makeWASocket({
        auth: { creds: s.creds, keys: keyStore(s, () => socket) },
        logger: quiet, printQRInTerminal: false, markOnlineOnConnect: false,
        autoConnect: false, reconnect: false, fireInitQueries: false,
        syncFullHistory: false, shouldSyncHistoryMessage: () => false,
        enableRecentMessageCache: false, maxMsgRetryCount: 0,
        getMessage: async () => undefined,
        connectTimeoutMs: 20000, defaultQueryTimeoutMs: 20000,
      });
      s.socket = socket;
      s.listeners = [];
      function on(name, handle) {
        const listener = event => {
          if (!current(s, socket)) return;
          void serial(s.key, async () => {
            if (!current(s, socket)) return;
            try {
              await handle(event);
            } catch {
              if (current(s, socket)) await stop(s, failed);
            }
          });
        };
        socket.ev.on(name, listener);
        s.listeners.push([name, listener]);
      }
      on("creds.update", async patch => {
        Object.assign(s.creds, patch);
        await save(s);
      });
      on("connection.update", event => connection(s, socket, event));
      on("messages.upsert", event => receive(s, event, item => {
        const available = () => current(s,socket) && s.status==="connected" &&
          s.messages.includes(item) && item.status==="new";
        options.automation?.receive(s.key,"baileys",{
          account:s.number, profile:s.profile, item,
          current:available,
          markManual() { if(available()) item.status="manual"; },
          async send(text,signal) {
            const claimed = await serial(s.key,()=>{
              check(available() && !signal.aborted,409,changed);
              return reply(s,{id:item.id,text},signal,true);
            });
            return claimed.done;
          },
        });
      }));
      arm(s, socket, options.connectMs ?? 35000, () => stop(s, failed));
      // The close event normally handles failure (including a QR restart).
      // A rejected connection without an event must not leave the UI hanging.
      socket.connect().catch(() => serial(s.key, async () => {
        if (current(s, socket)) await stop(s, failed);
      }));
    } catch {
      await stop(s, failed);
    }
  }

  function reply(s, body, signal, auto=false) {
    const text = string(body.text, "reply", 4096);
    const item = s.messages.find(m => m.id === body.id);
    const socket = s.socket;
    check(s.status === "connected" && (item?.status === "new" || (!auto && item?.status === "manual")) &&
      !s.messages.some(m => m.status === "sending"), 409, changed);
    check(item.received > now() - 86400000, 409, "The 24-hour reply window has closed.");
    // Claim under the integration lock, but release it before the network
    // operation. Baileys itself needs to persist Signal keys during a send.
    item.status = "sending";
    item.reply = text;
    if (auto) item.auto=true;
    const done = bounded(() => {
      check(!closing && !signal?.aborted && current(s, socket), 409, changed);
      return socket.sendMessage(item.jid, { text, linkPreview: null });
    }, timeout).catch(() => null).then(result => {
      const accepted = current(s, socket) && result?.key?.id;
      item.status = accepted ? "accepted" : "unknown";
      if(accepted) item.repliedAt=now();
      check(accepted, 502, uncertain);
      return json({ status: item.status });
    });
    return { done };
  }

  async function action(key, action, body, { req, db, u, env }) {
    check(!env.HOSTED && u?.id && personalWorkspace(u) &&
      env.installationControl?.localRequest(req, env.CLIENT_IP), 403, unavailable);
    check(typeof key === "string" && key && typeof env.STUDIO_SECRET === "string" &&
      env.STUDIO_SECRET.length >= 32, 503, unavailable);
    const method = req.method, send = action === "baileys-reply";
    check(send ? method === "POST" : action === "baileys" &&
      ["GET", "POST", "PUT", "DELETE"].includes(method), 405, "Invalid request.");
    const fields = send ? ["id", "text", "revision"] : method === "PUT"
      ? ["profile", "revision"] : method === "DELETE" ? ["revision"] : [];
    check(Object.keys(body).every(k => fields.includes(k)), 400, "Invalid request.");
    if (method !== "GET") await rate(db, "baileys:" + u.id, 30, 60000);
    const result = await serial(key, async () => {
      check(!closing && !env.studioSignal?.aborted, 503, unavailable);
      // Recheck the router's grant after waiting for another action.
      check(await db.one(
        "SELECT 1 FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND module_id='buma-business' AND json_extract(manifest,'$.workspace')='business'",
        key, u.id,
      ), 403, unavailable);
      const s = await read(key, u.id, env.STUDIO_SECRET);
      check(!closing && !env.studioSignal?.aborted, 503, unavailable);
      if (method === "GET") return snapshot(s);
      if (send || method !== "POST") check(body.revision === s.revision, 409, changed);
      if (method === "DELETE") {
        const warning = await forget(s, true);
        const reset = await read(key, u.id, env.STUDIO_SECRET);
        if (warning) reset.error = unlink;
        return snapshot(reset);
      }
      check(s.error !== unreadable, 409, unreadable);
      if (send) return reply(s, body, env.studioSignal);
      if (method === "PUT") {
        s.profile = string(body.profile, "business profile", 3000, 0);
        s.revision = id();
        await save(s);
      } else if (!s.socket && s.status !== "connecting") {
        s.retries = 0;
        await start(s);
      }
      return snapshot(s);
    });
    return result.done ?? result;
  }

  function drop(key) {
    return serial(key, async () => {
      const s = sessions.get(key);
      if (s) await forget(s, true);
      await rm(path.join(directory, hash(key)), { recursive: true, force: true });
    });
  }

  function close() {
    closing = true;
    return shutdown ??= Promise.all([...new Set([...sessions.keys(), ...queues.keys()])].map(key =>
      serial(key, async () => {
        const s = sessions.get(key);
        if (!s) return;
        await stop(s);
        sessions.delete(key);
      }),
    ));
  }
  function account(key,owner) {
    const s=sessions.get(key);
    return s?.owner===owner && s.status==="connected"?s.number:null;
  }
  return { action, close, drop, account };
}
