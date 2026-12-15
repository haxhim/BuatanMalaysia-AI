import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { EventEmitter } from "node:events";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { BufferJSON, DisconnectReason, proto } from "@whiskeysockets/baileys";
import qr from "qrcode";
import { createBaileys } from "../server/business-baileys.mjs";
import { installationControl } from "../scripts/installation-control.mjs";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps } from "../server/core.js";
import { createAutomation } from "../server/business-automation.mjs";
import { api } from "../server/api.js";

const account = { id: "601122334455:2@s.whatsapp.net" };
const jid = "60123456789@s.whatsapp.net";
const message = (id, text = "incoming private message") => ({
  key: { id, remoteJid: jid, fromMe: false },
  messageTimestamp: Math.floor(Date.now() / 1000),
  message: { conversation: text },
});
const rejected = (promise, status = 409) => assert.rejects(promise, { status });

async function fixture(t, options = {}) {
  const folder = await mkdtemp(path.join(tmpdir(), "studio-baileys-"));
  const sockets = [];
  const driver = {
    BufferJSON, DisconnectReason, proto,
    encodeQR: value => qr.toDataURL(value),
    initAuthCreds: () => ({ privateKey: Buffer.from("test-auth-bytes") }),
    makeWASocket(config) {
      const ev = new EventEmitter();
      const socket = {
        config, ev, sends: [], ends: 0, logouts: 0,
        async connect() {},
        async end() { this.ends++; },
        async logout() { this.logouts++; },
        async sendMessage(...args) {
          this.sends.push(args);
          return { key: { id: "sent" } };
        },
        update(event) { ev.emit("connection.update", event); },
        close(statusCode) { this.update({ connection: "close", lastDisconnect: { error: { output: { statusCode } } } }); },
        pair() {
          this.user = account;
          ev.emit("creds.update", { me: account });
          this.update({ connection: "open" });
        },
        notify(...messages) { ev.emit("messages.upsert", { type: "notify", messages }); },
      };
      sockets.push(socket);
      return socket;
    },
  };
  const env = {
    STUDIO_SECRET: randomBytes(32).toString("hex"), CLIENT_IP: "127.0.0.1",
    installationControl: installationControl(folder),
  };
  const owners = new Map([["alpha", "a"], ["beta", "b"]]);
  const db = { async one(sql, key, owner) {
    if (sql.includes("throttles")) return { count: 1 };
    return owners.get(key) === owner;
  } };
  const create = () => createBaileys(folder, { driver, retryMs: 3, ...options });
  let service = create();
  t.after(async () => {
    await service.close();
    await rm(folder, { recursive: true, force: true });
  });
  async function call(method = "GET", body = {}, opts = {}) {
    const origin = "http://127.0.0.1:4173";
    const req = new Request(origin + "/api/integrations/alpha/business/baileys", {
      method, headers: { origin, host: "127.0.0.1:4173", ...opts.headers },
    });
    const response = await service.action(opts.key || "alpha", opts.reply ? "baileys-reply" : "baileys", body, {
      u: { id: opts.owner || "a", institution: "personal", role: "guest", ...opts.user },
      db, req, env: { ...env, ...opts.env },
    });
    assert.equal(response.headers.get("cache-control"), "no-store");
    return response.json();
  }
  const files = async () => (await readdir(folder, { recursive: true }))
    .filter(name => name.endsWith(".enc")).map(name => path.join(folder, name));
  return {
    call, sockets, files, owners, folder, get service() { return service; },
    restart: async () => { await service.close(); service = create(); },
    reply: body => call("POST", body, { reply: true }),
  };
}

