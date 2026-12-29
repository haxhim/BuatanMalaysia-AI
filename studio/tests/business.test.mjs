import { signAs, testBuma } from "./buma-fixture.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {createFollowups} from "../server/business-followups.js";
import { createAutomation } from "../server/business-automation.mjs";
import { businessContext } from "../server/business-library.js";
import { api } from "../server/api.js";
import { localDatabase } from "../server/local-db.mjs";
import { dbOps, now } from "../server/core.js";
import { installationControl } from "../scripts/installation-control.mjs";

const words = { ms: "Latihan", en: "Practice" };
const manifest = {
  schema: 1,
  id: "buma-business",
  name: "Buma Business",
  workspace: "business",
  theme: "jade",
  version: "1.2.0",
  summary: words,
  templates: [
    {
      id: "shop",
      activity: "cards",
      name: words,
      goal: words,
      items: [1, 2].map(() => ({ text: words, detail: words })),
    },
  ],
};
const origin = "http://127.0.0.1:4173";
async function setup(t) {
  const folder = mkdtempSync(join(tmpdir(), "buma-business-"));
  const env = {
    bumaAuth: testBuma(),
    ...localDatabase(folder),
    automation: createAutomation(),
    CLIENT_IP: "127.0.0.1",
    installationControl: installationControl(folder),
  };
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
    env.close();
    rmSync(folder, { recursive: true, force: true });
  });
  function client() {
    let cookie = "";
    return async (path, body, status = 200, method = body ? "POST" : "GET") => {
      const res = await api(
        new Request(origin + "/api/" + path, {
          method,
          headers: {
            host: new URL(origin).host,
            origin,
            cookie,
            "x-studio-request": "1",
            "content-type": "application/json",
          },
          body: body ? JSON.stringify(body) : undefined,
        }),
        env,
      );
      cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
      const data = await res.json();
      assert.equal(res.status, status, path + " " + String(data.error));
      return data;
    };
  }
  const call = client(),
    other = client();
  await signAs((path, method, body, status) => call(path, body, status), "shop@fixture.invalid", "Shop");
  await other("auth/guest", {}, 201);
  const {
    modules: [candidate],
  } = await call("integrations/review", { manifest });
  const { id } = await call(
    "integrations",
    { ...candidate, moduleId: manifest.id },
    201,
  );
  return {
    call,
    other,
    id,
    env,
    db: dbOps(env.DB),
    path: "integrations/" + id + "/business/",
  };
}

test("Poster image endpoints bind to the selected provider, reject remote URLs and never follow redirects", async (t) => {
  const { call, other, path } = await setup(t);
  const png = readFileSync(
    new URL("../public/brand/icon.png", import.meta.url),
  ).toString("base64");
  const endpoint = path + "image";
  const request = {
    prompt: "Fresh tea",
    size: "1024x1536",
    model: "gpt-image-2",
  };
  await call(endpoint, request, 409);
  const saved = await call(
    "connections",
    { kind: "openai", apiKey: "fixture-owner-key", model: "text-model" },
    201,
  );
  const {
    connections: [connection],
  } = await call("overview");
  const body = {
    ...request,
    connectionId: saved.id,
    revision: connection.revision,
  };
  await other(endpoint, body, 404);
  await call(endpoint, { ...body, revision: 0 }, 409);
  await call(endpoint, { ...body, size: "1x1" }, 400);
  let payload = { data: [{ b64_json: png }] };
  const hits = [];
  globalThis.fetch = async (url, options) => {
    hits.push({
      url,
      auth: options.headers.authorization,
      redirect: options.redirect,
      data: JSON.parse(options.body),
    });
    return Response.json(payload);
  };
  const image = "data:image/png;base64," + png;
  assert.equal((await call(endpoint, body)).image, image);
  assert.equal(hits[0].url, "https://api.openai.com/v1/images/generations");
  assert.equal(hits[0].auth, "Bearer fixture-owner-key");
  assert.equal(hits[0].redirect, "error");
  assert.equal(hits[0].data.model, request.model);
  assert.match(hits[0].data.safety_identifier, /^[0-9a-f]{64}$/);
  payload = { data: [{ url: "https://example.invalid/file" }] };
  await call(endpoint, body, 502);
  payload = {
    data: [{ b64_json: Buffer.from("<svg></svg>").toString("base64") }],
  };
  await call(endpoint, body, 502);
  const router = await call(
    "connections",
    { kind: "openrouter", apiKey: "fixture-router-key", model: "text-model" },
    201,
  );
  await call(endpoint, body, 409);
  const selected = (await call("overview")).connections.find(
    (c) => c.id === router.id,
  );
  payload = {
    choices: [{ message: { images: [{ image_url: { url: image } }] } }],
  };
  assert.equal(
    (
      await call(endpoint, {
        ...body,
        model: "google/example",
        connectionId: router.id,
        revision: selected.revision,
      })
    ).image,
    image,
  );
  assert.equal(hits.length, 4);
  assert.equal(
    hits.at(-1).url,
    "https://openrouter.ai/api/v1/chat/completions",
  );
  assert.equal(hits.at(-1).data.image_config.aspect_ratio, "2:3");
  assert.equal(hits.at(-1).auth, "Bearer fixture-router-key");
});

