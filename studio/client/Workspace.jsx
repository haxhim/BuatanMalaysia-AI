import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, CloudCheck, Database, FileJson, Image as ImageIcon, ShoppingBag } from "lucide-react";
import {
  useStudio,
  Icon,
  Brand,
  LanguageSwitch,
  Btn,
  Tool,
  Busy,
  LoadError,
  Modal,
  Field,
  Form,
  Err,
  Empty,
  api,
  nav,
  modes,
  modeText,
} from "./ui";
import { Preview } from "./Preview";
import { VisualPreview } from "./VisualPreview";
import { useVisualDraft } from "./visual-draft";
import { AgentQuestion, AnswerHistory } from "./AgentQuestion";
import { ThinkingRobot } from "./ThinkingRobot";
import { CoachWelcome, ModeButtons, projectCoach } from "./ModuleBuilder";
import { ProjectSearch } from "./ProjectSearch";
import { CodingBar, InlinePrompt, ProjectChecks, ReviewFiles, workflows } from "./CodingTools";
import { CodeEditor } from "./CodeEditor";
import { validProjectPath, assetType } from "../shared/project-paths.js";
import { DeploymentPanel } from "./DeploymentPanel";
import { ProjectDatabase } from "./ProjectDatabase";
import { ManageUsage, planStatus } from "./ChatGPT";
import { ConnectionEditor, connectionName } from "./Connections";
import { McpAccess } from "./McpAccess";
import "./workspace-design.css";

// Only an exact, short insertion can be accepted from the editor with Tab.
// Long suggestions and all replacements still use the full review dialog.
function suggestionFor(run, source, path) {
  if (run?.workflow !== "complete" || run.state !== "approval" || run.target?.path !== path ||
      typeof source !== "string" || typeof run.changes[path] !== "string") return null;
  const { from } = run.target;
  const saved = source.replace(/\r\n?/g, "\n");
  const next = run.changes[path].replace(/\r\n?/g, "\n");
  const text = next.slice(from, from + next.length - saved.length);
  if (text.length > 600 || !text.trim() || text.split("\n").length > 8 ||
      next !== saved.slice(0, from) + text + saved.slice(from)) return null;
  return { from, text };
}

const starters = [
  ["Build a membership portal.", "users"],
  ["Create a product catalog.", "shop"],
  ["Help me understand this programming error.", "code"],
];

function SourceIcon({ path }) {
  const props = { size: 15, "aria-hidden": true, strokeWidth: 1.7 };
  if (assetType(path)?.startsWith("image/")) return <ImageIcon {...props} />;
  if (path.endsWith(".json")) return <FileJson {...props} />;
  return <Icon name={path.endsWith(".md") ? "text" : path.endsWith(".css") ? "braces" : "file"} size={15} />;
}

// Keep a file's full path as its accessible name, even inside a folder.
function ProjectFiles({ paths, current, select }) {
  const folders = new Map([["", []]]);
  for (const path of paths) {
    const folder = path.slice(0, path.lastIndexOf("/") + 1);
    if (!folders.has(folder)) folders.set(folder, []);
    folders.get(folder).push(path);
  }
  function row(path) {
    return (
      <button key={path} type="button" title={path} aria-label={path}
        aria-current={path === current ? "true" : undefined}
        className="source-file" onClick={() => select(path)}>
        <SourceIcon path={path} />
        <span>{path.split("/").at(-1)}</span>
      </button>
    );
  }
  return (
    <div className="source-tree">
      {folders.get("").map(row)}
      {[...folders].map(([folder, paths]) => folder && (
        <details open key={folder}>
          <summary title={folder}>
            <Icon name="right" size={13} />
            <Icon name="projects" size={15} />
            <span>{folder.slice(0, -1)}</span>
          </summary>
          <div>{paths.map(row)}</div>
        </details>
      ))}
    </div>
  );
}

