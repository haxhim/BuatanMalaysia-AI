import {deliver} from "./business-delivery.js";
import {check,fail,rate,json,now,digest,string} from "./core.js";
import {validRaster} from "../shared/upload-image.js";
import {boundedBytes} from "./binary-body.js";

const sandbox="https://preprod-api.myinvois.hasil.gov.my";
const configError="Configure the connector for this Business workspace on the Studio host.";
const remoteError="The service could not confirm this request. Check the connection and try again.";
const uncertain="The submission is unconfirmed. Check the MyInvois sandbox before retrying.";
const authorization = new Map();

async function request(url,options){
  try{
    const res=await fetch(url,{...options,redirect:"error",signal:AbortSignal.timeout(15000)});
    const text=new TextDecoder().decode(await boundedBytes(res,2*1024*1024,remoteError,remoteError));
    const data=JSON.parse(text);
    check(res.ok&&data&&typeof data==="object",502,remoteError);
    return data;
  }catch{fail(502,remoteError)}
}

// Resolve only a file already found in the configured chat's pending updates.
// Never accept file IDs, URLs or paths from the dashboard.
async function telegramImage(key,file) {
  const limit=4*1024*1024;
  const error="Telegram photo unavailable. Upload a JPG, PNG or WebP receipt locally.";
  const data=await request("https://api.telegram.org/bot"+key+"/getFile",{
    method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({file_id:file.file_id})
  });
  const path=data.result?.file_path;
  check(data.ok===true && typeof path==="string" && /^(?:photos|documents)\/[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(path) &&
    (data.result.file_size||0)<=limit,502,error);
  try{
    const res=await fetch("https://api.telegram.org/file/bot"+key+"/"+path,{redirect:"error",signal:AbortSignal.timeout(15000)});
    check(res.ok,502,error);
    const bytes=await boundedBytes(res,limit,error,error);
    const mime=["image/jpeg","image/png","image/webp"].find(type=>validRaster(bytes,type));
    check(mime,502,error);
    let binary="";
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return json({mime,base64:btoa(binary)});
  }catch{fail(502,error)}
}

// A read-only peek at pending updates for a dedicated bot. Do not advance its
// offset, reset its webhook, send replies or expose bot tokens and file URLs.
async function telegram(env,photoId){
  const key=env.BUSINESS_TELEGRAM_BOT_TOKEN,chat=env.BUSINESS_TELEGRAM_CHAT_ID;
  check(/^\d{4,20}:[a-zA-Z0-9_-]{20,150}$/.test(key||"")&&/^-?\d+$/.test(chat||""),503,configError);
  const data=await request("https://api.telegram.org/bot"+key+"/getUpdates",{
    method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({timeout:0,limit:100})
  });
  check(data.ok===true&&Array.isArray(data.result),502,remoteError);
  const messages=[];
  for(const update of data.result){
    const message=update?.message;
    if(!message||String(message.chat?.id)!==chat||!Number.isSafeInteger(update.update_id)||!Number.isSafeInteger(message.date))continue;
    const text=message.caption||message.text||"";
    const photo=(Array.isArray(message.photo)?message.photo:[])
      .filter(f=>f?.file_id && (f.file_size||0)<=4*1024*1024)
      .sort((a,b)=>b.width*b.height-a.width*a.height)[0] ||
      (["image/jpeg","image/png","image/webp"].includes(message.document?.mime_type) &&
        message.document.file_id && message.document.file_size<=4*1024*1024 ? message.document : null);
    if(photoId!==undefined){
      if(photo && photoId===String(update.update_id))return telegramImage(key,photo);
      continue;
    }
    if(typeof text!=="string"||(!photo && !text.trim()))continue;
    const item={id:String(update.update_id),text:text.slice(0,4096),date:new Date(message.date*1000+28800000).toISOString().slice(0,10)};
    const file=message.document?.file_name||(message.photo?.length?"photo.jpg":null);
    if(typeof file==="string")item.file={name:file.slice(0,140)};
    if(photo)item.photo=true;
    messages.push(item);
  }
  check(photoId===undefined,404,"Telegram photo unavailable. Upload a JPG, PNG or WebP receipt locally.");
  return json({messages});
}

async function auth(env){
  const client=env.BUSINESS_MYINVOIS_CLIENT_ID,secret=env.BUSINESS_MYINVOIS_CLIENT_SECRET;
  check(client&&secret,503,configError);
  const key=await digest(JSON.stringify([client,secret]));
  const cached=authorization.get(key);
  if(cached?.expiry>now())return cached.value;
  const data=await request(sandbox+"/connect/token",{
    method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({client_id:client,client_secret:secret,grant_type:"client_credentials",scope:"InvoicingAPI"})
  });
  check(typeof data.access_token==="string"&&data.access_token.length>0,502,remoteError);
  authorization.clear();
  authorization.set(key,{value:data.access_token,expiry:now()+Math.max(0,Math.min(Number(data.expires_in)||0,3600)-60)*1000});
  return data.access_token;
}
const identifier=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{8,60}$/.test(id);
const scope="SELECT id FROM user_integrations WHERE id=? AND owner=? AND enabled=1 AND module_id='buma-business'";
async function myInvois(key,body,{db,u,env}){
  const headers=async()=>({"Content-Type":"application/json",Accept:"application/json",Authorization:"Bearer "+await auth(env)});
  if(body.action==="status"){
    check(identifier(body.uuid),400,"Invalid document reference.");
    const row=await db.one("SELECT number,submission FROM business_sandbox_invoices WHERE integration IN ("+scope+") AND uuid=?",key,u.id,body.uuid);
    check(row,404,"Sandbox submission unavailable.");
    const data=await request(sandbox+"/api/v1.0/documents/"+body.uuid+"/details",{headers:await headers()});
    check(data.uuid===body.uuid&&(!data.submissionUid||data.submissionUid===row.submission)&&["Submitted","Valid","Invalid","Cancelled"].includes(data.status),502,remoteError);
    return json({status:data.status,uuid:data.uuid,submissionUid:row.submission});
  }
  check(body.action==="submit",400,"Invalid request.");
  const number=string(body.number,"invoice number",50),doc=body.document,invoice=doc?.Invoice?.[0];
  const row=await db.one("SELECT data FROM business_records WHERE integration IN ("+scope+") AND kind='invoice' AND scope_key=?",key,u.id,number.toLowerCase());
  const original=row&&JSON.parse(row.data);
  check(original?.type==="invoice"&&original.number===number&&["issued","partial","paid"].includes(original.status)
    &&Array.isArray(doc?.Invoice)&&doc.Invoice.length===1&&invoice?.ID?.[0]?._===number
    &&invoice.InvoiceTypeCode?.[0]?._==="01"&&invoice.InvoiceTypeCode[0].listVersionID==="1.0"
    &&invoice.DocumentCurrencyCode?.[0]?._==="MYR"&&Array.isArray(invoice.InvoiceLine)&&invoice.InvoiceLine.length
    &&Math.round(invoice.LegalMonetaryTotal?.[0]?.TaxInclusiveAmount?.[0]?._*100)===original.amountSen,400,"Check the invoice number, type and total.");
  const raw=JSON.stringify(doc),bytes=new TextEncoder().encode(raw);
  check(bytes.length<=300*1024,413,"The invoice is too large.");
  const documentHash=await digest(raw);
  const earlier=await db.one("SELECT uuid,submission,document_hash FROM business_sandbox_invoices WHERE integration=? AND number=?",key,number);
  if(earlier){
    check(earlier.uuid&&earlier.document_hash===documentHash,409,uncertain);
    return json({submissionUid:earlier.submission,uuid:earlier.uuid,status:"Submitted"});
  }
  const authHeaders=await headers();
  let binary="";
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  const order={documents:[{format:"JSON",documentHash,document:btoa(binary),codeNumber:number}]};
  const reserved=await db.run("INSERT OR IGNORE INTO business_sandbox_invoices(number,document_hash,created,integration) SELECT ?,?,?,id FROM user_integrations WHERE id IN ("+scope+")",number,documentHash,now(),key,u.id);
  check(reserved.meta.changes,409,uncertain);
  // No retries after ambiguous delivery. Never treat HTTP acceptance as tax validation.
  const data=await request(sandbox+"/api/v1.0/documentsubmissions/",{method:"POST",headers:authHeaders,body:JSON.stringify(order)}).catch(()=>fail(502,uncertain));
  const submission=data.submissionUid||data.submissionUID;
  const accepted=data.acceptedDocuments?.find(item=>item.invoiceCodeNumber===number);
  if(!accepted&&data.rejectedDocuments?.some(item=>item.invoiceCodeNumber===number)){
    await db.run("DELETE FROM business_sandbox_invoices WHERE integration=? AND number=? AND document_hash=? AND uuid IS NULL",key,number,documentHash);
    fail(422,"The sandbox rejected this invoice. Check the details before resubmitting.");
  }
  check(identifier(submission)&&identifier(accepted?.uuid),502,uncertain);
  const saved=await db.run("UPDATE business_sandbox_invoices SET uuid=?,submission=? WHERE integration IN ("+scope+") AND number=? AND document_hash=?",accepted.uuid,submission,key,u.id,number,documentHash);
  check(saved.meta.changes,409,uncertain);
  return json({submissionUid:submission,uuid:accepted.uuid,status:"Submitted"});
}

export async function businessConnector(key,action,body,ctx){
  const {req,db,u,env}=ctx;
  check(!env.HOSTED&&u.institution==="personal"&&u.role!=="guest"&&req.method==="POST"&&body.confirmed===true&&
    env.installationControl?.localRequest(req,env.CLIENT_IP),403,"Use this connector from the local Business dashboard.");
  check(key===env.BUSINESS_INTEGRATION_ID&&await db.one(scope,key,u.id),403,configError);
  await rate(db,"business-connector:"+action+":"+u.id,15,60000);
  if(action==="followups"){
    check(env.businessFollowups,503,configError);
    return env.businessFollowups.action(key,body,ctx);
  }
  if(action==="delivery")return deliver(key,body,ctx);
  if(action==="telegram-receipts")return telegram(env,body.photoId);
  return myInvois(key,body,ctx);
}
