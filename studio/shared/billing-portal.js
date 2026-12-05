import { billingKind } from "./billing.js";
// Checkout uses the host SDK for quoted amounts, verified receipts and provider redirects.
const words = {
  offers: ["Plans and access", "Pelan dan akses"],
  purchase: ["Fieldbook checkout", "Pembayaran buku nota"],
  receipt: ["Payment receipt", "Resit bayaran"],
  working: ["Loading…", "Sedang memuatkan…"],
  free: [
    "Community access is free. A pass adds the workshop materials listed below.",
    "Akses komuniti adalah percuma. Pas membuka bahan bengkel yang disenaraikan di bawah.",
  ],
  period: ["days of access", "hari akses"],
  once: ["One-time payment", "Bayaran sekali"],
  buy: ["Pay with CHIP", "Bayar melalui CHIP"],
  preview: [
    "Open the published app to make a payment. You can review the offer here.",
    "Buka aplikasi terbitan untuk membuat bayaran. Anda boleh menyemak tawaran di sini.",
  ],
  unavailable: [
    "Online payment is unavailable on this installation.",
    "Bayaran dalam talian belum tersedia pada pemasangan ini.",
  ],
  noPlans: ["No plans are available.", "Tiada pelan tersedia."],
  noEditions: [
    "No editions are available to purchase.",
    "Tiada edisi tersedia untuk dibeli.",
  ],
  login: ["Log in to purchase", "Log masuk untuk membeli"],
  email: ["Email", "E-mel"],
  password: ["Password", "Kata laluan"],
  name: ["Name", "Nama"],
  signup: ["Create an account", "Cipta akaun"],
  signed: ["Signed in as", "Log masuk sebagai"],
  active: ["Active access", "Akses aktif"],
  until: ["until", "sehingga"],
  renew: ["Current plan", "Pelan semasa"],
  home: ["Back to the app", "Kembali ke aplikasi"],
  library: ["Open the library", "Buka pustaka"],
  check: ["Check payment status", "Semak status bayaran"],
  amount: ["Amount", "Jumlah"],
  reference: ["Reference", "Rujukan"],
  plan: ["Plan", "Pelan"],
  edition: ["Edition", "Edisi"],
  ready: ["Opening checkout…", "Sedang membuka pembayaran…"],
  error: [
    "Could not complete the request. Please try again.",
    "Permintaan gagal diselesaikan. Cuba lagi.",
  ],
  loginError: [
    "Check your email and password.",
    "Semak e-mel dan kata laluan.",
  ],
  refresh: ["Refresh offers", "Muat semula tawaran"],
  paid: ["Payment verified", "Bayaran disahkan"],
  pending: ["Awaiting payment verification", "Menunggu pengesahan bayaran"],
  cancelled: ["Payment cancelled", "Bayaran dibatalkan"],
  failed: ["Payment unsuccessful", "Bayaran gagal"],
  review: ["Payment under review", "Bayaran dalam semakan"],
  expired: ["Payment expired", "Bayaran telah luput"],
  qty: ["Quantity", "Kuantiti"],
  initials: [
    "Debossed initials (optional, up to 3 letters)",
    "Parap bercetak lekuk (pilihan, sehingga 3 huruf)",
  ],
  fee: ["per copy for initials", "setiap naskhah untuk parap"],
  note: [
    "Delivery area or note (optional)",
    "Kawasan penghantaran atau catatan (pilihan)",
  ],
  shipping: [
    "The total covers the notebooks and any initials. Contact the seller for delivery arrangements.",
    "Jumlah ini meliputi buku nota dan parap yang dipilih. Hubungi penjual untuk urusan penghantaran.",
  ],
  total: ["Notebook subtotal", "Subjumlah buku nota"],
  signinFirst: [
    "Sign in before choosing a paid plan.",
    "Log masuk sebelum memilih pelan berbayar.",
  ],
  recorded: ["View payment status", "Lihat status bayaran"],
  date: ["Expiry", "Tarikh luput"],
  accessHint: [
    "Access updates after the host verifies the payment with CHIP.",
    "Akses dikemas kini selepas hos mengesahkan bayaran dengan CHIP.",
  ],
};
const word = (key, language) => words[key][language === "ms" ? 1 : 0];
export function billingSection(language, kind, options = {}) {
  const title =
    options.title || word(kind === "sale" ? "purchase" : "offers", language);
  return `<section class="bill-panel" data-billing-root data-kind="${kind}" data-signup="${options.signup || ""}" data-library="${options.library || ""}">
    <h1 data-bill-title>${title}</h1><div data-bill-content></div><p data-bill-status role="status" aria-live="polite">${word("working", language)}</p></section>`;
}

