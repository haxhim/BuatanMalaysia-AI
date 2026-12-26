import React, { useRef, useState } from "react";
import { CalendarClock, Clock3, FileText, Palmtree, Plus, Trash2 } from "lucide-react";
import { todayMY, parseRM } from "./model.js";
import {
  calendarDays, checkLeave, checkTime, displayDuration, leaveUsed, localMinute, shiftRange,
} from "./SuitePeopleData.js";
import {
  Action, Field, Figures, Footer, History, PeopleContext, Register, StaffField, StaffRequired, Tabs, usePeople, useRecord,
} from "./SuitePeopleUI.jsx";
import { Payroll, Claims } from "./SuitePeoplePay.jsx";
import { Assessments, Recruitment } from "./SuitePeopleHiring.jsx";
import { HRAssistant, Meetings } from "./SuitePeopleNotes.jsx";
import "./SuitePeople.css";

const pages = { staff: Staff, attendance: Attendance, payroll: Payroll, claims: Claims,
  recruit: Recruitment, assessments: Assessments, hrchat: HRAssistant, meetings: Meetings };

export default function SuitePeople({ tool, t, lang, business, openTool, store }) {
  const Page = pages[tool];
  const unsavedRef = useRef(false);
  const canLeave = () => !unsavedRef.current || window.confirm(t("Discard unsaved changes?"));
  const byKind = kind => store.rows.filter(row => row.kind === kind);
  const employees = byKind("employee").sort((a, b) => String(a.data.name).localeCompare(String(b.data.name)));
  const employee = id => employees.find(row => row.id === id)?.data;
  const staffName = id => [employee(id)?.name, employee(id)?.code].filter(Boolean).join(" · ") || "—";
  const context = { t, lang, business, openTool, store, byKind, employees, employee, staffName, unsavedRef, canLeave,
    today: todayMY(), locked: store.loading || store.busy };
  return <PeopleContext.Provider value={context}>
    <div className="ph-suite">
      {store.loading && !store.rows.length ? <p role="status">{t("Loading…")}</p> : <Page key={tool}/>}
    </div>
  </PeopleContext.Provider>;
}

function Staff() {
  const { t, employees, today, byKind } = usePeople();
  const docs = employees.flatMap(row => row.data.documents ?? []);
  const probation = employees.filter(row => row.data.status === "probation").length;
  function prepare(data, row) {
    if (!data.name || !data.role) throw new Error("Enter a name and job title.");
    if (data.code && employees.some(r => r.id !== row?.id && r.data.code?.toLowerCase() === data.code.toLowerCase()))
      throw new Error("This staff ID is already in use.");
    if (data.base && parseRM(data.base) == null) throw new Error("Enter amounts with up to two decimal places.");
    if (data.status === "inactive" && byKind("attendance").some(r => r.data.employeeId === row?.id && r.data.status === "open"))
      throw new Error("Clock out before marking this employee inactive.");
    if (data.documents?.some(d => !d.reference.trim() || !d.title.trim()))
      throw new Error("Enter a title and reference for every document.");
    const changed = ["status", "department", "role", "base"].some(key => data[key] !== row?.data[key]);
    const event = { date: localMinute(), status: data.status, note: [data.role, data.department].filter(Boolean).join(" · ") };
    return changed ? { ...data, history: [...(data.history ?? []), event] } : data;
  }
  return <>
    <Figures values={[["Current staff", employees.filter(r => r.data.status !== "inactive").length],
      ["Probation", probation], ["Documents", docs.length], ["Expired", docs.filter(d => d.expiry && d.expiry < today).length]]}/>
    <Register kind="employee" items={employees} add="Add employee" initial={{ date: today, status: "active" }}
      describe={({ data: d }) => ({ title: d.name, avatar: d.name?.slice(0, 1).toUpperCase(),
        detail: [d.role, d.department, d.code].filter(Boolean).join(" · "), status: d.status,
        search: [d.email, d.phone, d.documents?.map(doc => doc.title)] })} prepare={prepare}>
      <StaffEditor/>
    </Register>
    <p>{t("Use document references to locate files in your own records. Keep identity and bank numbers out of notes.")}</p>
  </>;
}

