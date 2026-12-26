# BuatanMalaysia AI verification

Verified on 6 December 2026 with Node.js 24. Chrome, Firefox and WebKit exercised the browser workflows on macOS. The Docker suite ran the Studio and ten independently exported applications in Linux containers and verified their local URLs and data after restart.

| Check | Result |
| --- | --- |
| Public distribution | A clean checkout installed its locked npm dependencies and built its Worker without machine-specific hosting files. The public-file manifest, nested packages and starter SQLite records were audited. The images in the public guides were checked locally for personal data. |
| Terminal installation | The POSIX launcher was tested on macOS and in Ubuntu with simulated clean-system package managers. A live Docker installation printed the assigned URL, stopped via `off` and resumed its existing records via `start`. PowerShell tests exercise WinGet, WSL, status handling, operator consent and reopening a stopped installation. |
| Host power button | The visible control worked with zero deployed apps. The local power test cancels once, confirms once without an operator grant, checks the port closes and reopens the saved project after restart. The hosted control stays disabled. |
| GitHub updates | Tests used an isolated release feed and real Docker processes. A host operator installed the next version. A wrong digest was rejected. A subsequent candidate failed after changing SQLite. The previous app and its saved records returned at the same URL. Recreating the container retained the installed version and the guest session. |
| Browser workflows | Chrome, Firefox and WebKit exercised the template catalog, database editor, preset password rotation, SaaS roles, document editing, account settings, project creation, language switching, mobile navigation and AI changes. The loading robot was visible during a queued request, respected reduced motion and disappeared after completion. |
| Backend | SQLite tests cover project ownership, sessions and credential revocation, application roles, versioned data edits, paid access and expiry, durable project/template exchange, AI provider connections and host controls. |
| AI-authored project databases | A deterministic provider proposed attendance and assignment pages plus `database/schema.json`. Chrome, Firefox and WebKit exercised the review, approval, preview and live portal. An independent test retrieved a previously omitted file from the current project and denied a file belonging to a different guest. Private enquiry contents were absent from the provider payload. |
| Custom database tables | The Database panel displayed the seven supported field types, access rules and row versions. Worker/D1 and standalone Docker persisted attendance and enforced application roles. A schema change that would invalidate stored rows was rejected. A fresh exported installation kept the schema and began with an empty attendance register. |
| Live preview pencil | On hover the pencil opened an editor on the active page. The preview retained its dimensions and an unfinished form kept its value when the editor closed. Tests covered inline Enter and Escape, image replacement behind an overlay, a CSS background, section drag, Undo, Save, publication and binary ZIP export. A 390 × 844 touch emulation also exercised long press, normal scrolling and dragging across a section taller than the viewport. |
| Templates | Both languages offer six choices. Membership has nine editable pages, corporate nine, sales one, e-commerce ten, SaaS seven and blank one. Twenty gallery previews show the five designed applications in both languages on desktop and mobile. |
| Studio logo | The supplied navy and white wordmarks follow the studio theme. Compact navigation uses the matching BM symbol. The browser tab and portable package use artwork from the same supplied logo. |
| Membership and shop | Separate browser checks in both languages on Chrome, Firefox and WebKit exercised member registration, sign-in, protected content, profile changes, logout, product details, cart quantities, sign-in at checkout, cash-on-delivery ordering, history, page reload and mobile layout. |
| Corporate and sales | Both languages exercised the service planner, newsroom search, mobile navigation, anchored sales sections, edition selection, quantities, initials and reservation references. Three RM52 notebooks with RM8 personalization per copy produced one RM180 reservation in the owner inbox. A published corporate site saved a real browser enquiry to the owner’s live database. |
| Deploy | A stable link serves a saved revision. A draft edit stays in preview until publishing. Republishing preserves member data. Unpublishing returns HTTP 404. The public bundle omits private seed JSON, SQL and agent notes. |
| Exported host | The Studio and independent app ZIPs were extracted and started with their bundled dependencies. A price edited in the Studio was read directly from both the downloaded SQLite database and the database inside the exported ZIP. The independently exported store provisioned a new SQLite database, registered a customer, placed an order and exposed the recorded purchase to the host owner. |
| Worker/D1 | All SQL migrations were applied in local workerd. Checks covered permissions, confidential keys, request billing, file approval and the persistent application runtime. |
| AI providers | OpenAI Responses, Anthropic Messages and OpenAI-compatible requests for DeepSeek, OpenRouter, Groq and Mistral were exercised with isolated provider fixtures. They returned text and file proposals through the normal SDKs. OpenRouter rejected an invalid key at its authenticated key endpoint. All six official endpoints responded to credential-free HTTPS checks. A DeepSeek V4 protocol test replayed a length-limited completion with 23,925 input and 4,096 output tokens, verified its usage and error, then approved compact edits from one user-triggered retry. Chrome, Firefox and WebKit also verified the failure, retry, review and updated preview. |
| CHIP | The isolated merchant fixture received server-priced MYR purchases for membership, SaaS, sales and e-commerce. Tests cover a retry and overlapping checkout, matching merchant brand, reference, currency and amount, verified receipts, expired passes and paid revision history. |
| Local Docker | Ten English and Malay deployments returned usable local URLs, and all ten exported apps started independently. After container replacement, the URLs, logged-in member, reading data and customer order persisted. Host controls deactivated apps across two test workspaces. Shutdown exited with status zero and the local port closed. Starting the same container restored its original URL and the selected app’s login. |
| Template exchange | The downloadable Malay starters were imported and their editable source verified. Additional tests exercised static sites, image and font bytes, immutable snapshots, concurrent guest quotas and isolation between owners. A standalone membership installation kept existing customers and bookmarks when upgraded from the previous schema. |
| Project database | Preview and live records were tested separately. Owner-side password edits took effect on the deployed app and revoked old sessions. The SaaS admin account could read activity counts. Its ordinary user could edit their own documents. |
| Template sign-in | Independent app ZIPs started with a clean seed and generated distinct sign-in presets. Tests recovered and rotated the right credentials on both Studio and standalone installations. |

