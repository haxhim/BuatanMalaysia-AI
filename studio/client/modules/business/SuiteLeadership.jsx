import React, { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpRight, AudioLines, CalendarDays, ChartNoAxesCombined, ChevronRight, Database, Info, ListChecks,
  Radar, Sparkles, Users, Wallet,
} from "lucide-react";
import { formatDay, todayMY } from "./model.js";
import { money } from "./SuiteFinanceMath.js";
import { directory } from "./SuiteHomeData.js";
import { briefText, buildBrief, priorityText, roles, runway } from "./SuiteLeadershipData.js";
import SuiteLeadershipAdvisor, { CopyText } from "./SuiteLeadershipAdvisor.jsx";
import "./SuiteLeadership.css";

const icons = { ceo: ChartNoAxesCombined, cmo: Radar, chro: Users, cfo: Wallet, voice: AudioLines };
const display = (value, currency) => currency ? money(value) : String(value);

function Trend({ chart, days, setDays, t, lang }) {
  const [cursor, setCursor] = useState(null);
  const { label, list, current, previous, currency } = chart;
  const values = list.flatMap(item => [item.current, item.previous]);
  const low = Math.min(...values, 0), high = Math.max(...values, 0);
  const scale = high - low || 1;
  const y = n => (n - low) / scale * 100 + "%";
  const date = value => formatDay(value, lang);
  const focus = list[cursor] ?? list.at(-1);
  const show = n => display(n, currency);
  const delta = current - previous;
  const compare = previous > 0 ? " · " + (delta > 0 ? "+" : "") + (100 * delta / previous).toFixed(1) + "%" : "";
  const description = item => date(item.date) + " · " + show(item.current) + " / " + date(item.before) + " · " + show(item.previous);
  return <section className="bl-card bl-trend">
    <div className="bl-row">
      <h3>{t(label)}</h3>
      <div className="bl-period" role="group" aria-label={t("Comparison period")}>
        {[7, 30].map(n => <button type="button" key={n} aria-pressed={n === days}
          onClick={() => { setCursor(null); setDays(n); }}>{n} {t("days")}</button>)}
      </div>
    </div>
    <div className="bl-value"><strong>{show(current)}</strong>
      <span>{(delta > 0 ? "+" : "") + show(delta) + compare}</span>
    </div>
    <div className="bl-legend">
      <span>{date(chart.start)} – {date(chart.today)}</span>
      <span>{date(chart.prior)} – {date(list.at(-1).before)} · {show(previous)}</span>
    </div>
    <div className="bl-chart" role="group" aria-label={t("Daily comparison")} onMouseLeave={event => {
      if (!event.currentTarget.contains(document.activeElement)) setCursor(null);
    }}>
      <i className="bl-axis" style={{ bottom: y(0) }}/>
      {list.map((item, i) => (
        <button type="button" key={item.date} aria-label={description(item)} data-active={focus === item}
          tabIndex={focus === item ? 0 : -1} onFocus={() => setCursor(i)}
          onClick={() => setCursor(i)} onMouseEnter={() => setCursor(i)}
          onKeyDown={e => {
            const direction = { ArrowRight: 1, ArrowLeft: -1, Home: -days, End: days }[e.key];
            if (!direction) return;
            e.preventDefault();
            e.currentTarget.parentElement.querySelectorAll("button")[Math.max(0, Math.min(days - 1, i + direction))]?.focus();
          }}>
          {[item.previous, item.current].map((n, index) =>
            <i key={index} style={{ bottom: y(Math.min(0, n)), height: Math.abs(n) / scale * 100 + "%" }} />)}
        </button>
      ))}
    </div>
    <div className="bl-labels">{[list[0], list[Math.floor(days / 2)], list.at(-1)].map(d =>
      <small key={d.date}>{date(d.date)}</small>)}</div>
    <div className="bl-readout"><CalendarDays size={15}/>{description(focus)}</div>
  </section>;
}

function CashRunway({ brief, t }) {
  const [balance, setBalance] = useState("");
  const [change, setChange] = useState(0);
  const periods = runway(balance, brief.incoming, brief.outgoing, change);
  return <section className="bl-card bl-runway">
    <h3>{t("Cash runway scenario")}</h3>
    <p>{t("Use your available cash and the last 30 days of recorded cash flow. Adjust outflows while keeping inflows fixed. This estimate stays on this device.")}</p>
    <label>{t("Available cash (RM)")}
      <input autoComplete="off" inputMode="decimal" value={balance} placeholder="0.00" maxLength={14}
        onChange={e => setBalance(e.target.value)} aria-invalid={!!balance && periods === null}/>
    </label>
    <label>{t("Change in cash outflows")} · {change > 0 ? "+" : ""}{change}%
      <input type="range" min="-50" max="50" step="5" value={change} onChange={e => setChange(Number(e.target.value))}/>
    </label>
    <output aria-live="polite">{!balance ? t("Enter a cash balance to estimate runway.") : periods === null
      ? t("Use a valid amount with up to two decimal places.") : !Number.isFinite(periods)
        ? t("No net cash outflow in this scenario.") : periods.toFixed(2) + " × " + t("30-day periods")}</output>
  </section>;
}

