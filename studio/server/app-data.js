import { pay, reconcile } from "./chip-payments.js";
import { billingAction, activePlans, checkedPlans } from "./app-billing.js";
import {
  rate,
  check,
  fail,
  id,
  token,
  digest,
  hashPassword,
  now,
  json,
  string,
  emailOf,
} from "./core.js";
import { visibleSource } from "../public/app-files.js";
import { projectTableAction } from "./project-tables.js";
import { parseProjectSchema, schemaPath } from "../shared/project-schema.js";
import { ensurePreset, isSystemProject, projectLoginFile } from "./project-presets.js";
import { readCollection, reserveEdition, seedList, storedSeed, validateSeeds } from "./template-data.js";

const DAY = 86400000;
export const publicFiles = visibleSource;
function catalog(rows) {
  return rows.map((p) => {
    check(
      p &&
        /^[\w-]{1,80}$/.test(p.id) &&
        Number.isSafeInteger(p.price) &&
        p.price > 0 &&
        p.price <= 10000000,
      422,
      "Check the product IDs and prices in the catalog.",
    );
    return {
      id: p.id,
      name: string(p.name, "product name", 160),
      description: string(p.description || "", "description", 1500, 0),
      price: p.price,
      ...Object.fromEntries(Object.entries({ category: 80, material: 160, dimensions: 160, care: 500, photo: 80 })
        .filter(([key]) => p[key] != null)
        .map(([key, limit]) => [key, string(p[key], key, limit, 0)])),
    };
  });
}
export function validateApp(files) {
  check(files["index.html"], 400, "Add index.html before deploying.");
  parseProjectSchema(files);
  validateSeeds(files);
  if (files["data/plans.json"]) checkedPlans(seedList(files, "plans"));
  if (files["data/catalog.json"]) {
    const products = catalog(seedList(files, "catalog"));
    check(
      products.length &&
        new Set(products.map((p) => p.id)).size === products.length,
      422,
      "Use a unique ID for every product.",
    );
  }
  if (files["data/resources.json"]) seedList(files, "resources");
}
function receipt(o) {
  return {
    id: o.id,
    total: o.total,
    status: o.status,
    method: o.method,
    created: o.created,
    items: JSON.parse(o.items),
  };
}
const publicMember = (m) =>
  m ? { id: m.id, name: m.name, email: m.email, role:m.role || "user" } : null;
function basket(products, cart) {
  const items = products
    .filter((p) => cart[p.id] > 0)
    .map((p) => ({
      product: p.id,
      name: p.name,
      price: p.price,
      quantity: cart[p.id],
    }));
  return { items, total: items.reduce((n, i) => n + i.price * i.quantity, 0) };
}
const counterSource = ` FROM business_counters c JOIN projects p ON p.id=c.project
  JOIN user_integrations i ON i.id=c.integration AND i.owner=p.owner
  WHERE p.id=? AND p.assignment IS NULL AND i.enabled=1 AND i.module_id='buma-business'`;
