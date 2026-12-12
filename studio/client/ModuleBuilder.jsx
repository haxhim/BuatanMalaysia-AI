import React, { useState, useMemo } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Code2,
  MessagesSquare,
  Maximize2,
  Minimize2,
  Sparkles,
  SquarePlay,
  Lightbulb,
  RotateCcw,
} from "lucide-react";
import { Field, Form, Modal, useStudio, api, nav } from "./ui";
import { builderDocument } from "../shared/module-project.js";
import { clock, average } from "./modules/uni/model";
import { readBooks, total, rm } from "./modules/business/model";
import "./module-builder.css";

const topics = {
  kids: [
    "Bring a story to life",
    "Can you help me make this more fun? Give me three ideas I can try and explain one step at a time.",
  ],
  teens: [
    "Create your next release",
    "Act as my creative director. Review this project, suggest two bolder designs and tell me what to test with a friend.",
  ],
  uni: [
    "From a question to a prototype",
    "Help me critique this study. What is missing, which assumptions should I test, and how would I explain the limitations? Do not invent sources or results.",
  ],
  business: [
    "Build tools for your business",
    "Review this business process. Identify one bottleneck, give me two actions for this week, and a measurable way to compare the results. Separate sample numbers from my actual figures.",
  ],
  learn: [
    "Make this project your own",
    "Help me understand how this works. Suggest a small change and explain how to test it.",
  ],
};
const topic = (key) => topics[key] || topics.learn;
const coachFile = "data/buma-builder.json";
export function projectCoach(files, lang) {
  try {
    const record = JSON.parse(files[coachFile]);
    const { title, module, workspace, ideas, starter, theme } = record;
    const text = title?.[lang],
      prompt = starter?.[lang];
    if (
      typeof workspace !== "string" ||
      !Object.hasOwn(topics, workspace) ||
      !["sun", "ocean", "jade", "violet", "rose", "amber"].includes(theme) ||
      typeof module !== "string" ||
      module.length > 54 ||
      typeof text !== "string" ||
      typeof prompt !== "string" ||
      !Array.isArray(ideas)
    )
      return null;
    return {
      title: text.slice(0, 65),
      module,
      workspace,
      theme,
      ideas: [prompt, ...ideas.slice(0, 2).map((idea) => idea?.[lang])].filter(
        (s) => typeof s === "string" && s.length > 0 && s.length <= 500,
      ),
    };
  } catch {
    return null;
  }
}

