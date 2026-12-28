# Changelog

All notable changes to the Flow Relay VS Code extension.

## 1.13.0 – 2026-12-28

### Added
- `Flow Relay: Sign In`: connect with your Flow Relay account from the browser instead of an API key. You choose what the extension may do (Read, Generate, Change) and it reaches every project you can open. It works in VS Code, VS Code Insiders, VSCodium, Cursor, Windsurf and the Antigravity IDE on the desktop. Elsewhere the API key stays the way in and the extension says why.
- `Flow Relay: Sign Out` ends the session on Flow Relay and removes it from the editor.
- Signed in, `Flow Relay: Choose Project` lists all your projects by workspace, My Work covers every project, and `Flow Relay: Show Portfolio` and `Flow Relay: Show Untracked Resources` work again.
- The Workspace view and the status bar tooltip say how you are connected: with your account or with the API key of a project.

### Changed
- The Command Palette, the menus and the views show only the commands your connection allows. With an API key the portfolio and the untracked resources are hidden, and a read-only connection hides the commands that generate or change something.
- One credential is active at a time: signing in replaces a stored API key and setting an API key signs you out, each after a confirmation.
- The walkthrough, the sidebar and the Ask panel lead with **Sign in** and keep the API key as the second way.
- When you are signed in, the MCP server offered to the editor uses the editor's own sign-in instead of a stored key.

### Security
- Tokens are kept in the editor's secret storage, renewed on their own and sent only to the Flow Relay server that issued them.
- `flowrelay.apiBaseUrl` is now read only from your own user settings and must use https (except for `localhost` and `127.0.0.1`), so a repository you open can no longer send your API key to another server.

## 1.12.0 – 2026-12-26

### Added
- The project of your API key is selected automatically and the extension tells you which one it is. `Flow Relay: Choose Project` no longer offers "No project" when the key reaches a single project.
- A key that is no longer supported or has expired shows a clear message with **Open API keys** and **Set API key** buttons, in notifications, the sidebar, the Ask panel and the editor chat.

### Changed
- API keys are scoped to one project. Create a key for your project in Settings > API keys on flowrelay.it: keys created before this change no longer work and must be replaced.
- When a key does not allow an action (another project, an account-wide view such as the portfolio or a read-only key), the extension shows the reason given by Flow Relay.
- The setup prompt, the walkthrough and the sidebar welcome messages explain that a key works on one project.

### Fixed
- A command stops after the error when the project cannot be loaded, instead of asking you to choose or create a project.

## 1.11.5 – 2026-12-22

### Fixed
- The sidebar shows the error and a "Try again" entry when Flow Relay cannot be reached at startup, instead of loading forever.
- Commands open faster: they reuse the project list loaded in the last five minutes and refresh only the views the command changed.
- Generations stop waiting when the job is cancelled, and a rate limit or a short network fault no longer loses a running one.
- Opening the same handoff or insight twice no longer writes its text twice into the same editor.
- Accented and other multi-byte characters are read correctly in long answers, and a connection that drops halfway reports an error instead of hanging.
- Changing `flowrelay.apiBaseUrl` takes effect at once, without reloading the window.
- What-if questions wait up to 70 seconds instead of 30.
- The Ask panel follows the project chosen from the command palette.

## 1.11.4 – 2026-12-14

### Added
- The package ships the SIL Open Font License text of the bundled Geist, Geist Mono and Rubik fonts next to the font files.

## 1.11.3 – 2026-11-30

### Changed
- The custom MCP server icon packaged with the extension is redrawn in the Flow Relay style – a server with the terracotta relay line that hands its context over – in its light and dark versions.

## 1.11.2 – 2026-11-30

### Changed
- The Marketplace and Open VSX pages show the listing on the Avorio ivory banner instead of the store's default gray.
- The filter and Ask panels hover the terracotta button to the same lighter shade as the web app in dark themes, and the Ask panel's tool status dot uses the brand success green.
- Bold text in Ask answers and the empty-state heading use weight 600, like the rest of Flow Relay.

