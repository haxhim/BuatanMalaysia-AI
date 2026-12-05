import React from "react";
import { parseProjectSchema, schemaPath } from "../shared/project-schema.js";
import { useStudio } from "./ui";

const accessLabels = {
  private: "Each member’s records",
  members: "Members can read, admins can write",
  public: "Public can read, admins can write",
  admin: "App admins only",
};

export function SchemaProposal({ changes, previous }) {
  const { t } = useStudio();
  if (!Object.hasOwn(changes, schemaPath)) return null;
  let proposed, original;
  try {
    proposed = parseProjectSchema(changes).tables;
    original = parseProjectSchema(previous || {}).tables;
  } catch {
    return null;
  }
  const names = [
    ...new Set([...Object.keys(proposed), ...Object.keys(original)]),
  ];
  const changed = names.filter(
    (key) =>
      !previous ||
      JSON.stringify(original[key]) !== JSON.stringify(proposed[key]),
  );
  if (!changed.length) return null;
  return (
    <section
      className="schema-proposal"
      aria-label={t("Proposed database structure")}
    >
      <h3>{t("Proposed database structure")}</h3>
      <ul>
        {changed.map((key) => {
          const table = proposed[key];
          return (
            <li key={key}>
              <strong>{table?.label || key}</strong>
              {table ? (
                <>
                  <span> · {t(accessLabels[table.access])}</span>
                  <div>
                    {Object.entries(table.fields).map(([field, spec]) => (
                      <code key={field}>
                        {field} ({spec.type}){" "}
                      </code>
                    ))}
                  </div>
                </>
              ) : (
                <span> · {t("Remove table")}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
