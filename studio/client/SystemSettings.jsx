import React, { useState } from "react";
import { Power } from "lucide-react";
import { StudioUpdates } from "./StudioUpdates";
import {
  api,
  Btn,
  Busy,
  Err,
  Field,
  Form,
  Icon,
  LoadError,
  Modal,
  Tool,
  useLoad,
  useStudio,
} from "./ui";
import "./system-settings.css";

function RestartCommands({ docker }) {
  const { t } = useStudio();
  return (
    <div className="system-restart">
      <p>
        {t(
          "To restart Studio, run the command in its installation folder on the host computer.",
        )}
      </p>
      {docker ? (
        <dl className="system-platforms">
          <div>
            <dt>macOS / Linux</dt>
            <dd>
              <code className="system-command">sh ./install.sh start</code>
            </dd>
          </div>
          <div>
            <dt>{t("Windows (Command Prompt)")}</dt>
            <dd>
              <code className="system-command">install.cmd start</code>
            </dd>
          </div>
          <div>
            <dt>Docker Compose</dt>
            <dd>
              <code className="system-command">
                docker compose start studio
              </code>
            </dd>
          </div>
        </dl>
      ) : (
        <code className="system-command">npm start</code>
      )}
    </div>
  );
}

export default function SystemSettings() {
  const { t, lang } = useStudio();
  const { data, error, reload } = useLoad("system");
  const [dialog, setDialog] = useState(null);
  const [app, setApp] = useState(null);
  const [working, setWorking] = useState(false);
  const [issue, setIssue] = useState("");
  const [deactivated, setDeactivated] = useState(null);
  const [stopped, setStopped] = useState(false);
  const [actionHost, setActionHost] = useState(null);
  const [updateVersion, setUpdateVersion] = useState("");
  const docker = (data?.host || actionHost) === "docker";
  const canShutdown = data?.canShutdown === true;
  function openDialog(action, deployment = null) {
    setIssue("");
    setDeactivated(null);
    setApp(deployment);
    if (data?.host) setActionHost(data.host);
    setDialog(action);
  }
  function closeDialog() {
    if (!working) {
      setDialog(null);
      setIssue("");
    }
  }
  const unlockForUpdate = dialog === "unlockUpdate";
  function updateRequest(version, renew = false) {
    setUpdateVersion(version);
    openDialog(data?.operator && !renew ? "update" : "unlockUpdate");
    if (renew)
      setIssue("Host controls are locked. Get a new code to continue.");
  }
  async function unlock({ code }) {
    setWorking(true);
    setIssue("");
    try {
      await api("system/unlock", "POST", { code: code.trim() });
      setDialog(unlockForUpdate ? "update" : null);
      reload();
    } finally {
      setWorking(false);
    }
  }
  async function apply(action) {
    setWorking(true);
    setIssue("");
    try {
      if (action === "reconnect") {
        await api("auth/session");
        window.location.reload();
        return;
      }
      if (action === "mine" || action === "installation") {
        const { changed } = await api("system/deactivate", "POST", {
          scope: action,
        });
        setDeactivated(changed);
      } else if (action === "app") {
        await api("system/app", "POST", {
          id: app.id,
          published: !app.published,
          revision: app.revision,
          updated: app.updated,
        });
      } else if (action === "pause") {
        await api("system/pause", "POST", { confirm: true });
        window.location.replace("/?lang=" + (lang === "ms" ? "ms" : "en"));
        return;
      } else if (action === "shutdown") {
        await api("system/shutdown", "POST", { confirm: true });
      } else {
        await api("system/" + action, "POST");
      }
      setDialog(null);
      if (action === "shutdown") setStopped(true);
      else reload();
    } catch (err) {
      setIssue(
        action === "reconnect" ? "Studio is still offline." : err.message,
      );
      if (err.status === 403 || (action === "app" && err.status === 409)) {
        setDialog(null);
        reload();
      }
    } finally {
      setWorking(false);
    }
  }
  const titles = {
    mine: "Deactivate my apps",
    installation: "Deactivate all apps",
    shutdown: "Turn off host and apps",
    pause: "Turn off Studio only",
    app: app?.published ? "Stop app" : "Start app",
  };
  const explanations = {
    shutdown: "This stops Studio, its hosted apps and any active AI requests for everyone. Saved projects and deployment settings are kept.",
    pause: "Save your work first. Studio will close for everyone and active AI requests will stop. Published apps will stay online. Reopen Studio on the host computer with this session or a host control code.",
    installation: "All published apps will go offline. Each owner can restart their apps here at the same addresses.",
    mine: "All your published apps will go offline. You can restart them here at the same addresses.",
    app: app?.published
      ? "This app will go offline. Its address, published version and data will be kept."
      : "The last published version will reopen at the same address with its existing data. Draft changes stay private.",
  };
  return (
    <section
      className="surface pad system-settings"
      aria-labelledby="system-settings-title"
    >
      <div className="system-heading">
        <span className="tile blue">
          <Icon name="sliders" />
        </span>
        <h2 id="system-settings-title">{t("System settings")}</h2>
      </div>
      {stopped ? (
        <div className="system-offline" role="status">
          <h3>{t("Studio is shutting down.")}</h3>
          <RestartCommands docker={docker} />
          <div className="actions">
            <Btn
              icon="refresh"
              disabled={working}
              onClick={() => apply("reconnect")}
            >
              {t("Reconnect to Studio")}
            </Btn>
          </div>
        </div>
      ) : error ? (
        <LoadError error={error} reload={reload} />
      ) : !data ? (
        <Busy />
      ) : (
        <>
          {data.local && (
            <div className="system-row">
              <div>
                <h3>{t("Studio access")}</h3>
                <p id="studio-pause-status">
                  {t("Close the editor for everyone while keeping published apps online.")}
                </p>
              </div>
              <Btn
                variant="system-pause"
                aria-describedby="studio-pause-status"
                disabled={working || !data.canPause}
                onClick={() => openDialog("pause")}
              >
                <Power size={17} aria-hidden="true" /> {t(titles.pause)}
              </Btn>
            </div>
          )}
          <div className="system-row">
            <div>
              <h3>
                {t(
                  data.operator
                    ? "Apps on this installation"
                    : "My deployed apps",
                )}
              </h3>
              <p>
                {t(
                  data.operator
                    ? "Active deployments across all workspaces"
                    : "Active deployments in your workspace",
                )}{" "}
                <strong>{data.active}</strong>
              </p>
            </div>
            <div className="system-buttons">
              <Tool icon="refresh" label={t("Refresh")} onClick={reload} />
              <Btn
                icon="stop"
                disabled={working || !data.active}
                onClick={() =>
                  openDialog(data.operator ? "installation" : "mine")
                }
              >
                {t(titles[data.operator ? "installation" : "mine"])}
              </Btn>
            </div>
          </div>
          {data.apps?.length > 0 && (
            <div className="system-apps">
              {data.operator && <h3>{t("My deployed apps")}</h3>}
              <ul aria-label={t("My deployed apps")}>
                {data.apps.map((item) => (
                  <li className="system-app" key={item.id}>
                    <div className="system-app-info">
                      <strong>{item.name}</strong>
                      <span className={item.published ? "is-live" : ""}>
                        {t(item.published ? "Online" : "Stopped")}
                      </span>
                      <small>{t("Published version {revision}").replace("{revision}", item.revision)}</small>
                      {item.published ? (
                        <a href={item.path} target="_blank" rel="noopener noreferrer">
                          {item.path} <Icon name="external" size={13} />
                        </a>
                      ) : (
                        <small className="system-app-path">{item.path}</small>
                      )}
                    </div>
                    <Btn
                      icon={item.published ? "stop" : "play"}
                      aria-label={t(item.published ? "Stop {app}" : "Start {app}").replace("{app}", item.name)}
                      disabled={working}
                      onClick={() => openDialog("app", item)}
                    >
                      {t(item.published ? "Stop app" : "Start app")}
                    </Btn>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="system-row system-host-row">
            <div>
                <h3>{t("Studio host")}</h3>
              <p id="studio-host-status">
                {t(
                  data.host === "hosted" && !data.local
                    ? "The hosting provider manages this service. Studio can be turned off from a local Node or Docker installation."
                    : !canShutdown
                      ? "Studio shutdown is unavailable on this host."
                      : data.operator
                        ? "Host controls are unlocked. Turning off the host also stops all published apps."
                        : "Turning off the host also stops all published apps.",
                )}
              </p>
            </div>
            <div className="system-buttons">
              {data.local &&
                (data.operator ? (
                  <Btn disabled={working} onClick={() => apply("lock")}>
                    {t("Lock controls")}
                  </Btn>
                ) : (
                  <Btn
                    icon="key"
                    disabled={working}
                    onClick={() => openDialog("unlock")}
                  >
                    {t("Unlock host controls")}
                  </Btn>
                ))}
              <Btn
                variant="system-power"
                aria-describedby="studio-host-status"
                disabled={working || !canShutdown}
                onClick={() => openDialog("shutdown")}
              >
                <Power size={17} aria-hidden="true" /> {t(titles.shutdown)}
              </Btn>
            </div>
          </div>
          <StudioUpdates
            operator={data.operator}
            manage={() => openDialog("unlock")}
            confirmVersion={dialog === "update" ? updateVersion : ""}
            onRequest={updateRequest}
            onUnlock={(version) => updateRequest(version, true)}
            onClose={closeDialog}
          />
        </>
      )}
      {!dialog && <Err error={issue} />}
      {deactivated !== null && (
        <p className="system-notice" role="status">
          <Icon name="check" size={16} />{" "}
          {t("Apps deactivated · {count}").replace("{count}", deactivated)}
        </p>
      )}
      {dialog === "unlock" || unlockForUpdate ? (
        <Modal
          title={t(
            unlockForUpdate ? "Unlock to update Studio" : "Unlock host controls",
          )}
          close={closeDialog}
        >
          <Err error={issue} />
          <p>
            {t(
              "Run this command in the Studio folder on the host. Enter the single-use code within 10 minutes.",
            )}
          </p>
          <code className="system-command">
            {docker
              ? "docker compose exec studio npm run --silent system:code"
              : "npm run --silent system:code"}
          </code>
          <Form
            label={
              unlockForUpdate ? "Continue to confirmation" : "Unlock controls"
            }
            icon="key"
            onSubmit={unlock}
          >
            <Field label={t("Host control code")}>
              <input
                name="code"
                type="password"
                autoComplete="off"
                spellCheck="false"
                required
                autoFocus
              />
            </Field>
          </Form>
          {unlockForUpdate && (
            <div className="actions">
              <Btn disabled={working} onClick={closeDialog}>
                {t("Cancel")}
              </Btn>
            </div>
          )}
        </Modal>
      ) : (
        dialog &&
        dialog !== "update" && (
          <Modal
            title={t(dialog === "shutdown" ? "Turn off host and apps?" : titles[dialog])}
            close={closeDialog}
          >
            {dialog === "app" && (
              <div className="system-app-target">
                <strong>{app.name}</strong>
                <small>{app.path}</small>
              </div>
            )}
            <p>{t(explanations[dialog])}</p>
            <Err error={issue} />
            <div className="actions">
              <Btn disabled={working} onClick={closeDialog}>
                {t("Cancel")}
              </Btn>
              <Btn
                variant={
                  dialog === "shutdown" ? "system-power"
                    : dialog === "app" && !app.published ? "primary" : "system-danger"
                }
                disabled={working || (dialog === "shutdown" && !canShutdown) ||
                  (dialog === "pause" && !data?.canPause)}
                onClick={() => apply(dialog)}
              >
                {t(working ? "Working…" : titles[dialog])}
              </Btn>
            </div>
          </Modal>
        )
      )}
    </section>
  );
}
