import React, { useState } from "react";
import { Database, Table2 } from "lucide-react";
import {
  api,
  Btn,
  Empty,
  Field,
  Form,
  Icon,
  LoadError,
  Modal,
  useLoad,
  useStudio,
} from "./ui";
import "./project-database.css";

const tableNames = {
  members: "App users",
  enquiries: "Enquiries",
  records: "Member records",
  orders: "Orders",
  reservations: "Reservations",
  billing: "Payments",
  "seed.plans": "Subscription plans",
  "seed.resources": "Library resources",
  "seed.catalog": "Product catalog",
  "seed.editions": "Product editions",
  "seed.services": "Services",
};
const columnNames = {
  id: "ID",
  name: "Name",
  email: "Email",
  role: "App role",
  password: "Password",
  created: "Created",
  updated: "Updated",
  member: "Member ID",
  topic: "Topic",
  message: "Message",
  collection: "Collection",
  data: "Data",
  address: "Address",
  items: "Items",
  total: "Total",
  quantity: "Quantity",
  price: "Price",
  status: "Status",
  method: "Payment method",
  edition: "Edition",
  initials: "Initials",
  initials_price: "Initials price",
  request: "Request ID",
  visitor: "Visitor ID",
  payment: "Payment reference",
  note: "Note",
  kind: "Payment type",
  item: "Item",
  reference: "Payment reference",
  paid_at: "Paid at",
  version: "Row version",
};
const typeNames = {
  text: "Text",
  email: "Email",
  password: "Password",
  integer: "Integer",
  number: "Number",
  boolean: "Boolean",
  enum: "Choice",
  date: "Date",
  datetime: "Date and time",
  json: "JSON",
};
const pageSize = 20;
const tableLabel = (table, t) =>
  table.logicalName
    ? table.label || table.logicalName
    : t(tableNames[table.key] || table.key.replace(/^seed\./, ""));
const fieldLabel = (field, t) =>
  field.authored
    ? field.label || field.key
    : t(columnNames[field.key] || field.key);
const rowLabel = (row, table) =>
  String(
    row.name ||
      row.email ||
      row.title ||
      row.data?.name ||
      row.data?.title ||
      row.topic ||
      (table?.logicalName &&
        table.columns
          .filter((field) => field.authored && field.type === "text")
          .map((field) => row[field.key])
          .find(Boolean)) ||
      row.id,
  ).slice(0, 120);
const accountRole = (preset, t) =>
  t(
    {
      admin: "App administrator",
      user: "App user",
      member: "Member",
      customer: "Customer",
    }[preset.role] || "Member",
  );

function localDateTime(value) {
  if (!value) return "";
  const instant = new Date(value);
  if (!Number.isFinite(instant.getTime())) return "";
  const wallTime = new Date(
    instant.getTime() - instant.getTimezoneOffset() * 60000,
  );
  return wallTime
    .toISOString()
    .slice(0, -1)
    .replace(/:00\.000$/, "")
    .replace(/\.000$/, "");
}

function display(value, field, lang, t, expanded = false) {
  if (value == null || value === "") return "—";
  const locale = lang === "ms" ? "ms-MY" : "en-GB";
  if (field.type === "date" || field.type === "datetime") {
    const dayOnly = field.type === "date" && field.authored;
    const date = new Date(
      dayOnly ? value + "T00:00:00Z" : field.authored ? value : Number(value),
    );
    if (Number.isFinite(date.getTime())) {
      const options = dayOnly
        ? { dateStyle: "medium", timeZone: "UTC" }
        : { dateStyle: "medium", timeStyle: "short" };
      return new Intl.DateTimeFormat(locale, options).format(date);
    }
  }
  if (field.type === "boolean") return t(value ? "Yes" : "No");
  return typeof value === "object"
    ? JSON.stringify(value, null, expanded ? 2 : undefined)
    : String(value);
}

