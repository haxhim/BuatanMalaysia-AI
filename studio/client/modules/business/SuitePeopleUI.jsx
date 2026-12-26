import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Plus, Search, Trash2, UsersRound } from "lucide-react";

export const PeopleContext = createContext(null);
export const usePeople = () => useContext(PeopleContext);
const EditContext = createContext(null);
export const useRecord = () => useContext(EditContext);

export const states = {
  active: "Active", inactive: "Inactive", probation: "Probation", pending: "Pending review",
  approved: "Approved", rejected: "Rejected", reimbursed: "Reimbursed", withdrawn: "Withdrawn",
  draft: "Draft", final: "Final", open: "Open", closed: "Closed", applied: "Applied",
  screened: "Screened", interview: "Interview", offer: "Offer", hired: "Hired", completed: "Completed",
  cancelled: "Cancelled",
};

export function Tabs({ value, options, onChange }) {
  const { t, locked, canLeave } = usePeople();
  return <div className="ph-tabs" role="group">
    {Object.entries(options).map(([key, label]) => <button key={key} type="button"
      disabled={locked} aria-pressed={value === key} onClick={() => {
        if (key !== value && canLeave()) onChange(key);
      }}>{t(label)}</button>)}
  </div>;
}

export function Figures({ values }) {
  const { t } = usePeople();
  return <dl className="ph-figures">
    {values.map(([title, value]) => <div key={title}><dt>{t(title)}</dt><dd>{value}</dd></div>)}
  </dl>;
}

export function StaffRequired() {
  const { t, openTool } = usePeople();
  return <div className="ph-empty ph-card">
    <UsersRound size={27} />
    <strong>{t("Add a staff record first")}</strong>
    <p>{t("Staff details will be available in every people tool.")}</p>
    <button className="ph-primary" type="button" onClick={() => openTool("staff")}><Plus size={16}/>{t("Add employee")}</button>
  </div>;
}

