import React, { useEffect, useRef, useState } from "react";
import { Check, FileDown, Landmark, Link2Off, Upload } from "lucide-react";
import { makeId, parseRM } from "./model.js";
import { asCsv, journal, money, parseStatement, report, sum } from "./SuiteFinanceMath.js";
import { PrintedDocument } from "./SuiteFinanceDocuments.jsx";
import { Button, Field, Figures, Output, Table, download, useFinance } from "./SuiteFinanceUI.jsx";

function numeric(value) {
  return typeof value === "number" ? value / 100 : value;
}

function display(value) {
  return typeof value === "number" ? money(value) : value;
}

function ImportStatement({ done }) {
  const { t, rows, run, save } = useFinance();
  const [account, setAccount] = useState(t("Bank"));
  const [opening, setOpening] = useState("0.00");
  const [closing, setClosing] = useState("");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const items = parseStatement(text);
  const amount = value => {
    const abs = parseRM(value.replace(/^-/,""));
    return abs === null ? null : value.startsWith("-") ? -abs : abs;
  };
  const start = amount(opening), end = amount(closing);
  const computed = items && start !== null ? start + sum(items) : null;
  const difference = computed !== null && end !== null ? end - computed : null;
  async function submit() {
    if (!account.trim() || !items || items.length > 300 || computed === null || (closing && difference !== 0))
      throw new Error("Check the account, opening balance, closing balance and statement rows.");
    const input = JSON.stringify([account.trim().toLowerCase(), items]);
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    const fingerprint = Array.from(new Uint8Array(hash),v => v.toString(16).padStart(2,"0")).join("");
    if (rows.some(r => r.kind === "bank" && r.data.fingerprint === fingerprint))
      throw new Error("This statement has already been imported.");
    const lines = items.map(item => ({ ...item, id: makeId() }));
    const data = { account: account.trim(), fileName, fingerprint, lines, openingSen: start, closingSen: computed };
    if (new TextEncoder().encode(JSON.stringify(data)).length > 65536)
      throw new Error("Split this statement into smaller files and try again.");
    done(await save("bank",data));
  }
  return <form className="bf-grid bf-card" onSubmit={e => { e.preventDefault(); run(submit); }}>
    <div className="bf-wide bf-split">
      <h3>{t("Import statement")}</h3>
      <Button label="CSV template" icon={FileDown} onClick={() =>
        download("statement.csv",asCsv([["Date","Description","Amount"]]),"text/csv")} />
    </div>
    <Field label="Bank account" value={account} list="bf-accounts" required change={setAccount} />
    <Field label="Opening balance (RM)" required value={opening} change={setOpening}/>
    <Field label="Closing balance (optional)" value={closing} change={setClosing} />
    <label className="bf-field"><span>{t("CSV or TSV file")}</span>
      <input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" onChange={e => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (file) run(async () => {
          if (file.size > 200000) throw new Error("Split this statement into smaller files and try again.");
          setText(await file.text()); setFileName(file.name.slice(0,150));
        });
      }}/>
    </label>
    <Field wide multiline label="Statement rows" placeholder={"Date,Description,Amount\n2026-01-01,INV-001,120.00"}
      maxLength={200000} value={text} change={v => { setText(v); setFileName(""); }} />
    <p className="bf-wide">{t("Use up to 300 rows with Date, Description and signed Amount, or separate Debit and Credit columns. Dates can be YYYY-MM-DD or DD/MM/YYYY.")}</p>
    {text && !items && <p role="alert" className="bf-wide bf-alert">{t("Check all statement rows. No lines will be skipped.")}</p>}
    {items && <div className="bf-wide bf-stack">
      <Figures values={[["Rows",items.length], ["Calculated balance",computed !== null ? money(computed) : "—"],
        ["Difference",difference !== null ? money(difference) : "—"]]} />
      <Table headers={["Date","Reference","Amount"]} rows={items.map(i => [i.date,i.reference,money(i.amountSen)])} />
      <div><Button label="Import statement" icon={Check} type="submit" primary /></div>
    </div>}
  </form>;
}

