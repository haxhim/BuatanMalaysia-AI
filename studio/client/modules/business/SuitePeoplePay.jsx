import React, { useRef, useState } from "react";
import { FileText, Printer, ReceiptText } from "lucide-react";
import { parseRM, rm } from "./model.js";
import { displayDuration, localMinute, payLines, payrollTotals } from "./SuitePeopleData.js";
import {
  Action, Field, Figures, Footer, History, Register, StaffField, StaffRequired, usePeople, useRecord,
} from "./SuitePeopleUI.jsx";

const payLabels = { earnings: "Earnings", deductions: "Employee deductions", employer: "Employer contributions" };
const statutory = ["epf", "socso", "eis", "pcb", ...Object.keys(payLines.employer)];
const sum = (rows, key) => rows.reduce((total, r) => total + (r.data[key] || 0), 0);

export function Payroll() {
  const { t, today, employee, employees, byKind, canLeave } = usePeople();
  const [period, setPeriod] = useState(today.slice(0, 7));
  if (!employees.length) return <StaffRequired/>;
  const runs = byKind("payroll");
  const shown = runs.filter(r => r.data.month === period);
  const final = shown.filter(r => r.data.status === "final");
  function prepare(data, row, action) {
    const staff = employee(data.employeeId);
    if (!staff || !data.company || !parseRM(data.base || "")) throw new Error("Enter the employer, employee and basic pay.");
    if (runs.some(r => r.id !== row?.id && r.data.month === data.month && r.data.employeeId === data.employeeId))
      throw new Error("This employee already has a payslip for the selected month.");
    const totals = payrollTotals(data);
    if (action === "final") {
      if (statutory.some(key => !data[key])) throw new Error("Enter every statutory amount, including zero where applicable.");
      if (!window.confirm(t("Have you verified the amounts? Final payslips are locked."))) return;
    }
    return { ...data, ...totals, name: staff.name, code: staff.code || "", role: staff.role,
      status: action === "final" ? "final" : "draft", date: today, month: data.month };
  }
  return <>
    <div className="ph-line">
      <label>{t("Pay month")}<input type="month" value={period} onChange={e => {
        if (e.target.value && canLeave()) setPeriod(e.target.value);
      }}/></label>
      <p>{t("Totals include final payslips only. No payments or filings are sent.")}</p>
    </div>
    <Figures values={[["Final payslips", final.length], ["Drafts", shown.length - final.length],
      ["Net pay", rm(sum(final, "netSen"))], ["Employer cost", rm(sum(final, "costSen"))]]}/>
    <Register key={period} kind="payroll" items={shown} add="Prepare payslip" icon={FileText}
      initial={{ month: period, company: runs[0]?.data.company || "" }}
      describe={({ data: d }) => ({ title: d.name, detail: [d.code, d.month].filter(Boolean).join(" · "),
        status: d.status, extra: rm(d.netSen) })} prepare={prepare}>
      <PayEditor/>
    </Register>
  </>;
}

function PayEditor() {
  const { t, employee, byKind } = usePeople();
  const { data, patch } = useRecord();
  if (data.status === "final") return <Payslip/>;
  const relevant = r => r.data.employeeId === data.employeeId && r.data.date?.startsWith(data.month);
  const attendance = byKind("attendance").filter(relevant);
  const leave = byKind("leave").filter(r => relevant(r) && r.data.status === "approved");
  let totals, error;
  try { totals = payrollTotals(data); } catch (e) { error = e.message; }
  return <>
    <Field name="company" label="Employer" required/>
    <StaffField onValue={id => patch({ employeeId: id, base: employee(id)?.base || "" })}/>
    <div className="ph-inset ph-full">
      <strong>{data.month} · {t("Time and leave starting this month")}</strong>
      <p>{t("Hours recorded")} · {displayDuration(sum(attendance, "minutes"))} · {t("Open entries")} · {attendance.filter(r => r.data.status === "open").length}</p>
      <p>{t("Approved leave (days)")} · {sum(leave, "days")} · {t("Unpaid leave")} · {sum(leave.filter(r => r.data.type === "unpaid"), "days")}</p>
      <p>{t("Review these figures before entering adjustments. Amounts are entered manually in RM.")}</p>
    </div>
    {Object.entries(payLines).map(([group, lines]) => <React.Fragment key={group}>
      <h4 className="ph-full">{t(payLabels[group])} · RM</h4>
      {group === "deductions" && <p className="ph-full">
        {t("Check applicable amounts with the official sources. Buma does not determine statutory rates.")}{" "}
        <a target="_blank" rel="noreferrer" href="https://www.kwsp.gov.my/en/employer/responsibilities/mandatory-contribution">KWSP</a> ·{" "}
        <a target="_blank" rel="noreferrer" href="https://perkeso.gov.my/en/our-services/employer-employee/kadar-caruman.html">PERKESO</a> ·{" "}
        <a target="_blank" rel="noreferrer" href="https://www.hasil.gov.my/en/majikan/pembayaran-pcb/">HASiL</a>
      </p>}
      {Object.entries(lines).map(([key, label]) => <Field key={key} name={key} label={label}
        aria-label={t(payLabels[group]) + " · " + t(label)} inputMode="decimal" maxLength={14}
        placeholder="0.00" required={key === "base"}/>)}
    </React.Fragment>)}
    <div className="ph-full">
      {totals ? <Figures values={[["Gross pay", rm(totals.grossSen)], ["Net pay", rm(totals.netSen)],
        ["Employer cost", rm(totals.costSen)]]}/> : <p className="ph-error">{t(error)}</p>}
    </div>
    <Field name="notes" label="Payslip notes" wide/>
    <Footer><Action label="Save draft" secondary/><Action label="Finalise payslip" action="final"/></Footer>
  </>;
}

