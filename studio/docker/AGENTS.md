# BuatanMalaysia AI · portable Studio

This folder runs the complete bilingual Studio. Its browser client and server are prebuilt. To modify a user's app, use the Studio code editor or edit `source/` in that app's exported ZIP. Each built-in starter ships its own localized README and AGENTS.md with its exact features, paths, SQL collections and test steps.

## Operate this installation

Use `sh ./install.sh` on macOS or Linux or `.\install.cmd` on Windows. The same launcher accepts `off`, `start`, `status`, `restart` and `logs`. **Account settings → System settings** contains the host power button and version updates from `haxhim/BuatanMalaysia-AI`. The persistent data volume stores the active release and the application database. [Official releases](https://github.com/haxhim/BuatanMalaysia-AI/releases)

- Run `docker compose up --build -d --wait` beside `compose.yaml`. `docker compose port studio 4173` reports the local binding. `STUDIO_PORT` in `.env` sets the host port. Direct Node.js 24 installations use `npm start`.
- `scripts/local-server.mjs` serves the compiled interface in `local-dist/` and the project, template, provider and deployment APIs. `drizzle/` contains ordered SQL migrations. The SQLite store and the encryption key live in `data/`, backed by `studio-state` in Docker.
- `local-dist/app-kit.zip` supplies the trusted standalone host and clean starter databases. Use **Deploy → Database & guide** inside a project to inspect its editable guide, seeds and initial SQLite. Use **Deploy → Live data** to check real incoming records for that project.
- Choose **My projects → ⋯ → Save as template** to capture a saved revision. **Export template** downloads the full reusable app. Import it in **Templates → My templates**, create a project, and check its normal user flow at the published URL. Published revisions use the same data volume on redeploy.
- The project database icon in the left Studio navigation selects Preview or the live deployment. A project with sign-in offers its generated account there. For an independently running ZIP, `docker compose exec app npm run members -- presets` lists available slots. Use `preset` (or `preset --slot admin` / `preset --slot user`), once, to reveal the local generated password. Use `rotate-preset` to generate a new one. `members -- help` lists commands to add, edit and remove users. Use the installation’s existing Compose project name and volume when upgrading.
- For a separately exported app, `docker compose port app 4174` shows its address. `docker compose exec app npm run db:inspect` lists tables and seed counts. `docker compose exec app npm run activity` reads its own current customer activity. Keep provider and CHIP credentials in their host configuration.

## Panduan ringkas untuk ejen

In the Studio, **Database** in project navigation opens the selected project's live or preview tables. A role or password edit takes effect in that project's application. Use **Account settings → System settings** for the current workspace's deployments. At the local loopback address any Studio session can select **Turn off Studio** and confirm directly. Remote shutdown, updates and cross-workspace deactivation require the operator to unlock host controls with a ten-minute code from `docker compose exec studio npm run --silent system:code`. `docker compose start studio` restarts the same container and volume.

Mulakan dengan README dan AGENTS.md di dalam projek pengguna. Fail tersebut memetakan halaman kepada fungsi dan jadual sebenar. Kerja reka bentuk dibuat dalam sumber projek. Semak perubahan melalui pratonton, deploy dan buka URL yang dipaparkan. Uji semula selepas muat semula. Untuk berkongsi projek, eksport melalui **Projek saya → ⋯ → Eksport templat**, import di ruang kerja lain dan semak aliran yang sama. Simpan salinan volume apabila membuat sandaran data langsung. [Panduan pemasangan](README.md) · [Ujian](docs/VERIFICATION.md)
