import React, { useMemo, useState } from "react";
import { lineDiff } from "../shared/line-diff.js";
import { useStudio } from "./ui";
import "./proposal-diff.css";

function Lines({ diff, path, t }) {
  if (!diff.rows.length)
    return <p className="proposal-note">{t("No changes")}</p>;
  const maxLine = Math.max(
    ...diff.rows.map((row) => Math.max(row.oldLine || 0, row.newLine || 0)),
  );
  return (
    <div
      className="proposal-lines"
      tabIndex={0}
      role="region"
      aria-label={t("Line changes") + " · " + path}
    >
      <table style={{ "--line-digits": String(maxLine).length }}>
        <colgroup>
          <col className="proposal-number" />
          <col className="proposal-number" />
          <col className="proposal-mark" />
          <col />
        </colgroup>
        <thead>
          <tr>
            {["Current version", "Proposed version", "Line changes", "Source file"].map((label) => (
              <th scope="col" key={label}>
                <span className="proposal-sr">{t(label)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {diff.rows.map(({ kind, oldLine, newLine, text, hidden }, index) => {
            if (kind === "gap")
              return (
                <tr key={index}>
                  <td colSpan={4} className="proposal-gap">
                    {t("Unchanged lines")} · {hidden}
                  </td>
                </tr>
              );
            const ending = text.match(/(?:\r\n?|\n)$/)?.[0] || "";
            const change = kind === "add" ? "Lines added" : "Lines removed";
            return (
              <tr key={index} data-kind={kind}>
                <td className="proposal-number">{oldLine}</td>
                <td className="proposal-number">{newLine}</td>
                <td className="proposal-mark">
                  {kind !== "same" && (
                    <>
                      <span aria-hidden="true">{kind === "add" ? "+" : "−"}</span>
                      <span className="proposal-sr">{t(change)}</span>
                    </>
                  )}
                </td>
                <td className="proposal-code">
                  <code>{text.slice(0, text.length - ending.length)}</code>
                  {kind !== "same" && ending !== "\n" && (
                    <span className="proposal-ending">
                      {ending === "\r\n" ? "CRLF" : ending === "\r" ? "CR" : t("No final newline")}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// null means the original revision is unavailable. undefined is a new file.
export function ProposalDiff({ path, before, after }) {
  const { t } = useStudio();
  const [view, setView] = useState("diff");
  const [page, setPage] = useState(0);
  const diff = useMemo(
    () => (before === null ? null : lineDiff(before, after, page)),
    [before, after, page],
  );
  const choices = [
    ["diff", "Line changes"],
    ...(before === undefined ? [] : [["old", "Current version"]]),
    ["new", "Proposed version"],
  ];
  return (
    <>
      {diff && (
        <div className="proposal-diff">
          <div className="proposal-toolbar">
            <div role="group" aria-label={path} className="proposal-choices">
              {choices.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  onClick={() => setView(value)}
                >
                  {t(label)}
                </button>
              ))}
            </div>
            <div className="proposal-totals">
              <span title={t("Lines added")}>
                <span className="proposal-sr">{t("Lines added")} </span>+{diff.added}
              </span>
              <span title={t("Lines removed")}>
                <span className="proposal-sr">{t("Lines removed")} </span>−{diff.removed}
              </span>
            </div>
          </div>
          {view === "diff" && (
            <>
              {diff.coarse && (
                <p className="proposal-note">{t("Large edit shown as one replacement.")}</p>
              )}
              {diff.pages > 1 && (
                <div className="proposal-toolbar">
                  <p className="proposal-note">
                    {t("Preview limited. Open a version to read the full file.")}
                  </p>
                  <div className="proposal-choices">
                    <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
                      {t("Previous")}
                    </button>
                    <small aria-live="polite">{page + 1} / {diff.pages}</small>
                    <button type="button" disabled={page + 1 >= diff.pages} onClick={() => setPage(page + 1)}>
                      {t("Next")}
                    </button>
                  </div>
                </div>
              )}
              <Lines key={page} diff={diff} path={path} t={t} />
            </>
          )}
          {view === "old" && (
            <pre
              className="source-read"
              role="region"
              tabIndex={0}
              aria-label={t("Current version") + " · " + path}
            >{before}</pre>
          )}
        </div>
      )}
      <pre
        hidden={!!diff && view !== "new"}
        className="source-read"
        role="region"
        tabIndex={0}
        aria-label={t("Proposed version") + " · " + path}
      >{after}</pre>
    </>
  );
}
