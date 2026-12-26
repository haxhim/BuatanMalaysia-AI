import React, { useEffect, useRef, useState } from "react";
import { AudioLines, Check, Download, LockKeyhole, Mic, Pause, Play, Send, Square } from "lucide-react";
import { digestTranscript, peopleCounts } from "./SuitePeopleData.js";
import { Action, Field, Footer, Register, StaffField, usePeople, useRecord } from "./SuitePeopleUI.jsx";

const facts = {
  staff: ["Current staff", "staff"], present: ["Clocked in", "attendance"],
  away: ["On leave today", "attendance"], leave: ["Pending leave", "attendance"],
  claims: ["Pending claims", "claims"], jobs: ["Open roles", "recruit"],
  candidates: ["Active candidates", "recruit"], payroll: ["Draft payslips", "payroll"],
};
const examples = [
  ["What should HR review today?", ["leave", "claims", "payroll"]],
  ["Draft a short update on recruiting.", ["jobs", "candidates"]],
  ["Summarise attendance today.", ["staff", "present", "away"]],
];

export function HRAssistant() {
  const { t, business, openTool, store, today } = usePeople();
  const [selected, setSelected] = useState([]);
  const [question, setQuestion] = useState("");
  const [review, setReview] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const counts = peopleCounts(store.rows, today);
  const shown = selected.map(key => t(facts[key][0]) + " · " + counts[key]);
  const prompt = [question.trim(), ...(shown.length ? [today, ...shown] : [])].join("\n");
  const connection = business?.connectionName;
  const same = review && review.prompt === prompt && review.connection === connection;
  async function send() {
    if (!connection || busy || !same) return;
    setBusy(true);
    setError(false);
    try {
      const text = await business.ask({ task: "people", prompt: review.prompt });
      if (!text?.trim()) throw new Error();
      setAnswer({ ...review, text });
      setReview(null);
    } catch { setError(true); } finally { setBusy(false); }
  }
  return <div className="ph-register">
    <section className="ph-card ph-detail">
      <h3>{t("Choose figures to share")}</h3>
      <p>{t("Only selected counts can be added to the question.")}</p>
      {Object.entries(facts).map(([key, [label, link]]) => <div className="ph-line" key={key}>
        <label className="ph-check">
          <input type="checkbox" disabled={busy} checked={selected.includes(key)} onChange={e => {
            setReview(null);
            setSelected(e.target.checked ? [...selected, key] : selected.filter(id => id !== key));
          }}/>
          {t(label)}
        </label>
        <button type="button" onClick={() => openTool(link)} title={t("Open source records")}>{counts[key]} ↗</button>
      </div>)}
    </section>
    <section className="ph-card ph-detail">
      <h3>{t("Ask Buma about HR")}</h3>
      <div className="ph-options">
        {examples.map(([label, keys]) => <button key={label} type="button" disabled={busy}
          onClick={() => { setQuestion(t(label)); setSelected(keys); setReview(null); }}>{t(label)}</button>)}
      </div>
      <label>{t("Question")}
        <textarea rows={4} value={question} maxLength={1500} disabled={busy}
          onChange={e => { setQuestion(e.target.value); setReview(null); }}/>
      </label>
      <p>{t("Leave out personal details. Buma can summarise records and draft updates. People make all employment decisions.")}</p>
      {!connection ? <p>{t("Choose a default AI connection first.")}</p> : same ?
        <div className="ph-inset">
          <h4><LockKeyhole size={15}/>{t("Review before sending")} · {review.connection}</h4>
          <p>{review.prompt}</p>
          <div className="ph-line">
            <button type="button" disabled={busy} onClick={() => setReview(null)}>{t("Cancel")}</button>
            <button type="button" disabled={busy} onClick={send} className="ph-primary">
              <Send size={15}/>{busy ? t("Sending…") : t("Approve and send to AI")}</button>
          </div>
        </div> :
        <button type="button" disabled={!question.trim() || busy} onClick={() => {
          setError(false); setReview({ prompt, connection });
        }}>{t("Review AI request")}</button>}
      {error && <p role="alert" className="ph-error">{t("The assistant could not reply. Your question is still here.")}</p>}
      {answer && <div className="ph-inset" role="status">
        <h4>{answer.connection}</h4><p>{answer.text}</p>
        <details><summary>{t("Question and source counts")}</summary><p>{answer.prompt}</p></details>
        <button type="button" onClick={() => setAnswer(null)}>{t("Clear reply")}</button>
      </div>}
    </section>
  </div>;
}

