import React, { useEffect, useRef, useState } from "react";
import { api, Btn, Err, Field, Modal, useStudio } from "./ui";

export function ManageUsage() {
  const { t } = useStudio();
  return (
    <a
      className="link-btn"
      href="https://chatgpt.com/settings/usage"
      target="_blank"
      rel="noreferrer"
    >
      {t("Manage usage")}
    </a>
  );
}

export function ChatGPTMark() {
  return <span className="chatgpt-mark" aria-hidden="true" />;
}

export function planLabel(c) {
  return ["ChatGPT", c.email, c.id.slice(0, 6)].filter(Boolean).join(" · ");
}

export function planStatus(c) {
  if (c.status === "unreadable")
    return "Studio could not unlock this connection. Restore the original encryption key or remove the connection.";
  if (c.status === "local")
    return "Open Studio at http://127.0.0.1 on your computer to use ChatGPT.";
  if (c.status === "signedOut") return "Sign in with ChatGPT again in AI connections.";
  if (c.status === "disabled")
    return "Enable ChatGPT plan usage in AI connections or choose another connection.";
  return c.model ? "" : "Choose a ChatGPT model in AI connections.";
}

export function ChatGPTButton({ saved }) {
  const { t, refresh, notify } = useStudio();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [welcome, setWelcome] = useState(null);
  const attempt = useRef(null);

  function cancel() {
    const pending = attempt.current;
    if (!pending) return;
    attempt.current = null;
    if (pending.state)
      api("connections/chatgpt/cancel", "POST", { state: pending.state }).catch(() => {});
    pending.popup.close();
  }
  useEffect(() => cancel, []);

  function done() {
    setWelcome(null);
    notify("ChatGPT connected");
    // A project can open AI connections in another tab without leaving its draft.
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("studio-ai-connections");
      channel.postMessage("connected");
      channel.close();
    }
  }

  async function connect() {
    setError("");
    // Start in the click handler to keep popup blockers from discarding the
    // sign-in. The workspace, unsaved edits and attachments stay in this tab.
    const popup = window.open("about:blank", "_blank", "popup,width=540,height=760");
    if (!popup) return setError("Allow pop-ups for Studio and try again.");
    popup.opener = null;
    const current = { popup };
    attempt.current = current;
    setBusy(true);
    try {
      const { state } = await api("connections/chatgpt/start", "POST", {
        id: saved?.id,
        revision: saved?.revision,
      });
      if (attempt.current !== current) return;
      current.state = state;
      popup.location.replace(
        "/api/connections/chatgpt/authorize?state=" + encodeURIComponent(state),
      );
      while (attempt.current === current) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        if (attempt.current !== current) return;
        const result = await api("connections/chatgpt/finish", "POST", { state });
        if (result.pending) continue;
        if (attempt.current !== current) return;
        current.state = null;
        popup.close();
        await refresh();
        if (result.notice) setError(result.notice);
        else if (result.disabled)
          setError("Enable ChatGPT plan usage in AI connections or choose another connection.");
        else if (result.welcome) setWelcome(true);
        else done();
        return;
      }
    } catch (e) {
      if (attempt.current === current) setError(e.message);
    } finally {
      if (attempt.current === current) {
        cancel();
        setBusy(false);
      }
    }
  }

  return (
    <div className="plan-login">
      {busy ? (
        <Btn
          icon="loading"
          onClick={() => {
            cancel();
            setBusy(false);
          }}
        >
          {t("Cancel sign-in")}
        </Btn>
      ) : (
        <button className="plan-button" type="button" data-oai-siwc-button="" onClick={connect}>
          <ChatGPTMark />
          {t(
            saved?.status === "disabled"
              ? "Enable ChatGPT plan usage"
              : saved?.status === "linked"
                ? "Reconnect ChatGPT"
                : saved
                  ? "Sign in with ChatGPT"
                  : "Continue with ChatGPT",
          )}
        </button>
      )}
      <Err error={error} />
      {welcome && (
        <Modal title={t("You’re using your ChatGPT plan")} close={done}>
          <p>
            {t(
              "Eligible AI requests use your ChatGPT plan or credits. You can review usage and set limits in ChatGPT settings.",
            )}
          </p>
          <div className="actions">
            <ManageUsage />
            <Btn variant="primary" onClick={done}>
              {t("Got it")}
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function ChatGPTIntro() {
  const { t } = useStudio();
  return (
    <div className="plan-intro">
      <div>
        <h2>{t("Use my ChatGPT plan")}</h2>
        <p>
          {t(
            "Sign in with OpenAI and allow Studio to use your plan or credits. No API key needed.",
          )}
        </p>
        <small>
          {t(
            "When you send a request, OpenAI receives your instructions, project files, attachments and recent project chat.",
          )}
        </small>
      </div>
      <ChatGPTButton />
    </div>
  );
}

export function ChatGPTModelEditor({ saved, close }) {
  const { t, refresh, notify } = useStudio();
  const [models, setModels] = useState([]);
  const [model, setModel] = useState(saved.model);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api("connections/discover", "POST", { id: saved.id })
      .then(({ available }) => {
        if (!active) return;
        setModels(available);
        if (!available.some((m) => m.id === saved.model)) setModel(available[0].id);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [saved.id, saved.model]);
  async function save() {
    setBusy(true);
    try {
      await api("connections/" + saved.id, "PUT", { model, revision: saved.revision });
      await refresh();
      notify("AI connection saved");
      close();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal title={t("Choose a ChatGPT model")} close={close}>
      <div className="form">
        <p>{planLabel(saved)}</p>
        {models.length ? (
          <Field label={t("AI model")}>
            <select value={model} disabled={busy} onChange={(e) => setModel(e.target.value)}>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          !error && <span role="status">{t("Loading models…")}</span>
        )}
        <ManageUsage />
        <Err error={error} />
        <Btn variant="primary" disabled={busy || !models.length} onClick={save}>
          {t("Save connection")}
        </Btn>
      </div>
    </Modal>
  );
}