export const billingStyles = `
.bill-panel{--bill-line:color-mix(in srgb,currentColor 24%,transparent);font-size:1rem;line-height:1.55;max-width:53rem;margin:2.25rem auto 4rem}.bill-panel h1{font-size:clamp(2.4rem,6vw,5.3rem);line-height:1.02;letter-spacing:-.055em;margin:.2rem 0 2rem}.bill-panel h2,.bill-panel h3{line-height:1.2;letter-spacing:-.035em;margin:.15rem 0 .8rem}.bill-panel [hidden]{display:none!important}.bill-panel label{display:grid;gap:.35rem;font-weight:650}.bill-panel input,.bill-panel select,.bill-panel textarea{min-width:0;width:100%;box-sizing:border-box;font:inherit;border:1px solid var(--bill-line);background:#fff;color:#192421;border-radius:.3rem;padding:.65rem .75rem}.bill-panel input:focus-visible,.bill-panel select:focus-visible,.bill-panel textarea:focus-visible,.bill-panel button:focus-visible,.bill-panel a:focus-visible{outline:3px solid #1b7286;outline-offset:3px}.bill-panel button,.bill-link{background:#1b3934;color:white;border:1px solid #1b3934;border-radius:.25rem;font:inherit;font-weight:650;padding:.62rem 1rem;text-decoration:none;cursor:pointer;display:inline-block;line-height:1.45}.bill-panel button:disabled{opacity:.55;cursor:auto}.bill-panel .bill-secondary{background:transparent;color:inherit;border-color:var(--bill-line)}.bill-card{border-top:1px solid var(--bill-line);padding:1.3rem 0;margin-top:.75rem}.bill-price{font-size:clamp(1.65rem,4vw,2.5rem);font-weight:650;letter-spacing:-.05em}.bill-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:1rem;align-items:end}.bill-form .bill-span{grid-column:1/-1}.bill-form button,.bill-form a{justify-self:start}.bill-panel .bill-note{font-size:.92rem;max-width:60ch}.bill-panel [data-bill-status]{min-height:1.5rem;font-weight:650}.bill-panel [data-bill-status][data-error=true]{color:#a33124}.bill-panel .bill-summary{margin:.5rem 0}.bill-panel dl{display:grid;grid-template-columns:max-content 1fr;gap:.6rem 1.25rem;margin:1.15rem 0}.bill-panel dd{margin:0;overflow-wrap:anywhere}.bill-panel .bill-actions{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center}
`;

