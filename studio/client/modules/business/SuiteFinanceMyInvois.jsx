import React, { useState } from "react";
import { Check, Download, ExternalLink, RefreshCcw, Save, Send } from "lucide-react";
import { money, posted } from "./SuiteFinanceMath.js";
import { checkInvoice, myInvoisDocument, statesMY } from "./SuiteFinanceUBL.js";
import { Button, Field, HostSetup, Table, download, useFinance } from "./SuiteFinanceUI.jsx";

function Party({ supplier, data, change, locked }) {
  const { t } = useFinance();
  const field = (key,label,attributes = {}) => <Field label={label} value={data[key]} change={value =>
    change({ ...data, [key]: key === "tin" ? value.toUpperCase().trim() : value })} required {...attributes}/>;
  return <fieldset className="bf-card bf-grid" disabled={locked}>
    <h3 className="bf-wide">{t(supplier ? "Supplier details" : "Buyer details")}</h3>
    {field("name","Registered name",{ maxLength: 300 })}
    {field("tin","TIN",{ maxLength: 14 })}
    {field("idType","ID type",{ options: ["BRN","NRIC","PASSPORT","ARMY"].map(id => [id,id]) })}
    {field("registration","Registration or ID number",{ maxLength: 20 })}
    {field("phone","Phone with country code",{ placeholder: "+60…", maxLength: 16 })}
    {field("sst","SST registration",{ required: false, maxLength: 35 })}
    {supplier && <>
      {field("ttx","Tourism tax registration",{ required: false, maxLength: 17 })}
      {field("msic","MSIC code",{ maxLength: 5, inputMode: "numeric" })}
      {field("activity","Business activity",{ wide: true, maxLength: 300 })}
    </>}
    {field("address","Address",{ wide: true })}
    {field("city","City",{ maxLength: 50 })}
    {field("state","State",{ options: [["",t("Choose a state")], ...statesMY] })}
    {field("postcode","Postcode",{ required: false, maxLength: 5, inputMode: "numeric" })}
  </fieldset>;
}

