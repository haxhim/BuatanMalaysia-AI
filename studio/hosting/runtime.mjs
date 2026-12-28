import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";
import { publishedApp, deploymentPagePath } from "../server/deployment.js";
import { isArtworkPath } from "../public/app-files.js";
import { poolFor, transaction } from "./database.mjs";
import { loadApp } from "./application.mjs";
import {
  derive,
  endpoint,
  hostnameLabel,
  required,
  revisionProof,
  validLabel,
} from "./contract.mjs";

const missing = () => new Response("App unavailable.", { status: 404 });
const safe = (filename) =>
  ["/app-runtime.js", "/app-files.js"].includes(filename) ||
  isArtworkPath(filename);

async function serve(req, url, app, site) {
  const pathname = url.pathname,
    read = ["GET", "HEAD"].includes(req.method);
  if (read && safe(pathname)) {
    const bytes = await readFile(
      new URL("../public" + pathname, import.meta.url),
    );
    return new Response(bytes, {
      headers: {
        "content-type": pathname.endsWith(".js")
          ? "text/javascript"
          : pathname.endsWith(".woff2")
            ? "font/woff2"
            : "image/webp",
      },
    });
  }
  if (!pathname.startsWith("/apps/app/")) {
    const page =
      read &&
      deploymentPagePath(
        app.files,
        site.template,
        "/apps/app/",
        pathname.slice(1),
      );
    return page
      ? new Response(null, {
          status: 308,
          headers: { location: page + url.search },
        })
      : missing();
  }
  const headers = new Headers();
  for (const name of ["cookie", "origin", "content-type", "x-app-request"]) {
    if (req.headers[name]) headers.set(name, req.headers[name]);
  }
  const parts = [];
  let size = 0;
  if (!read) {
    if (req.method !== "POST" || headers.get("origin") !== url.origin)
      return new Response(null, { status: 403 });
    for await (const part of req) {
      size += part.length;
      if (size > 64000) return new Response(null, { status: 413 });
      parts.push(part);
    }
  }
  const forwarded = req.headers["x-forwarded-for"]?.split(",").at(-1).trim();
  const ip =
    forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress;
  return publishedApp(
    new Request(url, {
      method: req.method,
      headers,
      body: read ? undefined : Buffer.concat(parts),
    }),
    { ...app.env, CLIENT_IP: derive(app.env.STUDIO_SECRET, "visitor:" + ip) },
  );
}

// Refuse service if a migration or role change exposes unscoped data.
export async function assertIsolation(pool, scope = "*", binding = "shared") {
  const shared = scope === "*";
  if (!shared && (!validLabel(scope) || !/^[a-f0-9]{64}$/.test(binding)))
    throw new Error("Invalid database binding");
  const {
    rows: [row],
  } = await pool.query(
    `SELECT current_user='buma_runtime'
   AND row_security_active('buma_host.sites')
   AND row_security_active('buma_host.app_rows')
   AND NOT has_table_privilege(current_user,'buma_host.accounts','SELECT')
   AND NOT EXISTS (SELECT FROM buma_host.sites)
   AND NOT EXISTS (SELECT FROM buma_host.app_rows)
   AND EXISTS (SELECT FROM buma_host.storage WHERE kind=$1 AND binding=$2) AS isolated`,
    [shared ? "serverless" : "docker", binding],
  );
  if (!row?.isolated) throw new Error("Database isolation check failed");
}
export function runtime(pool, scope, key) {
  if (scope !== "*" && !validLabel(scope))
    throw new Error("Invalid runtime scope");
  const cache = new Map();
  const server = createServer(
    { requestTimeout: 12000, headersTimeout: 8000 },
    async (req, out) => {
      function reply(code, bytes, headers = {}) {
        out.writeHead(code, {
          ...headers,
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
          "permissions-policy": "camera=(), microphone=(), geolocation=()",
        });
        out.end(req.method === "HEAD" ? null : bytes);
      }
      const label = hostnameLabel(req.headers.host);
      if (
        !label ||
        (scope !== "*" && label !== scope) ||
        !/^\/(?![\\/])/.test(req.url) ||
        req.url.includes("\\")
      )
        return reply(404);
      const grant = scope === "*" ? derive(key, "serverless:" + label) : key;
      const url = new URL(req.url, endpoint(label));
      let borrowed;
      try {
        const response = await transaction(pool, label, async (c) => {
          await c.query(
            "SELECT set_config('buma.label',$1,true),set_config('buma.grant',$2,true)",
            [label, grant],
          );
          const {
            rows: [site],
          } = await c.query(
            `SELECT id,owner_id,project_id,subdomain,name,template,release,
          revision::float8,version,mode FROM buma_host.sites WHERE subdomain=$1 AND active`,
            [label],
          );
          if (!site || site.mode !== (scope === "*" ? "serverless" : "docker"))
            return missing();
          const entry = cache.get(label);
          cache.delete(label);
          if (entry && (entry.id !== site.id || entry.version !== site.version))
            entry.app.close();
          const app =
            entry && entry.id === site.id && entry.version === site.version
              ? entry.app
              : await loadApp(c, site, grant);
          borrowed = { app, id: site.id, version: site.version };
          if (url.pathname === "/_buma/ready")
            return new Response(revisionProof(site));
          const result = await serve(req, url, app, site);
          if (await app.flush(c))
            borrowed.version = String(BigInt(site.version) + 1n);
          return result;
        });
        if (borrowed) {
          const previous = cache.get(label);
          previous?.app.close();
          cache.set(label, borrowed);
          borrowed = null;
          if (cache.size > 6) {
            const oldest = cache.keys().next().value;
            cache.get(oldest).app.close();
            cache.delete(oldest);
          }
        }
        const body = Buffer.from(await response.arrayBuffer());
        reply(response.status, body, Object.fromEntries(response.headers));
      } catch (error) {
        borrowed?.app.close();
        console.error("Application request failed", error.code || error.name);
        if (!out.headersSent) reply(503);
        else out.destroy();
      }
    },
  );
  server.on("close", () => {
    for (const entry of cache.values()) entry.app.close();
    cache.clear();
  });
  return server;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const pool = poolFor("buma_runtime");
  const scope = required("SITE_SCOPE");
  const binding = scope === "*" ? "shared" : required("DATABASE_BINDING", 64);
  // A brand new sidecar accepts connections before its restricted roles are
  // installed. Never bind the HTTP port to an unverified store.
  for (let attempt = 0; ; attempt++) {
    try {
      await assertIsolation(pool, scope, binding);
      break;
    } catch (error) {
      if (
        scope === "*" ||
        attempt >= 45 ||
        ![
          "28P01",
          "28000",
          "57P03",
          "ECONNREFUSED",
          "ENOTFOUND",
          "EAI_AGAIN",
        ].includes(error.code)
      )
        throw new Error("Hosting database not ready or binding mismatch");
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  const server = runtime(pool, scope, required("SITE_KEY", 32));
  server.listen(8080, "0.0.0.0");
  process.on("SIGTERM", () => server.close(() => pool.end()));
}
