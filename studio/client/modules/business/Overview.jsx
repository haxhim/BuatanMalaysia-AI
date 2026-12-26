import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Cookie,
  Plus,
  ReceiptText,
  ShoppingBag,
  Wallet,
  CalendarCheck2,
} from "lucide-react";
import {
  formatDay,
  MAX_DATE,
  MIN_DATE,
  monthDays,
  todayMY,
  net,
  rm,
  shiftMonth,
  total,
} from "./model";
import { createLabels } from "./Editor";
import Performance from "./Performance.jsx";
import "./overview.css";

function Month({ month, thisMonth, setMonth, lang, t }) {
  return (
    <div className="bo-month">
      <button
        type="button"
        onClick={() => setMonth(shiftMonth(month, -1))}
        disabled={month === MIN_DATE.slice(0, 7)}
        aria-label={t("Previous month")}
      >
        <ChevronLeft size={16} />
      </button>
      <span aria-live="polite">
        {formatDay(month + "-01", lang, { month: "long", year: "numeric" })}
      </span>
      <button
        type="button"
        onClick={() => setMonth(shiftMonth(month, 1))}
        disabled={month === MAX_DATE.slice(0, 7)}
        aria-label={t("Next month")}
      >
        <ChevronRight size={16} />
      </button>
      {month !== thisMonth && (
        <button
          type="button"
          onClick={() => setMonth(thisMonth)}
          title={t("This month")}
          aria-label={t("This month")}
        >
          <CalendarCheck2 size={16} />
        </button>
      )}
    </div>
  );
}