### Fixed
- The Ask panel wordmark no longer puts a gap before the terracotta period.
- The walkthrough images now have an accurate description for screen readers.

## 1.11.1 – 2026-11-29

### Fixed
- Handoff and insight generation errors now surface specific setup and server causes (including missing teams, members or sources on organization projects) and replace generic fallbacks with actionable next steps.
- API error formatting now explains HTTP 402, 404 and 422 responses and replaces bare status words with clear guidance.

## 1.11.0 – 2026-11-25

### Added
- `Flow Relay: Get Started`: a walkthrough in the editor's Welcome page, led by Pip. Six steps take you from connecting your account to choosing a project, writing the first handoff, asking the project, picking up your work and connecting your AI assistant. Each step has its own button and is ticked off when you complete it.

### Changed
- The Workspace, My Work, Handoffs and Integrations views show a welcome message with a **Set API key** button and a link to the walkthrough while no API key is set, instead of a single tree row.

## 1.10.0 – 2026-11-23

### Added
- `@flowrelay` chat participant in editors that support chat participants. Text streams in as the answer is written and each search step shows as a progress line. Sources are a numbered list with a reference for each one that has a link. Follow-ups are offered under the answer and a chat session keeps one Flow Relay thread. `/quick`, `/search` and `/deep` pick the tier and cancelling the request stops the answer on the server.
- `Flow Relay: Open Ask Panel`: an Ask panel for editors without the chat participant API. It lists the threads of the active project and has a composer with an Auto, Quick, Search and Deep control. The answer streams as formatted text without raw HTML or images, source chips open the original item and a connect prompt opens the project page. `Ctrl+Enter` sends and `Esc` stops. The panel follows the Avorio and Sera themes. An approval request cannot be answered from the editor and the panel says where to approve it.
- `Flow Relay: Enable MCP Server` and `Flow Relay: Disable MCP Server`: offer the hosted Flow Relay MCP server to editors that support MCP server providers. The server authenticates with the API key in SecretStorage. Editors without that API get the URL to add by hand.
- The chat participant and the MCP provider are detected at runtime, so the extension still installs on editors based on VS Code 1.85.

### Changed
- `Ask Project` now asks the agentic Ask: it picks a tier (Auto, Quick, Search, Deep), searches the project, and writes the answer with a Sources section that lists the events it used. The question cap is 4000 characters.

## 1.9.3 – 2026-11-21

### Changed
- The `Ask Project` and `What-if` prompts no longer mention credits: Flow Relay is free to use while billing is off.

## 1.9.2 – 2026-11-21

### Changed
- The filter panel switches its mark, Pebblebot illustration and all 52 integration icons live when you change between light and dark editor themes, without reopening the tab.
- Aligned the filter panel with the Avorio and Sera design system: canonical Flow Relay wordmark with the terracotta period, semibold heading weight, 12px card and 10px search input corners, branded scrollbars and text selection, narrow split-pane layout, reduced-motion support and a relay icon on the primary button.
- Added keyboard shortcuts (`Esc` to clear search or cancel, `Ctrl+Enter` / `Cmd+Enter` to generate) and proper ARIA checkbox, radio and expanded states across every filter row.
- Clicking the "Set API key" prompt in the Handoffs, Integrations or My Work sidebar views now opens `Flow Relay: Set API Key` directly, matching the Workspace view, and every list item uses the middle dot (`·`) separator consistently.

## 1.9.1 – 2026-11-18

### Changed
- The filter panel reads better: notes, group titles, tags and empty lists use the darker secondary ink, and links and counters use a terracotta that keeps 4.5:1 contrast in both themes. Links are underlined, so they no longer rely on color alone.
- Errors read the same way everywhere: Flow Relay's status and its message, then what to check – the API key (with the "Flow Relay: Set API Key" command) on a 401, the wait on a 429, a retry on a server error. No more "API error 500" or a raw HTML page in "Invalid JSON response"; a timeout and an unreachable server each name the `flowrelay.apiBaseUrl` setting.

