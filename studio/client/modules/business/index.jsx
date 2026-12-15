import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Cookie, Plus,
  ChartNoAxesCombined, Images, MessageCircle, ReceiptText, ShoppingBag, LayoutDashboard, WalletCards,
} from "lucide-react";
import Editor, { createLabels } from "./Editor";
import Ledger from "./Ledger";
import Calendar from "./Calendar";
import {
  demoBooks, formatDay, MAX_BYTES, MAX_DATE, MIN_DATE, readBooks, shiftMonth, todayMY,
} from "./model";
import Marketing from "./Marketing";
import Overview from "./Overview";
import "./style.css";
import "./tools.css";

const tabs = [
  ["sales", "Sales", ShoppingBag],
  ["expenses", "Expenses", ReceiptText],
  ["posts", "Content calendar", CalendarDays],
];

const areas = [
  ["home", "Overview", LayoutDashboard],
  ["marketing", "Marketing studio", ChartNoAxesCombined],
  ["whatsapp", "WhatsApp AI", MessageCircle],
  ["pos", "POS", WalletCards],
  ["poster", "Poster Generator", Images],
];

export default function Panel({ value, save, busy, lang, t, business }) {
  const [area, setArea] = useState("home");
  const [pendingOnly, setPendingOnly] = useState(false);
  const hub = useRef(null);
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
  const rows = (example || books)[group].filter((item) => item.date.startsWith(month)
    && (!pendingOnly || item.status === "pending"));
  const defaultDate = (area === "records" && day) || (month === thisMonth ? today : month + "-01");

  function openArea(to) {
    if (to !== "home" && to !== "records") setExample(null);
    setArea(to);
    requestAnimationFrame(() => {
      if (hub.current?.getBoundingClientRect().top < 0) hub.current.scrollIntoView({block:"start"});
    });
  }
  function openGroup(key) {
    navigate(key === "pending" ? "sales" : key, month);
    setPendingOnly(key === "pending");
    openArea("records");
  }
  function navigate(to, period) {
    setPendingOnly(false);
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
  const notice = <>
      {demo ? (
        <div className="bm-notice" role="status">
          <Cookie size={19} />
          <div><strong>{t("Kuih shop demo")}</strong> · {t("Sample data only. Edits disappear when you leave the demo.")}</div>
        </div>
      ) : damaged && (
        <p className="bm-error" role="alert">{t("Some records are invalid. Editing is paused to protect your data.")}</p>
      )}
  </>;
  const editor = action && <Editor action={action} close={() => setAction(null)} commit={commit}
    busy={locked} demo={demo} lang={lang} t={t} />;
  const records = (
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
      {notice}
      {pendingOnly && <button type="button" className="bm-demo" onClick={() => setPendingOnly(false)}>
        <ArrowLeft size={15}/>{t("Show all sales")}
      </button>}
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
      {editor}
    </section>
  );
  if (!business) return records;
  return (
    <div className="bm-business-hub" ref={hub}>
      {area === "home" ? <section className="bm-business">
        {notice}
        <Overview {...{month, thisMonth, locked, readOnly, demo, toggleDemo, t, lang}}
          books={example || books} setMonth={period => navigate(group, period)}
          onGroup={openGroup} onArea={openArea} onEdit={setAction}
          onAdd={group => setAction({group, date: defaultDate})}/>
        {editor}
      </section> : <div className="bm-business">
        <nav className="bm-areas" aria-label={t("Business tools")}>
          {areas.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={area === id} disabled={locked}
              onClick={() => openArea(id)}>
              <Icon size={18} />{t(label)}
            </button>
          ))}
        </nav>
      </div>}
      {area === "records" && records}
      <div className="bm-business" hidden={area !== "marketing"}>
        <Marketing {...{ value, save, lang, t, business }} busy={locked || demo}
          onCalendar={(date) => {
            navigate("posts", date.slice(0, 7));
            setDay(date);
            openArea("records");
          }} />
      </div>
      {area !== "home" && area !== "records" && area !== "marketing" && business[area]}
    </div>
  );
}