function Match({ line, used, match, cash, account }) {
  const { t, run, save, remove } = useFinance();
  const [selected, setSelected] = useState("");
  const candidates = cash.filter(p => p.amountSen === line.amountSen && !used.has(p.id) &&
    p.account.toLowerCase() === account.toLowerCase()).sort((a,b) =>
    Math.abs(Date.parse(line.date) - Date.parse(a.date)) - Math.abs(Date.parse(line.date) - Date.parse(b.date)));
  const payment = candidates.find(p => p.id === selected);
  if (match) return <Button label="Unmatch" icon={Link2Off} onClick={() => run(() => remove(match))} />;
  if (!candidates.length) return <small>{t("No matching payment")}</small>;
  return <div className="bf-actions">
    <select aria-label={t("Payment") + " · " + line.reference} value={payment?.id || ""} onChange={e => setSelected(e.target.value)}>
      <option value="">{t("Choose payment")}</option>
      {candidates.map(p => <option key={p.id} value={p.id}>{p.date} · {p.number} · {p.party}</option>)}
    </select>
    <Button label="Match" disabled={!payment} onClick={() => run(() =>
      save("bank_match", { lineId: line.id, paymentId: payment.id }))} />
  </div>;
}

function Voucher({ payment }) {
  const { t } = useFinance();
  const ref = useRef(null);
  const number = (payment.amountSen > 0 ? "RC-" : "PV-") + payment.id.slice(-10).toUpperCase();
  return <details className="bf-setup">
    <summary>{number} · {payment.number} · {money(payment.amountSen)}</summary>
    <article ref={ref} className="bf-stack">
      <h3>{t(payment.amountSen > 0 ? "Payment receipt" : "Payment voucher")} · {number}</h3>
      <p>{payment.date} · {payment.party} · {payment.number}</p>
      <Figures values={[["Account",payment.account],["Amount",money(Math.abs(payment.amountSen))]]}/>
      <p>{payment.reference}</p>
    </article>
    <Output content={ref} name={number}/>
  </details>;
}

export function Banking() {
  const { t, rows, openTool } = useFinance();
  const statements = rows.filter(r => r.kind === "bank");
  const matches = rows.filter(r => r.kind === "bank_match");
  const used = new Set(matches.map(r => r.data.paymentId));
  const byLine = new Map(matches.map(r => [r.data.lineId,r]));
  const { cash } = journal(rows);
  const [adding, setAdding] = useState(!statements.length);
  const [selected, setSelected] = useState("");
  const ref = useRef(null);
  const current = (statements.find(r => r.id === selected) || statements[0])?.data;
  const payments = new Map(cash.map(p => [p.id, p]));
  const lines = current?.lines.map(line => {
    const match = byLine.get(line.id);
    const payment = payments.get(match?.data.paymentId);
    return [line.date,line.reference,line.amountSen,payment?.number || t("Unmatched"),
      <Match key={line.id} line={line} used={used} cash={cash} match={match} account={current.account} />];
  }) || [];
  const headers = ["Date","Reference","Amount","Document"];
  const pending = current?.lines.filter(line => !payments.has(byLine.get(line.id)?.data.paymentId)) || [];
  return <>
    <div className="bf-split">
      <div className="bf-actions">
        {current && <Button label={adding ? "Back" : "Import statement"} icon={Upload} primary onClick={() => setAdding(!adding)} />}
        <Button label="Invoices & quotes" onClick={() => openTool("invoices")} />
        <Button label="Expenses & bills" onClick={() => openTool("bills")} />
      </div>
      {!!current && !adding && <Field label="Statement" options={statements.map(r => [r.id,
        r.data.account + " · " + (r.data.fileName || r.data.lines[0].date) + " · " + money(r.data.closingSen)])}
        value={statements.find(r => r.id === selected)?.id || statements[0].id} change={setSelected}/>}
    </div>
    {adding || !current ? <ImportStatement done={row => { setSelected(row.id); setAdding(false); }} /> : <>
      <section ref={ref} className="bf-card bf-stack">
        <h3><Landmark size={18}/>{current.account} · {t("Reconciliation")}</h3>
        <Figures values={[["Opening balance", money(current.openingSen)],["Closing balance",money(current.closingSen)],
          ["Unmatched", pending.length], ["Unmatched amount", money(sum(pending, p => Math.abs(p.amountSen)))]]} />
        <p>{t("Match each line to a recorded payment from the same account for the same signed amount. Imports never post income or spending.")}</p>
        <Table headers={[...headers,"Action"]} rows={lines.map(line => [...line.slice(0,4).map(display),<div className="bf-skip" key="control">{line[4]}</div>])} />
      </section>
      <Output content={ref} name={"reconciliation-" + current.account} headers={headers} rows={lines.map(line => line.slice(0,4).map(numeric))} />
    </>}
    <section className="bf-stack">
      <h3>{t("Receipts and vouchers")} · {cash.length}</h3>
      {cash.length ? cash.map(p => <Voucher key={p.id} payment={p}/>) : <p>{t("Record a payment or expense to create a voucher.")}</p>}
    </section>
  </>;
}

