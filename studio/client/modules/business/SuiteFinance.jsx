import React, { useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { todayMY } from "./model.js";
import { FinanceContext } from "./SuiteFinanceUI.jsx";
import Documents from "./SuiteFinanceDocuments.jsx";
import MyInvois from "./SuiteFinanceMyInvois.jsx";
import { Banking, Reports } from "./SuiteFinanceReports.jsx";
import "./SuiteFinance.css";

const pages = { einvoice: MyInvois, banking: Banking, reports: Reports };

export default function SuiteFinance({ store, ...props }) {
  const { tool, t } = props;
  const Page = pages[tool] || Documents;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const message = useRef(null);
  const locked = busy || store.loading || store.busy;
  async function run(action) {
    if (working.current || locked) return;
    working.current = true;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (e) {
      setError(e.message || "Could not save. Your draft is still here.");
      requestAnimationFrame(() => message.current?.scrollIntoView({ block: "nearest" }));
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  const accounts = new Set([t("Bank"),t("Cash")]);
  for (const { kind, data } of store.rows) {
    if (kind === "bank") accounts.add(data.account);
    if (["invoice","bill","receipt"].includes(kind)) for (const p of data.payments || []) accounts.add(p.account);
  }
  return <FinanceContext.Provider value={{ ...props, ...store, today: todayMY(), run, locked }}>
    <section className="bm-business bf-finance" aria-busy={locked}>
      <datalist id="bf-accounts">{[...accounts].filter(Boolean).map(a => <option key={a} value={a}/>)}</datalist>
      {error && <div className="bf-alert bf-split" role="alert" ref={message}>
        <span><AlertCircle size={16} /> {t(error)}</span>
        <button type="button" aria-label={t("Close")} onClick={() => setError("")}><X size={15}/></button>
      </div>}
      <fieldset disabled={locked} className="bf-stack bf-content"><Page /></fieldset>
    </section>
  </FinanceContext.Provider>;
}
