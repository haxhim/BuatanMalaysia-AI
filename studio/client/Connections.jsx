import React, { useState } from "react";
import { providers } from "../shared/providers.js";
import {
  useStudio,
  api,
  Modal,
  Btn,
  Field,
  Icon,
  PageHead,
  Err,
  LinkBtn,
} from "./ui";

const marks = {
  buma: "B",
  openai: "O",
  anthropic: "A",
  deepseek: "D",
  openrouter: "OR",
  groq: "G",
  mistral: "M",
};
function ProviderMark({ kind }) {
  return (
    <span className={"provider-mark " + kind} aria-hidden="true">
      {marks[kind] || <Icon name="braces" />}
    </span>
  );
}
export function connectionName(c) {
  return c.kind === "custom"
    ? new URL(c.endpoint).host
    : providers[c.kind].name;
}

export function ConnectionEditor({
  initialKind = "openai",
  saved,
  close,
  onSaved,
}) {
  const { t, refresh, notify } = useStudio();
  const [kind, setKind] = useState(saved?.kind || initialKind);
  const [endpoint, setEndpoint] = useState(saved?.endpoint || "");
  const [key, setKey] = useState("");
  const [model, setModel] = useState(saved?.model || "");
  const [models, setModels] = useState([]);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const payload = () => ({
    kind,
    endpoint,
    model: model.trim(),
    ...(key.trim() ? { apiKey: key.trim() } : {}),
  });
  async function load() {
    setBusy("load");
    setError("");
    try {
      const { available } = await api("connections/discover", "POST", {
        ...payload(),
        id: saved?.id,
      });
      setModels(available);
      if (!available.length)
        throw Error(
          "No chat models were listed. Enter a model ID from your provider.",
        );
      setManual(false);
      if (!available.includes(model))
        setModel(available.length === 1 ? available[0] : "");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy("save");
    try {
      const result = await api(
        saved ? "connections/" + saved.id : "connections",
        saved ? "PUT" : "POST",
        { ...payload(), revision: saved?.revision },
      );
      setKey("");
      await refresh();
      notify("AI connection saved");
      onSaved(result.id);
    } catch (e) {
      if (e.status === 409 && saved) await refresh().catch(() => {});
      setError(e.message);
    } finally {
      setBusy("");
    }
  }
  return (
    <Modal
      title={t(saved ? "Edit AI connection" : "Connect an AI provider")}
      close={() => {
        if (!busy) close();
      }}
    >
      <form className="form" onSubmit={save}>
        <Field label={t("AI provider")}>
          <select
            value={kind}
            disabled={!!saved || !!busy}
            onChange={(e) => {
              setKind(e.target.value);
              setEndpoint("");
              setKey("");
              setModel("");
              setModels([]);
              setError("");
            }}
          >
            {Object.entries(providers).map(([id, p]) => (
              <option value={id} key={id}>
                {t(p.name)}
              </option>
            ))}
          </select>
        </Field>
        {kind === "buma" && (
          <small>
            {t("Use a Buma key for this endpoint.")} {providers.buma.endpoint} ·{" "}
            <a
              className="link-btn"
              target="_blank"
              rel="noreferrer"
              href="https://platform.buma-ai.com/"
            >
              {t("Get a Buma API key")}
            </a>
          </small>
        )}
        {kind === "custom" && (
          <Field label={t("Provider base URL")}>
            <input
              type="url"
              required
              placeholder="https://…"
              value={endpoint}
              disabled={!!saved || !!busy}
              onChange={(e) => {
                setEndpoint(e.target.value);
                setModels([]);
                setModel("");
              }}
            />
          </Field>
        )}
        {kind === "custom" && !saved && (
          <small>
            {t(
              "For a custom endpoint, add its origin to PROVIDER_ORIGINS on the server.",
            )}
          </small>
        )}
        <Field label={t("API key")}>
          <input
            type="password"
            autoComplete="new-password"
            spellCheck={false}
            required={!saved}
            maxLength={4000}
            value={key}
            disabled={!!busy}
            placeholder={saved ? "••••••••••••••••" : t("Enter provider key")}
            onChange={(e) => {
              setKey(e.target.value);
              setModels([]);
            }}
          />
        </Field>
        {saved && (
          <small>{t("Leave the key empty to keep your saved key.")}</small>
        )}
        <div className="model-discovery">
          <Btn
            icon={busy === "load" ? "loading" : "refresh"}
            disabled={
              !!busy ||
              (!saved && !key.trim()) ||
              (kind === "custom" && !endpoint.trim())
            }
            onClick={load}
          >
            {t(busy === "load" ? "Loading models…" : "Load models")}
          </Btn>
          <small>
            {t("Select a chat model, or enter its ID from your provider.")}
          </small>
        </div>
        {models.length > 0 && !manual ? (
          <Field label={t("AI model")}>
            <select
              value={model}
              required
              disabled={!!busy}
              onChange={(e) => {
                if (e.target.value === "__manual") {
                  setManual(true);
                  setModel("");
                } else setModel(e.target.value);
              }}
            >
              <option value="" disabled>
                {t("Choose a chat model")}
              </option>
              {models.map((m) => (
                <option key={m}>{m}</option>
              ))}
              <option value="__manual">{t("Enter a model ID")}</option>
            </select>
          </Field>
        ) : (
          <Field label={t("Model ID")}>
            <input
              required
              value={model}
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
              disabled={!!busy}
              onChange={(e) => setModel(e.target.value)}
            />
          </Field>
        )}
        <p className="connection-note">
          <Icon name="key" size={15} />
          {t(
            "Your key is encrypted on the server. AI requests send your instructions, project files and attachments to this provider.",
          )}
        </p>
        <Err error={error} />
        <button className="btn primary form-submit" disabled={!!busy}>
          <Icon name={busy === "save" ? "loading" : "check"} size={16} />
          {t(busy === "save" ? "Working…" : "Save connection")}
        </button>
      </form>
    </Modal>
  );
}

export function Connections() {
  const { data, t, refresh, notify } = useStudio();
  const [editor, setEditor] = useState(null),
    [remove, setRemove] = useState(null);
  const [pending, setPending] = useState(""),
    [error, setError] = useState("");
  const [tested, setTested] = useState(null);
  async function perform(id, fn) {
    if (pending) return;
    setPending(id);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }
  const guest = data.user.role === "guest";
  return (
    <>
      <PageHead
        title={t("AI connections")}
        sub={t(
          "Choose the AI service that will answer in your personal projects.",
        )}
      />
      {data.personalAI ? (
        <section className="surface provider-catalog">
          <div className="provider-intro">
            <span className="tile amber">
              <Icon name="key" />
            </span>
            <div>
              <h2>{t("Use my own API key")}</h2>
              <p>
                {t(
                  guest
                    ? "Start without signing in. Your provider bills your API account directly."
                    : "Your provider bills your API account directly.",
                )}
              </p>
            </div>
          </div>
          <div className="provider-grid">
            {Object.entries(providers).map(([kind, p]) => (
              <button key={kind} onClick={() => setEditor({ kind })}>
                <ProviderMark kind={kind} />
                <strong>{t(p.name)}</strong>
                <Icon name="plus" size={16} />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="notice">
          <Icon name="school" />
          {t("Your institution manages AI connections for this workspace.")}
        </div>
      )}
      <section className="surface saved-connections">
        <div className="panel-head">
          <h2>{t("Saved connections")}</h2>
        </div>
        {data.connections.length === 0 ? (
          <p className="empty-connections">
            {t("Choose a provider above to add your first API key.")}
          </p>
        ) : (
          <>
            {data.connections.map((c) => (
              <div className="connection-row" key={c.id}>
                <ProviderMark kind={c.kind} />
                <div className="connection-details">
                  <strong>{connectionName(c)}</strong>
                  <code>{c.model}</code>
                  <small>{c.endpoint}</small>
                  {c.id === data.preferredConnection && data.personalAI && (
                    <span className="pill green">
                      {t("Selected for projects")}
                    </span>
                  )}
                  {tested?.id === c.id && tested.revision === c.revision && (
                    <span className="connection-ok" role="status">
                      <Icon name="check" size={14} />
                      {t("Model replied successfully")}
                    </span>
                  )}
                </div>
                <div className="actions">
                  {data.personalAI && (
                    <>
                      {c.id !== data.preferredConnection && (
                        <Btn
                          disabled={!!pending}
                          onClick={() =>
                            perform(c.id, async () => {
                              await api("connections/default", "PUT", {
                                connectionId: c.id,
                              });
                              await refresh();
                            })
                          }
                        >
                          {t("Use connection")}
                        </Btn>
                      )}
                      <Btn
                        icon={
                          pending === "test" + c.id ? "loading" : "activity"
                        }
                        disabled={!!pending}
                        onClick={() =>
                          perform("test" + c.id, async () => {
                            setTested(null);
                            await api("connections/" + c.id + "/test", "POST");
                            setTested(c);
                          })
                        }
                      >
                        {t("Test model")}
                      </Btn>
                      <Btn icon="edit" onClick={() => setEditor({ saved: c })}>
                        {t("Edit")}
                      </Btn>
                    </>
                  )}
                  <Btn
                    icon="delete"
                    onClick={() => {
                      setError("");
                      setRemove(c);
                    }}
                  >
                    {t("Remove")}
                  </Btn>
                </div>
              </div>
            ))}
            {data.personalAI && (
              <p className="connection-foot">
                {t(
                  "Test model sends a short message. Your provider may charge for it.",
                )}
              </p>
            )}
          </>
        )}
        <Err error={!remove && error} />
      </section>
      <div className="connection-footer">
        <p>
          {t(
            guest
              ? "Guest access is tied to this browser for 14 days. Clearing its cookies ends access to these projects and connections."
              : "Classroom assignments use the AI service and models approved by your institution.",
          )}
        </p>
        <LinkBtn to="projects" icon="right">
          {t("Open my projects")}
        </LinkBtn>
      </div>
      {editor && (
        <ConnectionEditor
          initialKind={editor.kind}
          saved={editor.saved}
          close={() => setEditor(null)}
          onSaved={() => setEditor(null)}
        />
      )}
      {remove && (
        <Modal
          title={t("Remove AI connection?")}
          close={() => {
            if (!pending) setRemove(null);
          }}
        >
          <p>
            {connectionName(remove)} · {remove.model}
          </p>
          <p>
            {t(
              "This removes the stored key from this workspace and stops pending requests using it.",
            )}
          </p>
          <Err error={error} />
          <div className="actions">
            <Btn disabled={!!pending} onClick={() => setRemove(null)}>
              {t("Cancel")}
            </Btn>
            <Btn
              variant="danger"
              disabled={!!pending}
              onClick={() =>
                perform(remove.id, async () => {
                  await api("connections/" + remove.id, "DELETE");
                  await refresh();
                  setRemove(null);
                  notify("AI connection removed");
                })
              }
            >
              {t("Remove connection")}
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
