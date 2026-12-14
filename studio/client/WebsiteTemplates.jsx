import React, { useState } from "react";
import { BookmarkPlus, Search } from "lucide-react";
import {
  api,
  Btn,
  Busy,
  Empty,
  Err,
  Icon,
  LinkBtn,
  LoadError,
  Modal,
  nav,
  useLoad,
  useStudio,
} from "./ui";
import "./website-templates.css";

export function websiteGroups(integrations = []) {
  return integrations.filter((pack) => pack.websites?.length);
}

export function websiteCover(id, lang) {
  return "/makers/" + id + "-" + lang + ".jpg";
}

function WebsitePreview({ site, close, use, save, busy, error }) {
  const { lang, t } = useStudio();
  const [device, setDevice] = useState("desktop");
  const preview = useLoad(
    "integrations/" + site.integration + "/websites/" + site.id,
    lang,
  );
  return (
    <Modal title={site.name[lang]} wide close={close}>
      <div className="library-preview-bar web-preview-bar">
        <div
          className="library-device-switch"
          role="group"
          aria-label={t("Preview size")}
        >
          {["desktop", "mobile"].map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={device === key}
              onClick={() => setDevice(key)}
            >
              <Icon name={key} size={16} />
              {t(key === "desktop" ? "Desktop" : "Mobile")}
            </button>
          ))}
        </div>
        <Btn disabled={busy} onClick={save}>
          <BookmarkPlus size={16} /> {t("Save to My templates")}
        </Btn>
        <Btn disabled={busy} variant="primary" icon="plus" onClick={use}>
          {t("Use template")}
        </Btn>
      </div>
      <Err error={error} />
      {preview.error ? (
        <LoadError {...preview} />
      ) : !preview.data ? (
        <Busy />
      ) : (
        <div className={"web-frame web-frame-" + device}>
          <iframe
            sandbox="allow-scripts"
            title={site.name[lang]}
            referrerPolicy="no-referrer"
            srcDoc={preview.data.html}
          />
        </div>
      )}
    </Modal>
  );
}

export default function WebsiteTemplates({ groups, onSaved }) {
  const { lang, t, newProject, notify } = useStudio();
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const sites = groups
    .filter((pack) => !group || pack.id === group)
    .flatMap((pack) =>
      pack.websites.map((site) => ({
        ...site,
        integration: pack.id,
        pack: pack.name,
      })),
    )
    .filter((site) => {
      const text = [
        site.pack,
        ...Object.values(site.name),
        ...Object.values(site.goal),
      ]
        .join(" ")
        .toLowerCase();
      return words.every((word) => text.includes(word));
    });
  function startProject(site) {
    setPreview(null);
    newProject(site.id);
  }
  async function saveSite(site) {
    if (saving) return;
    setSaving(site.id);
    setError(null);
    try {
      await api("templates/from-website", "POST", {
        integration: site.integration,
        moduleWebsite: site.id,
      });
      setPreview(null);
      onSaved?.();
      notify(t("Template saved."));
      nav("templates/mine");
    } catch (e) {
      setError({ id: site.id, message: e.message });
    } finally {
      setSaving("");
    }
  }
  if (!groups.length) {
    return (
      <Empty
        icon="integrations"
        title={t("Add a Buma module to see its websites")}
        detail={t("Choose Kids, Teens, Uni or Business in the Marketplace.")}
        action={
          <LinkBtn to="integrations" icon="right">
            {t("Integrations")}
          </LinkBtn>
        }
      />
    );
  }
  return (
    <section className="web-shelf" aria-label={t("Website templates")}>
      <div className="web-filter">
        <label className="mx-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search website templates")}
            aria-label={t("Search website templates")}
          />
        </label>
        {groups.length > 1 && (
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            aria-label={t("Filter by module")}
          >
            <option value="">{t("All modules")}</option>
            {groups.map((pack) => (
              <option value={pack.id} key={pack.id}>
                {pack.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {sites.length ? (
        <div className="web-grid">
          {sites.map((site) => {
            const title = site.name[lang];
            return (
              <article key={site.id} className="library-card">
                <button
                  type="button"
                  className="web-cover"
                  aria-label={t("Preview") + " " + title}
                  onClick={() => {
                    setError(null);
                    setPreview(site);
                  }}
                >
                  <img
                    loading="lazy"
                    src={websiteCover(site.id, lang)}
                    width="640"
                    height="384"
                    alt=""
                  />
                  <span className="library-zoom-icon">
                    <Icon name="search" size={14} />
                  </span>
                </button>
                <div className="library-card-body">
                  <div className="library-kicker">{site.pack}</div>
                  <h2>{title}</h2>
                  <p>{site.goal[lang]}</p>
                  <div className="web-actions">
                    <button
                      type="button"
                      className="library-use"
                      onClick={() => startProject(site)}
                      aria-label={t("Use template") + " " + title}
                      disabled={!!saving}
                    >
                      {t("Use template")} <Icon name="right" size={15} />
                    </button>
                    <button
                      type="button"
                      className="tool"
                      disabled={!!saving}
                      onClick={() => saveSite(site)}
                      title={t("Save to My templates")}
                      aria-label={t("Save to My templates") + " " + title}
                    >
                      {saving === site.id ? (
                        <Icon name="loading" size={17} className="spin" />
                      ) : (
                        <BookmarkPlus size={18} />
                      )}
                    </button>
                  </div>
                  {!preview && error?.id === site.id && (
                    <Err error={error.message} />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty icon="search" title={t("No matching projects")} />
      )}
      {preview && (
        <WebsitePreview
          site={preview}
          close={() => setPreview(null)}
          use={() => startProject(preview)}
          save={() => saveSite(preview)}
          busy={!!saving}
          error={error?.message}
        />
      )}
    </section>
  );
}
