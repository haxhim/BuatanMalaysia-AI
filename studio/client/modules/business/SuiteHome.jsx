import React, { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, BadgeDollarSign, Banknote, Bot, BriefcaseBusiness, CalendarCheck,
  ChartColumn, ChartNoAxesCombined, ChevronDown, CircleCheckBig, ClipboardList, ContactRound,
  FileCheck2, FileText, HandCoins, Images, Landmark, LayoutGrid, Megaphone,
  MessageCircleQuestion, Mic, NotebookPen, Receipt, RefreshCw, Search, Send, Sparkles,
  Target, Users, Wallet, Workflow, X,
} from "lucide-react";
import { directory, filterTools, groups } from "./SuiteHomeData.js";

const icons = {
  ceo: ChartNoAxesCombined, cmo: Target, chro: Users, cfo: Wallet, voice: Mic,
  ads: Sparkles, creatives: Images, deals: BriefcaseBusiness, leads: ClipboardList,
  chatbot: Bot, automations: Workflow, campaigns: Megaphone,
  staff: ContactRound, attendance: CalendarCheck, payroll: Banknote, claims: HandCoins,
  recruit: BriefcaseBusiness, assessments: CircleCheckBig, hrchat: MessageCircleQuestion, meetings: NotebookPen,
  invoices: FileText, einvoice: FileCheck2, bills: BadgeDollarSign, banking: Landmark,
  receipts: Receipt, reports: ChartColumn, telegram: Send,
};

export function SuiteHome({ t, openTool, locked, close }) {
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("leadership");
  const [expanded, setExpanded] = useState(true);
  const title = useId();
  const body = useId();
  const visible = filterTools(query, t);
  const count = visible.reduce((sum, group) => sum + group.items.length, 0);
  return (
    <section className="bs-directory" aria-labelledby={title}>
      <div className="bs-dir-head">
        <div>
          <h3 id={title}>{t("Tool directory")} <span>{directory.size}</span></h3>
          <p>{t("Explore by department or search for a task.")}</p>
        </div>
        {expanded && <div className="bs-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" autoComplete="off" aria-label={t("Search business tools")}
            placeholder={t("Search business tools")} value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && count === 1 && !locked) openTool(visible[0].items[0][0]);
            }} />
        </div>}
        {close ? (
          <button type="button" onClick={close} aria-label={t("Close")}><X size={19} /></button>
        ) : (
          <button type="button" className="bs-fold" aria-controls={body} aria-expanded={expanded}
            aria-label={expanded ? t("Hide directory") : t("Show directory")}
            onClick={() => setExpanded(!expanded)}><ChevronDown size={18} /></button>
        )}
      </div>
      <div id={body} hidden={!expanded}>
        {!query.trim() && <div className="bs-categories" role="group" aria-label={t("Departments")}>
          {groups.map(({ id, label }) => <button key={id} data-division={id}
            type="button" aria-pressed={division === id} onClick={() => setDivision(id)}>
            {t(label)}
          </button>)}
        </div>}
        <div className="bs-group-grid" data-filtered={!!query.trim()}>
          {visible.map(({ id, label, note, items }) => (
            <section key={id} data-division={id} data-current={division === id} className="bs-group" aria-label={t(label)}>
              <div className="bs-group-heading">
                <h4>{t(label)}</h4>
                <p>{t(note)}</p>
              </div>
              <div className="bs-links">
                {items.map(([key, name, description]) => {
                  const Icon = icons[key];
                  return (
                    <button type="button" key={key} disabled={locked} data-tool={key}
                      aria-label={t(name)} aria-describedby={body + key} onClick={() => openTool(key)}>
                      <i><Icon size={18} strokeWidth={1.8} /></i>
                      <span><strong>{t(name)}</strong><small id={body + key}>{t(description)}</small></span>
                      <ArrowUpRight size={14} className="bs-arrow" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        {query.trim() && <p role="status" className="bs-results">
          {count ? t("Matching tools") + " · " + count : t("No tools match. Try a shorter search.")}
        </p>}
      </div>
    </section>
  );
}

export function SuiteLauncher({ t, locked, openTool, active }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    dialog.current.showModal();
    dialog.current.querySelector("input")?.focus();
  }, [open]);
  function close() { dialog.current.close(); }
  return (
    <>
      <button type="button" className="bs-launch" aria-haspopup="dialog" aria-label={t("All tools")}
        title={t("All tools")} data-active={active} disabled={locked} onClick={() => setOpen(true)}>
        <LayoutGrid size={19} strokeWidth={1.8} />
        <span>{t("All tools")}</span>
      </button>
      <dialog className="bs-dialog" ref={dialog} onClose={() => setOpen(false)} aria-label={t("All tools")}>
        {open && <SuiteHome {...{ t, locked, close }} openTool={(id) => { close(); openTool(id); }} />}
      </dialog>
    </>
  );
}

export function SuiteBar({ tool, t, store, openArea, openTool }) {
  const { group, label } = directory.get(tool);
  const [error, setError] = useState(false);
  const bar = useRef(null);
  useEffect(() => {
    const node = bar.current;
    node?.focus({ preventScroll: true });
  }, [tool]);
  async function refresh() {
    setError(false);
    try { await store.refresh(); } catch { setError(true); }
  }
  return (
    <>
      <div className="bs-bar" ref={bar} tabIndex={-1} data-division={group}>
        <button type="button" onClick={() => openArea("home")} aria-label={t("Back to overview")}>
          <ArrowLeft size={17} />{t("Overview")}
        </button>
        <span>{t(label)}</span>
        <select aria-label={t("Switch tool")} value={tool} onChange={(event) => openTool(event.target.value)}>
          {groups.map((section) => (
            <optgroup key={section.id} label={t(section.label)}>
              {section.items.map(([id, name]) => <option value={id} key={id}>{t(name)}</option>)}
            </optgroup>
          ))}
        </select>
        <button type="button" aria-label={t("Refresh business data")} title={t("Refresh business data")}
          disabled={store.loading || store.busy} onClick={refresh}>
          <RefreshCw size={16} className={store.loading ? "bs-spin" : ""} />
        </button>
      </div>
      {(error || store.error) && <p className="bm-error" role="alert">
        {t("Some business records are unavailable. Refresh to try again.")}
      </p>}
      {store.loading && <p role="status" className="bs-load">{t("Refreshing business data…")}</p>}
    </>
  );
}
