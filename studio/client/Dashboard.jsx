import React, { useState, useRef, useEffect } from "react";
import {
  useStudio,
  Icon,
  Btn,
  Tool,
  Empty,
  Modal,
  Form,
  Field,
  PageHead,
  LinkBtn,
  templateInfo,
  nav,
  api,
  ago,
  dateText,
} from "./ui";
import { websiteCover, websiteGroups } from "./WebsiteTemplates";
import TemplateLibrary, {
  ExportTemplateButton,
  SaveTemplateForm,
} from "./TemplateLibrary";

export function NewProject({ initial = "blank", close }) {
  const { t, refresh, data, lang } = useStudio();
  const [type, setType] = useState(initial);
  const groups = websiteGroups(data.integrations);
  const sites = groups.flatMap((pack) =>
    pack.websites.map((entry) => ({ ...entry, integration: pack.id })),
  );
  const findSite = (id) => sites.find((entry) => entry.id === id);
  const website = findSite(type);
  const title = (id) => id === "blank" ? "" : findSite(id)?.name[lang] ?? t(templateInfo[id]?.name);
  const goal = (id) => findSite(id)?.goal[lang] || "";
  const [name, setName] = useState(() => title(initial));
  const [description, setDescription] = useState(() => goal(initial));
  function choose(id) {
    if (!name || name === title(type)) setName(title(id));
    if (!description || description === goal(type)) setDescription(goal(id));
    setType(id);
  }
  return (
    <Modal title={t("Create project")} close={close}>
      <Form
        label="Open builder"
        icon="plus"
        onSubmit={async (b) => {
          const p = await api("projects", "POST", {
            ...b,
            ...(website
              ? { integration: website.integration, moduleWebsite: website.id }
              : { template: type }),
            deploy: b.deploy === "on",
          });
          await refresh();
          close();
          nav("project/" + p.id + (b.deploy === "on" ? "/deploy" : ""));
        }}
      >
        <Field label={t("Project name")}>
          <input
            name="name"
            required
            maxLength={100}
            autoFocus
            placeholder={t("e.g. My membership portal")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <fieldset>
          <legend>{t("Starting point")}</legend>
          <div className="template-picks">
            {Object.entries(templateInfo).map(([k, v]) => (
              <button
                type="button"
                className={type === k ? "selected" : ""}
                key={k}
                onClick={() => choose(k)}
                aria-pressed={type === k}
              >
                <Icon name={v.icon} />
                {t(v.name)}
                {type === k && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
        </fieldset>
        {groups.length > 0 && (
          <Field label={t("Website templates")}>
            <select value={website?.id || ""} onChange={(e) => choose(e.target.value || "blank")}>
              <option value="">{t("Choose a website from a module")}</option>
              {groups.map((pack) => (
                <optgroup label={pack.name} key={pack.id}>
                  {pack.websites.map((entry) => (
                    <option value={entry.id} key={entry.id}>{entry.name[lang]}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
        )}
        {website && (
          <div className="web-choice">
            <img src={websiteCover(website.id, lang)} alt="" />
            <small>{website.goal[lang]}</small>
          </div>
        )}
        <Field label={t("Project goal")}>
          <textarea
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
            maxLength={2500}
            placeholder={t("What would you like to build?")}
          />
        </Field>
        <label className="check-label">
          <input name="deploy" type="checkbox" defaultChecked={data.docker} />{" "}
          {t("Deploy this project when created")}
        </label>
      </Form>
    </Modal>
  );
}
function ProjectActions({ p, close }) {
  const { t, refresh, notify } = useStudio();
  const [action, setAction] = useState("menu");
  const run = async (method, path, body) => {
    await api("projects/" + p.id + path, method, body);
    await refresh();
    close();
  };
  return (
    <Modal
      title={
        action === "rename"
          ? t("Rename project")
          : action === "delete"
            ? t("Delete project?")
            : action === "template"
              ? t("Save as template")
              : p.name
      }
      close={close}
    >
      {action === "template" ? (
        <SaveTemplateForm project={p} close={close} />
      ) : action === "rename" ? (
        <Form
          label="Save changes"
          onSubmit={(b) =>
            run("PATCH", "", { name: b.name, revision: p.revision })
          }
        >
          <Field label={t("Project name")}>
            <input
              name="name"
              defaultValue={p.name}
              required
              maxLength={100}
              autoFocus
            />
          </Field>
        </Form>
      ) : action === "delete" ? (
        <Form
          label="Delete project"
          icon="delete"
          onSubmit={() => run("DELETE", "")}
        >
          <p>
            {t(
              "This permanently deletes the project files and removes the project from your workspace.",
            )}
          </p>
          <strong>{p.name}</strong>
        </Form>
      ) : (
        <div className="action-list">
          <button
            onClick={() => {
              close();
              nav("project/" + p.id);
            }}
          >
            <Icon name="open" />
            {t("Open project")}
          </button>
          <button onClick={() => setAction("rename")}>
            <Icon name="edit" />
            {t("Rename")}
          </button>
          {!p.assignment && (
            <button
              onClick={() =>
                run("POST", "/duplicate").catch((e) => notify(e.message))
              }
            >
              <Icon name="copy" />
              {t("Duplicate")}
            </button>
          )}
          {!p.assignment && (
            <button onClick={() => setAction("template")}>
              <Icon name="templates" />
              {t("Save as template")}
            </button>
          )}
          <ExportTemplateButton
            menu
            path={"projects/" + encodeURIComponent(p.id) + "/template-export"}
            name={p.name}
          />
          {!p.assignment && (
            <button className="danger-text" onClick={() => setAction("delete")}>
              <Icon name="delete" />
              {t("Delete")}
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
function Card({ p, template = false }) {
  const { t, lang, newProject } = useStudio(),
    [menu, setMenu] = useState(false),
    info = templateInfo[p.template] || templateInfo.blank;
  const cover = useRef(null),
    [markup, setMarkup] = useState(null);
  useEffect(() => {
    if (template || p.revision <= 1 || !p.id) return;
    let live = true;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        api("projects/" + p.id + "/thumbnail")
          .then((d) => {
            if (live) setMarkup(d.markup);
          })
          .catch(() => {});
      }
    });
    observer.observe(cover.current);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [template, p.id, p.revision]);
  const displayName =
    (p.sample || template) && templateInfo[p.template] ? t(info.name) : p.name;
  const open = () =>
    template ? newProject(p.template) : nav("project/" + p.id);
  return (
    <article
      className={template ? "project-card template-card" : "project-card"}
    >
      <div ref={cover} className={"cover cover-" + p.template}>
        {markup ? (
          <div className="thumbnail-canvas" inert>
            <iframe
              title={t("Preview") + " · " + p.name}
              tabIndex={-1}
              sandbox=""
              referrerPolicy="no-referrer"
              srcDoc={markup}
            />
          </div>
        ) : p.template === "blank" ? (
          <span className="blank-cover">
            <Icon name="braces" size={42} />
          </span>
        ) : (
          <img
            alt=""
            src={
              p.template === "system"
                ? "/art/previews/system-" + lang + "-desktop.webp"
                : "/art/" + p.template + ".webp"
            }
          />
        )}
        <button
          type="button"
          className="cover-hit"
          onClick={open}
          aria-label={
            t(template ? "Use template" : "Open project") + " " + displayName
          }
        >
          <span className="cover-tag">
            <Icon name={info.icon} size={12} />
            {t(info.kind)}
          </span>
        </button>
      </div>
      <div className="card-copy">
        <div className="card-title">
          <button onClick={open}>{displayName}</button>
          {!template && (
            <Tool
              icon="more"
              label={t("Project actions") + " · " + displayName}
              onClick={() => setMenu(true)}
            />
          )}
        </div>
        <p>
          {p.sample || template
            ? t(info.description)
            : p.description || t("A browser project.")}
        </p>
        <div className="card-foot">
          <span>
            <Icon name={template ? "code" : "clock"} size={13} />
            {template ? "HTML · JS · SQLite" : ago(p.updated, lang)}
          </span>
          {!template && <Icon name="code" size={16} />}
        </div>
      </div>
      {menu && (
        <ProjectActions
          p={{ ...p, name: displayName }}
          close={() => setMenu(false)}
        />
      )}
    </article>
  );
}
export function TemplateGrid({ all = true }) {
  return (
    <div className="card-grid">
      {(all
        ? ["blank", "membership", "corporate", "sales", "system", "shop"]
        : ["membership", "corporate", "sales", "system", "shop"]
      ).map((k) => (
        <Card
          key={k}
          template
          p={{ template: k, name: templateInfo[k].name }}
        />
      ))}
    </div>
  );
}
function Resources() {
  const { t } = useStudio();
  return (
    <section className="learning-strip">
      <span className="empty-icon">
        <Icon name="book" size={22} />
      </span>
      <div>
        <h3>{t("Getting started")}</h3>
        <p>
          {t("Learn how to build, preview, and export your first project.")}
        </p>
      </div>
      <LinkBtn to="help">{t("Open guide")}</LinkBtn>
    </section>
  );
}
export function ClassList({ compact = false }) {
  const { t, data } = useStudio();
  return data.classrooms.length ? (
    <div className="rows">
      {(compact ? data.classrooms.slice(0, 2) : data.classrooms).map((c) => (
        <a className="data-row" href={"#/classroom/" + c.id} key={c.id}>
          <span className="tile blue">
            <Icon name="school" />
          </span>
          <span>
            <b>{c.name}</b>
            <small>{c.description || c.students + " " + t("students")}</small>
          </span>
          <Icon name="right" size={16} />
        </a>
      ))}
    </div>
  ) : (
    <Empty
      icon="school"
      title={t("No classrooms yet")}
      detail={t("Join a classroom using an invitation from your lecturer.")}
    />
  );
}
export function AssignmentList({ compact = false }) {
  const { t, data, lang } = useStudio();
  const all = compact
    ? data.assignments
        .filter((a) => !a.submitted && a.deadline >= Date.now())
        .slice(0, 3)
    : data.assignments;
  return all.length ? (
    <div className="rows">
      {all.map((a) => (
        <a className="data-row" href={"#/assignment/" + a.id} key={a.id}>
          <span className="tile amber">
            <Icon name="assignments" />
          </span>
          <span>
            <b>{a.title}</b>
            <small>
              {a.classroomName} · {t("Due")} {dateText(a.deadline, lang, true)}
            </small>
          </span>
          {a.submitted ? (
            <span className="pill green">{t("Submitted")}</span>
          ) : (
            <Icon name="right" size={16} />
          )}
        </a>
      ))}
    </div>
  ) : (
    <Empty
      icon="calendar"
      title={t("No upcoming assignments")}
      detail={t("Classroom deadlines and submissions will appear here.")}
    />
  );
}
export function Dashboard() {
  const { t, data, lang, newProject } = useStudio();
  const guest = data.user.role === "guest";
  return (
    <>
      <PageHead
        title={t("Workspace overview")}
        sub={
          guest
            ? t("Welcome to your project studio.")
            : t("Welcome back,") + " " + data.user.name.split(" ")[0] + "."
        }
        action={
          <span className="today">
            <Icon name="calendar" size={15} />
            {new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-GB", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            }).format(new Date())}
          </span>
        }
      />
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-label">
            <i />
            {t("AI project builder")}
          </div>
          <h2>
            {t("Build Locally.")}
            <br />
            <em>{t("Innovate Globally.")}</em>
          </h2>
          <div className="hero-actions">
            <Btn
              icon="plus"
              variant="coral"
              onClick={() => newProject("blank")}
            >
              {t("Create project")}
            </Btn>
            {guest && (
              <a href="#/connections" className="hero-link">
                <Icon name="key" size={16} />
                {t(
                  data.connections.length
                    ? "Manage connections"
                    : data.chatGPT ? "Connect ChatGPT or an API key" : "Use my own API key",
                )}
              </a>
            )}
            <a href="#/templates" className="hero-link">
              <Icon name="templates" size={16} />
              {t("Browse templates")}
            </a>
          </div>
        </div>
      </section>
      <section className="recent">
        <div className="section-head">
          <div>
            <h2>
              {t(
                data.projects.length
                  ? "Recent projects"
                  : "Create your first project",
              )}
            </h2>
            {guest && (
              <span className="sample-tag">{t("Guest workspace")}</span>
            )}
          </div>
          <LinkBtn
            to={data.projects.length ? "projects" : "templates"}
            icon="right"
          >
            {t(data.projects.length ? "View all projects" : "Browse templates")}
          </LinkBtn>
        </div>
        {data.projects.length ? (
          <div className="card-grid">
            {data.projects.slice(0, 3).map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <>
            <p className="starter-intro">
              {t("Choose a template or start with a blank page.")}
            </p>
            <TemplateGrid all={false} />
          </>
        )}
      </section>
      <div className="dashboard-lower">
        <section className="surface">
          <div className="panel-head">
            <span className="tile blue">
              <Icon name="classrooms" />
            </span>
            <h2>{t("My classrooms")}</h2>
            <LinkBtn to="classrooms" icon="right">
              {t("View all")}
            </LinkBtn>
          </div>
          <ClassList compact />
        </section>
        <section className="surface">
          <div className="panel-head">
            <span className="tile amber">
              <Icon name="assignments" />
            </span>
            <h2>{t("Upcoming assignments")}</h2>
            <LinkBtn to="assignments" icon="right">
              {t("View all")}
            </LinkBtn>
          </div>
          <AssignmentList compact />
        </section>
      </div>
      <Resources />
    </>
  );
}
export function Projects({ templates = false }) {
  const { t, data, newProject } = useStudio();
  const [query, search] = useState("");
  if (templates) return <TemplateLibrary />;
  const list = data.projects.filter((p) =>
    (p.name + " " + p.description).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHead
        title={t("My projects")}
        sub={t("Open a project to continue building.")}
        action={
          <Btn
            variant="primary"
            icon="plus"
            onClick={() => newProject("blank")}
          >
            {t("Create project")}
          </Btn>
        }
      />
      <label className="filter">
        <Icon name="search" />
        <input
          aria-label={t("Search projects")}
          placeholder={t("Search projects")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {list.length ? (
        <div className="card-grid">
          {list.map((p) => (
            <Card key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="surface">
          <Empty
            icon="projects"
            title={t(query ? "No matching projects" : "No projects yet")}
            detail={t(
              query
                ? "Try another project name."
                : "Create a project to start building.",
            )}
          />
        </div>
      )}
    </>
  );
}
