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
  const { t } = useStudio();
  const { data, error, reload } = useLoad("system");
  const [dialog, setDialog] = useState(null);
  const [working, setWorking] = useState(false);
  const [issue, setIssue] = useState("");
  const [deactivated, setDeactivated] = useState(null);
  const [stopped, setStopped] = useState(false);
  const [actionHost, setActionHost] = useState(null);
  const [updateVersion, setUpdateVersion] = useState("");
  const docker = (data?.host || actionHost) === "docker";
  const canShutdown = data?.canShutdown ?? data?.local;
  function openDialog(action) {
    setIssue("");
    setDeactivated(null);
    if (data?.host) setActionHost(data.host);
    setDialog(action);
  }
  function closeDialog() {
    if (!working) {
      setDialog(null);
      setIssue("");
    }
  }
  const unlockForShutdown = dialog === "unlockShutdown";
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
      setDialog(
        unlockForShutdown ? "shutdown" : unlockForUpdate ? "update" : null,
      );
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
      if (err.status === 403) {
        if (action === "shutdown" && canShutdown) {
          setIssue("Host controls are locked. Get a new code to continue.");
          setDialog("unlockShutdown");
        } else setDialog(null);
        reload();
      }
    } finally {
      setWorking(false);
    }
  }
  const titles = {
    mine: "Deactivate my apps",
    installation: "Deactivate all apps",
    shutdown: "Turn off Studio",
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
                        ? "Host controls are unlocked in this browser session."
                        : "Unlock host controls to manage every workspace and shut down Studio.",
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
                onClick={() =>
                  openDialog(data.operator ? "shutdown" : "unlockShutdown")
                }
              >
                <Power size={17} aria-hidden="true" /> {t(titles.shutdown)}
              </Btn>
            </div>
          </div>
          <StudioUpdates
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
      {dialog === "unlock" || unlockForShutdown || unlockForUpdate ? (
        <Modal
          title={t(
            unlockForShutdown
              ? "Unlock to turn off Studio"
              : unlockForUpdate
                ? "Unlock to update Studio"
                : "Unlock host controls",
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
              unlockForShutdown || unlockForUpdate
                ? "Continue to confirmation"
                : "Unlock controls"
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
          {(unlockForShutdown || unlockForUpdate) && (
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
          <Modal title={t(titles[dialog])} close={closeDialog}>
            <p>
              {t(
                dialog === "shutdown"
                  ? "This stops Studio, its hosted apps and any active AI requests for everyone. Saved projects and deployment settings are kept."
                  : dialog === "installation"
                    ? "Every published app on this Studio will go offline. Project owners can use Deploy to restore each app at its existing address."
                    : "All your published apps will go offline. Use Deploy in a project to restore it at its existing address.",
              )}
            </p>
            {dialog === "shutdown" && <RestartCommands docker={docker} />}
            <Err error={issue} />
            <div className="actions">
              <Btn disabled={working} onClick={closeDialog}>
                {t("Cancel")}
              </Btn>
              <Btn
                variant={
                  dialog === "shutdown" ? "system-power" : "system-danger"
                }
                disabled={working}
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
