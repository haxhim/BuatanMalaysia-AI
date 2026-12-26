import React, { useState } from "react";
import { Check, Container, Copy, Download, Laptop, Server } from "lucide-react";
import { useStudio, Btn, Err, Modal } from "../ui";
import { fields, isAI, issue, triggerOf } from "./flow";
import { IconButton } from "./Canvas";

const start = "docker compose up -d --build --wait";
const expose = "docker compose -f compose.yaml -f compose.live.yaml up -d --build --wait";

export function DockerPreset({ flow, close }) {
  const { t, lang } = useStudio();
  const [remote, setRemote] = useState(false);
  const [live, setLive] = useState(false);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const trigger = triggerOf(flow);
  const warning = issue(flow, []);
  const command = remote && live ? expose : start;
  const download = async () => {
    if (busy || warning) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/automation/docker", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "content-type": "application/json",
          "x-studio-language": lang,
          "x-studio-request": "1",
        },
        body: JSON.stringify({ workflow: fields(flow) }),
      });
      if (!response.ok) throw Error((await response.json()).error);
      if (!response.headers.get("content-type")?.startsWith("application/zip"))
        throw Error("Docker preset unavailable. Rebuild Studio.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download =
        "Buma-Automation-" +
        (flow.name.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 55) || "workflow") +
        ".zip";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      setError(e instanceof TypeError ? "Connection lost. Reconnect and try again." : e.message);
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
    } catch {
      setError("Select the result and copy it manually.");
    }
  };
  return (
    <Modal title={t("Export Docker preset")} close={close}>
      <div className="ba-dialog ba-deploy">
        <div className="ba-deploy-title">
          <Container size={24} />
          <b>{flow.name}</b>
        </div>
        <div className="ba-deploy-tabs">
          <button aria-pressed={!remote} onClick={() => setRemote(false)}>
            <Laptop size={17} />
            {t("This computer")}
          </button>
          <button aria-pressed={remote} onClick={() => setRemote(true)}>
            <Server size={17} />
            {t("VPS · Always on")}
          </button>
        </div>
        <p>
          {t(
            remote
              ? "Copy the ZIP to a VPS with Docker. Extract it and run this command there over SSH. Your laptop can stay off."
              : "Extract the ZIP and run this command in its folder. Keep Docker and this computer running. Studio can close.",
          )}
        </p>
        {remote && (
          <label className="ba-checkbox">
            <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
            {t("Accept HTTPS webhooks")}
          </label>
        )}
        {remote && live && (
          <p>
            {t(
              "Point a domain to the VPS, open ports 80 and 443 and set BUMA_DOMAIN in .env. The guide explains how to retrieve your private token.",
            )}
          </p>
        )}
        <div className="ba-command">
          <code>{command}</code>
          <IconButton
            icon={copied === command ? Check : Copy}
            label={t("Copy command")}
            onClick={copy}
          />
        </div>
        <p>
          {t(
            trigger.type === "schedule"
              ? "The timer starts on deployment. Pause any duplicate schedule in Studio."
              : trigger.type === "manual"
                ? "Run on demand from the terminal or send an authenticated webhook."
                : "Connect your event sender to /hook. This copy has no connection to your Studio database.",
          )}
        </p>
        {isAI(flow) && (
          <p className="ba-provider-note">
            {t(
              "AI waits for a separate API key and approval on the host. Follow the AI instructions in README.md.",
            )}
          </p>
        )}
        <small>
          {t(
            "Includes workflow text and prompts. Review them before sharing. Studio logins, connection keys, samples and run history stay behind.",
          )}
        </small>
        <Err error={warning || error} />
        <footer>
          <Btn onClick={close}>{t("Done")}</Btn>
          <Btn variant="primary" disabled={busy || !!warning} onClick={download}>
            <Download size={16} />
            {t(busy ? "Preparing ZIP…" : "Download Docker ZIP")}
          </Btn>
        </footer>
      </div>
    </Modal>
  );
}