async function counterCatalog({db,stage,files,pid}) {
  const products = stage === "live" && files["data/buma-pos.json"] ? await db.all(
    "SELECT id,name,price_sen AS priceSen FROM business_library WHERE kind='products' AND integration=(SELECT i.id" + counterSource + ") ORDER BY rowid", pid) : [];
  return { products };
}
export async function appAction(ctx, action, b) {
  const { db, env, req, pid, stage, files, cookiePath } = ctx;
  const cookieName =
    "app_" + (stage === "live" ? "l_" : "p_") + pid.replace(/-/g, "");
  const match = (req.headers.get("cookie") || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);
  let v =
    match && /^[a-f0-9]{64}$/.test(match)
      ? await db.one(
          "SELECT * FROM app_visitors WHERE hash=? AND project=? AND stage=? AND expires>?",
          await digest(match),
          pid,
          stage,
          now(),
        )
      : null;
  let cookie = "";
  async function rotate(member, cart = "{}", expectedPassword = null) {
    const raw = token(),
      hash = await digest(raw);
    const entries = [
      [
        "INSERT INTO app_visitors(hash,project,stage,member,cart,expires) SELECT ?,?,?,?,?,? WHERE ? IS NULL OR EXISTS(SELECT 1 FROM app_members WHERE id=? AND project=? AND stage=? AND deleted=0 AND (? IS NULL OR password=?))",
        hash,
        pid,
        stage,
        member,
        cart,
        now() + 14 * DAY,
        member,member,pid,stage,expectedPassword,expectedPassword,
      ],
    ];
    if (v) entries.push(["DELETE FROM app_visitors WHERE hash=? AND EXISTS(SELECT 1 FROM app_visitors WHERE hash=?)", v.hash,hash]);
    const [inserted] = await db.batch(entries);
    check(inserted.meta.changes,403,"The account changed. Sign in again.");
    v = { hash, member, cart };
    cookie =
      cookieName +
      "=" +
      raw +
      "; HttpOnly; SameSite=Lax; Max-Age=1209600; Path=" +
      cookiePath +
      (new URL(req.url).protocol === "https:" ? "; Secure" : "");
  }
  if (!v) {
    await rate(
      db,
      "app-visit:" +
        pid +
        ":" +
        stage +
        ":" +
        (req.headers.get("cf-connecting-ip") || env.CLIENT_IP || "local"),
      360,
      3600000,
    );
    await db.run(
      "DELETE FROM app_visitors WHERE project=? AND stage=? AND expires<?",
      pid,
      stage,
      now(),
    );
    await rotate(null);
  }
  const reply = (value) =>
    json(value, 200, cookie ? { "set-cookie": cookie } : {});
  const member = v.member
    ? await db.one(
        "SELECT id,name,email,role FROM app_members WHERE id=? AND project=? AND stage=? AND deleted=0",
        v.member,
        pid,
        stage,
      )
    : null;
  const ip = req.headers.get("cf-connecting-ip") || env.CLIENT_IP || "local";
  if (env.hostedPoll && (action === "poll.vote" || action === "poll.results")) {
    return reply(await env.hostedPoll(ctx, action, b, v.hash));
  }
  if (env.hostedMenu && action.startsWith("qr.")) {
    return reply(await env.hostedMenu(ctx, action, b, v.hash));
  }
  if (action === "session") {
    if (env.STUDIO_SECRET && (projectLoginFile(files) || Object.hasOwn(files,schemaPath))) await ensurePreset(ctx);
    return reply({ user: publicMember(member) });
  }
  if (action === "signup" || action === "login") {
    await rate(db, "app-auth:" + pid + ":" + stage + ":" + ip, 45, 900000);
    const email = emailOf(b.email);
    check(
      typeof b.password === "string" &&
        b.password.length >= (action === "signup" ? 10 : 1) &&
        b.password.length <= 200,
      400,
      "Use a password with 10 to 200 characters.",
    );
    let account = await db.one(
      "SELECT * FROM app_members WHERE project=? AND stage=? AND email=? AND deleted=0",
      pid,
      stage,
      email,
    );
    if (action === "signup") {
      const name = string(b.name, "name", 100),
        uid = id();
      const inserted = await db.run(
        "INSERT OR IGNORE INTO app_members(id,project,stage,email,name,password,created) VALUES(?,?,?,?,?,?,?)",
        uid,
        pid,
        stage,
        email,
        name,
        await hashPassword(b.password),
        now(),
      );
      check(
        inserted.meta.changes,
        409,
        "This email is already registered. Sign in instead.",
      );
      account = { id: uid, email, name, role:"user" };
    } else {
      const actual = await hashPassword(
        b.password,
        (account?.password || "00000000000000000000000000000000.invalid").split(
          ".",
        )[0],
      );
      check(
        account && actual === account.password,
        403,
        "Check your email and password.",
      );
    }
    await rotate(account.id, v.cart, action === "login" ? account.password : null);
    return reply({ user: publicMember(account) });
  }
  if (action === "logout") {
    await rotate(null);
    return reply({ ok: true });
  }
  if (action === "content.list") return reply(await readCollection(ctx, b.collection, member));
  if (typeof action === "string" && action.startsWith("tables.")) return reply(await projectTableAction(ctx,action,b,member,v.hash));
  if (action.startsWith("billing.")) return reply(await billingAction(ctx, action, b, member, v.hash, ip));
  if (action === "sales.reserve") return reply(await reserveEdition(ctx, v.hash, ip, b));
  const storeProducts = async () => catalog(await storedSeed(ctx, "catalog"));
  if (action === "shop.catalog") return reply({ products: await storeProducts() });
  if (action === "shop.options")
    return reply({
      chip: stage === "live" && !!ctx.settings?.secret,
      cod: stage === "preview" || (ctx.settings ? !!ctx.settings.cod : true),
    });
  if (action === "cart.get" || action === "cart.set") {
    const products = await storeProducts();
    if (action === "cart.set") {
      const product = string(b.product, "product", 80);
      check(
        products.some((p) => p.id === product) &&
          Number.isInteger(b.quantity) &&
          b.quantity >= 0 &&
          b.quantity <= 99,
        400,
        "Choose a product and a quantity from 0 to 99.",
      );
      const sql = b.quantity
        ? "UPDATE app_visitors SET cart=json_set(cart,?,?) WHERE hash=? RETURNING cart"
        : "UPDATE app_visitors SET cart=json_remove(cart,?) WHERE hash=? RETURNING cart";
      const args = b.quantity
        ? ['$."' + product + '"', b.quantity, v.hash]
        : ['$."' + product + '"', v.hash];
      v.cart = (await db.one(sql, ...args)).cart;
    }
    return reply(basket(products, JSON.parse(v.cart)));
  }
  if (action === "enquiry") {
    await rate(db, "app-contact:" + pid + ":" + stage + ":" + ip, 30, 3600000);
    const eid = id();
    await db.run(
      "INSERT INTO app_enquiries(id,project,stage,name,email,topic,message,created) VALUES(?,?,?,?,?,?,?,?)",
      eid,
      pid,
      stage,
      string(b.name, "name", 100),
      emailOf(b.email),
      string(b.topic || "Enquiry", "topic", 160),
      string(b.message, "message", 4000),
      now(),
    );
    return reply({ id: eid });
  }
  check(member, 403, "Sign in to this app to continue.");
  if (action === "pos.catalog") {
    // Only live, owner-linked counters see retail fields. Editing a project
    // file, cloning the project or importing a ZIP grants no permissions.
    const {products} = await counterCatalog(ctx);
    return reply({products});
  }
  if (action === "system.overview") {
    check(
      isSystemProject(ctx) && member.role === "admin",
      403,
      "Only an application administrator may view this workspace.",
    );
    const offset = b.offset ?? 0,
      limit = b.limit ?? 40;
    check(
      Number.isSafeInteger(offset) &&
        offset >= 0 &&
        Number.isSafeInteger(limit) &&
        limit >= 1 &&
        limit <= 100,
      400,
      "Choose a valid page.",
    );
    const [users, accounts, records, active, collections] = await Promise.all([
      db.all(
        "SELECT id,name,email,role,created FROM app_members WHERE project=? AND stage=? AND deleted=0 ORDER BY created DESC,id LIMIT ? OFFSET ?",
        pid,
        stage,
        limit,
        offset,
      ),
      db.one(
        "SELECT count(*) users,coalesce(sum(role='admin'),0) admins FROM app_members WHERE project=? AND stage=? AND deleted=0",
        pid,
        stage,
      ),
      db.one("SELECT count(*) n FROM app_records WHERE project=? AND stage=?", pid, stage),
      db.one(
        "SELECT count(DISTINCT member) n FROM app_visitors WHERE project=? AND stage=? AND expires>? AND member IS NOT NULL",
        pid,
        stage,
        now(),
      ),
      db.all(
        "SELECT collection,count(*) count FROM app_records WHERE project=? AND stage=? GROUP BY collection ORDER BY count DESC,collection LIMIT 100",
        pid,
        stage,
      ),
    ]);
    return reply({
      users,
      metrics: { ...accounts, records: records.n, activeMembers: active.n },
      collections,
      total: accounts.users,
      offset,
      limit,
    });
  }
  if (action === "profile") {
    const name = string(b.name, "name", 100);
    await db.run("UPDATE app_members SET name=? WHERE id=?", name, member.id);
    return reply({ user: { ...publicMember(member), name } });
  }
  if (action === "members.content") {
    const resources = await storedSeed(ctx, "resources");
    const accessible = new Set([undefined, null, "", "free", "member", "public"]);
    if (resources.some(row => !accessible.has(row.access)))
      for (const pass of await activePlans(ctx, member)) accessible.add(pass.plan);
    return reply({ resources: resources.filter(row => accessible.has(row.access)) });
  }
  if (action === "shop.orders") {
    return reply({
      orders: (
        await db.all(
          "SELECT * FROM app_orders WHERE project=? AND stage=? AND member=? ORDER BY created DESC LIMIT 100",
          pid,
          stage,
          member.id,
        )
      ).map(receipt),
    });
  }
  if (action === "shop.order" || action === "shop.pay") {
    const order = await db.one(
      "SELECT * FROM app_orders WHERE id=? AND project=? AND stage=? AND member=?",
      string(b.id, "order ID", 80),
      pid,
      stage,
      member.id,
    );
    check(order, 404, "Order unavailable.");
    if (action === "shop.pay") return reply(await pay(order, ctx));
    await reconcile(order, ctx.settings, db, env);
    return reply({ order: receipt(order) });
  }
  if (action === "shop.checkout") {
    const request = string(b.requestId, "checkout reference", 100);
    let order = await db.one(
      "SELECT * FROM app_orders WHERE project=? AND stage=? AND member=? AND request=?",
      pid,
      stage,
      member.id,
      request,
    );
    if (!order) {
      const s = basket(await storeProducts(), JSON.parse(v.cart));
      check(
        s.items.length && s.total > 0 && s.total <= 999999999,
        400,
        "Add an item to your cart before checkout.",
      );
      check(
        b.method === "cod"
          ? stage === "preview" || ctx.settings?.cod !== 0
          : b.method === "chip" && stage === "live" && ctx.settings?.secret,
        409,
        "This payment method is unavailable.",
      );
      const oid = id();
      await db.batch([
        [
          "INSERT OR IGNORE INTO app_orders(id,project,stage,member,request,name,email,address,items,total,method,status,created) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM app_visitors WHERE hash=? AND cart=?)",
          oid,
          pid,
          stage,
          member.id,
          request,
          string(b.name, "name", 100),
          emailOf(b.email),
          string(b.address, "address", 800),
          JSON.stringify(s.items),
          s.total,
          b.method,
          b.method === "cod" ? "placed" : "new",
          now(),
          v.hash,
          v.cart,
        ],
        [
          "UPDATE app_visitors SET cart='{}' WHERE hash=? AND changes()>0",
          v.hash,
        ],
      ]);
      order = await db.one(
        "SELECT * FROM app_orders WHERE project=? AND stage=? AND member=? AND request=?",
        pid,
        stage,
        member.id,
        request,
      );
      check(order, 409, "The cart changed. Review it before checking out.");
    }
    const result =
      order.method === "chip" && ["new", "pending"].includes(order.status)
        ? await pay(order, ctx)
        : {};
    return reply({
      order: receipt(
        await db.one("SELECT * FROM app_orders WHERE id=?", order.id),
      ),
      ...result,
    });
  }
  if (["records.list", "records.save", "records.remove"].includes(action)) {
    const collection = string(b.collection, "collection", 60);
    if (collection === "laras-revisions" && ctx.files["pages/editor.html"] && ctx.files["data/plans.json"])
      check((await activePlans(ctx, member)).some(pass => pass.plan === "pro"), 403, "An active Pro pass is required for revision history.");
    if (action === "records.list") {
      const limit = b.limit ?? 200, offset = b.offset ?? 0;
      check(Number.isSafeInteger(limit) && limit >= 1 && limit <= 200 && Number.isSafeInteger(offset) && offset >= 0, 400, "Choose a valid page.");
      const where = " FROM app_records WHERE project=? AND stage=? AND member=? AND collection=?";
      const args = [pid, stage, member.id, collection];
      const [rows, count] = await Promise.all([db.all("SELECT id,data,updated" + where + " ORDER BY updated DESC,id LIMIT ? OFFSET ?", ...args, limit, offset), db.one("SELECT COUNT(*) AS total" + where, ...args)]);
      return reply({
        records: rows.map((row) => ({ ...row, data: JSON.parse(row.data) })),
        total: count.total, limit, offset,
      });
    }
    const rid = b.id ? string(b.id, "record ID", 80) : id();
    if (action === "records.remove") {
      const res = await db.run(
        "DELETE FROM app_records WHERE id=? AND project=? AND stage=? AND member=? AND collection=?",
        rid,
        pid,
        stage,
        member.id,
        collection,
      );
      check(res.meta.changes, 404, "Record unavailable.");
      return reply({ ok: true });
    }
    check(
      b.data &&
        typeof b.data === "object" &&
        !Array.isArray(b.data) &&
        JSON.stringify(b.data).length <= 16000,
      400,
      "Provide a JSON record under 16 KB.",
    );
    const revision = collection === "laras-revisions" && files["pages/editor.html"] && files["data/plans.json"];
    // A price can change after the last refresh and before this write. Check
    // the current products inside the same SQL statement as the receipt.
    const shared = collection === "pos-sales" && files["data/buma-pos.json"] && Array.isArray(b.data.items)
      ? b.data.items.filter(item => item?.shared) : [];
    const stale = "The product catalog changed. Review the basket before checkout.";
    let guard = "";
    let args = [];
    if (shared.length) {
      check(stage === "live",409,stale);
      guard = ` AND NOT EXISTS (SELECT 1 FROM json_each(?) line WHERE NOT EXISTS (
        SELECT 1 FROM business_library item WHERE item.kind='products'
          AND item.integration=(SELECT i.id` + counterSource + `)
          AND item.id=json_extract(line.value,'$.id')
          AND item.name=json_extract(line.value,'$.name')
          AND item.price_sen=json_extract(line.value,'$.price')))`;
      args = [JSON.stringify(shared),pid];
    }
    const res = await db.run(
      "INSERT INTO app_records(id,project,stage,member,collection,data,updated) SELECT ?,?,?,?,?,?,? WHERE " +
        (revision ? "EXISTS(SELECT 1 FROM app_records WHERE id=? AND project=? AND stage=? AND member=? AND collection='laras-documents')" : "1") +
        guard + " ON CONFLICT(id) DO UPDATE SET data=excluded.data,updated=excluded.updated WHERE project=excluded.project AND stage=excluded.stage AND member=excluded.member AND collection=excluded.collection",
      rid,
      pid,
      stage,
      member.id,
      collection,
      JSON.stringify(b.data),
      now(),
      ...(revision ? [string(b.data.documentId, "document ID", 80), pid, stage, member.id] : []),
      ...args,
    );
    if (shared.length) check(res.meta.changes,409,stale);
    check(res.meta.changes, 404, "Record unavailable.");
    return reply({ id: rid });
  }
  fail(404, "App action unavailable.");
}