export function ModeButtons({ mode, setMode, disabled }) {
  const { t } = useStudio();
  return (
    <div className="mk-modes">
      {[
        ["developer", "Build features", Code2, "Ask AI to add a feature"],
        ["learning", "Ask Buma", MessagesSquare, "Chat without changing files"],
      ].map(([value, label, Icon, title]) => (
        <button
          type="button"
          key={value}
          disabled={disabled}
          aria-pressed={mode === value}
          title={t(title)}
          onClick={() => setMode(value)}
        >
          <Icon size={16} />
          {t(label)}
        </button>
      ))}
    </div>
  );
}
export function CoachWelcome({ coach, mode, choose }) {
  const { t } = useStudio();
  const advice = t(topic(coach.workspace)[1]);
  return (
    <div className={"chat-welcome mk-welcome mx-" + coach.theme}>
      <div className="mk-coach">
        <img src="/brand/mascot-3d.png" width="50" height="50" alt="" />
        {coach.module}
      </div>
      <h2>{coach.title}</h2>
      <p>
        {t(
          mode === "learning"
            ? "Ask questions here. Switch to Build features to edit your project."
            : "Review the draft before sending. Only approved changes are applied.",
        )}
      </p>
      <div className="prompts">
        {(mode === "learning" ? [advice] : coach.ideas).map((s, i) => (
          <button type="button" key={i} onClick={() => choose(s)}>
            <Lightbulb size={16} />
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

// Only an explicit click copies the visible totals into the editable message.
// No order references, names, captions or research notes cross this boundary.
function savedSummary(workspace, value, t) {
  if (workspace === "business") {
    const { books, damaged } = readBooks(value);
    if (damaged || !(books.sales.length || books.expenses.length)) return null;
    const revenue = total(books.sales.filter((row) => row.status === "paid"));
    return [
      "Include saved totals",
      t("Across all saved dates") +
        " · " +
        t("Sales received after returns") +
        " " +
        rm(revenue) +
        " · " +
        t("Total expenses") +
        " " +
        rm(total(books.expenses)),
    ];
  }
  if (
    workspace === "uni" &&
    Number.isInteger(value?.bus) &&
    value.bus >= 7 &&
    value.bus <= 15
  )
    return [
      "Include simulation results",
      t("Simulated departure") +
        " " +
        clock(value.bus) +
        " · " +
        t("Mean wait in minutes") +
        " " +
        average(value.bus),
    ];
  return null;
}

export function MakerDialog({ pack, item, close, value }) {
  const { lang, t, refresh, setModuleRequest, data } = useStudio();
  const m = pack.manifest,
    title = item.name[lang];
  const advice = t(topic(m.workspace)[1]);
  const [mode, setMode] = useState("developer"),
    [expanded, setExpanded] = useState(false),
    [reset, setReset] = useState(0);
  const [messages, edit] = useState({
    developer: item.prompt[lang],
    learning: advice,
  });
  const summary = savedSummary(m.workspace, value, t);
  const text = messages[mode];
  const setText = (message) =>
    edit((old) => ({ ...old, [mode]: message.slice(0, 8000) }));
  const html = useMemo(
    () => builderDocument(item.kind, lang),
    [item.kind, lang],
  );
  const [name, setName] = useState(title);
  const canChat =
    data.enabled &&
    (data.preferredConnection ||
      (data.user.role !== "guest" && data.configured && data.models.length));
  const [locked, setLocked] = useState(false);
  const [created, setCreated] = useState(null);
  async function open() {
    setLocked(true);
    try {
      if (!text.trim() || !name.trim())
        throw new Error("Describe what you want Buma to build.");
      const project =
        created ||
        (await api("projects", "POST", {
          name: name.trim(),
          integration: pack.id,
          moduleBuilder: item.kind,
          deploy: false,
        }));
      setCreated(project);
      await refresh();
      setModuleRequest({
        id: project.id,
        owner: data.user.id,
        mode,
        text: text.trim(),
      });
      nav("project/" + project.id);
    } finally {
      setLocked(false);
    }
  }
  return (
    <Modal
      title={title}
      close={() => {
        if (!locked) close();
      }}
      wide
    >
      <div
        className={"mk-dialog mx-" + m.theme + (expanded ? " expanded" : "")}
      >
        <div className="mk-play">
          <div className="mx-split">
            <span>
              <SquarePlay size={16} />
              {t("Live example")}
            </span>
            <div className="mx-tools">
              <button
                type="button"
                onClick={() => setReset((n) => n + 1)}
                title={t("Reset")}
                aria-label={t("Reset")}
              >
                <RotateCcw size={16} />
              </button>
              <button type="button" onClick={() => setExpanded(!expanded)}>
                {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                {t(expanded ? "Show editor" : "Expand preview")}
              </button>
            </div>
          </div>
          <iframe
            title={title}
            key={reset}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={html}
          />
          <small>
            {t(
              "The preview starts with sample data. Changes here are temporary.",
            )}
          </small>
        </div>
        <section hidden={expanded}>
          <Form label="Open AI workspace" icon="ai" onSubmit={open}>
            <ModeButtons mode={mode} setMode={setMode} disabled={locked} />
            <Field label={t("Project name")}>
              <input
                name="name"
                maxLength={100}
                required
                value={name}
                disabled={!!created || locked}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label={t("Your first message")}>
              <textarea
                rows="5"
                required
                maxLength={8000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t("Describe what you want Buma to build.")}
              />
            </Field>
            {mode === "developer" && (
              <details>
                <summary>
                  <Lightbulb size={16} /> {t("Try another idea")}
                </summary>
                {[item.prompt, ...item.ideas].map((idea, i) => (
                  <button
                    key={i}
                    type="button"
                    className="mk-suggestion"
                    onClick={() => setText(idea[lang])}
                  >
                    {idea[lang]}
                    <ArrowRight size={15} />
                  </button>
                ))}
              </details>
            )}
            {summary && (
              <div className="mk-summary">
                <small>{summary[1]}</small>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setText(text + "\n\n" + summary[1])}
                  disabled={
                    text.includes(summary[1]) ||
                    text.length + 2 + summary[1].length > 8000
                  }
                >
                  {t(summary[0])}
                </button>
              </div>
            )}
            <small>
              {m.workspace === "kids" || m.workspace === "teens"
                ? t(
                    "Use fictional names and keep personal details out of your message.",
                  ) + " "
                : null}
              {t(
                "This opens a new project with a draft message. Review it and press Send to contact your AI provider.",
              )}{" "}
              {!canChat && t("You can connect an AI key in the editor.")}
            </small>
          </Form>
        </section>
      </div>
    </Modal>
  );
}

export function MakerShelf({ pack, value, list }) {
  const { t, lang } = useStudio(),
    m = pack.manifest;
  const [item, choose] = useState(null);
  return (
    <>
      <div className="mk-intro">
        <h2>{t(topic(m.workspace)[0])}</h2>
        <p>
          {t(
            "Try a working project. Tell Buma what to change, then review the edits in Studio.",
          )}
        </p>
      </div>
      <div className="mk-grid">
        {list.map((entry) => (
          <article key={entry.kind}>
            <button
              type="button"
              className="mk-thumbnail"
              onClick={() => choose(entry)}
              aria-label={t("Try this project") + " · " + entry.name[lang]}
            >
              <img
                width="640"
                height="384"
                src={"/makers/" + entry.kind + "-" + lang + ".jpg"}
                alt=""
                loading="lazy"
              />
              <span>
                <ArrowUpRight size={19} />
              </span>
            </button>
            <div>
              <h3>{entry.name[lang]}</h3>
              <p>{entry.goal[lang]}</p>
              <button
                type="button"
                className="mk-cta"
                onClick={() => choose(entry)}
              >
                <Sparkles size={16} />
                {t("Build with AI")}
                <ArrowRight size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {item && (
        <MakerDialog
          pack={pack}
          item={item}
          value={value}
          close={() => choose(null)}
        />
      )}
    </>
  );
}
