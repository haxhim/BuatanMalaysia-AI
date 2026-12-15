import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { api, Err, useStudio } from "../ui";

function Composer({ message, profile, ask, connectionName, onSend, locked }) {
  const { t } = useStudio();
  const [input, setInput] = useState(message?.text || "");
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [review, setReview] = useState(false);
  const disabled = busy || locked;
  async function run(fn) {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  function draft() {
    run(async () => {
      const reply = await ask({
        task: "whatsapp",
        prompt: JSON.stringify({ shop: profile, customerMessage: input }),
      });
      setCopied(false);
      setText(reply);
    });
  }
  const expired = message?.expired;
  return (
    <div className="bb-stack">
      {message ? (
        <div className="bb-bubble">
          <strong>+{message.from}</strong>
          <div>{input}</div>
        </div>
      ) : (
        <label>
          {t("Customer message")}
          <textarea
            disabled={disabled}
            rows={3}
            maxLength={4096}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setText("");
              setCopied(false);
            }}
            placeholder={t("Paste a question or try a sample enquiry.")}
          />
        </label>
      )}
      {message && message.status !== "new" ? (
        <>
          <div className="bb-bubble bb-out">{message.reply}</div>
          <p>
            {message.status === "accepted"
              ? t("Accepted by WhatsApp")
              : t("Check delivery in WhatsApp before replying again.")}
          </p>
        </>
      ) : (
        <>
          <p>
            {t(
              "Drafting shares the shop profile and this message with your selected AI. Remove sensitive details first.",
            )}{" "}
            <a href="#/connections">{connectionName || t("AI connections")}</a>
          </p>
          <div>
            <button
              className="bm-demo"
              type="button"
              disabled={disabled || review || !input.trim() || !connectionName}
              onClick={draft}
            >
              <Sparkles size={16} />
              {busy ? t("Working…") : t("Draft reply")}
            </button>
          </div>
          <label>
            {t("Review reply")}
            <textarea
              rows={5}
              maxLength={4096}
              disabled={disabled || review}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setCopied(false);
              }}
            />
          </label>
          <div className="bb-row">
            <button
              disabled={disabled || !text.trim()}
              onClick={() =>
                run(async () => {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                })
              }
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? t("Copied") : t("Copy reply")}
            </button>
            {expired ? (
              <small>{t("The 24-hour reply window has closed.")}</small>
            ) : (
              message &&
              (review ? (
                <>
                  <button disabled={disabled} onClick={() => setReview(false)}>
                    {t("Cancel")}
                  </button>
                  <button
                    className="bm-primary"
                    disabled={disabled}
                    onClick={() =>
                      run(async () => {
                        setReview(false);
                        await onSend(message.id, text);
                      })
                    }
                  >
                    <Send size={16} />
                    {t("Confirm send to")} +{message.from}
                  </button>
                </>
              ) : (
                <button
                  className="bm-primary"
                  disabled={disabled || !text.trim() || text.length > 4096}
                  onClick={() => setReview(true)}
                >
                  <Send size={16} />
                  {t("Send via WhatsApp")}
                </button>
              ))
            )}
          </div>
        </>
      )}
      <Err error={error} />
    </div>
  );
}