function Facts({ items, go, t }) {
  return <div className="bl-facts">
    {items.map(({ name, value, target }) => <button type="button" key={name} onClick={() => go(target)}>
      <span>{t(name)}</span><strong>{value}</strong><ChevronRight size={15}/>
    </button>)}
  </div>;
}

function Channels({ brief, t }) {
  const total = brief.chart.current;
  return <section className="bl-card bl-mix">
    <h3>{t("Channel share")} · {brief.days} {t("days")}</h3>
    {brief.mix.length ? brief.mix.map(({ name, value }) => <div key={name}>
      <div className="bl-row"><strong>{t(name)}</strong><span>{money(value)} · {(value / total * 100).toFixed(1)}%</span></div>
      <div className="bl-track"><i style={{ width: value / total * 100 + "%" }}/></div>
    </div>) : <p>{t("No net paid sales in this period.")}</p>}
  </section>;
}

export default function SuiteLeadership({ tool, t, lang, business, books, products, openArea, openTool, store, damaged }) {
  const voice = tool === "voice";
  const [role, setRole] = useState(voice ? "ceo" : tool);
  const [today, setToday] = useState(todayMY);
  const [days, setDays] = useState(7);
  const advisor = useRef();
  const id = useId();
  useEffect(() => {
    const update = () => setToday(todayMY());
    const interval = setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", update); };
  }, []);
  const { rows, loading, error } = store;
  const brief = buildBrief(role, { rows, books, products, today, days });
  const waiting = loading || (["ceo", "cmo"].includes(role) && business.library?.loading);
  const blocked = error || brief.incomplete || (damaged && role !== "chro")
    || (["ceo", "cmo"].includes(role) && business.library?.error);
  const text = blocked || waiting ? "" : briefText(brief, t);
  const Icon = icons[tool];
  function go(target) {
    if (directory.has(target)) openTool(target);
    else openArea(target, target === "pending" ? brief.oldestMonth : undefined);
  }
  function ask() {
    advisor.current?.scrollIntoView({ block: "start" });
    advisor.current?.querySelector("textarea:not([readonly])")?.focus({ preventScroll: true });
  }
  return <section className="bm-business bl-lead" aria-labelledby={id}>
    <div className="bl-intro">
      <div className="bl-title">
        <i><Icon size={24} strokeWidth={1.7}/></i>
        <div>
          <h2 id={id}>{t(directory.get(tool).name)}</h2>
          <small>{formatDay(today, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · MYT</small>
        </div>
      </div>
      <div className="bl-actions">
        {text && <CopyText text={text} label="Copy briefing" t={t}/>}
        {!voice && <button type="button" onClick={ask} className="bm-primary"><Sparkles size={16}/>{t("Ask your advisor")}</button>}
      </div>
    </div>
    {voice && <div className="bl-roles" role="group" aria-label={t("Briefing for voice")}>
      {roles.map(key => <button key={key} type="button" onClick={() => setRole(key)}
        aria-pressed={role === key}>{t(directory.get(key).name)}</button>)}
    </div>}
    {waiting ? <p role="status" className="bl-alert">{t("Preparing the latest briefing…")}</p>
      : blocked ? <p role="alert" className="bl-alert">{t("Some source records could not be read. Review them before using these figures.")}</p>
        : brief.empty && <p className="bl-alert">{t("No matching records yet. Zero entries do not confirm zero activity.")}</p>}
    {!waiting && !blocked && <div className="bl-metrics">
      {brief.metrics.map(({ name, value, target }) => <button type="button" key={name} onClick={() => go(target)}>
        <span>{t(name)}<ArrowUpRight size={15}/></span>
        <strong className={String(value).length > 12 ? "bl-long" : ""}>{value}</strong>
      </button>)}
    </div>}
    {text && !brief.empty && <button type="button" className="bl-priority" onClick={() => go(brief.priority.target)}>
      <strong>{t("Next check")}</strong>
      <span>{priorityText(brief.priority, t)}</span>
      <ArrowUpRight size={17}/>
    </button>}
    <div className={"bl-grid" + (voice ? " bl-voice-grid" : "")}>
      <div className="bl-main">
        {!waiting && !blocked && <>
          <Trend {...{ chart: brief.chart, days, setDays, t, lang }}/>
          <section className="bl-card">
            <h3><ListChecks size={18}/>{t("Review queue")}</h3>
            <Facts items={brief.actions} {...{ go, t }}/>
          </section>
          {role === "cmo" && <Channels {...{ brief, t }}/>}
          {role === "cfo" && <CashRunway {...{ brief, t }}/>}
          <section className="bl-card">
            <h3><Database size={17}/>{t("Source records")}</h3>
            <p>{t(brief.source)}</p>
            <Facts items={brief.details} {...{ go, t }}/>
            <p><Info size={15}/>{t(brief.note)}</p>
            <details><summary>{t("Read full briefing")}</summary><p>{text}</p></details>
          </section>
        </>}
      </div>
      <div ref={advisor} className="bl-chat">
        <SuiteLeadershipAdvisor key={JSON.stringify([role, lang, business.integration, business.connectionName])}
          {...{ brief, text, voice, business, t, lang }}/>
      </div>
    </div>
  </section>;
}