function DatabaseLoading() {
  const { t } = useStudio();
  return (
    <div className="db-loading" role="status">
      <Icon name="loading" className="spin" size={16} />
      {t("Loading database…")}
    </div>
  );
}

function SecretDialog({ details, close }) {
  const { t } = useStudio();
  const [visible, setVisible] = useState(true),
    [copied, setCopied] = useState(false),
    [copyError, setCopyError] = useState("");
  const passwordField = React.useRef(null);
  async function copy() {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(details.password);
      setCopied(true);
    } catch {
      setVisible(true);
      passwordField.current?.focus();
      passwordField.current?.select();
      setCopyError("Select and copy the password from the field.");
    }
  }
  return (
    <Modal title={t("App sign-in details")} close={close}>
      <div className="db-secret">
        <p>
          {t(
            "Copy this password before closing. You can set a new password later.",
          )}
        </p>
        {details.email && (
          <Field label={t("Email")}>
            <input value={details.email} readOnly />
          </Field>
        )}
        <Field label={t("Generated password")}>
          <input
            ref={passwordField}
            readOnly
            type={visible ? "text" : "password"}
            autoComplete="off"
            spellCheck="false"
            value={details.password}
          />
        </Field>
        <div className="db-actions">
          <Btn icon="copy" onClick={copy}>
            {t(copied ? "Password copied" : "Copy password")}
          </Btn>
          <button
            type="button"
            className="text-btn"
            onClick={() => setVisible(!visible)}
          >
            {t(visible ? "Hide password" : "Show password")}
          </button>
        </div>
        {copyError && <p role="status">{t(copyError)}</p>}
        {details.loginPath && (
          <a
            className="link-btn"
            href={details.loginPath}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Open app login")} <Icon name="external" size={14} />
          </a>
        )}
        <Btn variant="primary" onClick={close}>
          {t("Done")}
        </Btn>
      </div>
    </Modal>
  );
}

function PresetCard({ preset, loginPath, multiple, onAction }) {
  const { t } = useStudio();
  return (
    <section
      className="db-preset"
      aria-label={
        multiple
          ? accountRole(preset, t) + " · " + t("Preset login")
          : t("Preset login")
      }
    >
      <span className="db-key-tile">
        <Icon name="key" size={20} />
      </span>
      <div className="db-preset-copy">
        <h2>
          {multiple
            ? accountRole(preset, t) + " · " + t("Preset login")
            : t("Preset login")}
        </h2>
        {preset.active ? (
          <p>
            <strong>{preset.email}</strong>
            {!multiple && <span> · {accountRole(preset, t)}</span>}
          </p>
        ) : (
          <p>{t("Create a preset account to sign in to this app.")}</p>
        )}
      </div>
      <div className="db-actions">
        {preset.active && loginPath && (
          <a
            className="link-btn"
            href={loginPath}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Open app login")} <Icon name="external" size={13} />
          </a>
        )}
        <Btn
          icon="key"
          onClick={() =>
            onAction(
              preset.active
                ? preset.canReveal
                  ? "reveal"
                  : "resetPreset"
                : "createPreset",
            )
          }
        >
          {t(
            preset.active
              ? preset.canReveal
                ? "Reveal preset password"
                : "Reset preset password"
              : "Create preset login",
          )}
        </Btn>
      </div>
    </section>
  );
}

function MemberInput({ id, base, stage, ...props }) {
  const load = useLoad(
    base + "/members?" + new URLSearchParams({ stage, limit: "100" }),
  );
  return (
    <>
      <input id={id} {...props} list={id + "-members"} autoComplete="off" />
      <datalist id={id + "-members"}>
        {load.data?.rows.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name} · {user.email}
          </option>
        ))}
      </datalist>
    </>
  );
}

