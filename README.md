# Flow Relay VS Code Extension

Flow Relay for VS Code brings async handoff generation, project context and multi-tenant AI insights directly into your editor (VS Code, Cursor and the Antigravity IDE). The Antigravity App and CLI connect through the Flow Relay MCP server instead.

- Extension id: flowrelay.flowrelay
- Current version: 1.13.0

## Key Features

- **Getting started walkthrough (`Flow Relay: Get Started`)**: a guided walkthrough in the editor's Welcome page, led by Pip, the Flow Relay drone. Six steps – sign in to your account, choose the project, write the first handoff, ask the project, pick up your work and connect your AI assistant – each with its own button, ticked off as you complete it. The sidebar views show a **Sign in** button with the same guide until you connect.
- **Sign in with your account (`Flow Relay: Sign In`)**: your browser opens, you choose what the extension may do (Read, Generate, Change) and every project you can open is available in the editor. The session renews on its own and `Flow Relay: Sign Out` ends it. An API key of one project still works for those who prefer it.
- **Only the commands you can use**: the Command Palette, the menus and the views follow the permissions of your connection. A read-only connection hides the commands that generate or change something.
- **My Work sidebar panel**: the work items assigned to you, across all your projects when you are signed in and in one project with an API key, with status, finish date and project. Start an item from the inline play button (creates a branch named after the item, such as `fr-12-refund-flow`, and moves the item to In progress) or change its status from the context menu. Commits and pull requests on that branch link to the item automatically.
- **Current branch in the status bar**: when the checked-out branch names an item key (`fr-12-refund-flow`, `feature/FR-12`), the status bar shows that item and its status; click it to change the status or open the item in Flow Relay. The extension starts with the editor so the status bar entry is there without opening the sidebar first.
- **Workspace sidebar panel**: how you are connected (your account or the API key of a project), the selected project, its workspace (personal or organization) and your role in it.
- **Project-scoped workflows**: handoffs, insights and questions run on the selected project (personal or organization) and the extension polls the job until it is done.
- **Project picker (`Flow Relay: Choose Project`)**: signed in, pick any project you can open, grouped by workspace. An API key belongs to one project and the extension selects that project on its own: to work on another one, sign in or set the key of that project.
- **Visual filter panel**: generate handoffs and insights from all connected sources or via a branded filter panel mirroring the web UI. Select real resources (repos, spaces, boards, channels, sites), branches, event types and priorities without manual typing.
- **52 Supported Integrations**:
  - *Code & VCS*: GitHub, GitLab, Bitbucket, Azure DevOps (with branch filtering)
  - *CI/CD & Deployments*: Buildkite, CircleCI, Vercel, Netlify, Render, Railway, Cloudflare Pages, Heroku
  - *Issue Trackers*: Linear, Jira, ClickUp, monday.com, Shortcut, Asana
  - *Observability & Alerting*: Sentry, Datadog, PagerDuty, incident.io, Grafana, Prometheus Alertmanager, New Relic
  - *Product Analytics*: PostHog
  - *Security & Code Quality*: Snyk, SonarQube
  - *Feature Flags & Infra*: LaunchDarkly, HCP Terraform, Pulumi Cloud
  - *Meetings & Whiteboards*: Fireflies, Zoom, Google Meet, Microsoft Teams meetings, Fathom, Google Calendar, Miro
  - *Customer Support*: Intercom, Zendesk, Jira Service Management
  - *CRM*: HubSpot, Salesforce
  - *Communication & Email*: Slack, Discord, Microsoft Teams, Microsoft Outlook, Gmail
  - *Docs & Design*: Notion, Confluence, Google Drive, Figma
