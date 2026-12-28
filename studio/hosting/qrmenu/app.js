(()=>{
"use strict";
const $=id=>document.getElementById(id);
const num=n=>String(n).padStart(2,"0");
const money=n=>"RM "+(n/100).toFixed(2);
const escape=x=>String(x).replace(/[&<>"']/g,k=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[k]));
const art=window.RasaArt||RasaArt;
const paths={bowl:"M2 11h20c-1 6-4 9-10 9S3 17 2 11Zm5 11h10M8 8c3-3-3-3 0-6m5 6c3-3-3-3 0-6m5 6c3-3-3-3 0-6",bag:"M4 7h16l1 14H3L4 7Zm5 2V6a3 3 0 0 1 6 0v3",qr:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v2h-2zM21 14v3m0 4h-3v-2m-4 2v-1",plus:"M12 5v14M5 12h14",minus:"M5 12h14",close:"M6 6l12 12M18 6 6 18",arrow:"M4 12h15m-6-6 6 6-6 6",search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",receipt:"M5 22V2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2Zm4-12h6m-6 5h4",ok:"m4 12 5 5L20 6",clock:"M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0Zm-10-5v6l4 2",back:"M20 12H5m6-6-6 6 6 6",card:"M2 5h20v14H2zM2 10h20M6 15h3",kitchen:"M6 20h12v-9a4 4 0 1 0-3-7 5 5 0 0 0-7 0 4 4 0 1 0-2 7zm0-4h12",refresh:"M20 10A8 8 0 1 0 18 18M20 4v6h-6"};
const icon=name=>`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
let seat=Number(new URLSearchParams(StudioApp.query).get("table"));
if(!Number.isInteger(seat)||seat<1||seat>12)seat=1;
let ms=false,busy=false,data,view="",cat="all",selected,qty=1,option="regular",orderId="",method="online",note="",timer,loading=false;
const t=(en,bm)=>ms?bm:en;
const orderNumber=o=>"#"+o.id.slice(0,7).toUpperCase();
const table=()=>t("Table ","Meja ")+num(seat);
const when=n=>new Intl.DateTimeFormat(ms?"ms-MY":"en-MY",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kuala_Lumpur"}).format(n);
const status=s=>({pending:t("Awaiting payment","Menunggu bayaran"),declined:t("Payment declined","Bayaran ditolak"),cancelled:t("Cancelled","Dibatalkan"),paid:t("Paid","Dibayar"),preparing:t("Preparing","Sedang disediakan"),ready:t("Ready","Sedia dihidang"),served:t("Served","Dihidang")})[s];
const opt=(k)=>({regular:t("Regular","Biasa"),less:t("Less sugar","Kurang manis"),plain:t("No added sugar","Tanpa gula tambahan"),egg:t("Add fried egg","Tambah telur mata"),extra:t("Extra portion","Tambah hidangan")})[k];
const btn=(doit,label,cls="",attr="")=>`<button type="button" class="${cls}" data-act="${doit}" ${attr}>${label}</button>`;
const mini=(doit,key,label)=>btn(doit,icon(key),"mini",`aria-label="${label}"`);
const text=(x)=>`<p class="muted">${x}</p>`;
const empty=()=>`<div class="empty"><span>${icon("bag")}</span><h3>${t("Your basket is empty","Bakul anda kosong")}</h3>${text(t("Choose a dish to get started.","Pilih hidangan untuk bermula."))}</div>`;
const payName=m=>m==="online"?t("Online payment","Bayaran dalam talian"):t("Pay at counter","Bayar di kaunter");
const order=()=>data.orders.find(o=>o.id===orderId);
function toast(s){$("toast").textContent=s;$("toast").hidden=false;clearTimeout(timer);timer=setTimeout(()=>$("toast").hidden=true,3200);}
function header(){
 document.documentElement.lang=ms?"ms":"en";
 $("brand").innerHTML=`<i>${icon("bowl")}</i>QRMenu`;
 $("nav").innerHTML=btn("tables",icon("qr")+table(),"table")+btn("orders",icon("receipt")+t("Orders","Pesanan")+(data?.orders.length?" ("+data.orders.length+")":""),"history")+btn("lang",ms?"EN":"BM","lang");
 $("hero").innerHTML=`<div><span class="eyebrow">${t("MALAYSIAN KOPITIAM","KOPITIAM MALAYSIA")}</span><h1>Kedai Rasa</h1><span class="subtitle">${icon("clock")} 10–15 ${t("min","minit")} <b>·</b> ${t("Dine in","Makan di sini")}</span></div>${art.shop}`;
 $("glass").innerHTML=icon("search");$("title").textContent=t("Our menu","Menu kami");$("search").placeholder=t("Find a dish","Cari hidangan");$("search").setAttribute("aria-label",$("search").placeholder);
 $("footer").innerHTML=`<span>${t("Buma Serverless demo · No real charges","Demo Buma Serverless · Tiada caj sebenar")}</span>${btn("kitchen",icon("kitchen")+t("Kitchen demo","Demo dapur"),"link")}`;
}
function menu(){
 if(!data)return;
 const cats={all:t("All items","Semua"),main:t("Mains","Hidangan utama"),snack:t("Light bites","Snek"),drink:t("Drinks","Minuman"),sweet:t("Desserts","Pencuci mulut")};
 $("categories").innerHTML=Object.entries(cats).map(([k,l])=>btn("cat:"+k,l,cat===k?"on":"",`aria-pressed="${k===cat}"`)).join("");
 const q=$("search").value.trim().toLowerCase();
 const items=data.menu.filter(p=>(cat==="all"||cat===p.group)&&[p.name,p.en,p.ms].join(" ").toLowerCase().includes(q));
 $("products").innerHTML=items.map(p=>`<button class="product" data-act="item:${p.id}"><span class="food ${p.id}">${art.food(p.id)}</span><span class="info">${p.badge?`<small class="tag ${p.badge}">${p.badge==="best"?t("Bestseller","Terlaris"):t("Spicy","Pedas")}</small>`:""}<strong>${escape(p.name)}</strong><span class="desc">${escape(ms?p.ms:p.en)}</span><span class="price">${money(p.price)} <i>${icon("plus")}</i></span></span></button>`).join("")||`<div class="empty">${text(t("No dishes match your search.","Tiada hidangan ditemui."))}${btn("clear",t("Show all","Lihat semua"),"link")}</div>`;
}
const details=l=>`<span><strong>${escape(l.name)}</strong>${l.option!=="regular"?"<small>"+opt(l.option)+"</small>":""}</span>`;
const stepper=(n,key)=>`<div class="stepper">${mini(key+":-1","minus",t("Decrease","Kurangkan"))}<b>${n}</b>${mini(key+":1","plus",t("Increase","Tambah"))}</div>`;
const bill=o=>`<div class="lines">${o.lines.map(l=>`<div class="spread"><span>${l.quantity} × ${details(l)}</span><b>${money(l.price*l.quantity)}</b></div>`).join("")}</div><div class="spread total">${t("Total","Jumlah")}<b>${money(o.total)}</b></div>`;
function cart(inner=false){
 const c=data.cart,n=c.lines.reduce((a,l)=>a+l.quantity,0),last=data.orders.find(o=>!["served","cancelled"].includes(o.state));
 const html=`${last?btn("order:"+last.id,orderNumber(last)+" · "+status(last.state)+icon("arrow"),"track"):""}
 ${n?c.lines.map((l,i)=>`<div class="line"><div class="spread">${details(l)}<b>${money(l.price*l.quantity)}</b></div><div class="spread">${stepper(l.quantity,"change:"+i)}${btn("remove:"+i,t("Remove","Buang"),"link small")}</div></div>`).join("")+
 `<div class="spread total">${t("Total","Jumlah")}<b>${money(c.total)}</b></div>${btn("review",t("Review order","Semak pesanan")+icon("arrow"),"primary")}`:empty()}`;
 if(inner)return html;
 $("basket").innerHTML=`<div class="spread heading"><h2>${t("Your order","Pesanan anda")}</h2><span>${table()}</span></div>${html}<div class="hint">${icon("card")}${t("Test payments only","Bayaran ujian sahaja")}</div>`;
 $("mobile").innerHTML=n?btn("cart",icon("bag")+`<span>${t("View order","Lihat pesanan")} (${n})</span><b>${money(c.total)}</b>`,"primary"):last?btn("order:"+last.id,orderNumber(last)+" · "+status(last.state)+icon("arrow"),"primary"):"";
}
function choose(){
 const current=selected,adds=data.addons[current.group];
 return `<div class="food detail ${current.id}">${art.food(current.id)}</div>${text(escape(ms?current.ms:current.en))}
 ${Object.keys(adds).length>1?Object.entries(adds).map(([k,p])=>btn("opt:"+k,`<span>${opt(k)}</span>${p?"+"+money(p):""}`,"select "+(option===k?"selected":""))).join(""):""}
 <div class="spread qty">${t("Quantity","Kuantiti")}${stepper(qty,"qty")}</div>
 ${btn("add",t("Add to order","Tambah pesanan")+" · "+money((current.price+adds[option])*qty),"primary")}`;
}
function qr(){
 const m=tableCodes[seat-1];
 const d=m.map((row,y)=>[...row].map((v,x)=>v==="1"?`M${x} ${y}h1v1h-1z`:"").join("")).join("");
 return `<div class="qr"><svg role="img" aria-label="QR ${table()}" viewBox="-4 -4 ${m.length+8} ${m.length+8}" shape-rendering="crispEdges"><path fill="#061f1d" d="${d}"/></svg><strong>Kedai Rasa · ${table()}</strong>${text(t("Scan to open this table’s menu on your phone.","Imbas untuk membuka menu meja ini di telefon anda."))}</div><div class="tables">${tableCodes.map((_,i)=>btn("seat:"+(i+1),num(i+1),i+1===seat?"on":"")).join("")}</div>${text(t("Each table keeps a separate basket in this browser.","Setiap meja menyimpan bakul berasingan di pelayar ini."))}${btn("close",t("Continue at ","Teruskan di ")+table(),"primary")}`;
}
function review(){
 return `<span class="tag">${table()}</span>${bill(data.cart)}
 <label class="note">${t("Kitchen note (optional)","Nota dapur (pilihan)")}<textarea id="note" maxlength="120" placeholder="${t("e.g. Sambal on the side","cth. Asingkan sambal")}">${escape(note)}</textarea></label>
 <h3>${t("How will you pay?","Cara bayaran")}</h3>
 ${["online","counter"].map(k=>btn("method:"+k,payName(k),"select "+(method===k?"selected":""))).join("")}
 ${disclaimer()}${btn("submit",t("Place order","Hantar pesanan")+" · "+money(data.cart.total),"primary")}`;
}
function disclaimer(){return `<p class="notice">${t("Demo only. No money will be charged.","Demo sahaja. Tiada wang akan dicaj.")}</p>`}
function receipt(o){
 const open=["pending","declined"].includes(o.state),counter=o.method==="counter";
 return `<div class="spread"><strong>${orderNumber(o)} · ${table()}</strong><span class="tag">${status(o.state)}</span></div>
 ${text(when(o.created))}${bill(o)}
 ${o.note?text(escape(o.note)):""}
 <div class="spread meta"><span>${payName(o.method)}</span><b>${o.receipt||t("Unpaid","Belum dibayar")}</b></div>
 ${open?`${o.state==="declined"?text(t("Your payment didn’t go through. Try again.","Bayaran gagal. Cuba lagi.")):""}
 ${counter?text(t("Show this order number to the cashier. Use the demo counter to record a test payment.","Tunjukkan nombor pesanan kepada juruwang. Gunakan kaunter demo untuk merekodkan bayaran ujian.")):""}
 ${disclaimer()}${btn("pay",counter?t("Simulate counter payment","Simulasi bayaran kaunter"):t("Pay ","Bayar ")+money(o.total)+t(" · Test payment"," · Bayaran ujian"),"primary")}
 ${!counter&&o.state==="pending"?btn("decline",t("Test declined payment","Uji bayaran gagal"),"sub"):""}
 ${btn("cancel",t("Cancel order","Batal pesanan"),"link danger")}`:
 `${o.paid?`<div class="paid">${icon("ok")} ${t("Test payment received","Bayaran ujian diterima")}</div>`:""}
 <div class="timeline">${o.events.map(e=>`<div class="spread"><span>${status(e.state)}</span><small>${when(e.at)}</small></div>`).join("")}</div>
 ${o.paid?btn("kitchen",icon("kitchen")+t("Open kitchen demo","Buka demo dapur"),"sub"):""}${btn("close",t("Back to menu","Kembali ke menu"),"primary")}`}`;
}
function history(kitchen){
 const rows=data.orders.filter(o=>!kitchen||o.paid&&o.state!=="served");
 return `${text(table()+" · "+t("Only this browser’s demo orders","Hanya pesanan demo pelayar ini"))}${rows.map(o=>{
 const next={paid:["prepare",t("Start preparing","Mula memasak")],preparing:["ready",t("Mark ready","Sedia dihidang")],ready:["serve",t("Mark served","Selesai dihidang")]}[o.state];
 return `<section class="ticket">${btn("order:"+o.id,`<b>${orderNumber(o)}</b><span>${status(o.state)}</span>${icon("arrow")}`,"spread link")}${text(when(o.created))}${kitchen?bill(o)+(o.note?text(escape(o.note)):"")+btn(next[0]+":"+o.id,next[1],"primary"):`<b>${money(o.total)}</b>`}</section>`;
 }).join("")||text(kitchen?t("Paid orders will appear here.","Pesanan berbayar akan muncul di sini."):t("No orders at this table yet.","Belum ada pesanan di meja ini."))}
 ${btn("refresh",icon("refresh")+t("Refresh","Muat semula"),"sub")}${btn(kitchen?"orders":"close",kitchen?t("View orders","Lihat pesanan"):t("Back to menu","Kembali ke menu"),"link center")}`;
}
function sheet(kind){
 view=kind;
 if(!kind){$("sheet").close();return}
 const titles={item:selected?.name,cart:t("Your order","Pesanan anda"),tables:t("Table QR","QR meja"),review:t("Review order","Semak pesanan"),order:order()?.paid?t("Demo receipt","Resit demo"):t("Order details","Butiran pesanan"),orders:t("Your orders","Pesanan anda"),kitchen:t("Kitchen demo","Demo dapur")};
 const body=kind==="item"?choose():kind==="cart"?cart(true):kind==="tables"?qr():kind==="review"?review():kind==="order"?receipt(order()):history(kind==="kitchen");
 $("panel").innerHTML=`<div class="spread sheet-title">${kind==="review"?mini("cart","back",t("Back","Kembali")):""}<h2>${escape(titles[kind])}</h2>${mini("close","close",t("Close","Tutup"))}</div>${body}`;
 if(!$("sheet").open)$("sheet").showModal();
 $("sheet").scrollTop=0;
}
function draw(){header();menu();cart();sheet(view)}
async function api(action="state",body={},after,tableNo=seat){
 if(busy)return;
 busy=true;document.body.classList.add("busy");
 try{
  const value=await StudioApp.request("qr."+action,{seat:tableNo,...body});
  data=value;seat=tableNo;
  if(after)after(value);
  draw();
 }catch{
  if(!data)$("products").innerHTML=btn("retry",t("Retry loading menu","Cuba muat semula menu"),"sub");
  else if(action!=="state"){
   try{data=await StudioApp.request("qr.state",{seat});view="";draw()}catch{}
  }
  toast(t("Couldn’t update. Check your order and retry.","Gagal dikemas kini. Semak pesanan dan cuba lagi."));
 }finally{busy=false;document.body.classList.remove("busy")}
}
function edit(lines,returnTo){
 if(lines.some(l=>l.quantity>20))return toast(t("Maximum 20 per selection.","Maksimum 20 bagi setiap pilihan."));
 return api("cart",{rev:data.cart.rev,lines:lines.filter(l=>l.quantity>0).map(({id,option,quantity})=>({id,option,quantity}))},()=>{view=returnTo});
}
document.addEventListener("click",e=>{
 const target=e.target.closest("[data-act]");if(!target||busy)return;
 const [k,v,x]=target.dataset.act.split(":");
 if(k==="retry")return api();
 if(k==="lang"){ms=!ms;header();if(data)draw();return}
 if(!data)return;
 if(["cart","close","tables","review"].includes(k))return sheet(k==="close"?"":k);
 if(k==="clear"){$("search").value="";cat="all";return menu()}
 if(k==="cat"){cat=v;return menu()}
 if(k==="seat")return api("state",{},()=>{note="";orderId=""},Number(v));
 if(k==="item"){selected=data.menu.find(p=>p.id===v);qty=1;option="regular";return sheet("item")}
 if(k==="opt"){option=v;return sheet("item")}
 if(k==="qty"){qty=Math.min(20,Math.max(1,qty+Number(v)));return sheet("item")}
 if(k==="method"){method=v;return sheet("review")}
 if(["add","change","remove"].includes(k)){
  const lines=data.cart.lines.map(l=>({...l}));
  if(k==="add"){
   const item=lines.find(l=>l.id===selected.id&&l.option===option);
   if(item)item.quantity+=qty;else lines.push({id:selected.id,quantity:qty,option});
  }else lines[v].quantity=k==="remove"?0:lines[v].quantity+Number(x);
  return edit(lines,k==="add"?"":view);
 }
 if(k==="orders"||k==="kitchen"||k==="refresh")return api("state",{},()=>{if(k!=="refresh")view=k});
 if(k==="submit"){
  const requestId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
  return api("order",{requestId,total:data.cart.total,rev:data.cart.rev,note,method},r=>{orderId=r.changed;note="";view="order"});
 }
 if(k==="order"){orderId=v;return sheet("order")}
 if(["prepare","ready","serve"].includes(k))return api(k,{order:v});
 if(["pay","decline","cancel"].includes(k))return api(k,{order:orderId,total:order().total,method:order().method,simulation:true});
});
document.addEventListener("input",e=>{if(e.target.id==="note")note=e.target.value});
$("search").addEventListener("input",menu);
$("sheet").addEventListener("cancel",e=>{e.preventDefault();if(!busy)sheet("")});
$("sheet").addEventListener("click",e=>{if(e.target===$("sheet")&&!busy)sheet("")});
header();api();
})();
