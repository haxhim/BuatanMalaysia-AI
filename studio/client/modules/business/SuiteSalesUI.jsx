import React, { createContext, useContext, useRef, useState } from "react";
import { ArrowUpRight, Check, FilePlus2, Save, Sparkles, Trash2 } from "lucide-react";
import { CopyButton } from "./GuidedSteps.jsx";
import { todayMY } from "./model.js";
import { entries } from "./SuiteSalesModel.js";

export const SalesContext = createContext(null);
export const useSales = () => useContext(SalesContext);

// Keep the version that was opened, even if another client refreshes a list.
// A conflicting write leaves the draft intact for review.
export function useRecord(kind, initial) {
  const { store, t } = useSales();
  const [saved, setSaved] = useState(null);
  const [data, setData] = useState(initial);
  const [origin, setOrigin] = useState(data);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const pending = useRef(false);
  const dirty = JSON.stringify(data) !== JSON.stringify(origin);
  const rows = entries(store.rows, kind);
  const locked = waiting || store.busy || store.loading;
  function clear() {
    setConfirm(false);
    setError("");
    setMessage("");
  }
  function patch(values) {
    clear();
    setData(current => ({ ...current, ...values }));
  }
  function replace(row, next) {
    clear();
    const values = next ?? row?.data ?? initial;
    setSaved(row || null);
    setOrigin(values);
    setData(values);
  }
  function open(row, next) {
    if (locked || (dirty && !window.confirm(t("Discard unsaved changes?")))) return false;
    replace(row, next);
    return true;
  }
  async function run(operation) {
    if (locked || pending.current) return;
    pending.current = true;
    setWaiting(true);
    clear();
    try {
      return await operation();
    } catch (err) {
      setError(err.message || "Could not save. Your draft is still here.");
    } finally {
      pending.current = false;
      setWaiting(false);
    }
  }
  function save(next = data) {
    return run(async () => {
      if (!next.name?.trim()) throw new Error("Enter a name.");
      const payload = { ...next, name: next.name.trim(), created: next.created || todayMY() };
      const row = await store.save(kind, payload, saved || undefined);
      replace(row);
      setMessage("Saved");
      return row;
    });
  }
  function remove() {
    if (!confirm) return setConfirm(true);
    return run(async () => {
      await store.remove(saved);
      replace(null);
      setMessage("Entry removed.");
    });
  }
  return { rows, saved, data, locked, dirty, error, message, confirm, patch, open, replace,
    save, remove, clear, run, fail: text => { clear(); setError(text); } };
}

export function Box({ title, extra, children, className = "" }) {
  return <section className={"sx-box " + className}>
    {title && <header className="sx-line"><h3>{title}</h3>{extra}</header>}
    {children}
  </section>;
}

export function Metrics({ items }) {
  const { t } = useSales();
  return <div className="sx-metrics">{items.map(([key, value]) =>
    <div key={key}><small>{t(key)}</small><strong>{value}</strong></div>)}</div>;
}

