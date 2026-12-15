import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  MessageCircle,
  ScanLine,
  Package,
  MessagesSquare,
  Smartphone,
  ChevronDown,
  Wifi,
  ShieldCheck,
  QrCode,
  Link2Off,
  Loader,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { api, Err, useStudio } from "../ui";

import { rm } from "../modules/business/model";
import "./whatsapp.css";

const sender = (from) => (/^\d+$/.test(from) ? "+" + from : from);
function Composer({
  message,
  profile,
  ask,
  connectionName,
  onSend,
  locked,
  products,
  selectedId,
}) {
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
        prompt: JSON.stringify({
          shop: profile,
          catalog: products.map(({ name, priceSen, description, id }) => ({
            name,
            price: rm(priceSen),
            description,
            featured: id === selectedId,
          })),
          customerMessage: input,
        }),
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
          <strong>{sender(message.from)}</strong>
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
              "Drafting shares this message, your shop profile and catalog with the selected AI.",
            )}{" "}
            <a href="#/connections">{connectionName || t("AI connections")}</a>
          </p>
          <div>
            <button
              className="bw-draft"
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
              rows={4}
              maxLength={4096}
              disabled={disabled || review}
              placeholder={t("Edit the AI draft or type your own reply.")}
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
                    {t("Confirm send to")} {sender(message.from)}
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

function MetaSettings({
  channel,
  save,
  waiting,
  disconnect,
  setDisconnect,
  update,
  path,
  stamp,
  setCurrent,
  verify,
  t,
}) {
  return (
    <div className="bb-stack">
      <details className="bb-config">
        <summary>
          {channel ? t("Inbox settings") : t("Connect WhatsApp Business")}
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
            {channel ? t("New access token (optional)") : t("Access token")}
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
            {channel ? t("Save inbox settings") : t("Create local inbox")}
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
              {disconnect ? t("Delete local inbox") : t("Disconnect WhatsApp")}
            </button>
            {disconnect && (
              <button onClick={() => setDisconnect(false)}>
                {t("Cancel")}
              </button>
            )}
          </div>
        )}
      </details>

      {channel && (
        <div className="bb-stack">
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
              <p>{t("Copy this verification token now. It is shown once.")}</p>
              <code>{verify}</code>
            </>
          )}
          <p>
            {t(
              "Up to 200 incoming text messages are kept locally. Check WhatsApp for attachments.",
            )}
          </p>
        </div>
      )}
    </div>
  );
}

