// Positions describe card centres. The canvas projects them vertically on narrow screens.
import {
  triggerTypes as triggers,
  transformOperations,
  validateWorkflow,
} from "../../shared/automation.js";
export { triggers, transformOperations };
// Keep the total visible without loading either language pack on the canvas.
export const presetCount = 80;
export const transformLabels = {
  trim: "Trim spaces",
  uppercase: "Uppercase",
  lowercase: "Lowercase",
  slug: "URL slug",
  unique: "Remove duplicates",
  sort: "Sort lines",
  lines: "Count lines",
  words: "Count words",
  emails: "Extract emails",
  urls: "Extract links",
  sum: "Sum",
  average: "Average",
  min: "Minimum",
  max: "Maximum",
  myr: "Format as MYR",
  json: "Format JSON",
  keys: "List JSON keys",
  field: "Read JSON field",
  bullets: "Bullet list",
  numbered: "Numbered list",
};
export const nameOf = (n) =>
  n.type === "transform" ? transformLabels[n.config.operation] : labels[n.type];
export const actions = ["format", "condition", "ai", "inbox"];
export const labels = {
  transform: "Transform",
  manual: "Manual input",
  schedule: "Schedule",
  enquiry: "New enquiry",
  order: "New order",
  format: "Format text",
  condition: "Condition",
  ai: "Ask AI",
  inbox: "Save to inbox",
};
export const operators = {
  contains: "Contains",
  equals: "Equals",
  not_empty: "Is not empty",
  greater: "Greater than",
};
export const portLabels = { next: "Next step", yes: "Yes", no: "No" };
export const ports = (type) => (type === "inbox" ? [] : type === "condition" ? ["yes", "no"] : ["next"]);
export const triggerOf = (flow) => flow.nodes.find((n) => triggers.includes(n.type));
export const fields = ({ name, nodes, edges }) => ({ name, nodes, edges });
export const isAI = (flow) => flow.nodes.some((n) => n.type === "ai");
const step = (id, type, config = {}) => ({ id, type, config, x: 0, y: 0 });
const link = (from, to, port = "next") => ({ from, to, port });
const clamp = (v) => Math.min(10000, Math.max(-10000, Math.round(v)));
export const coords = (x, y) => ({ x: clamp(x), y: clamp(y) });

export function starters(t) {
  const make = (name, detail, input, nodes, edges) => ({
    detail: t(detail),
    input: t(input),
    flow: arrange({ name: t(name), nodes, edges }),
  });
  return [
    make(
      "Enquiry routing",
      "Sort requests for a quote into a priority inbox.",
      "Can I get a quote for 30 gift boxes?",
      [
        step("start", "manual"),
        step("route", "condition", { operator: "contains", value: t("quote") }),
        step("match", "inbox", { title: t("Priority enquiries") }),
        step("other", "inbox", { title: t("General enquiries") }),
      ],
      [link("start", "route"), link("route", "match", "yes"), link("route", "other", "no")],
    ),
    make(
      "AI reply drafts",
      "Draft a reply for each new website enquiry, ready for review.",
      "Can I collect my order this Friday?",
      [
        step("start", "enquiry", { projectId: "" }),
        step("reply", "ai", {
          prompt: t("Write a short, friendly reply to this enquiry. Avoid making promises. {{text}}"),
        }),
        step("result", "inbox", { title: t("Draft reply") }),
      ],
      [link("start", "reply"), link("reply", "result")],
    ),
    make(
      "Large order alerts",
      "Flag orders over RM 500 from a live store.",
      "650",
      [
        step("start", "order", { projectId: "" }),
        step("route", "condition", { operator: "greater", value: "500" }),
        step("summary", "format", { template: t("Order for RM {{text}} received on {{date}}.") }),
        step("result", "inbox", { title: t("Large order") }),
      ],
      [link("start", "route"), link("route", "summary", "yes"), link("summary", "result")],
    ),
    make(
      "Daily checklist",
      "Send yourself a checklist every 24 hours.",
      "",
      [
        step("start", "schedule", { minutes: 1440 }),
        step("summary", "format", {
          template: t("Review new orders, reply to enquiries and check stock for {{date}}."),
        }),
        step("result", "inbox", { title: t("Daily checklist") }),
      ],
      [link("start", "summary"), link("summary", "result")],
    ),
    make(
      "Blank workflow",
      "Start with an input and add your own steps.",
      "",
      [step("start", "manual")],
      [],
    ),
  ];
}

