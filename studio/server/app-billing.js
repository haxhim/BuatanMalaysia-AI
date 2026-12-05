import { check, id, now, rate, string } from "./core.js";
import { pay, reconcile } from "./chip-payments.js";
import { reserveEdition, storedSeed } from "./template-data.js";
import { billingKind } from "../shared/billing.js";

const day = 86400000;
const openStates = "('new','creating','pending','payment_review')";
const publicPayment = ({ id, kind, item, total, status, reference }) => ({
  id,
  kind,
  item,
  total,
  status,
  reference,
});

export function checkedPlans(rows) {
  const ids = new Set();
  return rows.map((row) => {
    check(
      row &&
        typeof row.id === "string" &&
        /^[a-zA-Z0-9_-]{1,80}$/.test(row.id) &&
        !ids.has(row.id) &&
        Number.isSafeInteger(row.price) &&
        row.price > 0 &&
        row.price <= 10000000 &&
        Number.isInteger(row.days) &&
        row.days >= 1 &&
        row.days <= 365,
      422,
      "Check plan IDs, prices in sen and access periods in data/plans.json.",
    );
    ids.add(row.id);
    return {
      id: row.id,
      name: string(row.name, "plan name", 160),
      description: string(row.description ?? "", "plan description", 1000, 0),
      price: row.price,
      days: row.days,
    };
  });
}
async function plansFor(ctx) {
  if (ctx.files["data/plans.json"])
    return checkedPlans(await storedSeed(ctx, "plans"));
  if (!(await storedSeed(ctx, "resources")).some((row) => row.access === "pro"))
    return [];
  const ms = /<html\b[^>]*\blang=["']ms/i.test(ctx.files["index.html"] || "");
  return [
    {
      id: "pro",
      name: ms ? "Pas Studio" : "Studio Pass",
      price: 3900,
      days: 30,
      description: ms
        ? "Akses ahli Pro selama 30 hari."
        : "Pro member access for 30 days.",
    },
  ];
}
export function activePlans(ctx, member) {
  if (!member) return [];
  return ctx.db.all(
    "SELECT item AS plan, MAX(paid_at + days * ?) AS expires FROM app_billing WHERE project=? AND stage=? AND kind='plan' AND payer=? AND status='paid' AND paid_at + days * ? > ? GROUP BY item ORDER BY expires DESC",
    day,
    ctx.pid,
    ctx.stage,
    member.id,
    day,
    now(),
  );
}
async function currentAccess(ctx, member) {
  return (await activePlans(ctx, member))[0] || null;
}
async function planCharge(ctx, member, b) {
  const { db, pid, stage } = ctx;
  check(member, 403, "Sign in to this app to continue.");
  const request = string(b.requestId, "checkout reference", 100);
  const item = string(b.plan, "plan", 80);
  const previous = () =>
    db.one(
      "SELECT * FROM app_billing WHERE project=? AND stage=? AND kind='plan' AND payer=? AND (request=? OR (item=? AND status IN " +
        openStates +
        ")) ORDER BY (request=?) DESC LIMIT 1",
      pid,
      stage,
      member.id,
      request,
      item,
      request,
    );
  let row = await previous();
  if (row) {
    check(row.item === item, 409, "Start a new checkout for this selection.");
    return row;
  }
  const plan = (await plansFor(ctx)).find((p) => p.id === item);
  check(
    plan && b.quotedTotal === plan.price,
    409,
    "The price has changed. Refresh the offer.",
  );
  await db.run(
    "INSERT OR IGNORE INTO app_billing(id,project,stage,kind,item,payer,request,name,email,items,total,days,created) SELECT ?,?,?,'plan',?,?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM app_billing WHERE project=? AND stage=? AND kind='plan' AND payer=? AND item=? AND status='paid' AND paid_at + days * ? > ?)",
    id(),
    pid,
    stage,
    item,
    member.id,
    request,
    member.name,
    member.email,
    JSON.stringify([{ name: plan.name, price: plan.price, quantity: 1 }]),
    plan.price,
    plan.days,
    now(),
    pid,
    stage,
    member.id,
    item,
    day,
    now(),
  );
  row = await previous();
  check(row, 409, "This plan is already active.");
  return row;
}
async function saleCharge(ctx, visitor, ip, b) {
  const { db, pid, stage } = ctx;
  const reservation = await reserveEdition(ctx, visitor, ip, b);
  const saved = await db.one(
    "SELECT r.edition,r.quantity,r.initials,r.price,r.initials_price,e.name,e.email FROM app_reservations r JOIN app_enquiries e ON e.id=r.id AND e.project=r.project AND e.stage=r.stage WHERE r.id=? AND r.project=? AND r.stage=? AND r.visitor=?",
    reservation.id,
    pid,
    stage,
    visitor,
  );
  check(saved, 409, "The reservation contact is unavailable.");
  const edition = (await storedSeed(ctx, "editions")).find(
    (row) => row.id === saved.edition,
  );
  const line = {
    name:
      (edition?.name || saved.edition) +
      (saved.initials ? " · " + saved.initials : ""),
    price: saved.price + (saved.initials ? saved.initials_price : 0),
    quantity: saved.quantity,
  };
  await db.run(
    "INSERT OR IGNORE INTO app_billing(id,project,stage,kind,item,payer,request,reference,name,email,items,total,created) VALUES(?,?,?,'sale',?,?,?,?,?,?,?,?,?)",
    id(),
    pid,
    stage,
    saved.edition,
    visitor,
    reservation.id,
    reservation.id,
    saved.name,
    saved.email,
    JSON.stringify([line]),
    reservation.total,
    now(),
  );
  return db.one(
    "SELECT * FROM app_billing WHERE project=? AND stage=? AND kind='sale' AND payer=? AND request=?",
    pid,
    stage,
    visitor,
    reservation.id,
  );
}

export async function billingAction(ctx, action, b, member, visitor, ip) {
  const { db, pid, stage } = ctx;
  const kind = billingKind(ctx.files, ctx.template);
  if (action === "billing.status") {
    const charge = await db.one(
      "SELECT * FROM app_billing WHERE id=? AND project=? AND stage=? AND ((kind='plan' AND payer=?) OR (kind='sale' AND payer=?))",
      string(b.id, "payment ID", 80),
      pid,
      stage,
      member?.id || "",
      visitor,
    );
    check(charge, 404, "Payment unavailable.");
    await reconcile(charge, ctx.settings, db, ctx.env);
    const latest = await db.one(
      "SELECT * FROM app_billing WHERE id=?",
      charge.id,
    );
    return {
      payment: publicPayment(latest),
      access: await currentAccess(ctx, member),
    };
  }
  check(kind, 404, "This app has no payment offer.");
  const chip =
    stage === "live" &&
    Boolean(ctx.settings?.secret) &&
    (kind !== "sale" || Boolean(ctx.files["data/editions.json"]));
  if (action === "billing.options")
    return {
      plans: kind === "plan" ? await plansFor(ctx) : [],
      chip,
      preview: stage === "preview",
      access: await currentAccess(ctx, member),
    };
  check(
    action === "billing.checkout" && b.kind === kind,
    400,
    "Choose an available payment offer.",
  );
  check(
    chip,
    409,
    "Configure CHIP on the deployed app before accepting online payments.",
  );
  await rate(db, "app-billing:" + pid + ":" + ip, 60, 3600000);
  const charge =
    kind === "plan"
      ? await planCharge(ctx, member, b)
      : await saleCharge(ctx, visitor, ip, b);
  if (charge.status === "pending")
    await reconcile(charge, ctx.settings, db, ctx.env);
  const checkout = ["new", "pending"].includes(charge.status)
    ? await pay(charge, ctx)
    : {};
  return {
    payment: publicPayment(
      await db.one("SELECT * FROM app_billing WHERE id=?", charge.id),
    ),
    ...checkout,
  };
}
