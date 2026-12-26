import React, { useState } from "react";
import { Archive, Upload } from "lucide-react";
import {
  api,
  Btn,
  dateText,
  dictionaries,
  Err,
  Field,
  Form,
  Icon,
  LinkBtn,
  LoadError,
  Modal,
  nav,
  PageHead,
  preferredLanguage,
  templateInfo,
  useLoad,
  useStudio,
} from "./ui";
import WebsiteTemplates, { websiteGroups } from "./WebsiteTemplates";
import "./template-library.css";

const curated = {
  membership: {
    brand: "Ruang Reka",
    pages: 9,
    features: ["Member profiles", "Reading shelf"],
  },
  corporate: {
    brand: "Arus Rantau",
    pages: 9,
    features: ["Service directory", "Newsroom"],
  },
  sales: {
    brand: "Larik Fieldbook",
    pages: 1,
    features: ["Product variants", "Reservations"],
  },
  system: {
    brand: "Laras Studio",
    pages: 7,
    features: ["Revision history", "Pro pass"],
  },
  shop: {
    brand: "Kedai Rona",
    pages: 10,
    features: ["Shopping cart", "CHIP checkout"],
  },
};

export function templatePreview(key, language, device) {
  return (
    "/art/previews/" +
    key +
    "-" +
    (language === "ms" ? "ms" : "en") +
    "-" +
    device +
    ".webp"
  );
}

const fileMessages = Object.keys(dictionaries.en)
  .filter((key) => key.includes("{file}"))
  .map((key) => [key, ...key.split("{file}")]);

function archiveMessage(message, language) {
  const words = dictionaries[language] || dictionaries.en;
  if (Object.hasOwn(words, message)) return words[message];
  for (const [key, prefix, suffix] of fileMessages) {
    if (message.startsWith(prefix) && message.endsWith(suffix)) {
      const filename = message.slice(
        prefix.length,
        message.length - suffix.length,
      );
      return (words[key] || key).replace("{file}", () => filename);
    }
  }
  return message;
}

async function archiveRequest(path, file) {
  const language = preferredLanguage();
  let response;
  try {
    response = await fetch("/api/" + path, {
      method: file ? "POST" : "GET",
      credentials: "same-origin",
      headers: {
        "X-Studio-Language": language,
        ...(file
          ? { "X-Studio-Request": "1", "Content-Type": "application/zip" }
          : {}),
      },
      ...(file ? { body: file } : {}),
    });
  } catch {
    throw new Error("Connection lost. Reconnect and try again.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message =
      typeof data?.error === "string"
        ? data.error
        : "The server could not be reached. Try again.";
    if (response.status === 401 && message.includes("expired"))
      window.dispatchEvent(new Event("studio-expired"));
    throw new Error(archiveMessage(message, language));
  }
  return response;
}

export function ExportTemplateButton({ path, name, menu = false }) {
  const { t } = useStudio();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function download() {
    setError("");
    setBusy(true);
    try {
      const response = await archiveRequest(path);
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      const serverName = response.headers
        .get("content-disposition")
        ?.match(/filename="([^"]+)"/i)?.[1];
      link.download =
        serverName ||
        (name.trim().replace(/[^\p{L}\p{N}._-]+/gu, "-") || "template") +
          ".zip";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 30_000);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={menu ? undefined : "btn"}
        disabled={busy}
        onClick={download}
      >
        <Icon name={busy ? "loading" : "download"} size={menu ? 18 : 16} />
        {t(busy ? "Working…" : "Export template")}
      </button>
      <Err error={error} />
    </>
  );
}

export function SaveTemplateForm({ project, close }) {
  const { t, notify } = useStudio();
  return (
    <Form
      label="Save as template"
      icon="templates"
      onSubmit={async (fields) => {
        await api("templates/from-project", "POST", {
          projectId: project.id,
          ...fields,
        });
        notify(t("Template saved."));
        close();
        nav("templates/mine");
      }}
    >
      <p className="library-form-note">
        {t("The template will use the last saved version of this project.")}
      </p>
      <Field label={t("Template name")}>
        <input
          name="name"
          defaultValue={project.name}
          required
          maxLength={100}
          autoFocus
        />
      </Field>
      <Field label={t("Description")}>
        <textarea
          name="description"
          defaultValue={project.description || ""}
          rows="3"
          maxLength={2500}
        />
      </Field>
    </Form>
  );
}

