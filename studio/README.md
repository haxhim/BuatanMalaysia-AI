# BuatanMalaysia AI

Build Locally. Innovate Globally.  
By HAX Venture

Buma AI Studio opens in a dedicated desktop application or a web browser, including on a paired phone. [Desktop downloads and phone access](../README.md#install-on-your-computer) One server provides authentication, project storage, AI requests, classrooms, submission snapshots, and feedback. Personal projects support guest access with an eligible ChatGPT plan or a provider API key. Students and lecturers use accounts for coursework.

Use **BM** for Bahasa Melayu or **EN** for English in the top bar. The first visit follows the browser language and subsequent visits use the saved choice. The interface, sample previews, starter projects, and AI language instructions support both languages. A new project uses the selected starter language. Saved source, feedback, and conversation history retain the author’s wording. The entry URLs also accept **?lang=ms** and **?lang=en**. [Panduan Bahasa Melayu](PANDUAN.md)

## Start in Docker on macOS, Windows or Linux

Open a terminal beside the root `compose.yaml`. Use `sh ./install.sh` on macOS or Linux or `.\install.cmd` on Windows. Open the URL printed by **BuatanMalaysia AI by Hex**. Run the same command with `off`, `start` or `status` to control the host. **Account settings → System settings → Turn off host and apps** opens the host-confirmation flow. [Download and installation guide](../README.md#install-on-your-computer)

Extract the portable Studio ZIP, open the directory containing `compose.yaml` and run `docker compose up --build -d --wait`. From a source checkout the same command runs at the repository root. `docker compose port studio 4173` reports the local address. The default host port is 4173. Set `STUDIO_PORT` in `.env` to change it. Docker publishes on loopback and stores Studio and application data in the `studio-state` volume. On a Docker Studio, the project creation form enables deployment by default and opens the local URL in the Deploy panel. [Local template catalog](http://127.0.0.1:4173/?lang=en#/templates)

## Start directly with Node

Install Node.js 24 LTS on the host. Run these commands from the folder containing this file.

~~~sh
npm ci
npm start
~~~

Open [BuatanMalaysia AI](http://127.0.0.1:4173). The start command builds the browser client and starts the server. It creates the SQLite database, applies pending migrations, and generates the local provider-encryption key. Stop the server with Ctrl+C. Run the same start command to reopen it with existing projects.

The initial dashboard opens a private guest workspace. Its three sample projects are editable. Saved guest templates transfer with your projects when you register or sign in. Signing up opens a personal workspace. Edited or newly created guest projects move into the account on registration or sign-in. Account recovery uses the single-use recovery code shown during registration. Save the replacement code after a reset.

## Use your ChatGPT plan locally

1. Open [AI connections](http://127.0.0.1:4173/?lang=en#/connections) at the port printed by Studio. Use the literal `http://127.0.0.1` address on the computer running Node or Docker. The feature is unavailable on proxied and hosted routes.
2. Choose **Continue with ChatGPT**. Sign in on OpenAI’s page and grant separate permission to use your plan. This connects your assistant to the current Studio workspace. It does not create a Studio login. Eligibility depends on your ChatGPT account, workspace and OpenAI’s rollout.
3. Studio automatically selects the first visible model for the account. **Choose model** changes it. **Test model** sends a short request using the plan. You can also connect from **Model and mode → AI connections** in a separate tab without losing the draft. Review file proposals before applying them.
4. Check **Using ChatGPT plan** near the message box and [manage usage](https://chatgpt.com/settings/usage). Eligible requests consume your plan allowance or credits. If permission is missing or you reach a limit, Studio stops. A different billing method requires you to choose another connection.
5. **Sign out of ChatGPT** ends the renewable session and keeps the account registration for later. **Remove** also forgets the registration locally. If revocation cannot be confirmed, disconnect Studio in ChatGPT settings.

Studio sends your instruction, project source, attachments and recent project conversation for this connection to OpenAI. It cannot read your ChatGPT conversations. OAuth credentials are encrypted in the local Studio database. Keep the data volume private. The stable host identifier is stored in `data/chatgpt-host-id`. No credentials go into project files, deployments or exports. Assignments use institutional AI. See [OpenAI’s open-source integration guide](https://developers.openai.com/siwc/token-sharing-open-source) and [partner access for paid or remotely hosted apps](https://openai.com/form/sign-in-with-chatgpt-interest/).

## Use a personal API key without signing in

1. Open **AI connections** and select OpenAI, DeepSeek, Anthropic (Claude), OpenRouter, Groq, Mistral AI or **Other OpenAI-compatible API**. [Open connections](http://127.0.0.1:4173/?lang=en#/connections)
2. Enter the API key issued by that provider. Choose **Load models**, select a chat model and **Save connection**. You can also enter a model ID manually. Developer mode needs a model that supports tool calls.
3. Select **Test model** to send a short billable message through the saved key. Open a project, enter an instruction, review any proposed file changes and select **Apply changes** to run them in the preview.
4. Add more providers on the same page. Use **Model and mode → AI connection** inside a project to switch or add a provider while keeping your draft. **Edit** rotates the key or changes the model. **Remove** deletes the saved connection.

Keys are encrypted on the host. The browser sends the key to this studio when you enter it. Only the backend contacts the provider. Sending an instruction shares the project source, attachments and recent conversation for that connection with the selected service. Personal calls are billed by the provider. Guest access lasts for the 14-day browser session. When creating an account or signing in, choose whether to move guest connections into that account. Institution assignments use the shared connection, approved models and allowance.

For a custom service, add its exact origin to **PROVIDER_ORIGINS** in the server’s **.env** and restart the server. Enter the full API base URL in the form. The six built-in providers work with their preset URLs.

Developer mode sends the saved project as context. For edits with the direct DeepSeek V4 API, Studio requests direct output with a 16,384-token ceiling and supports changing exact sections of existing files. A provider can report token usage even when generation stops before it produces a usable answer. Open the failed run details to see the reported count if available. **Retry instruction** starts one new request using the saved instruction and connection. **Apply changes** updates the preview after review. [DeepSeek thinking mode](https://api-docs.deepseek.com/guides/thinking_mode/)

## Enable AI for an institution

1. Create a regular account. In a second terminal on the server, run the command below with that account’s email.

   ~~~sh
   npm run admin:invite -- admin@example.org
   ~~~

2. Open the printed invitation in your signed-in browser and select **Accept invitation**. Administrator invitations expire after seven days and are bound to the email supplied.
3. Open **Administration → AI provider**. Select a provider preset or enter an approved custom base URL. Enter the API key and the model IDs your provider has enabled. **Save connection** stores the key encrypted on the server. **Test connection** reads the provider’s model list.
4. Set the default request allowance under **Institution settings**. **Users and roles** supports per-user overrides and access changes. **Usage reports** shows recorded requests and reported tokens.
5. Use **Invite user** to invite a lecturer. In Account settings the lecturer can create a classroom, invite students, and publish assignments. Share the links with their intended recipients. Students use the institution’s model list and allowance automatically after accepting.

The server supports Anthropic Messages, OpenAI Responses for modern OpenAI models, and Chat Completions for compatible models. OpenRouter key discovery checks its authenticated key endpoint before reading the model catalog. [OpenAI Responses](https://developers.openai.com/api/docs/guides/function-calling) · [Anthropic Messages](https://platform.claude.com/docs/en/api/messages/create) · [OpenRouter key verification](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-api-key) Developer mode uses function calling for its file proposals. Choose a model with tool support. Learning and Assessment provide text guidance. Every file proposal is reviewed before it can change the project. A failed request can be retried, and the user can stop generation. Local project creation, editing, previews, export, and classroom assessment work before provider setup.

The platform administrator can create separate institutions and invite their first administrators from **Institution settings**. Each institution manages its own roster, provider, models, and allowances. On a private hosted Site, the verified owner email configured in the server environment grants platform administration.

## Connect other computers

The default address is local to the host. To serve a classroom, run one shared instance with a persistent data directory and put it behind an HTTPS reverse proxy. Configure the proxy to forward requests to the studio, and set **PUBLIC_ORIGIN** to the HTTPS URL students will open. If the proxy runs on a different host, set **HOST** to its reachable interface address. For an isolated LAN trial, use **HOST=0.0.0.0** and open the host’s LAN address from each client. Use HTTPS for real student accounts and provider configuration.

Copy **.env.example** to **.env** to change settings. Restart the self-hosted server after changing the environment. Back up the SQLite database using SQLite’s online backup facility, or copy the data directory while the server is stopped. Preserve the encryption key with the backup.

| Setting | Purpose |
| --- | --- |
| HOST, PORT | Listening interface and port. Defaults are 127.0.0.1 and 4173. |
| PUBLIC_ORIGIN | Browser-facing origin behind a proxy. HTTPS enables Secure session cookies. |
| STUDIO_DATA_DIR | Database and local encryption-key directory. Defaults to data inside this project. |
| STUDIO_SECRET | Stable secret for AES-GCM provider-key encryption. The local server generates a key file when this value is empty. |
| PROVIDER_ORIGINS | Comma-separated additional origins for custom services. The six preset endpoints are included. An explicitly listed loopback service can use HTTP. |
| AI_API_KEY | Optional server-side provider key for the independent workspace. The administrator form also accepts a key. |
| AI_BASE_URL, AI_MODELS | Optional initial provider URL and comma-separated model IDs for a new local database. Use administration settings for an existing institution. |
| STUDIO_ADMIN_EMAIL | Verified hosted identity granted platform administration on the private Site. Self-hosted administrators use the invitation command. |

## Templates and deployment

Project page URLs omit the file extension. The home page opens at the app’s base URL and a source page such as `pages/login.html` opens at `pages/login`. Existing bookmarks redirect to the current address and keep their query parameters.

Updating Studio enables these routes for projects already hosted there. To update an older standalone Docker app, export the same project again, copy the new `_host/` into its installation folder and run `docker compose up --build -d --wait` there. Its existing source and database volume stay in place.

| Template | Pages and working features |
| --- | --- |
| Blank project | One editable entry page. Add HTML pages, scripts or styles in folders. |
| Membership portal | Ruang Reka has nine pages with registration, sign-in, profile, dashboard, a searchable member library, full guides and a personal reading shelf. Its 30-day CHIP pass unlocks the Pro workshop guides. |
| Corporate website | Arus Rantau has nine pages with services, a project planner, sustainability, a searchable newsroom, articles, careers and an enquiry inbox. |
| Sales landing page | Larik Fieldbook presents one complete offer with product photography, paper and binding specifications, edition selection, initials, quantity, FAQs, reservations and CHIP checkout at the server-verified price. |
| E-commerce store | Kedai Rona has ten pages covering the storefront, filterable catalog, product details, materials, cart, registration, sign-in, checkout, receipt and order history. The server calculates totals from the catalog in Malaysian sen. |
| System (SaaS) | Laras Studio has seven editable pages, private document editing, admin monitoring and Pro revision history. |

All six templates use ordinary HTML, CSS and JavaScript. The host provisions SQLite on the first start. Each app has its own data namespace. Every starter is available in English and Bahasa Melayu. Choose the language before creating the project. [Open the template catalog](http://127.0.0.1:4173/#/templates)

Choose **Deploy this project when created** to publish the starter on this server immediately, or use **Deploy → Deploy project** in the builder. Deployment snapshots the saved revision and provides a stable link under **/apps/**. Later edits appear at that link after **Deploy latest revision**. Preview uses a separate database namespace for testing. Republishing preserves accounts, orders and enquiries. Open **Deploy → Live data** to see customer activity. **Unpublish app** takes the app offline while retaining its data.

### Exchange complete templates

In **My projects → ⋯**, select **Save as template** to capture the latest saved revision in **Templates → My templates**. The saved copy keeps its source when the original project changes. Select **Export template** from either view to download a portable application. A colleague can import that ZIP into a different Studio and use it as a new, independent project. The import dialog also accepts a static site with `index.html` at the ZIP root or in one enclosing folder. It reports incompatible files before creating a template. The upload limit is 16 MiB. Local script, style, image, font, data and documentation paths are preserved. [My templates](http://127.0.0.1:4173/?lang=en#/templates/mine)

**Deploy → Download deployable app** includes the current editable `source/`, local media, licensed fonts, `Dockerfile`, `compose.yaml`, runtime, SQL schema, seed SQL and `database/starter.sqlite`. In the extracted folder, run `docker compose up --build -d --wait`, then `docker compose port app 4174`. Visit the returned address. Set `APP_PORT` in `.env` to run multiple apps on different ports. Subsequent builds with the same Compose project reuse its database volume. With Node.js 24, `npm start` runs the same host directly.

Read the project's localized `source/README.md` for its page map and `source/AGENTS.md` for recipes and database operations. **Deploy → Database & guide** opens those files in the editor and downloads the initial SQLite. Run `docker compose exec app npm run db:inspect` to check tables and seed counts, or `docker compose exec app npm run activity` for the live order and enquiry inbox. A shared template includes initial content and editable code. Customer accounts, orders, sessions, provider keys and merchant configuration stay on the original installation. **Export** in the code editor downloads just the source and assets.

### Project database and host controls

In the builder’s live preview, hover over text or an image and choose the pencil. Edit the selected text, replace the photo or section background, or drag the section into place. Apply your edit, save the draft and publish when ready. **Templates → My templates → Import template → Import Merlimau example** adds the editable Malay Quran-class example to your library. [Example source](examples/merlimau/index.html)

In **Developer** mode the assistant can propose a project database, pages and working forms together. Try “Add an attendance register by date and an assignments page managed by teachers.” The review lists the proposed tables, field types and access rules from `database/schema.json`. Approve the proposal, test the forms in Preview and deploy. The live database panel shows the published tables and records. The assistant receives the current project’s source, its file index and schema metadata. Existing customer records and provider credentials stay on the host.

Open **Database** in a project’s left navigation. Select the deployed database to edit live records. The preview uses its own database. The sign-in presets show the initial password once and let the owner rotate it. Changing a password invalidates the old login sessions. The SaaS starter generates separate admin and user accounts. A standalone installation uses its own account management command, `docker compose exec app npm run members -- presets`.

**Account settings → System settings** reports active deployments. Owners can stop or start their own deployments without changing their URL, data or published revision. **Turn off Studio only** suspends Studio until a local owner session or one-time operator code resumes it. The app runtime and verified WhatsApp callback stay online while the device and service run. At the local loopback address, any Studio session, including a guest session, can choose **Turn off host and apps** and confirm or cancel. Shutdown stops hosted apps and active AI requests for everyone. It preserves saved projects and deployment settings. Other connections need an unlocked host session to turn off Studio. For those sessions, updates and cross-workspace deactivation, choose **Unlock host controls** and enter a ten-minute single-use code from `docker compose exec studio npm run --silent system:code` or `npm run --silent system:code` on a direct Node installation. Use `docker compose start studio` or `npm start` to restart. Use **Start app** to restore an individually stopped deployment.

### CHIP Collect

Open the store’s **Deploy → CHIP payments**, enter your merchant Brand ID and secret key, and save. Cash on delivery is available as a separate option. CHIP checkout requires a deployed store and a browser-accessible URL. Configure a public HTTPS origin for CHIP’s payment callback. In an independently exported app, use **CHIP_BRAND_ID** and **CHIP_SECRET_KEY** in the host’s **.env**. Merchant and AI credentials stay on the host.

The server creates a CHIP Purchase with the order reference, MYR currency, quantities and unit prices from its saved catalog. It opens the checkout URL returned by CHIP. Callback and return requests trigger authenticated purchase lookup. The recorded purchase ID, brand, reference, currency and amount must match before the order can be marked paid. The owner can verify a purchase ID from the live order list if a checkout response was interrupted. [CHIP Collect API reference](https://developer.chip-in.asia/api.html)

Membership and System (SaaS) sell 30-day passes using a single payment per term. The sales landing page accepts guest CHIP payments alongside reservations. For existing membership and sales projects, **Deploy → CHIP payments → Open payment page** opens their hosted checkout. Only the host can verify a payment and activate access. [CHIP Collect purchases](https://docs.chip-in.asia/chip-collect/api-reference/purchases/create)

### Project structure and data

Use **index.html**, additional HTML pages under **pages/**, local scripts and styles in **assets/**, and private seed JSON under **data/**. Relative page links support deep links, browser Back and reload on the published site. The editor and AI assistant support nested paths. The host runs editable scripts in an isolated iframe. Requests to the database go through **window.StudioApp.request(action, payload)**.

| Operations | Purpose |
| --- | --- |
| session, signup, login, logout, profile | Manage the app’s own member accounts and session cookies. |
| system.overview | An application administrator can review user roles and workspace activity for the current app and stage. |
| billing.options, billing.checkout, billing.status | Read offers and access, start a CHIP purchase, or read the current buyer’s verified receipt. |
| members.content | Read the signed-in member library from **data/resources.json**. |
| shop.catalog, shop.options, cart.get, cart.set | Read **data/catalog.json**, payment options and the visitor’s persistent cart. |
| shop.checkout, shop.order, shop.orders, shop.pay | Place an order, open CHIP checkout or read the signed-in customer’s receipts. |
| content.list | Read a permitted collection from the saved or published revision, e.g. `services` or `editions`. The access rules are in `database/collections.json`. |
| enquiry | Deliver a contact or service request to the owner’s inbox. |
| sales.reserve | Calculate the quote from the edition seed in integer sen and save a reservation plus the owner’s enquiry in a single transaction. |
| records.list, records.save, records.remove | Store member-owned JSON records in a named collection. Send **collection**, **data** when saving, and **id** to update or remove a record. |

Use **window.StudioApp.navigate(relativeURL)** for navigation, **window.StudioApp.query** for page query parameters, and **window.StudioApp.checkout(checkoutUrl)** for a checkout returned by the server. Data files are excluded from the public browser bundle. Passwords are hashed on the server. The host supplies the database schema. Project files can use its documented data operations.

## Classroom assessment

A lecturer chooses a template or a saved project as the starter. Each student starts a separate assignment project. The server enforces the selected assistance policy and the submission deadline. Submission freezes the saved files and a summary of assignment AI request times, models, modes, and statuses. Instructors can view that snapshot and record feedback and a grade. Personal project files and private conversations stay with their owner.

## Runtime and verification

The browser UI extends the open-source Vinext/React foundation with CodeMirror 6, Lucide, and the Vercel AI SDK. The self-hosted server uses Node SQLite. The hosted Worker uses D1 and the platform sign-in boundary. Both runtimes use the same application and authorization code. Local accounts use salted PBKDF2 password hashes and revocable, HttpOnly sessions. Local and hosted installations have separate databases.

~~~sh
npm test
npm run test:worker
npm run build:local
npx playwright install firefox webkit
npm run test:browser
npm run package:portable
npm run test:portable
npm run test:docker
~~~

The browser suite uses an installed Chrome, plus Playwright Firefox and WebKit. To use Playwright’s bundled Chromium, install it and set **STUDIO_CHROMIUM_CHANNEL=chromium**. Tests start their own temporary database and deterministic provider contract fixture on loopback. Production code never selects that fixture.

[Verification and screenshots](docs/VERIFICATION.md) · [Third-party notices](public/notices.txt) · [Original artwork and prompts](public/art/ARTWORK.md)

## Business and module navigation

The official Buma Business pack opens directly on its 27-tool dashboard. Find its ten websites in Templates → Module templates. The [Business guide](../README.md#buma-business-tools) covers guided campaigns, Malaysian product research, POS accounts, posters and the local WhatsApp Business inbox. In Business, choose Overview → Add product to share a catalogue with the tools. New POS counters read prices directly from Studio. Local guests can link a phone through the optional Baileys QR flow. ChatGPT can design a poster. Direct image generation requires an image-capable API connection.