export function Meetings() {
  const { t, today } = usePeople();
  const [transcript, setTranscript] = useState("");
  return <>
    <Recorder setTranscript={setTranscript}/>
    <Register kind="meeting" add="New meeting" icon={AudioLines} initial={{ date: today }}
      describe={({ data: d }) => ({ title: d.title, detail: d.date, search: [d.attendees, d.transcript, d.summary, d.tasks] })}
      prepare={data => {
        if (!data.title || !(data.transcript || data.summary || data.tasks)) throw new Error("Add a title and some notes first.");
        return data;
      }}>
      <MeetingEditor transcript={transcript} clear={() => setTranscript("")}/>
    </Register>
    <p>{t("Search includes transcripts, summaries and actions.")}</p>
  </>;
}

function MeetingEditor({ transcript, clear }) {
  const { t, employees } = usePeople();
  const { data, patch } = useRecord();
  function summarise() {
    if ((data.summary || data.tasks) && !window.confirm(t("Replace the summary and action notes with a new extract?"))) return;
    patch(digestTranscript(data.transcript));
  }
  return <>
    <Field name="title" label="Meeting title" required/>
    <Field name="date" label="Date" type="date" required/>
    <Field name="attendees" label="Attendees"/>
    {employees.length > 0 && <StaffField label="Link to employee (optional)" required={false}/>}
    {transcript && <div className="ph-inset ph-full"><p>{transcript}</p>
      <button type="button" onClick={() => { patch({ transcript: [data.transcript, transcript].filter(Boolean).join("\n") }); clear(); }}>
        <Check size={16}/>{t("Append transcript")}</button></div>}
    <Field name="transcript" label="Transcript or notes" type="textarea" rows={6} maxLength={36000} wide/>
    <div className="ph-line ph-full">
      <p>{t("Extract key sentences and follow-ups locally. Edit the result before saving.")}</p>
      <button type="button" disabled={!data.transcript?.trim()} onClick={summarise}>{t("Summarise locally")}</button>
    </div>
    <Field name="summary" label="Summary and decisions" type="textarea" maxLength={5000} wide/>
    <Field name="tasks" label="Actions, owners and due dates" type="textarea" maxLength={5000} wide/>
    <Footer><Action label="Save notes"/></Footer>
  </>;
}

function release(session) {
  clearInterval(session?.timer);
  if (session?.recorder?.state && session.recorder.state !== "inactive") session.recorder.stop();
  session?.stream?.getTracks().forEach(track => track.stop());
  session?.speech?.stop();
}