- **Dual-theme integration icons**: crisp, theme-aware SVG icons for all 52 sources in both light and dark editor themes.
- **Figma visual context**: selecting Figma in the filter panel attaches rendered frame previews plus the indexed design scene (layout, texts, prototype flows) Greys out with an inline explanation when project region is not Global.
- **Ask This Project (`Flow Relay: Ask This Project`)**: ask the project a question and get an answer grounded in its activity, with a Sources section that lists the events it used. Pick a tier (Auto, Quick, Search, Deep) and continue a conversation with the thread id.
- **`@flowrelay` in the editor chat**: in editors that have a chat (VS Code and forks that support chat participants) type `@flowrelay` followed by a question. The answer streams in with a progress line for each search step and a numbered Sources list. Every source with a link also appears as a reference and the chat keeps one Flow Relay thread per conversation. Use `/quick`, `/search` or `/deep` to pick how deep the answer goes. Follow-up suggestions appear under the answer.
- **Ask panel (`Flow Relay: Open Ask Panel`)**: a panel for editors without a chat participant API (Cursor, Antigravity and Windsurf among them) with the same answers. It has a thread list for the active project (kept on this machine), a composer with an Auto, Quick, Search and Deep control and an answer that streams as formatted text. Source chips open the original item and a connect prompt opens the project page. Press `Ctrl+Enter` or `Cmd+Enter` to send and `Esc` to stop. A tool call that needs your approval cannot be answered from the editor: the panel says so and points you to the Flow Relay web or mobile app.
- **MCP server for agent mode (`Flow Relay: Enable MCP Server`)**: offers the hosted Flow Relay MCP server (`/mcp`) to editors that let extensions provide MCP servers. When you are signed in the editor runs its own sign-in for the server the first time it starts. With an API key the extension passes the stored key, so you never paste it into a settings file. `Flow Relay: Disable MCP Server` takes it away again. In editors without that API the command shows the URL to add in the editor's own MCP settings.
- **Release notes generation (`Flow Relay: Generate Release Notes`)**: turn merged work into release notes or a PR description, opened directly as a Markdown document.
- **Plan review (`Flow Relay: Generate Plan Review`)**: a status report for the active project written from the numbers of its plan (dates, variances, milestone slack, earned value, the open register) and the last 14 days of linked activity, opened as Markdown.
- **Earned value (`Flow Relay: Show Earned Value`)** and **risk register (`Flow Relay: Show Risk Register`)**: read the costs of the active project against its baseline (project managers, plans that include costs) and its open risks, issues, decisions and dependencies without leaving the editor.
- **Create Work Item from Selection**, **Ask a What-if Question** and **Add a Template to the Plan**: turn selected text into an item with its file and line, try a what-if question on a copy of the plan and add a saved template to the plan.
- **Change requests (`Flow Relay: Show Change Requests`, `Flow Relay: Request a Change to an Item`)**: read what has been asked of a plan and who decided, and ask for a change to an item (status, progress, duration or deadline) that a second person must approve. Business plan and above, organization projects.
- **Decide, triage, record and delete (`Flow Relay: Decide a Change Request`, `Flow Relay: Accept or Dismiss a Suggestion`, `Flow Relay: Add a Register Entry`, `Flow Relay: Delete a Work Item`)**: approve, reject or withdraw a pending change request, accept or dismiss a suggestion made from linked activity, add a risk or another entry to the register and delete an item with its sub-items after a confirmation (a project manager can restore it).
- **Forecast (`Flow Relay: Show Forecast`)**: how likely each finish date of the active project is, from simulating its plan or its recent pace, with the chance of meeting the target and each milestone's likely date (Business plan and above).
- **Portfolio (`Flow Relay: Show Portfolio`)**: the projects of an organization you can open with their progress, forecast, next milestone, open risks and health, to see which need attention (Business plan and above). It covers a whole organization, so it is available after you sign in and not with an API key, which belongs to one project.
- **Scheduled digests (`Flow Relay: Show Digests`)**: browse and open scheduled activity digests of the active project as Markdown.
- **Untracked resources (`Flow Relay: Show Untracked Resources`)**: the active repos, channels and boards not yet scoped to any project. The list covers your whole account, so it is available after you sign in and not with an API key.
- **Discord integration**: list channels and post messages or send latest artifacts (`last_handoff`, `last_correlation`, `last_onboarding`, `last_architecture`, `last_release_notes`) as `.md` file attachments.

## Multi-Tenant Scope Behavior

The extension operates within the context of a project:

- Signed in, the extension reaches every project you can open and works on the one you choose.
- An API key is created for one project in Settings > API keys and the extension works on that project.
- The portfolio and the untracked resources cover a whole organization or account: they appear after you sign in.
- One credential is active at a time. Signing in replaces a stored API key and setting an API key signs you out, each after a confirmation.
- Project scope (personal project or organization project) is required for handoff, insight and Q&A operations.
- In organization projects, the UI adapts by role and context (owner, admin, member states).

## Installation

Install from one of these channels:

- VS Code Marketplace: https://marketplace.visualstudio.com/items?itemName=flowrelay.flowrelay
- OpenVSX (Cursor / Antigravity IDE): https://open-vsx.org/extension/flowrelay/flowrelay
- Manual VSIX from Flow Relay downloads page.

## Setup

The quickest path is the walkthrough: run `Flow Relay: Get Started`, or click **Sign in** in any Flow Relay sidebar view. By hand:

1. Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
2. Run: `Flow Relay: Sign In`
3. In the browser, sign in to Flow Relay and choose what the extension may do. **Read** is always on, **Generate** covers handoffs, insights and Ask and **Change** covers work items, approvals and Discord messages.
4. Allow the browser to open your editor, then choose the project to work on.

Your tokens stay in VS Code SecretStorage and are sent only to the Flow Relay server that issued them. End the session with `Flow Relay: Sign Out`, or from the web in Settings > Connected apps. To change what you allowed, choose **Allow more...** in the Workspace view and sign in again.

