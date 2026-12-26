import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FolderOpen,
  History,
  Inbox,
  Plus,
  Sparkles,
  Workflow,
  Pencil,
  Pause,
  Power,
  X,
  Play,
  Save,
  Check,
  CircleAlert,
  ListTree,
} from "lucide-react";
import { api, Btn, Busy, Err, Modal, useStudio } from "../ui";
import {
  fields,
  starters,
  arrange,
  insert,
  wire,
  removeStep,
  triggerOf,
  isAI,
  issue,
  detailFor,
  nameOf,
  triggers,
} from "./flow";
import { Canvas, IconButton, Mark } from "./Canvas";
import { Panels, Provider } from "./Panels";
import { HistoryPanel, Library, RunDetails } from "./History";
import { DockerPreset } from "./DockerPreset";
import "./automation.css";

function useRecords() {
  const [records, setRecords] = useState(null),
    [problem, fail] = useState("");
  const seq = useRef(0);
  const reload = useCallback(() => {
    const ticket = ++seq.current;
    return api("automation")
      .then((r) => {
        if (ticket === seq.current) {
          setRecords(r);
          fail("");
        }
      })
      .catch((e) => {
        if (ticket === seq.current) fail(e.message);
      });
  }, []);
  useEffect(() => {
    reload();
    const focus = () => {
      if (!document.hidden) reload();
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [reload]);
  // Manual runs refresh on completion. Only background work needs a poll.
  const watching =
    records?.workflows.some((f) => f.enabled) || records?.runs.some((r) => r.status === "running");
  useEffect(() => {
    if (!watching) return;
    const timer = setInterval(() => {
      if (!document.hidden) reload();
    }, 15000);
    return () => clearInterval(timer);
  }, [watching, reload]);
  return { records, reload, problem };
}

function useDraft(initial) {
  const [saved, setSaved] = useState(initial.id ? initial : null);
  const [value, set] = useState(fields(initial));
  const [fresh, setFresh] = useState(false);
  const [base, setBase] = useState(fields(initial));
  const [past, savePast] = useState([]),
    [future, saveFuture] = useState([]);
  const [fitKey, fit] = useState(0);
  const lastTyping = useRef(0);
  const reset = (flow, created = false) => {
    setFresh(created);
    setSaved(flow.id ? flow : null);
    setBase(fields(flow));
    set(fields(flow));
    savePast([]);
    saveFuture([]);
    fit((k) => k + 1);
    lastTyping.current = 0;
  };
  function edit(next, typing = false) {
    if (next === value) return;
    if (!typing || Date.now() - lastTyping.current > 700) savePast((p) => [...p.slice(-39), value]);
    lastTyping.current = typing ? Date.now() : 0;
    saveFuture([]);
    set(next);
  }
  function accept(flow, preserve = false) {
    setSaved(flow);
    setBase(fields(flow));
    if (!preserve) set(fields(flow));
  }
  return {
    value,
    saved,
    fresh,
    edit,
    reset,
    accept,
    fitKey,
    fit: () => fit((k) => k + 1),
    dirty: JSON.stringify(value) !== JSON.stringify(base),
    undo: past.length
      ? () => {
          saveFuture([value, ...future]);
          set(past.at(-1));
          savePast(past.slice(0, -1));
          lastTyping.current = 0;
        }
      : null,
    redo: future.length
      ? () => {
          savePast([...past, value]);
          set(future[0]);
          saveFuture(future.slice(1));
          lastTyping.current = 0;
        }
      : null,
  };
}

export function Automation() {
  const { t } = useStudio();
  const state = useRecords();
  if (!state.records)
    return state.problem ? (
      <div className="ba-load">
        <Err error={state.problem} />
        <Btn icon="refresh" onClick={state.reload}>
          {t("Retry")}
        </Btn>
      </div>
    ) : (
      <Busy />
    );
  return <Editor {...state} />;
}

function Editor({ records, reload, problem }) {
  const { data, t, notify, guard: guardRef, refresh } = useStudio();
  const recipes = starters(t);
  const draft = useDraft(records.workflows[0] || recipes[0].flow);
  const { saved, dirty, value, edit } = draft;
  const [input, setInput] = useState(saved ? "" : recipes[0].input);
  const [view, setView] = useState("canvas"),
    [panel, setPanel] = useState("steps"),
    [sheet, showSheet] = useState(false);
  const [selection, setSelection] = useState(null),
    [source, setSource] = useState(null);
  const [busy, setBusy] = useState(""),
    [error, fail] = useState("");
  const [modal, open] = useState(""),
    [remove, setRemove] = useState(null),
    [name, setName] = useState("");
  const [editing, setEditing] = useState(!!saved),
    [prompt, setPrompt] = useState(""),
    [proposal, propose] = useState(null);
  const [details, show] = useState(null);
  const lock = useRef(false);
  const conn =
    data.personalAI &&
    data.connections.find(
      (c) =>
        c.id === data.preferredConnection &&
        c.model &&
        c.status !== "unreadable" &&
        (c.kind !== "chatgpt" || c.status === "linked"),
    );
  const binding = conn ? { connectionId: conn.id, connectionRevision: conn.revision } : {};
  const active = saved && records.workflows.find((f) => f.id === saved.id);
  const stale = saved && active?.revision !== saved.revision;
  const enabled = !!saved?.enabled && !stale;
  const pending = dirty || !!proposal || (!saved && !!draft.fresh);
  const shouldSave = !saved || dirty;
  const flow = proposal || value;
  const node = flow.nodes.find((n) => n.id === selection);
  const trigger = triggerOf(flow);
  const needsAI = isAI(flow);
  const run =
    !dirty &&
    !proposal &&
    saved &&
    records.runs.find((r) => r.workflow === saved.id && r.revision === saved.revision);
  const guardText = t("Leave this workflow and discard unsaved changes?");
  useEffect(() => {
    guardRef.current = pending ? () => window.confirm(guardText) : null;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    if (pending) window.addEventListener("beforeunload", warn);
    return () => {
      guardRef.current = null;
      window.removeEventListener("beforeunload", warn);
    };
  }, [guardRef, pending, guardText]);

  useEffect(() => {
    const sync = () => refresh().catch((e) => fail(e.message));
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, [refresh]);

  useEffect(() => {
    const compact = window.matchMedia("(max-width: 1110px)");
    const hide = () => showSheet(false);
    compact.addEventListener("change", hide);
    return () => compact.removeEventListener("change", hide);
  }, []);
  function dismiss() {
    if (!lock.current) {
      open("");
      fail("");
    }
  }
  function dialog(key) {
    fail("");
    open(key);
  }
  function select(id) {
    setSource(null);
    setSelection(id);
    setPanel(id ? "edit" : "steps");
    showSheet(!!id);
  }
  function tools(mode, port = null) {
    select(null);
    setSource(port);
    setPanel(mode);
    showSheet(true);
    fail("");
  }
  function load(item, force = false) {
    if (!force && pending && !window.confirm(guardText)) return;
    draft.reset(item.flow, !!item.fresh);
    setInput(item.input || "");
    setPrompt("");
    setEditing(!!item.flow.id);
    select(null);
    propose(null);
    setView("canvas");
    open("");
    show(null);
    fail("");
  }
  function change(next, fit = false) {
    edit(next);
    fail("");
    if (fit) draft.fit();
  }
  function replace(n, typing) {
    edit({ ...value, nodes: value.nodes.map((old) => (old.id === n.id ? n : old)) }, typing);
  }
  function add(type, position, edge) {
    if (value.nodes.length >= 20 && !triggers.includes(type)) {
      notify(t("A workflow can have up to 20 steps."));
      return;
    }
    const { flow: next, id } = insert(
      value,
      type,
      t,
      "n" + crypto.getRandomValues(new Uint32Array(2)).join("_"),
      position,
      edge || source,
    );
    change(next, !position);
    select(id);
  }
  function connect(from, port, to) {
    const next = wire(value, from, port, to);
    if (next === value) {
      notify(t("Choose a different step. Loops are not supported."));
      return;
    }
    change(next);
    setSource(null);
  }
  function history(action) {
    return action
      ? () => {
          action();
          select(null);
          draft.fit();
          fail("");
        }
      : null;
  }
  async function perform(key, fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(key);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
      if (e.status === 409) await reload();
    } finally {
      setBusy("");
      lock.current = false;
    }
  }
  async function persist() {
    if (!shouldSave) return saved;
    const updated = await api("automation" + (saved ? "/" + saved.id : ""), saved ? "PATCH" : "POST", {
      ...value,
      name: value.name.trim(),
      revision: saved?.revision,
    });
    draft.accept(updated);
    return updated;
  }
  const save = () =>
    perform("save", async () => {
      await persist();
      open("");
      await reload();
      notify(t("Workflow saved"));
    });
  const runNow = () =>
    perform("run", async () => {
      const current = await persist();
      try {
        const result = await api("automation/" + current.id + "/run", "POST", {
          revision: current.revision,
          input,
          ...(needsAI ? binding : {}),
        });
        open("");
        select(null);
        show(result);
      } finally {
        await reload();
      }
    });
  const toggle = () =>
    perform("toggle", async () => {
      const current = enabled ? saved : await persist();
      try {
        const updated = await api("automation/" + current.id + "/toggle", "POST", {
          revision: current.revision,
          enabled: !enabled,
          ...(!enabled && needsAI ? binding : {}),
        });
        draft.accept(updated, enabled && dirty);
        open("");
        notify(t(updated.enabled ? "Workflow activated" : "Workflow paused"));
      } finally {
        await reload();
      }
    });
  const design = () =>
    perform("design", async () => {
      const candidate = await api("automation/design", "POST", {
        prompt: prompt.trim(),
        ...(editing ? { workflow: value } : {}),
        ...binding,
      });
      propose(arrange(fields(candidate)));
      select(null);
      draft.fit();
    });
  const applyProposal = () => {
    if (editing) {
      change(proposal, true);
      propose(null);
      setPrompt("");
      select(null);
    } else {
      if (dirty && !window.confirm(guardText)) return;
      load({ flow: proposal, fresh: true }, true);
    }
    notify(t("Review the steps, then save or run your draft."));
  };
  function switchView(key) {
    setView(key);
    select(null);
    fail("");
    if (key !== "canvas") reload();
  }
  const dropFlow = () =>
    perform("delete", async () => {
      await api("automation/" + remove.id, "DELETE", { revision: remove.revision });
      if (saved?.id === remove.id)
        load({ flow: records.workflows.find((f) => f.id !== remove.id) || recipes[0].flow }, true);
      open("");
      setRemove(null);
      await reload();
    });
  const providerError = needsAI && !conn ? "Choose a default AI connection first." : "";
  const blocking =
    modal === "run" || modal === "toggle"
      ? issue(value, data.projects, modal === "toggle") ||
        providerError ||
        (modal === "toggle" &&
          (!records.automatic
            ? "Open the local Studio to enable automatic runs."
            : needsAI && conn?.kind === "chatgpt"
              ? "Use Run now with ChatGPT or choose an API connection for automatic runs."
              : ""))
      : "";
  const locked = !!busy || !!proposal;
  const onCanvas = view === "canvas";
  const showError = error && !(panel === "ai" && onCanvas) && !modal;
  return (
    <section className="ba" aria-label={t("Buma Automation")}>
      <header className="ba-toolbar">
        <div className="ba-identity">
          <IconButton
            icon={FolderOpen}
            label={t("My workflows")}
            disabled={locked}
            onClick={() => dialog("library")}
          />
          <div>
            <button
              onClick={() => {
                setName(flow.name);
                dialog("name");
              }}
              disabled={locked}
              title={t("Rename workflow")}
              aria-label={t("Rename workflow")}
            >
              <b>{flow.name}</b>
              <Pencil size={13} />
            </button>
            <small className={enabled ? "ba-active" : ""}>
              <i />
              {t(
                proposal
                  ? "AI preview"
                  : dirty
                    ? "Unsaved changes"
                    : enabled
                      ? "Active"
                      : !saved
                        ? "Draft"
                        : trigger.type === "manual"
                          ? "Saved"
                          : "Paused",
              )}{" "}
              · {flow.nodes.length} {t("steps")}
            </small>
          </div>
        </div>
        <div className="ba-views" role="group" aria-label={t("Automation views")}>
          {[
            [Workflow, "canvas", "Canvas"],
            [History, "history", "Runs"],
            [Inbox, "inbox", "Inbox"],
          ].map(([Icon, key, label]) => (
            <button
              key={key}
              aria-pressed={view === key}
              disabled={locked}
              onClick={() => switchView(key)}
            >
              <Icon size={15} />
              {t(label)}
            </button>
          ))}
        </div>
        <div className="ba-tools">
          <IconButton
            icon={Plus}
            label={t("New workflow")}
            disabled={locked}
            onClick={() => load(recipes.at(-1))}
          />
          {onCanvas && !proposal && (
            <>
              {(trigger.type !== "manual" || enabled) && (
                <button
                  className={"ba-button ba-activate" + (enabled ? " enabled" : "")}
                  disabled={locked || !!stale}
                  onClick={() => (enabled ? toggle() : dialog("toggle"))}
                  aria-label={t(enabled ? "Pause" : "Activate")}
                  title={t(enabled ? "Pause" : "Activate")}
                >
                  {enabled ? <Pause size={15} /> : <Power size={15} />}
                  <span>{t(enabled ? "Pause" : "Activate")}</span>
                </button>
              )}
              <button
                className="ba-button"
                title={t("Save workflow")}
                aria-label={t("Save workflow")}
                disabled={locked || !shouldSave || !!stale}
                onClick={() => (enabled && dirty ? dialog("save") : save())}
              >
                <Save size={16} />
                <span>{t(busy === "save" ? "Saving…" : "Save")}</span>
              </button>
              <button
                className="ba-button ba-play"
                disabled={locked || !!stale}
                onClick={() => dialog("run")}
              >
                <Play fill="currentColor" size={14} />
                {t("Run")}
              </button>
            </>
          )}
        </div>
      </header>
      {stale && !busy && (
        <div className="ba-warning">
          <CircleAlert size={16} />
          {t("This workflow changed. Reload before continuing.")}
          <button onClick={() => (active ? load({ flow: active }) : load(recipes.at(-1)))}>
            {t("Reload")}
          </button>
          <button onClick={() => load({ flow: value, input, fresh: true }, true)}>
            {t("Keep as a copy")}
          </button>
        </div>
      )}
      {problem && <Err error={problem} />}
      {showError && <Err error={error} />}
      {!onCanvas ? (
        <HistoryPanel
          records={records}
          inbox={view === "inbox"}
          open={show}
          reload={reload}
          back={() => switchView("canvas")}
        />
      ) : (
        <>
          {proposal && (
            <div className="ba-review">
              <div>
                <Sparkles size={16} />
                <b>{t("AI preview")}</b>
                <small>{t("Nothing has been saved or started.")}</small>
              </div>
              <button
                className="ba-button"
                onClick={() => {
                  propose(null);
                  draft.fit();
                  tools("ai");
                }}
              >
                {t("Discard")}
              </button>
              <button className="ba-button ba-use" onClick={applyProposal}>
                <Check size={15} />
                {t("Use draft")}
              </button>
            </div>
          )}
          <div className={"ba-body" + (sheet ? " ba-show" : "")}>
            <Canvas
              key={draft.fitKey}
              flow={flow}
              locked={locked}
              steps={run?.steps}
              selected={selection}
              select={select}
              source={source}
              setSource={(v) => {
                setSource(v);
                setSelection(null);
                setPanel("steps");
              }}
              move={(id, xy) =>
                change({ ...value, nodes: value.nodes.map((n) => (n.id === id ? { ...n, ...xy } : n)) })
              }
              connect={connect}
              insert={add}
              templates={() => dialog("templates")}
              docker={() => dialog("docker")}
              arrange={() => change(arrange(value), true)}
              undo={history(draft.undo)}
              redo={history(draft.redo)}
              mobileControls={
                !proposal ? (
                  <div className="ba-mobile ba-float">
                    <IconButton
                      icon={Plus}
                      label={t("Add a step")}
                      onClick={() => tools("steps", source)}
                      disabled={locked}
                    />
                    <IconButton
                      icon={Sparkles}
                      label={t("Build with AI")}
                      onClick={() => tools("ai")}
                      disabled={locked}
                    />
                  </div>
                ) : (
                  <button className="ba-mobile ba-float" onClick={() => showSheet(true)}>
                    <ListTree size={16} />
                    {t("Steps")}
                  </button>
                )
              }
            />
            {sheet && (
              <button
                className="ba-backdrop"
                aria-label={t("Back to canvas")}
                disabled={!!busy}
                onClick={() => select(null)}
              />
            )}
            {proposal ? (
              <aside className="ba-rail ba-review-list">
                <div className="ba-panel-head">
                  <Sparkles size={17} />
                  <b>{t("Proposed steps")}</b>
                  <IconButton icon={X} label={t("Close")} onClick={() => showSheet(false)} />
                </div>
                {flow.nodes.map((n) => (
                  <div key={n.id}>
                    <Mark type={n.type} size={17} />
                    <div>
                      <b>{t(nameOf(n))}</b>
                      <p>{detailFor(n, t, data.projects)}</p>
                    </div>
                  </div>
                ))}
              </aside>
            ) : (
              <Panels
                mode={panel}
                changeMode={tools}
                close={() => select(null)}
                busy={!!busy}
                error={error}
                connection={conn}
                flow={value}
                node={node}
                insert={add}
                replace={replace}
                remove={() => {
                  change(removeStep(value, node.id));
                  select(null);
                }}
                connect={connect}
                showLibrary={(port) => tools("steps", port?.from ? port : null)}
                design={design}
                prompt={prompt}
                setPrompt={setPrompt}
                editing={editing}
                setEditing={setEditing}
              />
            )}
          </div>
        </>
      )}
      {["library", "templates"].includes(modal) && (
        <Library
          mode={modal}
          change={dialog}
          active={saved?.id}
          starters={recipes}
          choose={load}
          close={dismiss}
          workflows={records.workflows}
          duplicate={(f) =>
            load({ fresh: true, flow: { ...fields(f), name: (f.name + " " + t("Copy")).slice(0, 80) } })
          }
          remove={(f) => {
            setRemove(f);
            dialog("delete");
          }}
        />
      )}
      {details && (
        <RunDetails
          run={details}
          flow={records.workflows.find(
            (f) => f.id === details.workflow && f.revision === details.revision,
          )}
          close={() => show(null)}
        />
      )}
      {modal === "docker" && <DockerPreset flow={value} close={dismiss} />}
      {modal === "name" && (
        <Modal title={t("Rename workflow")} close={dismiss}>
          <form
            className="ba-dialog"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) {
                change({ ...value, name: name.trim() });
                dismiss();
              }
            }}
          >
            <label>
              {t("Workflow name")}
              <input autoFocus maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <footer>
              <Btn onClick={dismiss}>{t("Cancel")}</Btn>
              <button type="submit" className="btn primary" disabled={!name.trim()}>
                {t("Done")}
              </button>
            </footer>
          </form>
        </Modal>
      )}
      {modal === "delete" && (
        <Modal title={t("Delete workflow")} close={dismiss}>
          <div className="ba-dialog">
            <h3>{remove.name}</h3>
            <p>
              {t(
                "This stops the workflow and removes its history and inbox results. This cannot be undone.",
              )}
            </p>
            <Err error={error} />
            <footer>
              <Btn disabled={!!busy} onClick={dismiss}>
                {t("Cancel")}
              </Btn>
              <Btn variant="primary" disabled={!!busy} icon="delete" onClick={dropFlow}>
                {t("Delete workflow")}
              </Btn>
            </footer>
          </div>
        </Modal>
      )}
      {modal === "save" && (
        <Modal title={t("Save and pause")} close={dismiss}>
          <div className="ba-dialog">
            <p>{t("Saving edits pauses automatic runs. Activate again after reviewing the changes.")}</p>
            <Err error={error} />
            <footer>
              <Btn disabled={!!busy} onClick={dismiss}>
                {t("Cancel")}
              </Btn>
              <Btn variant="primary" icon="save" disabled={!!busy} onClick={save}>
                {t("Save and pause")}
              </Btn>
            </footer>
          </div>
        </Modal>
      )}
      {["run", "toggle"].includes(modal) && (
        <Modal title={t(modal === "run" ? "Run workflow" : "Activate workflow")} close={dismiss}>
          <div className="ba-dialog">
            <h3>{value.name}</h3>
            {modal === "run" ? (
              <>
                <label>
                  {t("Sample input")}
                  <textarea
                    rows={4}
                    maxLength={4000}
                    autoFocus
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={!!busy}
                  />
                </label>
                <p>{t("Run once with this input. Results appear in your run history.")}</p>
              </>
            ) : (
              <p>
                {t(
                  "Keep Studio running on this device. You can close the browser tab. Pause the workflow here at any time.",
                )}
              </p>
            )}
            {shouldSave && (
              <p>
                {t(
                  enabled
                    ? "This will save your edits and pause automatic runs."
                    : "This will save the current workflow first.",
                )}
              </p>
            )}
            {needsAI && (
              <>
                <Provider connection={conn} />
                <p>
                  {t(
                    modal === "run"
                      ? "AI steps send their instructions and referenced input to this provider. Usage may cost money."
                      : "Each automatic AI step can send referenced customer data to this API and incur charges. Access ends when this session ends or the host restarts.",
                  )}
                </p>
              </>
            )}
            <Err error={error || blocking} />
            <footer>
              <Btn disabled={!!busy} onClick={dismiss}>
                {t("Cancel")}
              </Btn>
              <Btn
                disabled={!!busy || !!blocking || !!stale}
                icon={busy ? "loading" : modal === "run" ? "play" : "zap"}
                variant="primary"
                onClick={modal === "run" ? runNow : toggle}
              >
                {t(busy ? "Working…" : modal === "run" ? "Run now" : "Activate")}
              </Btn>
            </footer>
          </div>
        </Modal>
      )}
    </section>
  );
}
