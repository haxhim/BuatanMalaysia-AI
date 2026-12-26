import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowUp, AudioLines, Check, Copy, Mic, ShieldCheck, Sparkles, Square, Volume2, X } from "lucide-react";
import { advisorPrompt } from "./SuiteLeadershipData.js";

export function CopyText({ text, t, label }) {
  const [state, setState] = useState("");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setState("Copied"); }
    catch { setState("Copy failed. Select the text manually."); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(""), 3000);
  }
  return <button type="button" className="bl-copy" onClick={copy} aria-live="polite">
    {state === "Copied" ? <Check size={15}/> : <Copy size={15}/>}{t(state || label)}
  </button>;
}

function Voice({ t, lang, text, answer, disabled, setListening, onDictate }) {
  const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  const synth = globalThis.speechSynthesis;
  const canSpeak = Boolean(synth && globalThis.SpeechSynthesisUtterance);
  const [mode, setMode] = useState("");
  const [error, setError] = useState("");
  const active = useRef();
  const locale = lang === "ms" ? "ms-MY" : "en-GB";
  useEffect(() => () => {
    const session = active.current;
    active.current = null;
    session?.cancel();
  }, []);
  function finish(session, failure = "") {
    if (active.current !== session) return;
    active.current = null;
    setListening(false);
    setMode("");
    setError(failure);
  }
  function stop() {
    const session = active.current;
    if (!session) return;
    finish(session);
    session.cancel();
  }
  function listen() {
    if (active.current || !Recognition) return;
    const session = { cancel: () => {} };
    active.current = session;
    const message = "Could not hear a question. Check your microphone, browser permission and language, or type below.";
    try {
      const mic = new Recognition();
      mic.lang = locale;
      mic.continuous = false;
      mic.interimResults = false;
      session.cancel = () => mic.abort();
      mic.onresult = event => {
        if (active.current !== session) return;
        const words = event.results?.[0]?.[0]?.transcript?.trim();
        if (words) onDictate(words);
        finish(session, words ? "" : message);
      };
      mic.onerror = () => finish(session, message);
      mic.onend = () => finish(session, message);
      setError("");
      setListening(true);
      setMode("Listening…");
      mic.start();
    } catch { finish(session, message); }
  }
  function speak(source) {
    if (!source || active.current || !canSpeak) return;
    if (synth.speaking || synth.pending) return setError("Another voice is playing. Try again when it finishes.");
    const session = { cancel: () => synth.cancel() };
    active.current = session;
    const failed = "Playback failed. Check the voices available for this language.";
    setMode("Reading aloud…");
    setError("");
    // Short chunks avoid long utterance limits in browser speech services.
    const parts = source.match(/[\s\S]{1,170}(?:\s|$)|[\s\S]{1,170}/gu) || [];
    function next() {
      if (active.current !== session) return;
      if (!parts.length) return finish(session);
      try {
        const utterance = new globalThis.SpeechSynthesisUtterance(parts.shift());
        utterance.lang = locale;
        utterance.onend = next;
        utterance.onerror = () => finish(session, failed);
        synth.speak(utterance);
      } catch { finish(session, failed); }
    }
    next();
  }
  return <div className="bl-voice" data-playing={!!mode}>
    <div className="bl-wave" aria-hidden="true">
      {Array.from({ length: 47 }, (_, i) =>
        <i key={i} style={{ height: 4 + Math.round(31 * Math.sin(i * 0.31) ** 2 * Math.sin(i * 0.067) ** 2),
          animationDelay: -i * 0.17 + "s" }} />)}
    </div>
    <p>{t("Your browser may send audio or text to its speech service. Dictation fills the question for you to edit. Review it before sending to AI.")}</p>
    <div className="bl-actions">
      {mode ? <button type="button" className="bm-primary" onClick={stop}>
        <Square size={14} />{t("Stop voice")}</button> : <>
        <button type="button" className="bm-primary" disabled={!Recognition || disabled} onClick={listen}>
          <Mic size={16}/>{t("Dictate question")}</button>
        <button type="button" disabled={!canSpeak || !text} onClick={() => speak(text)}>
          <Volume2 size={16}/>{t("Read briefing")}</button>
        {answer && <button type="button" disabled={!canSpeak} onClick={() => speak(answer)}>
          <AudioLines size={16}/>{t("Read answer")}</button>}
      </>}
      <span role="status">{mode && t(mode)}</span>
    </div>
    {!Recognition && <small>{t("Dictation is unavailable in this browser. Type your question below.")}</small>}
    {!canSpeak && <small>{t("This browser cannot read text aloud.")}</small>}
    {error && <p role="alert" className="bm-error">{t(error)}</p>}
  </div>;
}

