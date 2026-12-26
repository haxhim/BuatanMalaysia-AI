import React, { createContext, useContext, useState } from "react";
import { Check, Copy, FileDown, Printer } from "lucide-react";
import { asCsv } from "./SuiteFinanceMath.js";

export const FinanceContext = createContext(null);
export const useFinance = () => useContext(FinanceContext);

export function Button({ label, icon: Icon, primary, children, ...props }) {
  const { t, locked } = useFinance();
  return <button type="button" className={primary ? "bf-primary" : ""} disabled={locked} {...props}>
    {Icon && <Icon size={16} aria-hidden="true" />}{label && t(label)}{children}
  </button>;
}

export function Field({ label, value, change, options, multiline, wide, ...props }) {
  const { t } = useFinance();
  const attrs = { value: value ?? "", onChange: e => change(e.target.value), ...props };
  const choices = options && (Array.isArray(options) ? options : Object.entries(options).map(([k, v]) => [k, t(v)]));
  return <label className={"bf-field" + (wide ? " bf-wide" : "")}>
    <span>{t(label)}{props.required && " *"}</span>
    {choices ? <select {...attrs}>{choices.map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
      : multiline ? <textarea rows={3} maxLength={1500} {...attrs} /> : <input maxLength={150} {...attrs} />}
  </label>;
}

export function Figures({ values }) {
  const { t } = useFinance();
  return <dl className="bf-figures">{values.map(([name, value]) => <div key={name}>
    <dt>{t(name)}</dt><dd>{value}</dd></div>)}</dl>;
}

export function Table({ headers, rows, empty = "No records in this period." }) {
  const { t } = useFinance();
  if (!rows.length) return <p className="bf-empty">{t(empty)}</p>;
  return <div className="bf-scroll"><table>
    <thead><tr>{headers.map((h,i) => <th key={i} scope="col">{t(h)}</th>)}</tr></thead>
    <tbody>{rows.map((r,i) => <tr key={i}>{r.map((v,j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function download(filename, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/[^a-zA-Z0-9._-]/g, "-");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function Output({ content, headers, rows, name }) {
  const { t, run } = useFinance();
  function print() {
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;top:0;left:-10000px;width:780px;height:940px;border:0";
    frame.setAttribute("title", t("Print preview"));
    document.body.append(frame);
    const doc = frame.contentDocument;
    const style = doc.createElement("style");
    style.textContent = `
      body{font:14px/1.5 system-ui;color:#192425;overflow-wrap:anywhere}
      table{border-collapse:collapse;width:100%;font-size:12px}
      th,td{border-bottom:1px solid #ddd;text-align:left;padding:8px 5px}
      tr,dl{break-inside:avoid}dl{display:flex;gap:24px;flex-wrap:wrap}dd{margin:0;font-size:17px;font-weight:bold}
      h2{font-size:24px;margin:0}p{white-space:pre-wrap}small,dt{color:#454e52}
      button{font:inherit;border:0;background:none;padding:0}button svg,.bf-skip{display:none}
      .bf-split{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
      @page{margin:18mm}
    `;
    doc.head.append(style);
    doc.title = name;
    doc.body.append(content.current.cloneNode(true));
    frame.contentWindow.onafterprint = () => setTimeout(() => frame.remove(), 0);
    setTimeout(() => frame.remove(), 120000);
    frame.contentWindow.print();
  }
  return <div className="bf-actions">
    <Button label="Print or save PDF" icon={Printer} onClick={() => run(print)} />
    {rows && <Button label="Export CSV" icon={FileDown} onClick={() =>
      download(name + ".csv", asCsv(headers.length ? [headers.map(h => t(h)), ...rows] : rows), "text/csv;charset=utf-8")} />}
  </div>;
}

export function HostSetup({ telegram }) {
  const { t, business, run } = useFinance();
  const [copied, setCopied] = useState(false);
  return <details className="bf-setup">
    <summary>{t("Host setup")}</summary>
    <p>{t("Sign in as the owner. Set these variables on the Studio host and restart it. Keep secrets off this page.")}</p>
    <div className="bf-actions">
      <code>BUSINESS_INTEGRATION_ID={business.integration}</code>
      <Button label={copied ? "Copied" : "Copy ID"} icon={copied ? Check : Copy} onClick={() => run(async () => {
        await navigator.clipboard.writeText(business.integration); setCopied(true);
      })} />
    </div>
    <code>{telegram ? "BUSINESS_TELEGRAM_BOT_TOKEN · BUSINESS_TELEGRAM_CHAT_ID" :
      "BUSINESS_MYINVOIS_CLIENT_ID · BUSINESS_MYINVOIS_CLIENT_SECRET"}</code>
  </details>;
}
