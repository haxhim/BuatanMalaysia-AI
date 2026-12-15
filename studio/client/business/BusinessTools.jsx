import React, { useState } from "react";
import { ArrowUpRight, Plus, Store } from "lucide-react";
import { api, Busy, Err, LoadError, useLoad, useStudio } from "../ui";
import Poster from "./Poster";
import WhatsApp from "./WhatsApp";
import "./business.css";

function Counters({ path, integration }) {
  const { t, refresh } = useStudio();
  const loaded = useLoad(path + "pos");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (loaded.error) return <LoadError {...loaded} />;
  if (!loaded.data) return <Busy />;
  const { counters } = loaded.data;
  async function create(e) {
    e.preventDefault();
    if (busy) return;
    const name = new FormData(e.currentTarget).get("name").trim();
    setBusy(true);
    setError(null);
    try {
      await api("projects", "POST", {
        integration,
        name,
        modulePos: true,
        deploy: true,
      });
      loaded.reload();
      await refresh();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="bm-business">
      <div className="bb-panel">
        <h3>
          <Store size={18} />
          {t("Point of sale")}
        </h3>
        <p>
          {t(
            "Each counter is a separate published app. Open its link and create a cashier account. Products and sales are private to that account.",
          )}
        </p>
        <p>
          {t(
            "Keep the device and app host running. You can pause Studio or stop a counter in Account settings.",
          )}{" "}
          <a href="#/settings">{t("Account settings")}</a>
        </p>
        {counters.map((c) => (
          <div className="bb-counter" key={c.id}>
            <strong>{c.name}</strong>
            <a href={"#/project/" + c.id + "/deploy"}>
              {t("Manage deployment")}
            </a>
            {c.published ? (
              <a
                target="_blank"
                rel="noreferrer"
                className="bb-launch"
                href={"/apps/" + c.deployment + "/"}
              >
                {t("Open counter")} <ArrowUpRight size={16} />
              </a>
            ) : (
              <span>{t("Offline")}</span>
            )}
          </div>
        ))}
        <form className="bb-add" onSubmit={create}>
          <label>
            {t("Counter name")}
            <input
              name="name"
              maxLength={100}
              placeholder={t("Melaka branch")}
              required
              pattern=".*\S.*"
            />
          </label>
          <button className="bm-primary" disabled={busy}>
            <Plus size={17} />
            {t("Create and publish POS")}
          </button>
        </form>
        <Err error={error} />
      </div>
    </section>
  );
}

export function businessTools(integration, { data, t, lang }) {
  const path = "integrations/" + integration + "/business/";
  const connection =
    data.personalAI &&
    data.connections.find((c) => c.id === data.preferredConnection);
  const connectionName = connection
    ? (connection.kind === "chatgpt" ? "ChatGPT · " : "") +
      (connection.modelName || connection.model)
    : "";
  async function ask({ task, prompt }) {
    if (!connection) throw new Error("Choose a default AI connection first.");
    const result = await api(path + "generate", "POST", {
      task,
      prompt,
      connectionId: connection.id,
      revision: connection.revision,
    });
    return result.text;
  }
  async function search(query) {
    return (await api(path + "search", "POST", { query })).results;
  }
  return {
    connectionName,
    ask,
    search,
    pos: <Counters path={path} integration={integration} />,
    poster: <Poster {...{ ask, connectionName, t, lang }} />,
    whatsapp: <WhatsApp {...{ ask, connectionName, path, integration }} />,
  };
}
