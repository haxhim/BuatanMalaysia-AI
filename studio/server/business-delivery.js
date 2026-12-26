import { check, digest, fail, id, json, now } from "./core.js";
import { boundedBytes } from "./binary-body.js";
import { audience, destination, followupQueue, outreachChannels, personalised } from "../shared/business-leads.js";

const conflict = "Check the saved version, delivery date and contact permissions.";
const uncertain = "Delivery unconfirmed. Check your provider before taking any further action.";
const scope = "SELECT id FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND module_id='buma-business'";
const today = () => new Date(Date.now()+8*3600000).toISOString().slice(0,10);
const text = value => typeof value === "string" && value.trim();

function adBrief(data) {
  const {channel,goal,offer,audience,copy,budgetSen,start,end,name} = data;
  check(data.status==="ready" && ["Facebook","Instagram","TikTok","Google","Threads"].includes(channel)
    && [name,copy].every(text) && Number.isSafeInteger(budgetSen) && budgetSen>0 &&
    Number.isSafeInteger(data.spendSen??0) && (data.spendSen??0)>=0 && (data.spendSen??0)<budgetSen,409,conflict);
  check([goal,offer,audience,start,end].every(x=>x==null || typeof x==="string"),400,conflict);
  return {action:"ad.draft",paused:true,channel,goal,offer,audience,copy,budgetSen,currency:"MYR",start,end,name};
}

export async function readAudience(db,key) {
  const rows=await db.all("SELECT id,version,kind,data FROM business_records WHERE integration=? AND kind IN ('deal','lead') ORDER BY updated DESC,id",key);
  for(const row of rows)row.data=JSON.parse(row.data);
  return {leads:rows.filter(row=>row.kind==="lead"),deals:rows.filter(row=>row.kind==="deal")};
}

async function campaignMessage(db,key,body,data,eventKey) {
  const {leadId,leadVersion}=body;
  const {channel,message,subject,date,recipients,mode,log}=data;
  check(typeof leadId==="string" && Number.isSafeInteger(leadVersion) && mode==="active"
    && outreachChannels.includes(channel)
    && text(message) && (channel!=="Email" || text(subject)),409,conflict);
  const {leads,deals}=await readAudience(db,key);
  let lead;
  if(eventKey){
    lead=followupQueue(data,leads,deals,today()).find(item=>item.key===eventKey && item.status==="due")?.lead;
  }else{
    check(/^\d{4}-\d\d-\d\d$/.test(date) && date<=today() && Array.isArray(recipients) &&
      recipients.includes(leadId) && !log?.[leadId],409,conflict);
    lead=audience(leads,deals,data).eligible.find(row=>row.id===leadId);
  }
  check(lead?.id===leadId && lead.version===leadVersion,409,conflict);
  check(lead && Array.isArray(lead.data.consent) && lead.data.consent.includes(channel),409,conflict);
  const to=destination(lead.data,channel);
  const fields=channel==="Email"?{subject:personalised(subject,lead.data)}:{};
  check(channel!=="Email" || (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) && !/[\r\n]/.test(fields.subject)),409,conflict);
  return {action:"message.send",channel,to,...fields,message:personalised(message,lead.data)};
}

// Invoked only through the installation's confirmed local connector. The
// browser cannot supply a destination URL, message body or provider token.
export function checkAdapter(env) {
  const url=env.BUSINESS_DELIVERY_URL, token=env.BUSINESS_DELIVERY_TOKEN;
  check(URL.canParse(url) && new URL(url).protocol==="https:" && !new URL(url).username &&
    !new URL(url).password && text(token),503,"Configure an HTTPS delivery connector on the Studio host.");
  return {url,token};
}

// Automated calls originate only in the local scheduler. The browser cannot
// choose an event key, bypass approval or supply an automatic grant.
export async function deliver(key,body,{env,db,u},grant){
  const {recordId,version,leadId}=body;
  const {url,token}=checkAdapter(env);
  const eventKey=grant?.eventKey;
  check(text(recordId) && Number.isSafeInteger(version),400,conflict);
  const row=await db.one("SELECT kind,data FROM business_records WHERE integration IN ("+scope+") AND id=? AND version=? AND kind IN ('ad','campaign','followup')",key,u.id,recordId,version);
  check(row && (row.kind==="followup" ? !!eventKey : !grant) && (row.kind!=="ad" || leadId===undefined),409,conflict);
  const data=JSON.parse(row.data);
  const isAd=row.kind==="ad";
  const payload=isAd?adBrief(data):await campaignMessage(db,key,body,data,eventKey);
  const trace={recordId,version,eventKey,...(isAd?{}:{leadId})};
  const ref=await digest(JSON.stringify([key,recordId,isAd?version:eventKey||leadId]));
  const target=isAd?null:await digest(JSON.stringify([recordId,payload.channel,payload.to,...(eventKey?[eventKey]:[])]));
  const receipt=id();
  // A single atomic reservation per ad version or campaign + contact. A
  // dropped connection after provider acceptance must never trigger a resend.
  const granted=await db.one("INSERT OR IGNORE INTO business_records(id,integration,kind,data,updated,scope_key,source_key) "+
    "SELECT ?,integration,'delivery',?,?,?,? FROM business_records WHERE integration IN ("+scope+") AND id=? AND version=?"+
    (isAd?"":" AND EXISTS(SELECT 1 FROM business_records WHERE integration=? AND kind='lead' AND id=? AND version=?)")+" RETURNING id",
    receipt,JSON.stringify({...trace,status:"pending"}),now(),ref,target,key,u.id,recordId,version,...(isAd?[]:[key,leadId,body.leadVersion]));
  check(granted,409,"Already handed off or the record changed. Refresh and check the provider.");
  if(!isAd){
    try{
      const checked=await campaignMessage(db,key,body,data,eventKey);
      check(JSON.stringify(checked)===JSON.stringify(payload),409,conflict);
      if(grant)check(await grant.valid(),409,conflict);
    }catch(error){
      await db.run("DELETE FROM business_records WHERE id=? AND kind='delivery' AND integration=?",receipt,key);
      throw error;
    }
  }
  let accepted=false;
  try{
    const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,"Idempotency-Key":ref},
      body:JSON.stringify(payload),redirect:"error",signal:grant?AbortSignal.any([grant.signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
    const result=JSON.parse(new TextDecoder().decode(await boundedBytes(response,16384,uncertain,uncertain)));
    accepted=response.ok && result?.accepted===true;
  }catch{ /* Ambiguous outcomes stay reserved. */ }
  const status=accepted?"accepted":"unknown";
  await db.run("UPDATE business_records SET data=?,updated=?,version=version+1 WHERE id=? AND kind='delivery' AND integration=?",
    JSON.stringify({...trace,status}),now(),receipt,key);
  if(!accepted)fail(502,uncertain);
  return json({status});
}
