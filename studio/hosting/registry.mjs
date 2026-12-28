import { checkJob, derive, digest } from "./contract.mjs";
import { transaction } from "./database.mjs";
import { validateSchemaChange } from "../shared/project-schema.js";

// The pre-existing Kopitiam poll keeps its original binding. Every new
// customer service has its own capability, even for the shared runtime.
export const legacyDemo = (job) =>
  job.subdomain === "demo" &&
  job.projectId === "buma-serverless-poll" &&
  job.mode === "serverless";
export const sharedKey = (master, ownerId) =>
  ownerId
    ? derive(master, "serverless:owner:" + ownerId)
    : derive(master, "serverless");
export const deploymentKey = (master, site) =>
  site.mode === "docker"
    ? derive(master, "docker:" + site.id + ":" + site.subdomain)
    : derive(
        sharedKey(master, legacyDemo(site) ? undefined : site.ownerId),
        "serverless:" + site.subdomain,
      );

export async function register(pool, job, master) {
  checkJob(job);
  return transaction(pool, job.subdomain, async (c) => {
    const {
      rows: [old],
    } = await c.query("SELECT * FROM buma_host.sites WHERE id=$1 FOR UPDATE", [
      job.id,
    ]);
    if (
      old &&
      (old.owner_id !== job.ownerId ||
        old.project_id !== job.projectId ||
        (old.active &&
          (old.subdomain !== job.subdomain || old.mode !== job.mode)))
    )
      throw new Error("Mismatched project binding");
    if (job.action === "remove") {
      if (old && old.active)
        await c.query(
          "UPDATE buma_host.sites SET active=false,version=version+1,updated=now() WHERE id=$1",
          [job.id],
        );
      return { old, site: null };
    }
    if (old) {
      const records = await c.query(
        `SELECT DISTINCT contents->>'table_name' AS t
        FROM buma_host.app_rows WHERE site_id=$1 AND collection='app_table_rows'`,
        [job.id],
      );
      validateSchemaChange(
        old.source.files,
        job.files,
        new Set(records.rows.map((row) => row.t)),
      );
    }
    if (job.subdomain === "demo" && !legacyDemo(job))
      throw new Error("Reserved route");
    const source = JSON.stringify({ files: job.files, assets: job.assets });
    const release = digest(
      JSON.stringify([job.name, job.template, job.revision, source]),
    );
    const args = [
      job.id,
      job.ownerId,
      job.projectId,
      job.subdomain,
      job.mode,
      job.name,
      job.template,
      job.revision,
      release,
      digest(deploymentKey(master, job)),
      source,
    ];
    const result = await c.query(
      `INSERT INTO buma_host.sites
        (id,owner_id,project_id,subdomain,mode,name,template,revision,release,capability,source,active)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true)
      ON CONFLICT (id) DO UPDATE SET subdomain=$4,mode=$5,name=$6,template=$7,revision=$8,release=$9,
        capability=$10,source=$11,active=true,updated=now(),version=buma_host.sites.version+1
      WHERE buma_host.sites.owner_id=$2 AND buma_host.sites.project_id=$3
        AND (NOT buma_host.sites.active OR (buma_host.sites.subdomain=$4 AND buma_host.sites.mode=$5))
      RETURNING id,subdomain,revision::float8,release,mode`,
      args,
    );
    if (!result.rowCount) throw new Error("Deployment identity changed");
    return { old, site: result.rows[0] };
  });
}

// Do not leave an unverified new address enabled. Existing app data is always
// retained, including when the last verified release needs to be restored.
export async function rollback(pool, { old, site }) {
  if (!site) return;
  await transaction(pool, site.subdomain, async (c) => {
    if (!old?.active) {
      await c.query(
        `UPDATE buma_host.sites SET active=false,version=version+1,updated=now()
        WHERE id=$1 AND release=$2`,
        [site.id, site.release],
      );
      return;
    }
    await c.query(
      `UPDATE buma_host.sites SET name=$3,template=$4,revision=$5,release=$6,source=$7,capability=$8,
        version=version+1,updated=now() WHERE id=$1 AND release=$2`,
      [
        site.id,
        site.release,
        old.name,
        old.template,
        old.revision,
        old.release,
        JSON.stringify(old.source),
        old.capability,
      ],
    );
  });
}
