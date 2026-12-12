import React, { useState } from "react";
import { ChartColumn, ChevronDown, Clock3, FilePenLine, ReceiptText, ShoppingBag, X } from "lucide-react";
import { breakdown, byDate, dayOf, formatDay, net, rm, statuses, total } from "./model";
import { RecordActions } from "./RecordActions";

function DateChart({ rows, sales, month, range, choose, lang, t }) {
  const [hover, setHover] = useState(null);
  const bins = byDate(rows, month);
  const peak = Math.max(2, ...bins.map((bin) => bin.paid + bin.pending));
  const active = bins[hover ?? range];
  const money = new Intl.NumberFormat(lang === "ms" ? "ms-MY" : "en-MY", {
    notation: "compact", maximumFractionDigits: peak > 100000 ? 1 : 2,
  });
  const label = (bin) => bin.first === bin.last ? String(bin.first) : bin.first + "–" + bin.last;
  const paid = sales ? t("Paid") : t("Expenses");

  return (
    <div className="bm-chart">
      <div className="bm-line">
        <h3>{sales ? t("Sales by date") : t("Expenses by date")}</h3>
        <span>{t("RM")}</span>
      </div>
      <div className="bm-key">
        <span>{paid}{active && " " + rm(active.paid)}</span>
        {sales && <span>{t("Pending")}{active && " " + rm(active.pending)}</span>}
      </div>
      <div className="bm-plot">
        <div className="bm-axis" aria-hidden="true">
          {[peak, Math.floor(peak / 2), 0].map((amount, i) => (
            <span key={i}>{money.format(amount / 100)}</span>
          ))}
        </div>
        <div className="bm-bars">
          {bins.map((bin, index) => {
            const detail = label(bin) + " · " + paid + " " + rm(bin.paid)
              + (sales ? " · " + t("Pending") + " " + rm(bin.pending) : "");
            return (
              <button type="button" key={bin.first} aria-label={detail} aria-pressed={index === range}
                onClick={() => choose(index === range ? null : index)}
                onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(index)} onBlur={() => setHover(null)}>
                <span className="bm-bar">
                  {bin.pending > 0 && <span className="bm-awaiting" style={{ height: (100 * bin.pending / peak) + "%" }} />}
                  <span style={{ height: (100 * bin.paid / peak) + "%" }} />
                </span>
                <span>{label(bin)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Ranking({ items, sum, sales, plan, busy, t }) {
  return (
    <section className="bm-box bm-rank">
      <h3>{sales ? t("Products by paid sales") : t("Expense categories")}</h3>
      {sales && <p>{t("After returns, by order date.")}</p>}
      {!items.length && <p>{t("Paid orders will appear here.")}</p>}
      {items.slice(0, 5).map(([name, amount]) => (
        <div className="bm-rank-row" key={name}>
          <div>
            <div className="bm-line"><span>{sales ? name : t(name)}</span><strong>{rm(amount)}</strong></div>
            <div className="bm-track"><div style={{ width: (sum ? 100 * amount / sum : 0) + "%" }} /></div>
          </div>
          {sales && (
            <button type="button" disabled={busy} onClick={() => plan(name)}
              aria-label={t("Plan post") + " · " + name} title={t("Plan post")}>
              <FilePenLine size={16} />
            </button>
          )}
        </div>
      ))}
      {sales && !!items.length && <p className="bm-plan"><FilePenLine size={15} />{t("Plan a post for a product")}</p>}
    </section>
  );
}

export default function Ledger({ rows, month, sales, t, lang, edit, busy, plan }) {
  const [range, setRange] = useState(null);
  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(8);
  const field = sales ? "channel" : "category";
  const choices = [...new Set(rows.map((row) => row[field]))];
  const selected = choices.includes(filter) ? filter : "";
  const paid = rows.filter((row) => !sales || row.status === "paid");
  const pending = rows.filter((row) => row.status === "pending");
  const sum = total(paid);
  const ranked = breakdown(rows, sales);
  const trimmed = byDate(rows, month)[range];
  const visible = rows.filter((row) => {
    const d = Number(row.date.slice(-2));
    return (!selected || row[field] === selected) && (!trimmed || (d >= trimmed.first && d <= trimmed.last));
  }).sort((a, b) => b.date.localeCompare(a.date));
  const count = (n) => t("Records · {count}").replace("{count}", String(n));

  function changeRange(next) {
    setRange(next);
    setLimit(8);
  }

  return (
    <>
      <section className="bm-box bm-overview">
        <div className="bm-total">
          <div>
            <span>{sales ? <ShoppingBag size={18} /> : <ReceiptText size={18} />}
              {sales ? t("Paid sales") : t("Total expenses")}</span>
            <strong>{rm(sum)}</strong>
            <small>{count(paid.length)}</small>
          </div>
          {sales ? (
            <div>
              <span><Clock3 size={16} />{t("Awaiting payment")} · {pending.length}</span>
              <strong>{rm(total(pending))}</strong>
            </div>
          ) : (
            <div>
              <span>{t("Largest category")}</span>
              <strong>{ranked.length ? t(ranked[0][0]) : "—"}</strong>
            </div>
          )}
        </div>
        {rows.length ? (
          <DateChart rows={rows} sales={sales} month={month} lang={lang} t={t} range={range} choose={changeRange} />
        ) : (
          <div className="bm-empty">
            <ChartColumn size={26} />
            <h3>{sales ? t("No sales this month") : t("No expenses this month")}</h3>
            <p>{sales ? t("Add an order to track paid and pending sales by date.")
              : t("Add an expense to compare dates and see your spending by category.")}</p>
          </div>
        )}
      </section>
      {!!rows.length && (
        <div className="bm-ledger">
          <section className="bm-box bm-entries">
            <div className="bm-line">
              <h3>{sales ? t("Sales records") : t("Expense records")} <small>({visible.length})</small></h3>
              <select value={selected} aria-label={sales ? t("Channel") : t("Category")}
                onChange={(e) => { setLimit(8); setFilter(e.target.value); }}>
                <option value="">{sales ? t("All channels") : t("All categories")}</option>
                {choices.map((item) => <option key={item} value={item}>{t(item)}</option>)}
              </select>
            </div>
            {trimmed && (
              <button type="button" className="bm-date-filter" onClick={() => changeRange(null)}
                aria-label={t("Clear date filter")}>
                {formatDay(dayOf(month, trimmed.first), lang)} – {formatDay(dayOf(month, trimmed.last), lang)}
                <X size={14} />
              </button>
            )}
            {!visible.length && <p>{t("No records match the filters.")}</p>}
            {visible.slice(0, limit).map((row) => (
              <div className="bm-row" key={row.id}>
                <div>
                  <strong>{row.title}</strong>
                  <small>{formatDay(row.date, lang)} · {t(row[field])}</small>
                </div>
                <div className="bm-amount">
                  <strong>{rm(net(row))}</strong>
                  {!!row.returnSen && <small>{t("Returned")} {rm(row.returnSen)}</small>}
                  {sales && <span className={"bm-pill bm-" + row.status}>{t(statuses.sales[row.status])}</span>}
                </div>
                <RecordActions row={row} edit={edit} t={t} busy={busy} />
              </div>
            ))}
            {visible.length > limit && (
              <button type="button" className="bm-more" onClick={() => setLimit(limit + 8)}>
                {t("Show more")}<ChevronDown size={16} />
              </button>
            )}
          </section>
          <Ranking items={ranked} sum={sum} sales={sales} t={t} busy={busy} plan={plan} />
        </div>
      )}
    </>
  );
}
