// Trusted QRMenu demo operations. The user app can request only simulated
// payments. No gateway credentials, external transfers or paid orders in Studio.
import { check, id, now, rate } from "../server/core.js";

export const qrSchema = `
 CREATE TABLE qr_carts (
   visitor TEXT NOT NULL, seat INTEGER NOT NULL, rev INTEGER NOT NULL,
   lines TEXT NOT NULL, PRIMARY KEY(visitor,seat)
 );
 CREATE TABLE qr_orders (
   id TEXT PRIMARY KEY, visitor TEXT NOT NULL, seat INTEGER NOT NULL,
   request_id TEXT NOT NULL, lines TEXT NOT NULL, note TEXT NOT NULL,
   total INTEGER NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
   method TEXT NOT NULL, state TEXT NOT NULL, paid INTEGER, receipt TEXT,
   UNIQUE(visitor,request_id)
 );
 CREATE TABLE qr_events (
   order_id TEXT NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL
 );
 CREATE INDEX qr_history ON qr_orders(visitor,created);
 CREATE INDEX qr_steps ON qr_events(order_id);
`;

const addons = {
  main: { regular: 0, egg: 180, extra: 300 },
  drink: { regular: 0, less: 0, plain: 0 },
  snack: { regular: 0 },
  sweet: { regular: 0 },
};

function lineItems(menu, rows) {
  check(Array.isArray(rows) && rows.length <= 30, 422, "Invalid basket.");
  const seen = new Set();
  return rows.map((r) => {
    const dish = menu.find((item) => item.id === r?.id);
    check(
      dish &&
        Object.hasOwn(addons, dish.group) &&
        typeof r.option === "string" &&
        Object.hasOwn(addons[dish.group], r.option) &&
        Number.isSafeInteger(r.quantity) &&
        r.quantity >= 1 &&
        r.quantity <= 20,
      422,
      "Invalid selection.",
    );
    const key = dish.id + "/" + r.option;
    check(!seen.has(key), 422, "Duplicate selection.");
    seen.add(key);
    return {
      id: dish.id,
      name: dish.name,
      option: r.option,
      quantity: r.quantity,
      price: dish.price + addons[dish.group][r.option],
    };
  });
}

const sum = (lines) => lines.reduce((n, l) => n + l.price * l.quantity, 0);
const step = {
  pay: { pending: "paid", declined: "paid" },
  decline: { pending: "declined" },
  cancel: { pending: "cancelled", declined: "cancelled" },
  prepare: { paid: "preparing" },
  ready: { preparing: "ready" },
  serve: { ready: "served" },
};