export default function WhatsApp({ ask, connectionName, path, integration }) {
  const { data, t, lang } = useStudio();
  const guest = data.user.role === "guest";
  const [inbox, setInbox] = useState(null);
  const [current, setCurrent] = useState(null);
  const [profile, setProfile] = useState("");
  const [verify, setVerify] = useState("");
  const [error, setError] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [disconnect, setDisconnect] = useState(false);
  const sequence = useRef(0);
  const channel = inbox?.channel;
  const stamp = channel && {
    revision: channel.revision,
    callback: channel.callback,
  };
  const message = inbox?.messages.find((m) => m.id === current);
  const href = "#/module/" + integration + "/whatsapp";
  const solo = window.location.hash === href;
  useEffect(() => {
    if (guest) return;
    let live = true;
    const first = ++sequence.current;
    api(path + "inbox").then(
      (next) => {
        if (live && sequence.current === first) {
          setInbox(next);
          setCurrent(next.messages[0]?.id || null);
          setProfile(next.channel?.profile || "");
        }
      },
      (e) => {
        if (live) setError(e);
      },
    );
    return () => {
      live = false;
    };
  }, [path, guest]);
  useEffect(() => {
    if (!channel || waiting) return;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const check = ++sequence.current;
      try {
        const next = await api(path + "inbox");
        if (sequence.current !== check) return;
        if (
          next.channel?.callback !== channel.callback ||
          next.channel?.revision !== channel.revision
        ) {
          setError(new Error("This inbox changed. Refresh and try again."));
          return;
        }
        setInbox(next);
      } catch (e) {
        if (sequence.current === check) setError(e);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [channel, waiting, path]);
  async function update(operation) {
    if (waiting) return;
    ++sequence.current;
    setError(null);
    setWaiting(true);
    try {
      if (operation) await operation();
      const next = await api(path + "inbox");
      setInbox(next);
      if (!operation || next.channel?.profile !== channel?.profile)
        setProfile(next.channel?.profile || "");
      if (!next.channel || next.channel.confirmed) setVerify("");
    } catch (e) {
      setError(e);
    } finally {
      setWaiting(false);
    }
  }
  function save(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    update(async () => {
      const result = await api(path + "inbox", channel ? "PUT" : "POST", {
        ...stamp,
        ...body,
        profile,
      });
      form.reset();
      if (result.verify) setVerify(result.verify);
    });
  }
  async function send(id, text) {
    await update(async () => {
      await api(path + "reply", "POST", { ...stamp, id, text });
      setInbox((old) => ({
        ...old,
        messages: old.messages.map((m) =>
          m.id === id ? { ...m, status: "accepted", reply: text } : m,
        ),
      }));
    });
  }
  return (
    <section className="bm-business">
      <div className="bb-panel">
        <div className="bm-line">
          <h3>
            <MessageCircle size={18} />
            WhatsApp AI
          </h3>
          <div className="bb-row">
            {!guest && (
              <button disabled={waiting} onClick={() => update()}>
                <RefreshCw size={15} />
                {t("Refresh")}
              </button>
            )}
            {!solo && (
              <a href={href} target="_blank" rel="noreferrer">
                {t("Open inbox separately")} <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        </div>
        <Err error={error} />
        <div className="bb-inbox">
          <div className="bb-stack">
            <label>
              {t("Shop profile")}
              <textarea
                rows={4}
                maxLength={3000}
                value={profile}
                disabled={waiting}
                placeholder={t(
                  "Products, prices in RM, opening hours and return policy",
                )}
                onChange={(e) => setProfile(e.target.value)}
              />
            </label>
            {guest ? (
              <p>
                {t(
                  "Try a draft here. Sign in to connect a WhatsApp Business number.",
                )}{" "}
                <a href="#/login">{t("Sign in")}</a>
              </p>
            ) : (
              inbox && (
                <details className="bb-config">
                  <summary>
                    {channel
                      ? t("Inbox settings")
                      : t("Connect WhatsApp Business")}
                  </summary>
                  <form className="bb-stack" onSubmit={save} autoComplete="off">
                    <p>
                      {t(
                        "Use Meta Cloud API. Only expose the callback path through public HTTPS. Keep Studio private.",
                      )}{" "}
                      <a
                        href="https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("Setup guide")}
                      </a>
                    </p>
                    {channel ? (
                      <p>
                        {t("Phone number ID")} · {channel.phone}
                      </p>
                    ) : (
                      <>
                        <label>
                          {t("Phone number ID")}
                          <input
                            name="phone"
                            required
                            inputMode="numeric"
                            pattern="[0-9]{5,32}"
                          />
                        </label>
                        <label>
                          {t("Meta app secret")}
                          <input
                            name="appSecret"
                            type="password"
                            required
                            minLength={12}
                            maxLength={256}
                            autoComplete="new-password"
                          />
                        </label>
                      </>
                    )}
                    <label>
                      {channel
                        ? t("New access token (optional)")
                        : t("Access token")}
                      <input
                        name="access"
                        required={!channel}
                        type="password"
                        minLength={10}
                        maxLength={4096}
                        autoComplete="new-password"
                      />
                    </label>
                    <button className="bm-primary" disabled={waiting}>
                      {channel
                        ? t("Save inbox settings")
                        : t("Create local inbox")}
                    </button>
                  </form>
                  {channel && (
                    <div className="bb-stack">
                      {disconnect && (
                        <p>
                          {t(
                            "Disconnecting removes the local inbox, credentials and messages.",
                          )}
                        </p>
                      )}
                      <button
                        className={disconnect ? "bm-danger" : ""}
                        disabled={waiting}
                        onClick={() =>
                          disconnect
                            ? update(async () => {
                                await api(path + "inbox", "DELETE", stamp);
                                setDisconnect(false);
                                setCurrent(null);
                              })
                            : setDisconnect(true)
                        }
                      >
                        {disconnect
                          ? t("Delete local inbox")
                          : t("Disconnect WhatsApp")}
                      </button>
                      {disconnect && (
                        <button onClick={() => setDisconnect(false)}>
                          {t("Cancel")}
                        </button>
                      )}
                    </div>
                  )}
                </details>
              )
            )}
            {channel && (
              <>
                <strong>
                  {channel.confirmed
                    ? t("Webhook verified")
                    : t("Awaiting verification")}
                </strong>
                <p>
                  {t(
                    "Add this path to your public HTTPS address and subscribe to messages in Meta.",
                  )}
                </p>
                <code>{channel.callback}</code>
                {verify && (
                  <>
                    <p>
                      {t("Copy this verification token now. It is shown once.")}
                    </p>
                    <code>{verify}</code>
                  </>
                )}
                <p>
                  {t(
                    "Up to 200 incoming text messages are kept locally. Check WhatsApp for attachments.",
                  )}
                </p>
                <div className="bb-messages">
                  <button
                    aria-pressed={!message}
                    onClick={() => setCurrent(null)}
                  >
                    {t("Manual draft")}
                  </button>
                  {inbox.messages.map((m) => (
                    <button
                      key={m.id}
                      aria-pressed={m.id === message?.id}
                      onClick={() => setCurrent(m.id)}
                    >
                      <strong>+{m.from}</strong>{" "}
                      <small>
                        {new Date(m.received).toLocaleString(
                          lang === "ms" ? "ms-MY" : "en-MY",
                        )}
                      </small>
                      <span>{m.text}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <Composer
            key={message?.id || "manual"}
            {...{ message, profile, ask, connectionName }}
            onSend={send}
            locked={waiting}
          />
        </div>
      </div>
    </section>
  );
}