## 1.9.0 – 2026-11-17

### Changed
- The extension speaks the same language as the Flow Relay app, which replaced its personal and business switch with workspaces. The **Workspace** panel (was Workspace Context) shows the workspaces your key reaches – your personal projects and each organization – then the selected project, its workspace and your role. The "business mode" and "account type" labels are gone.
- `Flow Relay: Choose Project` (was Select Project Context) groups your projects under a heading per workspace, personal first and then each organization, and searches by project id too.
- The status bar tooltip names the project and its workspace. Messages that asked for a "project context" now ask you to choose a project.
- The filter panel follows the app's design: groups are told apart by their background instead of borders, a source's filters open on an inset tray, the secondary button is a soft pill and high contrast themes keep an outline. Sources are listed in the same order as in the app for every source, not only the first fifteen.
- Pebblebot, the mascot the app uses for setup and MCP, replaces the old pixel robot in the filter panel, and the Workspace panel header shows the Flow Relay mark.

## 1.8.1 – 2026-10-19

### Changed
- New Flow Relay mark on the Marketplace icon, the activity bar and the filter panel header. The panel header and its editor tab follow the editor theme with a light and a dark version of the mark.

## 1.8.0 – 2026-10-06

### Added
- `Flow Relay: Decide a Change Request` lists the change requests of the active project that wait for a decision and approves, rejects or withdraws the one you pick, with an optional note. A request needs a second person: you cannot approve or reject one you made, and only its author can withdraw it.
- `Flow Relay: Accept or Dismiss a Suggestion` lists the pending suggestions of the active project (status changes, new items, dependencies and evidence proposed from linked activity) and accepts or dismisses the one you pick.
- `Flow Relay: Add a Register Entry` adds a risk, assumption, issue, decision or dependency to the register of the active project, with probability and impact for a risk.
- `Flow Relay: Delete a Work Item` deletes an item and everything under it after a modal confirmation. A project manager can restore it from the change history.

## 1.7.0 – 2026-10-03

### Added
- `Flow Relay: Show Change Requests` lists the change requests of the active project – what was asked, who asked, who decided and what they said.
- `Flow Relay: Request a Change to an Item` asks for a change to an item (status, progress, duration or deadline) that a second person must approve. It files the request and changes nothing until someone else approves it. Business plan and above, organization projects.

## 1.6.0 – 2026-10-02

### Added
- `Flow Relay: Create Work Item from Selection` turns the selected text of the editor into an item of the active project. The first line is the suggested name and the file and line it came from are added to the description.
- `Flow Relay: Ask a What-if Question` tries a question such as "what if the payment integration takes three weeks longer?" on a copy of the active project's plan and lists the new finish dates, the items that move and what becomes critical. Costs 5 credits and changes nothing. Business plan and above.
- `Flow Relay: Add a Template to the Plan` picks a saved template and adds it to the active project, at the top level or under an item key. Project managers only.

## 1.5.0 – 2026-10-01

### Added
- `Flow Relay: Show Forecast` simulates the active project's plan thousands of times and lists the date by which half, four out of five and nineteen out of twenty of the runs are done, the chance of meeting the target, each milestone's plan date and likely date, and the items most often on the critical path. Pick the durations of the plan or how fast the team finishes as the basis. Business plan and above.

## 1.4.0 – 2026-09-30

### Added
- `Flow Relay: Show Portfolio` lists the projects of an organization you can open – progress, forecast finish, how late or ahead of the target it runs, next milestone, open risks and health (on track, at risk or off track, or set by hand by a project manager with its comment). It asks which organization when you belong to several. Business plan and above.

## 1.3.0 – 2026-09-29

### Added
- `Flow Relay: Generate Plan Review` writes a status report for the active project from the numbers of its plan (dates, variances, milestone slack, earned value, the open register) and the last 14 days of linked activity, and opens it as Markdown. It costs 5 credits and needs a role that can write in the project.
- `Flow Relay: Show Earned Value` lists the costs of the active project against its baseline – planned and actual cost, earned value, SPI, CPI and the estimate at completion – and copies the line you pick. Project managers only, on plans that include costs.
- `Flow Relay: Show Risk Register` lists the open risks, issues, decisions and dependencies of the active project with their score, due date and linked item.