function StaffEditor() {
  const { t, store, today, byKind } = usePeople();
  const { data, patch, row } = useRecord();
  const documents = data.documents || [];
  const linked = row && (data.candidateId || store.rows.some(r => r.data.employeeId === row.id || r.data.subjectId === row.id));
  const used = row && leaveUsed(byKind("leave"), row.id, today.slice(0, 4));
  return <>
    <Field name="name" label="Full name" required/>
    <Field name="code" label="Staff ID" maxLength={40}/>
    <Field name="role" label="Job title" required/>
    <Field name="department" label="Department"/>
    <Field name="date" label="Start date" type="date" required/>
    <Field name="status" label="Status" options={{ active: "Active", probation: "Probation", inactive: "Inactive" }} required/>
    <Field name="email" label="Work email" type="email"/>
    <Field name="phone" label="Phone" type="tel"/>
    <Field name="base" label="Monthly basic pay (RM)" inputMode="decimal" maxLength={14}/>
    <Field name="annual" label="Annual leave budget (days)" type="number" step="0.5" min="0" max="366"/>
    {row && data.annual !== "" && data.annual != null && <p className="ph-full">{t("Annual leave remaining")} · {today.slice(0, 4)} · {Number(data.annual) - used} {t("days")}</p>}
    <Field name="emergency" label="Emergency contact" wide/>
    <Field name="notes" label="Onboarding and equipment notes" type="textarea" wide/>
    <div className="ph-line ph-full">
      <h4><FileText size={16}/>{t("Documents")}</h4>
      <button type="button" disabled={documents.length >= 40}
        onClick={() => patch({ documents: [...documents, { title: "", reference: "", expiry: "" }] })}>
        <Plus size={14}/>{t("Add reference")}</button>
    </div>
    {documents.map((doc, i) => <div className="ph-item ph-full" key={i}>
      {Object.entries({ title: "Document", reference: "File reference", expiry: "Expiry date" }).map(([key, label]) =>
        <label key={key}>{t(label)}<input type={key === "expiry" ? "date" : "text"} maxLength={240}
          required={key !== "expiry"} value={doc[key]} onChange={e => patch({ documents:
            documents.map((d, j) => i === j ? { ...d, [key]: e.target.value } : d) })}/></label>)}
      <button type="button" aria-label={t("Remove document")} onClick={() => patch({ documents: documents.filter((_, j) => i !== j) })}>
        <Trash2 size={15}/></button>
    </div>)}
    <History events={data.history}/>
    <Footer removable={!linked}><Action label="Save employee"/></Footer>
  </>;
}

function Attendance() {
  const { t, employees, today, byKind } = usePeople();
  const [tab, setTab] = useState("time");
  if (!employees.length) return <StaffRequired/>;
  const logs = byKind("attendance");
  const shifts = byKind("shift");
  const leave = byKind("leave");
  return <>
    <Figures values={[["Clocked in", logs.filter(r => r.data.status === "open").length],
      ["Today’s shifts", shifts.filter(r => r.data.date === today).length],
      ["Pending leave", leave.filter(r => r.data.status === "pending").length]]}/>
    <div className="ph-line"><Tabs value={tab} options={{ time: "Time clock", shift: "Shifts", leave: "Leave" }} onChange={setTab}/>
      <small>{t("Malaysia time (UTC+8)")}</small>
    </div>
    {tab === "time" ? <TimeClock logs={logs} shifts={shifts}/> :
      tab === "shift" ? <Shifts shifts={shifts}/> : <Leave requests={leave}/>}
  </>;
}

function TimeClock({ logs, shifts }) {
  const { staffName } = usePeople();
  function prepare(data, row, action) {
    const now = localMinute();
    if (action === "in") data.clockIn = now;
    if (action === "out") data.clockOut = now;
    if (!data.clockIn) throw new Error("Enter a start time or use Clock in.");
    return checkTime(data, logs, row, now);
  }
  return <Register kind="attendance" add="New time entry" icon={Clock3} initial={{ breakMinutes: "0" }}
    describe={({ data: d }) => ({ title: staffName(d.employeeId), detail: d.clockIn?.replace("T", " "),
      status: d.status, extra: d.clockOut && displayDuration(d.minutes) })} prepare={prepare}>
    <TimeEditor shifts={shifts}/>
  </Register>;
}

function TimeEditor({ shifts }) {
  const { t, today, byKind } = usePeople();
  const { row, data } = useRecord();
  const date = data.clockIn?.slice(0, 10) || today;
  const forEmployee = r => r.data.employeeId === data.employeeId;
  const schedule = shifts.filter(r => forEmployee(r) && r.data.date === date);
  const away = byKind("leave").some(r => forEmployee(r) && r.data.status === "approved" && r.data.date <= date && r.data.end >= date);
  return <>
    <StaffField wide disabled={!!row}/>
    {schedule.map(({ id, data: d }) => <p className="ph-full" key={id}>{t("Shift")} · {d.start} – {d.end} · {d.location}</p>)}
    {away && <p className="ph-full ph-error">{t("This employee has approved leave on this date.")}</p>}
    <Field name="clockIn" label="Start time" type="datetime-local"/>
    <Field name="clockOut" label="End time" type="datetime-local"/>
    <Field name="breakMinutes" label="Break (minutes)" type="number" min="0" step="1"/>
    <Field name="location" label="Location"/>
    <Field name="notes" label="Time entry notes" wide/>
    <Footer>
      <Action label="Save time entry" secondary={!data.clockOut}/>
      {!row && !data.clockIn && !data.clockOut && <Action label="Clock in" action="in"/>}
      {row && !data.clockOut && <Action label="Clock out" action="out"/>}
    </Footer>
  </>;
}

