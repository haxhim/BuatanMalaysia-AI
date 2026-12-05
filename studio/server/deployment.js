import {
  rate,
  dbOps,
  check,
  fail,
  id,
  json,
  now,
  protect,
  safeFiles,
  string,
} from "./core.js";
import { appAction, publicFiles, validateApp } from "./app-data.js";
import { findCharge, reconcile } from "./chip-payments.js";
import { artworkIn, pageFile, pageRoute } from "../public/app-files.js";
import { billingPortalFiles } from "../shared/billing-portal.js";
import { serveProjectAsset } from "./project-media.js";
import { guardSchemaChange } from "./project-tables.js";
import { schemaPath } from "../shared/project-schema.js";

const basePath = (id) => "/apps/" + id + "/";
const runtimePath = (id) => "/api/projects/" + id + "/runtime";
export function deploymentPagePath(files, template, base, pathname) {
  let page;
  try { page = decodeURIComponent(pathname); }
  catch { return null; }
  if (page.startsWith("/")) return null;
  // Some existing projects receive this receipt page from the host at runtime.
  const source = page === "pages/billing-portal" || page === "pages/billing-portal.html"
    ? billingPortalFiles(files, template) : files;
  const file = pageFile(source, page);
  if (file === null) return null;
  return base + pageRoute(file).split("/").map(encodeURIComponent).join("/");
}
async function settings(db, pid) {
  return db.one("SELECT * FROM app_payments WHERE project=?", pid);
}
export async function manageDeployment(p, action, b, ctx) {
  const { db, req, env } = ctx;
  const current = await db.one(
    "SELECT id,revision,published,updated FROM deployments WHERE project=?",
    p.id,
  );
  if (action === "runtime" && req.method === "POST") {
    return appAction(
      {
        ...ctx,
        pid: p.id,
        stage: "preview",
        template: p.template,
        localizedSample: Boolean(p.sample),
        files: JSON.parse(p.files),
        cookiePath: runtimePath(p.id),
        settings: await settings(db, p.id),
      },
      b.action,
      b.payload || {},
    );
  }
  check(
    !p.assignment,
    403,
    "Classroom assignments cannot be published from the student workspace.",
  );
  if (action === "payments" && req.method === "PUT") {
    const old = await settings(db, p.id);
    const brand = string(b.brand, "CHIP brand ID", 80);
    check(
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(brand),
      400,
      "Enter the CHIP Brand ID from your merchant dashboard.",
    );
    check(
      b.apiKey || old?.brand === brand,
      400,
      "Enter the CHIP secret key for this brand.",
    );
    if (old && old.brand !== brand) {
      const outstanding = await db.one(
        "SELECT EXISTS(SELECT 1 FROM app_orders WHERE project=? AND method='chip' AND status IN ('creating','pending','payment_review')) OR EXISTS(SELECT 1 FROM app_billing WHERE project=? AND status IN ('creating','pending','payment_review')) AS n",
        p.id, p.id,
      );
      check(
        !outstanding.n,
        409,
        "Resolve outstanding CHIP payments before changing merchant brands.",
      );
    }
    const secret = b.apiKey
      ? await protect(
          env.STUDIO_SECRET,
          string(b.apiKey, "CHIP secret key", 4000),
        )
      : old.secret;
    await db.run(
      "INSERT INTO app_payments(project,brand,secret,cod) VALUES(?,?,?,?) ON CONFLICT(project) DO UPDATE SET brand=excluded.brand,secret=excluded.secret,cod=excluded.cod",
      p.id,
      brand,
      secret,
      b.cod === false ? 0 : 1,
    );
    return json({ ok: true });
  }
  if (action === "payment-check" && req.method === "POST") {
    const order = await findCharge(db, p.id, string(b.orderId, "order ID", 80));
    check(order, 404, "Order unavailable.");
    await reconcile(
      order,
      await settings(db, p.id),
      db,
      env,
      b.purchaseId || order.purchase,
    );
    return json({ status: order.status });
  }
  if (req.method === "GET" && action === "deployment") {
    const config = await settings(db, p.id);
    const [members, orders, enquiries] = await Promise.all([
      db.one(
        "SELECT COUNT(*) n FROM app_members WHERE project=? AND stage='live' AND deleted=0 AND NOT EXISTS(SELECT 1 FROM app_project_presets p WHERE p.project=app_members.project AND p.stage=app_members.stage AND p.member=app_members.id)",
        p.id,
      ),
      db.all(
        "SELECT id,name,email,address,total,status,method,created,items FROM app_orders WHERE project=? AND stage='live' UNION ALL SELECT id,name,email,'' AS address,total,status,'chip' AS method,created,items FROM app_billing WHERE project=? AND stage='live' ORDER BY created DESC LIMIT 40",
        p.id, p.id,
      ),
      db.all(
        "SELECT id,name,email,topic,message,created FROM app_enquiries WHERE project=? AND stage='live' ORDER BY created DESC LIMIT 40",
        p.id,
      ),
    ]);
    return json({
      host:
        env.STUDIO_DEPLOY_TARGET === "docker"
          ? "docker"
          : env.HOSTED
            ? "worker"
            : "node",
      deployment: current ? { ...current, path: basePath(current.id) } : null,
      payments: {
        brand: config?.brand || "",
        configured: !!config?.secret,
        cod: config ? !!config.cod : true,
      },
      members: members.n,
      orders: orders.map((o) => ({ ...o, items: JSON.parse(o.items) })),
      enquiries,
    });
  }
  if (req.method === "POST" && action === "deployment") {
    check(
      b.revision === p.revision,
      409,
      "The project changed. Save the latest revision before deploying.",
    );
    const files = safeFiles(JSON.parse(p.files));
    validateApp(files);
    const previous = current && await db.one(
      `SELECT json_extract(files, '$."database/schema.json"') AS manifest FROM deployments WHERE project=?`,
      p.id,
    );
    const priorFiles = previous?.manifest == null ? {} : { [schemaPath]: previous.manifest };
    const guard = await guardSchemaChange({ db, pid: p.id, stage: "live" }, priorFiles, files);
    const d = await db.one(
      "INSERT INTO deployments(project,id,files,revision,published,updated) SELECT ?,?,?,?,1,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND revision=?) AND (" + guard.sql + ") ON CONFLICT(project) DO UPDATE SET files=excluded.files,revision=excluded.revision,published=1,updated=excluded.updated RETURNING id,revision,published,updated",
      p.id,
      id(),
      JSON.stringify(files),
      p.revision,
      now(),
      p.id,
      b.revision ?? -1,
      ...guard.args,
    );
    check(
      d && d.revision === b.revision,
      409,
      "The project changed. Save the latest revision before deploying.",
    );
    return json({ deployment: { ...d, path: basePath(d.id) } });
  }
  if (req.method === "DELETE" && action === "deployment") {
    await db.run(
      "UPDATE deployments SET published=0,updated=? WHERE project=?",
      now(),
      p.id,
    );
    return json({ ok: true });
  }
  fail(404, "Deployment action unavailable.");
}
export async function publishedApp(req, env) {
  try {
    const url = new URL(req.url),
      [, , appId, ...rest] = url.pathname.split("/");
    const pathname = rest.join("/"), base = basePath(appId);
    let page;
    try { page = decodeURIComponent(pathname); }
    catch { fail(404, "Page unavailable."); }
    const db = dbOps(env.DB);
    const d = await db.one(
      "SELECT d.project,d.id,d.files,p.name,p.template FROM deployments d JOIN projects p ON p.id=d.project WHERE d.id=? AND d.published=1",
      appId || "",
    );
    check(d, 404, "This app is not published.");
    const files = JSON.parse(d.files),
      method = req.method;
    if (page === "_bundle" && method === "GET")
      return json({
        name: d.name,
        files: publicFiles(billingPortalFiles(files, d.template)),
        assets: artworkIn(files),
      });
    if (page === "_media" && method === "GET")
      return await serveProjectAsset(db, files, url.searchParams.get("file"));
    if (page === "_api" && method === "POST") {
      check(
        (!req.headers.get("origin") ||
          req.headers.get("origin") === url.origin) &&
          req.headers.get("x-app-request") === "1" &&
          req.headers.get("content-type")?.includes("application/json"),
        403,
        "Open this action from the app.",
      );
      const raw = await req.text();
      check(raw.length <= 32000, 413, "Request too large.");
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        fail(400, "Invalid request.");
      }
      check(
        data &&
          typeof data.action === "string" &&
          data.action.length < 60 &&
          typeof (data.payload || {}) === "object",
        400,
        "Invalid request.",
      );
      return await appAction(
        {
          db,
          env,
          req,
          pid: d.project,
          template: d.template,
          stage: "live",
          liveURL: url.origin + base,
          files,
          settings: await settings(db, d.project),
          cookiePath: base,
        },
        data.action,
        data.payload || {},
      );
    }
    if (page.startsWith("_callback/") && method === "POST") {
      const oid = page.slice(10);
      const order = await findCharge(db, d.project, oid);
      check(order, 404, "Order unavailable.");
      await rate(db, "chip-callback:" + order.id, 60, 3600000);
      // Callback bodies and redirect query strings are untrusted. Only CHIP's authenticated purchase record can mark an order paid.
      let purchaseId = order.purchase;
      if (!purchaseId) {
        const raw = await req.text();
        check(raw.length <= 64000, 413, "Request too large.");
        try {
          purchaseId = JSON.parse(raw).id;
        } catch {
          fail(400, "Invalid request.");
        }
      }
      await reconcile(
        order,
        await settings(db, d.project),
        db,
        env,
        purchaseId,
      );
      return json({ ok: true });
    }
    check(method === "GET" || method === "HEAD", 404, "Page unavailable.");
    const canonical = deploymentPagePath(files, d.template, base, pathname);
    check(canonical !== null, 404, "Page unavailable.");
    if (url.pathname !== canonical)
      return new Response(null, { status: 308, headers: { Location: canonical + url.search } });
    const html =
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BuatanMalaysia AI</title><style>html,body,iframe{display:block;margin:0;width:100%;height:100%;border:0}</style></head><body><iframe id="published-app" data-base="' +
      base +
      '" title="Application" sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer"></iframe><script type="module" src="/app-runtime.js"></script></body></html>';
    return new Response(method === "HEAD" ? null : html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self' about:; img-src 'self' data: blob:; media-src data: blob:; font-src data:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'",
      },
    });
  } catch (e) {
    return json(
      {
        error: e.status
          ? e.message
          : "The app could not complete this request.",
      },
      e.status || 500,
    );
  }
}
