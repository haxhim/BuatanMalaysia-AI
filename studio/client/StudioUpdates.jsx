import React, { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { api, Btn, Err, Icon, Modal, nav, useStudio } from "./ui";
import { checkRelease, readRelease, useStudioRelease } from "./studio-release";

const repository = "haxhim/BuatanMalaysia-AI";
const officialReleases = "https://github.com/" + repository + "/releases";
const pendingKey = "studio-update-activation";
const settleTime = 150000;
const normalized = (text) => String(text || "").replace(/^v(?=[0-9])/i, "");
const isVersion = (version) => /^\d+(?:\.\d+){2}$/.test(normalized(version));
function installed(current, target) {
  if (!isVersion(current) || !isVersion(target)) return false;
  const a = normalized(current).split(".").map(Number);
  const b = normalized(target).split(".").map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
}
function releaseLink(href) {
  try {
    const value = new URL(href);
    if (
      value.origin === "https://github.com" &&
      !value.username &&
      !value.password &&
      value.pathname.startsWith("/" + repository + "/releases/")
    )
      return value.href;
  } catch {
    /* Release metadata can be unavailable while offline. */
  }
  return officialReleases;
}
function restoreActivation() {
  try {
    const item = JSON.parse(sessionStorage.getItem(pendingKey));
    if (item && isVersion(item.version) && Number.isFinite(item.started))
      return item;
  } catch {
    /* The updating view also works without browser storage. */
  }
  return null;
}
function storeActivation(item) {
  try {
    if (item) sessionStorage.setItem(pendingKey, JSON.stringify(item));
    else sessionStorage.removeItem(pendingKey);
  } catch {
    /* Private browsing may prohibit storage. */
  }
}
function timestamp(input) {
  const parsed =
    typeof input === "number" && input < 1e12
      ? input * 1000
      : new Date(input).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}
export function StudioUpdateNotice() {
  const { t } = useStudio();
  const { data, error } = useStudioRelease();
  if (!data?.available || error) return null;
  return (
    <button
      className="studio-update-notice"
      onClick={() => {
        nav("settings/updates");
        document.getElementById("studio-updates")?.focus();
      }}
      aria-label={t("Studio update available")}
      title={t("Studio update available")}
    >
      <ArrowDownToLine size={15} aria-hidden="true" />
      <span>{t("Update available")}</span>
    </button>
  );
}

export function StudioUpdates({
  operator,
  manage,
  confirmVersion,
  onRequest,
  onUnlock,
  onClose,
}) {
  const { t, lang } = useStudio();
  const { data, error, checking } = useStudioRelease(true);
  const [sending, setSending] = useState(false);
  const [activation, setActivation] = useState(restoreActivation);
  const [timedOut, setTimedOut] = useState(false);
  const [issue, setIssue] = useState("");
  const activeRequest = useRef(false);
  const row = useRef(null);

  useEffect(() => {
    if (location.hash === "#/settings/updates") {
      row.current?.scrollIntoView({ block: "center" });
      row.current?.focus({ preventScroll: true });
    }
  }, []);
  useEffect(() => {
    if (!activation || timedOut) return;
    let live = true;
    let timer;
    async function poll() {
      let result;
      try {
        result = await readRelease("?poll=1&t=" + Date.now());
      } catch {
        /* The listener briefly closes while the host restarts. */
      }
      if (!live) return;
      if (result && installed(result.currentVersion, activation.version)) {
        storeActivation(null);
        const url = new URL(location.href);
        url.searchParams.set(
          "studio-version",
          normalized(result.currentVersion),
        );
        if (url.href === location.href) location.reload();
        else location.replace(url.href);
        return;
      }
      const failure = result?.lastFailure;
      if (
        failure &&
        normalized(failure.version) === normalized(activation.version) &&
        timestamp(failure.at) >= activation.started - 2000
      ) {
        storeActivation(null);
        setActivation(null);
        setIssue("The update failed. Studio restored the previous version.");
        void checkRelease();
        return;
      }
      if (
        Date.now() - (activation.checked || activation.started) >=
        settleTime
      ) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(poll, 2500);
    }
    timer = setTimeout(poll, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [activation, timedOut]);

  function beginWatch(version, started = Date.now()) {
    const item = { version: normalized(version), started, checked: Date.now() };
    storeActivation(item);
    setActivation(item);
    setTimedOut(false);
  }
  async function toggleAutomatic() {
    if (activeRequest.current || !data?.supported || !operator) return;
    activeRequest.current = true;
    setSending(true);
    setIssue("");
    try {
      await api("system/updates/automatic", "POST", { enabled: !data.automatic });
      await checkRelease();
    } catch (err) {
      if (err.status === 403) manage();
      else setIssue(err.message || "Automatic updates could not be changed.");
    } finally {
      activeRequest.current = false;
      setSending(false);
    }
  }
  async function install() {
    if (activeRequest.current || !confirmVersion) return;
    if (
      !data?.available ||
      !data.supported ||
      error ||
      normalized(confirmVersion) !== normalized(data.latestVersion)
    ) {
      setIssue(
        "The available release has changed. Check the version and confirm again.",
      );
      onClose();
      void checkRelease(true);
      return;
    }
    activeRequest.current = true;
    setSending(true);
    setIssue("");
    const target = confirmVersion;
    const started = Date.now();
    try {
      await api("system/updates", "POST", { version: target });
      beginWatch(target, started);
      onClose();
    } catch (err) {
      if (err.status === 403) {
        onUnlock(target);
        return;
      }
      onClose();
      if (err.status === 409) {
        setIssue(
          err.message ||
            "The available release has changed. Check the version and confirm again.",
        );
        void checkRelease(true);
      } else if (
        !err.status ||
        ([502, 503, 504].includes(err.status) &&
          (!err.message ||
            err.message === "The server could not be reached. Try again."))
      ) {
        // A restart can interrupt the response after the operator's request was accepted.
        setIssue(
          "Connection interrupted. Checking whether the requested version started.",
        );
        beginWatch(target, started);
      } else setIssue(err.message || "Studio could not install this release.");
    } finally {
      activeRequest.current = false;
      setSending(false);
    }
  }
  const available = Boolean(data?.available && isVersion(data.latestVersion));
  const offer = available && !error;
  const checked = data?.checkedAt ? timestamp(data.checkedAt) : 0;
  const installedVersion = data?.currentVersion;
  const landed =
    installedVersion &&
    new URLSearchParams(location.search).get("studio-version") ===
      normalized(installedVersion);
  const versionText = (key, version) =>
    t(key).replace("{version}", version || "—");
  return (
    <section
      className="system-row studio-updates"
      id="studio-updates"
      aria-labelledby="studio-updates-title"
      ref={row}
      tabIndex="-1"
    >
      <div className="studio-release-copy">
        <h3 id="studio-updates-title">{t("Studio updates")}</h3>
        {installedVersion && (
          <p className="studio-version">
            {t("Current version")} <strong>{installedVersion}</strong>
          </p>
        )}
        <p role="status" aria-live="polite">
          {activation
            ? timedOut
              ? t(
                  "Studio has not confirmed the new version yet. Check its status again.",
                )
              : versionText(
                  "Waiting for Studio {version} to restart…",
                  activation.version,
                )
            : error
              ? t(error)
              : !data
                ? t("Checking for Studio releases…")
                : available
                  ? versionText(
                      "Version {version} is available.",
                      data.latestVersion,
                    )
                  : landed
                    ? versionText(
                        "Studio is now running version {version}.",
                        installedVersion,
                      )
                    : data.supported && isVersion(data.latestVersion) &&
                        normalized(installedVersion) !== normalized(data.latestVersion) &&
                        installed(installedVersion, data.latestVersion)
                      ? versionText("This local build is ahead of the latest official release ({version}).", data.latestVersion)
                    : data.latestVersion
                      ? t("Studio is up to date.")
                      : !data.supported && !checked
                        ? t(
                            "Open the official releases to check for a newer version.",
                          )
                        : t("No public release has been published yet.")}
        </p>
        {data && !data.supported && (
          <p>
            {t("This host requires a manual update from the official release.")}
          </p>
        )}
        {checked > 0 && !activation && (
          <small>
            {t("Last checked")}{" "}
            <time dateTime={new Date(checked).toISOString()}>
              {new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(checked)}
            </time>
          </small>
        )}
        <a
          className="studio-release-link"
          href={releaseLink(data?.releaseUrl)}
          target="_blank"
          rel="noreferrer"
        >
          {t("Official releases")}
          <ArrowUpRight size={13} aria-hidden="true" />
        </a>
        {data?.supported && typeof data.automatic === "boolean" && !activation && (
          <div className="studio-auto-update">
            <div>
              <strong>{t("Automatic updates")}</strong>
              <span>{t(data.automatic ? "On" : "Off")}</span>
              {operator ? (
                <button type="button" role="switch" aria-label={t("Automatic updates")}
                  aria-checked={data.automatic} disabled={checking || sending}
                  onClick={toggleAutomatic} />
              ) : (
                <button type="button" onClick={manage}>{t("Unlock to change")}</button>
              )}
            </div>
            <p>{t("Checks official releases hourly. After 30 minutes of inactivity, Studio backs up the database and briefly restarts with its apps to install a newer version.")}</p>
            {data.automatic && data.lastFailure?.version === data.latestVersion && (
              <p role="status">{t("The last update failed. Automatic installation will wait for a newer release.")}</p>
            )}
            {data.automatic && data.automaticFailure && (
              <p role="status">{t(data.automaticFailure)}</p>
            )}
          </div>
        )}
        <Err error={issue} />
      </div>
      <div className="system-buttons">
        {activation ? (
          timedOut && (
            <>
              <Btn
                icon="refresh"
                onClick={() => {
                  setIssue("");
                  beginWatch(activation.version, activation.started);
                }}
              >
                {t("Check installed version")}
              </Btn>
              <Btn
                onClick={() => {
                  storeActivation(null);
                  setActivation(null);
                  setTimedOut(false);
                  setIssue("");
                  void checkRelease();
                }}
              >
                {t("Return to update details")}
              </Btn>
            </>
          )
        ) : (
          <>
            <Btn
              icon="refresh"
              disabled={checking || sending}
              onClick={() => {
                setIssue("");
                void checkRelease(true);
              }}
            >
              {t(checking ? "Checking…" : "Check for updates")}
            </Btn>
            {offer && data.supported && (
              <Btn
                variant="primary"
                disabled={sending}
                onClick={() => {
                  setIssue("");
                  onRequest(data.latestVersion);
                }}
              >
                <ArrowDownToLine size={15} aria-hidden="true" />
                {t("Update Studio")}
              </Btn>
            )}
          </>
        )}
      </div>
      {confirmVersion && (
        <Modal
          title={t("Install Studio update")}
          close={() => {
            if (!activeRequest.current) onClose();
          }}
        >
          <p>
            {versionText(
              "Install version {version} from the official GitHub release and restart this Studio?",
              confirmVersion,
            )}
          </p>
          <p>
            {t(
              "Save open drafts before continuing. Studio and its hosted apps will briefly go offline.",
            )}
          </p>
          <div className="actions">
            <Btn disabled={sending} onClick={onClose}>
              {t("Cancel")}
            </Btn>
            <Btn variant="primary" disabled={sending} onClick={install}>
              <Icon name={sending ? "loading" : "download"} size={15} />
              {t(sending ? "Verifying release…" : "Install update")}
            </Btn>
          </div>
        </Modal>
      )}
    </section>
  );
}
