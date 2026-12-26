import React, { useRef, useState } from "react";
import {
  ArrowUp,
  ChevronDown,
  Globe,
  LayoutTemplate,
  PanelsTopLeft,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { api, Err, Icon, nav, templateInfo, useStudio } from "./ui";
import { connectionName } from "./Connections";

const ideas = [
  [
    "corporate",
    Globe,
    "Company website",
    "Build a website for my company with our services, recent work and a contact form.",
  ],
  [
    "shop",
    ShoppingBag,
    "Online store",
    "Create an online shop with a product catalogue, shopping cart and checkout in Malaysian ringgit.",
  ],
  [
    "sales",
    PanelsTopLeft,
    "Landing page",
    "Design a landing page for my new product with photos, pricing and an order form.",
  ],
];

export default function StudioStart() {
  const { data, t, refresh, startDraft, setModuleRequest } = useStudio();
  const owner = data.user.id;
  const saved = startDraft.current?.owner === owner ? startDraft.current : null;
  const [text, setText] = useState(saved?.text || "");
  const [type, setType] = useState(saved?.type || "blank");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);
  const submitting = useRef(false);
  const selected = data.connections.find(
    (c) => c.id === data.preferredConnection,
  );
  const connectLabel = selected
    ? "Manage connections"
    : data.chatGPT
      ? "Connect ChatGPT or an API key"
      : "Use my own API key";

  // Keep a draft during a trip to Connections. It never goes into the URL or device storage.
  function change(value, starter) {
    setError("");
    setText(value);
    setType(starter);
    startDraft.current = { owner, text: value, type: starter };
  }
  function chooseIdea(starter, example) {
    const suggested = ideas.some(([, , , value]) => t(value) === text);
    change(text.trim() && !suggested ? text : t(example), starter);
    input.current.focus();
  }
  async function open(event) {
    event.preventDefault();
    if (!text.trim() || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const route = location.hash;
    try {
      // Only create the starter here. The user reviews and sends the draft in the builder.
      const base = t(
        type === "blank" ? "Untitled project" : templateInfo[type].name,
      );
      const taken = new Set(data.projects.map((p) => p.name));
      let name = base;
      for (let n = 2; taken.has(name); n++) name = base + " " + n;
      const project = await api("projects", "POST", {
        name,
        template: type,
        deploy: false,
      });
      const latest = await refresh().catch(() => null);
      if (
        location.hash !== route ||
        !input.current ||
        (latest && latest.user.id !== owner)
      )
        return;
      setModuleRequest({
        id: project.id,
        owner,
        mode: "developer",
        text: text.trim(),
      });
      startDraft.current = null;
      nav("project/" + project.id);
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="studio-start" aria-label={t("AI project builder")}>
      <div className="start-mark" aria-hidden="true">
        <img alt="" width="84" height="84" src="/brand/buma.webp" />
        <i />
        <i />
      </div>
      <h2>
        {t("What will you build")} <span>{t("today?")}</span>
      </h2>
      <form onSubmit={open} className="start-composer" aria-busy={busy}>
        <textarea
          ref={input}
          rows="2"
          disabled={busy}
          value={text}
          maxLength={8000}
          aria-label={t("Project idea")}
          aria-describedby="start-instruction"
          placeholder={t("Describe a website, an app or a system…")}
          onChange={(e) => change(e.target.value, type)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              e.currentTarget.form.requestSubmit();
            }
          }}
        />
        <div className="start-tools">
          <label className="start-picker">
            <LayoutTemplate size={17} aria-hidden="true" />
            <span>{t(templateInfo[type].name)}</span>
            <ChevronDown size={14} aria-hidden="true" />
            <select
              disabled={busy}
              value={type}
              aria-label={t("Starting point")}
              onChange={(e) => change(text, e.target.value)}
            >
              {Object.entries(templateInfo).map(([id, item]) => (
                <option key={id} value={id}>
                  {t(item.name)}
                </option>
              ))}
            </select>
          </label>
          {data.personalAI && (
            <a
              href="#/connections"
              className="start-provider"
              aria-label={t(connectLabel)}
              title={
                selected
                  ? connectionName(selected) +
                    " · " +
                    (selected.modelName || selected.model)
                  : t(connectLabel)
              }
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>
                {selected ? connectionName(selected) : t("Connect AI")}
              </span>
            </a>
          )}
          <button
            type="submit"
            aria-label={t("Open builder")}
            title={t("Open builder")}
            disabled={busy || !text.trim()}
          >
            {busy ? (
              <Icon name="loading" className="spin" />
            ) : (
              <ArrowUp size={21} aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
      <Err error={error} />
      <p id="start-instruction">
        {t("Review your prompt in the builder before sending.")}
      </p>
      <div className="start-ideas">
        {ideas.map(([id, Mark, label, example]) => (
          <button
            key={id}
            type="button"
            disabled={busy}
            onClick={() => chooseIdea(id, example)}
          >
            <Mark size={16} aria-hidden="true" />
            {t(label)}
          </button>
        ))}
        <a href="#/templates">
          <Icon name="grid" size={16} />
          {t("Browse templates")}
        </a>
      </div>
    </section>
  );
}