test("Studio API accepts a local guest with an enabled business integration, denies other sessions and drops disabled sockets", async t => {
  const f = await fixture(t);
  const state = localDatabase(f.folder);
  t.after(() => state.close());
  const env = {
    ...state, CLIENT_IP: "127.0.0.1", installationControl: installationControl(f.folder),
    baileys: f.service, dropWhatsApp: f.service.drop,
  };
  const origin = "http://127.0.0.1:4173";
  const request = (cookie, route, method = "GET", body, headers = {}) => api(
    new Request(origin + "/api/" + route, {
      method, headers: {
        host: "127.0.0.1:4173", cookie, origin, "content-type": "application/json",
        "x-studio-request": "1", ...headers,
      }, body: body && JSON.stringify(body),
    }), env,
  );
  async function guest() {
    const result = await request("", "auth/guest", "POST", {});
    assert.equal(result.status, 201);
    return result.headers.get("set-cookie").split(";")[0];
  }
  const first = await guest();
  const db = dbOps(state.DB);
  await db.run("INSERT INTO user_integrations(id,owner,module_id,source,digest,manifest,updated) SELECT 'alpha',id,'buma-business','fixture','test',?,0 FROM users WHERE role='guest' LIMIT 1",
    JSON.stringify({ id: "buma-business", workspace: "business" }));
  const second = await guest();
  const url = "integrations/alpha/business/baileys";
  assert.equal((await request("", url)).status, 401);
  assert.equal((await request(second, url)).status, 404);
  assert.equal((await request(first, url, "POST", {}, { origin: "https://other.invalid" })).status, 403);
  assert.equal((await request(first, url, "GET", null, { via: "proxy" })).status, 403);
  assert.equal((await request(first, url, "POST", {})).status, 200);
  f.sockets[0].pair();
  assert.equal((await (await request(first, url)).json()).status, "connected");
  f.sockets[0].notify(message("real-api"));
  const inbox = await (await request(first, url)).json();
  assert.equal(inbox.status, "connected");
  const reply = { id: inbox.messages[0].id, text: "Approved", revision: inbox.revision };
  assert.equal((await request(second, url + "-reply", "POST", reply)).status, 404);
  assert.equal((await request(first, url + "-reply", "POST", reply)).status, 200);
  assert.equal((await request(first, "integrations/alpha", "PATCH", { enabled: false })).status, 200);
  assert.equal((await request(first, url)).status, 404);
  assert.equal(f.sockets[0].logouts, 1);
  assert.deepEqual(await f.files(), []);
});

test("Guest QR is explicit, local, owner-scoped, short lived and never written to disk", async t => {
  const { call, sockets, files } = await fixture(t, { qrMs: 120 });
  assert.equal((await call()).status, "idle");
  for (const opts of [
    { owner: "b" }, { key: "beta" }, { user: { institution: "school" } },
    { env: { HOSTED: true } }, { env: { CLIENT_IP: "192.0.2.10" } },
    { headers: { origin: "https://elsewhere.invalid" } }, { headers: { via: "proxy" } },
  ]) await rejected(call("POST", {}, opts), 403);
  await rejected(call("POST", { phone: "1234567" }), 400);
  assert.equal(sockets.length, 0);
  await Promise.all([call("POST"), call("POST")]);
  assert.equal(sockets.length, 1);
  const [s] = sockets;
  assert.equal(s.config.printQRInTerminal, false);
  assert.equal(s.config.logger.level, "silent");
  assert.equal(s.config.shouldSyncHistoryMessage(), false);
  s.update({ qr: "local-only-QR-challenge" });
  s.notify(message("before-open"));
  const linked = await call();
  assert.match(linked.qr, /^data:image\/png;base64,iVBOR/);
  assert.equal(linked.status, "qr");
  assert.deepEqual(linked.messages, []);
  assert.deepEqual(await files(), []);
  const other = { owner: "b", key: "beta" };
  assert.equal((await call("GET", {}, other)).qr, undefined);
  await call("POST", {}, other);
  assert.equal(sockets.length, 2);
  await wait(150);
  const expired = await call();
  assert.equal(expired.qr, undefined);
  assert.match(expired.error, /expired/);
  assert.equal(s.ends, 1);
  s.pair();
  assert.equal((await call()).status, "error");
});