function RowFields({ table, row, t, formMode, base, stage }) {
  const creating = formMode === "create",
    fields = table.columns.filter(
      (field) =>
        (creating ? field.create : field.edit) &&
        (creating || field.type !== "password"),
    );
  const password = fields.find((field) => field.type === "password");
  return (
    <>
      {fields.map((field) => {
        const value = row?.[field.key];
        const common = {
          name: field.key,
          required: Boolean(field.required),
          defaultValue: value ?? "",
        };
        let control;
        if (field.type === "json") {
          const draft = value == null ? "{}" : JSON.stringify(value, null, 2);
          control = (
            <textarea
              {...common}
              className="db-json-input"
              spellCheck="false"
              rows={7}
              defaultValue={draft}
            />
          );
        } else if (field.type === "password") {
          control = (
            <input
              {...common}
              type="password"
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
            />
          );
        } else if (table.logicalName && field.key === "member") {
          control = <MemberInput {...common} base={base} stage={stage} />;
        } else if (field.type === "enum" || field.type === "boolean") {
          const choices =
            field.type === "boolean" ? ["true", "false"] : field.options;
          control = (
            <select
              {...common}
              defaultValue={value == null ? "" : String(value)}
            >
              <option value="" disabled={field.required}>
                {t(field.required ? "Choose a value" : "Not set")}
              </option>
              {choices.map((option) => (
                <option key={option} value={option}>
                  {field.type === "boolean"
                    ? t(option === "true" ? "Yes" : "No")
                    : option}
                </option>
              ))}
            </select>
          );
        } else if (field.options?.length) {
          control = (
            <select {...common} defaultValue={value ?? field.options[0]}>
              {field.options.map((option) => (
                <option key={option} value={option}>
                  {field.key === "role"
                    ? accountRole({ role: option }, t)
                    : option}
                </option>
              ))}
            </select>
          );
        } else if (field.type === "integer" || field.type === "number") {
          control = (
            <input
              {...common}
              type="number"
              step={field.type === "integer" ? "1" : "any"}
            />
          );
        } else if (field.authored && field.type === "date") {
          control = <input {...common} type="date" />;
        } else if (field.type === "datetime") {
          control = (
            <input
              {...common}
              type="datetime-local"
              step="0.001"
              defaultValue={localDateTime(value)}
            />
          );
        } else if (field.key === "message" || field.key === "address") {
          control = <textarea {...common} rows={4} />;
        } else {
          control = (
            <input
              {...common}
              type={field.type === "email" ? "email" : "text"}
              autoComplete="off"
            />
          );
        }
        return (
          <Field key={field.key} label={fieldLabel(field, t)}>
            {control}
          </Field>
        );
      })}
      {creating && table.key.startsWith("seed.") && (
        <small className="db-hint">
          {t("Enter the row ID in the ID field or in its JSON data.")}
        </small>
      )}
      {password && (
        <>
          <small className="db-hint">
            {t("Use 10 to 200 characters for the app password.")}
          </small>
          <Field label={t("Confirm password")}>
            <input
              type="password"
              name="passwordConfirmation"
              required
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
            />
          </Field>
        </>
      )}
    </>
  );
}

function rowValues(fields, table, creating, row) {
  const result = {};
  for (const field of table.columns) {
    if (
      !(creating ? field.create : field.edit) ||
      !Object.hasOwn(fields, field.key)
    )
      continue;
    const value = fields[field.key];
    if (value === "" && field.authored && !field.required) {
      result[field.key] = null;
    } else if (field.type === "json") {
      try {
        result[field.key] = JSON.parse(value);
      } catch {
        throw new Error("Enter valid JSON in the data field.");
      }
    } else if (field.type === "integer") {
      if (value === "" && !field.required) continue;
      if (value === "" || !Number.isSafeInteger(Number(value)))
        throw new Error("Enter a whole number.");
      result[field.key] = Number(value);
    } else if (field.type === "number") {
      if (value === "" || !Number.isFinite(Number(value)))
        throw Error("Enter a valid number.");
      result[field.key] = Number(value);
    } else if (field.type === "boolean") {
      if (value !== "true" && value !== "false") throw Error("Choose a value");
      result[field.key] = value === "true";
    } else if (field.type === "datetime") {
      const instant = new Date(value);
      if (!Number.isFinite(instant.getTime()))
        throw Error("Enter a valid date and time.");
      const previous = row?.[field.key];
      result[field.key] =
        value === localDateTime(previous) ? previous : instant.toISOString();
    } else if (field.key === "member" && table.logicalName && !value) {
      continue;
    } else {
      if (field.type === "password" && value !== fields.passwordConfirmation)
        throw new Error("The passwords do not match.");
      result[field.key] = value;
    }
  }
  return result;
}

