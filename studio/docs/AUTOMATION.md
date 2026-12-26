# Buma Automation

## Try a workflow

1. Open **Buma Automation** in the Studio sidebar. Choose **Templates** and filter by category or AI usage. The library has 80 workflows in English and Malay. Four examples come with the canvas. Opening the library loads the other 76 in the selected language.
2. Choose **No AI needed** to see 55 local workflows. Try a sales total with the sample input `1, 2, 3`. Select **Run**, then **Run now**. Check the output of RM 6.00 under **Runs**. Workflows with a final inbox step also put their results in **Inbox**.
3. Select a step to edit its settings. Drag a new step onto the canvas or select it from the list. Drag an output to the next step's input to connect them. Conditions have separate Yes and No paths.
4. To build a custom workflow, choose **Build with AI** and describe the trigger and desired result. Review the proposed steps and select **Use draft** to keep editing. Designing a workflow and running the 25 AI presets use your linked provider and may consume credits. Check the input before sending it.
5. For a repeating schedule or new live orders and enquiries, check the interval or choose the relevant project. Select **Activate** and confirm. The local Studio host must stay running. Background AI requires a separate grant for your selected API connection. A linked ChatGPT plan is available for interactive design and manual runs only.

Inbox items and drafts stay inside Studio. These templates do not send messages to customers or post to third-party services.

## Standalone Docker preset

Select **Docker** on the canvas. The two setup views explain how to start the same portable ZIP on a computer or VPS. Export includes the current graph, even before saving, and never starts it. Review free text and prompts before copying the ZIP. On an always-on VPS, extract the package into a dedicated folder and run `docker compose up -d --build --wait` there. Inspect results with `docker compose exec automation node runner.mjs history`. The host must stay online. Studio and the originating computer can close.

This is a snapshot. Re-export and rebuild in the same folder to deploy changes. The runner keeps its token, schedule and results in its own named volume. Avoid enabling the same schedule in both Studio and the runner. The standalone runner expects order and enquiry events over an authenticated POST to `/hook`. Set up the sender explicitly. The ZIP guide includes the input schemas, deduplication, optional HTTPS proxy, approval for an OpenAI-compatible API, Ansible inventory and recovery commands. Approval on the standalone host persists across restarts for that exact workflow and provider. Local Studio session grants are never exported.

## API

Studio stores workflows separately from project source and exported templates. Every route below requires the current Studio identity. Use the existing JSON request helper and send the revision that was reviewed. Reload on a conflict.

| Route under /api | Input and result |
| --- | --- |
| GET automation | Owner's workflows, 50 most recent runs and an `automatic` flag for this host and request |
| POST automation | Send `{name,nodes,edges}` to create a disabled workflow. Returns the saved workflow and HTTP 201. |
| PATCH automation/{id} | Send the graph and `revision`. Returns a new revision with the trigger paused. |
| DELETE automation/{id} | Send `{revision}` to delete the workflow and its run history. |
| POST automation/{id}/toggle | Send `{revision,enabled}` and include the AI binding when enabling a workflow with AI. Returns the updated workflow. |
| POST automation/{id}/run | Send `{revision,input}` and include the AI binding for AI steps. Returns a run with its steps. A sample can test an event trigger before a project is selected. |
| POST automation/design | Send `{prompt,workflow?,connectionId,connectionRevision}`. Returns a proposed graph for review. No save, activation or execution occurs. |
| POST automation/docker | Send `{workflow}`. Returns a private ZIP with the validated graph and a fixed runner. Project bindings are cleared. |

## Graph and data

The shared validator accepts a name of 1–80 characters and at most 20 nodes with unique simple IDs, bounded x and y coordinates, a type and a config object. Exactly one trigger starts the graph. A step has one incoming edge and each port has at most one outgoing edge. Use `next` for most nodes, `yes` and `no` for conditions. An open branch ends the run. Drafts may have disconnected steps. Run and activation require a connected graph with at least one action.

| Type | Config and effect |
| --- | --- |
| manual | Empty config. Use Run now with up to 4000 characters. |
| schedule | Integer `minutes` from 5 through 10080. The first interval starts at activation. Input is an ISO UTC timestamp. |
| enquiry | `projectId` selects an owned project outside assignments. New live enquiries provide message, name and topic. |
| order | `projectId` selects an owned project outside assignments. A new live shop order provides name and the order total in RM with two decimals. An order is recorded on creation, regardless of settlement. |
| format | `template` sets the current text. |
| transform | Apply one of the 20 built-in operations to the preceding text. |
| condition | `operator` accepts contains, equals, not_empty or greater. Use `value` for comparisons. Text matching ignores case and surrounding whitespace. Greater uses numbers. |
| ai | `prompt` goes to the selected model after substitution. Only the returned text moves to the next step. |
| inbox | `title` labels the current result in Studio and ends the branch. |