test("Encrypted pairing and Signal buffers survive QR restart and shutdown, never transfer to another owner", async t => {
  const f = await fixture(t);
  const { call, sockets } = f;
  await call("POST");
  const [first] = sockets;
  first.ev.emit("creds.update", { me: account, secret: "private-pairing" });
  await first.config.auth.keys.set({ session: { target: Buffer.from("signal-material") } });
  first.close(DisconnectReason.restartRequired);
  await call();
  for (let i = 0; !sockets[1] && i < 40; i++) await wait(5);
  const second = sockets[1];
  assert.equal(second.config.auth.creds.secret, "private-pairing");
  second.pair();
  first.notify(message("stale"));
  const paired = await call();
  assert.equal(paired.status, "connected");
  assert.equal(paired.number, "601122334455");
  assert.equal(paired.messages.length, 0);
  const update = { profile: "private shop profile", revision: paired.revision };
  await call("PUT", update);
  await rejected(call("PUT", update));
  await f.restart();
  assert.equal(second.logouts, 0);
  assert.equal(second.ends, 1);
  const [file] = await f.files();
  const ciphertext = await readFile(file, "utf8");
  assert.match(ciphertext, /^[a-f0-9]{24}\.[a-f0-9]+$/);
  const saved = await call();
  assert.equal(saved.status, "disconnected");
  assert.equal(saved.profile, update.profile);
  assert.equal(sockets.length, 2);
  await call("POST");
  const auth = sockets[2].config.auth;
  assert.equal(auth.creds.privateKey.toString(), "test-auth-bytes");
  assert.equal((await auth.keys.get("session", ["target"])).target.toString(), "signal-material");
  await auth.keys.set({ session: { target: null } });
  assert.equal((await auth.keys.get("session", ["target"])).target, undefined);
  await f.restart();
  f.owners.set("alpha", "b");
  assert.equal((await call("GET", {}, { owner: "b" })).status, "idle");
  await f.restart();
  f.owners.set("alpha", "a");
  await writeFile(file, ciphertext + "ff");
  const corrupt = await call();
  assert.equal(corrupt.status, "error");
  await rejected(call("POST"));
  await call("DELETE", { revision: corrupt.revision });
  assert.deepEqual(await f.files(), []);
});

test("Only live direct texts can receive one reviewed reply at their original address", async t => {
  const { call, sockets, reply } = await fixture(t);
  await call("POST");
  const [s] = sockets;
  s.pair();
  assert.equal((await call()).status, "connected");
  const incoming = message("incoming");
  const altered = extra => ({ ...incoming, key: { ...incoming.key, id: "out", ...extra } });
  s.ev.emit("messages.upsert", { type: "append", messages: [message("old")] });
  s.ev.emit("messaging-history.set", { messages: [message("history")] });
  s.notify(altered({ fromMe: true }), altered({ remoteJid: "123456@g.us" }),
    altered({ remoteJid: "status@broadcast" }), altered({ remoteJid: "123456@newsletter" }),
    { ...message("image"), message: { imageMessage: { caption: "skip" } } },
    { ...message("stale"), messageTimestamp: 1 }, incoming, incoming);
  const state = await call();
  assert.equal(state.messages.length, 1);
  assert.equal(state.messages[0].from, "60123456789");
  assert.equal(s.sends.length, 0);
  const body = { id: state.messages[0].id, revision: state.revision, text: "Reviewed reply" };
  await rejected(reply({ ...body, id: "invented" }));
  await rejected(reply({ ...body, revision: "old" }));
  await rejected(reply({ ...body, to: jid }), 400);
  const results = await Promise.allSettled([reply(body), reply(body)]);
  assert.equal(results.filter(r => r.value?.status === "accepted").length, 1);
  assert.equal(results.filter(r => r.reason?.status === 409).length, 1);
  assert.deepEqual(s.sends, [[jid, { text: body.text, linkPreview: null }]]);
  await rejected(reply(body));
  const lid = altered({ remoteJid: "123456789012@lid", remoteJidAlt: jid });
  s.notify({ ...lid, message: { extendedTextMessage: { text: "LID message" } } });
  const next = (await call()).messages[0];
  assert.equal(next.text, "LID message");
  await reply({ ...body, id: next.id });
  assert.equal(s.sends[1][0], "123456789012@lid");
  s.notify(...Array.from({length: 230}, (_, i) => message("new-" + i)));
  assert.equal((await call()).messages.length, 200);
});