function Structure({ table }) {
  const { t } = useStudio();
  return (
    <div
      className="db-table-scroll"
      role="region"
      aria-label={t("Table structure")}
      tabIndex={0}
    >
      <table className="db-schema">
        <thead>
          <tr>
            <th scope="col">{t("Column")}</th>
            <th scope="col">{t("Data type")}</th>
            {table.logicalName && <th scope="col">{t("Required")}</th>}
            <th scope="col">{t("Access")}</th>
          </tr>
        </thead>
        <tbody>
          {table.columns.map((field) => (
            <tr key={field.key}>
              <th scope="row">
                {field.label && field.label !== field.key && (
                  <span>{field.label} </span>
                )}
                <code>{field.key}</code>
              </th>
              <td>
                {t(
                  field.type === "date" && !field.authored
                    ? "Date and time"
                    : typeNames[field.type] || field.type,
                )}
                {field.type === "enum" && (
                  <small> · {field.options.join(", ")}</small>
                )}
              </td>
              {table.logicalName && (
                <td>{field.create ? t(field.required ? "Yes" : "No") : "—"}</td>
              )}
              <td>
                {t(
                  field.type === "password"
                    ? "Write only"
                    : field.edit
                      ? "Editable"
                      : field.create
                        ? "Set on creation"
                        : "Read only",
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DataRows({
  table,
  base,
  stage,
  offset,
  setOffset,
  inspect,
  refreshKey,
}) {
  const { t, lang } = useStudio();
  const load = useLoad(
    base +
      "/" +
      encodeURIComponent(table.key) +
      "?" +
      new URLSearchParams({
        stage,
        offset: String(offset),
        limit: String(pageSize),
      }),
    refreshKey,
  );
  const data = load.data;
  if (load.error) return <LoadError error={load.error} reload={load.reload} />;
  if (!data || data.offset !== offset) return <DatabaseLoading />;
  const columns = table.columns.filter(
    (field) => field.type !== "password" && field.key !== "version",
  );
  const preferred = columns.filter(
    (field) => !["id", "created", "updated"].includes(field.key),
  );
  const visible = [
    ...preferred,
    ...columns.filter((field) => !preferred.includes(field)),
  ].slice(0, 4);
  const total = data.total,
    first = total && data.rows.length ? offset + 1 : 0,
    last = Math.min(offset + data.rows.length, total);
  const emptyDetails = {
    members: "Accounts created here or through the app appear in this table.",
    orders: "Completed checkouts appear in this table.",
    reservations: "Fieldbook reservations appear in this table.",
    enquiries: "Submitted app enquiries appear in this table.",
    records: "Records saved by app members appear in this table.",
  };
  return (
    <>
      {data.rows.length ? (
        <div
          className="db-table-scroll"
          role="region"
          tabIndex={0}
          aria-label={t("Table rows")}
        >
          <table className="db-row-table">
            <thead>
              <tr>
                {visible.map((field) => (
                  <th scope="col" key={field.key}>
                    {fieldLabel(field, t)}
                  </th>
                ))}
                <th scope="col">{t("Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.id}>
                  {visible.map((field) => (
                    <td key={field.key}>
                      <span>{display(row[field.key], field, lang, t)}</span>
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className="db-view-row"
                      aria-label={t("View row") + " · " + rowLabel(row, table)}
                      onClick={() => inspect(row)}
                    >
                      {t("View row")} <Icon name="right" size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon="inbox"
          title={t("No rows to display")}
          detail={t(
            emptyDetails[table.key] ||
              "Rows saved in this environment appear here.",
          )}
        />
      )}
      <div className="db-pagination">
        <span>
          {total && data.rows.length
            ? t("{first}–{last} of {total} rows")
                .replace("{first}", first)
                .replace("{last}", last)
                .replace("{total}", total)
            : t("{total} rows").replace("{total}", total)}
        </span>
        <div className="db-actions">
          <Btn
            icon="left"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - pageSize))}
          >
            {t("Previous")}
          </Btn>
          <Btn
            disabled={offset + data.rows.length >= total}
            onClick={() => setOffset(offset + pageSize)}
          >
            {t("Next")} <Icon name="right" size={14} />
          </Btn>
        </div>
      </div>
    </>
  );
}

function RowDetails({ table, row, act, close }) {
  const { t, lang } = useStudio();
  const isUser = table.key === "members";
  return (
    <Modal
      title={t(isUser ? "App user details" : "Row details")}
      close={close}
      wide
    >
      <dl className="db-row-details">
        {table.columns
          .filter(
            (field) => field.type !== "password" && field.key !== "version",
          )
          .map((field) => (
            <div key={field.key}>
              <dt>
                {fieldLabel(field, t)}{" "}
                {field.key !== fieldLabel(field, t) && <code>{field.key}</code>}
              </dt>
              <dd>{display(row[field.key], field, lang, t, true)}</dd>
            </div>
          ))}
      </dl>
      <div className="db-actions db-dialog-actions">
        {table.canEdit && (
          <Btn icon="edit" onClick={() => act("edit")}>
            {t(isUser ? "Edit app user" : "Edit row")}
          </Btn>
        )}
        {isUser && table.canEdit && (
          <>
            <Btn icon="key" onClick={() => act("setPassword")}>
              {t("Set password")}
            </Btn>
            <Btn icon="refresh" onClick={() => act("generatePassword")}>
              {t("Generate password")}
            </Btn>
          </>
        )}
        {table.canDelete && (
          <Btn icon="delete" variant="danger" onClick={() => act("delete")}>
            {t(isUser ? "Delete app user" : "Delete row")}
          </Btn>
        )}
      </div>
    </Modal>
  );
}

function DatabaseDialog({
  action,
  setAction,
  table,
  row,
  info,
  base,
  close,
  changed,
  showSecret,
  preset,
}) {
  const { t } = useStudio();
  const stage = "?stage=" + encodeURIComponent(info.stage),
    target = base + "/" + encodeURIComponent(table?.key || "members");
  const rowPath = row && target + "/" + encodeURIComponent(row.id);
  const user = table?.key === "members";
  if (action === "detail")
    return <RowDetails table={table} row={row} act={setAction} close={close} />;
  if (action === "create" || action === "edit") {
    const creating = action === "create";
    const label = creating
      ? user
        ? "Create app user"
        : "Add row"
      : user
        ? "Edit app user"
        : "Edit row";
    return (
      <Modal title={t(label)} close={close}>
        <Form
          label={creating ? label : "Save changes"}
          onSubmit={async (fields) => {
            const values = rowValues(fields, table, creating, row);
            await api(
              (creating ? target : rowPath) + stage,
              creating ? "POST" : "PATCH",
              { values, ...(creating ? {} : { version: row.version }) },
            ).catch((error) => {
              const key =
                /^Check the ([a-z][a-z0-9_]*) field \([a-z]+\)\.$/.exec(
                  error.message,
                )?.[1];
              const field =
                table.logicalName &&
                table.columns.find(
                  (column) => column.authored && column.key === key,
                );
              if (!field) throw error;
              throw Error(
                t("Check the value for {field} ({type}).")
                  .replace("{field}", () => fieldLabel(field, t))
                  .replace("{type}", () => t(typeNames[field.type])),
              );
            });
            changed(creating ? "Row added." : "Changes saved");
          }}
        >
          <RowFields
            table={table}
            row={row}
            t={t}
            formMode={action}
            base={base}
            stage={info.stage}
          />
        </Form>
      </Modal>
    );
  }
  if (action === "setPassword")
    return (
      <Modal title={t("Set password")} close={close}>
        <Form
          label="Set password"
          icon="key"
          onSubmit={async (fields) => {
            if (fields.password !== fields.confirm)
              throw new Error("The passwords do not match.");
            await api(rowPath + stage, "PATCH", {
              values: { password: fields.password },
              version: row.version,
            });
            changed("App password changed.");
          }}
        >
          <p className="db-form-copy">{row.email}</p>
          <Field label={t("New password")}>
            <input
              autoFocus
              type="password"
              name="password"
              required
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
            />
          </Field>
          <small className="db-hint">
            {t("Use 10 to 200 characters for the app password.")}
          </small>
          <Field label={t("Confirm password")}>
            <input
              type="password"
              name="confirm"
              required
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
            />
          </Field>
        </Form>
      </Modal>
    );
  const titles = {
    delete: user ? "Delete app user" : "Delete row",
    generatePassword: "Generate password",
    resetTable: "Restore starter rows",
    reveal: "Reveal preset password",
    resetPreset: "Reset preset password",
    createPreset: "Create preset login",
  };
  const hints = {
    delete: user
      ? "Delete this app user from the selected environment?"
      : "Delete this row from the selected environment?",
    generatePassword:
      "Generate a new app password? The previous password will stop working.",
    resetTable:
      "Restore the original rows for this table? This removes the changes made to this table in the selected environment.",
    reveal:
      "The generated password can be revealed once. Copy it before closing the sign-in details.",
    resetPreset:
      "Generate a new preset password? The previous password will stop working.",
    createPreset: "Create a new preset account in the selected environment?",
  };
  return (
    <Modal title={t(titles[action])} close={close}>
      <Form
        label={titles[action]}
        icon={action === "delete" ? "delete" : "check"}
        onSubmit={async () => {
          if (action === "delete") {
            await api(rowPath + stage, "DELETE", { version: row.version });
            changed("Row deleted.");
            return;
          }
          if (action === "resetTable") {
            await api(target + "/reset" + stage, "POST");
            changed("Starter rows restored.");
            return;
          }
          const isRow = action === "generatePassword";
          const path = isRow
            ? rowPath + "/reset"
            : base +
              "/preset/" +
              {
                reveal: "reveal",
                resetPreset: "reset",
                createPreset: "create",
              }[action];
          const body = isRow
            ? { version: row.version }
            : action === "resetPreset"
              ? { slot: preset.slot, version: preset.version }
              : { slot: preset.slot };
          const result = await api(path + stage, "POST", body);
          showSecret({
            password: result.password,
            email: isRow ? row.email : result.preset?.email || preset.email,
            loginPath: info.loginPath,
          });
        }}
      >
        <p className="db-form-copy">{t(hints[action])}</p>
        {(row || action === "resetTable" || preset?.active) && (
          <strong className="db-subject">
            {row
              ? rowLabel(row, table)
              : action === "resetTable"
                ? tableLabel(table, t)
                : preset.email}
          </strong>
        )}
      </Form>
    </Modal>
  );
}

export function ProjectDatabase({ project }) {
  const { t, notify } = useStudio(),
    base = "projects/" + project.id + "/database";
  const [stage, setStage] = useState(""),
    [section, setSection] = useState("tables"),
    [selected, setSelected] = useState(""),
    [displayTab, setDisplayTab] = useState("rows");
  const [offset, setOffset] = useState(0),
    [refreshKey, refresh] = useState(0),
    [action, act] = useState(""),
    [row, setRow] = useState(null),
    [secret, setSecret] = useState(null),
    [presetSlot, setPresetSlot] = useState("");
  const load = useLoad(
    base + (stage ? "?stage=" + encodeURIComponent(stage) : ""),
    refreshKey,
  );
  const info =
    load.data && (!stage || load.data.stage === stage) ? load.data : null;
  const presets = info?.presets?.length
    ? info.presets
    : info?.preset?.supported
      ? [info.preset]
      : [];
  const tables = info?.tables || [],
    members = tables.find((table) => table.key === "members");
  const preferred = {
    membership: "members",
    system: "members",
    shop: "seed.catalog",
    corporate: "seed.services",
    sales: "seed.editions",
    blank: "records",
  }[project.template];
  const table =
    section === "users"
      ? presets.length
        ? members
        : null
      : tables.find(
          (item) =>
            item.key ===
            (selected ||
              tables.find((item) => item.logicalName)?.key ||
              preferred),
        ) || tables[0];
  const loginPath = /^\/(?!\/)/.test(info?.loginPath || "")
    ? info.loginPath
    : null;
  function changeStage(value) {
    setStage(value);
    setSelected("");
    setOffset(0);
    setRow(null);
    act("");
    setSecret(null);
  }
  function choose(value) {
    setSelected(value);
    setOffset(0);
    setDisplayTab("rows");
  }
  function changed(message) {
    act("");
    setRow(null);
    refresh((n) => n + 1);
    notify(t(message));
  }
  function setMode(value) {
    setSection(value);
    setOffset(0);
    setDisplayTab("rows");
  }
  function open(action, row = null, slot = "") {
    setPresetSlot(slot);
    setRow(row);
    act(action);
  }
  return (
    <main className="project-db" aria-label={t("Project database")}>
      <div className="db-inner">
        <header className="db-header">
          <span className="db-header-icon">
            <Database size={24} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <div>
            <h1>{t("Project database")}</h1>
            <p>
              {project.name} <span>· SQLite</span>
            </p>
          </div>
          <div className="db-header-controls">
            {info && (
              <label>
                {t("Environment")}
                <select
                  aria-label={t("Database environment")}
                  value={info.stage}
                  onChange={(event) => changeStage(event.target.value)}
                >
                  {info.availableStages.map((value) => (
                    <option key={value} value={value}>
                      {t(value === "live" ? "Deployed app" : "Preview")}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Btn icon="refresh" onClick={() => refresh((n) => n + 1)}>
              {t("Refresh")}
            </Btn>
          </div>
        </header>
        {load.error ? (
          <LoadError error={load.error} reload={load.reload} />
        ) : !info ? (
          <DatabaseLoading />
        ) : (
          <>
            {presets.length > 0 && (
              <div
                className={
                  "db-presets" + (presets.length > 1 ? " multiple" : "")
                }
              >
                {presets.map((preset) => (
                  <PresetCard
                    key={preset.slot || "user"}
                    preset={preset}
                    multiple={presets.length > 1}
                    loginPath={loginPath}
                    onAction={(value) => open(value, null, preset.slot)}
                  />
                ))}
              </div>
            )}
            <nav className="db-section-nav" aria-label={t("Database sections")}>
              <button
                type="button"
                aria-pressed={section === "tables"}
                onClick={() => setMode("tables")}
              >
                <Table2 size={16} aria-hidden="true" />
                {t("Tables")}
                <small>{tables.length}</small>
              </button>
              <button
                type="button"
                aria-pressed={section === "users"}
                onClick={() => setMode("users")}
              >
                <Icon name="users" size={16} />
                {t("App users")}
                {members && <small>{members.count}</small>}
              </button>
            </nav>
            {table ? (
              <div
                className={
                  "db-browser" +
                  (section === "users" ? " db-users-browser" : "")
                }
              >
                {section === "tables" && (
                  <aside
                    className="db-tables"
                    aria-label={t("Database tables")}
                  >
                    <h2>{t("Tables")}</h2>
                    {tables.map((item) => (
                      <button
                        type="button"
                        key={item.key}
                        onClick={() => choose(item.key)}
                        aria-pressed={table.key === item.key}
                      >
                        <Table2
                          size={15}
                          strokeWidth={1.7}
                          aria-hidden="true"
                        />
                        <span>{tableLabel(item, t)}</span>
                        <small>{item.count}</small>
                      </button>
                    ))}
                  </aside>
                )}
                <section className="db-content">
                  <div className="db-table-head">
                    <div>
                      <h2>{tableLabel(table, t)}</h2>
                      <code>{table.logicalName || table.sqlName}</code>
                      {table.logicalName && (
                        <p className="db-form-copy">
                          {t(
                            {
                              private:
                                "Members manage their own rows. App administrators can view all rows.",
                              members:
                                "Members can view rows. App administrators manage them.",
                              admin:
                                "App administrators can view and manage rows.",
                              public:
                                "Anyone can view rows. App administrators manage them.",
                            }[table.access],
                          )}
                        </p>
                      )}
                    </div>
                    <div className="db-actions">
                      {table.canCreate && (
                        <Btn
                          variant="primary"
                          icon="plus"
                          onClick={() => open("create")}
                        >
                          {t(
                            table.key === "members"
                              ? "Create app user"
                              : "Add row",
                          )}
                        </Btn>
                      )}
                      {table.key.startsWith("seed.") && table.canReset && (
                        <Btn icon="refresh" onClick={() => open("resetTable")}>
                          {t("Restore starter rows")}
                        </Btn>
                      )}
                    </div>
                  </div>
                  <div
                    className="db-display"
                    role="group"
                    aria-label={t("Table view")}
                  >
                    <button
                      type="button"
                      aria-pressed={displayTab === "rows"}
                      onClick={() => setDisplayTab("rows")}
                    >
                      {t("Rows")}
                    </button>
                    <button
                      type="button"
                      aria-pressed={displayTab === "structure"}
                      onClick={() => setDisplayTab("structure")}
                    >
                      {t("Structure")}
                    </button>
                  </div>
                  {displayTab === "structure" ? (
                    <Structure table={table} />
                  ) : (
                    <DataRows
                      key={info.stage + "-" + table.key}
                      table={table}
                      base={base}
                      stage={info.stage}
                      offset={Math.min(
                        offset,
                        Math.max(0, Math.floor((table.count - 1) / pageSize)) *
                          pageSize,
                      )}
                      setOffset={setOffset}
                      inspect={(record) => open("detail", record)}
                      refreshKey={refreshKey}
                    />
                  )}
                </section>
              </div>
            ) : (
              <div className="db-empty">
                <Empty
                  icon={section === "users" ? "users" : "projects"}
                  title={t(
                    section === "users"
                      ? "This project has no app login"
                      : "No database tables yet",
                  )}
                  detail={t(
                    section === "users"
                      ? "Choose a template with app sign-in to manage accounts here."
                      : "Tables provided by this project appear here.",
                  )}
                />
              </div>
            )}
          </>
        )}
      </div>
      {info && action && (
        <DatabaseDialog
          key={action}
          action={action}
          setAction={act}
          row={row}
          table={table}
          base={base}
          info={{ ...info, loginPath }}
          preset={
            presets.find((preset) => preset.slot === presetSlot) || presets[0]
          }
          close={() => act("")}
          changed={changed}
          showSecret={(details) => {
            act("");
            setSecret(details);
            refresh((n) => n + 1);
          }}
        />
      )}
      {secret && (
        <SecretDialog details={secret} close={() => setSecret(null)} />
      )}
    </main>
  );
}