Text fields support literal, single-pass substitution of `{{input}}`, `{{text}}`, `{{date}}`, `{{name}}`, `{{topic}}` and `{{total}}`. Missing values become empty strings. Templates and prompts accept 4000 characters, titles 120. Expanded step text is capped at 8000 characters. Step results may contain customer information. Show them only to their owner and render them as plain text. Deleting a workflow removes its history. There is no external messaging action, arbitrary HTTP node or code evaluator.

## Local transforms

Use a single `transform` action with a config such as `{"operation":"sum"}`. Each operation takes the previous step's text and returns a string. It works without an AI binding, external service or additional package. A later AI step can use the resulting text if explicitly configured.

| Operation | Result |
| --- | --- |
| `trim`, `uppercase`, `lowercase`, `slug` | Trim each line and outer whitespace, change letter case, or make a lowercase hyphenated slug. |
| `unique`, `sort`, `bullets`, `numbered` | Trim each line and ignore empty lines. Keep the first occurrence of each exact line, sort by text, or prefix each line with a bullet or its number. |
| `lines`, `words` | Count nonempty lines or whitespace-separated words. |
| `emails`, `urls` | Extract common email addresses or HTTP and HTTPS links in input order, one per line. The runner never opens links or sends messages. |
| `sum`, `average`, `min`, `max` | Combine decimal numbers separated by commas or newlines. Missing, malformed or non-finite values fail the step. Commas separate values, so omit thousands separators in the input. |
| `myr` | Format one number with two decimal places, for example `RM 10.00`. |
| `json`, `keys` | Pretty-print valid JSON with two spaces per level, or list an object's own keys one per line. |
| `field` | Supply `{"operation":"field","value":"items.0.price"}` to read an existing field or array element. Strings pass through as text. Other values use compact JSON. |

A field path can contain up to 200 characters and 32 dotted segments. Each segment accepts letters, digits, underscores, dollar signs and hyphens. Inherited properties, prototype traversal and executable expressions are unavailable. Invalid JSON, nesting beyond 32 levels, missing fields and results longer than 8000 characters fail the step. The run history identifies the failed step. A failed automatic run pauses that workflow.

## Scheduling and consent

The local Node host checks due workflows every five seconds while Studio is running. A browser tab can close. The hosted Worker supports design and Run now. Activation requires a local request. Studio pause suspends polling. Non-AI schedules resume after restart and coalesce missed intervals into one run. Event triggers use a creation time and row watermark captured at activation. Polls read only live rows after that watermark. Enabling again skips the disabled period.

The scheduler claims one run per workflow and advances its cursor in the same SQLite batch before inference. A crash can interrupt a claimed run. Studio marks stale running rows as failed after three minutes on the next history check or execution. It does not replay claimed events. Review the result before using Run now. A failed automatic AI run pauses its trigger.

An AI binding contains the preferred personal `connectionId` and `connectionRevision`. The server checks owner, institution access, session, preference, model and revision before inference. ChatGPT plan calls use the existing local adapter for interactive requests only. Automatic AI requires explicit activation with an API connection. The grant is in memory and expires on session loss, Studio pause or restart. Changing the connection invalidates the grant. New AI designs cannot select a project. Editing a design preserves an existing reviewed project for the same trigger type.

Each owner can create up to 40 workflows. Rates are 30 manual and 30 automatic runs per minute, 6 designs per minute, 12 total AI calls per minute and 120 automatic AI calls per 24-hour window. Each run has a two-minute deadline. The host processes up to five new events per workflow per scan. Use the shop database for permanent order storage.

## Verify

After a local build run `node --test tests/automation-docker.test.mjs` and `node tests/docker-automation-smoke.mjs`. The latter starts two temporary containers on loopback, checks HTTPS against Caddy's local public root certificate and verifies token rotation, event deduplication and volume persistence.

Run `npm run build:local` followed by `npm run test:browser -- tests/browser/automation.spec.mjs`. The browser tests cover drag and drop, branching, activation, AI draft review, the preset library and a Malay mobile workflow.

Run `node --test tests/automation.test.mjs tests/system-host.test.mjs` in Studio. The tests use temporary databases, mock providers and an isolated loopback host. The host test creates a live enquiry, waits without a browser, then verifies the saved result after shutdown. Apply the generated migration to a local D1 fixture as part of Worker verification.
