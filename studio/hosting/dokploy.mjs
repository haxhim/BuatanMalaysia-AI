import { setTimeout as delay } from "node:timers/promises";
import {
  digest,
  endpoint,
  required,
  revisionProof,
  validLabel,
  zone,
} from "./contract.mjs";
import { deploymentKey, sharedKey } from "./registry.mjs";

const origin = "https://mp01server.haxlabs.cloud";
const network = "buma-app-data";
const image = "buma-mp01-host:1";
const ident = /^[A-Za-z0-9_-]{1,100}$/;
const serviceName = (job) =>
  job.mode === "serverless"
    ? "shared"
    : "dedicated-" + digest(job.id).slice(0, 30);

// Only our reviewed runtime runs in the containers. Browser code stays inside
// Buma's existing sandbox. Traefik requests certificates for exact hostnames.
export function specification(service, labels) {
  if (
    !/^(?:shared|dedicated-[a-f0-9]{30})$/.test(service) ||
    !labels.length ||
    !labels.every(validLabel) ||
    (service !== "shared" && labels.length !== 1)
  )
    throw new Error("Invalid routes");
  const prefix = "bumahost-" + service;
  const tags = {
    "traefik.enable": "true",
    "traefik.docker.network": "dokploy-network",
    [`traefik.http.services.${prefix}.loadbalancer.server.port`]: "8080",
    [`traefik.http.middlewares.${prefix}-https.redirectscheme.scheme`]: "https",
  };
  for (const label of labels) {
    const route = `traefik.http.routers.${prefix}-${digest(label).slice(0, 20)}`;
    for (const kind of ["web", "websecure"]) {
      const target = route + "-" + kind + ".";
      tags[target + "rule"] = "Host(`" + label + "." + zone + "`)";
      tags[target + "entrypoints"] = kind;
      tags[target + "service"] = prefix;
      if (kind === "websecure") {
        tags[target + "tls"] = "true";
        tags[target + "tls.certresolver"] = "letsencrypt";
      } else tags[target + "middlewares"] = prefix + "-https";
    }
  }
  return {
    services: {
      app: {
        image,
        pull_policy: "never",
        command: ["node", "runtime.mjs"],
        init: true,
        restart: "unless-stopped",
        environment: {
          SITE_SCOPE: service === "shared" ? "*" : labels[0],
          SITE_KEY: "${SITE_KEY:?Missing scope key}",
          RUNTIME_PASSWORD: "${RUNTIME_PASSWORD:?Missing runtime password}",
        },
        user: "1000:1000",
        read_only: true,
        cap_drop: ["ALL"],
        security_opt: ["no-new-privileges:true"],
        pids_limit: 96,
        mem_limit: service === "shared" ? "768m" : "384m",
        cpus: service === "shared" ? 1 : 0.5,
        networks: [network, "dokploy-network"],
        labels: tags,
      },
    },
    networks: {
      [network]: { external: true },
      "dokploy-network": { external: true },
    },
  };
}

export async function dokploy(method, body, fetcher = fetch) {
  const response = await fetcher(origin + "/api/" + method, {
    method: "POST",
    headers: {
      "x-api-key": required("DOKPLOY_API_KEY"),
      "content-type": "application/json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(18000),
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Dokploy task failed");
  return response.status === 204 ? {} : response.json();
}

export async function synchronize(pool, job, master, call = dokploy) {
  const service = serviceName(job);
  const { rows } = await pool.query(
    `SELECT subdomain FROM buma_host.sites WHERE active
    AND mode=$1 AND ($1='serverless' OR id=$2) ORDER BY subdomain`,
    [job.mode, job.id],
  );
  const names = rows.map((site) => site.subdomain);
  const found = await pool.query(
    "SELECT compose_id,applied FROM buma_host.services WHERE service=$1",
    [service],
  );
  const previous = found.rows[0];
  let composeId = previous?.compose_id;
  if (!names.length) {
    if (composeId && previous.applied !== "off") {
      await call("compose.stop", { composeId });
      await pool.query(
        "UPDATE buma_host.services SET applied='off' WHERE service=$1",
        [service],
      );
    }
    return;
  }
  const composeFile = JSON.stringify(specification(service, names), null, 2);
  const key =
    service === "shared" ? sharedKey(master) : deploymentKey(master, job);
  const pass = required("RUNTIME_PASSWORD", 32);
  if (!/^[\w-]+$/.test(pass)) throw new Error("Invalid runtime configuration");
  const env = `SITE_KEY=${key}\nRUNTIME_PASSWORD=${pass}\n`;
  const signature = digest(composeFile + env);
  if (previous?.applied === signature) return;
  if (!composeId) {
    const environmentId = required("DOKPLOY_ENVIRONMENT_ID");
    if (!ident.test(environmentId)) throw new Error("Invalid environment");
    const created = await call("compose.create", {
      name:
        service === "shared" ? "Buma Serverless" : "Buma Docker " + names[0],
      environmentId,
      composeType: "docker-compose",
      sourceType: "raw",
      composeFile,
    });
    composeId = created?.composeId;
    if (typeof composeId !== "string" || !ident.test(composeId))
      throw new Error("Missing service id");
    await pool.query(
      "INSERT INTO buma_host.services(service,compose_id) VALUES($1,$2)",
      [service, composeId],
    );
  } else {
    await call("compose.update", { composeId, sourceType: "raw", composeFile });
  }
  await call("compose.saveEnvironment", { composeId, env });
  await call("compose.deploy", { composeId, title: "Update Buma routes" });
  await pool.query(
    "UPDATE buma_host.services SET applied=$2 WHERE service=$1",
    [service, signature],
  );
}

// A queue acceptance or a generic '200' from the proxy does not mean that the
// requested revision is live. Check the exact release over authenticated HTTPS.
export async function verify(site, fetcher = fetch, attempts = 45) {
  if (!validLabel(site.subdomain)) throw new Error("Invalid host");
  for (let i = 0; i < attempts; i++) {
    if (i) await delay(2500);
    try {
      const result = await fetcher(endpoint(site.subdomain) + "/_buma/ready", {
        redirect: "error",
        signal: AbortSignal.timeout(4200),
      });
      if (
        result.status === 200 &&
        Number(result.headers.get("content-length")) <= 128 &&
        (await result.text()) === revisionProof(site)
      )
        return;
    } catch {
      /* Traefik may still be obtaining a certificate. */
    }
  }
  throw new Error("Release health check failed");
}
