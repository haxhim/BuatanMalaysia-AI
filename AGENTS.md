# BuatanMalaysia AI contributor guide

The repository root ships the Studio Docker launcher and portable release. Edit platform code under `studio/`. Inside an exported app, edit `source/` and read that project's own `source/AGENTS.md` and `source/README.md` for the exact page, event and database map. Each built-in starter has a Malay and an English edition.

## Find the implementation

| Work | Entry point | Persistence or output |
| --- | --- | --- |
| Starter pages and content | `studio/shared/templates.js` assembles the blank project, `member-shop-templates.js` and `corporate-sales-templates.js`. Neighbouring layout, style and client modules build the corresponding source files. | A project's editable file map in `projects.files` |
| AI editing guidance | `studio/shared/project-guide.js` generates the localized README, AGENTS, collections manifest and SQL queries. `studio/server/agent.js` supplies current source to the selected model. | Proposed file changes require approval and a matching revision. |
| Local ChatGPT plan | `studio/scripts/local-server.mjs`, `server/chatgpt*.mjs`, `server/connections.js`, `client/ChatGPT.jsx` | Local loopback only. An owner-scoped `ai_connections` row holds the encrypted registration and rotating tokens. The host ID stays in the data volume. Never route plan failures to an API key. |
| Template gallery and personal library | `studio/client/TemplateLibrary.jsx`, `client/Dashboard.jsx`, `server/template-library.js` | Owner-scoped snapshots in `user_templates`; imported media in `template_asset_parts`, keyed by SHA-256 and chunk index |
| Marketplace and module dashboards | `studio/client/Integrations.jsx`, `client/modules/`, `server/integrations.js`, `shared/module-project.js`, `shared/module-activities.js`, `shared/module-styles.js` | `user_integrations` holds an owner-scoped manifest, dashboard data and completion status. Generated projects use independent copies in `projects.files`. |
| ZIP reader and writer | `studio/shared/template-archive.js`, `shared/project-paths.js`, `server/project-archive.js`, `server/project-media.js` | Preserve supported source paths, exact text and binary bytes. Rebuild the host from the installed kit. |
| Visual editor uploads | `studio/server/project-media.js`, `shared/upload-image.js`, `public/app-runtime.js` | PNG, JPEG, WebP and GIF uploads use the saved revision and accept up to 4 MiB each, with a 12 MiB limit for distinct project media. A successful upload adds an entry under `assets/uploads/` and stores the original bytes. Merge the returned path and revision into the draft to preserve unsaved edits. |
| Application storage | `studio/server/app-data.js`, `server/template-data.js`, `db/schema.ts`, `drizzle/*.sql` | `app_seed_rows` reads the saved preview or deployed revision; `app_members`, `app_visitors`, `app_records`, `app_orders`, `app_reservations` and `app_enquiries` contain subsequent activity. |
| Project database panel | `studio/client/ProjectDatabase.jsx`, `server/project-database.js`, `server/project-presets.js` | The owner selects live or preview. Row versions detect concurrent edits. Preset credentials are generated per stage and first-use passwords are revealed once. Changes to a password or role revoke that member’s sessions. |
| SaaS editor and billing | `studio/shared/system-templates.js`, `shared/system-client.js`, `server/app-billing.js`, `server/chip-payments.js` | Personal documents and Pro versions use `app_records`. `system.overview` checks the application admin role. The `app_billing` ledger holds CHIP plan purchases and sales, scoped to a member or visitor. A verified, unexpired pass opens paid features. |
| Host shutdown | `studio/client/SystemSettings.jsx`, `server/system-settings.js`, `scripts/installation-control.mjs`, `scripts/local-server.mjs` | Personal deactivation updates the owner's deployments. A local loopback session can confirm shutdown directly. A single-use OS operator code still unlocks remote shutdown, updates and cross-workspace deactivation for the current Studio session. Shutdown drains the local server and exits cleanly. |
| Application preview and publishing | `studio/public/app-runtime.js`, `public/app-files.js`, `server/deployment.js`, `client/DeploymentPanel.jsx` | Published source in `deployments.files`, independently scoped by project and stage |
| Docker distribution | `compose.yaml`, `studio/docker/`, `studio/scripts/build-export-kit.mjs`, `build-starter-databases.mjs`, `export-database.mjs`, `package-portable.mjs`, `app-host.mjs` | Local Studio defaults to 4173, independent apps to 4174. `STUDIO_PORT` and `APP_PORT` select host ports. Named volumes preserve data across builds. |

The visual page editor in `studio/client/VisualPreview.jsx` edits a local draft through `client/visual-draft.js`. The model in `shared/visual-source.js` maps text, image layers and sibling sections back to the selected HTML page. The bridge in `shared/visual-bridge.js` selects rendered elements inside the editable preview. The Merlimau example exercises saving, publication and export.

Editor actions start in `studio/client/Workspace.jsx`, `CodeEditor.jsx` and `CodingTools.jsx`. The assistant uses `server/agent-tools.js` to search and diagnose source without executing it. `server/editor-workflow.js` scopes replacement ranges and guards partial approval and one-step undo. Migration `0011_editor_workflows.sql` adds workflow, target and checkpoint to runs. Keep prior source out of API history. Only the matching saved revision can be restored, with the same media and schema rules as approval. Run `node --test tests/agent-tools.test.mjs tests/integration.test.mjs tests/line-diff.test.mjs tests/project-search.test.mjs` and `npm run test:browser -- tests/browser/editor.spec.mjs` in Studio after a local build.