test("Buma Business connects one signed WhatsApp inbox, rejects replays and never guesses a recipient", async (t) => {
  const { call, other, id, env, db, path } = await setup(t);
  const credentials = {
    phone: "12345678",
    access: "fixture-credential",
    appSecret: "fixture-signature-secret",
    profile: "Our shop",
  };
  const { verify } = await call(path + "inbox", credentials, 201);
  const { channel } = await call(path + "inbox");
  assert(!JSON.stringify(channel).includes("fixture"));
  await other(path + "inbox", null, 404);
  await call(path + "inbox", credentials, 409);
  const uri = origin + channel.callback;
  const verifyHook = (key) =>
    api(
      new Request(
        uri + "?hub.mode=subscribe&hub.challenge=1024&hub.verify_token=" + key,
      ),
      env,
    );
  assert.equal((await verifyHook("wrong")).status, 403);
  assert.equal(await (await verifyHook(verify)).text(), "1024");
  const incoming = (n, age = 0) => ({
    id: "msg" + n,
    from: "60123456789",
    timestamp: String(Math.floor((now() - age) / 1000)),
    type: "text",
    text: { body: "Private customer " + n },
  });
  async function post(
    messages,
    secret = credentials.appSecret,
    phone = credentials.phone,
  ) {
    const body = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: { metadata: { phone_number_id: phone }, messages },
            },
          ],
        },
      ],
    });
    const signature =
      "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    const res = await api(
      new Request(uri, {
        method: "POST",
        body,
        headers: { "x-hub-signature-256": signature },
      }),
      env,
    );
    return res.status;
  }
  assert.equal(await post([incoming(1)], "bad"), 403);
  assert.equal(await post([incoming(2)], undefined, "9000000"), 200);
  assert.equal(
    await post([
      incoming(1),
      incoming(1),
      incoming(3, 90000000),
      incoming(4),
      incoming(5),
    ]),
    200,
  );
  assert.equal(await post([incoming(1)]), 200);
  const { messages } = await call(path + "inbox");
  assert.equal(messages.length, 3);
  const raw = JSON.stringify([
    await db.all("SELECT * FROM business_channels"),
    await db.all("SELECT * FROM business_messages"),
  ]);
  for (const value of [
    credentials.access,
    credentials.appSecret,
    verify,
    "Private customer",
    "60123456789",
  ])
    assert(!raw.includes(value));
  const msg = {
    id: messages[0].id,
    text: "Reviewed reply",
    callback: channel.callback,
    revision: channel.revision,
    to: "600000000",
  };
  await other(path + "reply", msg, 404);
  env.CLIENT_IP = "203.0.113.1";
  await call(path + "reply", msg, 403);
  env.CLIENT_IP = "127.0.0.1";
  let sent = 0;
  globalThis.fetch = async (url, init) => {
    sent++;
    assert.equal(url, "https://graph.facebook.com/v27.0/12345678/messages");
    assert.equal(init.headers.authorization, "Bearer " + credentials.access);
    assert.equal(JSON.parse(init.body).to, "60123456789");
    assert.equal(JSON.parse(init.body).text.body, "Reviewed reply");
    return Response.json({ messages: [{ id: "accepted" }] });
  };
  assert.equal((await call(path + "reply", msg)).status, "accepted");
  await call(path + "reply", msg, 409);
  assert.equal(sent, 1);
  await db.run(
    "UPDATE business_messages SET received=0 WHERE id=?",
    messages[1].id,
  );
  await call(path + "reply", { ...msg, id: messages[1].id }, 409);
  globalThis.fetch = async () => {
    throw Error("timeout");
  };
  await call(path + "reply", { ...msg, id: messages[2].id }, 502);
  await call(path + "reply", { ...msg, id: messages[2].id }, 409);
  await call("connections",{kind:"openai",apiKey:"fixture-owner-key",model:"text-model"},201);
  const {connections:[conn]}=await call("overview");
  let requests=0;
  globalThis.fetch=async(url,options)=>{
    if(url.includes("graph.facebook.com")){
      sent++;
      const outbound=JSON.parse(options.body);
      assert.equal(outbound.context.message_id,"msg8");
      assert.equal(outbound.to,"60123456789");
      assert.match(outbound.text.body,/ADMIN/);
      return Response.json({messages:[{id:"confirmed"}]});
    }
    requests++;
    return Response.json({id:"test",created:1,model:"text-model",choices:[{index:0,message:{role:"assistant",content:"How can I help?"},finish_reason:"stop"}]});
  };
  const enable={enabled:true,channel:"meta",connectionId:conn.id,revision:conn.revision};
  await other(path+"automation",enable,404);
  assert((await call(path+"automation",enable)).enabled);
  await post([incoming(8),incoming(8)]);
  await post([incoming(8)]);
  for(let k=0;k<100 && sent<2;k++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(requests,1);
  assert.equal(sent,2);
  const automatic=(await call(path+"inbox")).messages.find(m=>m.auto);
  assert.equal(automatic.status,"accepted");
  assert.match(automatic.reply,/ADMIN/);
  await call(path+"automation",{enabled:false});
  await call("integrations/" + id, { enabled: false }, 200, "PATCH");
  assert.equal(await post([incoming(6)]), 404);
  await call("integrations/" + id, { enabled: true }, 200, "PATCH");
  await call(path + "inbox", { ...msg, profile: "Changed" }, 200, "PUT");
  await call(path + "inbox", msg, 409, "DELETE");
  await call(path + "inbox", { ...msg, revision: 2 }, 200, "DELETE");
  assert.equal((await db.all("SELECT * FROM business_messages")).length, 0);
  assert.equal(await post([incoming(7)]), 404);
});