test("Unconfirmed delivery is never retried. Logout, removal and old socket events cannot restore pairing", async t => {
  const f = await fixture(t, { sendMs: 25 });
  const { call, reply, sockets } = f;
  await call("POST");
  const [s] = sockets;
  s.pair();
  // Wait until the socket has recorded its opening time before dating the live event.
  assert.equal((await call()).status, "connected");
  s.notify(message("target"));
  const state = await call();
  const body = { id: state.messages[0].id, revision: state.revision, text: "approved" };
  let attempts = 0;
  s.sendMessage = () => { attempts++; return new Promise(() => {}); };
  await rejected(reply(body), 502);
  assert.equal((await call()).messages[0].status, "unknown");
  await rejected(reply(body));
  assert.equal(attempts, 1);
  const reset = await call("DELETE", { revision: body.revision });
  assert.equal(reset.status, "idle");
  assert.equal(s.logouts, 1);
  s.pair();
  await s.config.auth.keys.set({ session: { stale: "stale" } });
  assert.deepEqual(await f.files(), []);
  await call("POST");
  sockets[1].pair();
  sockets[1].close(DisconnectReason.loggedOut);
  assert.equal((await call()).status, "idle");
  assert.deepEqual(await f.files(), []);
  await call("POST");
  sockets[2].pair();
  await call();
  await f.service.drop("alpha");
  assert.equal(sockets[2].logouts, 1);
  assert.deepEqual(await f.files(), []);
  assert.equal((await call()).status, "idle");
});