The sign-in works in VS Code, VS Code Insiders, VSCodium, Cursor, Windsurf and the Antigravity IDE on the desktop. Other editors and editors that run in a browser cannot receive it: use an API key there.

### With an API key

1. Create an API key in [Settings > API keys](https://www.flowrelay.it/settings#api-keys) on flowrelay.it: pick the workspace, then the project. A key can expire and carries an access level (Full access, Read and write without AI or Read only).
2. Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
3. Run: `Flow Relay: Set API Key`
4. Enter the key (format: `fr_...`). It is stored securely in VS Code SecretStorage and its project is selected automatically.

Default API base URL:

- `https://www.flowrelay.it`

You can override it with `flowrelay.apiBaseUrl` in your user settings. Workspace and folder settings are ignored and the URL must use `https`, except for `http://localhost` and `http://127.0.0.1`. Any other value falls back to the default.

## Commands

- `Flow Relay: Get Started`
- `Flow Relay: Sign In`
- `Flow Relay: Sign Out`
- `Flow Relay: Set API Key` (a key works on one project)
- `Flow Relay: Choose Project`
- `Flow Relay: Generate Handoff`
- `Flow Relay: Generate Handoff with Filters...`
- `Flow Relay: Show Handoffs`
- `Flow Relay: Show Last Handoff`
- `Flow Relay: Show Integrations`
- `Flow Relay: List Discord Channels`
- `Flow Relay: Send Discord Message`
- `Flow Relay: Ask This Project`
- `Flow Relay: Open Ask Panel`
- `Flow Relay: Enable MCP Server`
- `Flow Relay: Disable MCP Server`
- `Flow Relay: Generate Project Insight...`
- `Flow Relay: Generate Release Notes`
- `Flow Relay: Generate Plan Review`
- `Flow Relay: Show Earned Value`
- `Flow Relay: Show Risk Register`
- `Flow Relay: Show Portfolio` (after signing in)
- `Flow Relay: Show Forecast`
- `Flow Relay: Create Work Item from Selection`
- `Flow Relay: Ask a What-if Question`
- `Flow Relay: Add a Template to the Plan`
- `Flow Relay: Show Change Requests`
- `Flow Relay: Request a Change to an Item`
- `Flow Relay: Decide a Change Request`
- `Flow Relay: Accept or Dismiss a Suggestion`
- `Flow Relay: Add a Register Entry`
- `Flow Relay: Delete a Work Item`
- `Flow Relay: Show Insights`
- `Flow Relay: Show Digests`
- `Flow Relay: Show Untracked Resources` (after signing in)
- `Flow Relay: Show Events`
- `Flow Relay: Show My Work`
- `Flow Relay: Start Work Item`
- `Flow Relay: Change Work Item Status...`
- `Flow Relay: Show Current Branch Work Item`
- `Flow Relay: Refresh`

## Development

From this folder:

```bash
npm install
npm run build
npm test
npm run package
```

## Troubleshooting

- If the browser does not come back to the editor, click **Open the editor again** on the page. A sign-in link works for 10 minutes: after that run `Flow Relay: Sign In` again.
- If Flow Relay says that your session ended, run `Flow Relay: Sign In`. This happens after you disconnect the extension in Settings > Connected apps or do not use it for 90 days.
- If a command is missing from the Command Palette, your connection does not allow it: sign in again and keep the permission ticked, or set a key with more access.
- If you connect with an API key and it is missing, run `Flow Relay: Set API Key` with a key created for your project in Settings > API keys.
- If Flow Relay says that a key is no longer supported or has expired, choose **Open API keys** in the message, create a key for your project and set it with **Set API key**.
- If the extension works on the wrong project, run `Flow Relay: Choose Project`. With an API key, set the key of the project you want.
- If an organization project is missing when you create a key, ask an organization admin to add you to a team of that project.
- Every error says what to check: when a key does not allow an action the message is the reason given by Flow Relay, on `Flow Relay answered 401` set a new key or sign in again, on `429` wait a minute, on `Could not reach Flow Relay` check the network and the `flowrelay.apiBaseUrl` setting.

## Related Docs

- Documentation & Platform: https://www.flowrelay.it
- Extension Documentation: https://www.flowrelay.it/docs/extension

## License

Copyright © 2026 Adriano Sorbello ([@atrisorb](https://github.com/atrisorb)). All rights reserved.

Distributed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later). See [LICENSE](LICENSE) for more information.

The panels bundle the Geist, Geist Mono and Rubik fonts, which are distributed under the SIL Open Font License 1.1 – see `media/fonts/OFL-Geist.txt` and `media/fonts/OFL-Rubik.txt`.
