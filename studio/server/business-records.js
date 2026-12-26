import {id,now,check,fail,token,json} from "./core.js";

const grant = "SELECT id FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND module_id='buma-business'";
const conflict = "This record changed. Refresh the dashboard and try again.";
const unique = "That record already exists. Refresh the dashboard and check the details.";
const fields = "id,kind,data,version,updated";
const decode = row => ({...row,data:JSON.parse(row.data)});
const object = value => value && typeof value === "object" && !Array.isArray(value);
const kinds = new Set([
  "employee","payroll","attendance","leave","claim","meeting","assessment","candidate","job","shift",
  "invoice","bill","bank_match","bank","receipt","finance_profile",
  "ad","creative","deal","lead","leadForm","chatDraft","followup","campaign"
]);

// Once staff records are final, enforce the same transition rules for clients
// with stale forms and for direct API requests. Keep the original amounts.
function reviewTransition(kind,previous,next){
  const locked="This record is final and cannot be changed.";
  if(kind==="payroll" && previous.status==="final")fail(409,locked);
  if(!["leave","claim"].includes(kind)||previous.status==="pending")return;
  const claim=kind==="claim";
  check(previous.status==="approved" && next?.status===(claim?"reimbursed":"cancelled"),409,locked);
  if(claim)check(typeof next.payment==="string" && next.payment.trim(),400,"Enter the reimbursement reference first.");
  const allowed=new Set(["review","history","status",...(claim?["payment"]:[])]);
  for(const field of new Set([...Object.keys(previous),...Object.keys(next)])){
    if(!allowed.has(field))check(JSON.stringify(previous[field])===JSON.stringify(next[field]),409,locked);
  }
}

function keys(kind,data) {
  const ref = value=>typeof value==="string"&&value.trim()?value.trim().toLowerCase():null;
  switch(kind){
    case "employee":return [ref(data.code),ref(data.candidateId)];
    case "payroll":return [data.employeeId&&data.month?JSON.stringify([data.employeeId,data.month]):null,null];
    case "attendance":return [data.status==="open"?ref(data.employeeId):null,null];
    case "invoice":return [ref(data.number),data.type==="invoice"?ref(data.dealId):null];
    case "bank_match":return [ref(data.lineId),ref(data.paymentId)];
    case "bank":return [ref(data.fingerprint),null];
    case "receipt":return [ref(data.telegramId),null];
    case "finance_profile":return ["profile",null];
    default:return [null,null];
  }
}

// Bind every operation to an enabled installation owned by the current session.
// Versions protect distinct rows without making unrelated edits conflict.
export async function businessRecords(key,b,{db,req,u,env}) {
  const params=[key,u.id];
  if(req.method==="GET"){
    const cursor=new URL(req.url).searchParams.get("after")||"";
    check(/^[a-zA-Z0-9-]{0,64}$/.test(cursor),400,"Invalid cursor.");
    const rows=await db.all("SELECT "+fields+" FROM business_records WHERE integration IN ("+grant+") AND id>? ORDER BY id LIMIT 51",...params,cursor);
    const page=rows.slice(0,50);
    const active=env.businessFollowups?.list(key,u.id) || [];
    return json({rows:page.map(decode).map(row=>row.kind==="followup"?{...row,automatic:active.includes(row.id)}:row),after:rows.length>50?page.at(-1).id:null});
  }
  const update=req.method==="PUT",remove=req.method==="DELETE";
  check(update||remove||req.method==="POST",405,"Method unavailable.");
  check(kinds.has(b.kind),400,"Invalid record type.");
  const {kind}=b;
  if(update||remove){
    check(typeof b.id==="string"&&b.id.length<=64&&Number.isSafeInteger(b.version)&&b.version>0,400,"Invalid record version.");
  }else check(!b.id&&!b.version,400,"Invalid record version.");
  const match="integration IN ("+grant+") AND id=? AND kind=? AND version=?";
  const where=[...params,b.id,kind,b.version];
  if((update||remove)&&["payroll","claim","leave"].includes(kind)){
    const old=await db.one("SELECT data FROM business_records WHERE "+match,...where);
    check(old,409,conflict);
    reviewTransition(kind,JSON.parse(old.data),remove?null:b.data);
  }
  if(remove){
    check(await db.one("DELETE FROM business_records WHERE "+match+" RETURNING id",...where),409,conflict);
    if(kind==="followup")env.businessFollowups?.stop(b.id);
    return json({ok:true});
  }
  check(object(b.data),400,"Invalid record data.");
  const data={...b.data};
  let formToken=null;
  if(kind==="leadForm"){
    delete data.token;
    if(data.published===true){
      check(typeof data.name==="string"&&data.name.trim()&&data.name.length<=160,400,"Check the form name.");
      const prior=update&&await db.one("SELECT form_token FROM business_records WHERE "+match,...where);
      data.token=formToken=prior?.form_token||token();
    }
  }
  const encoded=JSON.stringify(data);
  check(new TextEncoder().encode(encoded).length<=65536,413,"Each business record must be under 64 KB.");
  const [scope,source]=keys(kind,data);
  const values=[encoded,now(),scope,source,formToken];
  const row=update
      ?await db.one("UPDATE OR IGNORE business_records SET data=?,updated=?,scope_key=?,source_key=CASE WHEN kind='lead' THEN source_key ELSE ? END,form_token=?,version=version+1 WHERE "+match+" RETURNING "+fields,...values,...where)
      :await db.one("INSERT OR IGNORE INTO business_records(id,kind,data,updated,scope_key,source_key,form_token,integration) SELECT ?,?,?,?,?,?,?,id FROM user_integrations WHERE id IN ("+grant+") RETURNING "+fields,id(),kind,...values,...params);
  if(!row&&update)check(await db.one("SELECT id FROM business_records WHERE "+match,...where),409,conflict);
  check(row,409,unique);
  if(update && kind==="followup")env.businessFollowups?.stop(b.id);
  return json({row:decode(row)});
}