function ImportDialog({ close, complete }) {
  const { t } = useStudio();
  const [filename, setFilename] = useState("");
  const [exampleBusy, setExampleBusy] = useState(false);
  const [exampleError, setExampleError] = useState("");
  async function importExample() {
    setExampleBusy(true);
    setExampleError("");
    try {
      const response = await fetch("/examples/Kelas-Mengaji-Merlimau.zip");
      if (!response.ok) throw Error("The example could not be loaded. Try again.");
      await archiveRequest("templates/import", await response.blob());
      complete();
    } catch (error) { setExampleError(error.message); }
    finally { setExampleBusy(false); }
  }
  return (
    <Modal title={t("Import template")} close={close}>
      <Form
        label="Import template"
        icon="add"
        onSubmit={async ({ archive, name }) => {
          if (!archive?.size || !/\.zip$/i.test(archive.name))
            throw new Error("Choose a template ZIP file.");
          if (archive.size > 16 * 1024 * 1024)
            throw new Error("Choose a ZIP file of 16 MiB or less.");
          const query = name.trim()
            ? "?" + new URLSearchParams({ name: name.trim() })
            : "";
          await archiveRequest("templates/import" + query, archive);
          complete();
        }}
      >
        <p className="library-form-note">
          {t(
            "Upload a Studio template or a static site ZIP with an index.html file.",
          )}
        </p>
        <div className="field">
          <label htmlFor="library-file">{t("Template ZIP file")}</label>
          <div className="library-file-picker">
            <span>
              <Upload size={15} aria-hidden="true" />
              {t("Choose ZIP")}
            </span>
            <small>{filename || t("No file selected")}</small>
            <input
              id="library-file"
              name="archive"
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              onChange={(event) =>
                setFilename(event.target.files[0]?.name || "")
              }
              aria-describedby="library-file-hint"
              required
              autoFocus
            />
          </div>
        </div>
        <small className="library-hint" id="library-file-hint">
          {t("ZIP files up to 16 MiB.")}
        </small>
        <Field label={t("Template name (optional)")}>
          <input
            name="name"
            maxLength={100}
            placeholder={t("Use the name from the archive")}
          />
        </Field>
      </Form>
      <div className="actions"><Btn icon="book" onClick={importExample} disabled={exampleBusy || Boolean(filename)}>{t(exampleBusy ? "Working…" : "Import Merlimau example")}</Btn></div>
      <Err error={exampleError} />
    </Modal>
  );
}

function UseSavedDialog({ item, close }) {
  const { t, refresh, data } = useStudio();
  return (
    <Modal title={t("Create project")} close={close}>
      <Form
        label="Open builder"
        icon="plus"
        onSubmit={async (fields) => {
          const { id } = await api(
            "templates/" + encodeURIComponent(item.id) + "/create",
            "POST",
            {
              name: fields.name,
              description: fields.description,
              deploy: fields.deploy === "on",
            },
          );
          await refresh();
          close();
          nav("project/" + id + (fields.deploy === "on" ? "/deploy" : ""));
        }}
      >
        <p className="library-source">
          <Icon name="templates" size={17} />
          {item.name}
        </p>
        <Field label={t("Project name")}>
          <input
            name="name"
            defaultValue={item.name}
            required
            maxLength={100}
            autoFocus
          />
        </Field>
        <Field label={t("Project goal")}>
          <textarea
            name="description"
            defaultValue={item.description || ""}
            rows="3"
            maxLength={2500}
          />
        </Field>
        <label className="check-label">
          <input name="deploy" type="checkbox" defaultChecked={data.docker} />
          {t("Deploy this project when created")}
        </label>
      </Form>
    </Modal>
  );
}

