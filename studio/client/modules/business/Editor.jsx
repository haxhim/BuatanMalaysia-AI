import React, { useEffect, useRef, useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import {
  categories, channels, decimal, formatDay, MAX_DATE, MIN_DATE, parseRM, rm, statuses, validDate, validRow,
} from "./model";

export const createLabels = { sales: "Add sale", expenses: "Add expense", posts: "Plan post" };
const editLabels = { sales: "Edit sale", expenses: "Edit expense", posts: "Edit post" };
const deleteLabels = { sales: "Delete sale", expenses: "Delete expense", posts: "Delete post" };
const titles = { sales: "Product or order", expenses: "Expense description", posts: "Post title" };
const hints = { sales: "e.g. Pineapple tarts", expenses: "e.g. Gift boxes", posts: "e.g. Weekend orders" };

function makeId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
}

function Select({ label, value, options, onChange, t }) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, text]) => <option key={key} value={key}>{t(text)}</option>)}
      </select>
    </label>
  );
}
const pairs = (items) => items.map((item) => [item, item]);

export default function Editor({ action, close, commit, busy, demo, lang, t }) {
  const { group, row, remove, date, product } = action;
  const sale = group === "sales", post = group === "posts";
  const labels = remove ? deleteLabels : row ? editLabels : createLabels;
  const dialog = useRef(null);
  const [draft, setDraft] = useState(() => ({
    title: row?.title ?? product ?? "",
    date: row?.date ?? date,
    channel: row?.channel ?? channels[group]?.[0],
    category: row?.category ?? categories[0],
    status: row?.status ?? (sale ? "paid" : "draft"),
    amount: row?.amountSen ? decimal(row.amountSen) : "",
    returned: row?.returnSen ? decimal(row.returnSen) : "",
    time: row?.time ?? "12:00",
    caption: row?.caption ?? (product ? t("Weekend orders are open for {product}.").replace("{product}", () => product) : ""),
  }));
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    element.querySelector(remove ? "[data-cancel]" : "input")?.focus();
    return () => element.close();
  }, [remove]);

  function change(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setError("");
  }
  const bind = (key) => ({ value: draft[key], onChange: (e) => change(key, e.target.value) });

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    let next = null;
    if (!remove) {
      next = { id: row?.id ?? makeId(), date: draft.date, title: draft.title.trim() };
      if (!next.title) return setError("Enter a name or description.");
      if (!validDate(next.date)) return setError("Choose a valid date.");
      if (post) {
        Object.assign(next, {
          time: draft.time, caption: draft.caption.trim(), status: draft.status, channel: draft.channel,
        });
        if (!next.caption) return setError("Write a caption first.");
      } else {
        next.amountSen = parseRM(draft.amount);
        if (!next.amountSen) return setError("Enter RM 0.01 to RM 99,999,999.99 with up to two decimal places.");
        if (sale) {
          next.status = draft.status;
          next.channel = draft.channel;
          next.returnSen = draft.returned.trim() ? parseRM(draft.returned) : 0;
          if (next.returnSen === null || next.returnSen > next.amountSen)
            return setError("Enter a return between zero and the sale amount, with up to two decimal places.");
          if (next.status === "pending" && next.returnSen)
            return setError("Clear the return before marking this order as pending.");
        } else next.category = draft.category;
      }
      if (!validRow(group, next)) return setError("Check the date, time and other fields.");
    }
    setError("");
    const message = await commit(next);
    if (message) setError(message);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="bm-business-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}
    >
      <form onSubmit={submit} noValidate>
        <div className="bm-line">
          <h3 id="bm-business-title">{t(labels[group])}</h3>
          <button type="button" disabled={busy} onClick={close} aria-label={t("Close")}><X size={19} /></button>
        </div>
        {demo && <strong className="bm-pill">{t("Kuih shop demo")}</strong>}
        {remove ? (
          <div className="bm-confirm">
            <strong>{row.title}</strong>
            <div>{formatDay(row.date, lang, { day: "numeric", month: "long", year: "numeric" })} · {post ? t(row.channel) : rm(row.amountSen)}</div>
            <p>{t("This record will be deleted permanently.")}</p>
          </div>
        ) : (
          <fieldset disabled={busy}>
            <label className="bm-wide">
              {t(titles[group])}
              <input {...bind("title")} maxLength={80} placeholder={t(hints[group])} autoComplete="off" required />
            </label>
            <label>
              {t("Date")}
              <input type="date" {...bind("date")} min={MIN_DATE} max={MAX_DATE} required />
            </label>
            {post ? (
              <label>
                {t("Time in Malaysia")}
                <input type="time" {...bind("time")} required />
              </label>
            ) : (
              <label>
                {t("Amount (RM)")}
                <input inputMode="decimal" {...bind("amount")} maxLength={16} placeholder={t("0.00")} required />
              </label>
            )}
            {sale || post ? (
              <>
                <Select label={t("Channel")} value={draft.channel} options={pairs(channels[group])}
                  onChange={(v) => change("channel", v)} t={t} />
                <Select label={t("Status")} value={draft.status} options={Object.entries(statuses[group])}
                  onChange={(v) => change("status", v)} t={t} />
              </>
            ) : (
              <Select label={t("Category")} value={draft.category} options={pairs(categories)}
                onChange={(v) => change("category", v)} t={t} />
            )}
            {sale && (draft.status === "paid" || draft.returned) && (
              <label className="bm-wide">
                {t("Returns (RM, optional)")}
                <input inputMode="decimal" {...bind("returned")} maxLength={16} placeholder={t("0.00")} />
              </label>
            )}
            {post && (
              <label className="bm-wide">
                {t("Caption")}
                <textarea aria-label={t("Caption")} {...bind("caption")} maxLength={1500} rows={5} required />
              </label>
            )}
            <p className="bm-wide">
              {post ? t("Plan only. Copy your caption to publish it yourself.")
                : t("For your records only. No money is transferred. Leave out personal details.")}
            </p>
          </fieldset>
        )}
        {error && <p className="bm-error" role="alert">{t(error)}</p>}
        <div className="bm-footer">
          <button type="button" disabled={busy} data-cancel onClick={close}>{t("Cancel")}</button>
          <button type="submit" className={remove ? "bm-danger" : "bm-primary"} disabled={busy}>
            {remove ? <Trash2 size={16} /> : <Check size={17} />}
            {busy ? t("Saving…") : remove ? t("Delete") : t("Save")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