test("Business search filters sources, strips markup, separates accounts and never falls back to a host AI key", async (t) => {
  const { call, other, path, env } = await setup(t);
  let calls = 0;
  globalThis.fetch = async (url) => {
    calls++;
    if (url.startsWith("https://storage.data.gov.my/"))
      return new Response(
        'item_code,item,unit,item_group,item_category\n1,"KOPI, SERBUK",100g,MINUMAN,KOPI\n2,TEH,5g,MINUMAN,TEH',
      );
    assert.equal(new URL(url).searchParams.get("srsearch"), "kopi");
    return Response.json({
      query: {
        search: [{ title: "Kopi", snippet: "<b>Kopi</b> segar", pageid: 40 }],
      },
    });
  };
  await other(path + "search", { query: "kopi" }, 404);
  env.AI_API_KEY = "host-only";
  await call(path + "generate", { task: "market", prompt: "Coffee" }, 409);
  assert.equal(calls, 0);
  const { results } = await call(path + "search", { query: "kopi" });
  assert.equal(results.length, 3);
  assert.equal(results[0].title, "KOPI, SERBUK");
  assert(results[1].snippet.endsWith("Kopi segar"));
  assert.equal(calls, 3);
});

test("Only the owner sees their published POS and can restart that same deployment", async (t) => {
  const { call, other, id, path } = await setup(t);
  const body = {
    integration: id,
    modulePos: true,
    name: "Kiosk",
    deploy: true,
  };
  await other("projects", body, 404);
  await call("projects", { ...body, moduleWebsite: "cafe" }, 400);
  const pid = (await call("projects", body, 201)).id;
  const {
    counters: [counter],
  } = await call(path + "pos");
  assert.equal(counter.id, pid);
  assert.equal(counter.published, 1);
  const {
    apps: [app],
  } = await call("system");
  assert.equal(app.id, counter.deployment);
  await other("system/app", { ...app, published: false }, 409);
  await call("system/app", { ...app, published: false });
  assert.equal((await call(path + "pos")).counters[0].published, 0);
  const {
    apps: [stopped],
  } = await call("system");
  await call("system/app", { ...stopped, published: true });
  assert.deepEqual((await call(path + "pos")).counters, [counter]);
});
test("Product and answer storage is owner-scoped, versioned, paged and independent of panel size", async t=>{
  const {db,id,call,other,path}=await setup(t);
  const product={id:"tea",name:"Oolong",priceSen:1250,description:"Hot tea"};
  await other(path+"products",product,404);
  await other(path+"knowledge",undefined,404);
  await call(path+"products",{...product,priceSen:0},400);
  const {item}=await call(path+"products",product);
  await call(path+"products",product,409);
  const {item:updated}=await call(path+"products",{...item,priceSen:1700},200,"PUT");
  await call(path+"products",item,409,"DELETE");
  assert.equal(updated.revision,2);
  await db.batch(Array.from({length:285},(_,i)=>["INSERT INTO business_library(integration,kind,id,name,price_sen,description) VALUES(?, 'products',?,?,?,?)",id,"p"+i,i===277?"Kombucha":"Black tea",350,"a".repeat(440)]));
  const products=[];
  let cursor=null;
  do {
    const page=await call(path+"products"+(cursor?"?after="+cursor:""));
    products.push(...page.items);
    cursor=page.next;
  }while(cursor);
  assert.equal(new Set(products.map(p=>p.id)).size,286);
  const {item:answer}=await call(path+"knowledge",{id:"tea",name:"Shipping",description:"RM 5"});
  const {owner,state}=await db.one("SELECT owner,state FROM user_integrations WHERE id=?",id);
  assert(!state.includes("Oolong"));
  const info=await businessContext(db,id,owner,"Kombucha shipping?");
  assert.equal(info.knowledge[0].description,"RM 5");
  assert.deepEqual(info.products.map(p=>p.name),["Kombucha"]);
  assert.deepEqual((await businessContext(db,id,"not-owner","Oolong")).products,[]);
  await call(path+"knowledge",answer,200,"DELETE");
  assert.equal((await call(path+"knowledge")).items.length,0);
  await call(path+"products",updated,200,"DELETE");
});

