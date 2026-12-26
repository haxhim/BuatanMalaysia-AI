import React, { useState } from "react";
import { BriefcaseBusiness, ClipboardCheck, Plus, Trash2 } from "lucide-react";
import { localMinute, scoreAssessment } from "./SuitePeopleData.js";
import {
  Action, Field, Figures, Footer, History, Register, Tabs, usePeople, useRecord,
} from "./SuitePeopleUI.jsx";

const stages = { applied: "Applied", screened: "Screened", interview: "Interview",
  offer: "Offer", rejected: "Rejected", withdrawn: "Withdrawn" };
const roleName = data => [data.title, data.department, data.location].filter(Boolean).join(" · ");

export function Recruitment() {
  const { byKind, employees, t } = usePeople();
  const jobs = byKind("job"), candidates = byKind("candidate");
  const [tab, setTab] = useState("jobs");
  const hired = new Map(employees.filter(r => r.data.candidateId).map(r => [r.data.candidateId, r]));
  const count = status => candidates.filter(r => !hired.has(r.id) && r.data.status === status).length;
  return <>
    <Figures values={[["Open roles", jobs.filter(r => r.data.status === "open").length],
      ["Interview", count("interview")], ["Offers", count("offer")], ["Hired", hired.size]]}/>
    <Tabs value={tab} options={{ jobs: "Job listings", candidates: "Candidates" }} onChange={setTab}/>
    {tab === "jobs" ? <Jobs candidates={candidates}/> :
      jobs.length ? <Candidates jobs={jobs} hired={hired}/> :
        <div className="ph-empty ph-card"><BriefcaseBusiness size={24}/><p>{t("Create a job listing before adding candidates.")}</p>
          <button type="button" className="ph-primary" onClick={() => setTab("jobs")}>{t("Add role")}</button></div>}
  </>;
}

function Jobs({ candidates }) {
  const { today } = usePeople();
  return <Register kind="job" add="Add role" icon={BriefcaseBusiness} initial={{ date: today, status: "open" }}
    describe={({ data: d }) => ({ title: d.title, detail: [d.department, d.location].filter(Boolean).join(" · "), status: d.status })}
    prepare={data => {
      if (!data.title) throw new Error("Enter a job title.");
      return data;
    }}>
    <JobEditor candidates={candidates}/>
  </Register>;
}

function JobEditor({ candidates }) {
  const { row } = useRecord();
  const { t } = usePeople();
  const count = candidates.filter(r => r.data.jobId === row?.id).length;
  return <>
    <Field name="title" label="Job title" required/>
    <Field name="department" label="Department"/>
    <Field name="location" label="Location"/>
    <Field name="date" label="Opening date" type="date" required/>
    <Field name="status" label="Status" options={{ draft: "Draft", open: "Open", closed: "Closed" }} required/>
    <Field name="description" label="Job description" type="textarea" wide/>
    <Field name="questions" label="Screening questions" type="textarea" wide/>
    <p className="ph-full">{t("Candidates")} · {count} · {t("Listings stay in this workspace.")}</p>
    <Footer removable={!count}><Action label="Save listing"/></Footer>
  </>;
}

function Candidates({ jobs, hired }) {
  const { today } = usePeople();
  const role = id => jobs.find(r => r.id === id)?.data;
  function prepare(data, row, action) {
    const job = role(data.jobId);
    if (!job || !data.name) throw new Error("Enter a name and select a job listing.");
    if (action === "hire") {
      if (row?.data.status !== "offer" || hired.has(row.id)) throw new Error("Save an offer before hiring.");
      return { name: data.name, email: data.email, phone: data.phone, role: job.title, department: job.department,
        date: data.start || today, status: "probation", candidateId: row.id,
        history: [{ date: localMinute(), status: "hired", note: job.title }] };
    }
    const history = [...(row?.data.history || [])];
    if (row?.data.status !== data.status) history.push({ date: localMinute(), status: data.status });
    return { ...data, history, questions: data.jobId === row?.data.jobId ? data.questions : job.questions || "" };
  }
  return <Register kind="candidate" add="Add candidate" initial={{ status: "applied", date: today }}
    describe={({ id, data: d }) => ({ title: d.name, detail: role(d.jobId)?.title,
      status: hired.has(id) ? "hired" : d.status, search: d.email })} prepare={prepare}>
    <CandidateEditor jobs={jobs} hired={hired}/>
  </Register>;
}

function CandidateEditor({ jobs, hired }) {
  const { t, byKind, openTool } = usePeople();
  const { data, row, dirty } = useRecord();
  const linked = hired.get(row?.id);
  const choices = jobs.filter(r => r.data.status === "open" || r.id === row?.data.jobId);
  const questions = row && data.jobId === row.data.jobId ? data.questions :
    jobs.find(r => r.id === data.jobId)?.data.questions;
  const scores = row ? byKind("assessment").filter(r => r.data.subjectId === row.id) : [];
  return <>
    <fieldset className="ph-grid ph-full" disabled={!!linked}>
      <Field name="name" label="Full name" required/>
      <Field name="jobId" label="Job listing" options={choices.map(r => [r.id, roleName(r.data)])} required/>
      {!choices.length && <p className="ph-full">{t("Open a job listing to accept applications.")}</p>}
      <Field name="email" label="Email" type="email"/><Field name="phone" label="Phone" type="tel"/>
      <Field name="date" label="Application date" type="date" required/>
      <Field name="status" label="Stage" options={stages} required/>
      <Field name="resume" label="CV reference" wide/>
      {questions && <p className="ph-inset ph-full">{questions}</p>}
      <Field name="answers" label="Screening answers" type="textarea" wide/>
      <Field name="interview" label="Interview time (Malaysia)" type="datetime-local"/>
      {data.status === "offer" && <Field name="start" label="Agreed start date" type="date" required/>}
      <Field name="notes" label="Interview and offer notes" type="textarea" wide/>
    </fieldset>
    {scores.map(({ id, data: s }) => <div key={id} className="ph-line ph-full">
      <strong>{s.title}</strong><span>{s.percentage == null ? t("Draft") : s.percentage + "%"}</span>
    </div>)}
    <History events={data.history}/>
    {linked ? <button type="button" className="ph-full" onClick={() => openTool("staff")}>{t("Open staff directory")}</button> : <>
      {data.status === "offer" && <p className="ph-full">{t("Save the offer, then confirm the hire to create a staff record on probation.")}</p>}
      <Footer removable={!scores.length}>
        {row && !dirty && <button type="button" onClick={() => openTool("assessments")}>{t("Assessments")}</button>}
        <Action label="Save candidate" secondary={row?.data.status === "offer" && !dirty}/>
        {row?.data.status === "offer" && !dirty && <Action label="Confirm hire" action="hire"/>}
      </Footer>
    </>}
  </>;
}

