import React, { useId, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown, Circle, Eye, FilePenLine,
  Globe, MessageCircle, MousePointerClick, Send, ShoppingBag, Smartphone, Sparkles, Trash2, UsersRound,
} from "lucide-react";
import { CopyButton, Questions } from "./GuidedSteps";
import { rm } from "./model";
import { spend } from "./questions";
import { checkBrief, coachPrompt, guideSteps, manualText, metrics, objectives } from "./meta-guide.js";
import "./meta-guide.css";

const icons = { Awareness: Eye, Traffic: MousePointerClick, Engagement: MessageCircle, Leads: UsersRound, "App promotion": Smartphone, Sales: ShoppingBag };

export function MetaTabs({ manual, select, locked, t }) {
  return (
    <div role="group" aria-label={t("Meta Ads tools")} className="ma-tabs">
      <button type="button" aria-pressed={manual} disabled={locked} onClick={() => select(true)}>
        <BookOpen size={16} />{t("A–Z guide")}
      </button>
      <button type="button" aria-pressed={!manual} disabled={locked} onClick={() => select(false)}>
        <FilePenLine size={16} />{t("Campaign brief & AI")}
      </button>
    </div>
  );
}

function Brief({ answers, change, t, lang, start, locked }) {
  const [attempted, setAttempted] = useState(false);
  const issue = checkBrief(answers);
  const field = (key, value) => change({ [key]: value });
  const questions = (ids) => <Questions {...{ ids, answers, lang }} change={field}
    t={(key) => key === "Campaign cap" ? t("Planned spend") : t(key)} />;
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      setAttempted(true);
      if (!issue) start();
    }}>
      <fieldset className="ma-brief" disabled={locked}>
        <div>
          <h3>{t("What should your ad achieve?")}</h3>
          <p>{t("Choose one outcome. Get a personal walkthrough without AI or an ad account. Nothing is published here.")}</p>
        </div>
        <div className="ma-goals" role="group" aria-label={t("Campaign objective")}>
          {Object.entries(objectives).map(([objective, option]) => {
            const Icon = icons[objective];
            return (
              <button type="button" key={objective} aria-pressed={answers.objective === objective}
                onClick={() => change({ objective, metric: option.metric })}>
                <Icon size={19} />
                <span>{t(option.goal)}<small>{t(objective)}</small></span>
              </button>
            );
          })}
        </div>
        {questions(["name", "region", "audience", "price"])}
        <div className="ma-budget">
          {questions(["budget", "period", "days"])}
          <small>{answers.period === "Per day"
            ? t("Daily budgets are averages. Actual spend can vary by day.")
            : t("A lifetime budget covers the whole run.")}</small>
        </div>
        <details className="ma-options">
          <summary>{t("Offer, creative and review rule")} <ChevronDown size={16} /></summary>
          {questions(["placement", "creative", "offer", "angle", "adAction", "target"])}
        </details>
        <p>{t("Changing campaign answers restarts the checklist and chat. Keep personal and payment details out of your answers.")}</p>
        {attempted && issue && <p className="bm-error" role="alert">{t(issue)}</p>}
        <div className="bm-line">
          <small>{t("11 steps · Malaysia")}</small>
          <button type="submit" className="bm-primary">{t("Build my guide")}<ArrowRight size={16} /></button>
        </div>
      </fieldset>
    </form>
  );
}

function Report({ t, objective, report, update, locked }) {
  const data = metrics(report, objective);
  const fields = [["spent", "Amount spent (RM)"], ["impressions", "Impressions"], ["clicks", "Link clicks"]];
  if (objective !== "Traffic") fields.push(["results", objectives[objective].count]);
  return (
    <section className="ma-report">
      <h3>{t("Check your numbers")}</h3>
      <p>{t("Optional. Enter totals from one reporting period. Leave unknowns blank.")}</p>
      <div className="bm-questions">
        {fields.map(([key, label]) => <label key={key}>{t(label)}
          <input type="text" inputMode={key === "spent" ? "decimal" : "numeric"} maxLength={key === "spent" ? 14 : 10}
            disabled={locked} value={report[key]} onChange={(event) => update({ ...report, [key]: event.target.value })} />
        </label>)}
      </div>
      {data.error ? <p role="alert" className="bm-error">{t(data.error)}</p> : <>
        <dl aria-live="polite">
          <div><dt>{t("Link CTR")}</dt><dd>{data.ctr}</dd></div>
          <div><dt>{t("Cost per 1,000 impressions (CPM)")}</dt><dd>{data.cpm}</dd></div>
          <div><dt>{t("Cost per result")}</dt><dd>{data.cost}</dd></div>
        </dl>
        <p>{data.zero ? t("No results recorded. Check the destination and tracking before comparing costs.")
          : t("CTR uses link clicks divided by impressions. Cost per result uses the outcome count above. A dash means the ratio is unavailable.")}</p>
      </>}
    </section>
  );
}

