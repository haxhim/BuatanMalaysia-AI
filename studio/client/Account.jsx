import React, { useState } from "react";
import { Eye, EyeOff, ExternalLink } from "lucide-react";
import { InstitutionActions } from "./Classrooms";
import SystemSettings from "./SystemSettings";
import {
  useStudio,
  Brand,
  Err,
  Btn,
  Form,
  Field,
  PageHead,
  Icon,
  nav,
  api,
  roles,
  LinkBtn,
  Busy,
  LoadError,
  useLoad,
} from "./ui";

function BumaSignIn({ intent, dest }) {
  const { t, data, refresh, notify } = useStudio();
  const [attempt, retry] = useState(0);
  const [flow, setFlow] = useState(null);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [visible, toggle] = useState(false);

  const finish = React.useCallback(async () => {
    const account = await refresh();
    const project = sessionStorage.getItem("studio-sign-in-project");
    sessionStorage.removeItem("studio-sign-in-project");
    const resume =
      dest === "dashboard" && account.projects.some((p) => p.id === project);
    notify("Signed in");
    window.location.replace(
      "#/" + (resume ? "project/" + project + "/deploy" : dest),
    );
  }, [dest, notify, refresh]);

  React.useEffect(() => {
    let live = true,
      current,
      timer;
    async function poll() {
      try {
        const result = await api("auth/buma-poll", "POST", {
          handle: current.handle,
        });
        if (!live) return;
        if (result.status === "confirm") setConfirm(result);
        else if (result.status === "signed-in") await finish();
        else timer = setTimeout(poll, 1800);
      } catch (err) {
        if (live) setError(err);
      }
    }
    async function start() {
      try {
        current = await api("auth/buma-start", "POST", { intent });
        if (!live) return;
        setFlow(current);
        window.open(current.url, "_blank", "noopener,noreferrer");
        timer = setTimeout(poll, 1200);
      } catch (err) {
        if (live) setError(err);
      }
    }
    timer = setTimeout(start, 0);
    return () => {
      live = false;
      clearTimeout(timer);
      if (current)
        api("auth/buma-cancel", "POST", { handle: current.handle }).catch(
          () => {},
        );
    };
  }, [intent, attempt, finish]);

  const title =
    intent === "register"
      ? "Create account"
      : intent === "recover"
        ? "Recover account"
        : "Sign in";
  return (
    <section className="auth-card buma-auth">
      <Brand />
      <h1>{t(confirm ? "Link this workspace" : title)}</h1>
      {error ? (
        <Err error={error} />
      ) : confirm ? (
        <>
          <p>{t("Continue with this Buma account")}</p>
          <strong>{confirm.email}</strong>
          <Form
            label="Continue to Studio"
            onSubmit={async (values) => {
              const result = await api("auth/buma-poll", "POST", {
                handle: flow.handle,
                confirm: true,
                proof: values.proof,
                keepConnections: values.keepConnections === "on",
              });
              if (result.status === "signed-in") await finish();
            }}
          >
            {confirm.proofNeeded && (
              <>
                <p>
                  {t(
                    "To link your existing projects, verify your old Studio account once. This stays on your device.",
                  )}
                </p>
                <div>
                  <label htmlFor="studio-proof">
                    {t("Previous Studio password or recovery code")}
                  </label>
                  <div className="studio-proof">
                    <input
                      id="studio-proof"
                      type={visible ? "text" : "password"}
                      required
                      name="proof"
                      maxLength={200}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      aria-label={t(
                        visible ? "Hide password" : "Show password",
                      )}
                      onClick={() => toggle(!visible)}
                    >
                      {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            )}
            {confirm.importing && (
              <p>
                {t("Your guest work will move to this account on this device.")}
              </p>
            )}
            {data.user.role === "guest" && data.connections.length > 0 && (
              <>
                <label className="keep-connections">
                  <input type="checkbox" name="keepConnections" />
                  {t("Move my guest AI connections to this account")}
                </label>
                <small>
                  {t(
                    "If unchecked, saved connections are removed when this guest session ends.",
                  )}
                </small>
              </>
            )}
          </Form>
        </>
      ) : flow ? (
        <>
          <p role="status">
            {t(
              "Finish signing in with Buma in your browser. Check that both screens show the same code.",
            )}
          </p>
          <div className="studio-match">
            {flow.handle.slice(0, 4).toUpperCase()} ·{" "}
            {flow.handle.slice(4, 8).toUpperCase()}
          </div>
          <a
            className="btn primary"
            href={flow.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Open Buma in browser")} <ExternalLink size={16} />
          </a>
          <small>
            {t("Studio will continue automatically after approval.")}
          </small>
        </>
      ) : (
        <p role="status">{t("Opening Buma Platform…")}</p>
      )}
      <div className="auth-links">
        <LinkBtn to="dashboard">{t("Back to workspace")}</LinkBtn>
        {(error || confirm) && (
          <Btn
            onClick={() => {
              setError(null);
              setFlow(null);
              setConfirm(null);
              toggle(false);
              retry((n) => n + 1);
            }}
          >
            {t("Start again")}
          </Btn>
        )}
      </div>
    </section>
  );
}

export function Auth({ kind, id: inviteId }) {
  const { t, data } = useStudio();
  const invite = inviteId || sessionStorage.getItem("studio-invite") || "";
  const dest = invite ? "invite/" + invite : "dashboard";
  if (kind === "welcome")
    return (
      <div className="welcome">
        <div className="welcome-art" />
        <div className="auth-card">
          <Brand />
          <h1>{t("Build your ideas with BuatanMalaysia AI.")}</h1>
          <p>
            {t(
              "Learn programming, create applications, and bring your ideas to life with AI assistance.",
            )}
          </p>
          <div className="actions">
            <Btn
              variant="primary"
              icon="key"
              onClick={() => nav("connections")}
            >
              {t(
                data.chatGPT
                  ? "Connect ChatGPT or an API key"
                  : "Use my own API key",
              )}
            </Btn>
            <Btn icon="login" onClick={() => nav("login")}>
              {t("Sign in")}
            </Btn>
            <Btn onClick={() => nav("register")}>{t("Create account")}</Btn>
          </div>
          <LinkBtn to="dashboard">{t("Explore workspace")}</LinkBtn>
        </div>
      </div>
    );
  return <BumaSignIn intent={kind} dest={dest} />;
}
export function Invite({ id }) {
  const { t, data, refresh } = useStudio(),
    { data: inv, error, reload } = useLoad("invites/" + id);
  React.useEffect(() => {
    sessionStorage.setItem("studio-invite", id);
  }, [id]);
  if (error) return <LoadError error={error} reload={reload} />;
  if (!inv) return <Busy />;
  return (
    <div className="auth-card">
      <span className="tile blue">
        <Icon name="classrooms" />
      </span>
      <h1>{t("You’re invited")}</h1>
      <p>
        {inv.classroom || inv.institution} · {t(roles[inv.role])}
      </p>
      {data.user.role === "guest" ? (
        <>
          <p>{t("Sign in with the email address on your invitation.")}</p>
          <Btn variant="primary" onClick={() => nav("login")}>
            {t("Sign in")}
          </Btn>
          <LinkBtn to="register">{t("Create account")}</LinkBtn>
        </>
      ) : (
        <Form
          label="Accept invitation"
          onSubmit={async () => {
            const r = await api("invites/" + id, "POST");
            sessionStorage.removeItem("studio-invite");
            await refresh();
            nav(r.classroom ? "classroom/" + r.classroom : "dashboard");
          }}
        />
      )}
    </div>
  );
}
export function Settings() {
  const { t, data, theme, setTheme, lang, setLang, refresh, notify } =
    useStudio();
  return (
    <>
      <PageHead title={t("Account settings")} sub="BuatanMalaysia AI" />
      <div className="settings-grid">
        <section className="surface pad">
          <h2>{t("Profile")}</h2>
          <p>
            {data.user.email || t("You are using a private guest workspace.")}
          </p>
          <span className="pill">{t(roles[data.user.role])}</span>
          {data.user.role === "guest" ? (
            <div className="actions">
              <Btn
                variant="primary"
                icon="key"
                onClick={() => nav("connections")}
              >
                {t(
                  data.chatGPT
                    ? "Connect ChatGPT or an API key"
                    : "Use my own API key",
                )}
              </Btn>
              <Btn onClick={() => nav("login")}>{t("Sign in")}</Btn>
              <Btn onClick={() => nav("register")}>{t("Create account")}</Btn>
            </div>
          ) : data.user.buma ? (
            <div className="actions">
              <a
                className="link-btn"
                href="https://platform.buma-ai.com/?view=account"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("Manage Buma account")} <ExternalLink size={15} />
              </a>
            </div>
          ) : (
            <>
              <Btn icon="login" onClick={() => nav("login")}>
                {t("Link Buma account")}
              </Btn>
              <Form
                label="Save profile"
                onSubmit={async (b) => {
                  await api("auth/onboard", "POST", b);
                  await refresh();
                  notify("Saved");
                }}
              >
                <Field label={t("Display name")}>
                  <input name="name" defaultValue={data.user.name} required />
                </Field>
              </Form>
            </>
          )}
        </section>
        <section className="surface pad">
          <h2>{t("Preferences")}</h2>
          <div className="form">
            <Field label={t("Language")}>
              <select value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="en" lang="en">
                  English
                </option>
                <option value="ms" lang="ms">
                  Bahasa Melayu
                </option>
              </select>
            </Field>
            <Field label={t("Appearance")}>
              <select value={theme} onChange={(e) => setTheme(e.target.value)}>
                <option value="light">{t("Light")}</option>
                <option value="dark">{t("Dark")}</option>
              </select>
            </Field>
          </div>
        </section>
        <SystemSettings />
        <InstitutionActions />
        <a
          className="text-btn"
          href="/notices.txt"
          target="_blank"
          rel="noreferrer"
        >
          {t("Open-source notices")}
        </a>
      </div>
      {data.user.role !== "guest" && (
        <div className="actions">
          <Btn
            icon="logout"
            onClick={async () => {
              await api("auth/logout", "POST");
              location.hash = "/welcome";
              location.reload();
            }}
          >
            {t("Sign out")}
          </Btn>
        </div>
      )}
    </>
  );
}