function Payslip() {
  const { t } = usePeople();
  const { data } = useRecord();
  const content = useRef(null);
  function print() {
    const frame = document.createElement("iframe");
    frame.title = t("Payslip");
    frame.style.cssText = "position:fixed;width:1px;height:1px;left:-5000px";
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    doc.title = t("Payslip") + " " + data.month;
    const css = doc.createElement("style");
    css.textContent = "body{font:14px/1.4 system-ui;margin:2cm;color:#121d21}h4{margin:20px 0 4px}div{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:4px 0}p{overflow-wrap:anywhere}";
    doc.head.append(css);
    doc.body.append(content.current.cloneNode(true));
    frame.contentWindow.onafterprint = () => frame.remove();
    setTimeout(() => frame.remove(), 120000);
    frame.contentWindow.print();
  }
  return <>
    <article ref={content} className="ph-slip ph-full">
      <h3>{data.company}</h3>
      <p>{t("Payslip")} · {data.month} · {data.name} · {data.code} · {data.role}</p>
      {Object.entries(payLines).map(([group, lines]) => <React.Fragment key={group}>
        <h4>{t(payLabels[group])}</h4>
        {Object.entries(lines).map(([key, label]) => <div key={key}><span>{t(label)}</span>
          <span>{rm(parseRM(data[key] || "0") || 0)}</span></div>)}
      </React.Fragment>)}
      <h4>{t("Summary")}</h4>
      <div><span>{t("Gross pay")}</span>{rm(data.grossSen)}</div>
      <div><span>{t("Employee deductions")}</span>{rm(data.deductionSen)}</div>
      <div><strong>{t("Net pay")}</strong><strong>{rm(data.netSen)}</strong></div>
      <p>{data.notes}</p>
    </article>
    <button type="button" className="ph-primary ph-full" onClick={print}><Printer size={16}/>{t("Print or save PDF")}</button>
  </>;
}

const categories = { travel: "Travel", meals: "Meals", medical: "Medical", equipment: "Equipment", other: "Other" };
function claimed(claims, data, row) {
  return sum(claims.filter(r => r.id !== row?.id && r.data.employeeId === data.employeeId &&
    r.data.category === data.category && r.data.date?.slice(0, 4) === data.date?.slice(0, 4) &&
    ["approved", "reimbursed"].includes(r.data.status)), "amountSen");
}

export function Claims() {
  const { t, today, employees, byKind, staffName } = usePeople();
  if (!employees.length) return <StaffRequired/>;
  const claims = byKind("claim");
  const matching = status => claims.filter(r => r.data.status === status);
  function prepare(data, row, action) {
    const amountSen = parseRM(data.amount || "");
    const cap = data.limit ? parseRM(data.limit) : 0;
    if (!data.title || !amountSen || cap === null) throw new Error("Enter the expense and a valid amount.");
    const status = action === "save" ? "pending" : action;
    if (status === "approved" && data.limit && amountSen + claimed(claims, data, row) > cap)
      throw new Error("This claim exceeds the annual limit entered.");
    if (status === "reimbursed" && !data.payment) throw new Error("Enter the reimbursement reference first.");
    const history = [...(row?.data.history || [])];
    if (row?.data.status !== status) history.push({ date: localMinute(), status, note: data.review });
    return { ...data, amountSen, status, history };
  }
  return <>
    <Figures values={[["Pending claims", matching("pending").length],
      ["To reimburse", rm(sum(matching("approved"), "amountSen"))],
      ["Reimbursed", rm(sum(matching("reimbursed"), "amountSen"))]]}/>
    <Register kind="claim" add="New claim" icon={ReceiptText} initial={{ date: today, category: "travel" }}
      describe={({ data: d }) => ({ title: d.title, detail: staffName(d.employeeId) + " · " + t(categories[d.category]),
        status: d.status, extra: rm(d.amountSen) })} prepare={prepare}>
      <ClaimEditor claims={claims}/>
    </Register>
  </>;
}

function ClaimEditor({ claims }) {
  const { t, today } = usePeople();
  const { row, data } = useRecord();
  const pending = !row || data.status === "pending";
  const approved = data.status === "approved";
  return <>
    <fieldset className="ph-grid ph-full" disabled={!pending}>
      <StaffField/><Field name="date" label="Expense date" type="date" max={today} required/>
      <Field name="title" label="Expense description" wide required/>
      <Field name="category" label="Category" options={categories} required/>
      <Field name="amount" label="Amount (RM)" inputMode="decimal" maxLength={14} required/>
      <Field name="receipt" label="Receipt reference"/>
      <Field name="limit" label="Annual category limit (RM, optional)" inputMode="decimal" maxLength={14}/>
      {data.employeeId && <p className="ph-full">{t("Other approved and reimbursed claims in this category")}
        {" · "}{data.date?.slice(0, 4)} · {rm(claimed(claims, data, row))}</p>}
    </fieldset>
    {row && <Field name="review" label="Reviewer and decision notes" wide disabled={!pending && !approved}/>}
    {(approved || data.payment) && <><Field name="payment" label="Reimbursement reference" wide disabled={!approved}/>
      <p className="ph-full">{t("Record a reimbursement already made. No money is transferred.")}</p></>}
    <History events={data.history}/>
    <Footer removable={pending}>
      {pending && <Action label="Save claim" secondary={!!row}/>}
      {pending && row && <><Action label="Reject" action="rejected" secondary/><Action label="Approve" action="approved"/></>}
      {approved && <Action label="Record reimbursement" action="reimbursed"/>}
    </Footer>
  </>;
}