export function Field({ name, label, type = "text", options, wide, onValue, ...rest }) {
  const { t } = usePeople();
  const { data, patch } = useRecord();
  const bind = {
    "aria-label": t(label),
    value: data[name] ?? "",
    onChange: e => onValue ? onValue(e.target.value) : patch({ [name]: e.target.value }),
    ...rest,
  };
  const list = options && (Array.isArray(options) ? options : Object.entries(options).map(([k, v]) => [k, t(v)]));
  return <label className={wide ? "ph-full" : ""}>
    <span>{t(label)}{rest.required && <small aria-hidden="true"> *</small>}</span>
    {list ? <select {...bind}>
      <option value="" disabled={rest.required}>{t("Select…")}</option>
      {list.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select> : type === "textarea" ? <textarea rows={3} maxLength={2000} {...bind} />
      : <input type={type} maxLength={160} {...bind} />}
  </label>;
}

export function StaffField({ onValue, ...rest }) {
  const { employees, staffName } = usePeople();
  const { data } = useRecord();
  const options = employees.filter(r => r.data.status !== "inactive" || r.id === data.employeeId)
    .map(r => [r.id, staffName(r.id)]);
  return <Field name="employeeId" label="Employee" options={options} required onValue={onValue} {...rest}/>;
}

export function Action({ label, action = "save", secondary, disabled }) {
  const { t } = usePeople();
  return <button type="submit" value={action} className={secondary ? "" : "ph-primary"} disabled={disabled}>
    {!secondary && <Check size={16}/>} {t(label)}
  </button>;
}

export function Footer({ children, removable = true }) {
  const { t } = usePeople();
  const { row, remove, dirty, reset } = useRecord();
  return <div className="ph-footer ph-full">
    {row && removable && <button type="button" className="ph-delete" onClick={remove}
      title={t("Delete")} aria-label={t("Delete")}><Trash2 size={16}/></button>}
    {dirty && <button type="button" onClick={reset}>{t("Discard changes")}</button>}
    {children}
  </div>;
}

export function Status({ value }) {
  const { t } = usePeople();
  return states[value] && <span className="ph-status" data-status={value}>{t(states[value])}</span>;
}

export function History({ events }) {
  const { t } = usePeople();
  return events?.length > 0 && <details className="ph-full">
    <summary>{t("Activity history")} · {events.length}</summary>
    {events.map(({ date, status, note }, i) => <p key={i}>{date?.replace("T", " ")} · {t(states[status])} {note}</p>)}
  </details>;
}

// Capture the original row and version when editing. A refresh must never rebase unsaved changes.
export function Register({ kind, items, add, initial, describe, prepare, children, afterSave, icon: Icon = UsersRound }) {
  const { t, byKind, locked, store, unsavedRef } = usePeople();
  const rows = items ?? byKind(kind);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const [selection, select] = useState(() => rows[0]?.id ?? null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [issue, setIssue] = useState("");
  const writing = useRef(false);
  const panel = useRef(null);
  const dirty = draft !== null;
  const row = dirty ? draft.previous : rows.find(r => r.id === selection);
  const data = draft?.data ?? row?.data ?? initial;
  useEffect(() => {
    unsavedRef.current = dirty;
    return () => { unsavedRef.current = false; };
  }, [dirty, unsavedRef]);
  const filtered = rows.map(r => ({ row: r, ...describe(r) })).filter(item =>
    [item.title, item.detail, item.extra, item.search, states[item.status] && t(states[item.status])]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function change(next, focus = true) {
    if (focus && dirty && !window.confirm(t("Discard unsaved changes?"))) return;
    select(next?.id ?? null);
    setDraft(null);
    setIssue("");
    setNotice("");
    if (focus) requestAnimationFrame(() => {
      const target = panel.current;
      if (!target) return;
      if (target.getBoundingClientRect().top < 0 || target.getBoundingClientRect().top > window.innerHeight * .5)
        target.scrollIntoView({ block: "start" });
      target.querySelector("input:enabled,select:enabled,textarea:enabled")?.focus({ preventScroll: true });
    });
  }
  function patch(values) {
    setIssue("");
    setNotice("");
    setDraft(prev => ({ previous: row, data: { ...(prev?.data ?? row?.data ?? initial), ...values } }));
  }
  async function commit(action) {
    if (writing.current || locked) return;
    setIssue("");
    setNotice("");
    writing.current = true;
    setBusy(true);
    try {
      if (action === "delete") {
        if (!row || !window.confirm(t("Permanently delete this record?"))) return;
        await store.remove(row);
        change(rows.find(r => r.id !== row.id) ?? null, false);
        setNotice("Record deleted.");
      } else {
        const trimmed = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));
        const result = prepare ? prepare(trimmed, row, action) : trimmed;
        if (!result) return;
        const hire = kind === "candidate" && action === "hire";
        if (new TextEncoder().encode(JSON.stringify(result)).length > 65536)
          throw new Error("This record is too large. Shorten the notes before saving.");
        const saved = await store.save(hire ? "employee" : kind, result, hire ? undefined : row ?? undefined);
        change(hire ? row : saved, false);
        setNotice(hire ? "Employee created. Complete onboarding in Staff." : "Saved.");
        setQuery("");
        afterSave?.(saved, action);
      }
    } catch (error) {
      setIssue(error?.message || "Could not save. Your draft is still here.");
    } finally {
      setBusy(false);
      writing.current = false;
    }
  }
  const title = row ? describe(row).title : t(add);
  return <div className="ph-register">
    <section className="ph-card ph-index">
      <div className="ph-tools">
        <label className="ph-search"><Search size={16}/>
          <input type="search" aria-label={t("Search")} placeholder={t("Search")} value={query}
            onChange={event => { setQuery(event.target.value); setLimit(20); }}/>
        </label>
        <button type="button" onClick={() => change(null)} disabled={locked || busy}><Plus size={16}/>{t(add)}</button>
      </div>
      <div className="ph-results">
        {filtered.slice(0, limit).map(item => <button key={item.row.id} type="button" disabled={locked || busy}
          aria-pressed={row?.id === item.row.id} onClick={() => change(item.row)}>
          <span className="ph-initial">{item.avatar || <Icon size={18}/>}</span>
          <span className="ph-name"><strong>{item.title}</strong><small>{item.detail}</small></span>
          {item.extra && <b>{item.extra}</b>}<Status value={item.status}/><ChevronRight size={14}/>
        </button>)}
        {filtered.length > limit && <button type="button" onClick={() => setLimit(limit + 20)}>{t("Show more")}</button>}
        {!filtered.length && <div className="ph-empty"><Icon size={26}/>
          <p>{t(query ? "No matching records." : "Saved records will appear here.")}</p></div>}
      </div>
    </section>
    <form ref={panel} className="ph-card ph-detail" autoComplete="off"
      onSubmit={e => {
        e.preventDefault();
        const action = e.nativeEvent.submitter?.value;
        if (action) commit(action);
      }}>
      <div className="ph-line"><h3>{title}</h3>{row && <Status value={describe(row).status}/>}</div>
      <EditContext.Provider value={{ data, patch, row, dirty, reset: () => change(row), remove: () => commit("delete") }}>
        <fieldset className="ph-grid" disabled={locked || busy} key={row?.id ?? "new"}>{children}</fieldset>
      </EditContext.Provider>
      {issue && <p className="ph-error" role="alert">{t(issue)}</p>}
      {notice && <p className="ph-success" role="status">{t(notice)}</p>}
    </form>
  </div>;
}
