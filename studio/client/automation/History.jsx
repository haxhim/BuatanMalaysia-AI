import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  Copy,
  Sparkles,
  CircleMinus,
  History,
  Inbox,
} from "lucide-react";
import { useStudio, Btn, Err, Modal } from "../ui";
import { labels, portLabels, nameOf, presetFrom, isAI, triggerOf } from "./flow";
import { Mark } from "./Canvas";

const statuses = {
  success: [CheckCircle2, "Completed"],
  running: [Clock3, "Running"],
  skipped: [CircleMinus, "Stopped"],
  failed: [CircleAlert, "Failed"],
};
function Stamp({ run }) {
  const { t, lang } = useStudio();
  const [Icon, label] = statuses[run.status] || statuses.failed;
  return (
    <div className="ba-stamp">
      <b className={"ba-run-" + run.status}>
        <Icon size={15} />
        {t(label)}
      </b>
      <span>{t(run.automatic ? "Automatic" : "Manual")}</span>
      <time dateTime={new Date(run.created).toISOString()}>
        {new Date(run.created).toLocaleString(lang === "ms" ? "ms-MY" : "en-GB", {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </time>
    </div>
  );
}
export function RunDetails({ run, flow, close }) {
  const { t, notify } = useStudio();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(run.output);
      notify(t("Copied"));
    } catch {
      notify(t("Select the result and copy it manually."));
    }
  };
  return (
    <Modal title={run.title || t("Run details")} close={close}>
      <div className="ba-dialog ba-result">
        <Stamp run={run} />
        <Err error={run.error} />
        {run.inbox && (
          <small>
            <Inbox size={15} /> {t("Saved to the local inbox")}
          </small>
        )}
        {run.output && <div className="ba-output">{run.output}</div>}
        <details open={run.status === "failed"}>
          <summary>
            {t("Step results")} ({run.steps.length})
          </summary>
          {run.steps.map((step, i) => {
            const node = flow?.nodes.find((n) => n.id === step.node);
            return (
              <section key={step.node}>
                <b>
                  {i + 1}. {node ? t(nameOf(node)) : step.node}
                  {step.port ? " · " + t(portLabels[step.port]) : ""}
                </b>
                <p>{step.error ? t(step.error) : step.output}</p>
              </section>
            );
          })}
        </details>
        <footer>
          {run.output && (
            <Btn icon="copy" onClick={copy}>
              {t("Copy result")}
            </Btn>
          )}
          <Btn variant="primary" onClick={close}>
            {t("Done")}
          </Btn>
        </footer>
      </div>
    </Modal>
  );
}

export function HistoryPanel({ records, inbox, open, reload, back }) {
  const { t } = useStudio();
  const runs = records.runs.filter((r) => !inbox || r.inbox);
  const Icon = inbox ? Inbox : History;
  return (
    <div className="ba-history">
      <div>
        <h2>
          <Icon size={22} />
          {t(inbox ? "Inbox" : "Run history")}
        </h2>
        <Btn icon="refresh" onClick={reload}>
          {t("Refresh")}
        </Btn>
      </div>
      <p>
        {t(
          inbox
            ? "Results saved to your inbox from the 50 most recent runs."
            : "The 50 most recent runs across your workflows.",
        )}
      </p>
      {!runs.length ? (
        <div className="ba-empty">
          <Icon size={36} />
          <h3>{t(inbox ? "Your inbox is empty" : "No runs yet")}</h3>
          <p>
            {t(
              inbox
                ? "End a path with Save to inbox to keep the result here."
                : "Run a workflow to see what each step produced.",
            )}
          </p>
          <Btn onClick={back}>{t("Back to canvas")}</Btn>
        </div>
      ) : (
        runs.map((run) => {
          const flow = records.workflows.find((f) => f.id === run.workflow);
          return (
            <button key={run.id} className="ba-record" onClick={() => open(run)}>
              <Mark type={inbox ? "inbox" : run.trigger} />
              <div>
                <b>{(inbox ? run.title : flow?.name) || t(labels[run.trigger])}</b>
                <span>{run.error ? t(run.error) : run.output || t(labels[run.trigger])}</span>
                <Stamp run={run} />
              </div>
              <ChevronRight size={18} />
            </button>
          );
        })
      )}
    </div>
  );
}

function Gallery({ starters, choose }) {
  const { t, lang } = useStudio();
  const [pack, setPack] = useState(null),
    [failed, fail] = useState(false);
  const [query, find] = useState(""),
    [filter, select] = useState(""),
    [category, group] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    fetch("/automation/" + lang + ".json")
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((items) => {
        const entries = items.map((item) => presetFrom(item, t));
        if (live) setPack(entries);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [lang, t, attempt]);
  const items = starters
    .slice(0, -1)
    .map((item) => ({ ...item, category: t("Featured") }))
    .concat(pack || []);
  const shown = items.filter(
    (item) =>
      (!filter || (filter === "ai") === isAI(item.flow)) &&
      (!category || category === item.category) &&
      [item.flow.name, item.detail, item.category, item.input]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="ba-filters">
        <input
          type="search"
          value={query}
          aria-label={t("Search workflows")}
          placeholder={t("Search workflows")}
          onChange={(e) => find(e.target.value)}
        />
        <select aria-label={t("Category")} value={category} onChange={(e) => group(e.target.value)}>
          <option value="">{t("All categories")}</option>
          {[...new Set(items.map((item) => item.category))].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label={t("AI usage")} value={filter} onChange={(e) => select(e.target.value)}>
          <option value="">{t("All workflows")}</option>
          <option value="local">{t("No AI needed")}</option>
          <option value="ai">{t("Uses AI")}</option>
        </select>
        <small aria-live="polite">
          {shown.length} / {items.length} {t("workflows")}
        </small>
      </div>
      {failed && (
        <button
          className="btn"
          onClick={() => {
            fail(false);
            retry(attempt + 1);
          }}
        >
          {t("Reload templates")}
        </button>
      )}
      <div className="ba-catalog">
        {shown.map((item) => (
          <button key={item.flow.name} className="ba-record" onClick={() => choose(item)}>
            <Mark type={isAI(item.flow) ? "ai" : triggerOf(item.flow).type} />
            <div>
              <small>
                {item.category}
                {isAI(item.flow) && (
                  <>
                    {" "}
                    · <Sparkles size={12} /> {t("Uses AI")}
                  </>
                )}
              </small>
              <b>{item.flow.name}</b>
              <p>{item.detail}</p>
            </div>
            <ChevronRight size={16} />
          </button>
        ))}
        {pack && !shown.length && <p>{t("No matching workflows")}</p>}
      </div>
    </>
  );
}

export function Library({
  mode,
  close,
  change,
  starters,
  choose,
  workflows,
  active,
  duplicate,
  remove,
}) {
  const { t } = useStudio();
  return (
    <Modal
      wide={mode === "templates"}
      title={t(mode === "templates" ? "Workflow templates" : "My workflows")}
      close={close}
    >
      <div className="ba-dialog ba-library">
        <div className="ba-library-tools">
          <Btn
            icon={mode === "templates" ? "open" : "templates"}
            onClick={() => change(mode === "templates" ? "library" : "templates")}
          >
            {t(mode === "templates" ? "My workflows" : "Templates")}
          </Btn>
          <Btn icon="plus" variant="primary" onClick={() => choose(starters.at(-1))}>
            {t("New workflow")}
          </Btn>
        </div>
        {mode === "templates" ? (
          <Gallery starters={starters} choose={choose} />
        ) : (
          <>
            {!workflows.length && <p>{t("Saved workflows will appear here.")}</p>}
            {workflows.map((flow) => (
              <div className="ba-library-row" key={flow.id}>
                <button className="ba-record" onClick={() => choose({ flow })}>
                  <Mark type={triggerOf(flow).type} />
                  <div>
                    <b>{flow.name}</b>
                    <small>
                      {t(flow.enabled ? "Active" : "Saved")} · {flow.nodes.length} {t("steps")}
                      {flow.id === active ? " · " + t("Current") : ""}
                    </small>
                  </div>
                </button>
                <button
                  className="tool"
                  title={t("Duplicate")}
                  aria-label={t("Duplicate") + " · " + flow.name}
                  onClick={() => duplicate(flow)}
                >
                  <Copy size={16} />
                </button>
                <Btn
                  icon="delete"
                  aria-label={t("Delete workflow") + " · " + flow.name}
                  onClick={() => remove(flow)}
                />
              </div>
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}