function DeviceArt() {
  return (
    <svg
      viewBox="0 0 244 124"
      width="228"
      aria-hidden="true"
      className="bw-device"
    >
      <circle cx="122" cy="70" r="64" fill="#5af1be" opacity=".1" />
      <circle
        cx="122"
        cy="70"
        r="54"
        fill="none"
        stroke="#9ffddb"
        strokeDasharray="2 5"
        opacity=".5"
      />
      <ellipse cx="123" cy="111" rx="56" ry="7" fill="#052d2c" opacity=".52" />
      <g transform="rotate(9 128 65)">
        <rect
          x="100"
          y="13"
          width="58"
          height="100"
          rx="11"
          fill="#073835"
          stroke="#059370"
          strokeWidth="3"
        />
        <rect
          x="96"
          y="12"
          width="58"
          height="100"
          rx="11"
          fill="#c7f6df"
          stroke="#eafff9"
          strokeWidth="2"
        />
        <path
          d="M116 17h17M118 106h15"
          stroke="#044037"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <g fill="#047c65">
          <circle cx="108" cy="31" r="6" />
          <rect x="118" y="29" width="25" height="4" rx="2" />
        </g>
        <path
          d="M105 70h39m-39 6h31"
          stroke="#6bbfa6"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(-7 90 50)">
        <path
          fill="#4bd9a4"
          d="M67 37h49a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9h-30l-12 8v-8h-7a9 9 0 0 1-9-9V46a9 9 0 0 1 9-9"
        />
        {[79, 91, 103].map((x) => (
          <circle key={x} cx={x} cy="52" r="3.5" fill="white" />
        ))}
      </g>
      <rect x="126" y="77" width="57" height="24" rx="10" fill="#f6ffe8" />
      <path
        d="m145 89 5 5 10-11m-3 9 3 2 10-11"
        stroke="#079b76"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        fill="#fff291"
        d="M189 28q0 12-12 12 12 0 12 12 0-12 12-12-12 0-12-12M53 77q0 8-8 8 8 0 8 8 0-8 8-8-8 0-8-8"
      />
    </svg>
  );
}
const states = {
  idle: "Ready to link",
  connecting: "Connecting…",
  qr: "Scan to link",
  connected: "Connected",
  disconnected: "Disconnected",
  error: "Connection issue",
};
function Pair({ inbox, waiting, run, disconnect, setDisconnect, t }) {
  const status = inbox?.status || "idle";
  const linked = status === "connected",
    pending = status === "connecting" || status === "qr";
  return (
    <div className="bw-pair">
      <div className="bw-art">
        <div className="bw-art-top">
          <strong>
            <Smartphone size={17} />
            Baileys
          </strong>
          <span role="status" data-on={linked}>
            <i />
            {t(states[status])}
          </span>
        </div>
        {status === "qr" && inbox.qr ? (
          <div
            role="img"
            aria-label={t("Scan this code in WhatsApp")}
            className="bw-code"
            style={{ backgroundImage: "url(" + inbox.qr + ")" }}
          />
        ) : status === "connecting" ? (
          <div className="bw-loading">
            <Loader size={30} />
          </div>
        ) : (
          <DeviceArt />
        )}
        {linked && (
          <strong>
            {inbox.number ? sender(inbox.number) : t("Device linked")}
          </strong>
        )}
      </div>
      <div className="bw-instructions">
        {inbox?.error && (
          <p className="bm-error" role="alert">
            {t(inbox.error)}
          </p>
        )}
        {linked ? (
          <>
            <h3>{t("Device linked")}</h3>
            <p>
              {t(
                "New direct text messages appear here while the device is connected. Review every reply before sending.",
              )}
            </p>
          </>
        ) : (
          <>
            <h3>{t("Link your phone")}</h3>
            {!pending && (
              <button
                className="bm-primary"
                disabled={waiting}
                onClick={() => run("POST", {})}
              >
                <QrCode size={18} />
                {status === "disconnected" || inbox?.number
                  ? t("Reconnect")
                  : t("Show QR code")}
              </button>
            )}
            <ol>
              <li>{t("Open WhatsApp on your phone.")}</li>
              <li>{t("Go to Linked devices → Link a device.")}</li>
              <li>{t("Scan the QR code on this screen.")}</li>
            </ol>
            <small>
              {t(
                "Baileys is an unofficial WhatsApp client. Only scan on a device you trust. Account restrictions are possible.",
              )}
            </small>
          </>
        )}
        {(pending || linked || inbox?.number || status === "error") && (
          <div className="bb-stack">
            {disconnect && !pending && (
              <p>
                {t(
                  "Unlink this device and remove the local profile and messages?",
                )}
              </p>
            )}
            <div className="bb-row">
              <button
                type="button"
                className={disconnect ? "bm-danger" : "bw-link"}
                disabled={waiting}
                onClick={() =>
                  pending || disconnect
                    ? run("DELETE", { revision: inbox.revision })
                    : setDisconnect(true)
                }
              >
                <Link2Off size={16} />
                {pending
                  ? t("Cancel linking")
                  : disconnect
                    ? t("Confirm unlink")
                    : t("Unlink device")}
              </button>
              {disconnect && !pending && (
                <button type="button" onClick={() => setDisconnect(false)}>
                  {t("Cancel")}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Knowledge({
  products,
  selectedId,
  selectProduct,
  profile,
  setProfile,
  saveProfile,
  t,
  waiting,
}) {
  const item = products.find((p) => p.id === selectedId);
  return (
    <div className="bw-knowledge">
      <div className="bm-line">
        <strong>
          <Package size={16} />
          {t("Product catalog")}
        </strong>
        <span>{products.length}</span>
      </div>
      {item ? (
        <>
          <label className="bw-selector">
            <select
              aria-label={t("Featured product")}
              value={item.id}
              onChange={(e) => selectProduct(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {rm(p.priceSen)}
                </option>
              ))}
            </select>
          </label>
          <p>{item.description}</p>
          <small>
            {t(
              "AI can reference all products and will prioritize the selected one.",
            )}
          </small>
        </>
      ) : (
        <small>
          {t(
            "Add products in Overview to use their details in customer replies.",
          )}
        </small>
      )}
      <details className="bw-shop">
        <summary>
          {t("Shop profile")} <ChevronDown size={16} />
        </summary>
        <textarea
          rows={4}
          maxLength={3000}
          disabled={waiting}
          aria-label={t("Shop profile")}
          value={profile}
          onChange={(e) => setProfile(e.target.value)}
          placeholder={t("Opening hours, delivery area and return policy")}
        />
        {saveProfile && (
          <button className="bw-link" disabled={waiting} onClick={saveProfile}>
            {t("Save profile")}
          </button>
        )}
      </details>
    </div>
  );
}

export default function WhatsApp(props) {
  const { data, t } = useStudio();
  const [mode, setMode] = useState(
    data.baileys ? "baileys" : data.user.role === "guest" ? "manual" : "meta",
  );
  const href = "#/module/" + props.integration + "/whatsapp";
  const [confirm, setConfirm] = useState("");
  return (
    <section className="bm-business">
      <div className="bw-work">
        <div className="bm-line bw-head">
          <div className="bb-row">
            <i>
              <MessageCircle size={22} />
            </i>
            <div>
              <h3>WhatsApp AI</h3>
              <small>{t("Review and reply to customers")}</small>
            </div>
          </div>
          <div className="bb-row">
            {data.user.role !== "guest" && data.baileys && (
              <div
                className="bw-mode"
                role="group"
                aria-label={t("WhatsApp connection")}
              >
                {["baileys", "meta"].map((v) => (
                  <button
                    key={v}
                    aria-pressed={v === mode}
                    onClick={() => {
                      if (v !== mode) setConfirm(v);
                    }}
                  >
                    {v === "baileys" ? (
                      <>
                        <ScanLine size={16} />
                        Baileys QR
                      </>
                    ) : (
                      "Meta Cloud API"
                    )}
                  </button>
                ))}
              </div>
            )}
            {window.location.hash !== href && (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                title={t("Open inbox separately")}
                aria-label={t("Open inbox separately")}
              >
                <ArrowUpRight size={17} />
              </a>
            )}
          </div>
        </div>
        {confirm && (
          <div className="bm-notice">
            <p>
              {t("Switch inbox? Unsaved drafts and settings will be cleared.")}
            </p>
            <button onClick={() => setConfirm("")}>{t("Cancel")}</button>
            <button
              className="bm-primary"
              onClick={() => {
                setMode(confirm);
                setConfirm("");
              }}
            >
              {t("Switch inbox")}
            </button>
          </div>
        )}
        <Inbox key={mode} mode={mode} {...props} />
      </div>
    </section>
  );
}

function Inbox({
  mode,
  ask,
  connectionName,
  path,
  products,
  selectedId,
  selectProduct,
}) {
  const { t, lang } = useStudio();
  const [inbox, setInbox] = useState(null);
  const [current, setCurrent] = useState(null);
  const [profileDraft, setProfile] = useState(null);
  const [verify, setVerify] = useState("");
  const [loadError, setLoadError] = useState(null);
  const [error, setError] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [disconnect, setDisconnect] = useState(false);
  const sequence = useRef(0);
  const qr = mode === "baileys",
    manual = mode === "manual";
  const endpoint = path + (qr ? "baileys" : "inbox");
  const channel = inbox?.channel;
  const stamp = qr
    ? { revision: inbox?.revision }
    : channel && { revision: channel.revision, callback: channel.callback };
  const savedProfile = (qr ? inbox?.profile : channel?.profile) || "";
  const profile = profileDraft ?? savedProfile;
  const messages = inbox?.messages || [];
  const message = messages.find((m) => m.id === current);
  const online = qr ? inbox?.status === "connected" : channel?.confirmed;
  const poll = qr
    ? online
      ? 4000
      : ["qr", "connecting"].includes(inbox?.status)
        ? 1700
        : 12000
    : 15000;
  useEffect(() => {
    if (manual || waiting) return;
    let live = true,
      timer;
    const first = ++sequence.current;
    async function refresh() {
      try {
        const result = await api(endpoint);
        if (live && first === sequence.current) {
          setInbox(result);
          setLoadError(null);
        }
      } catch (e) {
        if (live && first === sequence.current) setLoadError(e);
      }
      if (live && first === sequence.current) timer = setTimeout(refresh, poll);
    }
    refresh();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [manual, endpoint, poll, waiting]);

  async function update(operation, reset = false) {
    if (waiting) return;
    ++sequence.current;
    setError(null);
    setWaiting(true);
    try {
      if (operation) await operation();
      const next = await api(endpoint);
      setInbox(next);
      if (reset) setProfile(null);
      if (!next.channel || next.channel.confirmed) setVerify("");
    } catch (e) {
      setError(e);
    } finally {
      setWaiting(false);
    }
  }
  function run(method, body) {
    return update(async () => {
      const result = await api(endpoint, method, body);
      setInbox(result);
      if (method === "DELETE") {
        setDisconnect(false);
        setCurrent(null);
      }
    }, method !== "POST");
  }
  function save(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    update(async () => {
      const result = await api(endpoint, channel ? "PUT" : "POST", {
        ...stamp,
        ...body,
        profile,
      });
      form.reset();
      if (result.verify) setVerify(result.verify);
    }, true);
  }
  async function send(id, text) {
    await update(async () => {
      await api(path + (qr ? "baileys-reply" : "reply"), "POST", {
        ...stamp,
        id,
        text,
      });
      setInbox((old) => ({
        ...old,
        messages: old.messages.map((m) =>
          m.id === id ? { ...m, status: "accepted", reply: text } : m,
        ),
      }));
    });
  }
  const saveProfile =
    qr && inbox && profile !== savedProfile
      ? () => run("PUT", { ...stamp, profile })
      : undefined;
  return (
    <>
      <Err error={error || loadError} />
      <div className="bb-panel bw-inbox">
        <div className="bw-side">
          {qr ? (
            <Pair {...{ inbox, waiting, run, disconnect, setDisconnect, t }} />
          ) : manual ? (
            <p>
              {t(
                "Open your personal Studio on this computer to link WhatsApp by QR.",
              )}
            </p>
          ) : (
            <MetaSettings
              {...{
                channel,
                save,
                waiting,
                disconnect,
                setDisconnect,
                update,
                path,
                stamp,
                setCurrent,
                verify,
                t,
              }}
            />
          )}
          <Knowledge
            {...{
              products,
              selectedId,
              selectProduct,
              profile,
              setProfile,
              saveProfile,
              t,
              waiting,
            }}
          />
        </div>
        <div className="bw-console">
          <div className="bm-line bw-top">
            <strong>
              <MessagesSquare size={18} />
              {t("Inbox")}
              <b>{messages.filter((m) => m.status === "new").length}</b>
            </strong>
            <div className="bb-row">
              {online && (
                <span className="bw-online">
                  <Wifi size={15} />
                  {t("Connected")}
                </span>
              )}
              {!manual && (
                <button
                  aria-label={t("Refresh")}
                  title={t("Refresh")}
                  disabled={waiting}
                  onClick={() => update()}
                >
                  <RefreshCw size={15} />
                </button>
              )}
            </div>
          </div>
          {messages.length > 0 && (
            <div className="bb-messages">
              <button aria-pressed={!message} onClick={() => setCurrent(null)}>
                {t("Manual draft")}
              </button>
              {messages.map((m) => (
                <button
                  key={m.id}
                  aria-pressed={m.id === message?.id}
                  onClick={() => setCurrent(m.id)}
                >
                  <strong>
                    {sender(m.from)} ·{" "}
                    {m.status === "new" ? t("New") : t("Reviewed")}
                  </strong>
                  <small>
                    {new Date(m.received).toLocaleString(
                      lang === "ms" ? "ms-MY" : "en-MY",
                    )}
                  </small>
                  <span>{m.text}</span>
                </button>
              ))}
            </div>
          )}
          <div className="bw-editor">
            {!message && (
              <div className="bw-tip">
                <Sparkles size={19} />
                <div>
                  <strong>{t("Manual draft")}</strong>
                  <p>
                    {t(
                      "Try a customer question here. Nothing is sent to WhatsApp.",
                    )}
                  </p>
                </div>
              </div>
            )}
            <Composer
              key={message?.id || "manual"}
              {...{
                message,
                profile,
                ask,
                connectionName,
                products,
                selectedId,
              }}
              onSend={send}
              locked={waiting || !!(message && !online)}
            />
          </div>
          <div className="bw-footer">
            <ShieldCheck size={16} />
            {t("You choose which replies to send.")}
          </div>
        </div>
      </div>
    </>
  );
}
