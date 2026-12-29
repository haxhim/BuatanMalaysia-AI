import React, { useRef, useState } from "react";
import { Cloud, Container } from "lucide-react";
import { api, Btn, Err, Icon, nav, useStudio } from "./ui";
import "./online-deployment.css";

const platform = "https://platform.buma-ai.com/?view=deployment";
const hosting = {
  serverless: {
    icon: Cloud, label: "Serverless",
    detail: "Shared Supabase Postgres · 1 hosting credit per successful publish or update.",
  },
  docker: {
    icon: Container, label: "Docker",
    detail: "Dedicated container and private PostgreSQL database · 5 hosting credits per successful publish or update.",
  },
};
const states = {
  queued: "Deployment queued",
  deploying: "Deployment in progress",
  live: "Your app is live",
  failed: "Deployment failed",
  removing: "Deployment is being removed",
};
const labelRule = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const labelHint = "Use 1–63 lowercase letters, numbers or hyphens. Start and end with a letter or number.";

function PlatformLink({ children }) {
  return (
    <a href={platform} target="_blank" rel="noreferrer" className="online-link">
      {children}<Icon name="external" size={15} />
    </a>
  );
}

function Gate({ message, children }) {
  const { t } = useStudio();
  return (
    <div className="online-gate">
      <Cloud aria-hidden="true" />
      <h3>{t(message)}</h3>
      {children}
    </div>
  );
}

export function OnlineDeployment({ project, dirty, editing, save, close, working, setWorking }) {
  const { data, t } = useStudio();
  const [mode, setMode] = useState("serverless");
  const [label, setLabel] = useState("");
  const [review, setReview] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const codeInput = useRef(null);
  const valid = labelRule.test(label);

  if (!data.onlineDeployment)
    return <Gate message="Open Studio on this computer to deploy online." />;
  if (project.assignment)
    return <Gate message="Classroom assignments cannot be published from the student workspace." />;
  if (data.user.role === "guest")
    return (
      <Gate message="Sign in to Studio to deploy online.">
        <Btn icon="login" variant="primary" onClick={() => {
          sessionStorage.setItem("studio-sign-in-project", project.id);
          nav("login");
        }}>{t("Sign in")}</Btn>
      </Gate>
    );
  if (editing || dirty || project.sample)
    return (
      <Gate message={editing || dirty ? "Save your project before deploying." : "Edit and save this sample before deploying online."}>
        {dirty && !editing ? (
          <Btn icon="save" variant="primary" disabled={working} onClick={save}>
            {t("Save changes")}
          </Btn>
        ) : null}
        <Btn onClick={close}>{t("Back to workspace")}</Btn>
      </Gate>
    );

  async function submit(event) {
    event.preventDefault();
    if (working || !valid) return;
    setError("");
    if (!review) {
      setReview(true);
      return;
    }
    // Keep the code out of React state, navigation, project storage and retries.
    const code = codeInput.current.value.trim();
    codeInput.current.value = "";
    if (!code) {
      setError("Get a new one-time code from Buma Platform.");
      return;
    }
    setWorking(true);
    try {
      const result = await api("projects/" + project.id + "/online-deployment", "POST", {
        accountId: data.user.id, revision: project.revision,
        mode, subdomain: label, confirmed: true, code,
      });
      setReceipt(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setWorking(false);
    }
  }

  if (receipt) {
    const live = receipt.status === "live";
    return (
      <div className="online-gate online-receipt" role="status">
        <Icon name={live ? "check" : receipt.status === "failed" ? "warning" : "clock"} size={26} />
        <h3>{t(states[receipt.status])}</h3>
        {live ? <a href={receipt.url} target="_blank" rel="noreferrer" className="online-link">
          {receipt.url}<Icon name="external" size={16} />
        </a> : <span>{receipt.url}</span>}
        <p>{hosting[receipt.mode].label} · {t("Saved revision")} {receipt.revision}</p>
        <PlatformLink>{t("Check status in Buma Platform")}</PlatformLink>
      </div>
    );
  }

  return (
    <form className="online-deploy" onSubmit={submit} autoComplete="off" aria-busy={working}>
      <div className="online-heading">
        <h3>{t(review ? "Review deployment" : "Choose hosting")}</h3>
        {review ? <span>{t("Saved revision")} {project.revision}</span> :
          <PlatformLink>{t("Manage deployments")}</PlatformLink>}
      </div>
      {!review ? (
        <>
          <fieldset className="online-modes" aria-label={t("Choose hosting")}>
            {Object.entries(hosting).map(([key, { icon: Symbol, label, detail }]) => (
              <label key={key}>
                <Symbol aria-hidden="true" size={21} />
                <strong>{label}</strong>
                <input type="radio" name="mode" value={key} checked={mode === key}
                  onChange={() => setMode(key)} aria-label={label} />
                <span>{t(detail)}</span>
              </label>
            ))}
          </fieldset>
          <div className="online-address">
            <label htmlFor="online-label">{t("Public address")}</label>
            <div>
              <Icon name="globe" size={17} />
              <input id="online-label" value={label} placeholder="kedai-anda" required maxLength={63}
                aria-invalid={!!label && !valid} aria-describedby="online-hint"
                spellCheck={false} autoCapitalize="none" autoCorrect="off"
                onChange={e => setLabel(e.target.value.toLowerCase())} />
              <span>.haxlabs.cloud</span>
            </div>
            <small id="online-hint" aria-live="polite">
              {t(label && !valid ? labelHint : "Buma Platform checks availability when you deploy.")}
            </small>
          </div>
          <div className="online-footer">
            <span>{t("No local Docker installation required.")}</span>
            <Btn type="submit" variant="primary" disabled={!valid} icon="right">
              {t("Review deployment")}
            </Btn>
          </div>
        </>
      ) : (
        <>
          <div className="online-summary">
            <Icon name="globe" size={21} />
            <div>
              <strong>{label}.haxlabs.cloud</strong>
              <p>{project.name} · {hosting[mode].label}</p>
              <small>{t(hosting[mode].detail)}</small>
            </div>
          </div>
          <p>{t("Anyone with the address can open this app. Studio sends saved source, starter data and images to the Buma Platform account that issued the code. Check your files for secrets. Local records and settings stay here.")}</p>
          <div className="online-code">
            <div className="online-heading">
              <label htmlFor="online-code">{t("One-time upload code")}</label>
              <PlatformLink>{t("Get code from Buma Platform")}</PlatformLink>
            </div>
            <input id="online-code" ref={codeInput} type="password" autoComplete="off"
              autoFocus disabled={working} required maxLength={512} aria-describedby="online-code-help" />
            <small id="online-code-help">{t("The code is shown once, expires in 10 minutes and is used when your upload is queued.")}</small>
          </div>
          <Err error={error} />
          <div className="online-footer">
            <Btn icon="back" disabled={working} onClick={() => { setReview(false); setError(""); }}>
              {t("Back")}
            </Btn>
            <Btn variant="primary" icon={working ? "loading" : "launch"} type="submit" disabled={working}>
              {t(working ? "Uploading…" : "Confirm and deploy")}
            </Btn>
          </div>
        </>
      )}
    </form>
  );
}