export function Field({ record, name, label, options, type = "text", wide, change, ...props }) {
  const { t } = useSales();
  const money = type === "money";
  const raw = record.data[name];
  const field = {
    "aria-label": t(label),
    value: money && raw !== "" && raw != null ? raw / 100 : raw ?? "",
    onChange(e) {
      const input = e.target;
      const value = money && input.value !== "" ? Math.round(input.valueAsNumber * 100)
        : type === "number" && input.value !== "" ? input.valueAsNumber : input.value;
      if (change) change(value);
      else record.patch({ [name]: value });
    },
    ...props,
  };
  return <label className={wide ? "sx-wide" : undefined}>
    <span>{t(label)}</span>
    {options ? <select {...field}>{(Array.isArray(options) ? options : Object.entries(options).map(
      ([key, value]) => [key, t(value)])).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select>
      : type === "area" ? <textarea rows={3} maxLength={3500} {...field} />
      : money ? <input type="number" min="0" max="99999999.99" step="0.01" inputMode="decimal" {...field} />
      : <input type={type} maxLength={type === "number" ? undefined : 100} {...field} />}
  </label>;
}

export function Feedback({ record }) {
  const { t } = useSales();
  return record.error ? <p role="alert" className="sx-error">{t(record.error)}</p>
    : record.message ? <span className="sx-saved" role="status"><Check size={15} />{t(record.message)}</span> : null;
}

export function Actions({ record, label, newLabel, onNew, canDelete = true }) {
  const { t } = useSales();
  return <>
    <Feedback record={record} />
    {record.confirm ? <div className="sx-line" role="alert">
      <span>{t("Permanently delete this record?")}</span>
      <div className="sx-actions">
        <button type="button" onClick={record.clear}>{t("Cancel")}</button>
        <button type="button" className="sx-danger" onClick={record.remove}>{t("Confirm deletion")}</button>
      </div>
    </div> : <div className="sx-actions">
      <button type="submit" className="sx-primary"><Save size={15}/>{t(label)}</button>
      {newLabel && <button type="button" onClick={onNew || (() => record.open(null))}>
        <FilePlus2 size={15}/>{t(newLabel)}
      </button>}
      {canDelete && record.saved && <button className="sx-delete" type="button" onClick={record.remove}>
        <Trash2 size={15}/>{t("Delete")}
      </button>}
    </div>}
  </>;
}

export function Form({ record, submit, children }) {
  return <form onSubmit={e => {
    e.preventDefault();
    if (record.confirm || record.locked) return;
    if (submit) submit();
    else record.save();
  }}>
    <fieldset disabled={record.locked}>{children}</fieldset>
  </form>;
}

export function Links({ areas = {}, tools = {} }) {
  const { t, openArea, openTool } = useSales();
  return <div className="sx-actions">
    {[...Object.entries(areas), ...Object.entries(tools)].map(([key, label]) =>
      <button key={key} type="button" onClick={() => (areas[key] ? openArea : openTool)(key)}>
        {t(label)}<ArrowUpRight size={14}/>
      </button>)}
  </div>;
}

export function List({ title, rows, empty, active, choose, subtitle, detail, children }) {
  const { t } = useSales();
  return <Box title={t(title)} extra={<span className="sx-pill">{rows.length}</span>}>
    {children}
    {!rows.length ? <p>{t(empty)}</p> : <div className="sx-list">
      {rows.map(row => <button key={row.id} type="button" aria-pressed={active === row.id}
        onClick={() => choose(row)}>
        <span><strong>{row.data.name}</strong><small>{subtitle(row)}</small></span>
        {detail && <span>{detail(row)}</span>}
      </button>)}
    </div>}
  </Box>;
}

export function Search({ value, setValue }) {
  const { t } = useSales();
  return <input type="search" aria-label={t("Search")} placeholder={t("Search")}
    value={value} maxLength={150} onChange={e => setValue(e.target.value)} />;
}

// No background requests, no implicit CRM context. The exact, editable request
// is shown before the selected connection receives it.
export function Writer({ prompt, apply, label = "Use draft", max = 3500 }) {
  const { business, t } = useSales();
  const [text, setText] = useState(null);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const ready = business?.ask && business?.connectionName;
  const request = text ?? prompt;
  async function ask() {
    if (working || !ready || !request.trim()) return;
    setError("");
    setWorking(true);
    try {
      const result = await business.ask({ task: "sales", prompt: request });
      if (!result?.trim()) throw new Error("AI did not return a result. Check your connection or copy the prompt.");
      setAnswer(result.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }
  return <details className="sx-writer">
    <summary><Sparkles size={16}/>{t("Draft with Buma AI")}</summary>
    <div className="sx-stack">
      <p>{t("Only the prompt below goes to AI when you choose Generate. Check all claims before use.")}</p>
      <textarea aria-label={t("Your prompt")} value={request} maxLength={16000} rows={5} disabled={working}
        onChange={e => setText(e.target.value)} />
      <small>{ready ? business.connectionName : t("Choose a default AI connection first.")}</small>
      <div className="sx-actions">
        <button type="button" className="sx-primary" onClick={ask} disabled={working || !ready || !request.trim() || request.length > 16000}>
          {working ? t("Generating…") : t("Generate")}
        </button>
        {text !== null && <button type="button" onClick={() => setText(null)} disabled={working}>{t("Reset prompt")}</button>}
        <CopyButton t={t} text={request} label="Copy prompt" />
      </div>
      {error && <p role="alert" className="sx-error">{t(error)}</p>}
      {answer && <>
        <textarea rows={6} aria-label={t("Review draft")} value={answer} onChange={e => setAnswer(e.target.value)} />
        <div className="sx-actions">
          <button type="button" disabled={working || !answer.trim() || answer.length > max} onClick={() => apply(answer.trim())}>
            <Check size={15}/>{t(label)}
          </button>
          <small>{answer.length} / {max}</small>
          <CopyButton t={t} text={answer} label="Copy result" />
        </div>
      </>}
    </div>
  </details>;
}

export function Product({ record, change }) {
  const { t, products = [] } = useSales();
  if (!products.length) return null;
  return <Field record={record} name="productId" label="Product catalog"
    change={id => {
      const product = products.find(p => p.id === id);
      record.patch({ productId: id, ...(product ? change?.(product) : {}) });
    }}
    options={[["", t("Choose a product")], ...products.map(p => [p.id, p.name])]} />;
}