function Coach({ t, business, lang, current, state, patch, report, answers, run, pending, locked }) {
  const available = !!business.connectionName && typeof business.ask === "function";
  const { history, question } = state;
  const [issue, setIssue] = useState("");
  const field = useRef(null);
  const log = useRef(null);
  const waiting = pending === "adcoach";
  const invalidReport = report && metrics(report, answers.objective).error;
  function ask(event) {
    event.preventDefault();
    if (!available || locked || invalidReport || !question.trim()) return;
    setIssue("");
    const prompt = coachPrompt({ answers, lang, t, current, history, report, question });
    if (!prompt) return setIssue("Shorten the campaign details or question and try again.");
    const failure = "The coach could not reply. Your question is still here.";
    run("adcoach", failure, async () => {
      const reply = await business.ask({ task: "adcoach", prompt });
      if (typeof reply !== "string" || !reply.trim()) return setIssue(failure);
      const turn = { step: current.title, question: question.trim(), reply: reply.trim() };
      patch({ question: "", history: [...history.slice(-11), turn] });
      requestAnimationFrame(() => {
        const entry = log.current?.lastElementChild;
        if (entry) log.current.scrollTop = entry.offsetTop;
      });
    });
  }
  return (
    <aside className="ma-coach" aria-label={t("Meta Ads coach")}>
      <div className="bm-line">
        <h3><Sparkles size={18} />{t("Meta Ads coach")}</h3>
        {!!history.length && <button type="button" disabled={locked} onClick={() => patch({ history: [], question: "" })}>
          <Trash2 size={14} />{t("Clear chat")}
        </button>}
      </div>
      <p>{t("Ask about this step")} · <strong>{current.title}</strong></p>
      {available ? <>
        <div className="ma-chat" ref={log} role="log" aria-label={t("Recent questions and replies")} aria-live="polite">
          {history.map((turn, i) => <article key={i}>
            <small>{turn.step}</small>
            <div className="ma-sent">{turn.question}</div>
            <div className="ma-reply">{turn.reply}</div>
          </article>)}
        </div>
        <button type="button" className="ma-suggestion" disabled={locked} onClick={() => {
          patch({ question: current.question }); field.current?.focus();
        }}>{current.question}</button>
        <form onSubmit={ask}>
          <label>{t("Ask a follow-up question")}
            <textarea ref={field} value={question} rows={3} maxLength={1200} disabled={locked}
              aria-label={t("Ask a follow-up question")} onChange={(event) => patch({ question: event.target.value })} />
          </label>
          <p>{t("Sending shares your campaign answers, this step, your question, relevant public shop facts and up to four recent exchanges with the provider.")}
            {report && " " + t("The report figures above will also be sent.")}</p>
          <p>{t("Chat and checklist progress are temporary. Do not send customer details, passwords or payment information.")}</p>
          {issue && <p className="bm-error" role="alert">{t(issue)}</p>}
          <div className="bm-line">
            <small>{business.connectionName}</small>
            <button type="submit" className="bm-primary" disabled={locked || !!invalidReport || !question.trim()}>
              <Send size={15} />{waiting ? t("Waiting for the coach…") : t("Send question")}
            </button>
          </div>
        </form>
      </> : <p>{t("Choose a default AI connection for chat. All manual steps work without one.")}</p>}
    </aside>
  );
}

