import React, { useId, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { dayOf, formatDay, rm } from "./model";
import { axisTicks, monthlyPerformance, trendPath } from "./performance.js";
import "./performance.css";

const series = ["sales", "expenses"];
const colours = ["#069c78", "#73d9b7", "#558be8", "#efb04d", "#9c78df", "#df738b", "#3e9ca6"];
const position = (i, length) => 100 * i / (length - 1);
const compact = (lang) => new Intl.NumberFormat(lang === "ms" ? "ms-MY" : "en-MY", {
  notation: "compact", maximumFractionDigits: 2,
});

export default function Performance({ books, month, lang, t, onGroup }) {
  const [weekly, setWeekly] = useState(true);
  const data = useMemo(() => monthlyPerformance(books, month, weekly), [books, month, weekly]);
  const trendTitle = useId();
  const channelTitle = useId();
  return (
    <div className="bm-performance">
      <section className="bm-perf-card bm-perf-trend" aria-labelledby={trendTitle}>
        <div className="bm-perf-header">
          <h3 id={trendTitle}>{t("Sales & expenses")}</h3>
          <div role="group" className="bm-perf-period" aria-label={t("Chart interval")}>
            <button type="button" aria-pressed={!weekly} onClick={() => setWeekly(false)}>{t("Daily")}</button>
            <button type="button" aria-pressed={weekly} onClick={() => setWeekly(true)}>{t("Weekly")}</button>
          </div>
        </div>
        <div className="bm-perf-key">
          <span><i className="bm-perf-sales" />{t("Paid sales after returns")}</span>
          <span><i className="bm-perf-expenses" />{t("Expenses")}</span>
        </div>
        <Trend key={month + weekly} {...{ month, lang, t, weekly }} points={data.points} peak={data.peak} />
      </section>
      <section className="bm-perf-card bm-perf-channels" aria-labelledby={channelTitle}>
        <h3 id={channelTitle}>{t("Sales channels")}</h3>
        <Channels key={month} {...{ lang, t, onGroup }} items={data.channels} total={data.total} />
      </section>
    </div>
  );
}

function Trend({ month, lang, t, weekly, points, peak }) {
  const [active, setActive] = useState(null);
  const id = useId();
  const ticks = axisTicks(peak);
  const money = compact(lang);
  const count = points.length;
  const selected = points[active ?? 0];
  const x = position(active ?? 0, count);
  const y = (value) => 100 - (value / ticks[0]) * 100;
  const labels = { sales: t("Paid sales"), expenses: t("Expenses") };
  const day = (n) => formatDay(dayOf(month, n), lang);
  const period = selected.first === selected.last ? day(selected.first)
    : selected.first + "–" + day(selected.last);
  const values = [period, ...series.map((key) => labels[key] + " " + rm(selected[key]))];
  const dateTicks = weekly ? points.map((_, i) => i)
    : Array.from({ length: 7 }, (_, i) => Math.round(i * (count - 1) / 6));

  function inspect(event) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.round((event.clientX - left) * (count - 1) / width);
    setActive(Math.min(count - 1, Math.max(0, index)));
  }
  function step(event) {
    const index = active ?? 0;
    const keys = {
      ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1,
      Home: 0, End: count - 1,
    };
    if (event.key === "Escape") return setActive(null);
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    setActive(Math.max(0, Math.min(keys[event.key], count - 1)));
  }

  return (
    <div className="bm-perf-graph">
      <div className="bm-perf-axis" aria-hidden="true">
        {ticks.map((tick) => <span key={tick}>{t("RM")} {money.format(tick / 100)}</span>)}
      </div>
      <div className="bm-perf-plot" role="slider" tabIndex={0} aria-label={t("Sales & expenses")}
        aria-valuemin={1} aria-valuemax={count} aria-valuenow={(active ?? 0) + 1}
        aria-valuetext={values.join(" · ")} aria-describedby={id + "-help"}
        onPointerDown={inspect} onPointerMove={inspect}
        onPointerLeave={(event) => { if (event.pointerType !== "touch") setActive(null); }}
        onFocus={() => setActive((index) => index ?? 0)} onBlur={() => setActive(null)} onKeyDown={step}>
        <span className="bm-perf-help" id={id + "-help"}>{t("Use the arrow keys to explore each period.")}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" width="100%" height="100%">
          <defs>
            {series.map((key) => (
              <linearGradient key={key} id={id + key} x1="0" y1="0" x2="0" y2="1" className={"bm-perf-" + key}>
                <stop offset="0%" stopColor="currentColor" stopOpacity={key === "sales" ? 0.24 : 0.17} />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.015" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((tick) => <line key={tick} x1="0" x2="100" y1={y(tick)} y2={y(tick)}
            className="bm-perf-gridline" vectorEffect="non-scaling-stroke" />)}
          {series.map((key) => {
            const path = trendPath(points, key, ticks[0]);
            return (
              <g key={key} className={"bm-perf-" + key}>
                <path d={path + " L100 100 L0 100 Z"} fill={"url(#" + id + key + ")"} />
                <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                  strokeDasharray={!peak && key === "expenses" ? "6 7" : undefined} vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </svg>
        {dateTicks.map((i) => <span key={i} className="bm-perf-date" aria-hidden="true"
          style={{ left: position(i, count) + "%" }}>
          {points[i].first}{points[i].last !== points[i].first && "–" + points[i].last}
        </span>)}
        {!peak && active === null && <span className="bm-perf-empty">{t("No paid sales or expenses this month.")}</span>}
        {active !== null && <span className="bm-perf-cursor" style={{ left: x + "%" }} />}
        {points.map((point, i) => (weekly || i === active) && series.map((key) =>
          (point[key] || active === i) ? <i key={key + i} className={"bm-perf-dot bm-perf-" + key}
            data-active={active === i} style={{ left: position(i, count) + "%", top: y(point[key]) + "%" }} /> : null))}
        {active !== null &&
          <div className="bm-perf-tooltip" role="tooltip" style={{
            left: x + "%", transform: "translateX(-" + x + "%)",
            [y(Math.max(selected.sales, selected.expenses)) < 50 ? "bottom" : "top"]: "2%",
          }}>
            <b>{period}</b>
            {series.map((key) => <span key={key}>
              <i className={"bm-perf-" + key} />{labels[key]}<b>{rm(selected[key])}</b>
            </span>)}
          </div>}
      </div>
    </div>
  );
}

function Channels({ items, total, lang, t, onGroup }) {
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  const current = items.find((item) => item.name === (hover ?? pinned));
  const percent = new Intl.NumberFormat(lang === "ms" ? "ms-MY" : "en-MY", {
    style: "percent", maximumFractionDigits: 1,
  });
  const share = (item) => item.fraction < 0.001 ? "<0.1%" : percent.format(item.fraction);
  const amount = total >= 1000000 ? t("RM") + " " + compact(lang).format(total / 100) : rm(total);
  return (
    <div className="bm-perf-split" data-count={items.length}>
      <div className="bm-perf-ring" title={rm(current?.amount ?? total)}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {!items.length && <circle cx="60" cy="60" r="51" stroke="var(--bm-border)" />}
          {items.map((item, i) => {
            const arc = item.fraction * 100;
            const gap = items.length > 1 ? Math.min(0.64, arc * 0.12) : 0;
            return (
              <circle key={item.name} cx="60" cy="60" r="51" pathLength={100} stroke={colours[i]}
                strokeDasharray={(arc - gap) + " 100"} strokeDashoffset={-item.start * 100 - gap / 2}
                data-muted={!!current && current !== item} data-active={current === item}
                onPointerEnter={() => setHover(item.name)} onPointerLeave={() => setHover(null)} />
            );
          })}
        </svg>
        <div className="bm-perf-center">
          <strong>{current ? share(current) : amount}</strong>
          <span>{current ? t(current.name) : t("Paid sales")}</span>
        </div>
      </div>
      {items.length ? <div className="bm-perf-legend">
        {items.map((item, i) => (
          <button key={item.name} type="button" aria-pressed={pinned === item.name}
            data-current={current === item}
            onPointerEnter={() => setHover(item.name)} onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(item.name)} onBlur={() => setHover(null)}
            onClick={() => setPinned(pinned === item.name ? null : item.name)}
            onKeyDown={(event) => { if (event.key === "Escape") { setPinned(null); setHover(null); } }}>
            <i style={{ color: colours[i] }} />
            <span>{t(item.name)}</span>
            <b>{rm(item.amount)}</b>
            <span>{share(item)}</span>
          </button>
        ))}
      </div> : <div className="bm-perf-invite">
        <p>{t("No paid sales yet.")}</p>
        {onGroup && <button type="button" onClick={() => onGroup("sales")}><Plus size={15} />{t("Record a sale")}</button>}
      </div>}
    </div>
  );
}
