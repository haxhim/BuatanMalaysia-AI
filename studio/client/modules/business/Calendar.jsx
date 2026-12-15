import React, { useState } from "react";
import { CalendarDays, Check, Copy, X } from "lucide-react";
import { dayOf, formatDay, monthDays, statuses } from "./model";
import { RecordActions } from "./RecordActions";
import CalendarPlanner from "./CalendarPlanner";

function Post({ row, lang, edit, busy, t }) {
  const [copied, setCopied] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(row.caption);
      setCopied("ok");
    } catch {
      setCopied("manual");
    }
  }
  return (
    <article className="bm-post">
      <div className="bm-line">
        <strong>{row.title}</strong>
        <span className={"bm-pill bm-" + row.status}>{t(statuses.posts[row.status])}</span>
      </div>
      <small>{formatDay(row.date, lang)} · {row.time} · {t(row.channel)}</small>
      <div className="bm-caption">{row.caption}</div>
      <div className="bm-line">
        <button type="button" className="bm-copy" onClick={copy}>
          {copied === "ok" ? <Check size={15} /> : <Copy size={15} />}
          <span aria-live="polite">{copied === "ok" ? t("Copied") : t("Copy caption")}</span>
        </button>
        <RecordActions row={row} edit={edit} t={t} busy={busy} />
      </div>
      {copied === "manual" && (
        <p role="status">{t("Clipboard unavailable. Select the caption above and copy it manually.")}</p>
      )}
    </article>
  );
}

export default function Calendar({ rows, month, day, setDay, today, lang, t, busy, edit, business, savePlan }) {
  const first = dayOf(month, 1);
  const offset = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const ordered = [...rows].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const visible = ordered.filter((post) => !day || post.date === day);
  const days = monthDays(month);
  const count = (n) => t("Posts · {count}").replace("{count}", String(n));

  const schedule = (
    <div className="bm-schedule">
      <section className="bm-box bm-calendar">
        <div className="bm-line">
          <h3>{t("Content calendar")}</h3>
          <small>{t("Malaysia time")}</small>
        </div>
        <div className="bm-week">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name) =>
            <span key={name}>{t(name)}</span>,
          )}
        </div>
        <div className="bm-days">
          {Array.from({ length: days }, (_, i) => {
            const date = dayOf(month, i + 1);
            const posts = ordered.filter((row) => row.date === date);
            const label = formatDay(date, lang, { weekday: "long", day: "numeric", month: "long" });
            return (
              <button type="button" key={date} aria-pressed={day === date}
                aria-current={date === today ? "date" : undefined} aria-label={label + " · " + count(posts.length)}
                style={i ? undefined : { gridColumnStart: offset + 1 }}
                onClick={() => setDay(day === date ? "" : date)}>
                <span>{i + 1}</span>
                {!!posts.length && (
                  <>
                    <span className="bm-markers" aria-hidden="true">
                      {posts.slice(0, 3).map((item) => <i key={item.id} className={"bm-" + item.status} />)}
                    </span>
                    <span className="bm-day-text">{posts.length > 1 ? count(posts.length) : t(posts[0].channel)}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
        <div className="bm-key">
          {Object.entries(statuses.posts).map(([status, label]) => (
            <span key={status} className={"bm-" + status}>
              {t(label)} · {rows.filter((item) => item.status === status).length}
            </span>
          ))}
        </div>
        <p>{t("Pick a date to view or plan posts. Publishing is manual.")}</p>
      </section>
      <section className="bm-box bm-agenda">
        <div className="bm-line">
          <h3>{day ? formatDay(day, lang, { day: "numeric", month: "long" }) : count(rows.length)}</h3>
          {day && <button type="button" onClick={() => setDay("")}>{t("All dates")}<X size={14} /></button>}
        </div>
        {!visible.length && (
          <div className="bm-empty">
            <CalendarDays size={24} />
            <strong>{t("No posts planned")}</strong>
            <p>{t("Choose Plan post to start a draft.")}</p>
          </div>
        )}
        {visible.map((post) => (
          <Post key={post.id + post.caption} row={post} lang={lang} t={t} busy={busy} edit={edit} />
        ))}
      </section>
    </div>
  );
  return (
    <>
      {business && typeof savePlan === "function" && (
        <CalendarPlanner key={month} {...{ business, month, day, today, lang, t, busy, savePlan }} />
      )}
      {schedule}
    </>
  );
}
