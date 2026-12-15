import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  Puzzle,
  Sparkles,
  Sun,
  Radio,
  GraduationCap,
  Store,
  ChevronRight,
  ArrowUpRight,
  ArrowLeft,
  Search,
  RefreshCw,
  Power,
  Trash2,
  BookOpenCheck,
  Shuffle,
  Check,
  GalleryHorizontal,
  Layers3,
  CalendarCheck2,
  WalletCards,
  ListOrdered,
  PanelsTopLeft,
  FileJson,
  Globe,
  ShieldCheck,
} from "lucide-react";
import {
  Btn,
  Busy,
  Empty,
  Err,
  Field,
  Form,
  LinkBtn,
  LoadError,
  Modal,
  PageHead,
  api,
  nav,
  useLoad,
  useStudio,
} from "./ui";
import { moduleDocument } from "../shared/module-project.js";
import Kids from "./modules/kids";
import Teens from "./modules/teens";
import Uni from "./modules/uni";
import Business from "./modules/business";
import { businessTools } from "./business/BusinessTools";
import { useBusinessLibrary } from "./business/useBusinessLibrary";
import { websiteModules } from "../shared/maker-kinds.js";
import businessPack from "../shared/buma-business.json";
import "./business/BusinessDashboard.css";
import ModuleArt from "./ModuleArt";
import { MakerShelf } from "./ModuleBuilder";
import WebsiteTemplates from "./WebsiteTemplates";
import "./integrations.css";

