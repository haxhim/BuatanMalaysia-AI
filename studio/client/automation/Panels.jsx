import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  GripVertical,
  LibraryBig,
  ListPlus,
  MousePointer2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useStudio, Btn, Err, Icon } from "../ui";
import { connectionName } from "../Connections";
import {
  triggers,
  actions,
  labels,
  nameOf,
  transformOperations,
  transformLabels,
  operators,
  ports,
  portLabels,
  targets,
  configFor,
  triggerOf,
} from "./flow";
import { IconButton, Mark } from "./Canvas";

const hints = {
  manual: "Enter text or a number",
  schedule: "Repeat at an interval",
  order: "Watch a live store",
  enquiry: "Watch a live contact form",
  ai: "Summarise, classify or draft",
  format: "Combine text and variables",
  condition: "Split into two paths",
  inbox: "Keep the result in Studio",
};
const tokenNames = {
  text: "Previous output",
  input: "Original input",
  date: "Date and time in UTC",
  name: "Customer name",
  topic: "Enquiry subject",
  total: "Order total in RM",
};

export function Provider({ connection }) {
  const { t, data } = useStudio();
  if (!data.personalAI)
    return <p className="ba-note">{t("Your institution manages AI connections for this workspace.")}</p>;
  return (
    <a
      className="ba-provider"
      href="#/connections"
      target="_blank"
      rel="noopener noreferrer"
      title={t("AI connections")}
    >
      <i className={connection ? "linked" : ""} />
      <span>
        {connection
          ? connectionName(connection) + " · " + connection.model
          : t("Connect an AI provider")}
      </span>
      <ChevronRight size={15} />
    </a>
  );
}

function Palette({ insert }) {
  const { t } = useStudio();
  const [search, find] = useState("");
  const query = search.trim().toLowerCase();
  const groups = [
    ["Triggers", triggers],
    ["Actions", actions],
    [
      "Text and lists",
      transformOperations.filter((k) =>
        [
          "trim",
          "uppercase",
          "lowercase",
          "slug",
          "unique",
          "sort",
          "lines",
          "words",
          "bullets",
          "numbered",
        ].includes(k),
      ),
    ],
    ["Numbers", ["sum", "average", "min", "max", "myr"]],
    ["Data", ["emails", "urls", "json", "keys", "field"]],
  ];
  const matches = groups.map(([label, items]) => [
    label,
    items.filter((k) =>
      [label, labels[k] || transformLabels[k], hints[k] || ""].some((term) =>
        t(term).toLowerCase().includes(query),
      ),
    ),
  ]);
  return (
    <>
      <input
        type="search"
        placeholder={t("Search 28 steps")}
        value={search}
        aria-label={t("Search steps")}
        onChange={(e) => find(e.target.value)}
      />
      <p className="ba-tip">
        <MousePointer2 size={14} />
        {t("Drag a step onto the canvas or click to add.")}
      </p>
      {matches.map(
        ([title, types]) =>
          types.length > 0 && (
            <section className="ba-choices" key={title}>
              <h3>{t(title)}</h3>
              {types.map((type) => (
                <button
                  key={type}
                  className="ba-choice"
                  draggable="true"
                  data-step={type}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "copy";
                    e.dataTransfer.setData("application/buma-step", type);
                  }}
                  onClick={() => insert(type)}
                  aria-label={t(labels[type] || transformLabels[type])}
                >
                  <Mark type={hints[type] ? type : "transform"} size={18} />
                  <span>
                    <b>{t(labels[type] || transformLabels[type])}</b>
                    {hints[type] && <small>{t(hints[type])}</small>}
                  </span>
                  <GripVertical aria-hidden="true" size={16} />
                </button>
              ))}
            </section>
          ),
      )}
      {!matches.some(([, items]) => items.length) && <p>{t("No matching steps")}</p>}
    </>
  );
}

