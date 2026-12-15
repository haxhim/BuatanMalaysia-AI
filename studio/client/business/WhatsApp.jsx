import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, BookOpen, Bot, Check, ChevronDown, CircleAlert,
  Clock3, Hand, Link2Off, Loader, MessageCircle, MessagesSquare, Package,
  QrCode, RefreshCw, Reply, ScanLine, Search, Send, Smartphone, UserRound, Wifi,
} from "lucide-react";
import { api, Err, useStudio } from "../ui";
import { rm } from "../modules/business/model";
import "./whatsapp.css";

const sender = (from) => (/^\d+$/.test(from) ? "+" + from : from);
const canReply = (message) => !message.expired && ["new", "manual"].includes(message.status);
const channelLabel = (channel) => channel === "meta" ? "Meta Cloud API" : "Baileys QR";

function groupMessages(messages) {
  const contacts = new Map();
  // Both inboxes return newest first, including messages in the same second.
  for (const message of [...messages].sort((a, b) => b.received - a.received)) {
    const key = message.from;
    if (!contacts.has(key)) contacts.set(key, { from: key, latest: message, items: [], pending: [] });
    const thread = contacts.get(key);
    thread.items.push(message);
    if (canReply(message)) thread.pending.push(message);
  }
  return [...contacts.values()];
}