test("0014 migrates existing product IDs, prices and descriptions while preserving other panel data", async t=>{
  const {db,id}=await setup(t);
  const item={id:"Tea_1",name:"Tea",description:"Jasmine",priceSen:450};
  await db.run("UPDATE user_integrations SET state=? WHERE id=?",JSON.stringify({panel:{sales:[1],catalog:[item]}}),id);
  const sql=readFileSync(new URL("../drizzle/0014_business_library.sql",import.meta.url),"utf8");
  for(const statement of sql.split("--> statement-breakpoint").slice(-2))await db.run(statement);
  const result=await db.one("SELECT id,name,description,price_sen AS priceSen FROM business_library WHERE integration=?",id);
  assert.deepEqual({...result},item);
  assert.deepEqual(JSON.parse((await db.one("SELECT state FROM user_integrations WHERE id=?",id)).state),{panel:{sales:[1]}});
})

test("Business suite isolates private versions and prevents duplicate payroll, links and open shifts", async t => {
  const {call, other, path, db, id} = await setup(t);
  const apiPath = path+"records";
  const add = (kind,data,status=200)=>call(apiPath,{kind,data},status);
  const {row}=await add("employee",{name:"Amina",code:"B-001",candidateId:"linked"});
  await add("employee",{name:"A",code:"b-001"},409);
  await add("employee",{name:"A",code:"b-002",candidateId:"linked"},409);
  await other(apiPath,null,404);
  await other(apiPath,row,404,"DELETE");
  const latest = await call(apiPath,{...row,data:{name:"Updated",code:"B-001"}},200,"PUT");
  assert.equal(latest.row.version,2);
  await call(apiPath,row,409,"PUT");
  await call(apiPath,row,409,"DELETE");
  await add("employee",{text:"x".repeat(65536)},413);
  const shift = {employeeId:row.id,status:"open"};
  const clock=await add("attendance",shift);
  await add("attendance",shift,409);
  await call(apiPath,{...clock.row,data:{...shift,status:"closed"}},200,"PUT");
  await add("attendance",shift);
  const pay={employeeId:row.id,month:"2027-02"};
  await add("payroll",pay);
  await add("payroll",pay,409);
  await call(apiPath,latest.row,200,"DELETE");
  for(let i=0;i<51;i++)await add("deal",{name:"deal-"+i});
  const first=await call(apiPath);
  assert.equal(first.rows.length,50);
  const second=await call(apiPath+"?after="+first.after);
  assert.equal(new Set([...first.rows,...second.rows].map(r=>r.id)).size,54);
  assert.equal(second.after,null);
  await db.run("DELETE FROM user_integrations WHERE id=?",id);
  assert.equal((await db.one("SELECT count(*) AS n FROM business_records WHERE integration=?",id)).n,0);
});

