import React, { useState } from "react";
import { billingKind } from "../shared/billing.js";
import { OnlineDeployment } from "./OnlineDeployment";
import {
  useStudio,
  useLoad,
  api,
  Modal,
  Form,
  Field,
  Btn,
  Busy,
  Err,
  Icon,
} from "./ui";

export function DeploymentPanel({ project, save, close, openFile, dirty, editing }) {
  const { t, lang, notify, data } = useStudio(),
    path = "projects/" + project.id;
  const load = useLoad(path + "/deployment");
  const [tab, setTab] = useState("publish"),
    [error, setError] = useState(""),
    [working, setWorking] = useState(false),
    [confirm, setConfirm] = useState(false);
  const shop =
    project.template === "shop" || Boolean(project.files["data/catalog.json"]);
  const billing = billingKind(project.files, project.template);
  const info = load.data,
    live = info?.deployment?.published,
    url = live ? new URL(info.deployment.path, location.origin).href : "";
  async function saveOnlineDraft() {
    setWorking(true);
    setError("");
    try {
      if (!await save()) setError("Save your project before deploying.");
    } finally {
      setWorking(false);
    }
  }
  async function publish() {
    setError("");
    setWorking(true);
    try {
      const revision = await save();
      if (!revision) throw Error("Save your project before deploying.");
      await api(path + "/deployment", "POST", { revision });
      load.reload();
      notify("App deployed");
    } catch (e) {
      setError(e.message);
    } finally {
      setWorking(false);
    }
  }
  return (
    <Modal title={t("Deploy app")} close={() => { if (!working || tab !== "online") close(); }} wide>
      <div className="tabs-line deploy-tabs">
        {[
          ["publish", "Deployment"],
          ["online", "Online"],
          ["data", "Live data"],
          ["setup", "Database & guide"],
          ...(shop || billing ? [["chip", "CHIP payments"]] : []),
        ].map(([k, label]) => (
          <button
            type="button"
            className={tab === k ? "active" : ""}
            aria-pressed={tab === k}
            disabled={working && tab === "online"}
            key={k}
            onClick={() => {
              setTab(k);
              setError("");
            }}
          >
            {k === "online" && <Icon name="globe" size={15} />}
            {t(label)}
          </button>
        ))}
      </div>
      <Err error={load.error || error} />
      {!info ? (
        !load.error && <Busy />
      ) : tab === "online" ? (
        <OnlineDeployment
          key={[project.id, project.revision, data.user.id, dirty, editing].join("/")}
          project={project} dirty={dirty} editing={editing}
          save={saveOnlineDraft} close={close} working={working} setWorking={setWorking}
        />
      ) : tab === "publish" ? (
        <div className="deployment-body">
          <div className="section-head">
            <h3>{project.name}</h3>
            <span className={"pill " + (live ? "green" : "")}>
              {t(live ? "Published" : "Draft")}
            </span>
          </div>
          <p>
            {t(
              "Deploy publishes your saved pages on this studio server and provisions the app database. Anyone with the link can open it.",
            )}
          </p>
          <div className="deployment-host">
            <Icon name="layers" size={16} />
            {t(
              "This computer",
            )}
          </div>
          {live && (
            <>
              <strong>{t("Application URL")}</strong>
              <div className="deployment-link">
                <Icon name="globe" />
                <a href={url} target="_blank" rel="noreferrer">
                  {url}
                </a>
              </div>
              <small>
                {t("Published revision")} {info.deployment.revision} ·{" "}
                {new Date(info.deployment.updated).toLocaleString(
                  lang === "ms" ? "ms-MY" : "en-GB",
                )}
              </small>
            </>
          )}
          <div className="actions">
            <Btn
              variant="primary"
              icon="launch"
              disabled={working}
              onClick={publish}
            >
              {t(
                working
                  ? "Working…"
                  : live
                    ? "Deploy latest revision"
                    : "Deploy project",
              )}
            </Btn>
            {live && (
              <a className="btn" href={url} target="_blank" rel="noreferrer">
                {t("Open deployed app")} <Icon name="external" size={14} />
              </a>
            )}
          </div>
          <div className="divider" />
          <a
            className="link-btn"
            href={"/api/" + path + "/package?lang=" + lang}
            download
            onClick={async (e) => {
              e.preventDefault();
              if (await save())
                location.assign("/api/" + path + "/package?lang=" + lang);
            }}
          >
            <Icon name="download" size={16} />
            {t("Download deployable app")}
          </a>
          <p>
            <small>
              {t(
                "The ZIP includes Docker Compose and SQLite. Extract it and run docker compose up --build -d --wait.",
              )}
            </small>
          </p>
          {live &&
            (confirm ? (
              <div className="actions">
                <span>{t("Take this app offline?")}</span>
                <Btn onClick={() => setConfirm(false)}>{t("Cancel")}</Btn>
                <Btn
                  variant="danger"
                  onClick={async () => {
                    try {
                      await api(path + "/deployment", "DELETE");
                      setConfirm(false);
                      load.reload();
                    } catch (e) {
                      setError(e.message);
                    }
                  }}
                >
                  {t("Unpublish app")}
                </Btn>
              </div>
            ) : (
              <button className="text-btn" onClick={() => setConfirm(true)}>
                {t("Unpublish app")}
              </button>
            ))}
        </div>
      ) : tab === "setup" ? (
        <div className="deployment-body">
          <h3>{t("Template database")}</h3>
          <p>
            {t(
              "Download the fresh starter database or open the project’s editing guide. The exported app uses a persistent Docker volume.",
            )}
          </p>
          <a
            className="link-btn"
            href={"/api/" + path + "/starter-database?lang=" + lang}
            download
          >
            <Icon name="download" size={16} />
            SQLite · starter.sqlite
          </a>
          {[
            "README.md",
            "AGENTS.md",
            "database/collections.json",
            "database/queries.sql",
          ]
            .filter((name) => Object.hasOwn(project.files, name))
            .map((name) => (
              <button
                className="text-btn"
                type="button"
                key={name}
                onClick={() => openFile(name)}
              >
                <Icon name="file" size={15} /> {name}
              </button>
            ))}
          <h3>Docker Compose</h3>
          <code>docker compose up --build -d --wait</code>
          <small>
            {t(
              "In the extracted app, the default URL is http://127.0.0.1:4174/. Run docker compose port app 4174 to see the mapped port.",
            )}
          </small>
        </div>
      ) : tab === "chip" ? (
        <div className="deployment-body">
          <h3>CHIP Collect</h3>
          {live && billing && (
            <a
              className="link-btn"
              href={url + "pages/billing-portal"}
              target="_blank"
              rel="noreferrer"
            >
              {t("Open payment page")} <Icon name="external" size={14} />
            </a>
          )}
          <p>
            {t(
              "Enter the Brand ID and secret key from your CHIP merchant account. Online checkout uses the published app. Use a public HTTPS address for payment callbacks.",
            )}
          </p>
          <Form
            key={info.payments.brand}
            label="Save payment settings"
            onSubmit={async (b) => {
              await api(path + "/payments", "PUT", {
                brand: b.brand,
                apiKey: b.apiKey,
                cod: shop ? b.cod === "on" : info.payments.cod,
              });
              load.reload();
              notify("Payment settings saved");
            }}
          >
            <Field label={t("CHIP Brand ID")}>
              <input
                name="brand"
                required
                maxLength={80}
                defaultValue={info.payments.brand}
              />
            </Field>
            <Field label={t("CHIP secret key")}>
              <input
                name="apiKey"
                type="password"
                autoComplete="new-password"
                placeholder={info.payments.configured ? "••••••••••••••••" : ""}
                required={!info.payments.configured}
              />
            </Field>
            {shop && (
              <label className="check-label">
                <input
                  type="checkbox"
                  name="cod"
                  defaultChecked={info.payments.cod}
                />{" "}
                {t("Also offer cash on delivery")}
              </label>
            )}
          </Form>
        </div>
      ) : (
        <div className="deployment-body">
          <div className="section-head">
            <h3>{t("Live data")}</h3>
            <Btn icon="refresh" onClick={load.reload}>
              {t("Refresh")}
            </Btn>
          </div>
          <p>
            {t("Registered members")} · <b>{info.members}</b>
          </p>
          <h3>{t("Recent orders")}</h3>
          {info.orders.length ? (
            info.orders.map((o) => (
              <details key={o.id}>
                <summary>
                  {o.name} · RM {(o.total / 100).toFixed(2)} · {t(o.status)}
                </summary>
                <p>
                  {o.email} · {o.address}
                </p>
                <p>
                  {o.items.map((i) => i.quantity + " × " + i.name).join(", ")}
                </p>
                <code>{o.id}</code>
                {o.method === "chip" &&
                  ["pending", "creating", "payment_review"].includes(
                    o.status,
                  ) && (
                    <Form
                      label="Verify CHIP payment"
                      onSubmit={async (b) => {
                        await api(path + "/payment-check", "POST", {
                          orderId: o.id,
                          purchaseId: b.purchaseId,
                        });
                        load.reload();
                      }}
                    >
                      <Field label={t("CHIP purchase ID")}>
                        <input
                          name="purchaseId"
                          required={o.status !== "pending"}
                          maxLength={100}
                        />
                      </Field>
                    </Form>
                  )}
              </details>
            ))
          ) : (
            <p>{t("No orders yet.")}</p>
          )}
          <h3>{t("Recent enquiries")}</h3>
          {info.enquiries.length ? (
            info.enquiries.map((e) => (
              <details key={e.id}>
                <summary>
                  {e.topic} · {e.name}
                </summary>
                <p>{e.email}</p>
                <p>{e.message}</p>
              </details>
            ))
          ) : (
            <p>{t("No enquiries yet.")}</p>
          )}
        </div>
      )}
    </Modal>
  );
}
