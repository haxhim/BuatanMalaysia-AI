# Buma Automation · Docker preset

This folder runs one reviewed workflow. Open `workflow.json` and check all text before sharing or starting it. This snapshot includes prompts and template text. It omits Studio accounts, keys, database bindings, input samples and run history. Export again and rebuild to deploy edits. Run one instance per data volume.

## Start on your computer or VPS

Install a current Docker Engine and Compose v2 or later. Extract the ZIP into a dedicated folder. In that folder run

```sh
docker compose up -d --build --wait
docker compose exec automation node runner.mjs status
docker compose exec automation node runner.mjs run "Quote for catering"
docker compose exec automation node runner.mjs history
```

For an order, pass a numeric RM amount like `650`. For an enquiry, pass a message. For a schedule, `run` triggers one immediate test. The normal timer starts automatically after its configured interval. Do not leave both Studio and the exported timer enabled unless you want two separate runs. AI steps require explicit setup below.

For a VPS, copy this folder to a server you administer and run the same commands there over SSH. Enable Docker at boot on that server. You can close your laptop after the server starts. Only the machine running this folder must stay on. Default access is local to the host on 127.0.0.1 port 4197. Set `BUMA_PORT` in the host's `.env` to change the published port. Use a different folder, Compose project and port for each workflow.

Without Docker, install Node 24 and run `node runner.mjs check`, then `node runner.mjs`. In a second terminal use `node runner.mjs status`, `node runner.mjs run "Hello"` and `node runner.mjs history`. Protect the local `.buma-state` directory.

## Receive live events over HTTPS

A public URL is optional. Schedules work without one. On your VPS, point a hostname to the server and allow inbound TCP ports 80 and 443. Put `BUMA_DOMAIN=hooks.example.com` with your real hostname in a private `.env` beside the Compose file. Start the HTTPS gateway.

```sh
docker compose -f compose.yaml -f compose.live.yaml up -d --build --wait
docker compose exec automation node runner.mjs token
```

Keep the generated token on trusted servers. Configure the event sender to POST JSON to `https://hooks.example.com/hook` with `Authorization: Bearer <token>`, `Content-Type: application/json` and a unique `Idempotency-Key` per event. Use up to 96 letters, digits, hyphens or underscores. Retry a delivery with the same key within 24 hours. Never put the token in public website code or a URL. Replace it with `docker compose exec automation node runner.mjs rotate-token` if needed.

| Canvas trigger | JSON body |
| --- | --- |
| Manual input | `{"input":"Quote for catering"}` |
| New enquiry | `{"name":"Aina","topic":"Pickup","message":"Can I collect on Friday?"}` |
| New order | `{"name":"Aina","total":"650.00"}` |
| Schedule | `{}` for an extra immediate run |

Connect an event sender explicitly. The standalone runner does not poll your laptop or read a Studio project remotely. Successful requests return an ID and status. The last 50 results are private to this deployment. View them with `history`. Limit requests to 30 runs per minute and one active run. A busy response can be retried. Missed timer intervals coalesce into one run when the host returns.

## Optional AI

On the destination, create a private `provider.json` for an OpenAI-compatible chat completions API. Supply `endpoint` (full HTTPS URL including `/chat/completions`), `model` and `apiKey`. Give only the container user (UID 1000 on standard Linux Docker) and the operator read access. Keep this file out of version control. A ChatGPT subscription or Studio login is never copied. Review the prompt and provider costs before approval. Each AI step sends its expanded prompt to that endpoint.

```sh
docker compose -f compose.yaml -f compose.ai.yaml up -d --build --wait
docker compose exec automation node runner.mjs approve-ai
```

For an HTTPS deployment include both `-f compose.live.yaml` and `-f compose.ai.yaml` after `-f compose.yaml`. Use the same files on subsequent updates. Compose mounts the key as a read-only secret. For Node without Docker, set `BUMA_AI_FILE` to the absolute path of the private file for both the server and the approval command. Recreate the container when rotating credentials. Approval applies to the current workflow and provider and survives host restarts. Review and reapprove after a change. Use `revoke-ai` to withdraw it. The runner counts requests before sending and enforces 12 calls per minute and 120 per rolling day. An AI run that fails pauses the runner. Check the provider and limits before resuming.

## Manage or redeploy

Use `docker compose exec automation node runner.mjs pause` or `resume` to control runs. The restart policy keeps the service running after a reboot unless deliberately stopped. Use `docker compose stop` to stop the container. Running the same Compose command with `--build` updates the service and preserves the named volume. Keep the same directory and project name. Back up the volume with the service stopped. It contains the token, preferences, run results and recent event IDs. Do not remove the volume during an update.

For repeatable deployment from an Ansible controller, define SSH hosts in the `buma` inventory group. Each host needs Docker Compose and a deployment user with Docker access. Run `ansible-playbook -i inventory.ini deploy.yml` or pass `-e buma_domain=hooks.example.com` for a single public server. The playbook copies only the allowlisted package files, restores the selected services and leaves provider credentials on the host. It deploys without AI by default. If the server already has a private provider.json in the target directory, add `-e buma_ai=true` on each deployment and approve AI from the host. Use `buma_name` and `buma_port` for separate deployments.

## Panduan ringkas

Ekstrak ZIP dan jalankan `docker compose up -d --build --wait` pada komputer atau VPS. Untuk operasi sepanjang masa, jalankan arahan itu pada VPS. Komputer riba boleh ditutup selepas VPS bermula. Gunakan `docker compose exec automation node runner.mjs history` untuk menyemak hasil. Jadual berjalan secara automatik. Sambungkan pesanan dan pertanyaan melalui webhook HTTPS dengan token peribadi. Untuk langkah AI, tetapkan fail kelayakan API pada pelayan dan luluskan penggunaan AI. Semak teks dalam aliran kerja sebelum berkongsi ZIP.
