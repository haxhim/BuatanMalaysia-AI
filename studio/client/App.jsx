"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Studio,
  translator,
  useStudio,
  LanguageSwitch,
  preferredLanguage,
  templateInfo,
  Icon,
  Tool,
  Brand,
  Btn,
  Modal,
  Err,
  Busy,
  api,
  nav,
  Empty,
} from "./ui";
import { Dashboard, Projects, NewProject } from "./Dashboard";
import { Automation } from "./automation/Automation";
import { Auth, Help, Settings, Invite } from "./Account";
import { Classrooms, Classroom, Assignment } from "./Classrooms";
import { Admin } from "./Admin";
import { Workspace } from "./Workspace";
import { StudioUpdateNotice } from "./StudioUpdates";
import { Connections, connectionName } from "./Connections";

import { BusinessShortcut, Integrations, ModulePage, ModuleIcon } from "./Integrations";

const labels = {
  integrations: "Integrations",
  module: "Modules",
  business: "Buma Business",
  whatsapp: "WhatsApp AI",
  dashboard: "Dashboard",
  projects: "My projects",
  automation: "Buma Automation",
  classrooms: "My classrooms",
  assignments: "Assignments",
  templates: "Templates",
  help: "Learning resources",
  settings: "Account settings",
  admin: "Administration",
  connections: "AI connections",
  classroom: "Classroom",
  assignment: "Assignment",
  invite: "Invitation",
  welcome: "Welcome",
  login: "Sign in",
  register: "Create account",
  recover: "Recover account",
  onboarding: "Onboarding",
  project: "Builder",
  preview: "Preview",
};
const getRoute = () =>
  window.location.hash.replace(/^#\/?/, "").split("?")[0] || "dashboard";
function SearchBox({ close }) {
  const { t, data } = useStudio();
  const [q, set] = useState("");
  const items = [
    ...data.projects.map((v) => [
      v.sample && templateInfo[v.template]
        ? t(templateInfo[v.template].name)
        : v.name,
      "project/" + v.id,
      "projects",
    ]),
    ...(data.integrations || []).map((m) => [
      m.name,
      "module/" + m.id,
      "integrations",
    ]),
    ...data.classrooms.map((v) => [v.name, "classroom/" + v.id, "classrooms"]),
    ...data.assignments.map((v) => [
      v.title,
      "assignment/" + v.id,
      "assignments",
    ]),
    ...[
      "dashboard",
      "projects",
      "automation",
      "templates",
      "integrations",
      "classrooms",
      "assignments",
      "help",
      "connections",
      "settings",
      ...(data.user.role === "admin" ? ["admin"] : []),
    ].map((k) => [t(labels[k]), k, k]),
  ]
    .filter((x) => x[0].toLowerCase().includes(q.toLowerCase()))
    .slice(0, 18);
  return (
    <Modal title={t("Search workspace")} close={close}>
      <label className="filter">
        <Icon name="search" />
        <input
          autoFocus
          aria-label={t("Search workspace")}
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder={t("Search projects, classrooms, or pages…")}
        />
      </label>
      <div className="action-list search-results">
        {items.map(([n, to, i]) => (
          <button
            key={to}
            onClick={() => {
              close();
              nav(to);
            }}
          >
            <Icon name={i} />
            {n}
            <Icon name="right" size={14} />
          </button>
        ))}
      </div>
      {!items.length && (
        <Empty
          title={t("No results")}
          detail={t("Try a different search term.")}
        />
      )}
    </Modal>
  );
}
function Sidebar({ page, close }) {
  const activeId = getRoute().split("/")[1];
  const { t, data } = useStudio();
  const guest = data.user.role === "guest",
    current =
      { classroom: "classrooms", assignment: "assignments" }[page] || page;
  const selected =
    data.personalAI &&
    data.connections.find((c) => c.id === data.preferredConnection);
  const links = (items) =>
    items.map((k) => (
      <a
        key={k}
        className={"nav-item " + (current === k ? "selected" : "")}
        href={"#/" + k}
        aria-current={current === k ? "page" : undefined}
        onClick={close}
      >
        <Icon name={k} size={19} />
        <span>{t(labels[k])}</span>
        {k === "projects" && data.projects.length > 0 && (
          <span className="nav-count">{data.projects.length}</span>
        )}
      </a>
    ));
  return (
    <>
      <div className="side-brand">
        <a href="#/dashboard" onClick={close}>
          <Brand />
        </a>
        <button
          className="mobile-close tool"
          aria-label={t("Close navigation")}
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </div>
      <div
        className={
          "side-navigation" + (data.integrations?.length ? " has-modules" : "")
        }
      >
        <div className="nav-group">
          <p>{t("Workspace")}</p>
          {links(["dashboard", "projects", "templates", "automation"])}
        </div>
        <div className="nav-group">
          <p>{t("Resources")}</p>
          {links([
            "classrooms",
            "assignments",
            "integrations",
            "help",
            ...(data.personalAI || data.connections.length
              ? ["connections"]
              : []),
          ])}
        </div>
        {data.integrations?.length > 0 && (
          <div className="nav-group">
            <p>{t("Modules")}</p>
            {data.integrations.map((m) => {
              const active =
                (page === "module" && activeId === m.id) ||
                (["business", "whatsapp"].includes(page) &&
                  m.workspace === "business" && !!m.websites);
              return (
                <a
                  key={m.id}
                  title={m.name}
                  className={"nav-item" + (active ? " selected" : "")}
                  aria-current={active ? "page" : undefined}
                  href={"#/module/" + m.id}
                  onClick={close}
                >
                  <ModuleIcon workspace={m.workspace} size={19} />
                  <span>{m.name}</span>
                </a>
              );
            })}
          </div>
        )}
        {data.user.role === "admin" && (
          <div className="nav-group">
            <p>{t("Management")}</p>
            {links(["admin"])}
          </div>
        )}
      </div>
      <div className="side-bottom">
        <div className="quota">
          <div>
            <span className="quota-icon">
              <Icon name="zap" size={16} />
            </span>
            <strong>
              {t(guest || selected ? "AI connection" : "AI allowance")}
            </strong>
          </div>
          {guest || selected ? (
            <>
              <p>
                {selected
                  ? connectionName(selected) + " · " + (selected.modelName || selected.model)
                  : t("Build without signing in.")}
              </p>
              <a href="#/connections" onClick={close}>
                {t(selected ? "Manage connections" : data.chatGPT ? "Connect ChatGPT or an API key" : "Use my own API key")}{" "}
                <Icon name="right" size={13} />
              </a>
            </>
          ) : (
            <>
              <p>
                {Math.max(0, data.usage.limit - data.usage.used)} /{" "}
                {data.usage.limit} {t("requests left")}
              </p>
              <progress
                value={data.usage.used}
                max={Math.max(1, data.usage.limit)}
              />
            </>
          )}
        </div>
        {guest && (
          <a className="nav-item" href="#/login" onClick={close}>
            <Icon name="login" size={19} />
            <span>{t("Sign in")}</span>
          </a>
        )}
        {links(["settings"])}
        <div className="operator">
          <span className="operator-mark">H</span>
          <span>{t("By HAX Venture")}</span>
        </div>
      </div>
    </>
  );
}
function Shell({ route, offline, children }) {
  const { t, data, theme, setTheme } = useStudio(),
    [drawer, setDrawer] = useState(false),
    [search, setSearch] = useState(false),
    [compact, setCompact] = useState(false),
    [keyLabel, setKey] = useState("Ctrl K");
  const page = route.split("/")[0];
  const drawerTrigger = useRef(null);
  useEffect(() => {
    setDrawer(false);
    setSearch(false);
  }, [route]);
  useEffect(() => {
    setKey(/Mac|iPhone|iPad/i.test(navigator.platform) ? "⌘ K" : "Ctrl K");
    const f = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  return (
    <div className={"app-shell " + (compact ? "compact-side" : "")} data-screen={page}>
      <aside className="sidebar">
        <Sidebar page={page} close={() => setDrawer(false)} />
      </aside>
      {drawer && (
        <Modal
          title={t("Navigation")}
          close={() => {
            setDrawer(false);
            drawerTrigger.current?.focus();
          }}
        >
          <div className="drawer-links">
            <Sidebar page={page} close={() => setDrawer(false)} />
          </div>
        </Modal>
      )}
      <div className="main-column">
        <header className="topbar">
          <button
            className="tool"
            ref={drawerTrigger}
            aria-label={t("Toggle navigation")}
            onClick={() => {
              if (matchMedia("(max-width: 850px)").matches) setDrawer(true);
              else setCompact(!compact);
            }}
          >
            <Icon name="sidebar" size={18} />
          </button>
          <a
            className="topbar-brand"
            href="#/dashboard"
            aria-label={t("Back to dashboard")}
          >
            <Brand markBelow={360} />
          </a>
          <i className="vline" />
          {page === "dashboard" ? (
            <h1 className="workspace-title">{t("Workspace overview")}</h1>
          ) : <>
          <span className="crumb">{t("Workspace")}</span>
          <Icon name="right" size={13} />
          <strong>
            {(page === "module" &&
              data.integrations?.find((m) => m.id === route.split("/")[1])
                ?.name) ||
              t(labels[page] || "Workspace")}
          </strong>
          </>}
          <div className="topbar-right">
            <button className="search-button" aria-label={t("Search workspace")} onClick={() => setSearch(true)}>
              <Icon name="search" size={15} />
              <span>{t("Search workspace")}</span>
              <kbd>{keyLabel}</kbd>
            </button>
            <LanguageSwitch />
            <Tool
              icon={theme === "light" ? "sun" : "moon"}
              label={t("Switch theme")}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            />
            <i className="vline" />
            <StudioUpdateNotice />
            <button
              className="avatar"
              aria-label={t("Account settings")}
              title={data.user.name}
              onClick={() => nav("settings")}
            >
              {data.user.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((v) => v[0])
                .join("")
                .toUpperCase()}
            </button>
          </div>
        </header>
        {offline && (
          <div className="connection-bar">
            <Icon name="offline" />
            {t("Connection lost. Reconnect and try again.")}
          </div>
        )}
        <main
          className={
            "main-content " + (page === "automation" ? "automation-page " : "") +
            ([
              "login",
              "register",
              "welcome",
              "recover",
              "onboarding",
              "invite",
            ].includes(page)
              ? "auth-layout"
              : "")
          }
        >
          {children}
        </main>
      </div>
      {search && <SearchBox close={() => setSearch(false)} />}
    </div>
  );
}
async function bootstrap() {
  const s = await api("auth/session");
  if (!s.user) await api("auth/guest", "POST");
  return api("overview");
}
let pendingBoot = null;
export default function App() {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [route, setRoute] = useState("dashboard"),
    [theme, changeTheme] = useState("light"),
    [lang, changeLang] = useState("en"),
    [offline, setOffline] = useState(false),
    [toast, setToast] = useState(""),
    [creating, setCreating] = useState(""),
    [moduleRequest, setModuleRequest] = useState(null),
    [boot, setBoot] = useState(0);
  const startDraft = useRef(null);
  const last = useRef("dashboard"),
    guard = useRef(null),
    toastTimer = useRef(null),
    t = useMemo(() => translator(lang), [lang]);
  const refresh = useCallback(async () => {
    const d = await api("overview");
    setData(d);
    return d;
  }, []);
  const notify = useCallback((s) => {
    setToast(s);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3600);
  }, []);
  const setLang = useCallback((l) => {
      changeLang(l);
      localStorage.setItem("studio-lang", l);
    }, []),
    setTheme = useCallback((v) => {
      changeTheme(v);
      localStorage.setItem("studio-theme", v);
    }, []);
  useEffect(() => {
    changeTheme(
      localStorage.getItem("studio-theme") === "dark" ? "dark" : "light",
    );
    const entry = new URL(window.location.href);
    const requestedLanguage = entry.searchParams.get("lang");
    if (requestedLanguage === "ms" || requestedLanguage === "en") {
      localStorage.setItem("studio-lang", requestedLanguage);
      entry.searchParams.delete("lang");
      history.replaceState(
        null,
        "",
        entry.pathname + entry.search + entry.hash,
      );
    }
    changeLang(preferredLanguage());
    last.current = getRoute();
    setRoute(last.current);
    const hash = () => {
      const next = getRoute();
      if (guard.current && next !== last.current && !guard.current()) {
        history.replaceState(null, "", "#/" + last.current);
        return;
      }
      last.current = next;
      setRoute(next);
      setModuleRequest((draft) =>
        draft && next.split("/")[1] === draft.id && next.startsWith("project/")
          ? draft
          : null,
      );
      setCreating("");
      window.scrollTo(0, 0);
    };
    const network = () => setOffline(!navigator.onLine);
    const expired = () => {
      startDraft.current = null;
      setError("Your session has expired. Sign in again to continue.");
      setData(null);
    };
    window.addEventListener("hashchange", hash);
    window.addEventListener("online", network);
    window.addEventListener("offline", network);
    window.addEventListener("studio-expired", expired);
    network();
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
      window.removeEventListener("studio-expired", expired);
      clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
    document.title =
      "BuatanMalaysia AI · " + t(labels[route.split("/")[0]] || "Workspace");
  }, [theme, lang, route, t]);
  useEffect(() => {
    let live = true;
    setError("");
    if (!pendingBoot)
      pendingBoot = bootstrap().finally(() => {
        pendingBoot = null;
      });
    pendingBoot
      .then((d) => {
        if (live) setData(d);
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [boot]);
  const ctx = {
    data,
    t,
    theme,
    setTheme,
    lang,
    setLang,
    refresh,
    notify,
    newProject: setCreating,
    setModuleRequest,
    startDraft,
    hosted: data?.hosted,
    guard,
  };
  if (!data)
    return (
      <Studio.Provider value={ctx}>
        <div className="boot">
          <Brand />
          <LanguageSwitch />
          {error ? (
            <>
              <Err error={error} />
              <Btn
                onClick={() => {
                  if (error.includes("expired")) nav("login");
                  setBoot((n) => n + 1);
                }}
              >
                {t("Continue")}
              </Btn>
            </>
          ) : (
            <Busy />
          )}
        </div>
      </Studio.Provider>
    );
  const [page, id, section] = route.split("/");
  let content;
  if (page === "project" || page === "preview")
    content = (
      <Workspace
        key={page + id}
        id={id}
        initialRequest={
          moduleRequest?.owner === data.user.id && moduleRequest.id === id
            ? moduleRequest
            : null
        }
        standalone={page === "preview"}
        showDeployment={page === "project" && section === "deploy"}
      />
    );
  else {
    switch (page) {
      case "projects":
        content = <Projects />;
        break;
      case "automation":
        content = <Automation key={data.user.id} />;
        break;
      case "integrations":
        content = <Integrations mine={id === "installed"} key={data.user.id} />;
        break;
      case "module":
        content = (
          <ModulePage id={id} section={section} key={data.user.id + id} />
        );
        break;
      case "business":
      case "whatsapp":
        content = <BusinessShortcut section={page} key={data.user.id} />;
        break;
      case "templates":
        content = <Projects templates />;
        break;
      case "classrooms":
      case "assignments":
        content = (
          <Classrooms key={page} assignments={page === "assignments"} />
        );
        break;
      case "classroom":
        content = <Classroom key={id} id={id} />;
        break;
      case "assignment":
        content = <Assignment key={id} id={id} />;
        break;
      case "admin":
        content = <Admin />;
        break;
      case "connections":
        content = <Connections />;
        break;
      case "settings":
        content = <Settings />;
        break;
      case "help":
        content = <Help />;
        break;
      case "invite":
        content = <Invite id={id} />;
        break;
      case "welcome":
      case "login":
      case "recover":
      case "register":
      case "onboarding":
        content = <Auth key={page} kind={page} />;
        break;
      default:
        content = <Dashboard />;
    }
    content = (
      <Shell route={route} offline={offline}>
        {content}
      </Shell>
    );
  }
  return (
    <Studio.Provider value={ctx}>
      {content}
      {creating && (
        <NewProject initial={creating} close={() => setCreating("")} />
      )}
      {toast && (
        <div role="status" className="toast">
          <Icon name="info" size={16} />
          {t(toast)}
        </div>
      )}
    </Studio.Provider>
  );
}