export function billingScript(language) {
  const labels = Object.fromEntries(
    Object.keys(words).map((key) => [key, word(key, language)]),
  );
  return (
    "(function(){\nconst w=" +
    JSON.stringify(labels, null, 2) +
    ";\n" +
    workflow +
    "\n})();\n"
  );
}
const workflow = String.raw`
const root=document.querySelector("[data-billing-root]"),sdk=window.StudioApp;
if (!root || !sdk?.request) return;
const content=root.querySelector("[data-bill-content]"), status=root.querySelector("[data-bill-status]"), heading=root.querySelector("[data-bill-title]");
const locale=document.documentElement.lang==="ms"?"ms-MY":"en-MY", query=new URLSearchParams(sdk.query||"");
const money=sen=>new Intl.NumberFormat(locale,{style:"currency",currency:"MYR"}).format(sen/100);
let options={}, user=null, sending=false, prior="", attempt="";
function node(tag,text,cls){const e=document.createElement(tag); if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn,cls){const b=node("button",text,cls);b.type="button";b.addEventListener("click",fn);return b;}
function link(text,url){const a=node("a",text,"bill-link bill-secondary");a.href=url;return a;}
function say(text="",bad=false){status.textContent=text;status.dataset.error=String(bad);}
function field(form,label,name,type="text",attrs={}){
 const l=node("label",label),e=node(type==="select"?"select":type==="textarea"?"textarea":"input");
 if(e.tagName==="INPUT")e.type=type;e.name=name;Object.assign(e,attrs);l.append(e);form.append(l);return e;
}
function identifier(){return typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");}
function expires(value){const n=Number(value);const date=new Date(Number.isFinite(n)&&n>0&&n<100000000000?n*1000:value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(date):"";}
function accessLine(access){if(!access)return "";const end=expires(access.expires);return w.active+" · "+String(access.plan)+(end?" "+w.until+" "+end:"");}
async function pay(details, sourceButton){
 if(sending)return;sending=true;sourceButton.disabled=true;say(w.ready);
 const finger=JSON.stringify(details);if(prior!==finger || !attempt){attempt=identifier();prior=finger;}
 try{
  const result=await sdk.request("billing.checkout",{...details,requestId:attempt});
  if(!result?.payment?.id)throw new Error();
  const url="billing-portal.html?id="+encodeURIComponent(result.payment.id);
  if(result.checkoutUrl){content.append(link(w.recorded,url));sdk.checkout(result.checkoutUrl);say("");}
  else await sdk.navigate(url);
 }catch{say(w.error,true);const retry=button(w.refresh,load,"bill-secondary");if(!root.querySelector("[data-reload-offers]")){retry.dataset.reloadOffers="";content.append(retry);}}
 finally{sending=false;sourceButton.disabled=false;}
}
function loginBox(){
 const section=node("section",null,"bill-card");section.append(node("h2",w.login));
 const f=node("form",null,"bill-form");f.dataset.ready="true";
 const email=field(f,w.email,"email","email",{required:true,autocomplete:"email",maxLength:254}),pass=field(f,w.password,"password","password",{required:true,autocomplete:"current-password",maxLength:200});
 const submit=node("button",w.login);submit.type="submit";f.append(submit);
 if(root.dataset.signup)f.append(link(w.signup,root.dataset.signup));section.append(f);
 f.addEventListener("submit",async e=>{e.preventDefault();if(submit.disabled||!f.reportValidity())return;submit.disabled=true;
 try{await sdk.request("login",{email:email.value,password:pass.value});f.reset();await load();}
 catch{say(w.loginError,true);}finally{submit.disabled=false;}});return section;
}
function plans(){
 if(!user)content.append(loginBox());else content.append(node("p",w.signed+" "+user.email));
 if(options.access)content.append(node("p",accessLine(options.access),"bill-summary"));
 const list=Array.isArray(options.plans)?options.plans:[];
 if(!list.length){content.append(node("p",w.noPlans));return;}
 for(const plan of list){
  const card=node("article",null,"bill-card"), price=node("p",money(plan.price)+" · "+plan.days+" "+w.period,"bill-price");
  card.append(node("h2",plan.name),price,node("p",plan.description),node("p",w.once,"bill-note"));
  const b=button(options.access?.plan===plan.id?w.renew:w.buy,()=>pay({kind:"plan",plan:plan.id,quotedTotal:plan.price},b));
  b.disabled=!user||!options.chip||options.preview||options.access?.plan===plan.id;card.append(b);
  if(!user)card.append(node("p",w.signinFirst,"bill-note")); content.append(card);
 }
}
async function sale(){
 let editions=[];try{editions=(await sdk.request("content.list",{collection:"editions"})).items||[];}catch{}
 if(!editions.length){content.append(node("p",w.noEditions));return;}
 const f=node("form",null,"bill-form");f.dataset.ready="true";
 const selected=field(f,w.edition,"edition","select",{required:true});for(const e of editions)selected.add(new Option(e.name,e.id));
 const qty=field(f,w.qty,"quantity","number",{min:1,max:10,step:1,required:true,value:"1"}),initials=field(f,w.initials,"initials","text",{maxLength:3,pattern:"[A-Za-z]{1,3}",placeholder:"AB"});
 const fee=node("p",null,"bill-note");f.append(fee);
 const name=field(f,w.name,"name","text",{required:true,maxLength:100,autocomplete:"name"}),email=field(f,w.email,"email","email",{required:true,maxLength:254,autocomplete:"email"});
 const note=field(f,w.note,"note","textarea",{maxLength:800}),total=node("output",null,"bill-price bill-span"),submit=node("button",w.buy);
 total.setAttribute("aria-live","polite");submit.type="submit";f.append(node("p",w.shipping,"bill-note bill-span"),total,submit);
 function quote(){const ed=editions.find(e=>e.id===selected.value);const price=qty.valueAsNumber*(ed.price+(initials.value.trim()?ed.initialsPrice:0));fee.textContent=money(ed.initialsPrice)+" "+w.fee;total.textContent=w.total+" · "+(qty.validity.valid?money(price):"—");return price;}
 initials.addEventListener("input",()=>{initials.value=initials.value.toUpperCase();});f.addEventListener("input",quote);submit.disabled=!options.chip||options.preview;quote();
 f.addEventListener("submit",e=>{e.preventDefault();if(!submit.disabled&&f.reportValidity())pay({kind:"sale",edition:selected.value,quantity:qty.valueAsNumber,initials:initials.value.trim().toUpperCase(),name:name.value.trim(),email:email.value.trim(),note:note.value.trim(),quotedTotal:quote()},submit);});content.append(f);
}
async function receipt(id){
 heading.textContent=w.receipt;say(w.working);content.replaceChildren();
 try{
  const {payment,access}=await sdk.request("billing.status",{id});
  const state={paid:w.paid,pending:w.pending,new:w.pending,creating:w.pending,cancelled:w.cancelled,canceled:w.cancelled,failed:w.failed,expired:w.expired,payment_review:w.review}[payment.status]||w.pending;
  const dl=node("dl");const pairs=[[w.reference,payment.reference||payment.id],[w.amount,money(payment.total)]];
  if(payment.item)pairs.push([payment.kind==="sale"?w.edition:w.plan,typeof payment.item==="string"?payment.item:payment.item.name||""]);
  for(const [k,v]of pairs){dl.append(node("dt",k),node("dd",v));}
  content.append(node("h2",state),dl);
  if(access)content.append(node("p",accessLine(access)));
  const actions=node("div",null,"bill-actions");if(payment.status==="paid"&&root.dataset.library)actions.append(link(w.library,root.dataset.library));
  actions.append(button(w.check,()=>receipt(id),"bill-secondary"));content.append(actions);say("");
 }catch{say(w.error,true);content.append(button(w.check,()=>receipt(id),"bill-secondary"));}
}
async function load(){
 const id=query.get("id");if(id)return receipt(id);
 content.replaceChildren();say(w.working);
 try{
  [options,user]=await Promise.all([sdk.request("billing.options"),sdk.request("session").then(r=>r.user)]);
  if(root.dataset.kind==="sale")await sale();else plans();
  if(!options.chip||options.preview)content.append(node("p",options.preview?w.preview:w.unavailable,"bill-note"));
  say("");
 }catch{say(w.error,true);content.append(button(w.refresh,load,"bill-secondary"));}
}
load();`;

