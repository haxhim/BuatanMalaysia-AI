import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Cookie, Plus,
  ReceiptText, ShoppingBag,
} from "lucide-react";
import Editor, { createLabels } from "./Editor";
import Ledger from "./Ledger";
import Calendar from "./Calendar";
import {
  demoBooks, formatDay, MAX_BYTES, MAX_DATE, MIN_DATE, readBooks, shiftMonth, todayMY,
} from "./model";
import "./style.css";

const tabs = [
  ["sales", "Sales", ShoppingBag],
  ["expenses", "Expenses", ReceiptText],
  ["posts", "Content calendar", CalendarDays],
];

export default function Panel({ value, save, busy, lang, t }) {
  const today = todayMY(), thisMonth = today.slice(0, 7);
  const [group, setGroup] = useState("sales");
  const [month, setMonth] = useState(thisMonth);
  const [day, setDay] = useState("");
  const [example, setExample] = useState(null);
  const [action, setAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [ledgerVersion, setLedgerVersion] = useState(0);
  const writing = useRef(false);
  const { books, damaged } = useMemo(() => readBooks(value), [value]);
  const demo = example !== null;
  const locked = busy || saving;
  const readOnly = locked || (damaged && !demo);
  const rows = (example || books)[group].filter((item) => item.date.startsWith(month));
  const defaultDate = day || (month === thisMonth ? today : month + "-01");

  function navigate(to, period) {
    setGroup(to);
    setMonth(period);
    setDay("");
  }
  function toggleDemo() {
    setExample(demo ? null : demoBooks(thisMonth, t));
    navigate(group, thisMonth);
  }

  async function commit(record) {
    if (writing.current || readOnly) return;
    const source = example || books;
    const key = action.group;
    const original = action.row;
    const nextRows = original
      ? source[key].flatMap((row) => row.id === original.id ? (record ? [record] : []) : [row])
      : [record, ...source[key]];
    const next = { ...(demo ? {} : value), ...source, [key]: nextRows };
    if (new TextEncoder().encode(JSON.stringify(next)).length > MAX_BYTES)
      return "The 95 KiB limit has been reached. Shorten a caption or remove an old record.";
    writing.current = true;
    setSaving(true);
    try {
      if (demo) setExample(next);
      else if (!(await save(next))) return "Could not save. Your draft is still here.";
      if (record) {
        navigate(key, record.date.slice(0, 7));
        if (key === "posts") setDay(record.date);
        else setLedgerVersion((prev) => prev + 1);
      }
      setAction(null);
    } catch {
      return "Could not save. Your draft is still here.";
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  const controls = {
    rows, month, lang, t, busy: readOnly,
    edit: (row, remove = false) => setAction({ group, row, remove }),
  };
  return (
    <section className="bm-business" aria-label={t("Business records")}>
      <div className="bm-nav">
        <div className="bm-tabs" role="group" aria-label={t("Business records")}>
          {tabs.map(([id, title, Icon]) => (
            <button key={id} type="button" aria-pressed={group === id} disabled={locked}
              onClick={() => navigate(id, month)}>
              <Icon size={17} />{t(title)}
            </button>
          ))}
        </div>
        <button className="bm-demo" type="button" onClick={toggleDemo} disabled={locked}>
          {demo ? <ArrowLeft size={16} /> : <Cookie size={16} />}
          {demo ? t("Back to my records") : t("Try kuih shop demo")}
        </button>
      </div>
      {demo ? (
        <div className="bm-notice" role="status">
          <Cookie size={19} />
          <div><strong>{t("Kuih shop demo")}</strong> · {t("Sample data only. Edits disappear when you leave the demo.")}</div>
        </div>
      ) : damaged && (
        <p className="bm-error" role="alert">{t("Some records are invalid. Editing is paused to protect your data.")}</p>
      )}
      <div className="bm-line bm-toolbar">
        <div className="bm-month">
          <button type="button" onClick={() => navigate(group, shiftMonth(month, -1))}
            disabled={locked || month === MIN_DATE.slice(0, 7)} aria-label={t("Previous month")}>
            <ChevronLeft size={18} />
          </button>
          <h3 aria-live="polite">{formatDay(month + "-01", lang, { month: "long", year: "numeric" })}</h3>
          <button type="button" onClick={() => navigate(group, shiftMonth(month, 1))}
            disabled={locked || month === MAX_DATE.slice(0, 7)} aria-label={t("Next month")}>
            <ChevronRight size={18} />
          </button>
          {month !== thisMonth && (
            <button type="button" disabled={locked} onClick={() => navigate(group, thisMonth)}>
              {t("This month")}
            </button>
          )}
        </div>
        <button type="button" className="bm-primary" disabled={readOnly}
          onClick={() => setAction({ group, date: defaultDate })}>
          <Plus size={17} />{t(createLabels[group])}
        </button>
      </div>
      {group === "posts" ? (
        <Calendar {...controls} day={day} today={today} setDay={setDay} />
      ) : (
        <Ledger key={group + month + demo + ledgerVersion} {...controls} sales={group === "sales"}
          plan={(product) => setAction({ group: "posts", product, date: today })} />
      )}
      {action && <Editor action={action} close={() => setAction(null)} commit={commit}
        busy={locked} demo={demo} lang={lang} t={t} />}
    </section>
  );
}
