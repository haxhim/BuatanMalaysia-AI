import {
  sqliteTable,
  sqliteView,
  blob,
  primaryKey,
  text,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const institutions = sqliteTable("institutions", {
  id: text().primaryKey(),
  name: text().notNull(),
  allowance: integer().notNull().default(30),
  provider: text().notNull().default("https://api.openai.com/v1"),
  providerRevision: integer("provider_revision").notNull().default(0),
  secret: text(),
  models: text().notNull().default("[]"),
  enabled: integer().notNull().default(1),
});
export const users = sqliteTable("users", {
  id: text().primaryKey(),
  email: text().unique(),
  name: text().notNull(),
  institution: text()
    .notNull()
    .references(() => institutions.id),
  role: text().notNull().default("student"),
  password: text(),
  recovery: text(),
  external: text().unique(),
  disabled: integer().notNull().default(0),
  quota: integer(),
  preferredConnection: text("preferred_connection"),
  onboarded: integer().notNull().default(0),
  created: integer().notNull(),
});
export const sessions = sqliteTable("sessions", {
  hash: text().primaryKey(),
  user: text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: integer().notNull(),
});
export const connections = sqliteTable(
  "ai_connections",
  {
    id: text().primaryKey(),
    owner: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text().notNull(),
    endpoint: text().notNull(),
    model: text().notNull(),
    secret: text().notNull(),
    revision: integer().notNull().default(1),
    created: integer().notNull(),
  },
  (t) => [index("connection_owner").on(t.owner)],
);
export const classrooms = sqliteTable("classrooms", {
  id: text().primaryKey(),
  institution: text()
    .notNull()
    .references(() => institutions.id),
  owner: text()
    .notNull()
    .references(() => users.id),
  name: text().notNull(),
  description: text().notNull(),
  created: integer().notNull(),
});
export const members = sqliteTable(
  "members",
  {
    classroom: text()
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    user: text()
      .notNull()
      .references(() => users.id),
    kind: text().notNull(),
  },
  (t) => [uniqueIndex("member_identity").on(t.classroom, t.user)],
);
export const invites = sqliteTable("invites", {
  hash: text().primaryKey(),
  institution: text()
    .notNull()
    .references(() => institutions.id),
  classroom: text().references(() => classrooms.id, { onDelete: "cascade" }),
  email: text().notNull(),
  role: text().notNull(),
  expires: integer().notNull(),
  accepted: text(),
});
export const assignments = sqliteTable("assignments", {
  id: text().primaryKey(),
  classroom: text()
    .notNull()
    .references(() => classrooms.id, { onDelete: "cascade" }),
  title: text().notNull(),
  instructions: text().notNull(),
  deadline: integer().notNull(),
  policy: text().notNull(),
  template: text().notNull(),
  starter: text().notNull(),
  created: integer().notNull(),
});
export const projects = sqliteTable(
  "projects",
  {
    id: text().primaryKey(),
    owner: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assignment: text().references(() => assignments.id),
    name: text().notNull(),
    description: text().notNull(),
    template: text().notNull(),
    files: text().notNull(),
    revision: integer().notNull().default(1),
    sample: integer().notNull().default(0),
    updated: integer().notNull(),
  },
  (t) => [
    index("project_owner").on(t.owner),
    uniqueIndex("assignment_work").on(t.owner, t.assignment),
  ],
);
export const runs = sqliteTable(
  "runs",
  {
    id: text().primaryKey(),
    project: text().references(() => projects.id, { onDelete: "set null" }),
    user: text()
      .notNull()
      .references(() => users.id),
    institution: text()
      .notNull()
      .references(() => institutions.id),
    mode: text().notNull(),
    model: text().notNull(),
    connection: text(),
    connectionRevision: integer("connection_revision"),
    language: text().notNull().default("en"),
    prompt: text().notNull(),
    attachments: text().notNull(),
    workflow: text().notNull().default("build"),
    target: text(),
    checkpoint: text(),
    question: text(),
    clarifications: text().notNull().default("[]"),
    state: text().notNull(),
    events: text().notNull(),
    message: text().notNull().default(""),
    changes: text().notNull().default("{}"),
    revision: integer().notNull(),
    charged: integer().notNull().default(1),
    tokens: integer(),
    created: integer().notNull(),
    updated: integer().notNull(),
  },
  (t) => [
    index("run_project").on(t.project, t.created),
    index("run_usage").on(t.user, t.institution, t.charged),
  ],
);
export const submissions = sqliteTable(
  "submissions",
  {
    id: text().primaryKey(),
    assignment: text()
      .notNull()
      .references(() => assignments.id),
    user: text()
      .notNull()
      .references(() => users.id),
    name: text().notNull(),
    files: text().notNull(),
    activity: text().notNull(),
    created: integer().notNull(),
    feedback: text().notNull().default(""),
    grade: integer(),
  },
  (t) => [uniqueIndex("submission_student").on(t.assignment, t.user)],
);
export const throttles = sqliteTable("throttles", {
  key: text().primaryKey(),
  count: integer().notNull(),
  until: integer().notNull(),
});

export const deployments = sqliteTable("deployments", {
  project: text()
    .primaryKey()
    .references(() => projects.id, { onDelete: "cascade" }),
  id: text().notNull().unique(),
  files: text().notNull(),
  revision: integer().notNull(),
  published: integer().notNull().default(1),
  updated: integer().notNull(),
});
export const paymentSettings = sqliteTable("app_payments", {
  project: text()
    .primaryKey()
    .references(() => projects.id, { onDelete: "cascade" }),
  brand: text().notNull(),
  secret: text().notNull(),
  cod: integer().notNull().default(1),
});
export const appMembers = sqliteTable(
  "app_members",
  {
    id: text().primaryKey(),
    project: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    stage: text().notNull(),
    email: text().notNull(),
    name: text().notNull(),
    password: text().notNull(),
    created: integer().notNull(),
    version: integer().notNull().default(1),
    deleted: integer().notNull().default(0),
    role: text().notNull().default("user"),
  },
  (t) => [uniqueIndex("app_member_email").on(t.project, t.stage, t.email)],
);
export const appVisitors = sqliteTable("app_visitors", {
  hash: text().primaryKey(),
  project: text()
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(),
  member: text().references(() => appMembers.id),
  cart: text().notNull().default("{}"),
  expires: integer().notNull(),
});
export const appOrders = sqliteTable(
  "app_orders",
  {
    id: text().primaryKey(),
    project: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    stage: text().notNull(),
    member: text()
      .notNull()
      .references(() => appMembers.id),
    request: text().notNull(),
    name: text().notNull(),
    email: text().notNull(),
    address: text().notNull(),
    items: text().notNull(),
    total: integer().notNull(),
    method: text().notNull(),
    status: text().notNull(),
    purchase: text(),
    checkout: text(),
    created: integer().notNull(),
  },
  (t) => [
    index("app_order_events").on(t.project, t.stage, t.created),
    uniqueIndex("app_order_request").on(
      t.project,
      t.stage,
      t.member,
      t.request,
    ),
  ],
);
export const appBilling = sqliteTable("app_billing", {
  id: text().primaryKey(),
  project: text().notNull().references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(),
  kind: text().notNull(),
  item: text().notNull(),
  payer: text().notNull(),
  request: text().notNull(),
  reference: text(),
  name: text().notNull(),
  email: text().notNull(),
  items: text().notNull(),
  total: integer().notNull(),
  days: integer().notNull().default(0),
  status: text().notNull().default("new"),
  purchase: text(),
  checkout: text(),
  paid_at: integer(),
  created: integer().notNull(),
}, (t) => [
  uniqueIndex("app_billing_request").on(t.project, t.stage, t.kind, t.payer, t.request),
  uniqueIndex("app_billing_open_plan").on(t.project, t.stage, t.payer, t.item)
    .where(sql`kind = 'plan' AND status IN ('new','creating','pending','payment_review')`),
  index("app_billing_access").on(t.project, t.stage, t.kind, t.payer, t.status),
]);
export const enquiries = sqliteTable("app_enquiries", {
  id: text().primaryKey(),
  project: text()
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(),
  name: text().notNull(),
  email: text().notNull(),
  topic: text().notNull(),
  message: text().notNull(),
  created: integer().notNull(),
  version: integer().notNull().default(1),
}, (t) => [index("app_enquiry_events").on(t.project, t.stage, t.created)]);
export const appRecords = sqliteTable(
  "app_records",
  {
    id: text().primaryKey(),
    project: text()
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    stage: text().notNull(),
    member: text()
      .notNull()
      .references(() => appMembers.id),
    collection: text().notNull(),
    data: text().notNull(),
    updated: integer().notNull(),
    version: integer().notNull().default(1),
  },
  (t) => [
    index("app_member_records").on(t.project, t.stage, t.member, t.collection),
  ],
);

// Query the saved or published seed in the same revision as the corresponding pages.
export const appSeedRows = sqliteView("app_seed_rows", {
  project: text(), stage: text(), collection: text(), position: integer(), id: text(), data: text(),
}).as(sql`
  SELECT s.project, s.stage, substr(f.key, 6, length(f.key) - 10) AS collection,
         CAST(r.key AS integer) AS position, json_extract(r.value, '$.id') AS id, r.value AS data
  FROM (SELECT id AS project, 'preview' AS stage, files FROM projects
        UNION ALL SELECT project, 'live', files FROM deployments WHERE published = 1) AS s
  JOIN json_each(s.files) AS f
  JOIN json_each(CASE WHEN f.key GLOB 'data/*.json' AND json_valid(f.value)
    THEN CASE WHEN json_type(f.value) = 'array' THEN f.value ELSE '[]' END ELSE '[]' END) AS r
  WHERE r.type = 'object'
`);
export const appReservations = sqliteTable("app_reservations", {
  id: text().primaryKey(),
  project: text().notNull().references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(), visitor: text().notNull(), request: text().notNull(),
  edition: text().notNull(), quantity: integer().notNull(), initials: text().notNull(),
  price: integer().notNull(), initials_price: integer().notNull(), total: integer().notNull(),
  created: integer().notNull(),
}, (t) => [uniqueIndex("app_reservation_request").on(t.project, t.stage, t.visitor, t.request)]);

export const userTemplates = sqliteTable("user_templates", {
  id: text().primaryKey(),
  owner: text().notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text().notNull(), description: text().notNull(), template: text().notNull(), language: text().notNull(),
  files: text().notNull(), updated: integer().notNull(),
}, (t) => [index("user_template_owner").on(t.owner, t.updated)]);

export const userIntegrations = sqliteTable("user_integrations", {
  id: text().primaryKey(),
  owner: text().notNull().references(() => users.id, { onDelete: "cascade" }),
  moduleId: text("module_id").notNull(),
  source: text().notNull(),
  digest: text().notNull(),
  manifest: text().notNull(),
  enabled: integer().notNull().default(1),
  state: text().notNull().default("{}"),
  revision: integer().notNull().default(0),
  updated: integer().notNull(),
}, (t) => [uniqueIndex("integration_owner_module").on(t.owner, t.moduleId)]);

export const businessLibrary = sqliteTable("business_library", {
  integration: text().notNull().references(() => userIntegrations.id, { onDelete: "cascade" }),
  kind: text().notNull(),
  id: text().notNull(),
  name: text().notNull(),
  description: text().notNull(),
  priceSen: integer("price_sen"),
  revision: integer().notNull().default(1),
}, (t) => [primaryKey({ columns: [t.integration, t.kind, t.id] })]);

// Private operational records never enter the exportable module state or AI catalogue.
export const businessRecords = sqliteTable("business_records", {
  id: text().primaryKey(),
  integration: text().notNull().references(() => userIntegrations.id, { onDelete: "cascade" }),
  kind: text().notNull(),
  data: text().notNull(),
  version: integer().notNull().default(1),
  updated: integer().notNull(),
  scopeKey: text("scope_key"),
  sourceKey: text("source_key"),
  formToken: text("form_token"),
}, (t) => [
  index("business_records_page").on(t.integration, t.id),
  uniqueIndex("business_record_scope").on(t.integration, t.kind, t.scopeKey),
  uniqueIndex("business_record_source").on(t.integration, t.kind, t.sourceKey),
  uniqueIndex("business_public_form").on(t.formToken),
]);

export const businessSandboxInvoices = sqliteTable("business_sandbox_invoices", {
  integration: text().notNull().references(() => userIntegrations.id, { onDelete: "cascade" }),
  number: text().notNull(),
  documentHash: text("document_hash").notNull(),
  uuid: text(),
  submission: text(),
  created: integer().notNull(),
}, (t) => [
  primaryKey({ columns: [t.integration, t.number] }),
  uniqueIndex("business_sandbox_invoice_uuid").on(t.integration, t.uuid),
]);

export const businessHandoffs = sqliteTable("business_handoffs", {
  integration: text().notNull().references(() => userIntegrations.id, { onDelete: "cascade" }),
  contact: text().notNull(),
}, (t) => [primaryKey({ columns: [t.integration, t.contact] })]);

// A POS export or imported website cannot grant itself access to a shop catalogue.
export const businessCounters = sqliteTable("business_counters", {
  project: text().primaryKey().references(() => projects.id, { onDelete: "cascade" }),
  integration: text().notNull().references(() => userIntegrations.id, { onDelete: "cascade" }),
});

export const templateAssetParts = sqliteTable("template_asset_parts", {
  hash: text().notNull(), part: integer().notNull(), content: blob({ mode: "buffer" }).notNull(),
}, (t) => [primaryKey({ columns: [t.hash, t.part] })]);

export const appProjectPresets = sqliteTable("app_project_presets", {
  project: text().notNull().references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(),
  slot: text().notNull().default("user"),
  member: text(),
  initial: text(),
}, (t) => [primaryKey({ columns: [t.project,t.stage,t.slot] })]);

export const appSeedOverrides = sqliteTable("app_seed_overrides", {
  project: text().notNull().references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(), collection: text().notNull(), row_id: text().notNull(),
  data: text(), version: text().notNull(), created: integer().notNull(),
}, (t) => [primaryKey({ columns:[t.project,t.stage,t.collection,t.row_id] })]);

// Project-declared table names and fields are data. No project-provided SQL runs on the host.
export const appTableRows = sqliteTable("app_table_rows", {
  id: text().primaryKey(),
  project: text().notNull().references(() => projects.id, { onDelete: "cascade" }),
  stage: text().notNull(),
  table_name: text().notNull(),
  member: text().references(() => appMembers.id),
  data: text().notNull(),
  version: integer().notNull().default(1),
  created: integer().notNull(),
  updated: integer().notNull(),
}, (t) => [
  index("app_table_scope").on(t.project, t.stage, t.table_name, t.updated, t.id),
  index("app_table_owner").on(t.project, t.stage, t.table_name, t.member, t.updated, t.id),
]);

// Local WhatsApp connections are bound to the installation, never to a
// distributable project, dashboard snapshot or exported template.
export const businessChannels = sqliteTable("business_channels", {
  integration: text().primaryKey().references(() => userIntegrations.id, { onDelete: "cascade" }),
  hook: text().notNull().unique(),
  verify: text().notNull(),
  secret: text().notNull(),
  confirmed: integer().notNull().default(0),
  revision: integer().notNull().default(1),
});

export const businessMessages = sqliteTable("business_messages", {
  integration: text().notNull().references(() => businessChannels.integration, { onDelete: "cascade" }),
  id: text().notNull(),
  received: integer().notNull(),
  secret: text().notNull(),
  status: text().notNull().default("new"),
  reply: text(),
  auto: integer().notNull().default(0),
}, (t) => [primaryKey({ columns: [t.integration, t.id] })]);

// Workflows are private Studio data. The scheduler advances its cursor in
// the same transaction that claims a run, before any model request.
export const automationWorkflows = sqliteTable("automation_workflows", {
  id: text().primaryKey(),
  owner: text().notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text().notNull(),
  nodes: text().notNull(),
  edges: text().notNull(),
  enabled: integer().notNull().default(0),
  revision: integer().notNull().default(1),
  updated: integer().notNull(),
  due: integer(),
  cursorTime: integer("cursor_time"),
  cursorRow: integer("cursor_row"),
  connection: text(),
  connectionRevision: integer("connection_revision"),
  model: text(),
  language: text().notNull().default("en"),
}, (t) => [
  index("automation_owner").on(t.owner, t.updated),
  index("automation_due").on(t.enabled, t.due),
]);

export const automationRuns = sqliteTable("automation_runs", {
  id: text().primaryKey(),
  workflow: text().notNull().references(() => automationWorkflows.id, { onDelete: "cascade" }),
  revision: integer().notNull(),
  trigger: text().notNull(),
  automatic: integer().notNull(),
  status: text().notNull(),
  created: integer().notNull(),
  output: text().notNull().default(""),
  title: text().notNull().default(""),
  inbox: integer().notNull().default(0),
  error: text().notNull().default(""),
  steps: text().notNull().default("[]"),
}, (t) => [
  index("automation_history").on(t.workflow, t.created),
  uniqueIndex("automation_active").on(t.workflow).where(sql`status = 'running'`),
]);
