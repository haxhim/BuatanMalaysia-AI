import React, { useRef, useState } from "react";
import { Send } from "lucide-react";
import { useSales } from "./SuiteSalesUI.jsx";

export function Delivery({row,lead}) {
  if (!row) return null;
  return <Confirm key={[row.id,row.version,lead?.id,lead?.version].join("/")} {...{row,lead}}/>;
}

function Confirm({row,lead}) {
  const {business,t,store}=useSales();
  const [review,setReview]=useState(false);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const seen=store.rows.find(r=>r.kind==="delivery" && r.data.recordId===row.id &&
    (lead ? r.data.leadId===lead.id : r.data.version===row.version));
  async function send(){
    if(lock.current)return;
    lock.current=true;
    setBusy(true);
    setError("");
    try{
      await business.deliver({recordId:row.id,version:row.version,leadId:lead?.id,leadVersion:lead?.version,confirmed:true});
    }catch(e){setError(e.message)}
    finally{
      await store.refresh().catch(()=>{});
      lock.current=false;
      setBusy(false);
    }
  }
  if(seen)return <p role="status">{t(seen.data.status==="accepted"
    ? "Accepted by the connector. Check delivery in your provider account."
    : "Delivery unconfirmed. Check your provider before taking any further action.")}</p>;
  return <div className="sx-actions">
    {review ? <>
      <p>{t(lead ? "Send this message and the selected contact address to your configured provider now?" :
        "Share the ad brief, copy and budget with your configured provider as a paused draft?")}</p>
      <button type="button" disabled={busy||store.busy} onClick={send}>{t(busy?"Sending…":"Confirm handoff")}</button>
      <button type="button" disabled={busy} onClick={()=>setReview(false)}>{t("Cancel")}</button>
    </> : <button type="button" onClick={()=>setReview(true)}><Send size={15}/>{t(lead?"Send via connector":"Send paused draft")}</button>}
    {error&&<p role="alert">{t(error)}</p>}
  </div>;
}
