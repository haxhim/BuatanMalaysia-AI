import React from "react";
import {
  ArrowDownRight, ArrowUpRight, BookOpenCheck, BusFront, ChartNoAxesCombined,
  FlaskConical, Minus, NotebookPen, Plus,
} from "lucide-react";
import { arrivals, average, clock, firstBus, lastBus, referenceBus } from "./model";

// The skyline sits on the same baseline as the bus. All artwork is local.
function Campus() {
  return (
    <svg aria-hidden="true" className="bm-uni-campus" viewBox="0 0 210 138" fill="none">
      <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <circle cx="138" cy="55" r="47" fill="currentColor" fillOpacity=".08" strokeDasharray="3 5"/>
        <path d="M3 119h202M38 112V69h144v43M61 69V56l49-24 49 24v13M53 61h114M110 32V13h20l-5 5 5 5h-20M77 69v23m14-23v23m14-23v23m14-23v23m14-23v23m14-23v23M42 75h15v14H42zm120 0h15v14h-15z"/>
        <circle cx="110" cy="49" r="6"/>
        <path d="M14 119V97m0 11c-15-1-7-24 0-31 8 8 14 30 0 31Zm180 11V83m0 22c-17-2-6-39 0-46 8 10 17 44 0 46Z"/>
      </g>
      <g fill="#073e60" stroke="#99f5e4" strokeWidth="2.3" strokeLinejoin="round">
        <path d="M35 115V78q0-7 8-7h88q9 0 12 6l11 17 1 21Z"/>
        <path d="M35 99h120M38 107h116M47 77h14v15H47zm21 0h14v15H68zm21 0h14v15H89zm41 0h6l10 15h-16z" fill="#8bede1"/>
        <path d="M110 115V77h13v38zM150 100v6"/>
        <circle cx="57" cy="115" r="9"/><circle cx="135" cy="115" r="9"/>
        <path d="M54 115h6m72 0h6M14 125h176" />
      </g>
    </svg>
  );
}

const position = (minute) => `${100 * minute / lastBus}%`;

function Timeline({ bus, t }) {
  return (
    <figure className="bm-uni-chart" aria-label={t("Waiting time by arrival")}>
      <div className="bm-uni-chart-row bm-uni-axis">
        <span>{t("Arrival")}</span>
        <div className="bm-uni-scale">
          <span className="bm-uni-bus-pin" style={{ left: `min(${position(bus)}, 100% - 27px)` }}>
            <BusFront size={14} /> {clock(bus)}
          </span>
        </div>
        <span>{t("Wait")}</span>
      </div>
      {arrivals.map((minute) => (
        <div className="bm-uni-chart-row" key={minute}>
          <span>{clock(minute)}</span>
          <div className="bm-uni-track" aria-hidden="true">
            <span className="bm-uni-original" style={{ left: position(minute), width: position(referenceBus - minute) }} />
            <span className="bm-uni-interval" style={{ left: position(minute), width: position(bus - minute) }} />
            <span className="bm-uni-marker" style={{ left: position(bus) }} />
          </div>
          <strong>{bus - minute} {t("min")}</strong>
        </div>
      ))}
      <figcaption>
        <span><i />{t("Trial")}</span>
        <span><i />{t("Original timetable")}</span>
      </figcaption>
    </figure>
  );
}

export default function Experiment({ bus, changeBus, record, recorded, full, t }) {
  const delta = average(bus) - average(referenceBus);
  return (
    <section className="bm-uni-paper bm-uni-experiment" aria-label={t("Campus bus simulation")}>
      <div className="bm-uni-cover">
        <Campus />
        <div className="bm-uni-eyebrow"><FlaskConical size={15} />{t("Simulation")}</div>
        <h2>{t("Campus bus wait times")}</h2>
        <span className="bm-uni-metric-label">{t("Average wait")}</span>
        <output className="bm-uni-metric" aria-live="polite" aria-label={t("Average wait")}>
          <strong>{average(bus)}</strong> {t("min")}
          <span className={delta > 0 ? "bm-uni-longer" : ""}>
            {delta === 0 ? t("Unchanged") : <>
              {delta < 0 ? <ArrowDownRight size={17} /> : <ArrowUpRight size={17} />}
              {Math.abs(delta)} {t("min")}
              <span className="bm-uni-sr">{delta < 0 ? t("shorter") : t("longer")}</span>
            </>}
          </span>
        </output>
        <p>{t("Original timetable")} · {clock(referenceBus)} · {average(referenceBus)} {t("min")}</p>
      </div>
      <div className="bm-uni-sheet">
        <Timeline bus={bus} t={t} />
        <div className="bm-uni-stepper">
          <strong>{t("Bus departure")}</strong>
          <div className="bm-uni-tools">
            <button type="button" aria-label={t("One minute earlier")} disabled={bus <= firstBus} onClick={() => changeBus(bus - 1)}><Minus size={16} /></button>
            <b>{clock(bus)}</b>
            <button type="button" aria-label={t("One minute later")} disabled={bus >= lastBus} onClick={() => changeBus(bus + 1)}><Plus size={16} /></button>
          </div>
        </div>
        <input type="range" min={firstBus} max={lastBus} step={1} value={bus}
          aria-label={t("Bus departure")} aria-valuetext={clock(bus)}
          style={{ "--bm-uni-fill": `${100 * (bus - firstBus) / (lastBus - firstBus)}%` }}
          onChange={(event) => changeBus(Number(event.target.value))} />
        <div className="bm-uni-ticks"><span>{clock(firstBus)}</span><span>{clock(lastBus)}</span></div>
        <div className="bm-uni-formula">
          <ChartNoAxesCombined size={17} />
          <span>({arrivals.map((arrival) => bus - arrival).join(" + ")}) ÷ {arrivals.length} = <b>{average(bus)} {t("min")}</b></span>
        </div>
        <button type="button" className="bm-uni-action bm-uni-record" onClick={record} disabled={!recorded && full}>
          {recorded ? <><BookOpenCheck size={17} />{t("View logged trial")}</> : <><NotebookPen size={17} />{t("Add trial to log")}</>}
        </button>
      </div>
    </section>
  );
}