function Shifts({ shifts }) {
  const { t, today, staffName } = usePeople();
  function prepare(data, row) {
    const range = shiftRange(data);
    if (!range) throw new Error("Enter different shift start and end times.");
    if (shifts.some(r => {
      if (r.id === row?.id || r.data.employeeId !== data.employeeId) return false;
      const other = shiftRange(r.data);
      return other && range.from < other.to && range.to > other.from;
    })) throw new Error("This shift overlaps another shift.");
    return data;
  }
  return <Register kind="shift" icon={CalendarClock} add="Add shift" initial={{ date: today, start: "09:00", end: "18:00" }}
    describe={({ data: d }) => ({ title: staffName(d.employeeId), detail: d.date + " · " + d.start + " – " + d.end, search: d.location })}
    prepare={prepare}>
    <StaffField/><Field name="date" label="Date" type="date" required/>
    <Field name="start" label="Start time" type="time" required/><Field name="end" label="End time" type="time" required/>
    <Field name="location" label="Location" wide/>
    <p className="ph-full">{t("An earlier end time means the shift ends the following day.")}</p>
    <Footer><Action label="Save shift"/></Footer>
  </Register>;
}

const leaveTypes = { annual: "Annual leave", sick: "Sick leave", unpaid: "Unpaid leave", other: "Other" };

function Leave({ requests }) {
  const { t, today, staffName } = usePeople();
  function prepare(data, row, action) {
    if (action !== "rejected" && action !== "cancelled") data = checkLeave(data, requests, row);
    const status = action === "save" ? "pending" : action;
    if (row?.data.status === status) return data;
    return { ...data, status, history: [...(data.history || []), { status, date: localMinute(), note: data.review }] };
  }
  return <Register kind="leave" icon={Palmtree} add="Request leave" initial={{ date: today, end: today, days: 1, type: "annual" }}
    describe={({ data: d }) => ({ title: staffName(d.employeeId), status: d.status,
      detail: t(leaveTypes[d.type]) + " · " + d.date + " – " + d.end })} prepare={prepare}>
    <LeaveEditor requests={requests}/>
  </Register>;
}

function LeaveEditor({ requests }) {
  const { employee, t } = usePeople();
  const { row, data, patch } = useRecord();
  const locked = row && data.status !== "pending";
  const annual = employee(data.employeeId)?.annual;
  const year = data.date?.slice(0, 4);
  const left = Number(annual) - leaveUsed(requests, data.employeeId, year, row?.id);
  function range(date, end) {
    patch({ date, end, days: calendarDays(date, end) || "" });
  }
  return <>
    <fieldset className="ph-full ph-grid" disabled={!!locked}>
      <StaffField/><Field name="type" label="Leave type" options={leaveTypes} required/>
      <Field name="date" label="From" type="date" onValue={v => range(v, v > data.end ? v : data.end)} required/>
      <Field name="end" label="To" type="date" min={data.date} onValue={v => range(data.date, v)} required/>
      <Field name="days" label="Days requested" type="number" min="0.5" step="0.5" required/>
      <Field name="reason" label="Reason"/>
      <p className="ph-full">{t("Adjust calendar days for half days, rest days and holidays.")}</p>
      {data.type === "annual" && annual !== "" && annual != null && <p className="ph-full">
        {t("Available before this request")} · {year} · {left} {t("days")}
        {Number(data.days) > left && <strong> · {t("Exceeds leave budget")}</strong>}
      </p>}
    </fieldset>
    {row && ["pending", "approved"].includes(data.status) && <Field name="review" label="Reviewer and decision notes" wide/>}
    <History events={data.history}/>
    <Footer removable={!locked}>
      {!locked && <Action label="Save request" secondary={!!row}/>}
      {row && !locked && <><Action label="Reject" action="rejected" secondary/><Action label="Approve" action="approved"/></>}
      {data.status === "approved" && <Action label="Cancel leave" action="cancelled" secondary/>}
    </Footer>
  </>;
}