function Designer({ connection, design, prompt, setPrompt, editing, setEditing, busy, error }) {
  const { t } = useStudio();
  const examples = editing
    ? ["Add an AI summary before each inbox step.", "Change the trigger to a new website enquiry."]
    : [
        "When I receive an enquiry, draft a polite reply in Malay and save it for review.",
        "Every 24 hours, remind me to check stock and reply to customers.",
        "Flag orders above RM 300 and format the amount for my inbox.",
      ];
  return (
    <div className="ba-design">
      <span className="ba-mascot" aria-hidden="true" />
      <h2>{t("What should Buma automate?")}</h2>
      <p>{t("Describe the trigger, what happens next and the result you want.")}</p>
      <Provider connection={connection} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          design();
        }}
      >
        <select
          aria-label={t("Design mode")}
          value={editing ? "edit" : "new"}
          onChange={(e) => setEditing(e.target.value === "edit")}
          disabled={busy}
        >
          <option value="new">{t("Create a new workflow")}</option>
          <option value="edit">{t("Edit this workflow")}</option>
        </select>
        <textarea
          autoFocus
          value={prompt}
          rows={5}
          maxLength={4000}
          disabled={busy}
          aria-label={t("Describe your workflow")}
          placeholder={t("When a customer asks for a price, draft a reply…")}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <small>
          {t(
            editing
              ? "Your prompt and current workflow settings go to the selected AI. Usage may cost money."
              : "Your prompt goes to the selected AI. Usage may cost money.",
          )}
        </small>
        <Err error={error} />
        <button className="btn primary" disabled={busy || !connection || !prompt.trim()} type="submit">
          {busy ? <Icon name="loading" className="spin" /> : <Sparkles size={16} />}
          {t(busy ? "Designing…" : "Generate draft")}
        </button>
      </form>
      <h3>{t("Try a prompt")}</h3>
      {examples.map((s) => (
        <button className="ba-example" key={s} disabled={busy} onClick={() => setPrompt(t(s))}>
          {t(s)}
          <ArrowRight size={15} />
        </button>
      ))}
    </div>
  );
}

function TextSetting({ node, patch, trigger }) {
  const { t } = useStudio(),
    ref = useRef(null);
  const [name, key, limit] =
    node.type === "format"
      ? ["Text template", "template", 4000]
      : node.type === "ai"
        ? ["AI instructions", "prompt", 4000]
        : ["Inbox title", "title", 120];
  const value = node.config[key];
  const tokens = ["text", "input", "date"];
  if (["order", "enquiry"].includes(trigger))
    tokens.push("name", trigger === "order" ? "total" : "topic");
  function insert(token) {
    const el = ref.current;
    const pos = el.selectionStart ?? value.length;
    const next = value.slice(0, pos) + token + value.slice(el.selectionEnd ?? pos);
    if (next.length > limit) return;
    patch({ [key]: next });
    el.focus();
    requestAnimationFrame(() => el.setSelectionRange(pos + token.length, pos + token.length));
  }
  return (
    <>
      <label>
        {t(name)}
        <textarea
          ref={ref}
          value={value}
          rows={node.type === "inbox" ? 2 : 6}
          maxLength={limit}
          onChange={(e) => patch({ [key]: e.target.value }, true)}
        />
      </label>
      <small>{t("Insert a variable at the cursor.")}</small>
      <div className="ba-variables">
        {tokens.map((key) => (
          <button key={key} onClick={() => insert("{{" + key + "}}")} title={t(tokenNames[key])}>
            {t(tokenNames[key])}
          </button>
        ))}
      </div>
      {node.type === "inbox" && (
        <p>{t("This branch ends here. You can read the previous step’s output in Inbox.")}</p>
      )}
    </>
  );
}

