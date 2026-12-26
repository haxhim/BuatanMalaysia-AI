import React, { useMemo, useRef, useState } from "react";
import {
  BookOpen, ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Cookie, Plus,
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
import Catalog, { ProductPicker } from "./Catalog.jsx";
import Knowledge from "./Knowledge.jsx";
import { useSuite } from "./SuiteStore.js";
import { SuiteBar, SuiteLauncher, SuiteHome } from "./SuiteHome.jsx";
import { directory } from "./SuiteHomeData.js";
import SuiteLeadership from "./SuiteLeadership.jsx";
import SuiteSales from "./SuiteSales.jsx";
import SuitePeople from "./SuitePeople.jsx";
import SuiteFinance from "./SuiteFinance.jsx";
import "./style.css";
import "./tools.css";
import "./SuiteDesign.css";

const specialist = { leadership: SuiteLeadership, sales: SuiteSales, people: SuitePeople, finance: SuiteFinance };

const tabs = [
  ["sales", "Sales", ShoppingBag],
  ["expenses", "Expenses", ReceiptText],
  ["posts", "Content calendar", CalendarDays],
];

const areas = [
  ["home", "Overview", LayoutDashboard],
  ["marketing", "Marketing studio", ChartNoAxesCombined],
  ["whatsapp", "WhatsApp AI", MessageCircle],
  ["knowledge", "Knowledge base", BookOpen],
  ["pos", "POS", WalletCards],
  ["poster", "Poster Generator", Images],
  ["posts", "Content calendar", CalendarDays],
  ["records", "Business records", ReceiptText],
];

export default function Panel({ value, save, busy, lang, t, business, initialArea = "home" }) {
  const store = useSuite(business?.integration);
  const [tool, setTool] = useState("");
  const Tool = specialist[directory.get(tool)?.group];
  const start = business && initialArea === "whatsapp" ? "whatsapp" : "home";
  const [area, setArea] = useState(start);
  const [opened, setOpened] = useState({ [start]: true });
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
  const products = !demo ? business?.products ?? [] : [];
  const selected = products.find((item) => item.id === business?.selectedId) ?? products[0];
  const catalog = {
    products, selected, damaged: !!business?.library?.error || value.catalog !== undefined,
    select: (id) => business?.selectProduct?.(id),
  };
  const activeArea = area === "records" && group === "posts" ? "posts" : area;
  const locked = busy || saving;
  const readOnly = locked || (damaged && !demo);
  const rows = (example || books)[group].filter((item) => item.date.startsWith(month)
    && (!pendingOnly || item.status === "pending"));
  const defaultDate = (area === "records" && day) || (month === thisMonth ? today : month + "-01");

  function addRecord(key) {
    const product = key === "expenses" ? undefined : selected?.name.slice(0, 80);
    setAction({ group: key, date: defaultDate, product });
  }
  function openTool(id) {
    if (!directory.has(id) || locked) return;
    setTool(id);
    openArea("suite");
  }
  function openArea(to, period = thisMonth) {
    const focusCatalog = to === "catalog";
    if (focusCatalog) to = "home";
    if (["sales", "expenses", "posts", "pending"].includes(to)) {
      navigate(to === "pending" ? "sales" : to, period);
      setPendingOnly(to === "pending");
      to = "records";
    }
    if (to !== "records" && to !== "suite" && !areas.some(([id]) => id === to)) return;
    if (to !== "home" && to !== "records") setExample(null);
    if (to === "whatsapp" || to === "poster") setOpened(previous => ({...previous, [to]:true}));
    setArea(to);
    requestAnimationFrame(() => {
      if (focusCatalog) {
        const panel = hub.current?.querySelector(".bc-catalog");
        panel?.scrollIntoView({ block: "center", behavior: "instant" });
        panel?.querySelector("select,button")?.focus({ preventScroll: true });
        return;
      }
      if (hub.current?.getBoundingClientRect().top < 0) hub.current.scrollIntoView({ block: "start", behavior: "instant" });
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

  async function savePlan(proposed) {
    const failed = "Could not save. Your draft is still here.";
    if (writing.current || readOnly || demo || !proposed?.length) return failed;
    const drafts = proposed.map(({id, date, time, title, channel, caption}) =>
      ({id, date, time, title, channel, caption, status: "draft"}));
    const next = { ...value, posts: [...drafts, ...books.posts] };
    if (readBooks(next).damaged) return failed;
    if (new TextEncoder().encode(JSON.stringify(next)).length > MAX_BYTES)
      return "The 95 KiB limit has been reached. Shorten a caption or remove an old record.";
    writing.current = true;
    setSaving(true);
    try {
      if (!await save(next)) return failed;
      setDay("");
    } catch {
      return failed;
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
        {(!business || group !== "posts") && <div className="bm-tabs" role="group" aria-label={t("Business records")}>
          {tabs.filter(([key]) => !business || key !== "posts").map(([id, title, Icon]) => (
            <button key={id} type="button" aria-pressed={group === id} disabled={locked}
              onClick={() => navigate(id, month)}>
              <Icon size={17} />{t(title)}
            </button>
          ))}
        </div>}
        {business && group === "posts" && <h3>{t("Content calendar")}</h3>}
        {selected && group !== "expenses" && <ProductPicker {...{ catalog, t }} disabled={locked} />}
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
          onClick={() => addRecord(group)}>
          <Plus size={17} />{t(createLabels[group])}
        </button>
      </div>
      {group === "posts" ? (
        <Calendar {...controls} business={business} savePlan={demo || !business ? undefined : savePlan} day={day} today={today} setDay={setDay} />
      ) : (
        <Ledger key={group + month + demo + ledgerVersion} {...controls} sales={group === "sales"}
          plan={(product) => setAction({ group: "posts", product, date: today })} />
      )}
      {editor}
    </section>
  );
  if (!business) return records;
  return (
    <div className="bm-business-hub bs-suite" ref={hub}>
      <div className="bm-business bm-hub-menu">
        <nav className="bm-areas" aria-label={t("Business tools")}>
          {areas.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={activeArea === id} disabled={locked}
              onClick={() => {
                if (id === "posts") openGroup("posts");
                else if (id === "records") openGroup(group === "expenses" ? "expenses" : "sales");
                else openArea(id);
              }}>
              <Icon size={19} strokeWidth={1.9} /><span>{t(label)}</span>
            </button>
          ))}
        </nav>
        <SuiteLauncher {...{ t, locked, openTool }} active={area === "suite"} />
      </div>
      {["marketing","whatsapp","poster","posts","suite"].includes(activeArea) && business.usage}
      {area === "home" && <section className="bm-business">
        {notice}
        <Overview {...{ month, thisMonth, locked, readOnly, demo, toggleDemo, t, lang }}
          books={example || books} setMonth={(period) => navigate(group, period)}
          onGroup={openGroup} onEdit={setAction} onAdd={addRecord}
          directory={!demo && <SuiteHome {...{ t, locked, openTool }} />}
          catalog={!demo && <Catalog library={business.library} {...{ catalog, t }} disabled={readOnly} />} />
        {editor}
      </section>}
      {area === "suite" && Tool && (
        <div className="bs-active">
          <div className="bm-business">
            <SuiteBar {...{ tool, t, store, openArea, openTool }} />
            {notice}
          </div>
          <Tool key={tool} {...{ tool, t, lang, business, books, products, openTool, store, damaged }}
            openArea={(id, period) => openArea(id === "records" ? "sales" : id, period)} />
        </div>
      )}
      {area === "records" && records}
      <div className="bm-business" hidden={area !== "marketing"}>
        <Marketing {...{ value, save, lang, t, business, catalog }} active={area === "marketing"} busy={locked || demo || catalog.damaged}
          onCalendar={(date) => {
            navigate("posts", date.slice(0, 7));
            setDay(date);
            openArea("records");
          }} />
      </div>
      {area === "knowledge" && <Knowledge {...{business, t}} />}
      {area === "pos" && business.pos}
      {["poster", "whatsapp"].map(key => opened[key] &&
        <div key={key} hidden={area !== key}>{key === "whatsapp" ?
          React.cloneElement(business.whatsapp, {openKnowledge:()=>openArea("knowledge")}) : business[key]}</div>)}
    </div>
  );
}
