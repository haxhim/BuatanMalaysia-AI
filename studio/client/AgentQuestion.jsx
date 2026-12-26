import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircleQuestion } from "lucide-react";
import { Btn, useStudio } from "./ui";
import "./agent-question.css";

export function AnswerHistory({ items }) {
  const { t } = useStudio();
  if (!items?.length) return null;
  return (
    <dl className="agent-answers" aria-label={t("Your answers")}>
      {items.map(({ question, answer }, i) => (
        <div key={i}>
          <dt>{question}</dt>
          <dd>{answer}</dd>
        </div>
      ))}
    </dl>
  );
}

// The parent keys this card by the server batch ID. A poll can update the
// conversation without selecting an answer or discarding a draft.
export function AgentQuestion({ run, busy, blocked, onAnswer, onStop }) {
  const { t } = useStudio();
  const [step, setStep] = useState(0);
  const [choices, setChoices] = useState({});
  const [drafts, setDrafts] = useState({});
  const title = useRef(null);
  const group = useId();
  const { question, options } = run.questions[step];
  const last = step === run.questions.length - 1;
  const answers = run.questions.map(({ options }, i) =>
    options[choices[i]] ?? (drafts[i] || "").trim(),
  );
  const custom = !options.length || choices[step] === -1;
  const choose = index => setChoices(old => ({ ...old, [step]: index }));
  useLayoutEffect(() => {
    const node = title.current;
    if (!node.getClientRects().length || document.querySelector("dialog[open]")) return;
    node.closest(".agent-question").scrollIntoView({ block: "nearest" });
    if (document.activeElement === document.body || node.closest(".chat-pane").contains(document.activeElement))
      node.focus({ preventScroll: true });
  }, [step]);

  return (
    <section className="agent-question" aria-labelledby={group} aria-busy={busy}>
      <header>
        <MessageCircleQuestion size={17} aria-hidden="true" />
        <span>{t("Your input")}</span>
        <span aria-live="polite">{step + 1} / {run.questions.length}</span>
      </header>
      <fieldset disabled={busy}>
        <legend tabIndex={-1} id={group} ref={title}>{question}</legend>
        {options.map((option, i) => (
          <label key={option} className="agent-option">
            <input type="radio" name={group} checked={choices[step] === i} onChange={() => choose(i)} />
            {option}
          </label>
        ))}
        {options.length > 0 && (
          <label className="agent-option">
            <input type="radio" name={group} checked={custom} onChange={() => choose(-1)} />
            {t("Write my own answer")}
          </label>
        )}
        {custom && (
          <textarea key={step} aria-label={t("Your answer")} maxLength={2000} rows={3}
            placeholder={t("Type your answer…")} value={drafts[step] || ""}
            onChange={e => setDrafts({ ...drafts, [step]: e.target.value })} />
        )}
      </fieldset>
      <small>{t("Answers go to")} <b>{run.model}</b>. {t("Keep passwords and API keys private.")}</small>
      {blocked && <p role="alert">{t(blocked)}</p>}
      <footer>
        <button type="button" className="text-btn" onClick={onStop} disabled={busy}>{t("Cancel request")}</button>
        {step > 0 && <Btn disabled={busy} onClick={() => setStep(step - 1)}>{t("Back")}</Btn>}
        <Btn variant="primary" disabled={busy || !answers[step] || (last && (!!blocked || !answers.every(Boolean)))}
          onClick={() => last ? onAnswer(answers) : setStep(step + 1)}>
          {last ? t("Send answers") : t("Next")} <ArrowRight size={15} aria-hidden="true" />
        </Btn>
      </footer>
    </section>
  );
}
