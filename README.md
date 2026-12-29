<p align="center">
  <img src="studio/public/brand/mascot-3d.png" width="192" height="192" alt="The BuatanMalaysia AI robot waving">
</p>

<h1 align="center">Buma AI Studio · Buatan Malaysia AI</h1>

Build websites and apps in Malay or English. Buma AI Studio runs on your computer and keeps your projects and local deployments there. Buma Platform handles account sign-in. Pair a phone when you want to use the same workspace on a second screen.

## Install on your computer

Download **Buma AI Studio** from [the official releases](https://github.com/haxhim/BuatanMalaysia-AI/releases/latest). The desktop files appear after the release checks pass. Choose a file that matches your computer.

| Computer | File | Installation |
| --- | --- | --- |
| Windows 10 or 11, x64 | `Buma-Studio-windows-x64.exe` | Run the installer and open Buma AI Studio from Start. |
| Mac with Apple silicon, macOS 13+ | `Buma-Studio-mac-arm64.dmg` | Open the disk image and drag Buma AI Studio to Applications. |
| Mac with Intel, macOS 13+ | `Buma-Studio-mac-x64.dmg` | Use the Intel image and drag the app to Applications. |
| Linux x86-64 | `Buma-Studio-linux-x86_64.AppImage` | Allow the AppImage to run as a program and open it on a compatible distribution with FUSE. |

Check the SHA-256 file in the release. These desktop builds lack a verified Windows publisher and Apple notarization. Your system may block them. See [desktop platform support](https://github.com/electron/electron#platform-support).

1. Install and open Studio. The app starts its own runtime and SQLite database. You can leave Docker off. Git, Node.js and a separate server are unnecessary on the user's computer.
2. Select **Sign in** to open Buma Platform in your browser. Check the matching reference and approve **Continue to Studio**. You can also start as a guest. Create a project and open Preview. Your work is saved under **Studio → Show workspace folder**. Use the same operating system account next time.
3. To host online with a supported plan, generate a single-use code in **Buma Platform → Deployment**. Choose **Deploy → Online** in Studio, select Serverless or dedicated Docker, choose a Haxlabs subdomain and confirm the saved revision. Check the status in Platform. See the [hosting guide](studio/hosting/README.md) for shared Serverless storage and private PostgreSQL per Docker app.
4. To leave locally published projects running, choose **Turn off Studio only** in system settings and leave the desktop app running. Quitting the app stops its local services. For independent hosting, export a project or automation and run its Docker package on the deployment host.

### Open Studio on your phone

Select **Phone** in the desktop toolbar. Sharing stays off until you choose a connection.

- **Pair via Tailscale** works across networks. Sign in to the same tailnet on both devices. The computer needs the Tailscale CLI and [HTTPS Serve](https://tailscale.com/docs/reference/tailscale-cli/serve). Studio uses a temporary private route on port 16483.
- **Pair over Wi-Fi** works on the same trusted private IPv4 network. Select the computer's network and allow private network access if prompted. Studio creates a temporary HTTPS certificate. If the phone shows a warning, compare its SHA-256 fingerprint with the one on the computer before continuing. Use Tailscale if you cannot verify it.

Scan the single-use QR within two minutes. Sign in with the same Studio account to see its projects. Guest sessions are separate. Keep the computer awake and Studio open. **Disconnect** revokes the pairing immediately. Access also ends when Studio quits or after eight hours. Pairing does not grant desktop-only access to chat plan sign-in, local MCP commands or host controls.

### Moving from an older workspace

The desktop app creates a separate workspace and leaves earlier data volumes untouched. For individual projects, use the old Studio's project ZIP export and import it from Templates. Project exports omit live customer records and credentials.

To preserve a full workspace, first make a private backup of the stopped old host's data directory. For a legacy container this was `/app/data`. Keep the original volume. Open **Studio → Show workspace folder**, then quit the new app completely. Keep a separate copy of the new folder before restoring anything. Restore the old `studio.sqlite` with its matching journal or WAL if present, `provider-encryption.key`, `chatgpt-host-id` and `business-baileys` in an empty workspace folder. Retain any original `STUDIO_SECRET` in the workspace's private `.env`. Leave old runtime files and updates behind. Reopen Studio and sign in. Guest browser sessions do not transfer. Keep backups until you have checked your accounts, projects and data.

### Building from source

Contributors need Node.js 24 and npm. Run `npm run setup` at the repository root, then `npm start` to open the desktop app or `npm run build` to package the current platform. See [verification](studio/docs/VERIFICATION.md).

## Use your ChatGPT subscription

Open **AI connections** in the desktop app. Choose **Continue with ChatGPT**, sign in on OpenAI’s page and allow Studio to use your plan. Studio selects an available model automatically. You can change it under **Choose model**. This links AI usage to your personal workspace. Your Studio login stays separate.

When you send an instruction, Studio shares the project source, recent project conversation for this connection, attachments and instruction with OpenAI. Eligible requests, including **Test model**, use your ChatGPT allowance or credits. You can [manage usage and limits](https://chatgpt.com/settings/usage). Studio never retries a failed plan request with a paid API key. Select **Sign out of ChatGPT** to end the session or **Remove** to forget the account locally.

This option uses OpenAI’s [open-source sign-in flow](https://developers.openai.com/siwc/token-sharing-open-source) on the computer running Studio. Classroom assignments keep their institution’s connection. For a paid or remotely hosted integration, [contact OpenAI](https://openai.com/form/sign-in-with-chatgpt-interest/) before enabling plan usage.

## Use MCP tools in project chat

In a personal workspace on the Studio device, open **AI connections → Open MCP tools** or choose **MCP** beside the project prompt. Select **Buma local tools** to try it without credentials. Choose a tool, review its inputs and run it. From a project, **Attach to chat** adds the result as a removable text attachment. The model sees that text when you send the prompt. Project edits still need review.

A tool may read or change data on its server. Use a trusted [MCP server](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http). Enter its public HTTPS endpoint or a loopback URL with an explicit port above 1023. Keep tokens out of the URL. The optional bearer token is held in memory. Idle sessions close after ten minutes. OAuth sign-in and automatic model-initiated calls are unavailable.

For command-based tools, the host operator can create `mcp.json` in **Studio → Show workspace folder** and restart Studio. The executable and its arguments must exist inside that environment. A local personal session can use these tools, so register only commands and credentials appropriate for everyone who can use the device.

```json
{
  "mcpServers": {
    "stock": { "command": "node", "args": ["/opt/tools/stock.mjs"], "env": ["MCP_STOCK_READ_TOKEN"] },
    "reports": { "url": "https://example.com/mcp", "bearerEnv": "MCP_REPORTS_TOKEN" }
  }
}
```

Use `MCP_` names for tokens in the workspace’s private `.env`. Keep local secrets, configuration and databases out of version control.

## Add a module in Studio

Open **Resources → Integrations** (**Sumber → Integrasi**), select **Buma Business** and choose **Add module → Install module**. [Buma Marketplace](https://github.com/haxhim/Buma-Marketplace/tree/main/modules) now lists Business as the only official pack. It opens directly on its dashboard with 27 tools. Existing saved projects, published apps and local records remain on their original host.

### Buma Business tools

Start on **Dashboard → Overview**. Pick a month to compare paid sales after returns with expenses. Use the daily or weekly chart and select a sales channel to see its share. Open **Awaiting payment** to follow up on unpaid orders. **Try kuih shop demo** keeps example transactions separate from your records. The overview uses your Business ledger. Cashier records stay in the published POS.

Select **Add product** to save a name, MYR price and description. There is no fixed product count. Products use their own storage outside the ledger, subject to available host space. Studio migrates existing entries on upgrade. Marketing studio, Poster Generator, WhatsApp AI, the calendar and linked POS counters share the catalogue.

Use **Knowledge base** for customer-facing answers about opening hours, delivery, returns and ordering. Keep private information out of product descriptions and answers. Relevant entries can be included in requests to the selected AI.

[View the dashboard](studio/docs/screenshots/buma-business.png) · [Dark mode](studio/docs/screenshots/buma-business-dark.png) · [Mobile preview](studio/docs/screenshots/buma-business-mobile.png)

- **Marketing studio** saves product projects separately from the sales ledger. Choose a product, ask a market question and search [PriceCatcher](https://data.gov.my/data-catalogue/lookup_item) and Wikipedia. The search matches item names locally against the public catalogue and submits only the query to Wikipedia in English and Malay. Check the excerpts, ask AI to draft product details and review the result. Listings describe the product. Demand in Malaysia still needs testing.
- **Marketing studio → Meta Ads → A–Z guide** asks for a goal, audience, location and budget. Follow the 11 steps offline or ask the connected AI about the current step. Review the settings in [Meta Ads Manager](https://adsmanager.facebook.com/) before publishing there. The guide and chat do not publish or spend ad money. Sales page, Copywriting and Social planner remain available.
- **Content calendar → Plan with AI** creates a week or month of daily tasks, captions and suggested Malaysia times. Answer the brief and optionally let AI ask up to three follow-up questions. Review, edit or skip days before saving as drafts. A week ends at the selected month boundary. Publishing is manual.
- **Poster Generator** offers a manual editor, a ChatGPT design brief and direct image generation with a compatible API. The selected plan can suggest copy, palette and typography. [ChatGPT plan connections do not support image generation](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations). Copy the prompt to ChatGPT and import the downloaded picture, or explicitly choose an image-capable API. Studio sends the prompt to the selected provider when you request an image. Charges may apply. OpenAI and compatible services must return inline raster data via `/images/generations`. OpenRouter uses multimodal chat completions. Download the image or add editable text and export a PNG.
- **POS** publishes a counter with a separate cashier login. Anyone who can register at that counter may see the shared names and prices. Keep its URL private. New counters refresh those fields from Overview and check prices on checkout. Cashiers keep separate private items and cash sales. Print receipts through the browser. Existing counters and standalone exports keep their own inventory. Create a new linked counter for the shared catalogue. [View the counter](studio/docs/screenshots/buma-pos.png)

### Find a Business tool

Open **Buma Business → Dashboard → Overview**. Search the directory or use the grid button to switch tools from anywhere on the dashboard. Each installation keeps separate, versioned records. Refresh to load submissions or changes made in another tab.

| Department | Try this workflow |
| --- | --- |
| Leadership | Read the daily CEO briefing, compare marketing channels, review staffing and estimate cash runway. Dictate a question or play a briefing in a supported browser. Review the figures before sending a question to the selected AI. |
| Sales & marketing | Save a lead form and enable sharing. The visitor must be able to reach the Studio address. Turn sharing off and save to revoke the link. Review consent before outreach. Import contacts, track deals, organise creative assets and compare ad results against the budget. |
| People & HR | Hire a candidate, record attendance and leave, prepare a payslip and track claims. Enter verified statutory amounts before finalising a payslip. Recording requires consent. Live transcription requires browser support and an installed on-device speech model. |
| Finance & accounts | Choose **Invoices & quotes → New invoice → Fill from a won deal**. Record payments, check supplier bills, reconcile CSV or TSV statements and open the source entries behind reports. Verify receipt suggestions before posting. Keep original documents separately. |

Follow-up rules start in review mode. With a delivery adapter configured, save a rule and explicitly enable **Automatic delivery** to hand off new, opted-in events when due. The host checks for work while Studio is running. Existing events are skipped. The grant ends when you change the rule, pause or restart Studio, sign out, lose the session or encounter a delivery failure. Refresh the dashboard to see handoffs. Campaigns save the selected audience and recheck permission before a handoff. The receipt inbox supports manual entry and local text parsing. Sending text or a reduced photo preview to AI requires separate confirmation. Photos need a compatible API model. The ChatGPT plan path uses text. Reports, payslips and recorded payments are working records. Studio does not transfer money, calculate statutory rates or file returns.

### Configure optional Business services

Open **Telegram receipts → Host setup** for the installation ID. Set `BUSINESS_INTEGRATION_ID` on the host and add only the relevant settings below. Use the private `.env` in **Studio → Show workspace folder** and restart Studio after editing it. Each connector checks the signed-in local owner's installation. Keep credentials out of forms, prompts and exported projects.

- **Telegram** uses `BUSINESS_TELEGRAM_BOT_TOKEN` and `BUSINESS_TELEGRAM_CHAT_ID`. Use a dedicated bot with [pending updates](https://core.telegram.org/bots/api#getupdates) and no webhook. Fetching shows text and captions from the configured chat. Reviewing a supported photo retrieves it from Telegram. Studio does not acknowledge updates or reply through this bot.
- **LHDN e-Invoice** uses `BUSINESS_MYINVOIS_CLIENT_ID` and `BUSINESS_MYINVOIS_CLIENT_SECRET` for a [MyInvois sandbox](https://sdk.myinvois.hasil.gov.my/faq/) taxpayer. Use test details for [domestic MYR invoice 1.0](https://sdk.myinvois.hasil.gov.my/documents/invoice-v1-0/). Check the submitted document status separately. If confirmation is lost, check the sandbox before attempting another submission.
- **Sales handoffs** use your own HTTPS adapter at `BUSINESS_DELIVERY_URL` with a bearer token in `BUSINESS_DELIVERY_TOKEN`. The adapter receives a JSON POST with an `Idempotency-Key`. For `message.send` it receives the channel, one opted-in destination (`to`), personalised message and optional email subject. For `ad.draft` it receives a paused ad brief with copy, audience and MYR budget in sen. Require `paused: true` and keep the draft paused. Return HTTP 2xx with `{"accepted":true}` only after acceptance. Reuse the same outcome for duplicate keys. An unconfirmed handoff stays reserved to prevent accidental retries. The adapter is responsible for channel-specific delivery and status.

### Connect a WhatsApp inbox

Open **Dashboard → WhatsApp AI** locally, even in a guest workspace. Choose **Show QR code**, then **Linked devices → Link a device** on your phone. Scan only your own screen. [Baileys](https://baileys.wiki/docs/intro) is an unofficial client. Using it can put a WhatsApp account at risk. No Meta credentials or public webhook are needed for this option. [View the inbox](studio/docs/screenshots/buma-whatsapp.png)

- Studio keeps the pairing and shop profile encrypted on the host. It receives new direct texts while connected, keeps the last 200 in memory, and skips group conversations and history. Reconnect after restarting Studio. Use **Unlink device** and check Linked devices on your phone before leaving a shared computer. Leaving a guest workspace, disabling the module or removing it clears the local pairing.
- **Auto AI reply** starts off. Choose a default AI, connect one inbox and enable the switch locally. New direct messages, the saved profile, relevant products and shop answers go to that AI. It can send replies without review, even after you leave the dashboard. Plan usage or provider charges may apply. A failed ChatGPT request never switches to an API key.
- Keep Studio running with the authorizing session valid and WhatsApp connected. Pausing or restarting Studio ends automation. Re-enable after a restart, a connection change or session expiry. Customers can send **ADMIN** or **STOP** to pause AI replies for their chat, then **START** to resume. Check conversations marked for a human and reply manually. Do not retry an uncertain delivery without checking WhatsApp. Explain how customer messages are processed and obtain any required consent.

**Optional Meta Cloud API**

1. Sign in to your personal local workspace and choose **Meta Cloud API** in WhatsApp AI.
2. Choose **Connect WhatsApp Business**. Enter a Meta WhatsApp Business phone number ID, app secret and access token with messaging permission. Create the inbox and copy the one-time verification token.
3. Route only the exact callback path shown by Studio through a public HTTPS endpoint with a valid certificate. Keep other Studio routes private. Preserve the raw body, query parameters and signature header. In your Meta app configure [webhooks](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/) for the WhatsApp Business account, verify the URL and subscribe to the `messages` field. The device and the HTTPS forwarder must remain online.
4. Use the same Auto AI reply switch or type and confirm individual replies. The integration uses the [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/text-messages) and limits replies to the [24-hour customer service window](https://business.whatsapp.com/policy). Meta acceptance is separate from delivery. Studio stores up to 200 text messages locally. Use WhatsApp for attachments. Removing the inbox or module deletes the local inbox and credentials. Disabling the module pauses new deliveries.

### Start from a website

Open **Templates → Module templates** to try the ten Business websites on desktop and mobile, including a local coffee shop and a tailoring service.

- **Use template** opens the project form with the name and goal filled in. **Create project** also lists websites by module. The project gets its own HTML, CSS, JavaScript and editing guides.
- **Save to My templates** stores a personal copy you can reuse or export as a ZIP. Copied projects and saved templates keep their original language after switching the interface or removing the module. The previews use temporary sample data. Creating a copy makes no AI request.

### Work with projects

Choose **Buma AI** in AI connections to use a Buma key with `https://platform.buma-ai.com/v1`. Load your available models or enter an enabled model ID such as `bm-balanced`. Other configured providers also work. The provider receives the project source, message, attachments and relevant conversation history when you send. Include only information you intend to share. Business can copy a visible summary into a draft on request. Dashboard records are never automatically attached.

Choose **Add from GitHub or file** for a public repository or a local `buma.json`. Review the source and contents before installation. Only validated module data is imported. Studio supplies the interactive tools and never executes code downloaded from a module repository. Once installed, the dashboard and project templates work without GitHub. Use **Installed** to disable a module without losing its data. Removing a module deletes its dashboard and progress, while projects and published apps remain independent.

## Automate a workflow

Open **Buma Automation** in Studio. Select **Templates** to search 80 ready-made workflows in English and Malay. Choose **No AI needed** to work locally, or use **Build with AI** to design a workflow with your linked provider. Test with sample data before activating a schedule or watching a live project. The [Automation guide](studio/docs/AUTOMATION.md) explains triggers, inbox results and background AI permissions.

To keep a workflow running with your laptop off, select **Docker** on its canvas. Extract the ZIP on your VPS and run `docker compose up -d --build --wait` there. The package includes a standalone runner and an optional Ansible playbook. Schedules can stay private. New orders and enquiries in this separate deployment require an authenticated event sender. Read the deployment instructions in the ZIP before connecting a public hostname or an AI provider.

## Work with code

Open **Code** in a project. Quick open, project search and **Check code** also work without a model. Search works on the current draft, including unsaved edits. Check code sends that draft to your Studio host for static analysis of HTML, JavaScript, JSON, CSS and local references. Choose an issue to jump to the source or **Draft a fix request** to prepare a message you can edit before sending.

| Shortcut | Action |
| --- | --- |
| Ctrl or ⌘ + P | Open a source file by name or path |
| Ctrl or ⌘ + Shift + F | Search across project files, then use the arrow keys and Enter |
| Ctrl or ⌘ + K | Describe an edit to a selection, or an insertion at the cursor |
| Alt or Option + `\` | Request an AI completion at the cursor |
| Tab or Esc | Accept the visible suggestion at the cursor or discard it |

In **Developer** mode, choose **Plan** to outline a change, **Review code** to look for defects, or **Agent** to work across files. Plan and Review are read-only for the assistant. **Use this plan** creates an editable instruction. Inline edits and completions are requested explicitly. Like sending an instruction, they save the draft first and share project context with the selected provider. A tool-using request can involve several model calls and may incur provider charges.

Use **Inspect file changes** to compare lines and check the selected files together. Uncheck files to exclude them, then choose **Apply selected**. Check for missing dependencies before accepting a subset. **Apply changes** in chat accepts the entire proposal. Until the next save, **Undo AI changes** restores the source immediately before the last accepted edit. It works across reloads. Database records and published apps keep their own state. Exercise the change in Preview before you deploy.

## License

Copyright © 2026 Hex. [MIT License](LICENSE) · [Third-party notices](studio/public/notices.txt)