## 1.2.0 – 2026-09-29

### Added
- The status bar shows the work item named by the checked-out branch (`fr-12-refund-flow`, `feature/FR-12`) with its status, updated when you switch branches. Clicking it opens `Flow Relay: Show Current Branch Work Item`, which changes the status or opens the item in Flow Relay.

### Changed
- The extension now activates once the editor has finished starting (`onStartupFinished`), so the branch entry appears without opening the Flow Relay sidebar first.

## 1.1.0 – 2026-09-28

### Added
- A My Work view in the Flow Relay sidebar lists the work items assigned to you across every accessible project, with status, finish date and project. Clicking an item opens it in Flow Relay.
- `Flow Relay: Start Work Item` creates and checks out a branch named after the item (`fr-12-refund-flow`) in the open Git repository, or copies the name when no repository is open, then moves a Backlog or To do item to In progress. Commits and pull requests on that branch are linked to the item as evidence.
- `Flow Relay: Change Work Item Status...` moves one of your items to another status, from the palette or from the item's context menu.
- `Flow Relay: Show My Work` opens the same list as a quick pick with the start, status and open actions.

## 1.0.30 – 2026-09-22

### Added
- Google Meet, Microsoft Teams meetings and Fathom join the filter vocabulary, so the handoff and insight filter panels list their meeting organizers alongside every other source. None of the three carries a branch or a priority filter. Icons ship for both themes.

## 1.0.29 – 2026-09-21

### Added
- Heroku, Prometheus Alertmanager and Pulumi Cloud join the filter vocabulary, so the handoff and insight filter panels list Heroku apps, Alertmanager receivers and Pulumi stacks alongside every other source. Alertmanager carries a severity priority filter; GitHub gains one too for its new Dependabot and code scanning alert events. Icons ship for both themes.

## 1.0.28 – 2026-09-11

### Changed
- Repository URL updated to the `flow-relay` GitHub organization (`github.com/flow-relay/flowrelay-vscode-extension`).

## 1.0.27 – 2026-09-09

### Added
- New Relic, Jira Service Management, PostHog, HubSpot and Salesforce join the filter vocabulary, so the handoff and insight filter panels list alert policies, service desks, PostHog projects, HubSpot pipelines and Salesforce accounts alongside every other source. Icons ship for both themes.

## 1.0.26 – 2026-09-06

### Added
- LaunchDarkly, HCP Terraform, SonarQube and Miro join the filter vocabulary, so the handoff and insight filter panels list flag projects, Terraform workspaces, Sonar projects and Miro boards alongside every other source. Icons ship for both themes.

## 1.0.25 – 2026-09-05

### Added
- Zoom, Grafana, Google Calendar and Google Drive join the filter vocabulary, so the handoff and insight filter panels list meeting organizers, alert folders, calendars and picked documents alongside every other source. Icons ship for both themes.

## 1.0.24 – 2026-09-02

### Added
- Fireflies joins the filter vocabulary, so the handoff and insight filter panels list meeting organizers alongside every other source. Icons ship for both themes.

## 1.0.23 – 2026-09-01

### Added
- Snyk joins the filter vocabulary, so the handoff and insight filter panels list its monitored projects and severities alongside every other source. Icons ship for both themes.

## 1.0.22 – 2026-09-01

### Added
- Intercom and Zendesk join the filter vocabulary, so the handoff and insight filter panels list their teams and groups alongside every other source. Icons ship for both themes.

## 1.0.21 – 2026-08-28

### Added
- ClickUp, monday.com and Shortcut join the filter vocabulary, so the handoff and insight filter panels list their spaces, boards and teams alongside every other source. Icons ship for both themes.

