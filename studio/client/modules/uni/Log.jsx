import React, { useState } from "react";
import {
  CalendarDays, ChartNoAxesCombined, ChevronDown, CircleCheck, Flag,
  ListChecks, NotebookText, PenLine, Plus, Trash2, TriangleAlert,
} from "lucide-react";
import { average, clock, dateWarning, maxItems, noteLimit, questionLimit, titleLimit, validDay } from "./model";

function entryTitle(item, t) {
  if (item.title !== null) return item.title;
  switch (item.sample) {
    case "question": return t("Define the research question");
    case "compare": return t("Compare bus timetables");
    case "review": return t("Review findings with supervisor");
    case "report": return t("Prepare the final report");
    case "run": return t("Bus trial") + " · " + clock(item.bus);
    default: return "";
  }
}

function Warning({ children }) {
  return <span className="bm-uni-warning"><TriangleAlert size={14} />{children}</span>;
}

function Editor({ item, title, update, onRemove, onClose, replay, t }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="bm-uni-editor">
      <label>
        {t("Entry title")}
        <input type="text" required maxLength={titleLimit} value={title}
          placeholder={t("Describe the task or milestone")}
          onChange={(event) => update({ title: event.target.value })} />
      </label>
      <div className="bm-uni-pair">
        <label>
          {t("Entry type")}
          <select value={item.milestone ? "milestone" : "task"}
            onChange={(event) => update({ milestone: event.target.value === "milestone" })}>
            <option value="task">{t("Task")}</option>
            <option value="milestone">{t("Milestone")}</option>
          </select>
        </label>
        <label>
          {t("Due date")}
          <input type="date" required min="0001-01-01" max="9999-12-31" value={item.due}
            onChange={(event) => update({ due: event.target.value })} />
        </label>
      </div>
      {item.bus !== null && (
        <div className="bm-uni-snapshot">
          <div>
            <strong>{t("Simulation")} · {clock(item.bus)}</strong>
            <p>{t("Average wait")} · {average(item.bus)} {t("min")}</p>
          </div>
          <button type="button" onClick={() => replay(item.bus)}>
            <ChartNoAxesCombined size={15} /> {t("Show graph")}
          </button>
        </div>
      )}
      <label>
        <span className="bm-uni-line">{t("Evidence or notes")}<small>{item.note.length}/{noteLimit}</small></span>
        <textarea rows={3} maxLength={noteLimit} value={item.note}
          placeholder={t("Note the result or file name. Leave out personal details.")}
          onChange={(event) => update({ note: event.target.value })} />
      </label>
      <div className="bm-uni-line">
        {confirm ? <>
          <strong>{t("Remove this entry?")}</strong>
          <div className="bm-uni-tools">
            <button type="button" onClick={() => setConfirm(false)}>{t("Cancel")}</button>
            <button type="button" className="bm-uni-delete" onClick={onRemove}>{t("Delete")}</button>
          </div>
        </> : <>
          <button type="button" className="bm-uni-delete" onClick={() => setConfirm(true)}><Trash2 size={15} />{t("Remove")}</button>
          <button type="button" onClick={onClose}>{t("Close")}</button>
        </>}
      </div>
    </div>
  );
}

export default function Log({ project, update, today, lang, t, add, open, setOpen, replay }) {
  const { items, presentation } = project;
  const done = items.filter((item) => item.status === "done").length;
  const dates = new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  const full = items.length >= maxItems;
  return (
    <section className="bm-uni-paper bm-uni-log" aria-label={t("Project log")}>
      <div className="bm-uni-loghead">
        <div className="bm-uni-line">
          <h2><NotebookText size={22} />{t("Project log")}</h2>
          <button type="button" className="bm-uni-add" onClick={() => add(null)} disabled={full}><Plus size={16} />{t("Add entry")}</button>
        </div>
        <label className="bm-uni-question">
          <span className="bm-uni-eyebrow">{t("Research question")}<PenLine size={13} /></span>
          <textarea rows={2} maxLength={questionLimit} placeholder={t("Research question")}
            value={project.question ?? t("How early can the bus leave if all three passengers must get on?")}
            onChange={(event) => update({ question: event.target.value })} />
        </label>
        <label className="bm-uni-line bm-uni-date">
          <span><CalendarDays size={16} />{t("Presentation date")}</span>
          <input type="date" min="0001-01-01" max="9999-12-31" required value={presentation}
            onChange={(event) => update({ presentation: event.target.value })} />
        </label>
        {!validDay(presentation) ? <Warning>{t("Set a presentation date")}</Warning> :
          presentation < today && done < items.length && <Warning>{t("Presentation date has passed")}</Warning>}
        <div className="bm-uni-progress">
          <progress value={done} max={items.length || 1} aria-label={t("Entries completed")} />
          <span>{done}/{items.length} {t("complete")}</span>
        </div>
        {full && <Warning>{t("Log full. Remove an entry to add another.")}</Warning>}
      </div>
      {!items.length && <p className="bm-uni-empty">{t("Add a task, a milestone or a trial to start your log.")}</p>}
      <ol>
        {items.map((item) => {
          const title = entryTitle(item, t);
          const warning = dateWarning(item, project, today, t);
          const expanded = open === item.id;
          const patch = (fields) => update({ items: items.map((row) => row.id === item.id ? { ...row, ...fields } : row) });
          const Marker = item.milestone ? Flag : item.status === "done" ? CircleCheck : ListChecks;
          return (
            <li key={item.id} data-status={item.status}>
              <div className="bm-uni-entry">
                <button type="button" className="bm-uni-expand" aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : item.id)}>
                  <span className="bm-uni-pin"><Marker size={16} /></span>
                  <span className="bm-uni-detail">
                    <strong>{title.trim() || t("Untitled entry")}</strong>
                    <span className="bm-uni-meta">
                      {item.bus !== null && <b>{t("Simulation")} · {average(item.bus)} {t("min")}</b>}
                      {item.milestone ? t("Milestone") : t("Task")}
                      {validDay(item.due) && <time dateTime={item.due}>{dates.format(new Date(item.due + "T00:00:00Z"))}</time>}
                      {item.note.trim() && <NotebookText size={13} aria-label={t("Evidence or notes")} />}
                    </span>
                    {!title.trim() && <Warning>{t("Add a title")}</Warning>}
                    {warning && <Warning>{warning}</Warning>}
                  </span>
                  <ChevronDown className="bm-uni-chevron" size={16} />
                </button>
                <label className="bm-uni-status">
                  <select aria-label={t("Status") + " · " + (title || t("Untitled entry"))}
                    value={item.status} onChange={(event) => patch({ status: event.target.value })}>
                    <option value="todo">{t("Not started")}</option>
                    <option value="doing">{t("In progress")}</option>
                    <option value="done">{t("Done")}</option>
                  </select>
                  <ChevronDown size={13} />
                </label>
              </div>
              {expanded && <Editor item={item} title={title} t={t} update={patch} replay={replay}
                onClose={() => setOpen(null)}
                onRemove={() => {
                  update({ items: items.filter((row) => row.id !== item.id) });
                  setOpen(null);
                }} />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