The project assistant receives the saved revision and file index of the authorized project. Large projects expose a paged `read_project_file` tool bound to that same snapshot in `studio/server/agent-project.js`. The editable manifest `database/schema.json` declares custom tables. `studio/shared/project-schema.js` validates the definitions and `studio/server/project-tables.js` enforces table permissions, row versions and preview/live isolation. Changes to the manifest and its pages follow the normal AI proposal and deployment workflow. Live records and credentials stay on their host.

Paths without a `studio/` prefix in a table row are relative to `studio/`. Store interface messages in both `studio/client/locales/en.json` and `ms.json`. A saved project's source language belongs to its author. Provider keys and CHIP configuration belong to the host.

## Change a template feature

1. Choose the affected template and locale. Follow the page links from `index.html`. Check the emitted source and the localized template guide before changing the generator. Each built-in template runs on the same HTML, CSS, JavaScript, host SDK and SQLite stack.
2. To add a collection, introduce `data/<name>.json` with unique row IDs and declare its access under `database/collections.json` via `shared/project-guide.js`. Call `StudioApp.request('content.list', {collection: name})` for declared collections. Use `members.content` for the protected member library and `shop.catalog` for the store. Private per-member changes use `records.save`, `records.list` and `records.remove`.
3. For a new host operation, validate the request on the server and scope SQL by project, stage and owner where appropriate. Parameterize writes. Put changes that must succeed together in one `db.batch`. Keep customer records, credentials, SQL and private seed files outside the public browser bundle. SQL in an imported template is editable documentation and stays within the project.
4. For a schema change, edit `db/schema.ts`, run `npm run db:generate` in `studio/`, inspect the generated migration and exercise it with SQLite and local D1. Update the guide's file map and verification recipe to match the actual feature.
5. To change template exchange, test both raw site ZIPs and Studio packages. Save a template, modify the source project, clone the older snapshot, export, import with a different owner and compare source bytes. A new installation receives a clean database built from the exported seed. User activity stays in its application's volume.

## Change a Marketplace module

Edit official content in the separate `haxhim/Buma-Marketplace` repository under `modules/<id>/buma.json`. Keep at least ten distinct bilingual builders and ten activities per official pack. The reviewed HTML/CSS/JS generators live in `studio/shared/makers/`. Register their kinds in `shared/maker-kinds.js`, then use `node scripts/build-maker-gallery.mjs` in Studio to update previews. `client/ModuleBuilder.jsx` opens the project chat with an unsent draft. `data/buma-builder.json` contains starter suggestions, excluded from the public browser source. Test both editions with the host renderer. Review dashboard code under `studio/client/modules/<workspace>/`, merge labels into both dictionaries and sync the reviewed source and labels with the corresponding marketplace directory. Keep ten independent website templates per pack in `studio/shared/makers/<workspace>/websites/`. The module ID and workspace registered in `shared/maker-kinds.js` select a reviewed local catalogue via `shared/module-websites.js`. Run `node scripts/build-maker-gallery.mjs --websites` in Studio. Mirror each catalogue in Marketplace `websites.json`, the source under `makers/extra/websites/` and the Malay previews in `gallery/`. Keep the original schema 1 activity list in `buma.json` compatible with older installations. Run the Marketplace checker with `STUDIO_PATH` set to this checkout. Only the JSON manifest is fetched at runtime. Do not load remote scripts. Preserve the saved state envelope and revision check across concurrent saves.

## Build and verify

The public GitHub source is assembled with `python3 scripts/public-release.py --output BuatanMalaysia-AI-GitHub.zip`. Review new distributable files before adding their paths to `scripts/public-files.txt`. Keep machine-specific hosting identifiers, operator configuration, actual databases and workspace documents local. Build the portable Studio after changing `install.sh`, `install.cmd`, `install.ps1` or the application. The Windows and POSIX entry points run against the Compose file beside the installer.

The official update channel is `haxhim/BuatanMalaysia-AI`. The GitHub workflow builds a versioned `release.json` and publishes `BuatanMalaysia-AI.zip`. The local host verifier is `studio/scripts/studio-updates.mjs`. The stable launcher in `studio/scripts/studio-launcher.mjs` checks the new runtime and rolls back a failed activation. Keep host authorization in `server/system-settings.js` and the data volume outside the selected runtime directory. Run `node tests/docker-update-smoke.mjs` from `studio/` after rebuilding the portable ZIP to exercise an actual upgrade and rollback.

Run these commands from `studio/` after `npm ci` with Node.js 24. The Docker test requires a running Docker Engine with Compose.

```sh
npm test
npm run build:local
npm run test:browser
npm run test:worker
npm run package:portable
npm run test:portable
npm run test:docker
```

Browser tests use Chrome and Playwright's Firefox and WebKit. The Docker test deploys five working starters in both languages, installs their independent app ZIPs and checks persistent records across container replacement. It also rotates a preset password and verifies that an operator can stop the isolated Studio container, restart it and recover the same app URL and login. Test resources use temporary directories and unique Compose projects. Packaging writes `../BuatanMalaysia-AI.zip`. Rebuild the root Docker image after regenerating that archive. [Verification details](studio/docs/VERIFICATION.md)