function Prepare({ initial, profile, setProfile }) {
  const { t, run, save, business } = useFinance();
  const [row, setRow] = useState(initial);
  const d = row.data, prior = d.einvoice || {};
  const [supplier, setSupplier] = useState(prior.supplier || profile?.data || { idType: "BRN", name: d.seller || "" });
  const [buyer, setBuyer] = useState(prior.buyer || { idType: "BRN", name: d.party });
  const [codes, setCodes] = useState(prior.codes || d.items.map(() => ""));
  const [timestamp, setTimestamp] = useState(prior.issuedAt || "");
  const [checked, setChecked] = useState(!!prior.issuedAt);
  const [note, setNote] = useState("");
  const [unsaved, setUnsaved] = useState(null);
  const errors = checkInvoice(d, supplier, buyer, codes);
  const doc = timestamp && !errors.length && myInvoisDocument(d, supplier, buyer, codes, timestamp);
  const result = unsaved || prior.result;
  const submitted = !!result?.uuid;
  function update(setter, value) {
    setTimestamp(""); setChecked(false); setNote(""); setter(value);
  }
  async function persist(extra = {}) {
    const next = await save(row.kind, { ...d, einvoice: { ...prior, supplier, buyer, codes, issuedAt: timestamp, ...extra } }, row);
    setRow(next);
    return next;
  }
  async function remote() {
    if (!submitted && (!doc || !window.confirm(t("Send this document and both parties’ details to the MyInvois test environment?")))) return;
    // Reserve the exact reviewed draft before any network submission. A stale revision prevents sending.
    const current = submitted ? row : await persist();
    let response;
    try {
      response = await business.myInvoisSandbox(submitted
        ? { action: "status", uuid: result.uuid }
        : { action: "submit", number: d.number, document: doc });
    } catch (error) {
      const attempts = [...(prior.attempts || []), { at: new Date().toISOString(), status: error.message }].slice(-20);
      setRow(await save(row.kind, { ...current.data, einvoice: { ...current.data.einvoice, attempts } }, current));
      throw error;
    }
    setUnsaved(response);
    const attempts = [...(prior.attempts || []), { at: new Date().toISOString(), status: response.status }].slice(-20);
    setRow(await save(row.kind, { ...current.data, einvoice: { ...current.data.einvoice, attempts, result: response } }, current));
    setUnsaved(null);
  }
  return <>
    <div className="bf-card bf-stack">
      <div className="bf-split">
        <h3>{d.number} · {money(d.amountSen)}</h3>
        <span className="bf-tag">{t("Sandbox only")}</span>
      </div>
      <p>{t("Prepare an unsigned MyInvois 1.0 invoice for one Malaysian buyer. Review uses the current UTC issue time. Empty tax registration fields export as NA.")}</p>
      <div className="bf-actions">
        <a target="_blank" rel="noreferrer" href="https://sdk.myinvois.hasil.gov.my/documents/invoice-v1-0/">
          {t("LHDN field guide")} <ExternalLink size={13} /></a>
        <a target="_blank" rel="noreferrer" href="https://sdk.myinvois.hasil.gov.my/codes/classification-codes/">
          {t("Classification codes")} <ExternalLink size={13} /></a>
      </div>
      <HostSetup />
      {result && <div role="status">
        <strong>{t("Sandbox status")} · {t(result.status)}</strong>
        <p>UUID · {result.uuid}</p><p>{t("Submission ID")} · {result.submissionUid}</p>
        {unsaved && <p className="bf-alert">{t("Keep these references. The response has not been saved yet.")}</p>}
      </div>}
      {prior.attempts?.length > 0 && <details><summary>{t("Recent attempts")}</summary>
        <Table headers={["Time (UTC)","Status"]} rows={prior.attempts.map(a => [a.at,t(a.status)])} /></details>}
      {submitted && <Button label="Check sandbox status" icon={RefreshCcw} onClick={() => run(remote)} />}
    </div>
    <Party supplier data={supplier} change={p => update(setSupplier,p)} locked={submitted} />
    {!submitted && <div className="bf-actions">
      <Button icon={Save} label="Save supplier for reuse" onClick={() => run(async () => {
        setProfile(await save("finance_profile", supplier, profile));
        setNote("Supplier details saved.");
      })} />
      {note && <small role="status">{t(note)}</small>}
    </div>}
    <Party data={buyer} change={p => update(setBuyer,p)} locked={submitted} />
    <section className="bf-card bf-stack">
      <h3>{t("Classification codes")}</h3>
      {d.items.map((item,i) => <div key={i} className="bf-split">
        <span>{item.description} · {money(item.amountSen)}</span>
        <Field label="Classification" required inputMode="numeric" maxLength={3} disabled={submitted}
          value={codes[i]} change={value => update(setCodes,codes.map((c,j) => i === j ? value : c))} />
      </div>)}
      {checked && errors.length > 0 && <ul className="bf-alert" role="alert">{errors.map(e => <li key={e}>{t(e)}</li>)}</ul>}
      {!submitted && <div className="bf-actions">
        <Button label="Check and review" icon={Check} primary onClick={() => {
          setChecked(true);
          setTimestamp(new Date().toISOString());
        }} />
        <Button label="Save details" icon={Save} onClick={() => run(async () => {
          await persist(); setNote("Invoice details saved.");
        })} />
      </div>}
      {doc && <>
        <p>{t("Local field checks passed. Only MyInvois can confirm validation.")} · {timestamp}</p>
        <details><summary>{t("Inspect UBL JSON")}</summary><pre>{JSON.stringify(doc,null,2)}</pre></details>
        <div className="bf-actions">
          <Button label="Download JSON" icon={Download} onClick={() =>
            download(d.number + ".json", JSON.stringify(doc), "application/json")} />
          {!submitted && <Button label="Send to sandbox" icon={Send} onClick={() => run(remote)} />}
        </div>
      </>}
    </section>
  </>;
}

export default function MyInvois() {
  const { rows, t, openTool } = useFinance();
  const [selected, setSelected] = useState("");
  const [profile, setProfile] = useState(() => rows.find(r => r.kind === "finance_profile"));
  const invoices = rows.filter(row => row.kind === "invoice" && posted(row.data));
  const row = invoices.find(r => r.id === selected) || invoices[0];
  return <>
    <div className="bf-split">
      {row ? <Field label="Issued invoice" options={invoices.map(r => [
        r.id, r.data.number + " · " + r.data.party + " · " + t(r.data.einvoice?.result?.status || "Unsubmitted"),
      ])} value={row.id} change={setSelected} /> : <p>{t("Issue an invoice to prepare an e-Invoice.")}</p>}
      <Button label="Invoices & quotes" onClick={() => openTool("invoices")} />
    </div>
    {row ? <Prepare key={row.id} initial={row} profile={profile} setProfile={setProfile} /> : <HostSetup />}
  </>;
}