test("Lead forms escape markup, collect only consented channels, route once, and expire when unpublished",async t=>{
  const {call,path,env}=await setup(t);
  const name='<script>alert(1)</script>';
  const {row}=await call(path+"records",{kind:"leadForm",data:{name,owner:"Private",priorityOwner:"Priority",thresholdSen:5000,published:true,token:"untrusted"}});
  assert.match(row.data.token,/^[a-f0-9]{64}$/);
  const url=origin+"/api/lead-forms/"+row.data.token;
  const form=await (await api(new Request(url),env)).text();
  assert.ok(!form.includes(name)&&!form.includes("Private"));
  const entry=form.match(/name="entry" value="([^"]+)"/)[1];
  const send=(extra={},headers={})=>api(new Request(url,{method:"POST",headers:{origin,...headers},body:new URLSearchParams({entry,name:"Amir",email:"test@example.invalid",budget:"56.25",intent:"now",consent:"Email",owner:"Forged",...extra})}),env);
  assert.equal((await send({consent:"SMS"})).status,400);
  assert.equal((await send({},{origin:"https://elsewhere.invalid"})).status,403);
  for(let i=0;i<2;i++)assert.equal((await send()).status,200);
  const leads=(await call(path+"records")).rows.filter(r=>r.kind==="lead");
  assert.equal(leads.length,1);
  assert.equal(leads[0].data.owner,"Priority");
  assert.deepEqual(leads[0].data.consent,["Email"]);
  const {row:closed}=await call(path+"records",{...row,data:{...row.data,published:false}},200,"PUT");
  assert.equal(closed.data.token,undefined);
  assert.equal((await send()).status,404);
  assert.equal((await api(new Request(url),env)).status,404);
});

