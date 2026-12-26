import {check,id,now,rate,digest} from "./core.js";
import {captureLead} from "../shared/business-leads.js";
const escape = s => (typeof s==="string"?s:"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const reply=(body,status=200)=>new Response(body,{status,headers:{
  "content-type":"text/html; charset=utf-8","cache-control":"no-store","referrer-policy":"same-origin",
  "x-content-type-options":"nosniff","x-robots-tag":"noindex, nofollow",
  "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
}});

// This capability URL reveals only the owner's explicitly published form fields.
// No scripts, session privileges, dashboard data or CRM records are exposed.
export async function leadForm(req,db,env,key){
  check(/^[a-f0-9]{64}$/.test(key)&&["POST","GET"].includes(req.method),404,"Form unavailable.");
  const grant="FROM business_records r JOIN user_integrations i ON i.id=r.integration WHERE r.kind='leadForm' AND r.form_token=? AND i.module_id='buma-business' AND i.enabled=1";
  const row=await db.one("SELECT r.id,r.version,r.data "+grant,key);
  check(row,404,"Form unavailable.");
  row.data=JSON.parse(row.data);
  const form=row.data;
  check(form.published===true,404,"Form unavailable.");
  const url=new URL(req.url);
  const lang=url.searchParams.get("lang");
  const ms=lang==="ms"||(!lang&&/^ms/i.test(req.headers.get("accept-language")||""));
  const t=(a,b)=>ms?b:a;
  let done=false,error=false;
  if(req.method==="POST"){
    check(req.headers.get("origin")===url.origin&&req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"),403,"Use the published form.");
    const raw=await req.text();
    check(raw.length<16000,413,"Form too large.");
    const fields=new URLSearchParams(raw);
    await rate(db,"lead:"+await digest(key+":"+(env.CLIENT_IP||"local")),12,60000);
    const price=fields.get("budget")?.trim()||"0";
    let lead;
    try{
      if(!/^\d{1,8}(\.\d{1,2})?$/.test(price)||fields.get("company_site"))throw Error();
      lead=captureLead(row,{name:fields.get("name"),phone:fields.get("phone"),email:fields.get("email"),
        answer:fields.get("answer"),budgetSen:Math.round(Number(price)*100),intent:fields.get("intent"),consent:fields.getAll("consent")});
    }catch{error=true}
    if(lead){
      const inputId=fields.get("entry");
      check(/^[\da-f-]{36}$/.test(inputId||""),400,"Open a fresh copy of this form.");
      const saved = await db.run("INSERT OR IGNORE INTO business_records(id,integration,kind,data,updated,source_key) SELECT ?,r.integration,'lead',?,?,? "+grant+" AND r.version=?",
        id(),JSON.stringify(lead),now(),await digest(key+inputId),key,row.version);
      check(saved.meta.changes||await db.one("SELECT id FROM business_records WHERE integration=(SELECT r.integration "+grant+") AND kind='lead' AND source_key=?",key,await digest(key+inputId)),409,"This form changed. Please reopen it.");
      done=true;
    }
  }
  const body=done?'<div class="ok">✓</div><p>'+escape(form.thanks||t("Thanks. Your enquiry has been received.","Terima kasih. Pertanyaan anda telah diterima."))+'</p>':
    '<p>'+escape(form.welcome)+'</p>'+(error?'<p class="error">'+t("Check your name, contact details, budget and permissions.","Semak nama, maklumat hubungan, bajet dan kebenaran anda.")+'</p>':'')+
    '<form method="post"><input type="hidden" name="entry" value="'+id()+'"><input type="text" hidden tabindex="-1" name="company_site" autocomplete="off">'+
    '<label>'+t("Name","Nama")+'<input required name="name" maxlength="100" autocomplete="name"></label>'+
    '<p>'+t("Enter a phone number or an email address.","Masukkan nombor telefon atau alamat e-mel.")+'</p>'+
    '<label>'+t("Phone","Telefon")+'<input name="phone" type="tel" maxlength="40" autocomplete="tel"></label>'+
    '<label>'+t("Email","E-mel")+'<input name="email" type="email" maxlength="254" autocomplete="email"></label>'+
    '<label>'+escape(form.question||t("How can we help?","Bagaimana kami boleh membantu?"))+'<textarea name="answer" rows="3" maxlength="1200"></textarea></label>'+
    '<label>'+t("Budget in RM (optional)","Bajet dalam RM (pilihan)")+'<input name="budget" type="number" min="0" max="99999999.99" step=".01"></label>'+
    '<label>'+t("When do you need this?","Bilakah anda memerlukannya?")+'<select name="intent"><option value="later">'+t("Just exploring","Masih meninjau")+'</option><option value="month">'+t("This month","Bulan ini")+'</option><option value="now">'+t("Now","Sekarang")+'</option></select></label>'+
    '<p>'+t("I agree to marketing messages via these channels (optional).","Saya bersetuju menerima mesej pemasaran melalui saluran ini (pilihan).")+'</p>'+
    ["WhatsApp","Email","SMS"].map(c=>'<label class="channel"><input type="checkbox" name="consent" value="'+c+'"> '+c+'</label>').join('')+
    '<p>'+t("Your details will go to the owner of this form to handle your enquiry.","Maklumat anda akan dihantar kepada pemilik borang ini untuk menguruskan pertanyaan anda.")+'</p>'+
    '<button>'+t("Send enquiry","Hantar pertanyaan")+'</button></form>';
  return reply('<!doctype html><html lang="'+(ms?'ms':'en')+'"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>'+escape(form.name)+'</title><style>'+
    '*{box-sizing:border-box}body{background:#f6f7fa;color:#172336;font:15px/1.55 system-ui;margin:0;padding:18px}main{max-width:546px;background:white;border:1px solid #e3e7ef;border-radius:22px;padding:clamp(19px,5vw,36px);margin:3vh auto;overflow-wrap:anywhere}a{float:right;color:#245bdd}h1{font-size:27px;line-height:1.2;margin-top:24px}p{color:#526077;white-space:pre-line}label{display:block;margin:14px 0;font-weight:550}input:not([type=checkbox]),textarea,select,button{display:block;width:100%;font:inherit;border-radius:11px;padding:12px;background:#f8fafc;border:1px solid #d9e0ec;margin-top:7px;color:inherit}input[hidden]{display:none!important}.channel{display:inline-flex;gap:6px;margin:0 17px 7px 0}button{background:#245bdd;color:white;cursor:pointer;font-weight:600}b{color:#245bdd}.error{color:#aa1835}.ok{color:#149671;font-size:36px}</style><main><b>Buma Business</b><a href="?lang='+t("ms","en")+'">'+t("BM","EN")+'</a><h1>'+escape(form.name)+'</h1>'+body+'</main></html>',error?400:200);
}