function PreviewDialog({ type, close, use }) {
  const { t, lang } = useStudio();
  const [device, setDevice] = useState("desktop");
  const title = t(templateInfo[type].name);
  return (
    <Modal title={title} wide close={close}>
      <div className="library-preview-bar">
        <div
          className="library-device-switch"
          role="group"
          aria-label={t("Preview size")}
        >
          {["desktop", "mobile"].map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={device === key}
              onClick={() => setDevice(key)}
            >
              <Icon name={key} size={16} />
              {t(key === "desktop" ? "Desktop" : "Mobile")}
            </button>
          ))}
        </div>
        <Btn variant="primary" icon="plus" onClick={use}>
          {t("Use template")}
        </Btn>
      </div>
      <div className={"library-zoom library-zoom-" + device}>
        <img
          src={templatePreview(type, lang, device)}
          alt={
            title +
            " · " +
            t(device === "desktop" ? "Desktop preview" : "Mobile preview")
          }
          width={device === "desktop" ? 960 : 390}
          height={device === "desktop" ? 640 : 844}
        />
      </div>
    </Modal>
  );
}

function CatalogueCard({ type, preview }) {
  const { t, lang, newProject } = useStudio();
  const info = templateInfo[type],
    detail = curated[type],
    title = t(info.name);
  return (
    <article className={"library-card library-" + type}>
      <button
        type="button"
        className="library-stage"
        aria-label={t("Preview") + " " + title}
        onClick={() => preview(type)}
      >
        <span className="library-monitor">
          <span className="library-browser-bar" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <img
            alt=""
            src={templatePreview(type, lang, "desktop")}
            width="960"
            height="640"
          />
        </span>
        <span className="library-phone">
          <img
            alt=""
            src={templatePreview(type, lang, "mobile")}
            width="390"
            height="844"
          />
        </span>
        <span className="library-zoom-icon" aria-hidden="true">
          <Icon name="search" size={14} />
          {t("Preview")}
        </span>
      </button>
      <div className="library-card-body">
        <div className="library-kicker">
          <span>{detail.brand}</span>
          <span>
            {detail.pages} {t(detail.pages === 1 ? "page" : "pages")}
          </span>
        </div>
        <h2>{title}</h2>
        <p>{t(info.description)}</p>
        <div className="library-features">
          {detail.features.map((feature) => (
            <span key={feature}>
              <Icon name="check" size={13} />
              {t(feature)}
            </span>
          ))}
        </div>
        <button
          type="button"
          className="library-use"
          aria-label={t("Use template") + " " + title}
          onClick={() => newProject(type)}
        >
          {t("Use template")}
          <Icon name="right" size={15} />
        </button>
      </div>
    </article>
  );
}

