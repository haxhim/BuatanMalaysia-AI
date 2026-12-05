export const schemaPath = "database/schema.json";
const identifier = /^[a-z][a-z0-9_]{0,47}$/;
const types = [
  "text",
  "integer",
  "number",
  "boolean",
  "date",
  "datetime",
  "enum",
];
const scopes = ["private", "members", "admin", "public"];
const metadata = new Set([
  "id",
  "project",
  "stage",
  "member",
  "created",
  "updated",
  "version",
  "data",
]);
const dictionary = (object) =>
  object !== null && typeof object === "object" && !Array.isArray(object);

function invalid(message, status = 422) {
  throw Object.assign(new Error(message), { status });
}
function keys(object, allowed, path) {
  if (!dictionary(object)) invalid(path + " must be an object.");
  const unknown = Object.keys(object).find((key) => !allowed.includes(key));
  if (unknown !== undefined)
    invalid("Unsupported property in " + path + ": " + unknown + ".");
}
function checkName(name, field) {
  if (
    !identifier.test(name) ||
    name === "constructor" ||
    name === "prototype" ||
    (field && metadata.has(name))
  )
    invalid(
      "Choose a valid " +
        (field ? "field" : "table") +
        " identifier in " +
        schemaPath +
        ": " +
        name +
        ".",
    );
}
function checkedLabel(source, path) {
  if (!Object.hasOwn(source, "label")) return {};
  if (
    typeof source.label !== "string" ||
    !source.label.trim() ||
    source.label.length > 120
  )
    invalid("Use a label of 1 to 120 characters for " + path + ".");
  return { label: source.label.trim() };
}
function checkedField(field, path) {
  keys(field, ["type", "label", "required", "choices"], path);
  if (!types.includes(field.type))
    invalid("Choose a supported field type for " + path + ".");
  if (Object.hasOwn(field, "required") && typeof field.required !== "boolean")
    invalid("Use true or false for required in " + path + ".");
  const result = { type: field.type, ...checkedLabel(field, path) };
  if (Object.hasOwn(field, "required")) result.required = field.required;
  if (field.type === "enum") {
    if (
      !Array.isArray(field.choices) ||
      !field.choices.length ||
      field.choices.length > 64 ||
      field.choices.some(
        (value) =>
          typeof value !== "string" || !value.trim() || value.length > 120,
      ) ||
      new Set(field.choices).size !== field.choices.length
    )
      invalid("Provide 1 to 64 unique text choices for " + path + ".");
    result.choices = [...field.choices];
  } else if (Object.hasOwn(field, "choices"))
    invalid("Only enum fields accept choices in " + path + ".");
  return result;
}

export function parseProjectSchema(files) {
  if (!Object.hasOwn(files, schemaPath)) return { version: 1, tables: {} };
  let schema;
  try {
    if (typeof files[schemaPath] !== "string") throw Error();
    schema = JSON.parse(files[schemaPath]);
  } catch {
    invalid("Use valid JSON in " + schemaPath + ".");
  }
  keys(schema, ["version", "tables"], schemaPath);
  if (
    schema.version !== 1 ||
    !dictionary(schema.tables) ||
    Object.keys(schema.tables).length > 24
  )
    invalid(
      "Use schema version 1 and an object containing up to 24 tables in " +
        schemaPath +
        ".",
    );
  const tables = {};
  for (const [name, table] of Object.entries(schema.tables)) {
    checkName(name, false);
    keys(table, ["label", "access", "fields"], name);
    if (!scopes.includes(table.access))
      invalid(
        "Choose private, members, admin or public access for " + name + ".",
      );
    if (
      !dictionary(table.fields) ||
      !Object.keys(table.fields).length ||
      Object.keys(table.fields).length > 32
    )
      invalid("Define 1 to 32 fields in table " + name + ".");
    const fields = {};
    for (const [key, field] of Object.entries(table.fields)) {
      checkName(key, true);
      fields[key] = checkedField(field, name + "." + key);
    }
    tables[name] = {
      ...checkedLabel(table, name),
      access: table.access,
      fields,
    };
  }
  return { version: 1, tables };
}

// Older projects could already contain an unrelated file at this path. Account management
// and export can still read those projects while the owner corrects the manifest.
export function existingProjectSchema(files) {
  try {
    return parseProjectSchema(files);
  } catch {
    return null;
  }
}

