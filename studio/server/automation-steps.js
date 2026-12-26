import { check, fail } from "./core.js";

function matches(text, { operator, value }) {
  const a = text.trim().toLowerCase(),
    b = value.trim().toLowerCase();
  if (operator === "not_empty") return !!a;
  if (operator === "contains") return a.includes(b);
  if (operator === "equals") return a === b;
  return !!a && Number.isFinite(Number(a)) && Number(a) > Number(b);
}
function expand(template, vars, max = 8000) {
  let size = 0;
  // A single substitution pass keeps customer-provided placeholders literal.
  return template
    .replace(/{{\s*(input|text|date|name|topic|total)\s*}}/g, (_, key) => {
      const value = vars[key].slice(0, Math.max(0, max - size));
      size += value.length;
      return value;
    })
    .slice(0, max);
}

const invalidNumbers = "Use numbers separated by commas or new lines.";
const invalidJSON = "Enter valid JSON with up to 32 levels.";
const oversized = "Keep the transformation result within 8000 characters.";
const myr = new Intl.NumberFormat("en-MY", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function numericTransform(text, operation) {
  const values = text
    .trim()
    .split(/,[ \t]*(?:\r\n?|\n)?|\r\n?|\n/)
    .map((item) => {
      const token = item.trim();
      const n = Number(token);
      check(
        /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token) &&
          Number.isFinite(n),
        400,
        invalidNumbers,
      );
      return n;
    });
  if (operation === "myr") {
    check(values.length === 1, 400, "Enter one number to format as RM.");
    return "RM " + myr.format(values[0]);
  }
  if (operation === "min") return String(Math.min(...values));
  if (operation === "max") return String(Math.max(...values));
  let result = values.reduce((sum, n) => sum + n, 0);
  check(Number.isFinite(result), 400, invalidNumbers);
  if (operation === "average") result /= values.length;
  // Hide binary floating-point noise in ordinary decimal totals.
  return String(
    Number.isInteger(result) ? result : Number(result.toPrecision(15)),
  );
}

function jsonTransform(text, operation, path) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    fail(400, invalidJSON);
  }
  // Bound nesting before pretty printing so indentation cannot amplify a
  // small input into a huge string or overflow the JS stack.
  const stack = [[data, 0]];
  while (stack.length) {
    const [entry, depth] = stack.pop();
    if (entry && typeof entry === "object") {
      check(depth < 32, 400, invalidJSON);
      for (const child of Object.values(entry)) stack.push([child, depth + 1]);
    } else if (typeof entry === "number")
      check(Number.isFinite(entry), 400, invalidJSON);
  }
  if (operation === "json") return JSON.stringify(data, null, 2);
  if (operation === "keys") {
    check(
      data && typeof data === "object" && !Array.isArray(data),
      400,
      "Enter a JSON object to list its keys.",
    );
    return Object.keys(data).join("\n");
  }
  // The validator restricts paths to simple segments. Only descend into
  // JSON containers and only by their own keys or array element indices.
  for (const part of path.split(".")) {
    check(
      data &&
        typeof data === "object" &&
        Object.hasOwn(data, part) &&
        (!Array.isArray(data) || /^\d+$/.test(part)),
      400,
      "The JSON field was not found.",
    );
    data = data[part];
  }
  return typeof data === "string" ? data : JSON.stringify(data);
}

function extractURLs(text) {
  const results = [];
  for (const match of text.matchAll(/\bhttps?:\/\/[^\s<>"'`]+/gi)) {
    const raw = match[0];
    let end = raw.length;
    while (end && ".,;:!?)]}".includes(raw[end - 1])) end--;
    const url = raw.slice(0, end);
    if (URL.canParse(url)) results.push(url);
  }
  return results.join("\n");
}

// Pure text operations. Each step consumes only its predecessor's output.
function transform(text, { operation, value }) {
  check(text.length <= 8000, 400, oversized);
  switch (operation) {
    case "uppercase":
      return text.toUpperCase();
    case "lowercase":
      return text.toLowerCase();
    case "slug":
      return text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "");
    case "words":
      return String(text.match(/\S+/g)?.length ?? 0);
    case "emails":
      return (
        text.match(/\b[\w.%+-]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,63}\b/gi) || []
      )
        .filter((email) => !email.includes(".."))
        .join("\n");
    case "urls":
      return extractURLs(text);
    case "sum":
    case "average":
    case "min":
    case "max":
    case "myr":
      return numericTransform(text, operation);
    case "json":
    case "keys":
    case "field":
      return jsonTransform(text, operation, value);
  }
  const rows = text.split(/\r\n?|\n/).map((line) => line.trim());
  if (operation === "trim") return rows.join("\n").trim();
  const lines = rows.filter(Boolean);
  switch (operation) {
    case "lines":
      return String(lines.length);
    case "unique":
      return [...new Set(lines)].join("\n");
    case "sort":
      return lines.sort().join("\n");
    case "bullets":
      return lines.map((line) => "• " + line).join("\n");
    case "numbered":
      return lines.map((line, index) => index + 1 + ". " + line).join("\n");
    default:
      fail(400, "Check the workflow nodes and connections.");
  }
}

// Both Studio and the portable runner use the exact same bounded step interpreter.
// The caller owns authorization, storage and access to an AI provider.
export async function evaluateSteps(
  flow,
  trigger,
  run,
  event,
  checkActive,
  ask,
) {
  const vars = {
    input: event.input,
    text: event.input,
    date: new Date(run.created).toISOString(),
    name: event.name || "",
    topic: event.topic || "",
    total: trigger.type === "order" ? event.input : "",
  };
  let node = trigger;
  await checkActive();
  while (node) {
    let port = "next";
    const step = { node: node.id, status: "running", output: "" };
    run.steps.push(step);
    if (node.type === "condition") {
      port = matches(vars.text, node.config) ? "yes" : "no";
      step.port = port;
    } else if (node.type === "format") {
      vars.text = expand(node.config.template, vars);
    } else if (node.type === "transform") {
      vars.text = transform(vars.text, node.config);
      check(vars.text.length <= 8000, 400, oversized);
    } else if (node.type === "ai") {
      const prompt = expand(node.config.prompt, vars);
      check(prompt.trim(), 400, "Enter instructions for the AI step.");
      vars.text = (await ask(prompt)).slice(0, 8000);
    } else if (node.type === "inbox") {
      run.inbox = true;
      run.title = expand(node.config.title, vars, 120);
    }
    step.output = vars.text;
    step.status = "success";
    const edge = flow.edges.find((e) => e.from === node.id && e.port === port);
    node = edge && flow.nodes.find((n) => n.id === edge.to);
  }
  await checkActive();
  run.output = vars.text;
  run.status = "success";
}