export function configFor(type, t) {
  switch (type) {
    case "schedule":
      return { minutes: 60 };
    case "order":
    case "enquiry":
      return { projectId: "" };
    case "condition":
      return { operator: "contains", value: t("quote") };
    case "format":
      return { template: "{{text}}" };
    case "ai":
      return { prompt: t("Summarise this in one sentence. {{text}}") };
    case "inbox":
      return { title: t("Workflow result") };
    default:
      return {};
  }
}

export function detailFor({ type, config: c }, t, projects) {
  switch (type) {
    case "manual":
      return t("Run on demand");
    case "transform":
      return c.operation === "field" ? c.value : t("Previous output");
    case "schedule":
      return t("Every") + " " + c.minutes + " " + t("minutes");
    case "order":
    case "enquiry":
      return projects.find((p) => p.id === c.projectId)?.name || t("Choose a project");
    case "condition":
      return t(operators[c.operator]) + (c.operator === "not_empty" ? "" : " “" + c.value + "”");
    case "format":
      return c.template;
    case "ai":
      return c.prompt;
    case "inbox":
      return c.title;
  }
}

export function arrange(flow) {
  // Count leaves so each branch is centred above its own subtree.
  const placed = new Map();
  let lane = 0;
  const visit = (id, level) => {
    if (placed.has(id)) return placed.get(id).y;
    const node = flow.nodes.find((n) => n.id === id);
    if (!node) return 0;
    const p = { x: level * 276, y: 0 };
    placed.set(id, p);
    const children = ports(node.type)
      .map((port) => flow.edges.find((e) => e.from === id && e.port === port)?.to)
      .filter(Boolean);
    const rows = children.map((next) => visit(next, level + 1));
    p.y = rows.length ? (rows[0] + rows[rows.length - 1]) / 2 : lane++ * 178;
    return p.y;
  };
  visit(triggerOf(flow)?.id, 0);
  flow.nodes.forEach((n) => visit(n.id, 0));
  return { ...flow, nodes: flow.nodes.map((n) => ({ ...n, ...placed.get(n.id) })) };
}

function descendants(flow, id) {
  const seen = new Set([id]);
  for (const node of seen) flow.edges.filter((e) => e.from === node).forEach((e) => seen.add(e.to));
  return seen;
}
export function targets(flow, from) {
  return flow.nodes.filter((n) => !triggers.includes(n.type) && !descendants(flow, n.id).has(from));
}
export function wire(flow, from, port, to) {
  if (to && !targets(flow, from).some((n) => n.id === to)) return flow;
  const edges = flow.edges.filter((e) => !(e.from === from && e.port === port) && e.to !== to);
  if (to) edges.push(link(from, to, port));
  return { ...flow, edges };
}
export function removeStep(flow, id) {
  if (triggerOf(flow)?.id === id) return flow;
  const old = flow.edges.find((e) => e.to === id);
  const children = flow.edges.filter((e) => e.from === id);
  const edges = flow.edges.filter((e) => e.from !== id && e.to !== id);
  if (old && children.length === 1) edges.push({ ...old, to: children[0].to });
  return { ...flow, nodes: flow.nodes.filter((n) => n.id !== id), edges };
}

