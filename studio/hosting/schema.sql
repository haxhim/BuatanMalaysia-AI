-- Installed in the shared Serverless store and each app's private Postgres.
CREATE SCHEMA IF NOT EXISTS buma_host;
REVOKE ALL ON SCHEMA buma_host FROM PUBLIC;
GRANT USAGE ON SCHEMA buma_host TO buma_control, buma_runtime;
CREATE TABLE IF NOT EXISTS buma_host.storage (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  kind text NOT NULL CHECK (kind IN ('serverless','docker')),
  binding text NOT NULL
);
GRANT SELECT ON buma_host.storage TO buma_control,buma_runtime;
CREATE TABLE IF NOT EXISTS buma_host.sites (
  id text PRIMARY KEY,
  owner_id text NOT NULL,
  project_id text NOT NULL,
  subdomain text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('serverless','docker')),
  active boolean NOT NULL DEFAULT false,
  name text NOT NULL,
  template text NOT NULL,
  revision bigint NOT NULL,
  release text NOT NULL,
  capability text NOT NULL,
  version bigint NOT NULL DEFAULT 1,
  source jsonb NOT NULL,
  updated timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id,owner_id,project_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS buma_active_labels ON buma_host.sites(subdomain) WHERE active;
CREATE TABLE IF NOT EXISTS buma_host.app_rows (
  site_id text NOT NULL,
  owner_id text NOT NULL,
  project_id text NOT NULL,
  collection text NOT NULL,
  row_num bigint NOT NULL,
  contents jsonb NOT NULL,
  PRIMARY KEY(site_id,collection,row_num),
  FOREIGN KEY(site_id,owner_id,project_id) REFERENCES buma_host.sites(id,owner_id,project_id)
);
CREATE TABLE IF NOT EXISTS buma_host.accounts (
  owner_id text PRIMARY KEY,
  project_id text NOT NULL UNIQUE,
  environment_id text NOT NULL UNIQUE,
  created timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON buma_host.accounts TO buma_control;
CREATE TABLE IF NOT EXISTS buma_host.services (
  service text PRIMARY KEY,
  compose_id text NOT NULL UNIQUE,
  applied text
);
ALTER TABLE buma_host.services ADD COLUMN IF NOT EXISTS private_binding text;
ALTER TABLE buma_host.services ADD COLUMN IF NOT EXISTS private_ready boolean NOT NULL DEFAULT false;
REVOKE ALL ON ALL TABLES IN SCHEMA buma_host FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON buma_host.services, buma_host.sites TO buma_control;
GRANT SELECT ON buma_host.app_rows TO buma_control;
GRANT SELECT, UPDATE(version) ON buma_host.sites TO buma_runtime;
GRANT SELECT, INSERT, DELETE, UPDATE(contents) ON buma_host.app_rows TO buma_runtime;
ALTER TABLE buma_host.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE buma_host.sites FORCE ROW LEVEL SECURITY;
ALTER TABLE buma_host.app_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE buma_host.app_rows FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS manage_sites ON buma_host.sites;
CREATE POLICY manage_sites ON buma_host.sites TO buma_control USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS inspect_rows ON buma_host.app_rows;
CREATE POLICY inspect_rows ON buma_host.app_rows FOR SELECT TO buma_control USING (true);
-- A label alone cannot select a project. Per-request, transaction-local credentials
-- are generated out of band. Only their hashes are present in the registry.
DROP POLICY IF EXISTS assigned_site ON buma_host.sites;
CREATE POLICY assigned_site ON buma_host.sites TO buma_runtime USING (
  active AND subdomain = current_setting('buma.label',true)
  AND capability = encode(sha256(convert_to(current_setting('buma.grant',true),'UTF8')),'hex')
);
DROP POLICY IF EXISTS assigned_rows ON buma_host.app_rows;
CREATE POLICY assigned_rows ON buma_host.app_rows TO buma_runtime USING (
  EXISTS (SELECT 1 FROM buma_host.sites s WHERE s.id=site_id
    AND s.owner_id=app_rows.owner_id AND s.project_id=app_rows.project_id)
);
