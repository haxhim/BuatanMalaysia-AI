import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, FileCheck2, LoaderCircle, Sparkles, X,
} from "lucide-react";
import { channels, dayOf, formatDay, monthDays, rm, validDate } from "./model";
import {
  calendarBatches, calendarDrafts, generateCalendar, invalidPlan, missingBrief,
} from "./calendar-planner";
import "./calendar-planner.css";

function productBrief(product) {
  if (!product) return "";
  return [product.name + " · " + rm(product.priceSen), product.description].filter(Boolean).join("\n");
}

function Channel({ value, change, t }) {
  return (
    <label>
      {t("Channel")}
      <select value={value} onChange={event => change(event.target.value)}>
        {channels.posts.map(channel => <option key={channel} value={channel}>{t(channel)}</option>)}
      </select>
    </label>
  );
}

function DateInput({ month, value, change, label }) {
  return (
    <label>
      {label}
      <input type="date" value={value} onChange={event => change(event.target.value)}
        min={dayOf(month, 1)} max={dayOf(month, monthDays(month))} required />
    </label>
  );
}

function Brief({ answers, products, update, month, lang, t, batches, connectionName, disabled }) {
  const dates = batches.flat();
  const range = (dates.length < 2 ? dates : [dates[0], dates.at(-1)])
    .map(date => formatDay(date, lang)).join(" – ");
  const custom = !products.some(item => item.id === answers.productId);
  return (
    <fieldset className="bcp-brief" disabled={disabled}>
      <div className="bcp-period" role="group" aria-label={t("Planning period")}>
        <button type="button" aria-pressed={answers.period === "week"} onClick={() => update({ period: "week" })}>
          {t("Week")}
        </button>
        <button type="button" aria-pressed={answers.period === "month"} onClick={() => update({ period: "month" })}>
          {t("Month")}
        </button>
      </div>
      <div className="bcp-dates">
        <CalendarDays size={16} />
        <span>{range}</span>
        <span>{dates.length === 1 ? t("1 day") : t("{count} days").replace("{count}", dates.length)}</span>
      </div>
      {answers.period === "week" ? (
        <DateInput month={month} value={answers.start} change={start => update({ start })} label={t("Start date")} />
      ) : (
        <div className="bcp-month">
          <strong>{formatDay(month + "-01", lang, { month: "long", year: "numeric" })}</strong>
          <p>{t("One draft for every day of this month.")}</p>
        </div>
      )}
      <Channel value={answers.channel} change={channel => update({ channel })} t={t} />
      {answers.period === "week" && dates.length > 0 && dates.length < 7 &&
        <p className="bm-wide">{t("This week stops at the end of the selected month.")}</p>}
      <div className="bcp-product">
        {products.length > 0 && (
          <label>
            {t("Catalog product")}
            <select value={custom ? "" : answers.productId} onChange={event => {
              const productId = event.target.value;
              update({ productId, product: productBrief(products.find(item => item.id === productId)) });
            }}>
              {products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
              <option value="">{t("Enter my own product")}</option>
            </select>
          </label>
        )}
        <label>
          {t("What are you promoting?")}
          <textarea value={answers.product} onChange={event => update({ product: event.target.value })}
            rows={products.length ? 3 : 5} maxLength={600} required
            placeholder={t("e.g. Pandan cake made with fresh coconut milk")} />
        </label>
      </div>
      <div className="bcp-questions">
        <label>
          {t("What do you want to achieve?")}
          <input value={answers.goal} onChange={event => update({ goal: event.target.value })}
            placeholder={t("e.g. Get more weekend orders")} maxLength={300} required />
        </label>
        <label>
          {t("Who do you want to reach?")}
          <input value={answers.audience} onChange={event => update({ audience: event.target.value })}
            placeholder={t("e.g. Families in Melaka")} maxLength={300} required />
        </label>
      </div>
      <div className="bm-wide bcp-disclosure">
        {connectionName ? (
          <p>
            {t("Your answers, dates and relevant public shop details go to")} <strong>{connectionName}</strong>.{" "}
            {t("Each request covers up to seven days. Leave out personal details.")}
          </p>
        ) : (
          <p>{t("Choose a default AI connection first.")} <a href="#/connections">{t("AI connections")}</a></p>
        )}
      </div>
    </fieldset>
  );
}

function Review({ drafts, setDrafts, active, setActive, month, t, lang, disabled, clearError }) {
  const current = drafts[active];
  const selected = drafts.filter(row => !row.excluded).length;
  const list = useRef(null);
  useEffect(() => {
    const chosen = list.current?.querySelector('[aria-pressed="true"]');
    if (!chosen) return;
    const viewport = list.current.getBoundingClientRect();
    const bounds = chosen.getBoundingClientRect();
    if (bounds.top < viewport.top || bounds.bottom > viewport.bottom ||
        bounds.left < viewport.left || bounds.right > viewport.right)
      chosen.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);
  function change(patch) {
    clearError();
    setDrafts(items => items.map((row, index) => index === active ? { ...row, ...patch } : row));
  }
  return (
    <div className="bcp-review">
      <div className="bcp-choices">
        <div className="bm-line">
          <strong>{t("Selected drafts")} · {selected}/{drafts.length}</strong>
          <button type="button" disabled={disabled} onClick={() => {
            clearError();
            setDrafts(items => items.map(row => ({ ...row, excluded: selected === drafts.length })));
          }}>
            {selected === drafts.length ? t("Clear selection") : t("Select all")}
          </button>
        </div>
        <div className="bcp-days" ref={list}>
          {drafts.map((row, index) => (
            <button key={row.id} type="button" onClick={() => setActive(index)}
              aria-pressed={index === active} disabled={disabled}>
              <span className="bcp-day-number">{validDate(row.date) ? Number(row.date.slice(-2)) : "–"}</span>
              <span className="bcp-summary">
                <strong>{row.title || t("Daily task")}</strong>
                <small>{row.excluded ? t("Skipped") : [
                  validDate(row.date) && formatDay(row.date, lang, { weekday: "short" }), row.time, t(row.channel),
                ].filter(Boolean).join(" · ")}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="bcp-editor">
        <div className="bm-line">
          <label className="bcp-include">
            <input type="checkbox" checked={!current.excluded} disabled={disabled}
              onChange={event => change({ excluded: !event.target.checked })} />
            {t("Include this draft")}
          </label>
          <div className="bcp-step">
            <button type="button" disabled={disabled || !active} aria-label={t("Previous draft")}
              onClick={() => setActive(active - 1)}><ChevronLeft size={17} /></button>
            <span>{active + 1} / {drafts.length}</span>
            <button type="button" disabled={disabled || active === drafts.length - 1} aria-label={t("Next draft")}
              onClick={() => setActive(active + 1)}><ChevronRight size={17} /></button>
          </div>
        </div>
        <fieldset disabled={disabled}>
          <label className="bm-wide">
            {t("Daily task")}
            <input value={current.title} maxLength={80} required onChange={event => change({ title: event.target.value })} />
          </label>
          <DateInput label={t("Date")} month={month} value={current.date} change={date => change({ date })} />
          <label>
            {t("Time in Malaysia")}
            <input type="time" value={current.time} required onChange={event => change({ time: event.target.value })} />
          </label>
          <div className="bm-wide">
            <Channel value={current.channel} change={channel => change({ channel })} t={t} />
          </div>
          <label className="bm-wide">
            {t("Caption")}
            <textarea value={current.caption} maxLength={1500} rows={4} required
              onChange={event => change({ caption: event.target.value })} />
          </label>
        </fieldset>
      </div>
    </div>
  );
}

export default function CalendarPlanner({ business, month, day, today, t, lang, busy, savePlan }) {
  const { products = [], selectedId, connectionName, ask } = business;
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState(null);
  const [completed, setCompleted] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [reviewing, setReviewing] = useState(false);
  const [active, setActive] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [interviewing, setInterviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const request = useRef(null);
  const committing = useRef(false);
  const locked = busy || generating || saving || interviewing;
  const canAsk = connectionName && typeof ask === "function";
  const batches = answers ? calendarBatches(month, answers.period, answers.start) : [];
  const count = batches.flat().length;
  const done = completed.flat().length;

  // Unmounting a month or leaving the real calendar stops pending batches.
  useEffect(() => () => request.current?.abort(), []);
  function toggle() {
    if (!answers) {
      const product = products.find(item => item.id === selectedId) || products[0];
      const start = [day, today].find(date => validDate(date) && date.startsWith(month)) || dayOf(month, 1);
      setAnswers({
        period: "week", start, channel: channels.posts[0], goal: "", audience: "",
        productId: product?.id || "", product: productBrief(product),
      });
    }
    setSaved(false);
    setOpen(!open);
  }

  function update(fields) {
    setAnswers(previous => ({ ...previous, ...fields, ...("productId" in fields ? {questions:[]} : {}) }));
    setCompleted([]);
    setError("");
  }

  async function interview() {
    if (request.current || locked || !canAsk) return;
    const controller = new AbortController();
    request.current = controller;
    setInterviewing(true);
    setError("");
    try {
      const { product, goal, audience, channel, period, questions = [] } = answers;
      const text = await ask({ task: "calendarQuestion", prompt: JSON.stringify({
        product, goal, audience, channel, period, questions,
      }) });
      if (controller.signal.aborted) return;
      const question = text.trim();
      if (!question || question.length > 400) throw new Error();
      update({ questions: [...questions, { question, answer: "" }] });
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure?.status ? failure.message : "Could not get a question. Try again or generate your plan.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setInterviewing(false);
      }
    }
  }

  async function generate(event) {
    event.preventDefault();
    if (request.current || locked || !canAsk) return;
    const controller = new AbortController();
    request.current = controller;
    setGenerating(true);
    setError("");
    try {
      const result = await generateCalendar({
        ask, answers, batches, lang, completed, signal: controller.signal,
        onBatch: rows => setCompleted(previous => [...previous, rows]),
      });
      if (!result || controller.signal.aborted) return;
      setDrafts(result);
      setCompleted([]);
      setActive(0);
      setReviewing(true);
    } catch (failure) {
      if (!controller.signal.aborted) {
        const known = [invalidPlan, missingBrief].includes(failure?.message) || failure?.status;
        setError(known ? failure.message : "Could not generate the plan. Check your AI connection and try again.");
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setGenerating(false);
      }
    }
  }

  function stop() {
    request.current?.abort();
    request.current = null;
    setGenerating(false);
  }

  async function approve() {
    if (committing.current || locked) return;
    const result = calendarDrafts(drafts, month);
    if (result.error) {
      if (result.id) setActive(drafts.findIndex(row => row.id === result.id));
      setError(result.error);
      return;
    }
    committing.current = true;
    setSaving(true);
    setError("");
    try {
      const message = await savePlan(result.drafts);
      if (message) return setError(message);
      setSaved(true);
      setDrafts([]);
      setCompleted([]);
      setReviewing(false);
      setOpen(false);
      setAnswers(null);
    } catch {
      setError("Could not save. Your draft is still here.");
    } finally {
      committing.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="bcp" aria-label={t("AI content planner")}>
      <div className="bcp-header">
        <span className="bcp-spark">{saved ? <Check size={21} /> : <Sparkles size={21} />}</span>
        <div>
          <h3>{reviewing && open ? t("Review your drafts") : t("AI content planner")}</h3>
          <p role="status">
            {saved ? t("Drafts added to the content calendar.") : reviewing && open
              ? t("Edit or skip any day. Publishing is always manual.")
              : t("Get a daily task, caption and suggested posting time for a week or month.")}
          </p>
        </div>
        <button type="button" className={open ? "bcp-close" : "bm-primary"}
          aria-expanded={open} disabled={locked} onClick={toggle}
          aria-label={open ? t("Collapse planner") : undefined}>
          {open ? <X size={19} /> : <>
            {drafts.length || completed.length ? t("Resume plan") : t("Plan with AI")} <ChevronDown size={16} />
          </>}
        </button>
      </div>
      {open && (
        <div className="bcp-body">
          {reviewing ? (
            <>
              <Review {...{ drafts, setDrafts, active, setActive, month, t, lang }} disabled={locked}
                clearError={() => setError("")} />
              {error && <p role="alert" className="bm-error">{t(error)}</p>}
              <div className="bcp-footer">
                <button type="button" disabled={locked} onClick={() => { setReviewing(false); setError(""); }}>
                  <ArrowLeft size={16} />{t("Edit answers")}
                </button>
                <button type="button" className="bm-primary" disabled={locked || drafts.every(row => row.excluded)}
                  onClick={approve}>
                  <FileCheck2 size={17} />{saving ? t("Saving…") : t("Approve and save drafts")}
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={generate}>
              <Brief {...{ answers, products, update, month, lang, t, batches }}
                connectionName={canAsk ? connectionName : ""} disabled={locked} />
              {canAsk && <div className="bcp-interview">
                {answers.questions?.map(({question,answer},i)=>
                  <label key={i}>{question}
                    <input disabled={locked} value={answer} maxLength={400} onChange={event=>update({
                      questions:answers.questions.map((entry,index)=>index===i?{question,answer:event.target.value}:entry)
                    })}/>
                  </label>)}
                {(answers.questions?.length || 0) < 3 && <button type="button" onClick={interview}
                  disabled={locked || !answers.product.trim() || answers.questions?.at(-1)?.answer.trim()===""}>
                  <Sparkles size={16}/>{t(interviewing ? "Preparing a question…" : answers.questions?.length ? "Ask another question" : "Let AI ask me a question")}
                </button>}
                <small>{t("Optional. Answer up to three follow-up questions to tailor the plan.")}</small>
              </div>}
              {(generating || done > 0) && (
                <div className="bcp-progress" role="status">
                  <progress value={done} max={count} />
                  <span>{t("{done} of {total} days prepared").replace("{done}", done).replace("{total}", count)}</span>
                </div>
              )}
              {error && <p role="alert" className="bm-error">{t(error)}</p>}
              <div className="bcp-footer">
                <small><Clock3 size={15} />{t("Malaysia time")} · UTC+8</small>
                {drafts.length > 0 && !generating && (
                  <button type="button" disabled={locked} onClick={() => { setReviewing(true); setError(""); }}>
                    {t("Back to preview")}
                  </button>
                )}
                {generating ? (
                  <button type="button" onClick={stop}><LoaderCircle className="bcp-spin" size={16} />{t("Stop planning")}</button>
                ) : (
                  <button type="submit" className="bm-primary" disabled={locked || !canAsk || !count}>
                    <Sparkles size={16} />
                    {done ? t("Continue plan") : drafts.length ? t("Generate new plan") : t("Generate plan")}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
