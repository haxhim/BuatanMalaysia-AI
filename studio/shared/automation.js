// This is the complete, data-only Buma Automation language. Both editor input
// and model output pass through the same validator before the server uses them.
export const triggerTypes = ["manual", "schedule", "enquiry", "order"];
export const transformOperations = [
  "trim",
  "uppercase",
  "lowercase",
  "slug",
  "unique",
  "sort",
  "lines",
  "words",
  "emails",
  "urls",
  "sum",
  "average",
  "min",
  "max",
  "myr",
  "json",
  "keys",
  "field",
  "bullets",
  "numbered",
];
const fields = {
  manual: [],
  schedule: ["minutes"],
  enquiry: ["projectId"],
  order: ["projectId"],
  format: ["template"],
  transform: ["operation", "value"],
  condition: ["operator", "value"],
  ai: ["prompt"],
  inbox: ["title"],
};
const invalid = "Check the workflow nodes and connections.";
const incomplete = "Complete the node settings before running this workflow.";
const object = (v) => v && typeof v === "object" && !Array.isArray(v);
const bounded = (v, max) =>
  typeof v === "string" && v.length <= max && !v.includes("\0");
function requireValid(test, message = invalid) {
  if (!test) throw Object.assign(new Error(message), { status: 400 });
}
function settings(type, c, runnable, design) {
  requireValid(
    object(c) && Object.keys(c).every((k) => fields[type].includes(k)),
  );
  switch (type) {
    case "schedule":
      requireValid(
        Number.isInteger(c.minutes) && c.minutes >= 5 && c.minutes <= 10080,
        "Set an interval from 5 to 10,080 minutes.",
      );
      break;
    case "enquiry":
    case "order": {
      const projectId = c.projectId === undefined ? "" : c.projectId;
      requireValid(
        typeof projectId === "string" &&
          /^[a-zA-Z0-9_-]{0,100}$/.test(projectId),
      );
      requireValid(
        !runnable || design || projectId,
        "Choose a project for the trigger.",
      );
      return { projectId };
    }
    case "transform": {
      const { operation, value = "" } = c;
      requireValid(
        transformOperations.includes(operation) && bounded(value, 200),
      );
      if (operation !== "field") return { operation };
      const path = value.trim();
      const parts = path.split(".");
      requireValid(
        (!runnable && !path) ||
          (parts.length <= 32 &&
            parts.every(
              (part) =>
                /^[\p{L}\p{N}_$-]+$/u.test(part) &&
                !["__proto__", "prototype", "constructor"].includes(part),
            )),
        "Enter a valid JSON field path.",
      );
      return { operation, value: path };
    }
    case "condition": {
      const value = c.value === undefined ? "" : c.value;
      requireValid(
        ["equals", "contains", "not_empty", "greater"].includes(c.operator) &&
          bounded(value, 4000),
      );
      if (runnable && c.operator !== "not_empty")
        requireValid(
          value.trim() &&
            (c.operator !== "greater" || Number.isFinite(Number(value))),
          incomplete,
        );
      return { operator: c.operator, value };
    }
    case "ai":
    case "format":
    case "inbox": {
      const key = fields[type][0];
      requireValid(bounded(c[key], type === "inbox" ? 120 : 4000));
      requireValid(!runnable || c[key].trim(), incomplete);
      break;
    }
  }
  return { ...c };
}

export function validateWorkflow(
  value,
  { runnable = false, design = false, sample = false } = {},
) {
  requireValid(
    object(value) && bounded(value.name, 80) && value.name.trim(),
    "Give this workflow a name.",
  );
  const { nodes, edges } = value;
  requireValid(
    Array.isArray(nodes) &&
      nodes.length >= 1 &&
      nodes.length <= 20 &&
      Array.isArray(edges) &&
      edges.length < nodes.length,
  );
  const byId = new Map(),
    inputs = new Set(),
    outputs = new Map();
  let trigger;
  for (const n of nodes) {
    requireValid(
      object(n) &&
        Object.keys(n).every((k) =>
          ["id", "type", "x", "y", "config"].includes(k),
        ),
    );
    const {
      id,
      type,
      x = design ? 0 : undefined,
      y = design ? 0 : undefined,
    } = n;
    requireValid(
      typeof id === "string" &&
        /^[a-zA-Z0-9_-]{1,80}$/.test(id) &&
        !byId.has(id) &&
        typeof type === "string" &&
        Object.hasOwn(fields, type) &&
        [x, y].every((v) => Number.isFinite(v) && Math.abs(v) <= 10000),
    );
    if (triggerTypes.includes(type)) {
      requireValid(!trigger, "Use exactly one trigger per workflow.");
      trigger = id;
    }
    byId.set(id, {
      id,
      type,
      x,
      y,
      config: settings(type, n.config, runnable, design || sample),
    });
    outputs.set(id, new Map());
  }
  requireValid(trigger, "Use exactly one trigger per workflow.");
  for (const edge of edges) {
    requireValid(object(edge) && Object.keys(edge).length === 3);
    const { from, to, port } = edge;
    const node = byId.get(from);
    requireValid(
      node &&
        byId.has(to) &&
        to !== trigger &&
        !inputs.has(to) &&
        node.type !== "inbox" &&
        !outputs.get(from).has(port) &&
        (node.type === "condition"
          ? ["yes", "no"].includes(port)
          : port === "next"),
    );
    inputs.add(to);
    outputs.get(from).set(port, to);
  }
  // A forest with at most one parent per node has no cycles iff walking
  // from its roots reaches every node, including disconnected draft trees.
  const seen = new Set();
  let lane = 0;
  function visit(id, depth) {
    seen.add(id);
    const node = byId.get(id);
    const children = outputs.get(id);
    const first = lane;
    for (const port of ["next", "yes", "no"])
      if (children.has(port)) visit(children.get(port), depth + 1);
    if (!children.size) lane++;
    if (design) {
      node.x = 64 + depth * 300;
      node.y = 80 + (first + lane - 1) * 100;
    }
  }
  visit(trigger, 0);
  if (runnable)
    requireValid(
      seen.size === nodes.length && seen.size > 1,
      "Connect every step to the trigger before running.",
    );
  for (const id of byId.keys())
    if (id !== trigger && !inputs.has(id)) visit(id, 0);
  requireValid(seen.size === nodes.length);
  return {
    name: value.name.trim(),
    nodes: [...byId.values()],
    edges: edges.map(({ from, to, port }) => ({ from, to, port })),
  };
}