function Add({ onAdd, t, locked }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="bo-add"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          e.currentTarget.querySelector("[aria-expanded]").focus();
        }
      }}
    >
      <button
        className="bm-primary"
        type="button"
        onClick={() => onAdd("sales")}
        disabled={locked}
      >
        <Plus size={17} />
        {t("Add sale")}
      </button>
      <button
        className="bm-primary"
        type="button"
        disabled={locked}
        aria-label={t("More actions")}
        aria-expanded={open}
        onClick={(e) => {
          e.currentTarget.focus();
          setOpen(!open);
        }}
      >
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="bo-choices">
          {[
            ["expenses", ReceiptText],
            ["posts", CalendarDays],
          ].map(([key, Symbol]) => (
            <button
              type="button"
              key={key}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setOpen(false);
                onAdd(key);
              }}
            >
              <Symbol size={16} />
              {t(createLabels[key])}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const amount = (value) => (value < 0 ? "−" : "") + rm(Math.abs(value));
function RunningTotal({ rows, costs, month, t }) {
  const days = new Map();
  for (const [list, sign] of [[rows, 1], [costs, -1]]) {
    for (const row of list) {
      const day = Number(row.date.slice(-2));
      days.set(day, (days.get(day) || 0) + sign * net(row));
    }
  }
  if (days.size < 2) return null;
  const today = todayMY();
  const end = today.startsWith(month) ? Math.max(Number(today.slice(-2)), ...days.keys()) : monthDays(month);
  const running = [0];
  for (let d = 1; d <= end; d++) running.push(running.at(-1) + (days.get(d) || 0));
  const min = Math.min(...running), range = Math.max(...running) - min;
  if (!range) return null;
  const y = n => 21 - (n - min) / range * 18;
  return (
    <svg className="bs-trace" aria-hidden="true" viewBox="0 0 72 24" fill="none">
      <title>{t("Running total by day")}</title>
      <polyline points={running.map((n, i) => (1 + i * 68 / end) + "," + y(n)).join(" ")}
        stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="69" cy={y(running.at(-1))} r="2.3" fill="currentColor" />
    </svg>
  );
}

function Metrics({ sales, expenses, month, t, onGroup }) {
  const paid = sales.filter((r) => r.status === "paid"),
    pending = sales.filter((r) => r.status === "pending");
  const balance = total(paid) - total(expenses);
  const count = (rows) =>
    t("Records · {count}").replace("{count}", String(rows.length));
  const items = [
    ["net", Wallet, "Net balance", balance, t("Paid sales less expenses")],
    ["paid", ArrowDownLeft, "Paid sales", total(paid), count(paid), "sales"],
    [
      "cost",
      ArrowUpRight,
      "Expenses",
      total(expenses),
      count(expenses),
      "expenses",
    ],
    [
      "due",
      Clock3,
      "Awaiting payment",
      total(pending),
      count(pending),
      "pending",
    ],
  ];
  return (
    <div className="bo-metrics">
      {items.map(([id, Icon, label, value, note, key]) => {
        const Tag = key ? "button" : "div";
        const money = amount(value);
        return (
          <Tag
            key={id}
            className={"bo-kpi bo-" + id}
            {...(key && { type: "button", onClick: () => onGroup(key) })}
          >
            <span className="bo-label">
              <i>
                <Icon size={18} strokeWidth={2.1} />
              </i>
              {t(label)}
              {key && <ChevronRight size={15} />}
            </span>
            <strong className={money.length > 13 ? "bo-big" : ""}>
              {money}
            </strong>
            <small>{note}</small>
            <RunningTotal rows={id === "due" ? pending : id === "cost" ? expenses : paid}
              costs={id === "net" ? expenses : []} month={month} t={t} />
          </Tag>
        );
      })}
    </div>
  );
}

function Recent({ rows, t, lang, onGroup, onEdit, locked, posts }) {
  return (
    <section className="bo-list">
      <div className="bm-line">
        <h3>{posts ? t("Content schedule") : t("Recent transactions")}</h3>
        <button
          type="button"
          onClick={() => onGroup(posts ? "posts" : "sales")}
        >
          {posts ? t("Calendar") : t("View transactions")}
          <ArrowRight size={15} />
        </button>
      </div>
      {!rows.length && (
        <p>
          {posts
            ? t("Your planned posts will appear here.")
            : t("Add a sale or expense to start your list.")}
        </p>
      )}
      {rows.slice(0, 4).map(({ row, group }) => {
        const expense = group === "expenses";
        const Symbol = posts
          ? CalendarDays
          : expense
            ? ReceiptText
            : ShoppingBag;
        return (
          <button
            className="bo-entry"
            type="button"
            key={group + row.id}
            disabled={locked}
            onClick={() => onEdit({ group, row })}
          >
            <i
              className={expense ? "bo-cost" : posts ? "bo-publish" : "bo-paid"}
            >
              <Symbol size={17} />
            </i>
            <span>
              <strong>{row.title}</strong>
              <small>
                {formatDay(row.date, lang)} ·{" "}
                {t(expense ? row.category : row.channel)}
                {row.status === "pending" ? " · " + t("Pending") : ""}
              </small>
            </span>
            <b>{posts ? row.time : amount(net(row) * (expense ? -1 : 1))}</b>
          </button>
        );
      })}
    </section>
  );
}

export default function Overview({
  books,
  month,
  setMonth,
  thisMonth,
  onAdd,
  onEdit,
  onGroup,
  catalog,
  directory,
  locked,
  readOnly,
  demo,
  toggleDemo,
  t,
  lang,
}) {
  const current = (key) =>
    books[key].filter((row) => row.date.startsWith(month + "-"));
  const sales = current("sales"),
    expenses = current("expenses");
  const recent = [
    ...sales.map((row) => ({ row, group: "sales" })),
    ...expenses.map((row) => ({ row, group: "expenses" })),
  ].sort((a, b) => b.row.date.localeCompare(a.row.date));
  const posts = current("posts")
    .map((row) => ({ row, group: "posts" }))
    .sort((a, b) =>
      (a.row.date + a.row.time).localeCompare(b.row.date + b.row.time),
    );
  return (
    <div className="bo">
      <div className="bo-toolbar">
        <div>
          <h2>{t("Overview")}</h2>
          <Month {...{ month, thisMonth, setMonth, lang, t }} />
        </div>
        <div>
          <button
            type="button"
            className="bo-demo"
            disabled={locked}
            onClick={toggleDemo}
          >
            {demo ? <ArrowLeft size={16} /> : <Cookie size={16} />}
            {demo ? t("Back to my records") : t("Try kuih shop demo")}
          </button>
          <Add t={t} onAdd={onAdd} locked={readOnly} />
        </div>
      </div>
      <Metrics {...{ sales, expenses, month, t, onGroup }} />
      {directory}
      <Performance
        {...{ books, month, lang, t }}
        onGroup={readOnly ? undefined : onAdd}
      />
      {catalog}
      <div className="bo-lists">
        <Recent
          {...{ t, lang, onGroup, onEdit }}
          locked={readOnly}
          rows={recent}
        />
        <Recent
          {...{ t, lang, onGroup, onEdit }}
          locked={readOnly}
          rows={posts}
          posts
        />
      </div>
    </div>
  );
}
