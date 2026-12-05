import React, { useState } from "react";
import {
  useStudio,
  useLoad,
  api,
  Busy,
  LoadError,
  Modal,
  Form,
  Field,
  Btn,
  PageHead,
  Icon,
  roles,
} from "./ui";
import { providers, providerKind } from "../shared/providers.js";
import { InviteLink } from "./Classrooms";
export function Admin() {
  const { t, refresh, notify } = useStudio(),
    r = useLoad("admin");
  const [tab, setTab] = useState("provider"),
    [modal, set] = useState(""),
    [user, setUser] = useState(null),
    [token, setToken] = useState(""),
    [test, setTest] = useState(""),
    [draftEndpoint, setDraftEndpoint] = useState(null),
    [secretText, setSecretText] = useState("");
  if (r.error) return <LoadError {...r} />;
  if (!r.data) return <Busy />;
  const org = r.data.institution,
    users = r.data.users;
  const endpoint = draftEndpoint ?? org.provider;
  const kind = providerKind(endpoint);
  const done = async () => {
    await refresh();
    r.reload();
    notify("Saved");
  };
  return (
    <>
      <PageHead title={t("Administration")} sub={t(org.name)} />
      <div className="tabs-line">
        {Object.entries({
          provider: "AI provider",
          people: "Users and roles",
          usage: "Usage reports",
          institution: "Institution settings",
        }).map(([k, v]) => (
          <button
            key={k}
            className={tab === k ? "active" : ""}
            onClick={() => setTab(k)}
          >
            {t(v)}
          </button>
        ))}
      </div>
      {tab === "provider" && (
        <div className="surface pad settings-panel">
          <div className="section-head">
            <h2>{t("Provider connection")}</h2>
            <span className={"pill " + (org.configured ? "green" : "")}>
              {t(org.configured ? "Configured" : "Setup required")}
            </span>
          </div>
          <Form
            label="Save connection"
            onSubmit={async (b) => {
              await api("admin/provider", "PUT", {
                ...b,
                models: b.models
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              });
              setSecretText("");
              setTest("");
              await done();
            }}
          >
            <Field label={t("AI provider")}>
              <select
                value={kind}
                onChange={(e) => {
                  setDraftEndpoint(providers[e.target.value].endpoint);
                  setSecretText("");
                  setTest("");
                }}
              >
                {Object.entries(providers).map(([k, item]) => (
                  <option key={k} value={k}>
                    {t(item.name)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Provider base URL")}>
              <input
                type="url"
                name="provider"
                value={endpoint}
                readOnly={kind !== "custom"}
                onChange={(e) => {
                  setDraftEndpoint(e.target.value);
                  setSecretText("");
                  setTest("");
                }}
                required
              />
            </Field>
            <Field label={t("API key")}>
              <input
                name="apiKey"
                value={secretText}
                onChange={(e) => setSecretText(e.target.value)}
                type="password"
                autoComplete="new-password"
                placeholder={
                  org.configured ? "••••••••••••••••" : t("Enter provider key")
                }
              />
            </Field>
            <Field label={t("Approved models")}>
              <input
                name="models"
                defaultValue={org.models.join(", ")}
                placeholder="model-id, another-model-id"
              />
            </Field>
            <small>
              {t("Enter comma-separated model IDs supported by your provider.")}
            </small>
          </Form>
          <div className="divider" />
          <Form
            label="Test connection"
            icon="activity"
            onSubmit={async () => {
              setTest("");
              const d = await api("admin/test", "POST");
              setTest(d.available.join(", ") || "—");
            }}
          />
          {test && (
            <div role="status" className="notice">
              <Icon name="check" />
              <span>
                {t("Connected. Available models")}
                <br />
                {test}
              </span>
            </div>
          )}
        </div>
      )}
      {tab === "people" && (
        <section className="surface">
          <div className="panel-head">
            <h2>{t("Users and roles")}</h2>
            <Btn
              icon="plus"
              onClick={() => {
                setToken("");
                set("invite");
              }}
            >
              {t("Invite user")}
            </Btn>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {["Name", "Role", "Access", "Allowance", "Actions"].map(
                    (x) => (
                      <th key={x}>{t(x)}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <small>{u.email}</small>
                    </td>
                    <td>{t(roles[u.role])}</td>
                    <td>{t(u.disabled ? "Disabled" : "Active")}</td>
                    <td>{u.quota ?? org.allowance}</td>
                    <td>
                      <Btn
                        icon="edit"
                        onClick={() => {
                          setUser(u);
                          set("user");
                        }}
                      >
                        {t("Edit")}
                      </Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === "usage" && (
        <section className="surface">
          <div className="panel-head">
            <h2>{t("Recorded AI usage")}</h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "User",
                    "Requests used",
                    "Remaining",
                    "Reported tokens",
                  ].map((s) => (
                    <th key={s}>{t(s)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.used}</td>
                    <td>{Math.max(0, (u.quota ?? org.allowance) - u.used)}</td>
                    <td>{u.tokens}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === "institution" && (
        <div className="surface pad settings-panel">
          <h2>{t("Institution settings")}</h2>
          <Form
            label="Save settings"
            onSubmit={async (b) => {
              await api("admin/institution", "PATCH", {
                ...b,
                allowance: Number(b.allowance),
                enabled: b.enabled === "on",
              });
              await done();
            }}
          >
            <Field label={t("Institution name")}>
              <input name="name" defaultValue={org.name} required />
            </Field>
            <Field label={t("Default request allowance per user")}>
              <input
                name="allowance"
                type="number"
                min="0"
                max="1000000"
                defaultValue={org.allowance}
                required
              />
            </Field>
            <label className="check-label">
              <input
                name="enabled"
                type="checkbox"
                defaultChecked={org.enabled}
              />
              {t("Enable AI access")}
            </label>
          </Form>
          {org.id === "personal" && (
            <div className="actions">
              <Btn
                icon="school"
                onClick={() => {
                  setToken("");
                  set("neworg");
                }}
              >
                {t("Create institution")}
              </Btn>
            </div>
          )}
        </div>
      )}
      {modal && (
        <Modal
          title={t(
            modal === "user"
              ? "Edit user"
              : modal === "neworg"
                ? "Create institution"
                : "Invite user",
          )}
          close={() => set("")}
        >
          {token && modal !== "user" ? (
            <InviteLink token={token} />
          ) : modal === "user" ? (
            <Form
              label="Save user"
              onSubmit={async (b) => {
                await api("admin/users/" + user.id, "PATCH", {
                  role: b.role,
                  quota: b.quota === "" ? null : Number(b.quota),
                  disabled: b.disabled === "on",
                });
                set("");
                await done();
              }}
            >
              <p>{user.email}</p>
              <Field label={t("Role")}>
                <select name="role" defaultValue={user.role}>
                  {["student", "lecturer", "admin"].map((k) => (
                    <option key={k} value={k}>
                      {t(roles[k])}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("Individual allowance")}>
                <input
                  name="quota"
                  type="number"
                  min="0"
                  defaultValue={user.quota ?? ""}
                  placeholder={t("Institution default")}
                />
              </Field>
              <label className="check-label">
                <input
                  type="checkbox"
                  name="disabled"
                  defaultChecked={!!user.disabled}
                />
                {t("Disable account access")}
              </label>
            </Form>
          ) : (
            <Form
              label="Create invitation"
              onSubmit={async (b) => {
                const result = await api(
                  modal === "neworg" ? "admin/institutions" : "admin/invite",
                  "POST",
                  { ...b, allowance: Number(b.allowance || 0) },
                );
                setToken(result.token);
              }}
            >
              {modal === "neworg" && (
                <>
                  <Field label={t("Institution name")}>
                    <input name="name" required />
                  </Field>
                  <Field label={t("Default request allowance per user")}>
                    <input
                      name="allowance"
                      required
                      type="number"
                      min="0"
                      defaultValue="30"
                    />
                  </Field>
                </>
              )}
              <Field
                label={t(modal === "neworg" ? "Administrator email" : "Email")}
              >
                <input name="email" required type="email" />
              </Field>
              {modal === "invite" && (
                <Field label={t("Role")}>
                  <select name="role">
                    {["student", "lecturer", "admin"].map((k) => (
                      <option key={k} value={k}>
                        {t(roles[k])}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </Form>
          )}
        </Modal>
      )}
    </>
  );
}