export default function MetaGuide({ t, lang, business, state, setState, answers, change, run, pending, locked }) {
  const heading = useRef(null);
  const titleId = useId();
  const { step, completed } = state;
  const steps = guideSteps(answers, t);
  const current = steps[step];
  const last = step === steps.length - 1;
  const done = completed.includes(step);
  const report = last && current ? state.report : null;
  const manual = manualText(steps);
  function patch(values) {
    setState((prev) => ({ ...prev, ...values }));
  }
  function go(to) {
    patch({ step: to });
    requestAnimationFrame(() => {
      if (!heading.current || heading.current.querySelector("input:focus, textarea:focus, select:focus")) return;
      heading.current.focus({ preventScroll: true });
      heading.current.scrollIntoView({ block: "start" });
    });
  }
  return (
    <div className="ma-guide" ref={heading} tabIndex={-1}>
      {!current ? <Brief {...{ answers, change, t, lang, locked }} start={() => go(0)} /> : <>
        <div className="ma-briefline">
          <strong>{answers.name}</strong>
          <span>{t(answers.objective)} · {rm(spend(answers))} · {answers.region}</span>
          <button type="button" onClick={() => go(-1)} disabled={locked}><FilePenLine size={15} />{t("Edit answers")}</button>
        </div>
        <div className="ma-navigation">
          <label>
            {t("Jump to step")}
            <select value={step} aria-label={t("Jump to step")} disabled={locked} onChange={(event) => go(Number(event.target.value))}>
              {steps.map((item, i) => <option key={i} value={i}>
                {completed.includes(i) ? "✓ " : ""}{i + 1}. {item.title}
              </option>)}
            </select>
          </label>
          <div>
            <small>{t("Completed steps")} · {completed.length}/{steps.length}</small>
            <progress max={steps.length} value={completed.length} aria-label={t("Completed steps")} />
          </div>
        </div>
        <div className="ma-columns">
          <section className="ma-lesson" aria-labelledby={titleId}>
            <small>{t("Step")} {step + 1} / {steps.length}</small>
            <h3 aria-live="polite" id={titleId}>{current.title}</h3>
            <ol>
              {current.lines.map((line, i) => <li key={i}>{line}</li>)}
            </ol>
            {current.example && <div className="ma-example">
              <strong>{step === 1 ? t("Suggested campaign name") : t("Draft primary text")}</strong>
              <div>{current.example}</div>
              <CopyButton t={t} text={current.example} label="Copy draft" />
            </div>}
            {report && <Report {...{ t, report, locked }} objective={answers.objective} update={(report) => patch({ report })} />}
            <a href={current.link} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
              <Globe size={15} />{step === 0 ? t("Meta Business settings") : t("Meta reference")}<ArrowUpRight size={14} />
            </a>
            <p>{t("Options can vary by account and objective. Check the settings shown in Meta.")}</p>
            <button type="button" className="ma-mark" disabled={locked} aria-pressed={done}
              onClick={() => patch({ completed: done ? completed.filter((n) => n !== step) : [...completed, step] })}>
              {done ? <CheckCircle2 size={17} /> : <Circle size={17} />}
              {done ? t("Step complete") : t("Mark step complete")}
            </button>
            <div className="bm-line">
              <button type="button" disabled={locked} onClick={() => go(step - 1)}><ArrowLeft size={15} />{t("Back")}</button>
              {!last && <button type="button" className="bm-primary" disabled={locked} onClick={() => go(step + 1)}>
                {t("Next step")}<ArrowRight size={15} />
              </button>}
            </div>
            {completed.length === steps.length && <div className="bm-summary" role="status">
              <Check size={16} /> {t("Checklist complete. Nothing was sent to Meta.")}
            </div>}
          </section>
          <Coach {...{ t, business, lang, current, state, patch, report, answers, run, pending, locked }} />
        </div>
        <details className="ma-options">
          <summary>{t("Read all 11 steps")}<ChevronDown size={16} /></summary>
          <label>{t("Full manual guide")}<textarea rows={12} value={manual} readOnly /></label>
          <CopyButton t={t} text={manual} label="Copy full guide" />
        </details>
      </>}
    </div>
  );
}
