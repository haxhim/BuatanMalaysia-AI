import React, { useState } from "react";
import { ArrowUpRight, Check, Clipboard, Plus, Search, Trash2 } from "lucide-react";
import { fields, schedule, spend } from "./questions";
import { MAX_DATE, MIN_DATE, channels, formatDay, rm } from "./model";
import { sourceKey, sourceLimit } from "./tools";

export function CopyButton({ t, text, label }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      setStatus("Select the text and copy it manually.");
    }
  }
  return (
    <button type="button" className="bm-outline" onClick={copy} onBlur={() => setStatus("")}>
      {status === "Copied" ? <Check size={15} /> : <Clipboard size={15} />}
      <span aria-live="polite">{t(status || label)}</span>
    </button>
  );
}

export function Questions({ ids, answers, change, lang, t }) {
  const layout = fields.layout.options.indexOf(answers.layout);
  return (
    <div className="bm-questions">
      {ids.map((id) => {
        const { label, area, max, type, mode, hint, options } = fields[id];
        const props = {
          value: answers[id], onChange: (e) => change(id, e.target.value),
          "aria-label": t(label), placeholder: hint ? t(hint) : undefined,
        };
        return (
          <label key={id}>
            {t(label)}
            {options ? (
              <select {...props}>
                {options.map((option) => <option key={option} value={option}>{t(option)}</option>)}
              </select>
            ) : area ? <textarea {...props} rows={3} maxLength={600} />
              : <input {...props} type={type || "text"} maxLength={max} inputMode={mode}
                min={type === "date" ? MIN_DATE : undefined} max={type === "date" ? MAX_DATE : undefined} />}
          </label>
        );
      })}
      {ids.includes("layout") && <div className="bm-summary bm-wide">
        <b>{t("Section order")}</b> · {t(fields.layout.outlines[layout])}
      </div>}
      {ids.includes("budget") && <div className="bm-summary bm-wide" role="status">
        <b>{t("Campaign cap")}</b> · {spend(answers) ? rm(spend(answers)) : t("Enter a budget and campaign length.")}
      </div>}
      {ids.includes("start") && <div className="bm-summary bm-wide">
        <b>{t("Posting dates")}</b> · {schedule(answers).map((date) => formatDay(date, lang)).join("  /  ") || "—"}
      </div>}
    </div>
  );
}

export function Research({ t, search, query, setQuery, found, sources, update, fill, searching, available }) {
  const [preview, setPreview] = useState("");
  const list = [...sources, ...(found || []).filter((item) => !sources.some((saved) => sourceKey(saved) === sourceKey(item)))];
  return (
    <div className="bm-stack">
      <form className="bm-search" onSubmit={(e) => { e.preventDefault(); search(); }}>
        <label>{t("Search PriceCatcher and Wikipedia")}
          <input type="search" value={query} placeholder={t("e.g. pandan")} maxLength={120}
            onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button className="bm-primary" disabled={!query.trim() || !available || searching} type="submit">
          <Search size={16} />{searching ? t("Searching…") : t("Search")}
        </button>
      </form>
      <p>{available ? t("Only your search terms are sent. Check the original pages before using excerpts.") :
        t("Web search is unavailable. You can still prepare a research brief.")}</p>
      <b>{t("Selected excerpts")} · {sources.length}/{sourceLimit}</b>
      {found?.length === 0 && <p role="status">{t("No sources found. Try a different search.")}</p>}
      {list.map((item) => {
        const selected = sources.includes(item);
        return (
          <article className="bm-source" key={sourceKey(item)}>
            <a href={item.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
              {item.title} <ArrowUpRight size={14} />
            </a>
            <small>{new URL(item.url).hostname}</small>
            <p>{item.snippet || t("No excerpt available.")}</p>
            <div className="bm-wrap">
              <button type="button" className="bm-outline" aria-pressed={selected}
                disabled={!selected && sources.length >= sourceLimit}
                onClick={() => update(selected ? sources.filter((source) => source !== item) : [...sources, item])}>
                {selected ? <Check size={15} /> : <Plus size={15} />}
                {selected ? t("Remove source") : t("Add source")}
              </button>
              <button type="button" disabled={!selected && sources.length >= sourceLimit}
                onClick={() => setPreview(sourceKey(item))}>{t("Use details")}</button>
            </div>
            {preview === sourceKey(item) && <div className="bm-summary">
              {t("Replace the product name with this title and the offer with the available excerpt?")}
              <div className="bm-wrap">
                <button type="button" onClick={() => { setPreview(""); fill(item); }}>{t("Fill and review")}</button>
                <button type="button" onClick={() => setPreview("")}>{t("Cancel")}</button>
              </div>
            </div>}
          </article>
        );
      })}
    </div>
  );
}

export function PlanEditor({ posts, setPosts, savePosts, t, locked }) {
  function change(id, key, value) {
    setPosts(posts.map((row) => row.id === id ? { ...row, [key]: value } : row));
  }
  return (
    <div className="bm-stack">
      <div>
        <h3>{t("Calendar drafts")}</h3>
        <p>{t("Save edited posts separately to the calendar. Nothing is published automatically.")}</p>
      </div>
      {posts.map((post, i) => {
        const input = (key) => ({ value: post[key], onChange: (event) => change(post.id, key, event.target.value) });
        return (
          <article className="bm-source" key={post.id}>
            <div className="bm-line">
              <b>{t("Post")} {i + 1}</b>
              <button type="button" onClick={() => setPosts(posts.filter((row) => row.id !== post.id))}>
                <Trash2 size={15} />{t("Remove draft")}
              </button>
            </div>
            <div className="bm-questions">
              <label>{t("Post title")}<input {...input("title")} maxLength={80} /></label>
              <label>{t("Channel")}
                <select {...input("channel")}>{channels.posts.map((name) =>
                  <option value={name} key={name}>{t(name)}</option>)}</select>
              </label>
              <label>{t("Date")}<input type="date" {...input("date")} min={MIN_DATE} max={MAX_DATE} /></label>
              <label>{t("Time in Malaysia")}<input type="time" {...input("time")} /></label>
              <label className="bm-wide">{t("Caption")}<textarea aria-label={t("Caption")} rows={4} {...input("caption")} maxLength={1500} /></label>
            </div>
            <div className="bm-line">
              <small>{post.caption.length}/1500</small>
              <CopyButton text={post.caption} t={t} label="Copy caption" />
            </div>
          </article>
        );
      })}
      <button type="button" onClick={savePosts} className="bm-primary" disabled={locked}>
        <Check size={17} />{t("Save drafts to calendar")} · {posts.length}
      </button>
    </div>
  );
}