test("Lost connections rotate the revision. Delayed sends and events cannot cross a reconnect", async t => {
  const { call, reply, sockets, owners } = await fixture(t);
  const empty = await call();
  await call("PUT", { revision: empty.revision, profile: "Before connecting" });
  await call("POST");
  const [first] = sockets;
  first.pair();
  assert.equal((await call()).status, "connected");
  first.notify(message("first"), message("second"));
  const state = await call();
  assert.equal(state.profile, "Before connecting");
  const body = { id: state.messages[0].id, text: "Reviewed", revision: state.revision };
  await rejected(call("POST", body, { reply: true, env: { studioSignal: AbortSignal.abort() } }), 503);
  owners.delete("alpha");
  await rejected(reply(body), 403);
  owners.set("alpha", "a");
  const started = Promise.withResolvers(), network = Promise.withResolvers();
  first.sendMessage = () => { started.resolve(); return network.promise; };
  const pending = reply(body);
  await started.promise;
  assert.equal((await call()).messages[0].status, "sending");
  await rejected(reply({ ...body, id: state.messages[1].id }));
  first.close(DisconnectReason.connectionLost);
  await call();
  for (let i = 0; !sockets[1] && i < 40; i++) await wait(5);
  sockets[1].pair();
  first.notify(message("late notification"));
  network.resolve({ key: { id: "late" } });
  await rejected(pending, 502);
  const refreshed = await call();
  assert.equal(refreshed.status, "connected");
  assert.equal(refreshed.messages.length, 2);
  assert.equal(refreshed.messages[0].status, "unknown");
  assert.notEqual(refreshed.revision, body.revision);
  await rejected(reply({ ...body, id: state.messages[1].id }));
  await rejected(call("DELETE", { revision: body.revision }));
  sockets[1].close(DisconnectReason.connectionReplaced);
  assert.equal((await call()).status, "disconnected");
  await wait(30);
  assert.equal(sockets.length, 2);
});
test("Live Baileys auto reply uses only the opted-in model, handles opt-out, deduplicates and cancels in-flight work", async t=>{
  const automation=createAutomation();
  const f=await fixture(t,{automation});
  const state=localDatabase(f.folder);
  const env={...state,CLIENT_IP:"127.0.0.1",installationControl:installationControl(f.folder),baileys:f.service,automation};
  const original=globalThis.fetch;
  t.after(()=>{globalThis.fetch=original;state.close()});
  const origin="http://127.0.0.1:4173";
  let cookie="";
  const request=async(route,body,status=200)=>{
    const response=await api(new Request(origin+"/api/"+route,{method:body?"POST":"GET",
      headers:{host:"127.0.0.1:4173",origin,cookie,"x-studio-request":"1","content-type":"application/json"},
      body:body?JSON.stringify(body):undefined}),env);
    cookie=response.headers.get("set-cookie")?.split(";")[0]||cookie;
    const data=await response.json();
    assert.equal(response.status,status,JSON.stringify(data));
    return data;
  };
  await request("auth/guest",{},201);
  const db=dbOps(state.DB);
  await db.run("INSERT INTO user_integrations(id,owner,module_id,source,digest,manifest,updated) SELECT 'alpha',id,'buma-business','fixture','test',?,0 FROM users WHERE role='guest'",JSON.stringify({id:"buma-business",workspace:"business"}));
  const path="integrations/alpha/business/";
  await request("connections",{kind:"openai",apiKey:"fixture-owner-key",model:"text-model"},201);
  const {connections:[conn]}=await request("overview");
  const toggle=(enabled,revision=conn.revision,status=200)=>request(path+"automation",{enabled,channel:"baileys",connectionId:conn.id,revision},status);
  await request(path+"baileys",{});
  const s=f.sockets[0];
  s.pair();
  assert.equal((await request(path+"baileys")).status,"connected");
  s.notify(message("before"));
  assert.equal((await request(path+"baileys")).status,"connected");
  assert(!(await request(path+"automation")).enabled);
  await request(path+"products",{id:"tea",name:"Tea",priceSen:650,description:"Hot tea"});
  await request(path+"knowledge",{id:"delivery",name:"Delivery",description:"Melaka only"});
  await toggle(true,998,409);
  assert((await toggle(true)).enabled);
  const calls=[];
  let release;
  globalThis.fetch=async(url,options)=>{
    calls.push(JSON.stringify(options.body));
    if(calls.length===2)await new Promise(resolve=>{release=resolve});
    return Response.json({id:"completion",created:1,model:"text-model",choices:[{index:0,message:{role:"assistant",content:"Tea is RM 6.50."},finish_reason:"stop"}]});
  };
  async function until(predicate) {
    for(let n=0;n<150;n++){if(await predicate())return;await wait(10)}
    assert.fail("Timed out waiting for automatic reply");
  }
  const inbox=async()=> (await request(path+"baileys")).messages;
  s.notify(message("live","Tea delivery?"),message("live","Tea delivery?"));
  await until(()=>s.sends.length===1);
  assert.deepEqual(calls.length,1);
  assert.match(calls[0],/6.50/);assert.match(calls[0],/Melaka only/);assert(!calls[0].includes("60123456789"));
  assert.equal(s.sends[0][0],jid);
  assert.match(s.sends[0][1].text,/Tea is RM 6.50.*\n\n.*ADMIN/);
  assert.equal((await inbox())[0].auto,true);
  s.notify(message("stop","STOP"),message("after-stop","Another product?"));
  await until(async()=> (await inbox())[0].status==="manual");
  assert.equal(calls.length,1);
  s.notify(message("start","START"),message("last","Tea?"));
  await until(()=>!!release);
  await toggle(false);
  release();
  await until(async()=> (await inbox())[0].status==="manual");
  assert.equal(s.sends.length,1);
  await toggle(true);
  await db.run("UPDATE ai_connections SET revision=revision+1");
  s.notify(message("revoked"));
  assert.equal((await request(path+"automation")).enabled,false);
  assert.equal(calls.length,2);
});