test("Business connectors restrict access, filter Telegram and verify sandbox submissions by installation",async t=>{
  const {call,other,env,path,id}=await setup(t);
  const telegram=path+"telegram-receipts",tax=path+"myinvois";
  const requests=[];
  globalThis.fetch=async(url,options)=>{
    requests.push(url);
    if(url.endsWith("/getUpdates")){
      assert.equal(options.redirect,"error");
      assert.equal(JSON.parse(options.body).offset,undefined);
      const msg=chat=>({chat:{id:chat},date:1798144860,caption:"Lunch RM 13.50",document:{file_name:"receipt.jpg",file_id:"private"}});
      return Response.json({ok:true,result:[{update_id:5,message:msg(12)},{update_id:6,message:msg(13)}]});
    }
    assert.equal(new URL(url).origin,"https://preprod-api.myinvois.hasil.gov.my");
    if(url.endsWith("/connect/token"))return Response.json({access_token:"test-access",expires_in:3600});
    assert.equal(options.headers.Authorization,"Bearer test-access");
    if(url.endsWith("/details"))return Response.json({uuid:"Document001",status:"Valid",submissionUid:"Submission001"});
    const [doc]=JSON.parse(options.body).documents;
    const json=Buffer.from(doc.document,"base64").toString("utf8");
    assert.equal(doc.documentHash,await (await import("../server/core.js")).digest(json));
    assert.equal(JSON.parse(json).Invoice[0].ID[0]._,doc.codeNumber);
    return Response.json({submissionUid:"Submission001",acceptedDocuments:[{invoiceCodeNumber:"INV-01",uuid:"Document001"}]});
  };
  await call(telegram,{confirmed:true},403);
  env.BUSINESS_INTEGRATION_ID=id;
  env.BUSINESS_TELEGRAM_BOT_TOKEN="123456:abcdefghijklmnopqrstuvwxyz";
  env.BUSINESS_TELEGRAM_CHAT_ID="12";
  env.BUSINESS_MYINVOIS_CLIENT_ID="fixture-id";
  env.BUSINESS_MYINVOIS_CLIENT_SECRET="test-only";
  await call(telegram,{confirmed:false},403);
  await other(telegram,{confirmed:true},404);
  assert.equal(requests.length,0);
  const {messages}=await call(telegram,{confirmed:true});
  assert.equal(messages.length,1);
  assert.equal(messages[0].id,"5");
  assert.deepEqual(messages[0].file,{name:"receipt.jpg"});
  const data={type:"invoice",number:"INV-01",amountSen:1350,status:"issued"};
  await call(path+"records",{kind:"invoice",data});
  const document={Invoice:[{ID:[{_:data.number}],InvoiceTypeCode:[{_:"01",listVersionID:"1.0"}],DocumentCurrencyCode:[{_:"MYR"}],InvoiceLine:[{}],LegalMonetaryTotal:[{TaxInclusiveAmount:[{_:13.50}]}]}]};
  const submit={action:"submit",confirmed:true,number:"INV-01",document};
  await call(tax,{...submit,number:"INV-02"},400);
  await call(tax,{action:"status",confirmed:true,uuid:"Unknown001"},404);
  assert.equal(requests.length,1);
  const result=await call(tax,submit);
  assert.equal(result.status,"Submitted");
  assert.deepEqual(await call(tax,submit),result);
  assert.equal(requests.length,3);
  const checked=await call(tax,{action:"status",uuid:result.uuid,confirmed:true});
  assert.equal(checked.status,"Valid");
  assert.equal(requests.length,4);
});

