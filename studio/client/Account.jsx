import React, { useState } from "react";
import SystemSettings from "./SystemSettings";
import {
  useStudio,
  Brand,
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

export function Auth({ kind, id: inviteId }) {
  const { t, data, refresh, hosted, notify } = useStudio();
  const [code, setCode] = useState("");
  const invite = inviteId || sessionStorage.getItem("studio-invite") || "";
  const dest = invite ? "invite/" + invite : "dashboard";
  function next() {
    if (kind === "register") nav("onboarding");
    else if (kind === "recover") nav("login");
    else nav(dest);
  }
  if (code)
    return (
      <div className="auth-card">
        <span className="tile amber">
          <Icon name="key" />
        </span>
        <h2>{t("Save your recovery code")}</h2>
        <p>
          {t(
            "Keep this code in a safe place. It lets you reset your password.",
          )}
        </p>
        <code className="recovery">{code}</code>
        <Btn variant="primary" onClick={next}>
          {t("I saved my code")}
        </Btn>
      </div>
    );
  if (kind === "onboarding")
    return (
      <div className="auth-card">
        <Brand />
        <h1>{t("Make yourself at home.")}</h1>
        <p>{t("Choose the name your classmates will see.")}</p>
        <Form
          label="Enter workspace"
          onSubmit={async (b) => {
            await api("auth/onboard", "POST", b);
            await refresh();
            nav(dest);
          }}
        >
          <Field label={t("Display name")}>
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={data.user.name}
              autoComplete="off"
            />
          </Field>
        </Form>
      </div>
    );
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
              {t(data.chatGPT ? "Connect ChatGPT or an API key" : "Use my own API key")}
            </Btn>
            <Btn icon="login" onClick={() => nav("login")}>
              {t("Sign in")}
            </Btn>
            <Btn onClick={() => nav(hosted ? "login" : "register")}>
              {t("Create account")}
            </Btn>
          </div>
          <LinkBtn to="dashboard">{t("Explore workspace")}</LinkBtn>
        </div>
      </div>
    );
  const title =
    {
      login: "Sign in",
      register: "Create account",
      recover: "Recover account",
    }[kind] || "Sign in";
  if (hosted)
    return (
      <div className="auth-card">
        <Brand />
        <h1>{t(title)}</h1>
        <p>{t("Use your connected account to enter BuatanMalaysia AI.")}</p>
        <a
          className="btn primary"
          href={
            "/signin-with-chatgpt?return_to=" +
            encodeURIComponent("/#/" + (invite ? dest : "onboarding"))
          }
          target="_top"
        >
          {t("Continue with ChatGPT")}
        </a>
        <LinkBtn to="dashboard">{t("Back to workspace")}</LinkBtn>
      </div>
    );
  return (
    <div className="auth-card">
      <Brand />
      <h1>{t(title)}</h1>
      <p>
        {t(
          kind === "recover"
            ? "Use the recovery code saved when you created your account."
            : kind === "register"
              ? "Create a personal workspace for your projects."
              : "Continue to your BuatanMalaysia AI workspace.",
        )}
      </p>
      <Form
        label={title}
        icon={kind === "recover" ? "key" : "login"}
        onSubmit={async (b) => {
          const result = await api("auth/" + kind, "POST", {
            ...b,
            keepConnections: b.keepConnections === "on",
          });
          await refresh();
          if (result.recovery) setCode(result.recovery);
          else {
            notify("Signed in");
            next();
          }
        }}
      >
        {kind === "register" && (
          <Field label={t("Name")}>
            <input name="name" required autoComplete="name" maxLength={80} />
          </Field>
        )}
        <Field label={t("Email")}>
          <input type="email" required name="email" autoComplete="email" />
        </Field>
        {kind === "recover" && (
          <Field label={t("Recovery code")}>
            <input name="code" required autoComplete="off" />
          </Field>
        )}
        <Field label={t(kind === "recover" ? "New password" : "Password")}>
          <input
            name="password"
            type="password"
            required
            minLength={kind === "login" ? 1 : 10}
            autoComplete={
              kind === "login" ? "current-password" : "new-password"
            }
          />
        </Field>
        {(kind === "login" || kind === "register") &&
          data.user.role === "guest" &&
          data.connections.length > 0 && (
            <>
              <label className="keep-connections">
                <input
                  type="checkbox"
                  name="keepConnections"
                  defaultChecked={kind === "register"}
                />
                {t("Move my guest AI connections to this account")}
              </label>
              <small>
                {t(
                  "If unchecked, saved connections are removed when this guest session ends.",
                )}
              </small>
            </>
          )}
        {kind !== "login" && <small>{t("Use at least 10 characters.")}</small>}
      </Form>
      <div className="auth-links">
        {kind === "login" && (
          <LinkBtn to="connections">{t(data.chatGPT ? "Connect ChatGPT or an API key" : "Use my own API key")}</LinkBtn>
        )}
        {kind !== "login" && <LinkBtn to="login">{t("Sign in")}</LinkBtn>}
        {kind === "login" && (
          <>
            <LinkBtn to="register">{t("Create account")}</LinkBtn>
            <LinkBtn to="recover">{t("Forgot password?")}</LinkBtn>
          </>
        )}
      </div>
    </div>
  );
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
  const { t, data, theme, setTheme, lang, setLang, refresh, hosted, notify } =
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
                {t(data.chatGPT ? "Connect ChatGPT or an API key" : "Use my own API key")}
              </Btn>
              <Btn onClick={() => nav("login")}>{t("Sign in")}</Btn>
              <Btn onClick={() => nav("register")}>{t("Create account")}</Btn>
            </div>
          ) : (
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
      </div>
      {data.user.role !== "guest" && (
        <div className="actions">
          <Btn
            icon="logout"
            onClick={async () => {
              await api("auth/logout", "POST");
              if (hosted) {
                location.assign("/signout-with-chatgpt?return_to=/");
              } else {
                location.hash = "/welcome";
                location.reload();
              }
            }}
          >
            {t("Sign out")}
          </Btn>
        </div>
      )}
    </>
  );
}
export function Help() {
  const { t, newProject } = useStudio();
  return (
    <>
      <PageHead
        title={t("Learning resources")}
        sub={t("A guide to the BuatanMalaysia AI workspace.")}
      />
      <div className="guide surface pad">
        <h2>{t("Your first browser project")}</h2>
        {[
          [
            "projects",
            "Create a project",
            "Give it a name, choose a template, and describe your goal.",
          ],
          [
            "chat",
            "Build with the assistant",
            "Choose a permitted model and mode. Describe a change, review the proposal, and apply it.",
          ],
          [
            "preview",
            "Run your preview",
            "Use Build to try your project. Switch between desktop and mobile to check its layout.",
          ],
          [
            "code",
            "Edit and export",
            "Open Code to edit your files. Save your changes and download a ZIP from Export.",
          ],
        ].map(([icon, title, body]) => (
          <div className="guide-row" key={title}>
            <span className="tile blue">
              <Icon name={icon} />
            </span>
            <div>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </div>
          </div>
        ))}
        <Btn variant="primary" icon="plus" onClick={() => newProject("blank")}>
          {t("Create project")}
        </Btn>
      </div>
      <div className="surface pad info-block">
        <Brand />
        <p>{t("Build Locally. Innovate Globally. · By HAX Venture")}</p>
        <p>
          {t(
            "The studio uses CodeMirror, React, Vinext, Lucide, and the Vercel AI SDK.",
          )}
        </p>
        <a
          className="text-btn"
          href="/notices.txt"
          target="_blank"
          rel="noreferrer"
        >
          {t("Open-source notices")}
        </a>
      </div>
    </>
  );
}
