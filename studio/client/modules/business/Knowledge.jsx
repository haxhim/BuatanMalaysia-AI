import React, { useState } from "react";
import {
  BookOpen,
  Check,
  Clock,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Search,
  Store,
  Trash2,
  Truck,
  Undo2,
} from "lucide-react";
import { makeId } from "./model";
import "./knowledge.css";

const suggestions = [
  [
    Clock,
    "Opening hours",
    "List your working days, times and public holiday arrangements.",
  ],
  [
    Truck,
    "Delivery",
    "Include delivery areas, charges in RM and typical delivery times.",
  ],
  [Undo2, "Returns", "Describe your return window, conditions and next steps."],
  [
    Store,
    "How to order",
    "Explain how customers can place or collect an order.",
  ],
];
const blank = { name: "", description: "" };

export default function Knowledge({ business, t }) {
  const { items, loading, error, retry, change } = business.knowledge;
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(blank);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  const [notice, setNotice] = useState("");
  const tip = suggestions.find(([, name]) => form.name === t(name));
  const filtered = items.filter((row) =>
    (row.name + " " + row.description)
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  function edit(item = blank, deleting = false) {
    setIssue("");
    setNotice("");
    setRemove(deleting);
    setForm(item);
  }
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setIssue("");
    try {
      await change(
        form.id ? form : null,
        remove ? null : { ...form, id: form.id || makeId() },
      );
      edit();
      setSearch("");
      setNotice(remove ? "Entry removed." : "Knowledge saved.");
    } catch (err) {
      setIssue(err.message);
    } finally {
      setBusy(false);
    }
  }
  const locked = busy || loading || !!error;
  return (
    <section className="bm-business bk-panel">
      <header className="bk-top">
        <i>
          <BookOpen size={26} />
        </i>
        <div>
          <h3>{t("Knowledge base")}</h3>
          <p>
            {t(
              "Keep customer-facing answers here. WhatsApp AI uses them alongside your product catalog.",
            )}
          </p>
        </div>
        <span>
          <Package size={16} />
          {t("Products")} · {business.products.length}
        </span>
      </header>
      <div className="bk-grid">
        <section className="bm-box">
          <div className="bm-line">
            <h3>
              {t("Shop answers")} · {items.length}
            </h3>
            <button type="button" onClick={() => edit()} disabled={locked}>
              <Plus size={16} />
              {t("New entry")}
            </button>
          </div>
          <label className="bk-search">
            <Search size={17} />
            <input
              type="search"
              placeholder={t("Search answers")}
              aria-label={t("Search answers")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert">
              {t(error)} <button onClick={retry}>{t("Retry")}</button>
            </p>
          )}
          {loading ? (
            <p>{t("Loading…")}</p>
          ) : !items.length && !error ? (
            <div className="bk-start">
              <strong>{t("Start with a common question")}</strong>
              {suggestions.map(([Icon, label]) => (
                <button
                  type="button"
                  key={label}
                  disabled={locked}
                  onClick={() => edit({ ...blank, name: t(label) })}
                >
                  <Icon size={18} />
                  {t(label)}
                  <Plus size={15} />
                </button>
              ))}
            </div>
          ) : !filtered.length && !error ? (
            <p>{t("No matching answers.")}</p>
          ) : null}
          <div className="bk-list">
            {filtered.map((row) => (
              <article key={row.id} data-active={row.id === form.id}>
                <div>
                  <strong>{row.name}</strong>
                  <p>{row.description}</p>
                </div>
                <button
                  disabled={locked}
                  aria-label={t("Edit") + " " + row.name}
                  onClick={() => edit(row)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  disabled={locked}
                  aria-label={t("Delete") + " " + row.name}
                  onClick={() => edit(row, true)}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))}
          </div>
        </section>
        <form className="bm-box" onSubmit={save}>
          <h3>
            {t(
              remove
                ? "Remove answer?"
                : form.id
                  ? "Edit answer"
                  : "Add an answer",
            )}
          </h3>
          {remove ? (
            <strong>{form.name}</strong>
          ) : (
            <>
              <label>
                {t("Topic or question")}
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={locked}
                  placeholder={t("What time do you open?")}
                  maxLength={120}
                  required
                />
              </label>
              <label>
                {t("Confirmed answer")}
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  disabled={locked}
                  placeholder={t(
                    tip?.[2] ||
                      "Enter only details you can share with customers.",
                  )}
                  rows={6}
                  required
                  maxLength={2000}
                />
              </label>
              <p className="bk-privacy">
                <MessageCircle size={16} />
                {t(
                  "Relevant entries may be sent to your selected AI for replies, ad guidance and content plans. Leave out passwords and personal information.",
                )}
              </p>
            </>
          )}
          {issue && (
            <p role="alert" className="bm-error">
              {t(issue)}
            </p>
          )}
          {notice && <p role="status">{t(notice)}</p>}
          <div className="bk-buttons">
            {form.id && (
              <button type="button" disabled={busy} onClick={() => edit()}>
                {t("Cancel")}
              </button>
            )}
            <button
              className={remove ? "bm-danger" : "bm-primary"}
              type="submit"
              disabled={locked || !form.name.trim() || !form.description.trim()}
            >
              {remove ? <Trash2 size={16} /> : <Check size={16} />}
              {t(remove ? "Delete" : "Save answer")}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