const origin = "haxhim/Buma-Marketplace";
const panels = {
  kids: Kids,
  teens: Teens,
  uni: Uni,
  business: Business,
  marketing: Business,
  accounting: Business,
};
const categories = {
  kids: "Holiday adventures",
  teens: "Creative lab",
  uni: "Campus lab",
  business: "Business hub",
  learn: "Learning studio",
  accounting: "Sales and expenses",
  marketing: "Content planner",
};
const types = {
  quiz: ["Quiz", BookOpenCheck],
  cards: ["Flashcards", GalleryHorizontal],
  checklist: ["Checklist", CalendarCheck2],
  board: ["Project board", PanelsTopLeft],
  budget: ["Budget lab", WalletCards],
  sequence: ["Sequencing", ListOrdered],
};
const order = ["kids", "teens", "uni", "business"];
const tag = (p) => [p.source, p.manifest.id].join(":");
function matches(manifest, query, websites = []) {
  const { name, summary, templates } = manifest;
  const haystack = [
    name,
    ...Object.values(summary),
    ...[...templates, ...(manifest.builders || []), ...websites].flatMap((v) => [
      v.activity || v.kind,
      ...Object.values(v.name),
      ...Object.values(v.goal),
    ]),
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((part) => haystack.includes(part));
}
export function ModuleIcon({ workspace, size = 20 }) {
  const Symbol =
    { kids: Sun, teens: Radio, uni: GraduationCap, business: Store }[
      workspace
    ] || Puzzle;
  return <Symbol size={size} aria-hidden="true" strokeWidth={1.85} />;
}
function BuildGallery({ pack, value }) {
  const { t } = useStudio();
  const [query, setQuery] = useState("");
  const list = pack.manifest.builders.filter((v) =>
    matches({ name: "", summary: {}, templates: [v] }, query),
  );
  return (
    <>
      <div className="mk-search">
        <SearchField query={query} setQuery={setQuery} />
      </div>
      {list.length ? (
        <MakerShelf pack={pack} value={value} list={list} />
      ) : (
        <Empty icon="search" title={t("No matching projects")} />
      )}
    </>
  );
}
function SearchField({ query, setQuery }) {
  const { t } = useStudio();
  return (
    <label className="mx-search">
      <Search size={18} aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("Search modules or projects")}
        aria-label={t("Search modules or projects")}
      />
    </label>
  );
}
function Source({ source }) {
  const { t } = useStudio();
  return source === "local" ? (
    <span className="mx-source">
      <FileJson size={14} />
      {t("Local file")}
    </span>
  ) : (
    <a
      className="mx-source"
      href={"https://github.com/" + source}
      target="_blank"
      rel="noreferrer"
    >
      {source === origin ? <ShieldCheck size={15} /> : <Globe size={15} />}
      {source}
      <ArrowUpRight size={13} />
    </a>
  );
}
function IntegrationImport({ close, received }) {
  const { t } = useStudio();
  const [file, setFile] = useState(null);
  return (
    <Modal title={t("Add from another source")} close={close}>
      <Form
        key={file?.name || "repo"}
        label="Review modules"
        icon="search"
        onSubmit={async ({ repo }) => {
          let body = { repository: repo };
          if (file) {
            if (file.size > 65536)
              throw new Error("Use a buma.json file of 64 KiB or less.");
            try {
              body = { manifest: JSON.parse(await file.text()) };
            } catch {
              throw new Error("Choose a valid Buma module manifest.");
            }
          }
          const result = await api("integrations/review", "POST", body);
          if (!result.modules.length)
            throw new Error("No Buma modules were found in this repository.");
          received(result);
        }}
      >
        <p>
          {t(
            "Use a public GitHub repository with a buma.json file at its root or in each module folder.",
          )}
        </p>
        {!file && (
          <Field label={t("GitHub repository")}>
            <input
              name="repo"
              autoFocus
              placeholder="https://github.com/owner/repository"
              required
              maxLength={200}
            />
          </Field>
        )}
        {file ? (
          <Btn icon="close" onClick={() => setFile(null)}>
            {file.name}
          </Btn>
        ) : (
          <Field label={t("Or select a local file")}>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => setFile(e.target.files[0] || null)}
            />
          </Field>
        )}
        <small>
          {t(
            "Only module data is imported. Repository scripts never run in Studio.",
          )}
        </small>
      </Form>
    </Modal>
  );
}
function InstallReview({ pack, current, close, submit }) {
  const { t, lang } = useStudio(),
    { manifest: m } = pack;
  return (
    <Modal title={m.name} close={close}>
      <Form
        label={current ? "Update module" : "Install module"}
        icon="integrations"
        onSubmit={submit}
      >
        <div className={"mx-review mx-" + m.theme}>
          <div className="mx-split">
            <Source source={pack.source} />
            <small>v{m.version}</small>
          </div>
          <p>{m.summary[lang]}</p>
          <strong>
            {m.builders?.length
              ? m.builders.length + " " + t("AI projects")
              : t(categories[m.workspace])}{" "}
            · {m.templates.length}{" "}
            {t(m.builders ? "activities" : "project templates")}
            {pack.websites && <> · {pack.websites.length} {t("website templates")}</>}
          </strong>
          {m.builders && (
            <ul>
              {m.builders.map((v) => (
                <li key={v.kind}>{v.name[lang]}</li>
              ))}
            </ul>
          )}
          <ul>
            {m.templates.map((v) => (
              <li key={v.id}>{v.name[lang]}</li>
            ))}
          </ul>
          {pack.websites && (
            <details>
              <summary>{t("Website templates")}</summary>
              <ul>{pack.websites.map((site) => <li key={site.id}>{site.name[lang]}</li>)}</ul>
            </details>
          )}
          <small>
            {t(
              "Adds a page to your sidebar. Your existing projects stay unchanged.",
            )}
          </small>
          <details>
            <summary>{t("Module details")}</summary>
            <code>
              {m.id}
              <br />
              SHA-256 {pack.digest}
            </code>
          </details>
        </div>
      </Form>
    </Modal>
  );
}
function ModuleListError({ error, reload }) {
  const missingRoute =
    error.status === 404 && error.message === "Page unavailable.";
  return (
    <LoadError
      error={
        missingRoute
          ? "Restart or update the Studio server, then try again."
          : error
      }
      reload={reload}
    />
  );
}
export function Integrations({ mine }) {
  const { t, lang, refresh, data, notify } = useStudio();
  const installed = useLoad("integrations", data.user.id);
  const [tick, setTick] = useState(0);
  const official = useLoad(
    mine
      ? null
      : tick
        ? "integrations/catalog?refresh=1"
        : "integrations/catalog",
    tick,
  );
  const [query, setQuery] = useState(""),
    [custom, setCustom] = useState(null),
    [dialog, setDialog] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const owned = installed.data?.installed || [];
  const source = custom || official.data;
  const showMine = mine && !custom;
  const loadError = installed.error || (!mine && !custom && official.error);
  function reloadLists() {
    installed.reload();
    if (!mine && !custom) setTick((n) => n + 1);
  }
  const display = showMine ? owned : source?.modules || [];
  const list = display
    .filter((p) => matches(p.manifest, query, p.websites))
    .sort(
      (a, b) =>
        order.indexOf(a.manifest.workspace) -
        order.indexOf(b.manifest.workspace),
    );
  const close = () => setDialog(null);
  const clear = () => {
    setQuery("");
    setCustom(null);
    setError("");
  };
  async function change(path, action, body) {
    setBusy(true);
    setError("");
    try {
      const response = await api("integrations" + path, action, body);
      await refresh();
      installed.reload();
      close();
      if (action === "POST") {
        notify("Module ready");
        nav("module/" + response.id);
      } else if (action === "DELETE") notify("Module removed");
    } catch (e) {
      if (action === "PATCH") setError(e.message);
      else throw e;
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mx">
      <PageHead
        title={t("Integrations")}
        sub={t(
          "Choose modules to add new tools, pages and project templates to Studio.",
        )}
        action={
          <Btn
            icon="plus"
            variant="primary"
            onClick={() => setDialog({ type: "import" })}
          >
            {t("Add from GitHub or file")}
          </Btn>
        }
      />
      <div className="mx-toolbar">
        <div className="mx-switch">
          <a
            href="#/integrations"
            aria-current={!mine && !custom ? "page" : undefined}
            onClick={clear}
          >
            <Puzzle size={17} />
            Marketplace
          </a>
          <a
            href="#/integrations/installed"
            onClick={clear}
            aria-current={showMine ? "page" : undefined}
          >
            {t("Installed")} <small>{owned.length}</small>
          </a>
        </div>
        <SearchField query={query} setQuery={setQuery} />
      </div>
      {custom ? (
        <div className="mx-split mx-byline">
          <Source source={custom.modules[0].source} />
          <Btn icon="back" onClick={clear}>
            {t("Back to marketplace")}
          </Btn>
        </div>
      ) : (
        !mine && (
          <div className="mx-split mx-byline">
            <Source source={origin} />
            <button
              type="button"
              className="mx-plain"
              onClick={reloadLists}
            >
              <RefreshCw size={15} />
              {t("Refresh")}
            </button>
          </div>
        )
      )}
      {source?.skipped > 0 && !showMine && (
        <p role="status">{t("Some entries could not be loaded.")}</p>
      )}
      <Err error={error} />
      {loadError ? (
        <ModuleListError error={loadError} reload={reloadLists} />
      ) : !installed.data || (!showMine && !source) ? (
        <Busy />
      ) : list.length === 0 ? (
        <Empty
          icon="integrations"
          title={t(
            query
              ? "No matching modules"
              : showMine
                ? "No installed modules"
                : "No modules available",
          )}
          action={
            showMine ? <LinkBtn to="integrations">Marketplace</LinkBtn> : null
          }
        />
      ) : (
        <div className="mx-catalog">
          {list.map((pack) => {
            const { manifest: m } = pack;
            const current = owned.find((o) => o.manifest.id === m.id),
              same = current && tag(current) === tag(pack),
              update = same && current.digest !== pack.digest;
            return (
              <article className={"mx-card mx-" + m.theme} key={tag(pack)}>
                <div className="mx-cover">
                  <div className="mx-headings">
                    <span className="mx-eyebrow">
                      <ModuleIcon workspace={m.workspace} size={16} />
                      {t(categories[m.workspace])}
                    </span>
                    <h2>{m.name}</h2>
                    <span className="mx-size">
                      {m.builders ? (
                        <>
                          {m.builders.length} {t("AI projects")} ·{" "}
                          {m.templates.length} {t("activities")}
                        </>
                      ) : (
                        <>
                          {m.templates.length} {t("project templates")}
                        </>
                      )}
                      {pack.websites && <><br />{pack.websites.length} {t("website templates")}</>}
                    </span>
                  </div>
                  <ModuleArt workspace={m.workspace} />
                </div>
                <div className="mx-desc">
                  <p>{m.summary[lang]}</p>
                  <div className="mx-split">
                    <small>
                      {current && same && !update
                        ? t(current.enabled ? "Active" : "Disabled")
                        : "v" + m.version}
                    </small>
                    <div className="mx-tools">
                      {current && !same ? (
                        <LinkBtn to="integrations/installed">
                          {t("Check installed source")}
                        </LinkBtn>
                      ) : (
                        <>
                          {same && (
                            <>
                              <button
                                title={t(
                                  current.enabled
                                    ? "Disable module"
                                    : "Enable module",
                                )}
                                aria-label={t(
                                  current.enabled
                                    ? "Disable module"
                                    : "Enable module",
                                )}
                                disabled={busy}
                                className="mx-tool"
                                onClick={() =>
                                  change("/" + current.id, "PATCH", {
                                    enabled: !current.enabled,
                                  })
                                }
                              >
                                <Power size={17} />
                              </button>
                              {showMine && (
                                <button
                                  className="mx-tool"
                                  aria-label={t("Remove module")}
                                  title={t("Remove module")}
                                  onClick={() =>
                                    setDialog({ type: "remove", pack })
                                  }
                                >
                                  <Trash2 size={17} />
                                </button>
                              )}
                            </>
                          )}
                          {!current || update ? (
                            <Btn
                              variant="primary"
                              icon={update ? "refresh" : "plus"}
                              onClick={() =>
                                setDialog({ type: "review", pack, current })
                              }
                            >
                              {t(update ? "Review update" : "Add module")}
                            </Btn>
                          ) : current.enabled ? (
                            <Btn onClick={() => nav("module/" + current.id)}>
                              {t("Open module")}
                              <ChevronRight size={16} />
                            </Btn>
                          ) : (
                            <Btn
                              disabled={busy}
                              onClick={() =>
                                change("/" + current.id, "PATCH", {
                                  enabled: true,
                                })
                              }
                            >
                              {t("Enable")}
                            </Btn>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  {showMine && (
                    <div className="mx-split mx-meta">
                      <Source source={pack.source} />
                      <small>v{m.version}</small>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {dialog?.type === "import" && (
        <IntegrationImport
          close={close}
          received={(result) => {
            clear();
            setCustom(result);
            close();
          }}
        />
      )}
      {dialog?.type === "review" && (
        <InstallReview
          {...dialog}
          close={close}
          submit={() =>
            change("", "POST", {
              ...dialog.pack,
              moduleId: dialog.pack.manifest.id,
              previousDigest: dialog.current?.digest,
            })
          }
        />
      )}
      {dialog?.type === "remove" && (
        <Modal title={t("Remove module?")} close={close}>
          <Form
            label="Remove module"
            icon="delete"
            onSubmit={() => change("/" + dialog.pack.id, "DELETE")}
          >
            <strong>{dialog.pack.manifest.name}</strong>
            <p>
              {t(
                "This removes the module and its saved dashboard data. Projects you created stay in your library. Disable the module to keep its data.",
              )}
            </p>
          </Form>
        </Modal>
      )}
    </section>
  );
}
function ProjectDialog({ pack, template, close }) {
  const { lang, t, refresh, setModuleRequest, data } = useStudio();
  return (
    <Modal title={t("Create project")} close={close}>
      <Form
        label="Open builder"
        icon="plus"
        onSubmit={async (body) => {
          const result = await api("projects", "POST", {
            integration: pack.id,
            moduleTemplate: template.id,
            name: body.name,
            deploy: body.deploy === "on",
          });
          await refresh();
          if (body.message?.trim())
            setModuleRequest({
              id: result.id,
              owner: data.user.id,
              text: body.message.trim(),
              mode: "developer",
            });
          close();
          nav("project/" + result.id + (body.deploy ? "/deploy" : ""));
        }}
      >
        <Field label={t("Project name")}>
          <input
            name="name"
            defaultValue={template.name[lang]}
            autoFocus
            required
            maxLength={100}
          />
        </Field>
        <p>{template.goal[lang]}</p>
        {template.prompt && (
          <>
            <Field label={t("Your first message")}>
              <textarea
                rows="4"
                name="message"
                maxLength={8000}
                defaultValue={template.prompt[lang]}
              />
            </Field>
            <small>
              {t("Edit the message in your project before sending it to AI.")}
            </small>
          </>
        )}
        <label className="check-label">
          <input type="checkbox" name="deploy" />{" "}
          {t("Deploy this project when created")}
        </label>
      </Form>
    </Modal>
  );
}

function ActivityPreview({
  pack,
  template,
  close,
  create,
  toggle,
  busy,
  finished,
}) {
  const { lang, t } = useStudio();
  const html = useMemo(
    () => moduleDocument(pack.manifest, template.id, lang),
    [template.id, pack.manifest, lang],
  );
  return (
    <Modal wide title={template.name[lang]} close={close}>
      <iframe
        className="mx-activity"
        title={template.name[lang]}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={html}
      />
      <div className="mx-split mx-bottom">
        <Btn
          disabled={busy}
          icon={finished ? "refresh" : "check"}
          onClick={toggle}
        >
          {t(finished ? "Mark unfinished" : "Mark as complete")}
        </Btn>
        <Btn variant="primary" icon="plus" onClick={create}>
          {t("Create project")}
        </Btn>
      </div>
    </Modal>
  );
}
function pickActivity(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}
function ProjectShelf({ pack, state, store, busy }) {
  const { lang, t } = useStudio();
  const [query, setQuery] = useState(""),
    [active, setActive] = useState(""),
    [view, setView] = useState(null);
  const { templates } = pack.manifest;
  const done = templates.filter((v) => state.done?.[v.id] === true);
  const list = templates.filter(
    (v) =>
      (!active || v.activity === active) &&
      matches({ name: "", summary: {}, templates: [v] }, query),
  );
  const toggle = (template) =>
    store({
      ...state,
      done: { ...state.done, [template.id]: !done.includes(template) },
    });
  const show = (template, mode = "try") => setView({ template, mode });
  function surprise() {
    const pending = list.filter((v) => !done.includes(v));
    const pool = pending.length ? pending : list;
    show(pickActivity(pool));
  }
  return (
    <>
      <div className="mx-pass">
        <div>
          <strong>
            {t(
              pack.manifest.workspace === "kids"
                ? "My holiday passport"
                : "Project progress",
            )}
          </strong>
          <span>
            {done.length} / {templates.length} {t("completed")}
          </span>
        </div>
        <div className="mx-stamps">
          {templates.map((v, i) => (
            <button
              onClick={() => show(v)}
              key={v.id}
              title={v.name[lang]}
              aria-label={v.name[lang]}
              className={done.includes(v) ? "complete" : ""}
            >
              {done.includes(v) ? <Check size={15} /> : i + 1}
            </button>
          ))}
        </div>
        <Btn onClick={surprise} disabled={!list.length}>
          <Shuffle size={16} />
          {t("Surprise me")}
        </Btn>
      </div>
      <div className="mx-toolbar">
        <SearchField query={query} setQuery={setQuery} />
        <select
          aria-label={t("Activity type")}
          value={active}
          onChange={(e) => setActive(e.target.value)}
        >
          <option value="">{t("All activities")}</option>
          {[...new Set(templates.map((v) => v.activity))].map((key) => (
            <option key={key} value={key}>
              {t(types[key][0])}
            </option>
          ))}
        </select>
      </div>
      {list.length === 0 ? (
        <Empty icon="search" title={t("No matching projects")} />
      ) : (
        <div className="mx-shelf">
          {list.map((v) => {
            const [name, Symbol] = types[v.activity];
            return (
              <article
                className={"mx-template mx-type-" + v.activity}
                key={v.id}
              >
                <div className="mx-split">
                  <span className="mx-badge">
                    <Symbol size={22} />
                    {t(name)}
                  </span>
                  {done.includes(v) && (
                    <Check size={18} aria-label={t("Completed")} />
                  )}
                </div>
                <h3>{v.name[lang]}</h3>
                <p>{v.goal[lang]}</p>
                <div className="mx-tools">
                  <Btn onClick={() => show(v)}>{t("Try activity")}</Btn>
                  <Btn
                    variant="primary"
                    icon={v.prompt ? "ai" : "plus"}
                    onClick={() => show(v, "new")}
                  >
                    {t(v.prompt ? "Build with AI" : "Create project")}
                  </Btn>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {view?.mode === "try" && (
        <ActivityPreview
          pack={pack}
          template={view.template}
          close={() => setView(null)}
          create={() => show(view.template, "new")}
          busy={busy}
          finished={done.includes(view.template)}
          toggle={() => toggle(view.template)}
        />
      )}
      {view?.mode === "new" && (
        <ProjectDialog
          pack={pack}
          template={view.template}
          close={() => setView(null)}
        />
      )}
    </>
  );
}

function WorkspaceBody({ pack, section, record, reload }) {
  const studio = useStudio();
  const { lang, t, notify } = studio;
  const [state, setState] = useState(record.state),
    revision = useRef(record.revision),
    saving = useRef(false);
  const [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  async function store(next) {
    if (saving.current) return false;
    setBusy(true);
    saving.current = true;
    setError(null);
    try {
      const out = await api("integrations/" + pack.id + "/state", "PUT", {
        revision: revision.current,
        state: next,
      });
      revision.current = out.revision;
      setState(next);
      notify("Saved");
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  const m = pack.manifest,
    Panel = panels[m.workspace];
  const base = "#/module/" + pack.id,
    build = !!m.builders && (section === "build" || (!Panel && !section)),
    websites = !!pack.websites && section === "websites",
    projects = !build && !websites && (!Panel || section === "projects");
  const value =
    state.panel &&
    typeof state.panel === "object" &&
    !Array.isArray(state.panel)
      ? state.panel
      : {};
  const [selectedId, selectProduct] = useState("");
  const isBusiness = m.workspace === "business" && m.id === websiteModules.business;
  const library = useBusinessLibrary(isBusiness && pack.id, "products");
  const knowledge = useBusinessLibrary(isBusiness && pack.id, "knowledge");
  const products = library.items;
  const business = isBusiness
    ? businessTools(pack.id, studio, {
        products, selectProduct, library, knowledge,
        selectedId: products.some(p => p.id === selectedId) ? selectedId : products[0]?.id || "",
      }) : undefined;
  return (
    <section className={"mx mx-work mx-" + m.theme + (business ? " mx-business" : "")} data-module={m.workspace}>
      <div className="mx-banner">
        <div className="mx-headings">
          <span className="mx-eyebrow">
            <a href="#/integrations/installed">
              <ArrowLeft size={15} />
              {t("Integrations")}
            </a>
            <ChevronRight size={13} aria-hidden="true" />
            <span>{t(categories[m.workspace])}</span>
          </span>
          <div className="mx-module-name">
            <h1>{m.name}</h1>
            <small>v{m.version}</small>
          </div>
        </div>
        {business ? (
          <span className="mx-store-mark" aria-hidden="true"><Store size={25} strokeWidth={1.8} /></span>
        ) : <ModuleArt workspace={m.workspace} />}
      </div>
      {(Panel || m.builders) && (
        <nav className="mx-tabs" aria-label={t("Module pages")}>
          {Panel && (
            <a
              href={base}
              aria-current={!projects && !build && !websites ? "page" : undefined}
            >
              <PanelsTopLeft size={17} />
              {t("Dashboard")}
            </a>
          )}
          {m.builders && (
            <a href={base + "/build"} aria-current={build ? "page" : undefined}>
              <Sparkles size={17} />
              {t("Build with AI")} <small>{m.builders.length}</small>
            </a>
          )}
          <a
            href={base + "/projects"}
            aria-current={projects ? "page" : undefined}
          >
            <Layers3 size={17} />
            {t(m.builders ? "Activities" : "Project templates")}{" "}
            <small>{m.templates.length}</small>
          </a>
          {pack.websites && (
            <a href={base + "/websites"} aria-current={websites ? "page" : undefined}>
              <GalleryHorizontal size={17} />
              {t("Website templates")} <small>{pack.websites.length}</small>
            </a>
          )}
        </nav>
      )}
      {error && (
        <div className="mx-split">
          <Err error={error} />
          <Btn icon="refresh" onClick={reload}>
            {t("Reload")}
          </Btn>
        </div>
      )}
      {build ? (
        <BuildGallery pack={pack} value={value} />
      ) : websites ? (
        <WebsiteTemplates groups={[{ id: pack.id, name: m.name, websites: pack.websites }]} />
      ) : projects ? (
        <ProjectShelf pack={pack} state={state} store={store} busy={busy} />
      ) : (
        <Panel
          key={business && section === "whatsapp" ? "whatsapp" : "dashboard"}
          initialArea={business && section === "whatsapp" ? "whatsapp" : "home"}
          business={business}
          value={value}
          save={(panel) => store({ ...state, panel })}
          busy={busy}
          lang={lang}
          t={t}
        />
      )}
    </section>
  );
}
function ModuleState({ pack, section }) {
  const loaded = useLoad("integrations/" + pack.id + "/state");
  if (loaded.error) return <LoadError {...loaded} />;
  return loaded.data ? (
    <WorkspaceBody
      pack={pack}
      section={section}
      record={loaded.data}
      reload={loaded.reload}
    />
  ) : (
    <Busy />
  );
}
// A bookmark must resolve in the current workspace, never via an integration
// ID copied from somebody else's browser. Preserve disabled installations.
export function BusinessShortcut({ section }) {
  const { data, refresh, t } = useStudio();
  const [pack, setPack] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, retry] = useState(0);
  const localGuest = data.baileys && data.user.role === "guest";
  useEffect(() => {
    let live = true;
    async function find() {
      const { installed } = await api("integrations");
      return installed.find(p => p.manifest.id === websiteModules.business);
    }
    async function open() {
      let installed = await find();
      if (live && !installed && localGuest) {
        // Use the same validated manifest and installer as a local import.
        // Starting a WhatsApp connection still requires a separate button.
        const { modules: [candidate] } = await api("integrations/review", "POST", { manifest: businessPack });
        if (!live) return;
        try {
          await api("integrations", "POST", { ...candidate, moduleId: businessPack.id });
        } catch (e) {
          if (e.status !== 409) throw e; // Another tab may have installed it.
        }
        installed = await find();
        if (live) await refresh();
      }
      if (live) setPack(installed || false);
    }
    open().catch(e => { if (live) setError(e); });
    return () => { live = false; };
  }, [attempt, localGuest, refresh]);
  if (error) return <ModuleListError error={error} reload={() => { setError(null); retry(n => n + 1); }} />;
  if (pack === null) return <Busy />;
  if (!pack.enabled || pack.manifest.workspace !== "business")
    return <Empty icon="integrations" title={t("Module unavailable.")}
      action={<LinkBtn to={pack ? "integrations/installed" : "integrations"}>{t("Integrations")}</LinkBtn>} />;
  return <ModuleState pack={pack} section={section === "whatsapp" ? section : undefined} />;
}

export function ModulePage({ id, section }) {
  const { t } = useStudio();
  const loaded = useLoad("integrations");
  if (loaded.error) return <ModuleListError {...loaded} />;
  if (!loaded.data) return <Busy />;
  const pack = loaded.data.installed.find((p) => p.id === id && p.enabled);
  if (!pack)
    return (
      <Empty
        icon="integrations"
        title={t("Module unavailable.")}
        action={
          <LinkBtn to="integrations/installed">{t("Integrations")}</LinkBtn>
        }
      />
    );
  return <ModuleState pack={pack} section={section} />;
}
