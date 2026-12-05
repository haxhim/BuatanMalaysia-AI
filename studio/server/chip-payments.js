import { check, fail, now, protect } from "./core.js";
import { pageRoute } from "../public/app-files.js";

const CHIP = "https://gate.chip-in.asia/api/v1/purchases/";
const ledger = (row) => (row.kind ? "app_billing" : "app_orders");

export async function findCharge(db, project, chargeId) {
  return (
    (await db.one(
      "SELECT * FROM app_billing WHERE id=? AND project=? AND stage='live'",
      chargeId,
      project,
    )) ||
    db.one(
      "SELECT * FROM app_orders WHERE id=? AND project=? AND stage='live' AND method='chip'",
      chargeId,
      project,
    )
  );
}

function checkoutAddress(value) {
  let u;
  try {
    u = new URL(value);
  } catch {}
  check(
    u &&
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      (u.hostname === "chip-in.asia" || u.hostname.endsWith(".chip-in.asia")),
    502,
    "CHIP returned an invalid checkout address.",
  );
  return u.href;
}
async function chipRequest(path, method, body, settings, env) {
  const key = await protect(env.STUDIO_SECRET, settings.secret, true);
  let r;
  try {
    r = await fetch(CHIP + path, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(18000),
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    fail(502, "CHIP could not be reached. Check the order before retrying.");
  }
  if (!r.ok)
    throw Object.assign(
      Error("CHIP rejected the request. Check the merchant key and brand ID."),
      { status: 502, declined: [400, 401, 403, 404, 422].includes(r.status) },
    );
  try {
    return await r.json();
  } catch {
    fail(502, "CHIP returned an invalid response.");
  }
}
export async function pay(order, ctx) {
  const { db, env, settings, liveURL, stage } = ctx;
  const table = ledger(order);
  check(
    (order.kind || order.method === "chip") &&
      stage === "live" &&
      settings?.secret,
    409,
    "Configure CHIP on the deployed app before accepting online payments.",
  );
  if (order.status === "pending" && order.checkout)
    return { checkoutUrl: checkoutAddress(order.checkout) };
  check(
    order.status === "new",
    409,
    "Check the existing payment before starting another.",
  );
  const locked = await db.run(
    "UPDATE " + table + " SET status='creating' WHERE id=? AND status='new'",
    order.id,
  );
  check(locked.meta.changes, 409, "A checkout is already being prepared.");
  const back =
    liveURL +
    pageRoute(order.kind ? "pages/billing-portal.html" : "pages/confirmation.html") +
    "?id=" +
    encodeURIComponent(order.id);
  try {
    const result = await chipRequest(
      "",
      "POST",
      {
        brand_id: settings.brand,
        reference: order.id,
        client: { email: order.email, full_name: order.name },
        purchase: {
          currency: "MYR",
          products: JSON.parse(order.items).map((i) => ({
            name: i.name,
            price: i.price,
            quantity: i.quantity,
          })),
        },
        success_redirect: back,
        failure_redirect: back,
        cancel_redirect: back,
        success_callback: liveURL + "_callback/" + order.id,
      },
      settings,
      env,
    );
    check(
      typeof result.id === "string" && /^[\w-]{1,100}$/.test(result.id),
      502,
      "CHIP returned an invalid response.",
    );
    const url = checkoutAddress(result.checkout_url);
    await db.run(
      "UPDATE " +
        table +
        " SET purchase=?,checkout=?,status='pending' WHERE id=? AND status='creating'",
      result.id,
      url,
      order.id,
    );
    return { checkoutUrl: url };
  } catch (e) {
    // A timeout can happen after CHIP has created a purchase. Do not create a second charge automatically.
    await db.run(
      "UPDATE " + table + " SET status=? WHERE id=? AND status='creating'",
      e.declined ? "new" : "payment_review",
      order.id,
    );
    throw e;
  }
}
export async function reconcile(
  order,
  settings,
  db,
  env,
  purchaseId = order.purchase,
) {
  const table = ledger(order);
  if (
    !["pending", "payment_review", "creating"].includes(order.status) ||
    !purchaseId ||
    !settings?.secret
  )
    return;
  check(
    typeof purchaseId === "string" &&
      /^[\w-]{1,100}$/.test(purchaseId) &&
      (!order.purchase || order.purchase === purchaseId),
    400,
    "Check the CHIP purchase ID.",
  );
  const purchase = await chipRequest(
    encodeURIComponent(purchaseId) + "/",
    "GET",
    null,
    settings,
    env,
  );
  check(
    purchase.id === purchaseId &&
      purchase.reference === order.id &&
      purchase.brand_id === settings.brand &&
      purchase.purchase?.currency === "MYR" &&
      purchase.purchase?.total === order.total,
    502,
    "The payment details could not be verified.",
  );
  const status =
    purchase.status === "paid"
      ? "paid"
      : ["cancelled", "expired", "error"].includes(purchase.status)
        ? "cancelled"
        : "pending";
  await db.run(
    "UPDATE " +
      table +
      " SET status=?,purchase=?" +
      (order.kind
        ? ",paid_at=CASE WHEN ?='paid' THEN COALESCE(paid_at,?) ELSE paid_at END"
        : "") +
      " WHERE id=? AND status IN ('pending','payment_review','creating')",
    status,
    purchaseId,
    ...(order.kind ? [status, now()] : []),
    order.id,
  );
  order.status = status;
}
