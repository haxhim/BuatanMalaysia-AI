# Buma hosting on MP01

Deploy one copy of `studio/hosting/compose.yaml` in a dedicated Dokploy control environment. Its sibling environment contains the services for customer apps. Studio remains a standalone desktop application. The stack builds a trusted Node image and runs a worker and **one private Supabase Postgres database**. It does not install a separate Supabase project per customer or expose PostgREST, Auth, Studio or a database port to the Internet.

## Configuration

Use the MP01 server with the Dokploy Traefik network, web and websecure entrypoints and the letsencrypt resolver. The wildcard A record points at this server. Each assigned label gets an exact host rule and HTTPS certificate. Keep infrastructure labels reserved in both Platform and the host.

Create independently random environment secrets for `POSTGRES_PASSWORD`, `CONTROL_PASSWORD`, `RUNTIME_PASSWORD`, `HOST_KEY` and `DEPLOY_WORKER_TOKEN`. Use at least 32 random bytes encoded as hex. Keep the same worker credential on the Platform API. Set `DOKPLOY_ENVIRONMENT_ID` to the customer-app environment. Give `DOKPLOY_API_KEY` service management and creation only in that environment. Exclude the controller, project administration, deletion, Docker, Traefik, SSH and Git provider permissions. The controller only polls outbound. Never put its keys in a customer service.

The same host must build and run the reviewed image. The worker submits fixed Compose definitions via Dokploy. Serverless sites share a process. Docker sites get separate CPU and memory limits. Both run the same sandboxed Studio SDK. An app cannot upload a server executable, user Dockerfile or raw database. New labels can briefly restart the shared service as Traefik rules change. Verify HTTPS and observe certificate issuance limits before bulk rollouts.

## Storage and access

The durable tables are `buma_host.sites` and `buma_host.app_rows`. Every application row is bound by deployment, owner and project. The runtime has a restricted role. Row policies require the correct host and a private capability in the current transaction. The controller can publish validated browser assets and check existing schema use. The app loads a disposable in-memory SQLite projection for the Studio SDK on first access. Changed rows persist in Postgres before the HTTP reply. An advisory lock serializes updates for each host. The cache evicts idle projections and reloads changed versions. Monitor memory for large datasets. The poll demo uses anonymous session votes.

The control database records Dokploy service bindings in `buma_host.services`. Removing an app disables the binding and retains records. A new owner cannot inherit a former owner's rows. Keep encrypted backups of the database and matching environment secrets. Do not reset volumes when updating. Personal project passwords, local app records and CHIP credentials stay on their original host.

## Verification

Use Node 24 and run `npm ci` and `npm test` here. Use the integration mode only on a fresh private local Supabase Postgres instance. Set `PGHOST=127.0.0.1`, its loopback port, and independent test passwords as above. Run `npm run migrate`, then `BUMA_TEST_DATABASE=isolated npm test`. Tests use real Postgres roles and simulate Dokploy calls. For a live smoke test, the Platform operator can run `python -m app.hosting demo` in the Platform API container. This submits the bilingual Kopitiam Poll to the reserved demo address using a disabled demonstration account. For a separate customer smoke test, use one Serverless slot, set a single-use Platform upload code in `BUMA_DEPLOY_CODE`, choose an available label in `BUMA_DEMO_SUBDOMAIN` and run `node demo.mjs`. Verify the release in Platform, vote, reload and compare from a new browser session. Never log codes or include them in source.