function incompatibleChange(before, after) {
  if (!after) return "remove or rename this table";
  // Reducing the audience of a previously shared table grants no new read or write rights.
  const narrower =
    (before.access === "public" &&
      ["members", "admin"].includes(after.access)) ||
    (before.access === "members" && after.access === "admin");
  if (before.access !== after.access && !narrower)
    return "change this table's access";
  for (const [key, previous] of Object.entries(before.fields)) {
    const field = after.fields[key];
    if (!field) return "remove or rename " + key;
    if (field.type !== previous.type) return "change the type of " + key;
    if (field.required && !previous.required)
      return "make " + key + " required";
    if (previous.choices?.some((value) => !field.choices.includes(value)))
      return "remove choices from " + key;
  }
  for (const [key, field] of Object.entries(after.fields)) {
    if (!Object.hasOwn(before.fields, key) && field.required)
      return "add the required field " + key;
  }
  return null;
}

// These tables may be redesigned while empty. Storage guards the emptiness check in the same write.
export function incompatibleSchemaTables(previousFiles, newFiles) {
  const next = parseProjectSchema(newFiles);
  if (previousFiles[schemaPath] === newFiles[schemaPath]) return {};
  const previous = existingProjectSchema(previousFiles);
  if (!previous) return { "*": "replace an unrecognized table schema" };
  const changes = {};
  for (const [key, table] of Object.entries(previous.tables)) {
    const reason = incompatibleChange(table, next.tables[key]);
    if (reason) changes[key] = reason;
  }
  return changes;
}
export function validateSchemaChange(previousFiles, newFiles, populatedTables) {
  for (const [key, change] of Object.entries(
    incompatibleSchemaTables(previousFiles, newFiles),
  )) {
    if (
      populatedTables === undefined ||
      populatedTables.has(key) ||
      (key === "*" && populatedTables.size)
    )
      invalid(
        (key === "*" ? "The project database" : "Table " + key) +
          " has records. A migration is required to " +
          change +
          ".",
        409,
      );
  }
}

function dateValue(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  )
    return false;
  const stamp = Date.parse(value + "T00:00:00Z");
  return (
    Number.isFinite(stamp) &&
    new Date(stamp).toISOString().slice(0, 10) === value
  );
}
function instant(value) {
  if (
    typeof value !== "string" ||
    !dateValue(value.slice(0, 10)) ||
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      value,
    )
  )
    return null;
  const stamp = Date.parse(value);
  if (!Number.isFinite(stamp)) return null;
  const normalized = new Date(stamp).toISOString();
  return dateValue(normalized.slice(0, 10)) ? normalized : null;
}
function checkedValue(field, value, key) {
  if (value === null && !field.required) return null;
  let valid;
  switch (field.type) {
    case "text":
      valid =
        typeof value === "string" &&
        value.length <= 4000 &&
        (!field.required || value.trim().length > 0);
      break;
    case "integer":
      valid = Number.isSafeInteger(value);
      break;
    case "number":
      valid = Number.isFinite(value);
      break;
    case "boolean":
      valid = typeof value === "boolean";
      break;
    case "enum":
      valid = field.choices.includes(value);
      break;
    case "date":
      valid = dateValue(value);
      break;
    case "datetime": {
      const normalized = instant(value);
      if (normalized) return normalized;
      break;
    }
  }
  if (!valid) invalid("Check the " + key + " field (" + field.type + ").", 400);
  return value;
}
export function validateTableData(table, values, previous = {}) {
  if (!dictionary(values)) invalid("Provide table row data as an object.", 400);
  for (const key of Object.keys(values)) {
    if (!Object.hasOwn(table.fields, key))
      invalid("Unknown table field: " + key + ".", 400);
  }
  const row = {};
  const merged = { ...previous, ...values };
  for (const [key, field] of Object.entries(table.fields)) {
    if (Object.hasOwn(merged, key))
      row[key] = checkedValue(field, merged[key], key);
    else if (field.required)
      invalid("Complete the required field " + key + ".", 400);
  }
  if (new TextEncoder().encode(JSON.stringify(row)).byteLength > 16000)
    invalid("Keep table rows under 16 KB.", 400);
  return row;
}