export async function hostedMenu(ctx, action, body, visitor) {
  const { db, files } = ctx;
  check(files["data/qrmenu.json"], 404, "Menu unavailable.");
  const menu = JSON.parse(files["data/qrmenu.json"]);
  check(
    Array.isArray(menu) &&
      menu.length <= 60 &&
      menu.every(
        (m) =>
          m &&
          typeof m.id === "string" &&
          /^[a-z]{1,24}$/.test(m.id) &&
          typeof m.name === "string" &&
          Number.isSafeInteger(m.price) &&
          m.price > 0 &&
          m.price <= 100000 &&
          Object.hasOwn(addons, m.group),
      ),
    422,
    "Menu unavailable.",
  );
  const seat = body?.seat;
  check(
    Number.isInteger(seat) && seat >= 1 && seat <= 12,
    422,
    "Select a valid table.",
  );
  const getCart = async () => {
    const row = await db.one(
      "SELECT rev,lines FROM qr_carts WHERE visitor=? AND seat=?",
      visitor,
      seat,
    );
    const lines = row ? lineItems(menu, JSON.parse(row.lines)) : [];
    return { rev: row?.rev ?? 0, lines, total: sum(lines) };
  };
  const stamp = now();
  let changed = null;
  if (action !== "qr.state") {
    await rate(db, "qr:change:" + visitor, 200, 60000);
    if (action === "qr.cart") {
      const current = await getCart();
      check(body.rev === current.rev, 409, "Refresh the basket.");
      const lines = lineItems(menu, body.lines);
      await db.run(
        "INSERT INTO qr_carts(visitor,seat,rev,lines) VALUES(?,?,?,?) ON CONFLICT(visitor,seat) DO UPDATE SET rev=excluded.rev,lines=excluded.lines",
        visitor,
        seat,
        current.rev + 1,
        JSON.stringify(lines),
      );
    } else if (action === "qr.order") {
      check(
        typeof body.requestId === "string" &&
          /^[0-9a-f-]{32,40}$/.test(body.requestId),
        422,
        "Invalid request.",
      );
      const earlier = await db.one(
        "SELECT id,seat FROM qr_orders WHERE visitor=? AND request_id=?",
        visitor,
        body.requestId,
      );
      if (earlier) {
        check(earlier.seat === seat, 409, "Order already placed.");
        changed = earlier.id;
      } else {
        const cart = await getCart();
        check(
          cart.lines.length &&
            body.rev === cart.rev &&
            body.total === cart.total,
          409,
          "Refresh the basket.",
        );
        check(
          typeof body.note === "string" &&
            body.note.length <= 120 &&
            ["online", "counter"].includes(body.method),
          422,
          "Check order details.",
        );
        await rate(db, "qr:order:" + visitor, 20, 3600000);
        changed = id();
        await db.batch([
          [
            "INSERT INTO qr_orders(id,visitor,seat,request_id,lines,note,total,created,updated,method,state) VALUES(?,?,?,?,?,?,?,?,?,?, 'pending')",
            changed,
            visitor,
            seat,
            body.requestId,
            JSON.stringify(cart.lines),
            body.note.trim(),
            cart.total,
            stamp,
            stamp,
            body.method,
          ],
          ["INSERT INTO qr_events VALUES(?,?,?)", changed, "pending", stamp],
          [
            "UPDATE qr_carts SET rev=rev+1,lines='[]' WHERE visitor=? AND seat=?",
            visitor,
            seat,
          ],
        ]);
      }
    } else {
      const verb = action.slice(3);
      check(
        Object.hasOwn(step, verb) && typeof body.order === "string",
        422,
        "Unknown action.",
      );
      const order = await db.one(
        "SELECT * FROM qr_orders WHERE id=? AND visitor=? AND seat=?",
        body.order,
        visitor,
        seat,
      );
      check(order, 404, "Order unavailable.");
      changed = order.id;
      const next = step[verb][order.state];
      if (verb === "pay" || verb === "decline") {
        check(
          body.total === order.total &&
            body.method === order.method &&
            body.simulation === true,
          422,
          "Confirm demo payment.",
        );
        if (verb === "decline")
          check(order.method === "online", 422, "Invalid payment method.");
      }
      const repeat =
        (verb === "pay" && !!order.receipt) ||
        Object.values(step[verb]).includes(order.state);
      check(next || repeat, 409, "Order status changed.");
      if (next) {
        const paid = next === "paid";
        await db.batch([
          [
            "UPDATE qr_orders SET state=?,updated=?,paid=?,receipt=? WHERE id=? AND visitor=? AND state=?",
            next,
            stamp,
            paid ? stamp : order.paid,
            paid ? "TEST-" + id().slice(0, 12).toUpperCase() : order.receipt,
            order.id,
            visitor,
            order.state,
          ],
          ["INSERT INTO qr_events VALUES(?,?,?)", order.id, next, stamp],
        ]);
      }
    }
  }
  const orders = await db.all(
    "SELECT id,seat,lines,note,total,created,updated,method,state,paid,receipt FROM qr_orders WHERE visitor=? AND seat=? ORDER BY created DESC,rowid DESC LIMIT 24",
    visitor,
    seat,
  );
  const events = await db.all(
    "SELECT e.order_id,e.state,e.at FROM qr_events e JOIN qr_orders o ON o.id=e.order_id WHERE o.visitor=? AND o.seat=? ORDER BY e.rowid",
    visitor,
    seat,
  );
  return {
    menu,
    addons,
    seat,
    cart: await getCart(),
    changed,
    orders: orders.map((o) => ({
      ...o,
      lines: JSON.parse(o.lines),
      events: events
        .filter((e) => e.order_id === o.id)
        .map(({ state, at }) => ({ state, at })),
    })),
  };
}