function Recorder({ setTranscript }) {
  const { t, lang } = usePeople();
  const session = useRef(null);
  const [language, setLanguage] = useState(lang === "ms" ? "ms-MY" : "en-US");
  const [transcribe, setTranscribe] = useState(false);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState("ready");
  const [seconds, setSeconds] = useState(0);
  const [audio, setAudio] = useState(null);
  const [error, setError] = useState("");
  const busy = state !== "ready";
  useEffect(() => () => {
    const current = session.current;
    session.current = null;
    release(current);
  }, []);
  useEffect(() => () => { if (audio) URL.revokeObjectURL(audio.url); }, [audio]);

  // Never fall back to browser speech services that may transmit meeting audio.
  async function listen(current) {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    const issue = "On-device transcription unavailable. You can still record or paste notes.";
    try {
      if (!Speech?.available || !("processLocally" in Speech.prototype)) throw new Error();
      const available = await Speech.available({ langs: [language], processLocally: true });
      if (session.current !== current || current.recorder.state !== "recording") return;
      if (available !== "available") throw new Error();
      const speech = new Speech();
      current.speech = speech;
      speech.processLocally = true;
      speech.lang = language;
      speech.continuous = true;
      speech.onresult = e => {
        if (session.current !== current || current.recorder.state === "paused") return;
        const text = Array.from(e.results).slice(e.resultIndex).filter(r => r.isFinal).map(r => r[0].transcript).join(" ");
        if (text) setTranscript(prev => [prev, text].filter(Boolean).join("\n"));
      };
      speech.onerror = () => { if (session.current === current) setError(issue); };
      speech.onend = () => {
        if (session.current === current && current.speech === speech && current.recorder.state === "recording")
          setError("Transcription stopped. Audio recording continues.");
      };
      speech.start();
    } catch { if (session.current === current) setError(issue); }
  }

  async function start() {
    if (busy || !consent) return;
    if (audio && !window.confirm(t("Replace the current audio? Download it first if you need a copy."))) return;
    setError("");
    setState("starting");
    const current = { chunks: [] };
    session.current = current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      current.stream = stream;
      if (session.current !== current) { release(current); return; }
      const recorder = new MediaRecorder(stream);
      current.recorder = recorder;
      recorder.ondataavailable = event => { if (event.data.size) current.chunks.push(event.data); };
      recorder.onstop = () => {
        if (session.current !== current) return;
        const blob = new Blob(current.chunks, { type: recorder.mimeType });
        if (blob.size) setAudio({ url: URL.createObjectURL(blob), extension: blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm" });
        else setError("No audio captured. Check your microphone.");
        release(current);
        setState("ready");
        setConsent(false);
      };
      recorder.start(1000);
      setSeconds(0);
      setState("recording");
      setAudio(null);
      current.timer = setInterval(() => {
        if (recorder.state === "recording") setSeconds(value => value + 1);
      }, 1000);
      if (transcribe) listen(current);
    } catch {
      release(current);
      if (session.current === current) {
        setError("Recording unavailable. Check microphone access or paste your notes.");
        setState("ready");
      }
    }
  }
  function pause() {
    const current = session.current;
    if (state === "recording") {
      current.recorder.pause();
      current.speech?.stop();
      current.speech = null;
      setState("paused");
    } else {
      current.recorder.resume();
      if (transcribe) listen(current);
      setState("recording");
    }
  }
  return <section className="ph-card ph-detail">
    <div className="ph-line">
      <h3><AudioLines size={19}/>{t("Meeting recorder")}</h3>
      <strong aria-live="off">{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</strong>
    </div>
    <p>{t("Audio stays in this tab. Download it before leaving. Only the notes you save go into the meeting record.")}</p>
    <div className="ph-line">
      <label className="ph-check"><input type="checkbox" checked={consent} disabled={busy}
        onChange={e => setConsent(e.target.checked)}/>{t("Everyone has agreed to recording.")}</label>
      <label className="ph-check"><input type="checkbox" checked={transcribe} disabled={busy}
        onChange={e => setTranscribe(e.target.checked)}/>{t("Transcribe on this device")}</label>
      {transcribe && <select value={language} disabled={busy} aria-label={t("Transcription language")}
        onChange={e => setLanguage(e.target.value)}>
        <option value="ms-MY">Bahasa Melayu</option><option value="en-US">English</option>
      </select>}
      {busy ? <div className="ph-options">
        <button type="button" disabled={state === "starting"} onClick={pause}>
          {state === "paused" ? <Play size={15}/> : <Pause size={15}/>}{t(state === "paused" ? "Resume" : "Pause")}</button>
        <button className="ph-primary" type="button" disabled={state === "starting"} onClick={() => release(session.current)}>
          <Square size={14}/>{t("Stop recording")}</button>
      </div> : <button className="ph-primary" type="button" disabled={!consent} onClick={start}>
        <Mic size={16}/>{t("Record audio")}</button>}
    </div>
    {error && <p role="status" className="ph-error">{t(error)}</p>}
    {audio && <div className="ph-line"><audio controls src={audio.url} aria-label={t("Meeting audio")}/>
      <a href={audio.url} download={"Buma-meeting." + audio.extension}><Download size={16}/>{t("Download audio")}</a></div>}
  </section>;
}
