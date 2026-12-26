import React from "react";
import { ManageUsage } from "../ChatGPT";
import { api } from "../ui";
import Poster from "./Poster";
import WhatsApp from "./WhatsApp";
import Counters from "./Counters";
import "./business.css";

export function businessTools(integration, { data, t, lang }, catalog) {
  const path = "integrations/" + integration + "/business/";
  const connection =
    data.personalAI &&
    data.connections.find((c) => c.id === data.preferredConnection);
  const connectionName = connection
    ? (connection.kind === "chatgpt" ? "ChatGPT · " : "") +
      (connection.modelName || connection.model)
    : "";
  async function generate(action, fields) {
    if (!connection) throw new Error("Choose a default AI connection first.");
    return api(path + action, "POST", {
      ...fields,
      connectionId: connection.id,
      revision: connection.revision,
    });
  }
  async function ask({ task, prompt }) {
    return (await generate("generate", { task, prompt })).text;
  }
  async function generateImage({ prompt, model, size }) {
    return (await generate("image", { prompt, model, size })).image;
  }
  async function search(query) {
    return (await api(path + "search", "POST", { query })).results;
  }
  const imageProvider = ["openai", "chatgpt", "openrouter", "custom"].includes(
    connection?.kind,
  )
    ? connection.kind
    : connection?.kind === "buma"
      ? "custom"
      : "";
  return {
    ...catalog,
    integration,
    followups: (record,enable) => api(path + "followups", "POST", { recordId:record.id,version:record.version,confirmed:true,enable }),
    deliver: (input) => api(path + "delivery", "POST", input),
    telegramReceipts: (photoId) => api(path + "telegram-receipts", "POST", { photoId, confirmed: true }),
    readReceiptPhoto: connection && connection.kind !== "chatgpt" ? async (prompt, photo) =>
      (await generate("generate", { task: "finance", prompt, photo, confirmPhoto: true })).text : null,
    myInvoisSandbox: (input) => api(path + "myinvois", "POST", { ...input, confirmed: true }),
    usage: connection?.kind==="chatgpt" && <div className="bb-plan">
      <span>{t("Using ChatGPT plan")}</span> <ManageUsage />
    </div>,
    connectionName,
    ask,
    search,
    pos: (
      <Counters
        path={path}
        integration={integration}
        products={catalog.products}
      />
    ),
    poster: (
      <Poster
        {...catalog}
        {...{ ask, connectionName, t, lang, generateImage, imageProvider }}
      />
    ),
    whatsapp: (
      <WhatsApp {...catalog} {...{ connectionName, path, integration }} connectionId={connection?.id} connectionRevision={connection?.revision} />
    ),
  };
}
