import {check, json, now} from "./core.js";
import {cookieHash} from "./auth.js";
import {checkAdapter, deliver, readAudience} from "./business-delivery.js";
import {followupQueue, outreachChannels, triggerDate} from "../shared/business-leads.js";

const changed="This rule changed. Review it again before enabling automatic delivery.";
const today=()=>new Date(now()+28800000).toISOString().slice(0,10);

// An owner approves one exact rule in a local session. Keep that approval in
// memory only. Even a matching account in another installation has no grant.
export function createFollowups(){
  const grants=new Map();
  let running;
  function stop(recordId,expected){
    const current=grants.get(recordId);
    if(!current || (expected && expected!==current))return;
    grants.delete(recordId);
    current.controller.abort();
  }
  async function valid(g){
    const {db,u,env,key,recordId,version,session}=g;
    const row=await db.one(`SELECT 1 FROM sessions s JOIN users u ON u.id=s.user
      JOIN institutions org ON org.id=u.institution JOIN user_integrations i ON i.owner=u.id
      JOIN business_records r ON r.integration=i.id
      WHERE s.hash=? AND s.expires>? AND u.id=? AND u.disabled=0 AND org.id='personal' AND org.enabled=1
      AND i.id=? AND i.enabled=1 AND i.module_id='buma-business'
      AND r.kind='followup' AND r.id=? AND r.version=?`,
      session,now(),u.id,key,recordId,version);
    return !!row && grants.get(recordId)===g && env.BUSINESS_INTEGRATION_ID===key &&
      env.BUSINESS_DELIVERY_URL===g.url && env.BUSINESS_DELIVERY_TOKEN===g.token;
  }
  async function action(key,body,{db,env,u,req}){
    const {recordId,version,enable}=body;
    check(typeof recordId==="string" && typeof enable==="boolean" && Number.isSafeInteger(version),400,changed);
    const row=await db.one("SELECT data FROM business_records WHERE integration=? AND id=? AND version=? AND kind='followup'",key,recordId,version);
    check(row,409,changed);
    if(!enable){
      stop(recordId);
      return json({enabled:false});
    }
    const {url,token}=checkAdapter(env);
    const session=await cookieHash(req);
    const rule=JSON.parse(row.data);
    check(session && rule.mode==="active" && outreachChannels.includes(rule.channel) &&
      ["lead","won","due"].includes(rule.trigger) && typeof rule.message==="string" && rule.message.trim() &&
      (rule.channel!=="Email" || (typeof rule.subject==="string" && rule.subject.trim())),409,changed);
    const {leads,deals}=await readAudience(db,key);
    // Snapshot all matching triggers, even if these contacts are currently
    // opted out. Enabling a rule never sends old events retroactively.
    const seen=new Set();
    for(const event of rule.trigger==="lead"?leads:deals){
      const date=triggerDate(rule,event);
      if(date)seen.add(event.id+"/"+date);
    }
    stop(recordId);
    const g={db,env,u:{id:u.id},key,recordId,version,session,url,token,rule,seen,controller:new AbortController()};
    grants.set(recordId,g);
    if(!await valid(g)){
      stop(recordId,g);
      check(false,409,changed);
    }
    return json({enabled:true});
  }
  async function cycle(){
    for(const g of [...grants.values()]){
      const {key,recordId,version,db,rule,seen}=g;
      try{
        if(!await valid(g)){stop(recordId,g);continue}
        const {leads,deals}=await readAudience(db,key);
        const match=followupQueue(rule,leads,deals,today()).find(item=>item.status==="due" && !seen.has(item.key));
        if(!match)continue;
        if(!await valid(g)){stop(recordId,g);continue}
        seen.add(match.key);
        await deliver(key,{recordId,version,leadId:match.lead.id,leadVersion:match.lead.version},g,{
          eventKey:match.key,valid:()=>valid(g),signal:g.controller.signal
        });
      }catch{stop(recordId,g)}
    }
  }
  return {
    action,
    list(key,user){return [...grants.values()].filter(g=>g.key===key && g.u.id===user).map(g=>g.recordId)},
    stop,
    tick(){
      if(!grants.size)return;
      if(!running)running=cycle().finally(()=>{running=null});
      return running;
    },
    async close(session){
      for(const g of grants.values())if(!session||session===g.session)stop(g.recordId,g);
      if(!session)await running;
    }
  };
}