export function Workspace({ id, standalone = false, showDeployment = false, initialRequest = null }) {
  const { t, data, lang, refresh, guard: guardRef } = useStudio(),
    path = "projects/" + id;
  const [p, setP] = useState(null),
    [files, setFiles] = useState({}),
    [runs, setRuns] = useState([]),
    [error, setError] = useState(""),
    [loadErr, setLoadErr] = useState("");
  const [view, setView] = useState("build"),
    [smallPane, setSmall] = useState("chat"),
    [rail, setRail] = useState(false),
    [ratio, setRatio] = useState(36),
    [mobile, setMobile] = useState(false),
    [reload, setReload] = useState(0);
  const [file, setFile] = useState("index.html"),
    [tabs, setTabs] = useState(["index.html"]),
    [modal, setModal] = useState(showDeployment ? "deploy" : ""),
    [changeRun, setChangeRun] = useState(null),
    [institutionModel, setModel] = useState(data.models[0] || ""),
    [selecting, setSelecting] = useState(false),
    [mode, setMode] = useState(initialRequest?.mode || "developer");
  const [prompt, setPrompt] = useState(initialRequest?.text || ""),
    [attachments, setAttachments] = useState([]),
    [sending, setSending] = useState(false),
    [saving, setSaving] = useState(false),
    [logs, setLogs] = useState([]),
    [output, setOutput] = useState(false);
  const [workflow, setWorkflow] = useState("build"),
    [inline, setInline] = useState(null),
    [jump, setJump] = useState(null),
    [applying, setApplying] = useState(false);
  const editorSearch = useRef(null),
    selectionRef = useRef(null),
    draftRef = useRef(null),
    fileInput = useRef(null),
    chatEnd = useRef(null),
    paneRef = useRef(null),
    savingRef = useRef(false),
    readSequence = useRef(0),
    actionLock = useRef(false),
    mounted = useRef(true);
  const dirty = !!p && JSON.stringify(p.files) !== JSON.stringify(files);
  const [visualPending, setVisualPending] = useState(false);
  const visualPendingRef = useRef(false);
  const trackVisual = useCallback((next) => {
    visualPendingRef.current = next;
    setVisualPending(next);
    if (!next) setError((message) => message === "Apply or discard the current visual edit before saving." ? "" : message);
  }, []);
  const visualJournal = useVisualDraft({
    id, files, setFiles, project: p, setProject: setP, saveLockRef: savingRef, lang,
  });
  function leaveVisual() {
    if (!visualPendingRef.current) return true;
    if (!window.confirm(t("Discard the unapplied visual edit?"))) return false;
    trackVisual(false);
    return true;
  }

  const lastLang = useRef(lang),
    draftDirty = useRef(dirty);
  useLayoutEffect(() => { draftDirty.current = dirty || visualPending; }, [dirty, visualPending]);
  useEffect(() => {
    if (lastLang.current === lang) return;
    lastLang.current = lang;
    if (!p?.sample || draftDirty.current) return;
    let live = true;
    api(path)
      .then((d) => {
        if (live && !draftDirty.current) {
          setP(d.project);
          setFiles(d.project.files);
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [lang, path, p?.sample]);
  const active =
    runs.findLast?.((r) =>
      ["queued", "running", "question", "approval"].includes(r.state),
    ) ||
    [...runs]
      .reverse()
      .find((r) => ["queued", "running", "question", "approval"].includes(r.state));
  const log = useCallback(
    (kind, text) =>
      setLogs((l) => [...l.slice(-99), { kind, text, time: Date.now() }]),
    [],
  );
  const read = useCallback(
    (replace = false) => {
      const sequence = ++readSequence.current;
      return api(path).then(result => {
        if (!mounted.current) return;
        // A slow progress poll must not restore a consumed or cancelled batch.
        if (sequence === readSequence.current) setRuns(result.runs);
        if (replace) {
          setP(result.project);
          setTabs(old => old.filter(name => Object.hasOwn(result.project.files, name)));
          setFiles(result.project.files);
          setMode((m) =>
            result.project.modes.includes(m) ? m : result.project.modes[0] || "",
          );
          setFile((f) =>
            Object.hasOwn(result.project.files, f)
              ? f
              : Object.keys(result.project.files)[0],
          );
        }
        setLoadErr("");
        return result;
      });
    },
    [path],
  );
  useEffect(() => {
    mounted.current = true;
    read(true).catch((e) => setLoadErr(e.message));
    return () => {
      mounted.current = false;
    };
  }, [read]);
  useEffect(() => {
    const waiting = active?.state === "question";
    if (!waiting && active?.state !== "running" && active?.state !== "queued") return;
    let checking = false;
    const sync = async () => {
      if (checking || (waiting && (document.hidden || actionLock.current))) return;
      checking = true;
      try {
        // Refresh runs only. A CLI response must never replace a local draft.
        await read();
      } catch (e) {
        setError(e.message);
      } finally {
        checking = false;
      }
    };
    const timer = setInterval(sync, waiting ? 5000 : 900);
    if (waiting) {
      window.addEventListener("focus", sync);
      document.addEventListener("visibilitychange", sync);
    }
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active?.id, active?.state, read]);
  useEffect(() => {
    guardRef.current = dirty || visualPending
      ? () => window.confirm(t("Leave with unsaved changes?"))
      : null;
    const listener = (e) => {
      if (dirty || visualPending) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", listener);
    return () => {
      guardRef.current = null;
      window.removeEventListener("beforeunload", listener);
    };
  }, [dirty, visualPending, guardRef, t]);
  useEffect(() => {
    if (runs.length && !modal && active?.state !== "question")
      chatEnd.current?.scrollIntoView({ block: "nearest" });
  }, [runs.length, active?.state, modal]);
  const revision = p?.revision;
  const save = useCallback(async () => {
    if (visualPendingRef.current) {
      setError("Apply or discard the current visual edit before saving.");
      return false;
    }
    if (!dirty) return savingRef.current ? false : revision;
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      const snapshot = files,
        result = await api(path, "PATCH", {
          files: snapshot,
          revision,
        });
      setP((old) => ({ ...old, files: snapshot, revision: result.revision, sample: 0 }));
      log("info", "Files saved");
      setError("");
      await refresh();
      return result.revision;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [dirty, files, revision, path, refresh, log]);
  useEffect(() => {
    const listener = (e) => {
      if (e.target.closest?.(".agent-question, dialog")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [save]);
  const take = async (fn) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  };
  const execute = async (rid) => {
    await api(path + "/runs/" + rid + "/execute", "POST");
    const updated = await read();
    await refresh();
    const finished = updated?.runs.find(run => run.id === rid);
    if (finished?.state === "question") setSmall("chat");
    if (finished && ["complete", "inline"].includes(finished.workflow)) {
      if (finished.state === "approval" &&
          (finished.workflow === "inline" || !suggestionFor(finished, files[file], file))) {
        setChangeRun(finished);
        setModal(open => open || "changes");
      } else if (finished.state === "failed") setError(finished.message);
    }
  };
  const questionAction = async (run, answers) => {
    if (actionLock.current || sending) return;
    actionLock.current = true;
    setSending(true);
    setError("");
    try {
      const result = await api(path + "/runs/" + run.id + (answers ? "/answer" : "/stop"),
        "POST", answers ? { questionId: run.questionId, answers } : {});
      await read();
      if (answers) await execute(result.id);
      else await refresh();
    } catch (e) {
      setError(e.message);
      await read().catch(() => {});
    } finally {
      actionLock.current = false;
      setSending(false);
    }
  };
  const completion = React.useMemo(() =>
    active?.revision === p?.revision && !dirty && !applying
      ? suggestionFor(active, files[file], file) : null,
    [active, p?.revision, dirty, applying, files, file]);
  const isGuest = data.user.role === "guest";
  const allowPersonal = data.personalAI && !p?.assignment;
  const connection =
    allowPersonal &&
    data.connections.find((c) => c.id === data.preferredConnection);
  const plan = connection?.kind === "chatgpt";
  useEffect(() => {
    if (!data.chatGPT || !allowPersonal || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("studio-ai-connections");
    channel.onmessage = (event) => {
      if (event.data === "connected") refresh().catch((e) => setError(e.message));
    };
    return () => channel.close();
  }, [data.chatGPT, allowPersonal, refresh]);
  const availableModels = connection
    ? [connection.model]
    : isGuest
      ? []
      : data.models;
  const model = availableModels.includes(institutionModel)
    ? institutionModel
    : availableModels[0] || "";
  const reason = !p?.modes.length
    ? "AI assistance is turned off for this assignment."
    : !data.enabled
      ? "AI access is paused by your administrator."
      : connection
        ? (plan ? planStatus(connection) : "")
        : isGuest
          ? data.chatGPT ? "Connect ChatGPT or a provider key to start." : "Connect your own API key to use the assistant without signing in."
          : !data.configured || !availableModels.length
            ? "Your institution needs an AI provider. Contact your administrator."
            : data.usage.used >= data.usage.limit
              ? "Your AI allowance is exhausted. Contact your administrator."
              : "";
  const blocked = !!reason || selecting;
  async function selectConnection(connectionId) {
    setSelecting(true);
    try {
      await api("connections/default", "PUT", {
        connectionId: connectionId || null,
      });
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSelecting(false);
    }
  }
  const send = async (text = prompt, attach = attachments, target = null, complete = false) => {
    if (!text.trim() || active || sending) return;
    setSending(true);
    try {
      const saved = await save();
      if (!saved) return;
      setError("");
      const result = await api(path + "/runs", "POST", {
        prompt: text,
        revision: saved,
        workflow: complete ? "complete" : target ? "inline" : mode === "developer" ? workflow : "build",
        target,
        attachments: attach,
        mode,
        model,
        connectionId: connection?.id || null,
      });
      if (target) setInline(null);
      else {
        setPrompt("");
        setAttachments([]);
      }
      await read();
      await execute(result.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };
  const runAction = (r, action, paths) =>
    take(async () => {
      const write = action === "approve" || action === "undo";
      if (write && (dirty || visualPendingRef.current || savingRef.current || visualJournal.uploading))
        throw Error("Save or revert your edits before applying a proposal.");
      if (write && applying) return;
      if (write) setApplying(true);
      try {
        await api(path + "/runs/" + r.id + "/" + action, "POST", paths ? { paths } : {});
        await read(write);
        if (action === "approve" && completion && r.workflow === "complete") {
          const end = completion.from + completion.text.length;
          setJump({ path: file, from: end, to: end });
        }
        await refresh();
        setModal("");
      } finally {
        if (write) setApplying(false);
      }
    });
  function startInline() {
    const target = selectionRef.current?.();
    if (!target || active || sending || mode !== "developer") return;
    if (target.to - target.from > 16000) {
      setError("Select up to 16,000 characters in one source file.");
      return;
    }
    setInline({ target, source: files[target.path] });
  }
  function requestCompletion() {
    const target = selectionRef.current?.();
    if (mode !== "developer" || !target || blocked || active || sending || saving) return;
    if (target.from !== target.to) {
      setError("Place the cursor without selecting text.");
      return;
    }
    setJump(target);
    send(t("Complete the code at the cursor."), [], target, true);
  }
  function jumpTo(match) {
    setModal("");
    selectFile(match.path);
    setJump(match);
  }
  function draftRequest(text) {
    if (prompt.trim() && !window.confirm(t("Replace your current draft instruction?"))) return;
    setModal("");
    setWorkflow("build");
    setPrompt(text.slice(0, 8000));
    setSmall("chat");
    requestAnimationFrame(() => draftRef.current?.focus());
  }
  if (inline && (view !== "code" || inline.target.path !== file || files[file] !== inline.source || mode !== "developer"))
    setInline(null);
  useEffect(() => {
    if (view !== "code" || modal || standalone || !p || applying || active?.state === "question") return;
    const shortcut = e => {
      if (e.isComposing || e.repeat) return;
      if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === "Backslash" &&
          e.target.closest(".cm-content") && mode === "developer") {
        e.preventDefault();
        requestCompletion();
        return;
      }
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "k" && !e.shiftKey && selectionRef.current && mode === "developer") {
        e.preventDefault();
        startInline();
      } else if ((key === "p" && !e.shiftKey) || (key === "f" && e.shiftKey)) {
        e.preventDefault();
        setModal(key === "p" ? "quick" : "search");
      }
    };
    window.addEventListener("keydown", shortcut, true);
    return () => window.removeEventListener("keydown", shortcut, true);
  });
  function selectFile(n) {
    if (!leaveVisual()) return;
    setFile(n);
    setTabs((old) => (old.includes(n) ? old : [...old, n]));
    setView("code");
    setSmall("code");
  }
  function switchView(v) {
    if (v !== view && !leaveVisual()) return;
    setView(v);
    setSmall(v === "build" ? "chat" : v);
  }
  function switchSmall(v) {
    if ((v === "code" || v === "database") && v !== view && !leaveVisual()) return;
    setSmall(v);
    setView(v === "code" || v === "database" ? v : "build");
  }
  function resize(e) {
    const target = e.currentTarget,
      rect = paneRef.current.getBoundingClientRect();
    target.setPointerCapture(e.pointerId);
    const move = (ev) =>
      setRatio(
        Math.max(
          25,
          Math.min(65, ((ev.clientX - rect.left) / rect.width) * 100),
        ),
      );
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  }
  if (loadErr)
    return (
      <LoadError
        error={loadErr}
        reload={() => read(true).catch((e) => setLoadErr(e.message))}
      />
    );
  if (!p) return <Busy />;
  if (standalone)
    return (
      <main className="standalone">
        <header>
          <Brand small />
          <strong>{p.name}</strong>
          <LanguageSwitch />
          <Btn icon="refresh" onClick={() => setReload((n) => n + 1)}>
            {t("Refresh")}
          </Btn>
        </header>
        <Preview projectId={p.id} files={files} refresh={reload} />
      </main>
    );
  const allowanceText = plan
    ? connectionName(connection)
    : connection
      ? connectionName(connection) + " · " + t("Personal API key")
      : isGuest
        ? t(data.chatGPT ? "AI connections" : "Personal API key")
        : Math.max(0, data.usage.limit - data.usage.used) +
          " " +
          t("requests left");
  const editorFiles = Object.keys(files),
    opened = tabs.filter((n) => Object.hasOwn(files, n));
  const fileForm = async (b) => {
    const name = b.name?.trim();
    if (
      modal !== "deletefile" &&
      (!validProjectPath(name) ||
        (assetType(name) &&
          (modal === "newfile" || assetType(name) !== assetType(file))))
    )
      throw Error(
        "Use a supported project path. Store SQL in database/, upload images with the preview pencil, or import media in a template ZIP.",
      );
    if (modal !== "deletefile" && Object.hasOwn(files, name))
      throw Error("A file with that name already exists.");
    const next = { ...files };
    if (modal === "newfile") {
      next[name] = "";
      selectFile(name);
    } else if (modal === "renamefile") {
      next[name] = next[file];
      delete next[file];
      setTabs((old) => old.map((f) => (f === file ? name : f)));
      setFile(name);
    } else {
      if (Object.keys(next).length === 1)
        throw Error("Keep at least one source file.");
      delete next[file];
      setFile(Object.keys(next)[0]);
      setTabs([Object.keys(next)[0]]);
    }
    setFiles(next);
    setModal("");
  };
  const coach = !p.assignment && projectCoach(p.files,lang);
  const chat = (
    <section className="chat-pane">
      <div className="workspace-panel-head">
        <span className="assistant-symbol">
          <Icon name="ai" size={17} />
        </span>
        <h2>{t("AI assistant")}</h2>
        <label className="ws-select ws-mode" title={t("Operating mode")}>
          <Icon name="layers" size={15} />
          <select
            aria-label={t("Operating mode")}
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            disabled={!p.modes.length}
          >
            {!p.modes.length && <option value="">{t("No AI assistance")}</option>}
            {p.modes.map((k) => <option key={k} value={k}>{t(modes[k])}</option>)}
          </select>
          <Icon name="down" size={14} />
        </label>
      </div>
      <div className="conversation">
        {!runs.length ? coach ? <CoachWelcome coach={coach} mode={mode} choose={text=>{setPrompt(text);draftRef.current?.focus()}}/> : (
          <div className="chat-welcome">
            <div className="welcome-buma" aria-hidden="true" />
            <h2>{t("What are we building?")}</h2>
            <p>
              {(p.sample ? t(p.description) : p.description) ||
                t("Describe your idea or choose a starting point.")}
            </p>
            <div className="prompts">
              {starters.map(([s, icon]) => (
                <button
                  key={s}
                  onClick={() => {
                    setPrompt(t(s));
                    draftRef.current?.focus();
                  }}
                >
                  <span className={"starter-icon " + icon}>
                    {icon === "shop" ? <ShoppingBag size={17} strokeWidth={1.7} aria-hidden="true" /> : <Icon name={icon} size={17} />}
                  </span>
                  <span>{t(s)}</span>
                  <Icon name="launch" size={16} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          runs.map((r) => (
            <article className="turn" key={r.id} data-state={r.state}>
              <div className="bubble">
                <small>{t("You")}{r.mode === "developer" && r.workflow !== "build" && " · " + t(workflows[r.workflow])}</small>
                <p>{r.prompt}</p>
                {r.attachments.length > 0 && (
                  <small>{r.attachments.join(", ")}</small>
                )}
              </div>
              <div className="reply">
                <b>
                  {r.state === "queued" || r.state === "running" ? <ThinkingRobot /> : <Icon name="ai" size={15} />}
                  BuatanMalaysia AI
                  {r.id === active?.id && r.mode !== mode && modes[r.mode] && (
                    <small>{t(modes[r.mode])}</small>
                  )}
                </b>
                <AnswerHistory items={r.clarifications} />
                {r.message && <p>{t(r.message)}</p>}
                {r.state === "failed" && r.message?.startsWith("ChatGPT usage limit reached.") && <ManageUsage />}
                <details open={["running", "queued"].includes(r.state)}>
                  <summary>
                    <Icon name="right" size={14} />
                    <span aria-live="polite">{t(r.events.at(-1) || r.state)}</span>
                  </summary>
                  <ul>
                    {r.events.map((ev, i) => (
                      <li key={i}>{t(ev)}</li>
                    ))}
                  </ul>
                  {r.tokens != null && (
                    <small>
                      {t("Provider-reported tokens")} ·{" "}
                      {r.tokens.toLocaleString(
                        lang === "ms" ? "ms-MY" : "en-GB",
                      )}
                    </small>
                  )}
                </details>
                {r.state === "question" && (
                  <AgentQuestion key={r.questionId} run={r} busy={sending}
                    blocked={r.revision !== p.revision
                      ? "The project or AI connection changed. Start a new instruction."
                      : dirty || visualPending || saving || visualJournal.uploading
                        ? "Resolve your unsaved edits before answering. Saving changes requires a new instruction."
                        : ""}
                    onAnswer={answers => questionAction(r, answers)}
                    onStop={() => questionAction(r)} />
                )}
                {Object.keys(r.changes).length > 0 && (
                  <button
                    className="text-btn"
                    onClick={() => {
                      setChangeRun(r);
                      setModal("changes");
                    }}
                  >
                    <Icon name="file" size={15} />
                    {t("Inspect file changes")} ({Object.keys(r.changes).length})
                  </button>
                )}
                {r.state === "completed" && r.workflow === "plan" && mode === "developer" && !active && (
                  <Btn icon="ai" onClick={() => draftRequest(t("Implement this plan and check the result.") + "\n\n" + r.message)}>
                    {t("Use this plan")}
                  </Btn>
                )}
                {!!r.canUndo && r.revision + 1 === p.revision && !active && (
                  <Btn disabled={dirty || saving || visualPending || applying} onClick={() => {
                    if (window.confirm(t("Undo this AI edit? This restores the previous source files only.")))
                      runAction(r, "undo");
                  }}>{t("Undo AI changes")}</Btn>
                )}
                {r.state === "approval" && (
                  <div className="actions">
                    <Btn
                      variant="primary"
                      icon="check"
                      onClick={() => runAction(r, "approve")}
                    >
                      {t("Apply changes")}
                    </Btn>
                    <Btn onClick={() => runAction(r, "discard")}>
                      {t("Discard")}
                    </Btn>
                  </div>
                )}
                {r.state === "failed" && !active && (
                  <Btn
                    icon="refresh"
                    onClick={() =>
                      take(async () => {
                        if (!(await save())) return;
                        setSending(true);
                        try {
                          const next = await api(
                            path + "/runs/" + r.id + "/retry",
                            "POST",
                          );
                          await read();
                          await execute(next.id);
                        } finally {
                          setSending(false);
                        }
                      })
                    }
                  >
                    {t("Retry instruction")}
                  </Btn>
                )}
                {r.state === "queued" && !sending && (
                  <Btn onClick={() => take(() => execute(r.id))}>
                    {t("Resume request")}
                  </Btn>
                )}
              </div>
            </article>
          ))
        )}
        <div ref={chatEnd} />
      </div>
      {active?.state !== "question" && <div className={"compose"+(coach?" mk-compose mx-"+coach.theme:"")}>
        {coach&&p.modes.includes("developer")&&p.modes.includes("learning")&&<ModeButtons mode={mode} setMode={setMode} disabled={sending||!!active}/>}
        <div className="prompt-box">
          {attachments.length > 0 && (
            <div className="ws-attachments">
              {attachments.map((a, i) => (
                <button
                  key={i}
                  className="pill"
                  aria-label={t("Remove") + " " + a.name}
                  onClick={() => setAttachments((old) => old.filter((_, n) => n !== i))}
                >
                  <Icon name="attach" size={13} />
                  <span>{a.name}</span>
                  <Icon name="close" size={12} />
                </button>
              ))}
            </div>
          )}
          {mode === "developer" && (
            <div className="workflow-options" role="group" aria-label={t("Coding action")}>
              {["build", "plan", "review"].map(key => (
                <button type="button" key={key} aria-pressed={workflow === key}
                  onClick={() => setWorkflow(key)}>
                  <Icon name={{ build: "ai", plan: "assignments", review: "code" }[key]} size={14} />
                  {t(workflows[key])}
                </button>
              ))}
            </div>
          )}
          <textarea
            aria-label={t("Project instruction")}
            ref={draftRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            maxLength={8000}
            placeholder={t(mode === "developer" && workflow === "plan" ? "What should the plan cover?"
              : mode === "developer" && workflow === "review" ? "What should I review?"
              : "Describe your next change…")}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !blocked)
                send();
            }}
          />
          <div className="compose-tools">
            <input
              ref={fileInput}
              hidden
              multiple
              type="file"
              accept=".txt,.md,.html,.css,.js,.json"
              onChange={(e) => {
                const selected = Array.from(e.target.files);
                e.target.value = "";
                take(async () => {
                  if (
                    selected.length + attachments.length > 3 ||
                    selected.some(
                      (f) =>
                        f.size > 16000 ||
                        !/\.(txt|md|html|js|css|json)$/i.test(f.name),
                    )
                  )
                    throw Error(
                      "Attach up to three text files under 16 KB each.",
                    );
                  const added = await Promise.all(
                    selected.map(async (f) => ({
                      name: f.name,
                      text: await f.text(),
                    })),
                  );
                  setAttachments([...attachments, ...added]);
                });
              }}
            />
            <Tool
              icon="attach"
              label={t("Attach files")}
              onClick={() => fileInput.current.click()}
            />
            {allowPersonal && (
              <McpAccess disabled={sending || !!active || attachments.length >= 3}
                onAttach={(file) => {
                  setAttachments((items) => [...items, file]);
                  requestAnimationFrame(() => draftRef.current?.focus());
                }} />
            )}
            <label className="ws-select ws-model" title={connection?.modelName || model || t("No model configured")}>
              <select
                aria-label={t("AI model")}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                disabled={!availableModels.length}
              >
                {!availableModels.length && <option value="">{t("No model configured")}</option>}
                {availableModels.map((k) => <option key={k} value={k}>{connection?.modelName || k}</option>)}
              </select>
              {!!availableModels.length && <Icon name="down" size={14} />}
            </label>
            {active && ["queued", "running"].includes(active.state) ? (
              <Btn icon="stop" onClick={() => runAction(active, "stop")}>
                {t("Stop")}
              </Btn>
            ) : (
              <button
                className="send"
                aria-label={t("Send instruction")}
                title={t("Send instruction")}
                disabled={blocked || !prompt.trim() || sending || !!active}
                onClick={() => send()}
              >
                <ArrowUp size={19} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        {plan && !reason && (
          <div className="plan-usage">
            <span>{t("Using ChatGPT plan")}</span>
            <ManageUsage />
          </div>
        )}
        {reason && (
          <div className="assist-note">
            <Icon name="info" size={14} />
            <span>
              {t(reason)}{" "}
              {plan && allowPersonal && data.enabled ? (
                <a href="#/connections" target="_blank" rel="noreferrer">{t("Manage connections")}</a>
              ) : allowPersonal && data.enabled ? (
                <>
                  {data.chatGPT && !data.connections.length && (
                    <><a href="#/connections" target="_blank" rel="noreferrer">{t("AI connections")}</a>{" · "}</>
                  )}
                  <button
                    className="text-btn"
                    onClick={() => setModal(data.connections.length ? "options" : "connect")}
                  >
                    {t(data.connections.length ? "Choose an AI connection" : "Use my own API key")}
                  </button>
                </>
              ) : data.user.role === "admin" && !data.configured ? (
                <a href="#/admin">{t("Configure provider")}</a>
              ) : null}
            </span>
          </div>
        )}
        {!reason && !plan && (
          <div className="remaining">
            <Icon name="zap" size={13} />
            {allowanceText}
          </div>
        )}
      </div>}
    </section>
  );
  const saveState = t(saving ? "Saving…" : visualPending ? "Unapplied visual edit" : dirty ? "Unsaved changes" : "Saved");
  return (
    <div className={"builder small-" + smallPane} inert={applying || undefined} aria-busy={applying}>
      <header className="builder-top">
        <div className="project-identity">
          <a
            className="builder-brand"
            aria-label={t("Back to dashboard")}
            href="#/dashboard"
          >
            <Brand small />
          </a>
          <Icon name="right" className="ws-crumb" size={14} />
          <strong className="project-title" title={p.name}>{p.name}</strong>
          <span className={"save-state " + (dirty || visualPending ? "pending" : "")} role="status" title={saveState}>
            {saving || dirty || visualPending
              ? <Icon name={saving ? "loading" : "edit"} size={14} />
              : <CloudCheck size={16} strokeWidth={1.7} aria-hidden="true" />}
            <span className="save-state-label">{saveState}</span>
          </span>
        </div>
        <div className="segments view-switch">
          {["build", "code"].map((v) => (
            <button
              key={v}
              aria-pressed={v === view}
              className={v === view ? "on" : ""}
              onClick={() => switchView(v)}
            >
              <Icon name={v === "build" ? "blocks" : "code"} size={15} />
              {t(v === "build" ? "Build" : "Code")}
            </button>
          ))}
        </div>
        <div className="builder-actions">
          <LanguageSwitch />
          <Tool
            icon="sliders"
            label={t("Model and mode")}
            onClick={() => setModal("options")}
          />
          <Btn
            icon="download"
            aria-label={t("Export")}
            onClick={() =>
              take(async () => {
                if (await save()) {
                  const a = document.createElement("a");
                  a.href = "/api/" + path + "/export?lang=" + lang;
                  a.download = "";
                  a.click();
                }
              })
            }
          >
            <span className="export-label">{t("Export")}</span>
          </Btn>
          {!p.assignment && (
            <Btn
              icon="launch"
              variant="primary"
              title={t("Deploy")}
              onClick={() => setModal("deploy")}
            >
              <span className="deploy-label">{t("Deploy")}</span>
            </Btn>
          )}
          <button
            className="avatar"
            aria-label={t("Account settings")}
            onClick={() => nav("settings")}
          >
            {data.user.name[0]}
          </button>
        </div>
      </header>
      <div className="mobile-tabs">
        {["chat", "preview", "code", "database"].map((v) => (
          <button
            aria-pressed={v === smallPane}
            className={v === smallPane ? "active" : ""}
            key={v}
            onClick={() => switchSmall(v)}
          >
            {v === "database" ? <Database size={16} strokeWidth={1.7} aria-hidden="true" /> : <Icon name={v} size={16} />}
            {t(
              {
                chat: "Chat",
                preview: "Preview",
                code: "Code",
                database: "Database",
              }[v],
            )}
          </button>
        ))}
      </div>
      {error && (
        <div className="workspace-error">
          <Err error={error} />
          <Tool
            icon="close"
            label={t("Dismiss")}
            onClick={() => setError("")}
          />
        </div>
      )}
      <div className="work-body">
        <aside className={"file-rail " + (rail ? "expanded" : "")}>
          <div className="rail-tools">
            <Tool
              icon="sidebar"
              label={t("Project navigation")}
              title={t("Toggle project navigation")}
              aria-expanded={rail}
              onClick={() => setRail(!rail)}
            />
            <Tool
              icon="projects"
              label={t("Project files")}
              aria-pressed={view === "code"}
              onClick={() => {
                setRail(true);
                switchView("code");
              }}
            />
            <button
              type="button"
              className="tool db-rail-button"
              aria-label={t("Database")}
              title={t("Database")}
              aria-pressed={view === "database"}
              onClick={() => switchView("database")}
            >
              <Database size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
            <Tool
              icon="activity"
              label={t("AI changes")}
              onClick={() => setModal("history")}
            />
            <Tool
              icon="sliders"
              label={t("Model and mode")}
              onClick={() => setModal("options")}
            />
          </div>
          {rail && (
            <div className="file-list">
              <button
                type="button"
                className={
                  "db-file-entry" + (view === "database" ? " active" : "")
                }
                onClick={() => switchView("database")}
                aria-pressed={view === "database"}
              >
                <Database size={15} strokeWidth={1.7} aria-hidden="true" />
                {t("Project database")}
              </button>
              <div className="file-list-title">
                <strong>{t("Project files")}</strong>
                <Tool
                  icon="newfile"
                  label={t("Create file")}
                  onClick={() => setModal("newfile")}
                />
              </div>
              <ProjectFiles paths={editorFiles} current={file} select={selectFile} />
            </div>
          )}
        </aside>
        {view === "database" ? (
          <ProjectDatabase key={p.id} project={p} />
        ) : (
          <div
            className="split-panes"
            ref={paneRef}
            style={{ "--chat-width": ratio + "%" }}
          >
            {chat}
            <div
              className="split-handle"
              role="separator"
              aria-label={t("Resize chat and preview")}
              aria-orientation="vertical"
              aria-valuenow={ratio}
              aria-valuemin={25}
              aria-valuemax={65}
              tabIndex={0}
              onPointerDown={resize}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  setRatio((n) =>
                    Math.max(
                      25,
                      Math.min(65, n + (e.key === "ArrowRight" ? 2 : -2)),
                    ),
                  );
                }
              }}
            />
            <div className="work-right">
              {view === "build" ? (
                <VisualPreview
                  key={p.id}
                  projectId={p.id}
                  files={files}
                  refresh={reload}
                  mobile={mobile}
                  onMobile={setMobile}
                  onRefresh={() => setReload((n) => n + 1)}
                  onLog={log}
                  dirty={dirty}
                  saving={saving}
                  onSave={save}
                  journal={visualJournal}
                  onPendingChange={trackVisual}
                />
              ) : (
                <>
                  <div className="workspace-panel-head">
                    <Icon name="code" />
                    <h2>{t("Code editor")}</h2>
                    <div className="preview-tools">
                      <Tool
                        icon="projects"
                        label={t("Manage files")}
                        onClick={() => setModal("files")}
                      />
                      <Tool
                        icon="search"
                        label={t("Search file")}
                        onClick={() => editorSearch.current?.()}
                      />
                      <Tool
                        icon="activity"
                        label={t("AI changes")}
                        onClick={() => setModal("history")}
                      />
                      <Btn
                        icon="save"
                        onClick={save}
                        disabled={!dirty || saving || visualJournal.uploading}
                      >
                        {t("Save")}
                      </Btn>
                    </div>
                  </div>
                  <CodingBar onSearch={value => setModal(value === "file" ? "quick" : "search")}
                    onCheck={() => setModal("checks")} onEdit={startInline}
                    canEdit={mode === "developer" && !assetType(file)}
                    onComplete={blocked ? null : requestCompletion}
                    busy={!!active || sending || saving} />
                  <div className="file-tabs">
                    {[...new Set([...opened, file])].map((n) => (
                      <div key={n} className={file === n ? "selected" : ""}>
                        <button onClick={() => setFile(n)} title={n} aria-pressed={file === n}>
                          <SourceIcon path={n} />
                          {n}
                        </button>
                        {opened.length > 1 && (
                          <button
                            aria-label={t("Close file") + " " + n}
                            onClick={() => {
                              const left = opened.filter((e) => e !== n);
                              setTabs(left);
                              if (file === n) setFile(left[0]);
                            }}
                          >
                            <Icon name="close" size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                    <Tool
                      icon="plus"
                      label={t("Create file")}
                      onClick={() => setModal("newfile")}
                    />
                  </div>
                  {inline && inline.target.path === file && inline.source === files[file] && mode === "developer" && (
                    <InlinePrompt target={inline.target} reason={reason} disabled={blocked || sending || !!active || saving}
                      close={() => { setJump(inline.target); setInline(null); }}
                      submit={text => send(text, [], inline.target)} />
                  )}
                  {completion && (
                    <div className="completion-strip">
                      <span>{t("Code suggestion")}</span>
                      <button onClick={() => runAction(active, "approve")}>{t("Accept")} <kbd>Tab</kbd></button>
                      <button onClick={() => runAction(active, "discard")}>{t("Discard")} <kbd>Esc</kbd></button>
                    </div>
                  )}
                  {assetType(file) ? (
                    <div className="source-asset">
                      {assetType(file).startsWith("image/") && (
                        <div
                          role="img"
                          aria-label={file}
                          className="source-asset-preview"
                          style={{ backgroundImage: "url(" + JSON.stringify("/api/projects/" + p.id + "/media?file=" + encodeURIComponent(file)) + ")" }}
                        />
                      )}
                      <a
                        className="link-btn"
                        download={file.split("/").at(-1)}
                        href={
                          "/api/projects/" +
                          p.id +
                          "/media?file=" +
                          encodeURIComponent(file)
                        }
                      >
                        <Icon name="download" size={16} /> {file}
                      </a>
                    </div>
                  ) : (
                    <CodeEditor
                      file={file}
                      value={files[file] || ""}
                      onChange={(v) =>
                        setFiles((old) =>
                          old[file] === v ? old : { ...old, [file]: v },
                        )
                      }
                      searchRef={editorSearch}
                      selectionRef={selectionRef}
                      jump={jump}
                      onJumped={setJump}
                      completion={completion}
                      onComplete={accept => runAction(active, accept ? "approve" : "discard")}
                    />
                  )}
                </>
              )}
              <div className="output">
                <button
                  onClick={() => setOutput(!output)}
                  aria-expanded={output}
                >
                  <Icon name="terminal" size={15} />
                  {t("Console and build output")}
                  <Icon name="down" size={14} />
                </button>
                {output && (
                  <pre>
                    {[
                      ...runs.flatMap((r) => r.events.map((ev) => t(ev))),
                      ...logs.map((l) => l.kind + "  " + t(l.text)),
                    ]
                      .slice(-100)
                      .join("\n") || t("Preview and save events appear here.")}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      {modal === "deploy" && (
        <DeploymentPanel
          project={{ ...p, files }}
          dirty={dirty}
          editing={visualPending || visualJournal.uploading || saving || applying}
          save={save}
          close={() => {
            setModal("");
            if (showDeployment) nav("project/" + id);
          }}
          openFile={(name) => {
            setModal("");
            if (showDeployment) nav("project/" + id);
            selectFile(name);
          }}
        />
      )}
      {modal === "connect" && (
        <ConnectionEditor
          initialKind={coach?"buma":"openai"}
          close={() => setModal("")}
          onSaved={() => setModal("")}
        />
      )}
      {modal === "options" && (
        <Modal title={t("Model and mode")} close={() => setModal("")}>
          <div className="form">
            {allowPersonal && (
              <>
                <Field label={t("AI connection")}>
                  <select
                    value={connection?.id || ""}
                    disabled={selecting || !data.connections.length}
                    onChange={(e) => selectConnection(e.target.value)}
                  >
                    {(!isGuest || !connection) && (
                      <option value="" disabled={isGuest}>
                        {t(
                          isGuest
                            ? "Choose an AI connection"
                            : "Institution connection",
                        )}
                      </option>
                    )}
                    {data.connections.map((c) => (
                      <option key={c.id} value={c.id} disabled={c.kind === "chatgpt" && !!planStatus(c)}>
                        {connectionName(c)} · {c.modelName || c.model}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="actions">
                  <Btn icon="plus" onClick={() => setModal("connect")}>
                    {t("Use my own API key")}
                  </Btn>
                  {data.chatGPT && (
                    <a href="#/connections" className="link-btn" target="_blank" rel="noreferrer">
                      {t("AI connections")}
                    </a>
                  )}
                </div>
              </>
            )}
            <Field label={t("Operating mode")}>
              <select
                value={mode}
                disabled={!p.modes.length}
                onChange={(e) => setMode(e.target.value)}
              >
                {!p.modes.length && (
                  <option value="">{t("No AI assistance")}</option>
                )}
                {p.modes.map((m) => (
                  <option value={m} key={m}>
                    {t(modes[m])}
                  </option>
                ))}
              </select>
            </Field>
            <p>{t(modeText[mode] || modeText.none)}</p>
            <Field label={t("AI model")}>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                disabled={!availableModels.length}
              >
                {!availableModels.length && (
                  <option value="">{t("No model configured")}</option>
                )}
                {availableModels.map((m) => (
                  <option key={m} value={m}>{connection?.modelName || m}</option>
                ))}
              </select>
            </Field>
            <p>{allowanceText}</p>
            {plan && <ManageUsage />}
            {p.assignment && (
              <a href={"#/assignment/" + p.assignment}>
                {t("View assignment policy")}
              </a>
            )}
          </div>
        </Modal>
      )}
      {modal === "files" && (
        <Modal title={t("Project files")} close={() => setModal("")}>
          <div className="action-list">
            {editorFiles.map((n) => (
              <button
                key={n}
                onClick={() => {
                  selectFile(n);
                  setModal("");
                }}
              >
                <Icon name="file" />
                {n}
              </button>
            ))}
          </div>
          <div className="actions">
            <Btn icon="plus" onClick={() => setModal("newfile")}>
              {t("Create file")}
            </Btn>
            <Btn icon="edit" onClick={() => setModal("renamefile")}>
              {t("Rename file")}
            </Btn>
            <Btn icon="delete" onClick={() => setModal("deletefile")}>
              {t("Delete file")}
            </Btn>
          </div>
        </Modal>
      )}
      {["newfile", "renamefile", "deletefile"].includes(modal) && (
        <Modal
          title={t(
            {
              newfile: "Create file",
              renamefile: "Rename file",
              deletefile: "Delete file?",
            }[modal],
          )}
          close={() => setModal("")}
        >
          <Form
            label={modal === "deletefile" ? "Delete file" : "Apply"}
            onSubmit={fileForm}
          >
            {modal === "deletefile" ? (
              <p>
                {t("Remove this file from the project?")} <b>{file}</b>
              </p>
            ) : (
              <Field label={t("Filename")}>
                <input
                  name="name"
                  defaultValue={modal === "renamefile" ? file : ""}
                  required
                  placeholder="styles.css"
                />
              </Field>
            )}
          </Form>
        </Modal>
      )}
      {modal === "history" && (
        <Modal title={t("AI changes")} close={() => setModal("")}>
          {runs
            .filter((r) => Object.keys(r.changes).length)
            .map((r) => (
              <button
                className="data-row"
                key={r.id}
                onClick={() => {
                  setChangeRun(r);
                  setModal("changes");
                }}
              >
                <Icon name="code" />
                {r.message}
              </button>
            ))}
          {!runs.some((r) => Object.keys(r.changes).length) && (
            <Empty
              title={t("No proposed changes yet")}
              detail={t("File proposals from the assistant will appear here.")}
            />
          )}
        </Modal>
      )}
      {(modal === "quick" || modal === "search") && (
        <ProjectSearch initialMode={modal === "quick" ? "file" : "text"} files={files}
          close={() => setModal("")} onJump={jumpTo} />
      )}
      {modal === "checks" && (
        <ProjectChecks projectPath={path} files={files} close={() => setModal("")} onJump={jumpTo}
          onFix={mode === "developer" && !active ? issues => draftRequest(
            t("Fix these findings and recheck the affected files.") + "\n" +
            issues.map(item => item.path + ":" + item.line + ":" + item.column + " " + t(item.message)).join("\n")
          ) : null} />
      )}
      {modal === "changes" && changeRun && (
        <ReviewFiles run={changeRun} project={p} projectPath={path} close={() => setModal("")}
          apply={paths => runAction(changeRun, "approve", paths)} locked={applying || saving} error={error} />
      )}
    </div>
  );
}