test("Sales handoff uses saved details, blocks opt-outs, and reserves even an unconfirmed attempt",async t=>{
  const {call,other,path,env,id}=await setup(t);
  const records=path+"records",send=path+"delivery",requests=[];
  const save=async(kind,data)=>(await call(records,{kind,data})).row;
  const consented={phone:"+60121234567",name:"Noor",score:70,consent:["SMS"]};
  const lead=await save("lead",consented);
  const campaign=await save("campaign",{date:"2020-03-22",mode:"active",recipients:[lead.id],
    message:"Hi {name}",channel:"SMS"});
  const confirm={recordId:campaign.id,version:1,leadId:lead.id,leadVersion:1,confirmed:true};
  globalThis.fetch=async(url,options)=>{
    requests.push({url,options});
    return Response.json({accepted:requests.length===1});
  };
  await call(send,confirm,403);
  env.BUSINESS_INTEGRATION_ID=id;
  env.BUSINESS_DELIVERY_URL="https://provider.invalid/sales";
  env.BUSINESS_DELIVERY_TOKEN="fixture-adapter";
  await other(send,confirm,404);
  await call(send,{...confirm,confirmed:false},403);
  await call(send,{...confirm,leadVersion:2},409);
  await call(send,{...confirm,version:3},409);
  const optout=await save("lead",{...consented,consent:[]});
  await call(send,confirm,409);
  assert.equal(requests.length,0);
  await call(records,optout,200,"DELETE");
  await call(send,{...confirm,message:"override",url:"https://ignored.invalid"});
  await call(send,confirm,409);
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,env.BUSINESS_DELIVERY_URL);
  assert.equal(requests[0].options.redirect,"error");
  assert.deepEqual(JSON.parse(requests[0].options.body),{action:"message.send",channel:"SMS",to:"60121234567",message:"Hi Noor"});
  const ad=await save("ad",{channel:"Instagram",name:"Shop",copy:"Sale",budgetSen:5000,status:"ready"});
  const brief={confirmed:true,recordId:ad.id,version:1};
  await call(send,brief,502);
  await call(send,brief,409);
  assert.equal(requests.length,2);
  assert.equal(JSON.parse(requests[1].options.body).paused,true);
  const receipts=(await call(records)).rows.filter(row=>row.kind==="delivery");
  assert.deepEqual(receipts.map(row=>row.data.status).sort(),["accepted","unknown"]);
  await call(records,receipts[0],400,"DELETE");
  await call(records,{kind:"delivery",data:{}},400);
});

test("Telegram imports a selected photo only from the configured chat and AI requires separate approval",async t=>{
  const {call,path,id,env}=await setup(t);
  env.BUSINESS_INTEGRATION_ID=id;
  env.BUSINESS_TELEGRAM_BOT_TOKEN="123456:abcdefghijklmnopqrstuvwxyz";
  env.BUSINESS_TELEGRAM_CHAT_ID="42";
  const png=readFileSync(new URL("../public/brand/icon.png",import.meta.url));
  const endpoint=path+"telegram-receipts";
  const saved=await call("connections",{kind:"openai",apiKey:"fixture-owner-key",model:"text-model"},201);
  const {connections:[connection]}=await call("overview");
  let downloads=0,aiRequests=0;
  globalThis.fetch=async (url,opts)=>{
    if(url.endsWith("/getUpdates")){
      const item=n=>({update_id:n,message:{date:1798144860,chat:{id:n},photo:[{file_id:"private-"+n,file_size:png.length}]}});
      return Response.json({ok:true,result:[item(42),item(9)]});
    }
    if(url.endsWith("/getFile")){
      assert.equal(JSON.parse(opts.body).file_id,"private-42");
      return Response.json({ok:true,result:{file_path:"photos/image1.png"}});
    }
    if(url.endsWith("/photos/image1.png")){
      downloads++;
      return new Response(png);
    }
    aiRequests++;
    const user=JSON.parse(opts.body).messages.find(m=>m.role==="user");
    assert.equal(user.content[1].image_url.url,"data:image/png;base64,"+png.toString("base64"));
    return Response.json({id:"mock",created:1,model:"test",choices:[{index:0,message:{role:"assistant",content:"Receipt details"},finish_reason:"stop"}]});
  };
  const {messages}=await call(endpoint,{confirmed:true});
  assert.equal(messages.length,1);
  assert.equal(messages[0].photo,true);
  assert.equal(JSON.stringify(messages).includes("private-"),false);
  await call(endpoint,{photoId:"9",confirmed:true},404);
  assert.equal(downloads,0);
  const photo=await call(endpoint,{photoId:"42",confirmed:true});
  assert.equal(downloads,1);
  const body={connectionId:saved.id,revision:connection.revision,task:"finance",prompt:"Extract MYR",photo:"data:"+photo.mime+";base64,"+photo.base64};
  await call(path+"generate",body,400);
  await call(path+"generate",{...body,confirmPhoto:true,photo:"https://invalid.test/x.png"},400);
  await call(path+"generate",{...body,task:"sales",confirmPhoto:true},400);
  await call(path+"generate",{...body,revision:0,confirmPhoto:true},409);
  assert.equal(aiRequests,0);
  const result=await call(path+"generate",{...body,confirmPhoto:true});
  assert.equal(result.text,"Receipt details");
  assert.equal(aiRequests,1);
});