// A dropped step splices into an edge, or connects to the nearest open port.
export function insert(flow, type, t, id, position, source) {
  const root = triggerOf(flow);
  const operation = transformOperations.includes(type) ? type : null;
  if (operation) type = "transform";
  const config = operation
    ? { operation, ...(operation === "field" ? { value: "order.id" } : {}) }
    : configFor(type, t);
  if (triggers.includes(type)) {
    return {
      flow: {
        ...flow,
        nodes: flow.nodes.map((n) => (n === root ? { ...n, type, config, ...position } : n)),
      },
      id: root.id,
    };
  }
  const node = { ...step(id, type, config), ...position };
  const open = flow.nodes.flatMap((n) =>
    ports(n.type)
      .filter((port) => !flow.edges.some((e) => e.from === n.id && e.port === port))
      .map((port) => ({
        from: n.id,
        port,
        x: n.x + 276,
        y: n.y + (port === "yes" ? -86 : port === "no" ? 86 : 0),
      })),
  );
  if (position)
    open.sort(
      (a, b) =>
        Math.hypot(a.x - position.x, a.y - position.y) - Math.hypot(b.x - position.x, b.y - position.y),
    );
  const outlet = source || open[0] || (type !== "inbox" && flow.edges.at(-1));
  let edges = flow.edges;
  if (outlet) {
    const old = edges.find((e) => e.from === outlet.from && e.port === outlet.port);
    if (!old || type !== "inbox") {
      edges = edges.filter((e) => e !== old).concat(link(outlet.from, id, outlet.port));
      if (old) edges.push(link(id, old.to, ports(type)[0]));
    }
  }
  const next = { ...flow, nodes: [...flow.nodes, node], edges };
  return { flow: position ? next : arrange(next), id };
}

export function issue(flow, projects, forActivation = false) {
  if (!flow.name.trim()) return "Give this workflow a name.";
  const root = triggerOf(flow);
  if (!root || flow.nodes.length < 2) return "Add an action after the trigger.";
  if (descendants(flow, root.id).size !== flow.nodes.length)
    return "Connect every step to the trigger before running.";
  for (const { type, config: c } of flow.nodes) {
    if (type === "schedule" && (!Number.isInteger(c.minutes) || c.minutes < 5 || c.minutes > 10080))
      return "Set an interval from 5 to 10,080 minutes.";
    if (
      forActivation &&
      ["order", "enquiry"].includes(type) &&
      !projects.some((p) => p.id === c.projectId)
    )
      return "Choose a project for the trigger.";
    if (
      type === "condition" &&
      c.operator !== "not_empty" &&
      (!c.value.trim() || (c.operator === "greater" && !Number.isFinite(Number(c.value))))
    )
      return "Enter a comparison value for the condition.";
    if (type === "transform" && c.operation === "field" && !c.value?.trim())
      return "Enter a valid JSON field path.";
    if (type === "format" && !c.template.trim()) return "Enter text for the format step.";
    if (type === "ai" && !c.prompt.trim()) return "Enter instructions for the AI step.";
    if (type === "inbox" && !c.title.trim()) return "Give the inbox item a title.";
  }
  return "";
}

export function presetFrom({ category, name, input, steps }, t) {
  const nodes = [],
    edges = [];
  function append(type, config = {}) {
    const id = "s" + nodes.length,
      previous = nodes.at(-1);
    if (previous) edges.push(link(previous.id, id, previous.type === "condition" ? "yes" : "next"));
    nodes.push(step(id, type, config));
  }
  if (!["order", "enquiry", "schedule"].includes(Array.isArray(steps[0]) ? steps[0][0] : steps[0]))
    append("manual");
  for (const item of steps) {
    const [type, arg, value] = Array.isArray(item) ? item : [item];
    if (transformOperations.includes(type))
      append("transform", type === "field" ? { operation: type, value: arg } : { operation: type });
    else if (type === "format") append(type, { template: arg });
    else if (type === "ai") append(type, { prompt: arg });
    else if (type === "schedule") append(type, { minutes: Number(arg) });
    else if (type === "condition") append(type, { operator: arg, value });
    else if (type === "enquiry" || type === "order") append(type, { projectId: "" });
    else throw Error("Unknown preset step");
  }
  append("inbox", { title: name });
  const flow = arrange(validateWorkflow({ name, nodes, edges }, { runnable: true, sample: true }));
  return {
    category,
    input,
    flow,
    detail: nodes
      .slice(0, -1)
      .map((n) => t(nameOf(n)))
      .join(" → "),
  };
}