function Automation({
  status, mode, online, connectionId, connectionName, connectionRevision,
  waiting, dirty, change, refresh, t,
}) {
  const [confirm, setConfirm] = useState(false);
  const active = status?.enabled === true;
  const configured = connectionId && connectionRevision != null;
  const canEnable = status && online && configured && !dirty;
  const noteId = React.useId();
  const note = active
    ? t("Turn off automatic replies to take over. You can answer messages marked for a human at any time.")
    : !status ? t("Checking automation status…")
      : !online ? t("Connect WhatsApp to enable automatic replies.")
        : !configured ? t("Choose a default AI connection to enable automatic replies.")
          : dirty ? t("Save your shop profile before enabling automatic replies.")
            : t("Review what is shared before turning on automatic replies.");
  return (
    <section className="bw-auto" data-active={active} aria-label={t("Reply settings")}>
      <div className="bw-auto-row">
        <span className="bw-symbol"><Bot size={21} /></span>
        <div>
          <strong>{t("Auto AI reply")}
            {status && <small>{active ? t("On") + " · " + channelLabel(status.channel) : t("Off")}</small>}
          </strong>
          <p id={noteId}>{note}</p>
          {!active && !configured && <a href="#/connections">{t("AI connections")}<ArrowUpRight size={14} /></a>}
        </div>
        <button type="button" className="bw-switch" role="switch" aria-label={t("Auto AI reply")}
          aria-checked={active} aria-describedby={noteId} disabled={waiting || (!active && !canEnable)}
          onClick={() => {
            if (active) { setConfirm(false); change(false, status.channel); }
            else setConfirm(!confirm);
          }}><span /></button>
      </div>
      {status?.error && <p className="bm-error" role="alert">{t(status.error)}</p>}
      {!status && !waiting && <button type="button" className="bw-link" onClick={refresh}>
        <RefreshCw size={14} />{t("Refresh")}
      </button>}
      {confirm && canEnable && !active && (
        <div className="bw-consent">
          <strong>{t("Turn on automatic replies?")}</strong>
          <p>{t("Future incoming personal messages and relevant details from your product catalog, Knowledge base and saved shop profile will go to {connection}.")
            .replace("{connection}", () => connectionName || t("your selected AI"))}</p>
          <p>{t("AI will reply without your review. Usage charges may apply. It runs only while the host is running and WhatsApp is connected.")}</p>
          <p>{t("Customers can send ADMIN or STOP to pause AI in their chat, then START to resume.")}</p>
          <div className="bb-row">
            <button type="button" disabled={waiting} onClick={() => setConfirm(false)}>{t("Cancel")}</button>
            <button type="button" className="bm-primary" disabled={waiting}
              onClick={() => { setConfirm(false); change(true, mode); }}>
              {t("Enable auto replies")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ReplyBox({ message, text, onChange, onSend, locked, t }) {
  const [review, setReview] = useState(false);
  const value = text.trim();
  return (
    <div className="bw-compose">
      <div className="bw-quote">
        <Reply size={14} />
        <span>{message.text}</span>
      </div>
      <textarea rows={2} aria-label={t("Review reply")} maxLength={4096} value={text}
        placeholder={t("Type a reply")} disabled={locked || review}
        onChange={(event) => onChange(event.target.value)} />
      <div className="bb-row">
        {review ? (
          <>
            <button type="button" disabled={locked} onClick={() => setReview(false)}>{t("Cancel")}</button>
            <button type="button" className="bm-primary" disabled={locked || !value}
              onClick={() => { setReview(false); onSend(message.id, value); }}>
              <Send size={16} />{t("Confirm send to")} {sender(message.from)}
            </button>
          </>
        ) : (
          <>
            <small>{text.length} / 4096</small>
            <button type="button" className="bm-primary" disabled={locked || !value}
              onClick={() => setReview(true)}>
              <Send size={16} />{t("Send via WhatsApp")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Delivery({ message, t }) {
  if (message.status === "accepted") return <span><Check size={14} />{t("Accepted by WhatsApp")}</span>;
  if (message.status === "sending") return <span><Clock3 size={13} />{t("Sending…")}</span>;
  return <span className="bw-warning"><CircleAlert size={14} />{t("Check delivery in WhatsApp before replying again.")}</span>;
}

function Conversation({ thread, online, back, onSend, waiting, clock, day, remember, drafts, write, t }) {
  const [picked, pick] = useState(null);
  const history = useRef(null);
  const target = thread.pending.find((item) => item.id === picked) ?? thread.pending[0];
  const { latest, from } = thread;
  const items = [...thread.items].reverse();
  const stick = useRef(true);
  useEffect(() => {
    const node = history.current;
    if (stick.current) node.scrollTop = node.scrollHeight;
  }, [latest.id, latest.status, items.length, target?.id]);
  return (
    <section className="bw-thread" aria-label={sender(from)}>
      <div className="bw-contact">
        <button className="bw-back" type="button" onClick={back} aria-label={t("Back to conversations")}>
          <ArrowLeft size={18} />
        </button>
        <span className="bw-avatar"><UserRound size={19} /></span>
        <strong dir="auto">{sender(from)}</strong>
        {online && <span className="bw-online"><Wifi size={14} />{t("Connected")}</span>}
      </div>
      <div className="bw-history" role="log" aria-label={t("Conversation history")} ref={history}
        onScroll={(event) => {
          const node = event.currentTarget;
          stick.current = node.scrollHeight - node.clientHeight - node.scrollTop < 42;
        }}>
        {items.map((message, index) => {
          const date = day.format(message.received);
          const answered = ["accepted", "unknown", "sending"].includes(message.status);
          const replyTime = message.repliedAt ?? message.sentAt;
          return (
            <React.Fragment key={message.id}>
              {(!index || day.format(items[index - 1].received) !== date) && <span className="bw-day">{date}</span>}
              <div className="bw-bubble">
                <div dir="auto">{message.text}</div>
                <footer>
                  {message.status === "manual" && <span className="bw-warning"><Hand size={13} />{t("Needs a human")}</span>}
                  {message.expired && !answered && <span>{t("Reply window closed")}</span>}
                  {canReply(message) && thread.pending.length > 1 &&
                    <button type="button" aria-pressed={target?.id === message.id} disabled={waiting}
                      onClick={() => { remember(); pick(message.id); }}>
                      <Reply size={13} />{t("Reply")}
                    </button>}
                  <time>{clock.format(message.received)}</time>
                </footer>
              </div>
              {(message.reply || answered) && (
                <div className="bw-bubble bw-sent">
                  {message.auto && <strong><Bot size={14} />{t("AI reply")}</strong>}
                  {message.reply && <div dir="auto">{message.reply}</div>}
                  <footer>
                    <Delivery message={message} t={t} />
                    {Number.isFinite(replyTime) && <time>{clock.format(replyTime)}</time>}
                  </footer>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      {target ? (
        <ReplyBox key={target.id} message={target} text={drafts.get(target.id) || ""} t={t}
          locked={waiting || !online || thread.items.some((item) => item.status === "sending")}
          onChange={(text) => { remember(); pick(target.id); write(target.id, text); }} onSend={onSend} />
      ) : (
        <p className="bw-rest">{latest.expired && ["manual", "new"].includes(latest.status)
          ? t("The 24-hour reply window has closed.") : t("No messages awaiting a reply.")}</p>
      )}
    </section>
  );
}

function Conversations({ messages, current, setCurrent, waiting, online, refresh, send, t, lang }) {
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState(() => new Map());
  const contacts = groupMessages(messages);
  const active = contacts.find((thread) => thread.from === current);
  const thread = active || contacts[0];
  const query = search.trim().toLowerCase();
  const shown = contacts.filter((contact) => !query || sender(contact.from).toLowerCase().includes(query)
    || contact.items.some((message) => message.text.toLowerCase().includes(query)));
  const locale = lang === "ms" ? "ms-MY" : "en-MY";
  const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  function write(id, text) {
    setDrafts((prev) => {
      const next = new Map(prev);
      if (text) next.set(id, text);
      else next.delete(id);
      return next;
    });
  }
  return (
    <div className="bw-chats" data-reading={!!active}>
      <section className="bw-list" aria-label={t("Conversations")}>
        <div className="bm-line bw-top">
          <strong><MessagesSquare size={18} />{t("Inbox")}<b>{messages.filter(canReply).length}</b></strong>
          <button type="button" aria-label={t("Refresh")} title={t("Refresh")} disabled={waiting} onClick={refresh}>
            <RefreshCw size={16} />
          </button>
        </div>
        <label className="bw-search">
          <Search size={16} />
          <input type="search" value={search} aria-label={t("Search conversations")}
            onChange={(event) => setSearch(event.target.value)} placeholder={t("Search conversations")} />
        </label>
        <div className="bb-messages">
          {shown.map((contact) => (
            <button key={contact.from} type="button" aria-pressed={contact === thread}
              onClick={() => setCurrent(contact.from)}>
              <i className="bw-avatar"><UserRound size={18} /></i>
              <strong dir="auto">{sender(contact.from)}</strong>
              <time title={day.format(contact.latest.received)}>{clock.format(contact.latest.received)}</time>
              <span dir="auto">{contact.latest.text}</span>
              {contact.pending.length > 0 && <b>{contact.pending.length}</b>}
            </button>
          ))}
          {!shown.length && <p>{query ? t("No matching conversations.") : t("No conversations yet.")}</p>}
        </div>
      </section>
      {thread ? (
        <Conversation key={thread.from} {...{ thread, online, waiting, clock, day, drafts, write, t }}
          remember={() => setCurrent(thread.from)} back={() => setCurrent(null)}
          onSend={async (id, text) => { if (await send(id, text)) write(id, ""); }} />
      ) : (
        <div className="bw-welcome">
          <span className="bw-symbol"><MessageCircle size={30} /></span>
          <strong>{t("Your inbox is ready")}</strong>
          <p>{t("New direct messages will appear here while WhatsApp is connected.")}</p>
        </div>
      )}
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
                    }, true)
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
                "New direct messages will appear here while WhatsApp is connected.",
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
  openKnowledge,
  t,
  waiting,
}) {
  const item = products.find((p) => p.id === selectedId) || products[0];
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
              disabled={!selectProduct}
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
              "Automatic replies use relevant products from your saved catalog.",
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
      {openKnowledge && <button type="button" className="bw-link" onClick={() => openKnowledge()}>
        <BookOpen size={16} />{t("Knowledge base")}
      </button>}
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
          <button type="button" className="bw-link" disabled={waiting} onClick={saveProfile}>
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
  const href = data.baileys ? "#/whatsapp" : "#/module/" + props.integration + "/whatsapp";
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
              <h3>{t("WhatsApp AI")}</h3>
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
              {t("Switch inbox? Unsaved replies and settings will be cleared. This does not turn off automatic replies.")}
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
  mode, connectionName, connectionId, connectionRevision, openKnowledge,
  path, products = [], selectedId, selectProduct,
}) {
  const { t, lang } = useStudio();
  const [inbox, setInbox] = useState(null);
  const [automation, setAutomation] = useState(null);
  const [current, setCurrent] = useState(null);
  const [profileDraft, setProfile] = useState(null);
  const [verify, setVerify] = useState("");
  const [loadError, setLoadError] = useState(null);
  const [error, setError] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [disconnect, setDisconnect] = useState(false);
  const [version, setVersion] = useState(0);
  const sequence = useRef(0);
  const writing = useRef(false);
  const qr = mode === "baileys", unavailable = mode === "manual";
  const endpoint = path + (qr ? "baileys" : "inbox");
  const channel = inbox?.channel;
  const stamp = qr
    ? { revision: inbox?.revision }
    : channel && { revision: channel.revision, callback: channel.callback };
  const savedProfile = (qr ? inbox?.profile : channel?.profile) || "";
  const profile = profileDraft ?? savedProfile;
  const messages = inbox?.messages || [];
  const online = qr ? inbox?.status === "connected" : !!channel?.confirmed;
  const showChats = online || messages.length > 0;

  useEffect(() => {
    if (unavailable || waiting) return;
    const token = ++sequence.current;
    let timer, live = true;
    async function refresh() {
      const [result, settings] = await Promise.allSettled([api(endpoint), api(path + "automation")]);
      if (!live || token !== sequence.current) return;
      if (result.status === "fulfilled") {
        setInbox(result.value);
        if (!result.value.channel || result.value.channel.confirmed) setVerify("");
      }
      if (settings.status === "fulfilled") setAutomation(settings.value);
      setLoadError(result.reason || settings.reason || null);
      const state = result.value?.status;
      const poll = !qr ? 15000 : state === "connected" ? 4000
        : state === "qr" || state === "connecting" ? 1700 : 12000;
      timer = setTimeout(refresh, poll);
    }
    refresh();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [unavailable, waiting, endpoint, path, qr, version]);

  function refresh() {
    setError(null);
    setVersion((n) => n + 1);
  }

  async function update(operation, reset = false) {
    if (writing.current) return false;
    writing.current = true;
    ++sequence.current;
    setError(null);
    setWaiting(true);
    try {
      await operation();
      if (reset) setProfile(null);
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      writing.current = false;
      setWaiting(false);
      setVersion((n) => n + 1);
    }
  }

  function changeAutomation(enabled, selectedChannel) {
    return update(async () => {
      const status = await api(path + "automation", "POST", {
        enabled, channel: selectedChannel, connectionId, revision: connectionRevision,
      });
      setAutomation(status);
    });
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
        ...stamp, ...body, profile,
      });
      form.reset();
      if (result.verify) setVerify(result.verify);
    }, true);
  }

  async function send(id, text) {
    return update(async () => {
      const result = await api(path + (qr ? "baileys-reply" : "reply"), "POST", {
        ...stamp, id, text,
      });
      setInbox((old) => ({
        ...old,
        messages: old.messages.map((message) => message.id === id
          ? { ...message, status: result.status || "accepted", reply: text, auto: false }
          : message),
      }));
    });
  }

  const dirty = profile !== savedProfile;
  const saveProfile = dirty && (qr ? inbox : channel)
    ? () => update(async () => {
        const result = await api(endpoint, "PUT", { ...stamp, profile });
        if (qr) setInbox(result);
        else setInbox((previous) => ({ ...previous, channel: { ...previous.channel, profile } }));
      }, true)
    : undefined;
  const setup = qr ? (
    <Pair {...{ inbox, waiting, run, disconnect, setDisconnect, t }} />
  ) : unavailable ? (
    <p>{t("Open your personal Studio on this computer to link WhatsApp by QR.")}</p>
  ) : (
    <MetaSettings {...{
      channel, save, waiting, disconnect, setDisconnect, update, path,
      stamp, setCurrent, verify, t,
    }} />
  );
  return (
    <>
      <Err error={error || loadError} />
      <div className="bw-desk" data-chats={showChats}>
        <Automation
          key={JSON.stringify([channel?.callback, inbox?.number, connectionId, connectionRevision])}
          {...{ mode, online, connectionId, connectionName, connectionRevision, waiting, dirty, refresh, t }}
          status={unavailable ? { enabled: false } : automation} change={changeAutomation} />
        {showChats && <Conversations {...{
          messages, current, setCurrent, waiting, online, refresh, send, t, lang,
        }} />}
        <div className="bw-setup">
          {online && qr ? (
            <details className="bw-linked">
              <summary>
                <span><Smartphone size={17} />{t("Device linked")} · {sender(inbox.number || "Baileys")}</span>
                <ChevronDown size={16} />
              </summary>
              {setup}
            </details>
          ) : setup}
        </div>
        {!unavailable && <Knowledge {...{
          products, selectedId, selectProduct, profile, setProfile, saveProfile, openKnowledge, t, waiting,
        }} />}
      </div>
    </>
  );
}