test("Final payroll is immutable and approved leave and claims permit only their closing action",async t=>{
  const {call,path}=await setup(t);
  const route=path+"records";
  const create=async(kind,data)=>(await call(route,{kind,data})).row;
  const edit=(row,changes,status=200)=>call(route,{...row,data:{...row.data,...changes}},status,"PUT");
  const run=await create("payroll",{status:"final",employeeId:"v",month:"2026-12",netSen:52000});
  await edit(run,{netSen:0},409);
  await call(route,run,409,"DELETE");
  const claim=await create("claim",{status:"approved",amountSen:155});
  await edit(claim,{status:"reimbursed",amountSen:200,payment:"ref"},409);
  await edit(claim,{status:"reimbursed"},400);
  const {row}=await edit(claim,{status:"reimbursed",payment:"ref"});
  await call(route,row,409,"DELETE");
  const leave=await create("leave",{days:3,status:"approved"});
  await edit(leave,{days:2},409);
  await edit(leave,{status:"cancelled",review:"Returned early"});
});

test("Local follow-ups require a session, skip existing events, recheck permission and pause on changes",async t=>{
  const {call,path,id,env,db}=await setup(t);
  const runner=env.businessFollowups=createFollowups();
  t.after(()=>runner.close());
  env.BUSINESS_INTEGRATION_ID=id;
  env.BUSINESS_DELIVERY_URL="https://provider.invalid/sales";
  env.BUSINESS_DELIVERY_TOKEN="fixture-adapter";
  const requests=[];
  globalThis.fetch=async(url,opts)=>{
    requests.push(JSON.parse(opts.body));
    return Response.json({accepted:true});
  };
  const records=path+"records";
  const create=async(kind,data)=>(await call(records,{kind,data})).row;
  const lead=(name,index,consent=["Email"])=>create("lead",{name,email:"buyer"+index+"@example.invalid",score:80,consent,created:"2026-01-10"});
  const rule=await create("followup",{name:"New enquiries",trigger:"lead",mode:"active",channel:"Email",subject:"Hello {name}",message:"Info",delay:0});
  const start={confirmed:true,recordId:rule.id,version:rule.version,enable:true};
  await lead("Earlier",1);
  await call(path+"followups",{...start,confirmed:false},403);
  await call(path+"followups",start);
  assert.deepEqual(runner.list(id,(await call("overview")).user.id),[rule.id]);
  await lead("New",2);
  await lead("Blocked",3,[]);
  const removed=await lead("Removed",4);
  await call(records,{...removed,data:{...removed.data,consent:[]}},200,"PUT");
  await Promise.all([runner.tick(),runner.tick()]);
  await runner.tick();
  assert.deepEqual(requests,[{action:"message.send",channel:"Email",to:"buyer2@example.invalid",message:"Info",subject:"Hello New"}]);
  const updated=(await call(records,{...rule,data:{...rule.data,message:"Updated"}},200,"PUT")).row;
  await lead("Next",5);
  await runner.tick();
  assert.equal(requests.length,1);
  await call(path+"followups",start,409);
  await call(path+"followups",{...start,version:updated.version});
  await lead("Expired",6);
  await db.run("UPDATE sessions SET expires=0");
  await runner.tick();
  assert.equal(requests.length,1);
});
