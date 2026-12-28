import { setTimeout as delay } from "node:timers/promises";
import {
  digest,
  endpoint,
  required,
  revisionProof,
  validLabel,
  zone,
} from "./contract.mjs";
import { deploymentKey, sharedKey, legacyDemo } from "./registry.mjs";
import { privateIdentity, serviceFor } from "./private-database.mjs";

const origin = "https://mp01server.haxlabs.cloud";
const network = "buma-app-data";
const image = "buma-mp01-host:3";
const privateImage =
  "postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325";
const ident = /^[A-Za-z0-9_-]{1,100}$/;
const serviceName = (job) =>
  job.mode === "serverless"
    ? legacyDemo(job)
      ? "shared"
      : "shared-" + digest(job.ownerId).slice(0, 30)
    : serviceFor(job);

// Only our reviewed runtime runs in the containers. Browser code stays inside
// Buma's existing sandbox. Traefik requests certificates for exact hostnames.
export function specification(service, labels) {
  if (
    !/^(?:shared|(?:shared|dedicated)-[a-f0-9]{30})$/.test(service) ||
    !labels.length ||
    !labels.every(validLabel) ||
    (service.startsWith("dedicated-") && labels.length !== 1)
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
  const spec = {
    services: {
      app: {
        image,
        pull_policy: "never",
        command: ["node", "runtime.mjs"],
        init: true,
        restart: "unless-stopped",
        environment: {
          SITE_SCOPE: service.startsWith("shared") ? "*" : labels[0],
          SITE_KEY: "${SITE_KEY:?Missing scope key}",
          RUNTIME_PASSWORD: "${RUNTIME_PASSWORD:?Missing runtime password}",
        },
        user: "1000:1000",
        read_only: true,
        cap_drop: ["ALL"],
        security_opt: ["no-new-privileges:true"],
        pids_limit: 96,
        mem_limit: service.startsWith("shared") ? "384m" : "768m",
        cpus: service.startsWith("shared") ? 0.5 : 1,
        networks: [network, "dokploy-network"],
        labels: tags,
      },
    },
    networks: {
      [network]: { external: true },
      "dokploy-network": { external: true },
    },
  };
  if (service.startsWith("dedicated-")) {
    const app = spec.services.app;
    delete spec.networks[network];
    spec.networks.data = { internal: true };
    spec.networks.provisioning = {
      external: true,
      name: "buma-database-control",
    };
    spec.volumes = { records: { name: "buma-pg-" + service } };
    spec.services.postgres = {
      image: privateImage,
      restart: "unless-stopped",
      command: [
        "postgres",
        "-c",
        "max_connections=25",
        "-c",
        "shared_buffers=32MB",
        "-c",
        "log_min_error_statement=panic",
        "-c",
        "log_parameter_max_length_on_error=0",
      ],
      environment: {
        POSTGRES_PASSWORD:
          "${PRIVATE_DB_PASSWORD:?Missing private database password}",
      },
      volumes: ["records:/var/lib/postgresql/data"],
      networks: {
        data: { aliases: ["data-" + service] },
        provisioning: { aliases: ["db-" + service] },
      },
      labels: { "traefik.enable": "false" },
      healthcheck: {
        test: ["CMD", "pg_isready", "-U", "postgres", "-h", "127.0.0.1"],
        interval: "3s",
        timeout: "3s",
        retries: 25,
      },
      mem_limit: "384m",
      cpus: 0.5,
      pids_limit: 90,
      logging: {
        driver: "json-file",
        options: { "max-size": "5m", "max-file": "3" },
      },
    };
    app.networks = ["data", "dokploy-network"];
    app.depends_on = { postgres: { condition: "service_healthy" } };
    app.environment.PGHOST = "data-" + service;
    app.environment.RUNTIME_PASSWORD =
      "${PRIVATE_RUNTIME_PASSWORD:?Missing dedicated runtime password}";
    app.environment.DATABASE_BINDING =
      "${DATABASE_BINDING:?Missing private storage binding}";
  }
  return spec;
}

export async function dokploy(method, body, fetcher = fetch, legacy = false) {
  const response = await fetcher(origin + "/api/" + method, {
    method: method === "project.all" ? "GET" : "POST",
    headers: {
      "x-api-key": required(legacy ? "DOKPLOY_API_KEY" : "BUMA_TENANT_KEY"),
      "content-type": "application/json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(18000),
    body: method === "project.all" ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const failure = new Error("Dokploy task failed");
    failure.code = method + "-" + response.status;
    throw failure;
  }
  return response.status === 204 ? {} : response.json();
}

// One elected worker serializes provisioning. If MP01 restarts after Dokploy
// creates a project but before the binding commits, recover by exact owner tag.
export async function customerProject(pool, owner, call) {
  if (typeof owner !== "string" || !ident.test(owner))
    throw new Error("Invalid account");
  const {
    rows: [binding],
  } = await pool.query(
    "SELECT project_id,environment_id FROM buma_host.accounts WHERE owner_id=$1",
    [owner],
  );
  if (binding) return binding;
  const name = "Buma " + owner;
  const description = "Buma Platform customer " + owner;
  const projects = await call("project.all");
  if (!Array.isArray(projects)) throw new Error("Unexpected project list");
  const matches = projects.filter((p) => p.name === name);
  if (
    matches.length > 1 ||
    (matches.length && matches[0].description !== description)
  )
    throw new Error("Ambiguous customer binding");
  let project = matches[0],
    environment;
  if (!project) {
    const created = await call("project.create", { name, description });
    project = created.project;
    environment = created.environment;
  } else {
    const candidates = (project.environments || []).filter(
      (e) => e.name === "production",
    );
    if (candidates.length === 1) environment = candidates[0];
  }
  const projectId = project?.projectId,
    environmentId = environment?.environmentId;
  if (
    typeof projectId !== "string" ||
    typeof environmentId !== "string" ||
    !ident.test(projectId) ||
    !ident.test(environmentId) ||
    (environment.projectId && environment.projectId !== projectId)
  )
    throw new Error("Invalid customer service target");
  const result = await pool.query(
    "INSERT INTO buma_host.accounts(owner_id,project_id,environment_id) VALUES ($1,$2,$3) RETURNING project_id,environment_id",
    [owner, projectId, environmentId],
  );
  return result.rows[0];
}

export async function synchronize(pool, job, master, adapter) {
  const legacy = legacyDemo(job);
  const call =
    adapter || ((method, body) => dokploy(method, body, fetch, legacy));
  const service = serviceName(job);
  const identity = job.mode === "docker" ? privateIdentity(job, master) : null;
  const { rows } = identity
    ? { rows: job.action === "remove" ? [] : [{ subdomain: job.subdomain }] }
    : await pool.query(
        `SELECT subdomain FROM buma_host.sites WHERE active AND mode='serverless'
    AND owner_id=$1 AND (subdomain='demo')=$2 ORDER BY subdomain`,
        [job.ownerId, legacy],
      );
  const names = rows.map((site) => site.subdomain);
  const found = await pool.query(
    "SELECT compose_id,applied,private_binding FROM buma_host.services WHERE service=$1",
    [service],
  );
  const previous = found.rows[0];
  if (identity && previous && previous.private_binding !== identity.binding)
    throw new Error("Unexpected private deployment binding");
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
  const account = legacy
    ? null
    : await customerProject(pool, job.ownerId, call);
  const target = () =>
    account
      ? { dokployProject: account.project_id, dokployService: composeId }
      : undefined;
  const composeFile = JSON.stringify(specification(service, names), null, 2);
  const key = service.startsWith("shared")
    ? sharedKey(master, legacy ? undefined : job.ownerId)
    : deploymentKey(master, job);
  const pass = identity ? identity.runtime : required("RUNTIME_PASSWORD", 32);
  if (!/^[\w-]+$/.test(pass)) throw new Error("Invalid runtime configuration");
  const env =
    `SITE_KEY=${key}\n${identity ? "PRIVATE_RUNTIME_PASSWORD" : "RUNTIME_PASSWORD"}=${pass}\n` +
    (identity
      ? `PRIVATE_DB_PASSWORD=${identity.admin}\nDATABASE_BINDING=${identity.binding}\n`
      : "");
  const signature = digest(composeFile + env);
  if (previous?.applied === signature) return target();
  if (!composeId) {
    const environmentId = legacy
      ? required("DOKPLOY_ENVIRONMENT_ID")
      : account.environment_id;
    if (!ident.test(environmentId)) throw new Error("Invalid environment");
    const created = await call("compose.create", {
      name: service.startsWith("shared")
        ? "Buma Serverless"
        : "Buma Docker " + names[0],
      environmentId,
      composeType: "docker-compose",
      sourceType: "raw",
      composeFile,
    });
    composeId = created?.composeId;
    if (typeof composeId !== "string" || !ident.test(composeId))
      throw new Error("Missing service id");
    await pool.query(
      "INSERT INTO buma_host.services(service,compose_id,private_binding) VALUES($1,$2,$3)",
      [service, composeId, identity?.binding || null],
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
  return target();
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