function Summary({ totals, title }) {
  const { t } = useFinance();
  return <section className="bf-stack">
    <h3>{t(title)}</h3>
    {totals.map(([name,amount]) => <div className="bf-split bf-total" key={name}>
      <span>{t(name)}</span><strong>{money(amount)}</strong>
    </div>)}
  </section>;
}

function SourceDocument({ data, close }) {
  const ref = useRef(null), content = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} aria-label={data.number} onClose={close} className="bf-dialog">
    <div className="bf-stack">
      <div className="bf-split">
        <Output content={content} name={data.number} />
        <Button label="Close" onClick={() => ref.current.close()} />
      </div>
      <article className="bf-stack" ref={content}><PrintedDocument data={data}/></article>
    </div>
  </dialog>;
}

const reportNames = {
  income: "Profit and loss", balance: "Balance sheet", ledger: "General ledger",
  ageing: "Ageing", tax: "SST worksheet", movement: "Cash movement",
};
export function Reports() {
  const { rows, books, today, t, openArea } = useFinance();
  const [type, setType] = useState("income");
  const [start, setStart] = useState(today.slice(0,7) + "-01");
  const [end, setEnd] = useState(today);
  const [include, setInclude] = useState(false);
  const [detail, setDetail] = useState(null);
  const documents = new Map(rows.filter(r => ["invoice","receipt","bill"].includes(r.kind)).map(r => [r.id,r.data]));
  const [query, setQuery] = useState("");
  const content = useRef(null);
  const ledger = journal(rows,include ? books : null);
  const r = report(ledger, start, end);
  const { revenue, expenses, net, cash, receivables, payables, sst, earnings, assets, liabilities } = r;
  const salesTax = sum(r.taxes.filter(e => e.sale),e => e.taxSen);
  const purchasesTax = sum(r.taxes.filter(e => !e.sale),e => e.taxSen);
  const isBalance = type === "balance" || type === "ageing";
  const totals = {
    income: [["Revenue",revenue],["Expenses",expenses],["Net profit",net]],
    balance: [["Cash",cash],["Receivables",receivables],["Assets",assets],["Payables",payables],["SST on sales",sst],
      ["Liabilities",liabilities],["Cumulative earnings",earnings],["Liabilities and equity",liabilities + earnings]],
    ageing: [["Receivables",receivables],["Payables",payables]],
    tax: [["SST on sales",salesTax],["Supplier SST",purchasesTax]],
    movement: [["Cash in",sum(r.movement.filter(p => p.amountSen > 0))],["Cash out",-sum(r.movement.filter(p => p.amountSen < 0))],
      ["Net cash movement",sum(r.movement)]],
    ledger: [],
  }[type];
  const reportRows = {
    income: () => [["Document","Date","Account","Amount"], r.entries.flatMap(e => {
      const income = e.credit === "Revenue" || e.debit === "Revenue";
      if (!income && e.debit !== "Expenses" && e.credit !== "Expenses") return [];
      return [[e.id,e.number,e.date,t(income ? "Revenue" : e.category || "Expenses"),
        (e.credit === "Revenue" || e.debit === "Expenses" ? 1 : -1) * e.amountSen]];
    })],
    balance: () => [["Account","Balance"],totals.map(([name,value]) => [null,t(name),value])],
    ledger: () => [["Document","Date","Party","Debit","Credit","Amount"],r.entries.map(e =>
      [e.id,e.number,e.date,e.party,t(e.debit),t(e.credit),e.amountSen])],
    ageing: () => [["Document","Party","Account","Due date","Age","Balance"],r.ageing.map(e =>
      [e.id,e.number,e.party,t(e.sale ? "Receivables" : "Payables"),e.due,t(e.bucket),e.amountSen])],
    tax: () => [["Document","Date","Tax type","Rate (%)","Before tax","SST"],r.taxes.map(e =>
      [e.id,e.number,e.date,t(e.taxType),e.rate,e.baseSen,e.taxSen])],
    movement: () => [["Document","Date","Party","Account","Amount"],r.movement.map(e =>
      [e.sourceId,e.number,e.date,e.party,e.account || t("Business records"),e.amountSen])],
  };
  const [headers, lines] = reportRows[type]();
  const visible = lines.filter(row => row.slice(1).join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const period = isBalance ? t("As at") + " " + end : start + " – " + end;
  const csv = [
    [t(reportNames[type]),period], ...(type === "balance" ? [] : totals.map(([name,value]) => [t(name),numeric(value)])),
    [], headers.map(h => t(h)), ...visible.map(line => line.slice(1).map(numeric)),
  ];
  return <>
    <div className="bf-split">
      <div className="bf-actions">
        <Field label="Report" options={reportNames} value={type} change={v => { setType(v); setQuery(""); }}/>
        {!isBalance && <Field label="From" value={start} type="date" max={end} change={setStart} />}
        <Field label={isBalance ? "As at" : "To"} value={end} type="date" change={setEnd} />
      </div>
      <Button label="Business records" onClick={() => openArea("records")}/>
    </div>
    <div className="bf-stack">
      <label className="bf-check"><input type="checkbox" checked={include} onChange={e => setInclude(e.target.checked)} />
        {t("Include separate Business records")}</label>
      <p>{t("Reports start from zero and use document dates. Include older records only if they do not duplicate invoices or bills. Older payments use the record date.")}</p>
    </div>
    {(!end || (!isBalance && (!start || start > end))) ? <p className="bf-alert">{t("Choose a valid reporting period.")}</p> : <>
      <article className="bf-card bf-stack" ref={content}>
        <div className="bf-split"><h2>{t(reportNames[type])}</h2><strong>{period}</strong></div>
        <small>{t(include ? "Finance and Business records" : "Finance documents only")} · MYR</small>
        {type === "balance" ? <>
          <div className="bf-columns">
            <Summary title="Assets" totals={totals.slice(0,3)} />
            <Summary title="Liabilities and equity" totals={totals.slice(3)} />
          </div>
          <p>{t("This working balance sheet covers recorded transactions only. It excludes opening balances, inventory and unrecorded accounts.")}</p>
        </> : <>
          {!!totals.length && <Figures values={totals.map(([k,v]) => [k,money(v)])} />}
          {type === "tax" && <p>{t("This worksheet lists invoice tax and supplier tax separately by document date. Check rates, timing and filing requirements with Customs.")}
            {" "}<a href="https://mysst.customs.gov.my/" target="_blank" rel="noreferrer">MySST</a></p>}
          <div className="bf-split">
            <h3>{t("Source entries")} · {visible.length}</h3>
            <input type="search" className="bf-skip" placeholder={t("Filter entries")} aria-label={t("Filter entries")} value={query}
              onChange={e => setQuery(e.target.value)} />
          </div>
          {query && <p>{t("Totals cover the full period. Entry filter")} · {query}</p>}
          <Table headers={headers} rows={visible.map(([id,number,...cells]) => [
            documents.has(id) ? <Button key="document" onClick={() => setDetail(documents.get(id))}>{number}</Button> : number,
            ...cells.map(display),
          ])} />
        </>}
      </article>
      {detail && <SourceDocument data={detail} close={() => setDetail(null)} />}
      <Output content={content} name={"Buma-" + type + "-" + end} headers={[]} rows={csv} />
    </>}
  </>;
}