### Changed
- Integration icons are resolved by the kebab-case form of the source id (`incident-io.svg`, not `incident_io.svg`), matching the single path convention the rest of Flow Relay uses. The bundled files were renamed to match.

## 1.0.20 – 2026-08-28

### Added
- Netlify, Render, Railway and Cloudflare Pages join the filter vocabulary, so the handoff and insight filter panels list their sites, services and projects alongside every other source. Icons ship for both themes.

## 1.0.19 – 2026-08-06

### Fixed
- The sidebar icon is the mascot again. 1.0.17 cropped too tight: the window framed only the face plate, dropping the antenna and the head outline, so the icon read as an anonymous rounded square rather than the character. The crop is now the head plus antenna – 15x15 cells of the artwork instead of 10x10, centred on the head axis – which keeps the silhouette recognisable and still renders the single-cell eyes above one device pixel at the 16px tree size.

## 1.0.18 – 2026-08-06

### Fixed
- The filter panel no longer shows a cream band under the content when the editor runs a dark theme. The dark tokens are scoped to `body.vscode-dark`, but the background was also set on `html` – which sits outside `body` and therefore always resolved the light `:root` value. With `body` capped at viewport height, everything below the first screen painted the light canvas. The background now lives on `body` alone, so it propagates to the whole scrollable canvas with the theme's own value.

## 1.0.17 – 2026-08-06

### Fixed
- The mascot's eyes are visible again in the Workspace Context header. The artwork is a 24x29 grid of 40px cells and a tree icon renders at 16px, so a single-cell feature came out at 0.55 device pixels and disappeared into the antialiasing – the mouth survived because it is four cells wide. The sidebar now uses a face crop (`mascotte-icon.svg` / `mascotte-icon-dark-theme.svg`, a 10x10 window over the same artwork) which puts every feature back above one pixel. The full-body files are untouched and stay the brand asset.

## 1.0.16 – 2026-08-02

### Fixed
- The mascot now renders. The extension declared it through `contributes.icons`, which only accepts a built-in codicon id or an icon-font glyph – a path to an SVG is rejected by the manifest schema, so the icon was never registered and the status bar printed the raw `$(flowrelay-mascot)` placeholder.
- The mascot is drawn in the Flow Relay sidebar instead, on the header row of the Workspace Context view, where VS Code renders full-color SVG art. The status bar keeps text only: it can render monochrome codicons alone, and the mascot is multi-color pixel art.

### Changed
- The Workspace Context view opens on a `Flow Relay` row carrying the account type as its description, replacing the separate `Account: ...` row.

## 1.0.15 – 2026-08-02

### Added
- Explicit package license field (`AGPL-3.0-or-later`) and author metadata in `package.json`.
- Startup banner in the VS Code Output Channel logging version, copyright, and license on extension activation.
- `## License` section in `README.md` and `@license` headers across TypeScript source files.

## 1.0.14 – 2026-07-29

### Fixed
- Added a 30-second socket timeout to the extension's native Node HTTP client to prevent network hangs from freezing the extension host or sidebar panels.

## 1.0.13 – 2026-07-25

### Added
- `Flow Relay: Send Discord Message` can post the active project's latest release notes as a `.md` attachment.

### Fixed
- `Flow Relay: Generate Release Notes` now works: the command was contributed to the palette in 1.0.12 but never registered, so running it failed with "command not found". It asks for the output style and, when the project tracks code repositories, which repository to cover.

## 1.0.12 – 2026-07-24

### Added
- `Flow Relay: Generate Release Notes` command: turn the merged work of a project into release notes or a PR description, opened as a Markdown document. Costs 3 credits per run.
- `Flow Relay: Show Digests` command: browse the scheduled digests of the active project and open one as Markdown. Reading is free – digests are generated on the schedule set from the project page.
- `release_notes` joins the insight kinds returned by `Show Insights`.

## 1.0.11 – 2026-07-24

### Added
- `Flow Relay: Ask This Project` command: ask one question about the active project and read the answer as a Markdown document. Answers synchronously and cites the events it used. Costs 2 credits per question.

