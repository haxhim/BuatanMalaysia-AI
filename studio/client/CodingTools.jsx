import React, { useEffect, useRef, useState } from "react";
import { FileSearch, Files, ListChecks, Sparkles } from "lucide-react";
import { Btn, Err, Modal, Tool, api, useStudio } from "./ui";
import { ProposalDiff } from "./ProposalDiff";
import { SchemaProposal } from "./SchemaProposal";
import "./coding-tools.css";

export const workflows = {
  build: "Agent",
  plan: "Plan",
  review: "Review code",
  inline: "Inline edit",
  complete: "Complete code",
};

export function CodingBar({ onSearch, onCheck, onEdit, onComplete, canEdit, busy }) {
  const { t } = useStudio();
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
  const actions = [
    [Files, "Quick open", mod + "P", () => onSearch("file")],
    [FileSearch, "Search project", mod + "⇧F", () => onSearch("text")],
    [ListChecks, "Check code", "", onCheck],
    ...(canEdit ? [
      [Sparkles, "Inline edit", mod + "K", onEdit],
      ...(onComplete ? [[Sparkles, "Complete code", "Alt+\\", onComplete]] : []),
    ] : []),
  ];
  return (
    <div className="coding-bar">
      {actions.map(([Symbol, name, shortcut, act]) => (
        <button key={name} type="button" title={t(name) + " " + shortcut}
          aria-label={t(name)} onClick={act} disabled={Symbol === Sparkles && busy}>
          <Symbol size={15} aria-hidden="true" />
          <span>{t(name)}</span>
          {shortcut && <kbd>{shortcut}</kbd>}
        </button>
      ))}
    </div>
  );
}

export function InlinePrompt({ target, close, submit, disabled, reason }) {
  const { t } = useStudio();
  const [text, setText] = useState("");
  const field = useRef(null);
  useEffect(() => { field.current?.focus(); }, [target]);
  return (
    <form className="inline-prompt" onSubmit={e => {
      e.preventDefault();
      if (!disabled && text.trim()) submit(text);
    }} onKeyDown={e => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
    }}>
      <div>
        <Sparkles size={14} aria-hidden="true" />
        <strong>{t(target.from === target.to ? "Insert at cursor" : "Replace selection")}</strong>
        <code>{target.path} · {t("Line")} {target.line}</code>
        <Tool icon="close" label={t("Close")} onClick={close} />
      </div>
      <div>
        <input ref={field} value={text} maxLength={8000}
          aria-label={t("Inline instruction")}
          placeholder={t("Describe the edit…")} onChange={e => setText(e.target.value)} />
        <button type="submit" className="btn primary" disabled={disabled || !text.trim()}>
          {t("Suggest edit")}
        </button>
      </div>
      <small>{t(reason || "Saves your draft and sends project context to your AI provider for review.")}</small>
    </form>
  );
}

function Checks({ projectPath, files, onJump, onFix }) {
  const { t } = useStudio();
  const [response, setResponse] = useState(null);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      api(projectPath + "/check", "POST", { files }).then(
        report => { if (live) setResponse({ files, report }); },
        error => { if (live) setResponse({ files, error: error.message }); },
      );
    }, 150);
    return () => { live = false; clearTimeout(timer); };
  }, [projectPath, files]);
  if (response?.files !== files) return <p role="status">{t("Checking code…")}</p>;
  if (response.error) return <Err error={response.error} />;
  const { checked, diagnostics, truncated } = response.report;
  return (
    <section className="code-checks">
      <strong role="status">
        {t("Files checked")} · {checked} &nbsp; {t("Issues")} · {diagnostics.length}{truncated && "+"}
      </strong>
      <small>{t("Static checks cover syntax and local HTML links. No code is executed.")}</small>
      {diagnostics.map((issue, i) => {
        const label = <><code>{issue.path}:{issue.line}:{issue.column}</code> {t(issue.message)}</>;
        return onJump
          ? <button type="button" key={i} onClick={() => onJump(issue)}>{label}</button>
          : <div key={i}>{label}</div>;
      })}
      {truncated && <small>{t("Showing the first 16 issues.")}</small>}
      {onFix && diagnostics.length > 0 &&
        <Btn icon="ai" onClick={() => onFix(diagnostics)}>{t("Draft a fix request")}</Btn>}
    </section>
  );
}

export function ProjectChecks({ close, ...props }) {
  const { t } = useStudio();
  return (
    <Modal wide title={t("Check code")} close={close}>
      <Checks {...props} />
    </Modal>
  );
}

export function ReviewFiles({ run, project, projectPath, close, locked, apply, error }) {
  const { t } = useStudio();
  const paths = Object.keys(run.changes);
  const [selected, setSelected] = useState(paths);
  const pending = run.state === "approval";
  const current = pending && project.revision === run.revision;
  const subset = React.useMemo(() => Object.fromEntries(
    selected.map(name => [name, run.changes[name]]),
  ), [run, selected]);
  const candidate = React.useMemo(() => ({ ...project.files, ...subset }), [project.files, subset]);
  return (
    <Modal title={t("AI file changes")} wide close={close}>
      <p>{run.message}</p>
      {pending && !current && <Err error="Files changed since this proposal. Discard it and retry against the latest version." />}
      {current && (
        <>
          <Checks projectPath={projectPath} files={candidate} />
          <p className="review-note">{t("Unchecked files will be discarded. Check dependencies before applying.")}</p>
          <SchemaProposal changes={subset} previous={project.files} />
        </>
      )}
      {paths.map(name => (
        <div key={name} className="review-file">
          {current && <input type="checkbox" aria-label={t("Include file") + " " + name}
            checked={selected.includes(name)} onChange={e =>
              setSelected(e.target.checked ? [...selected, name] : selected.filter(n => n !== name))} />}
          <details open>
            <summary>{name}</summary>
            <ProposalDiff path={name} before={current ? project.files[name] : null} after={run.changes[name]} />
          </details>
        </div>
      ))}
      {current && (
        <div className="review-apply">
          <Err error={error} />
          <Btn onClick={close}>{t("Cancel")}</Btn>
          <Btn variant="primary" icon="check" disabled={locked || !selected.length}
            onClick={() => apply(selected)}>
            {t("Apply selected")} ({selected.length}/{paths.length})
          </Btn>
        </div>
      )}
    </Modal>
  );
}