const blankItem = () => ({ skill: "", score: "", max: "10", answer: "" });

export function Assessments() {
  const { t, today, byKind, employees, openTool } = usePeople();
  const candidates = byKind("candidate");
  const records = byKind("assessment");
  const subjects = [...employees, ...candidates];
  if (!subjects.length) return <div className="ph-card ph-empty">
    <ClipboardCheck size={26}/><strong>{t("Add an employee or candidate to start a review.")}</strong>
    <div className="ph-line"><button type="button" onClick={() => openTool("staff")}>{t("Staff directory")}</button>
      <button type="button" onClick={() => openTool("recruit")}>{t("Recruitment")}</button></div>
  </div>;
  function prepare(data, row, action) {
    if (!data.title) throw new Error("Enter an assessment title.");
    const scores = scoreAssessment(data.items);
    if (action === "completed" && scores.percentage === null) throw new Error("Score every skill before completing this review.");
    return { ...data, ...scores, status: action === "completed" ? "completed" : "draft" };
  }
  return <Register kind="assessment" add="New assessment" icon={ClipboardCheck}
    initial={{ date: today, type: "skill", items: [blankItem()] }}
    describe={({ data: d }) => ({ title: d.title, detail: subjects.find(r => r.id === d.subjectId)?.data.name,
      status: d.status, extra: d.percentage != null && d.percentage + "%" })} prepare={prepare}>
    <AssessmentEditor subjects={subjects} records={records}/>
  </Register>;
}

function AssessmentEditor({ subjects, records }) {
  const { t } = usePeople();
  const { data, patch, row } = useRecord();
  const complete = data.status === "completed";
  const options = subjects.map(r => [r.id, r.data.name + " · " + (r.kind === "employee" ? t("Employee") : t("Candidate"))]);
  function update(i, field, value) {
    patch({ items: data.items.map((item, j) => i === j ? { ...item, [field]: value } : item) });
  }
  const score = (() => { try { return scoreAssessment(data.items); } catch { return null; } })();
  return <>
    <fieldset className="ph-grid ph-full" disabled={complete}>
      {!row && records.length > 0 && <label className="ph-full">{t("Reuse a rubric")}
        <select value="" onChange={event => {
          const source = records.find(r => r.id === event.target.value)?.data;
          if (source) patch({ type: source.type, title: source.title,
            items: source.items.map(({ skill, max }) => ({ ...blankItem(), skill, max })) });
        }}>
          <option value="">{t("Select…")}</option>
          {records.map(r => <option key={r.id} value={r.id}>{r.data.title} · {r.data.date}</option>)}
        </select>
      </label>}
      <Field name="subjectId" label="Employee or candidate" options={options} required/>
      <Field name="type" label="Review type" options={{ skill: "Skills test", review: "Performance review", goal: "Goal review" }} required/>
      <Field name="title" label="Assessment title" required/><Field name="date" label="Review date" type="date" required/>
      {data.items.map((item, i) => <div key={i} className="ph-inset ph-full">
        <div className="ph-item ph-rubric">
          <label>{t("Skill or question")}<input value={item.skill} required maxLength={240}
            onChange={e => update(i, "skill", e.target.value)}/></label>
          <label>{t("Score")}<input value={item.score} min="0" max={item.max} type="number"
            onChange={e => update(i, "score", e.target.value)}/></label>
          <label>{t("Maximum")}<input value={item.max} min="1" max="1000" type="number" required
            onChange={e => update(i, "max", e.target.value)}/></label>
          <button type="button" disabled={data.items.length === 1} aria-label={t("Remove skill")}
            onClick={() => patch({ items: data.items.filter((_, j) => j !== i) })}><Trash2 size={15}/></button>
        </div>
        <label>{t("Answer or evidence")}<textarea rows={2} value={item.answer} maxLength={700}
          onChange={e => update(i, "answer", e.target.value)}/></label>
      </div>)}
      {!complete && <button type="button" disabled={data.items.length >= 20} onClick={() => patch({ items: [...data.items, blankItem()] })}>
        <Plus size={15}/>{t("Add skill")}</button>}
      <Field name="notes" label="Reviewer feedback and next steps" type="textarea" wide/>
    </fieldset>
    <div className="ph-line ph-full"><strong>{t("Total score")}</strong>
      <strong>{score?.percentage == null ? "—" : score.earned + " / " + score.possible + " · " + score.percentage + "%"}</strong>
    </div>
    <p className="ph-full">{t("Scores reflect your entries only. Review the evidence before deciding next steps.")}</p>
    {!complete && <Footer><Action label="Save draft" secondary/><Action label="Complete review" action="completed"/></Footer>}
  </>;
}