export default function SuiteLeadershipAdvisor({ t, lang, business, voice, text, brief }) {
  const [draft, setDraft] = useState("");
  const [share, setShare] = useState(false);
  const [history, setHistory] = useState(false);
  const [turn, setTurn] = useState(null);
  const [review, setReview] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const current = useRef(null);
  const input = useRef();
  const preview = useRef();
  const heading = useId();
  const provider = business.connectionName;
  const available = provider && typeof business.ask === "function";
  const locked = busy || listening;
  const previous = history && turn ? turn.question + "\n" + turn.answer : "";
  const prompt = advisorPrompt({ role: brief.role, lang, question: draft, context: share ? text : "", previous }, t);
  const ready = review && review === prompt;
  useEffect(() => () => { current.current = null; }, []);
  useEffect(() => {
    if (ready) preview.current?.focus();
  }, [ready]);
  function change(value) {
    setDraft(value.slice(0, 2000));
    setReview("");
    setError("");
  }
  async function send() {
    if (!ready || !available || current.current || locked || !draft.trim() || prompt.length > 16000) return;
    const request = {};
    current.current = request;
    setBusy(true);
    setError("");
    try {
      const reply = await business.ask({ task: "advisor", prompt: review });
      if (current.current !== request) return;
      if (typeof reply !== "string" || !reply.trim()) throw new Error();
      setTurn({ question: draft.trim(), answer: reply.trim(), sent: review, source: share ? text : "" });
      setHistory(false);
      setShare(false);
      change("");
    } catch (e) {
      if (current.current === request) setError(e?.status && e?.message ? e.message : "No AI answer was received. Check your connection and try again.");
    } finally {
      if (current.current === request) { current.current = null; setBusy(false); }
    }
  }
  return <section className="bl-card bl-advisor" aria-labelledby={heading}>
    <div className="bl-row">
      <h3 id={heading}><Sparkles size={18}/>{t("Ask your advisor")}</h3>
      {available && <small>{provider}</small>}
    </div>
    {voice && <Voice {...{ t, lang, text, setListening }} answer={turn?.answer} disabled={busy}
      onDictate={words => change([draft.trim(), words].filter(Boolean).join(" "))}/>}
    {turn && <div className="bl-reply">
      <strong>{turn.question}</strong>
      <p>{turn.answer}</p>
      {turn.source && turn.source !== text && <small>{t("The figures have changed since this reply.")}</small>}
      <div className="bl-actions">
        <CopyText text={turn.answer} label="Copy answer" t={t}/>
        <button type="button" disabled={locked} onClick={() => { setTurn(null); setHistory(false); setReview(""); }}>
          <X size={15}/>{t("Clear exchange")}
        </button>
      </div>
      <details><summary>{t("View sent request")}</summary><p>{turn.sent}</p></details>
    </div>}
    {!available && <p role="status" className="bl-alert">{t("Choose a default AI connection first. Your local briefing is still available.")}</p>}
    <button type="button" className="bl-prompt" disabled={locked} onClick={() => {
      change(t(brief.suggestion)); input.current?.focus();
    }}>{t(brief.suggestion)}</button>
    <label>{t("Your question")}
      <textarea rows={3} ref={input} value={draft} maxLength={2000} disabled={locked}
        placeholder={t("Ask about this briefing…")} onChange={e => change(e.target.value)} />
    </label>
    <div className="bl-checks">
      <label><input type="checkbox" checked={share} disabled={locked || !text}
        onChange={e => { setShare(e.target.checked); setReview(""); }} />{t("Include the briefing totals")}</label>
      {turn && <label><input type="checkbox" checked={history} disabled={locked}
        onChange={e => { setHistory(e.target.checked); setReview(""); }} />{t("Include the previous question and answer")}</label>}
    </div>
    <p><ShieldCheck size={15}/>{t("Leave out private details. Only the request you review goes to the connected AI. Verify suggestions before acting.")}</p>
    {prompt.length > 16000 && <p className="bm-error" role="alert">{t("Request too long. Shorten your question or remove the previous exchange.")}</p>}
    {ready ? <div className="bl-preview">
      <label>{t("Request for")} · {provider}
        <textarea ref={preview} rows={8} readOnly value={review}/></label>
      <div className="bl-actions">
        <button type="button" disabled={locked} onClick={() => { setReview(""); input.current?.focus(); }}>{t("Edit request")}</button>
        <button type="button" disabled={locked || !available} className="bm-primary" onClick={send}>
          <ArrowUp size={17}/>{t("Send to AI")}</button>
      </div>
    </div> : <button type="button" className="bm-primary" disabled={!available || locked || !draft.trim() || prompt.length > 16000}
      onClick={() => setReview(prompt)}>{t("Review request")}</button>}
    {busy && <p role="status">{t("Waiting for the connected AI…")}</p>}
    {error && <p role="alert" className="bm-error">{t(error)}</p>}
  </section>;
}