function Inspector({ node, flow, replace, remove, connect, showLibrary, connection, close }) {
  const { t, data } = useStudio();
  const { type, config: c } = node;
  const isTrigger = triggers.includes(type);
  const patch = (change, merge = false) => replace({ ...node, config: { ...c, ...change } }, merge);
  const allowed = targets(flow, node.id);
  return (
    <div className="ba-inspector">
      <div className="ba-panel-head">
        <IconButton icon={ArrowLeft} label={t("Back to steps")} onClick={showLibrary} />
        <b>{t("Step settings")}</b>
        <IconButton icon={X} label={t("Close")} onClick={close} />
      </div>
      <div className="ba-edit-head">
        <Mark type={type} />
        <h2>{t(labels[type])}</h2>
      </div>
      {isTrigger && (
        <label>
          {t("Start when")}
          <select
            value={type}
            onChange={(e) =>
              replace({ ...node, type: e.target.value, config: configFor(e.target.value, t) })
            }
          >
            {triggers.map((k) => (
              <option key={k} value={k}>
                {t(labels[k])}
              </option>
            ))}
          </select>
        </label>
      )}
      {type === "manual" && (
        <p>{t("Select Run to enter a sample message or number. This workflow only runs on demand.")}</p>
      )}
      {type === "schedule" && (
        <>
          <label>
            {t("Interval in minutes")}
            <input
              type="number"
              min="5"
              max="10080"
              step="1"
              value={c.minutes ?? ""}
              onChange={(e) =>
                patch({ minutes: e.target.value === "" ? null : Number(e.target.value) }, true)
              }
            />
          </label>
          <div className="ba-variables">
            {[5, 30, 60, 1440].map((m) => (
              <button key={m} onClick={() => patch({ minutes: m })}>
                {m} {t("min")}
              </button>
            ))}
          </div>
          <p>
            {t(
              "The first run starts one interval after activation. Keep the local Studio host running.",
            )}
          </p>
        </>
      )}
      {["order", "enquiry"].includes(type) && (
        <>
          <label>
            {t("Source project")}
            <select value={c.projectId} onChange={(e) => patch({ projectId: e.target.value })}>
              <option value="">{t("Choose a project")}</option>
              {data.projects
                .filter((p) => !p.assignment)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <p>
            {t(
              type === "order"
                ? "New live orders supply the total in RM as input."
                : "New enquiries from the live site supply the message as input.",
            )}
          </p>
          <p>{t("Only events received after activation are processed.")}</p>
          {!data.projects.length && (
            <a className="ba-link" href="#/projects">
              {t("My projects")} →
            </a>
          )}
        </>
      )}
      {type === "transform" && (
        <>
          <label>
            {t("Operation")}
            <select
              value={c.operation}
              onChange={(e) =>
                replace({
                  ...node,
                  config: {
                    operation: e.target.value,
                    ...(e.target.value === "field" ? { value: "order.id" } : {}),
                  },
                })
              }
            >
              {transformOperations.map((k) => (
                <option key={k} value={k}>
                  {t(transformLabels[k])}
                </option>
              ))}
            </select>
          </label>
          {c.operation === "field" && (
            <label>
              {t("JSON field path")}
              <input
                maxLength={200}
                placeholder="order.id"
                value={c.value || ""}
                onChange={(e) => patch({ value: e.target.value }, true)}
              />
            </label>
          )}
          <p>
            {t(
              ["sum", "average", "min", "max"].includes(c.operation)
                ? "Separate numbers with commas or new lines."
                : c.operation === "myr"
                  ? "Pass in a number without a currency symbol."
                  : ["sort", "unique", "lines", "bullets", "numbered"].includes(c.operation)
                    ? "Put each item on a separate line."
                    : "This step processes the previous output locally.",
            )}
          </p>
        </>
      )}
      {type === "condition" && (
        <>
          <label>
            {t("Compare the previous output")}
            <select value={c.operator} onChange={(e) => patch({ operator: e.target.value, value: "" })}>
              {Object.keys(operators).map((op) => (
                <option key={op} value={op}>
                  {t(operators[op])}
                </option>
              ))}
            </select>
          </label>
          {c.operator !== "not_empty" && (
            <label>
              {t("Value")}
              <input
                maxLength={4000}
                value={c.value}
                onChange={(e) => patch({ value: e.target.value }, true)}
              />
            </label>
          )}
          <p>{t("A match follows Yes. A missing branch ends the run.")}</p>
        </>
      )}
      {type === "ai" && <Provider connection={connection} />}
      {["format", "ai", "inbox"].includes(type) && (
        <TextSetting trigger={triggerOf(flow).type} node={node} patch={patch} />
      )}
      {ports(type).length > 0 && (
        <section className="ba-links">
          <h3>{t("Connections")}</h3>
          {ports(type).map((port) => {
            const target = flow.edges.find((e) => e.from === node.id && e.port === port)?.to || "";
            return (
              <label key={port}>
                {t(portLabels[port])}
                <select value={target} onChange={(e) => connect(node.id, port, e.target.value)}>
                  <option value="">{t("End here")}</option>
                  {allowed.map((n) => (
                    <option key={n.id} value={n.id}>
                      {t(nameOf(n)) + " · " + (n.config.title || flow.nodes.indexOf(n) + 1)}
                    </option>
                  ))}
                </select>
                {!target && (
                  <button
                    className="ba-link"
                    onClick={(e) => {
                      e.preventDefault();
                      showLibrary({ from: node.id, port });
                    }}
                  >
                    <ListPlus size={14} />
                    {t("Add a step")}
                  </button>
                )}
              </label>
            );
          })}
        </section>
      )}
      <Btn variant="primary" onClick={close}>
        {t("Done")}
      </Btn>
      {!isTrigger && (
        <button className="ba-remove" onClick={remove}>
          <Trash2 size={15} />
          {t("Remove step")}
        </button>
      )}
    </div>
  );
}

export function Panels(props) {
  const { t } = useStudio();
  const { mode, changeMode, close, busy } = props;
  return (
    <aside className="ba-rail" aria-label={t("Workflow tools")}>
      {mode === "edit" && props.node ? (
        <Inspector key={props.node.id} {...props} />
      ) : (
        <>
          <div className="ba-modes">
            <button disabled={busy} aria-pressed={mode !== "ai"} onClick={() => changeMode("steps")}>
              <LibraryBig size={16} />
              {t("Steps")}
            </button>
            <button disabled={busy} aria-pressed={mode === "ai"} onClick={() => changeMode("ai")}>
              <Sparkles size={16} />
              {t("Build with AI")}
            </button>
            <IconButton icon={X} label={t("Close")} disabled={busy} onClick={close} />
          </div>
          {mode === "ai" ? <Designer {...props} /> : <Palette {...props} />}
        </>
      )}
    </aside>
  );
}