## Verify local ChatGPT plan usage

Run `node --test tests/chatgpt.test.mjs` and, after a local build, `npm run test:browser -- chatgpt.spec.mjs`. The test server simulates OpenAI authentication with signed test identities and a local model catalog. It checks the redirect, consent, encrypted storage, account isolation, refresh rotation, usage limits, interrupted streams, project reads, review, approval and sign-out without spending a subscription. The portable and Docker smoke tests start and cancel the local sign-in flow. The Worker test verifies that hosted clients cannot start it.

An optional live check requires an eligible account and consumes plan usage. From **AI connections** at the printed `http://127.0.0.1` address, choose **Continue with ChatGPT**, authorize plan usage on OpenAI’s page and check the selected model. Send one short instruction in an empty personal project and compare the selected connection with [ChatGPT settings](https://chatgpt.com/settings/usage). Open an API provider dialog and verify it has no ChatGPT sign-in panel. Sign out and verify Studio requires a new sign-in for that account.
## Verify coding actions

On Node 24 run `npm test`, `npm run build:local`, `npm run test:browser -- tests/browser/editor.spec.mjs` and `npm run test:worker`. The browser fixture uses a loopback model. Start with a project containing two identical words. Find the second one, request an inline edit and inspect the highlighted lines before applying it. Reload and undo. Test a plan, apply only one file from a proposal and check a broken link without saving it. Request a completion and try both Escape and Tab. Verify that regular typing sends no model request.

The SQLite tests exercise two unrelated owners, read-only Plan and Review, a simulated tool sequence, Unicode and CRLF positions, selected paths, stale revisions and checkpoint restoration. The Worker test applies migrations to D1 and verifies that undo leaves the published revision unchanged. These tests verify workflow behavior. Real model quality, costs and availability depend on the chosen provider.

## Verify the module marketplace

Run `node --test tests/module-websites.test.mjs` and `npm run test:browser -- module-websites.spec.mjs` after a local build. Verify all 40 website templates in both languages through the Studio host, then try a gallery preview, save a personal copy, change the language and create a project. Check that unrelated or disabled modules cannot supply a website. After removing an active module, open an earlier project and create another from its saved copy.

Run `node --test tests/integrations.test.mjs tests/module-project.test.mjs tests/makers.test.mjs tests/module-builders.test.mjs` and the browser scenarios under `tests/browser/integrations.spec.mjs` and `tests/browser/module-activities.spec.mjs` after a local build. The offline browser tests intercept the official directory and exercise the real local file picker, manifest review, installation, saving, template preview, project creation and removal.

For an end-to-end check with network access, open **Resources → Integrations** in a fresh Studio profile. Verify all four [official modules](https://github.com/haxhim/Buma-Marketplace/tree/main/modules), install each and confirm four sidebar entries. In each module inspect ten AI projects, ten activities and ten websites. Open a project, edit the starter message and verify no request reaches the provider before Send. Test a reviewed code change and a question in advisory mode. In Activities, check ten more templates, try an activity and mark it complete. Reload and verify progress. Check both languages. Create a project with deployment selected, open the published URL and try the activity in a fresh browser. Disable the module and verify the project still opens. Re-enable it and check its saved dashboard data. Verify a different user cannot see that data.

## Design references

The corporate team's research considered how visitors find services and corporate news on PETRONAS. The member portal and shop drew on how membership and product pages organize private benefits, material details and editorial photography. The working templates use fictitious brands, original artwork and their own descriptions. [PETRONAS](https://www.petronas.com/) · [Soho House membership](https://www.sohohouse.com/en-us/membership) · [Royal Selangor](https://www.royalselangor.com/my/) · [Field Notes](https://fieldnotesbrand.com/products/original-kraft)

Project guidance follows the convention of an AGENTS.md beside editable sources. Docker uses named volumes for database persistence. [AGENTS.md](https://agents.md/) · [Docker volumes](https://docs.docker.com/engine/storage/volumes/)

## Live credentials and hosting

The automated suites used isolated keys and provider fixtures. They did not send requests using the user's paid provider or merchant accounts. Use **Test model** on a personal AI connection. For CHIP, configure the merchant Brand ID and secret key and provide a public HTTPS address for payment callbacks. [CHIP Collect documentation](https://developer.chip-in.asia/api.html)

The current studio runs locally. Its Deploy action publishes apps on the server running the studio. To reach an app from outside that network, host the studio or an exported app at a public HTTPS address. The portable ZIP includes the self-hosted application.

## Screenshots

| Area | Screens |
| --- | --- |
| Catalog and deployment | [Catalog](screenshots/templates.png) · [Mobile BM](screenshots/templates-mobile-ms.png) · [Five Studio templates](screenshots/template-designs.jpg) · [Published revision](screenshots/deploy.png) |
| AI assistant | [Mini robot while processing a request](screenshots/ai-loading.gif) |
| Editing a page | [Hover pencil](screenshots/visual-pencil.png) · [Editing the Merlimau title](screenshots/visual-editor.png) · [Touch editing on a 390 px screen](screenshots/visual-editor-mobile.png) |
| AI connections | [English](screenshots/ai-connections.png) · [Bahasa Melayu](screenshots/ai-connections-malay.png) |
| Dashboard | [English](screenshots/dashboard.png) · [Bahasa Melayu](screenshots/dashboard-malay.png) · [Dark theme](screenshots/dark-dashboard.png) · [Mobile](screenshots/mobile-dashboard.png) |
| Buma Business | [Overview](screenshots/buma-business.png) · [Mobile](screenshots/buma-business-mobile.png) · [Dark theme](screenshots/buma-business-dark.png) · [WhatsApp](screenshots/buma-whatsapp.png) · [POS](screenshots/buma-pos.png) |
| Account | [Welcome](screenshots/welcome.png) · [Sign in](screenshots/sign-in.png) · [Onboarding](screenshots/onboarding.png) |
| Builder | [English](screenshots/builder.png) · [Bahasa Melayu](screenshots/builder-malay.png) · [Mobile preview](screenshots/mobile-builder.png) · [Code editor](screenshots/code.png) · [AI proposal](screenshots/file-proposal.png) |
| Classroom | [Lecturer roster](screenshots/classroom.png) · [Malay assignment form](screenshots/classroom-malay.png) · [Review](screenshots/submission-review.png) · [Feedback](screenshots/assignment-feedback.png) |
| Administration | [Institution provider](screenshots/admin-provider.png) |

## Reproduce

Run **npm test**, **npm run test:worker**, and **npm run build:local** followed by **npm run test:browser**. Run **npm run package:portable** and **npm run test:portable** for the packaged studio and independently runnable app. Run **npm run test:docker** against the current archive with Docker running. It prints temporary loopback URLs and removes the isolated test stacks on completion.