const virtualPage = "pages/billing-portal.html";
export function billingPortalFiles(files, template) {
  const kind = billingKind(files, template);
  if (!kind || Object.hasOwn(files, virtualPage)) return files;
  const lang = /<html\b[^>]*\blang\s*=\s*["']ms/i.test(
    files["index.html"] || "",
  )
    ? "ms"
    : "en";
  const rawTitle =
    (files["index.html"] || "").match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1] ||
    "";
  const label = rawTitle
    .split(/\s[·|]\s/)
    .at(-1)
    .trim()
    .slice(0, 90);
  const brand = label
    ? label
        .replace(
          /&(?!(?:amp|quot|apos|lt|gt|#\d{1,7}|#x[0-9a-f]{1,6});)/gi,
          "&amp;",
        )
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
    : lang === "ms"
      ? "Portal aplikasi"
      : "Application portal";
  const title = word(kind === "sale" ? "purchase" : "offers", lang);
  let i = 0,
    js,
    css;
  do {
    const suffix = i ? "-" + i : "";
    js = "assets/studio-billing" + suffix + ".js";
    css = "assets/studio-billing" + suffix + ".css";
    i++;
  } while (Object.hasOwn(files, js) || Object.hasOwn(files, css));
  const page = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · ${brand}</title><link rel="stylesheet" href="../${css}"></head>
<body><header><a href="../index.html">${brand}</a></header><main>${billingSection(lang, kind, { signup: files["pages/signup.html"] ? "signup.html" : "", library: files["pages/library.html"] ? "library.html" : "" })}<p><a href="../index.html">← ${word("home", lang)}</a></p></main><script src="../${js}"></script></body></html>`;
  return {
    ...files,
    [virtualPage]: page,
    [js]: billingScript(lang),
    [css]:
      `*{box-sizing:border-box}body{margin:0;background:#f8f6ef;color:#1a322d;font:16px/1.55 system-ui,sans-serif}header{background:#18362e;color:white;padding:1.15rem max(5vw,calc((100% - 53rem)/2))}header a{font-size:1.25rem;font-weight:700;color:inherit;text-decoration:none}main{max-width:56rem;padding:1rem clamp(1rem,4vw,2rem) 4rem;margin:auto}a{color:inherit}` +
      billingStyles,
  };
}