function SavedLibrary({ list, onUse }) {
  const { t, lang } = useStudio();
  if (list.error) return <LoadError error={list.error} reload={list.reload} />;
  if (!list.data)
    return (
      <p className="library-loading" role="status">
        <Icon name="loading" size={17} className="spin" />
        {t("Loading templates…")}
      </p>
    );
  if (!list.data.templates.length)
    return (
      <div className="library-empty">
        <span className="library-empty-icon">
          <Archive size={28} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h2>{t("Your template library is empty")}</h2>
        <p>
          {t(
            "Import a template ZIP, or choose “Save as template” from a project’s menu.",
          )}
        </p>
        <LinkBtn to="projects" icon="right">
          {t("My projects")}
        </LinkBtn>
      </div>
    );
  return (
    <div className="library-saved-list">
      {list.data.templates.map((item) => (
        <article className="library-saved" key={item.id}>
          <span className="library-saved-icon">
            <Icon
              name={templateInfo[item.template]?.icon || "templates"}
              size={22}
            />
          </span>
          <div className="library-saved-copy">
            <h2>{item.name}</h2>
            {item.description && <p>{item.description}</p>}
            <div className="library-saved-meta">
              {item.language && (
                <span lang={item.language}>
                  {item.language === "ms" ? "Bahasa Melayu" : "English"}
                </span>
              )}
              {Number.isInteger(item.fileCount) && (
                <span>
                  {item.fileCount} {t(item.fileCount === 1 ? "file" : "files")}
                </span>
              )}
              {Number.isInteger(item.pageCount) && (
                <span>
                  {item.pageCount} {t(item.pageCount === 1 ? "page" : "pages")}
                </span>
              )}
              {item.updated && (
                <span>
                  {t("Updated")} {dateText(item.updated, lang, true)}
                </span>
              )}
            </div>
          </div>
          <div className="library-saved-actions">
            <ExportTemplateButton
              path={"templates/" + encodeURIComponent(item.id) + "/export"}
              name={item.name}
            />
            <Btn
              icon="plus"
              variant="primary"
              aria-label={t("Use template") + " " + item.name}
              onClick={() => onUse(item)}
            >
              {t("Use template")}
            </Btn>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function TemplateLibrary() {
  const { t, newProject, notify, data } = useStudio();
  const [importing, setImporting] = useState(false),
    [preview, setPreview] = useState(null),
    [selected, setSelected] = useState(null);
  const saved = useLoad("templates", data.user.id);
  const tab = typeof window !== "undefined" && window.location.hash.split("/")[2];
  const mine = tab === "mine", modules = tab === "modules";
  const groups = websiteGroups(data.integrations);
  const total = groups.reduce((sum, group) => sum + group.websites.length, 0);
  const count = saved.data?.templates.length;
  return (
    <section className="template-library">
      <PageHead
        title={t("Templates")}
        sub={t("Choose a starting point for your next browser project.")}
        action={
          <button
            type="button"
            className="btn"
            onClick={() => setImporting(true)}
          >
            <Upload size={16} strokeWidth={1.7} aria-hidden="true" />
            {t("Import template")}
          </button>
        }
      />
      <nav className="library-nav" aria-label={t("Template collections")}>
        <a href="#/templates" aria-current={!mine && !modules ? "page" : undefined}>
          <Icon name="templates" size={16} />
          {t("Studio templates")}
          <span>{Object.keys(curated).length}</span>
        </a>
        <a href="#/templates/mine" aria-current={mine ? "page" : undefined}>
          <Icon name="projects" size={16} />
          {t("My templates")}
          {count !== undefined && <span>{count}</span>}
        </a>
        <a href="#/templates/modules" aria-current={modules ? "page" : undefined}>
          <Icon name="integrations" size={16} />
          {t("Module templates")}
          {total > 0 && <span>{total}</span>}
        </a>
      </nav>
      {modules ? (
        <WebsiteTemplates groups={groups} onSaved={saved.reload} />
      ) : mine ? (
        <SavedLibrary list={saved} onUse={setSelected} />
      ) : (
        <>
          <div className="library-grid">
            {Object.keys(curated).map((type) => (
              <CatalogueCard key={type} type={type} preview={setPreview} />
            ))}
          </div>
          <div className="library-blank">
            <span className="library-blank-icon">
              <Icon name="braces" size={23} />
            </span>
            <div>
              <h2>{t(templateInfo.blank.name)}</h2>
              <p>{t(templateInfo.blank.description)}</p>
            </div>
            <Btn
              icon="plus"
              aria-label={t("Use template") + " " + t(templateInfo.blank.name)}
              onClick={() => newProject("blank")}
            >
              {t("Start blank")}
            </Btn>
          </div>
        </>
      )}
      {preview && (
        <PreviewDialog
          type={preview}
          close={() => setPreview(null)}
          use={() => {
            setPreview(null);
            newProject(preview);
          }}
        />
      )}
      {selected && (
        <UseSavedDialog
          key={selected.id}
          item={selected}
          close={() => setSelected(null)}
        />
      )}
      {importing && (
        <ImportDialog
          close={() => setImporting(false)}
          complete={() => {
            setImporting(false);
            saved.reload();
            notify(t("Template imported."));
            nav("templates/mine");
          }}
        />
      )}
    </section>
  );
}