## 1.0.10 – 2026-07-22

### Added
- `incident_io` joins the source vocabulary (`SOURCES`, `SOURCE_NAMES`, `SOURCE_PROJECT_LABEL`): incident.io public incident events appear in the filter panel with incident types as the resource dimension and severities as priorities.

## 1.0.9 – 2026-07-20

### Added
- `vercel` joins the source vocabulary (`SOURCES`, `SOURCE_NAMES`, `SOURCE_PROJECT_LABEL`): Vercel deployment results appear in the filter panel with projects as the resource dimension.

## 1.0.8 – 2026-07-16

### Added
- `circleci` joins the source vocabulary (`SOURCES`, `SOURCE_NAMES`, `SOURCE_PROJECT_LABEL`): CircleCI workflow results appear in the filter panel with projects as the resource dimension.

## 1.0.7 – 2026-07-15

### Added
- `buildkite` joins the source vocabulary (`SOURCES`, `SOURCE_NAMES`, `SOURCE_PROJECT_LABEL`): Buildkite build results appear in the filter panel with pipelines as the resource dimension.

## 1.0.6 – 2026-07-10

### Added
- `gmail` and `asana` complete the source vocabulary.


## 1.0.5 – 2026-07-08

### Fixed
- Added `pagerduty` to the source vocabulary (`SOURCES`, `SOURCE_NAMES`, `SOURCE_PROJECT_LABEL`). It was added to the platform but never reached the extension, so PagerDuty was missing from the filter panel and its resources rendered without a proper label.

### Fixed
- Workspace sidebar labeled the no-project state as "Personal stream (no project)"; the personal stream is retired, so it now reads "Scope: No project selected".

## 1.0.4 – 2026-07-04

### Added
- `Flow Relay: Show Events` command – lists recent context events for the active project in a quick pick, with full detail view on selection. Closes the parity gap with the MCP server's `list_events` tool.

## 1.0.3 – 2026-07-03

### Added
- Figma region awareness in the filter panel. When the active project's processing region is not Global, Figma appears greyed out with an inline note explaining that Figma visual context requires the Global region (and who can change it). Selecting Figma on Global projects attaches rendered frame previews plus the indexed design scene to the generation, at a flat 1-credit surcharge.

## 1.0.2 – 2026-07-03

### Changed
- `showHandoffDocument` / `showInsightDocument` open the server-rendered `markdown` (canonical serializer, byte-identical to the dashboard copy button) with a local minimal fallback for pre-markdown servers.

## 1.0.1 – 2026-06-29

### Added
- **Send Discord Message** can now post a Flow Relay artifact directly: pick a channel, then choose to type a message or send the latest handoff, correlation, onboarding, or architecture insight for the active project. The artifact is rendered to the same Markdown as the dashboard copy button and delivered as a `.md` file attachment.

## 1.0.0 – 2026-06-28

### Changed
- Reworked the handoff/insight filter panel into a faithful, branded port of the Flow Relay web UI. Sources and per-source filters (resources, branches, event types, priorities) are now **selected from real options** fetched from `GET /api/v1/handoffs/filters` – no manual typing, so no typos or forgotten values. Branch selection is single-choice (radio) with the default branch flagged, matching the web app.
- Full-page panel layout that fills the editor tab, with a sticky action bar.
- Bundled the correct brand fonts (Geist Sans for body, Geist Mono for resource/branch labels, Rubik for the "Flow Relay" wordmark – 500 / 300 weights) and refreshed the mascot to the current design. Avorio (light) + Sera (dark) theming follows the editor theme.

## 0.9.0 – 2026-06-28

### Added
- First version of the visual filter panel for handoff and insight generation, plus per-source filter support end to end.

### Changed
- "Generate Handoff from Source..." renamed to "Generate Handoff with Filters...".
- Handoff and insight generation poll asynchronous jobs to completion.

### Fixed
- Removed a banned unicode arrow from a sidebar message.
- Removed the dead inline-handoff response path.
