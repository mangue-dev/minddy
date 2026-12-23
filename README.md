<p align="center">
  <img src="public/web-app-manifest-192x192.png" alt="minddy app icon" width="88">
</p>

<h1 align="center">minddy</h1>

<p align="center"><strong>Issue tracking, product knowledge, and Numo in one open-source workspace.</strong></p>

<p align="center">
  <a href="https://youtu.be/rU_f7cWI6v0">
    <img src="public/readme/demo.gif" alt="An issue written in one sentence gets its fields filled in, then a coding agent picks it up and reports back on the board" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://youtu.be/rU_f7cWI6v0">
    <img src="public/readme/video-thumbnail.webp" alt="Watch minddy in 80 seconds on YouTube" width="480">
  </a>
</p>

minddy is an open-source issue tracker for solo developers and small software
teams. It keeps the daily work in one place: projects, issues, objectives, saved
views, collaborative pages, a public feedback board, and an MCP server that lets
coding agents such as Claude Code, Codex and Cursor read and update the same
backlog as the team.

The application is built with Next.js, React, Tailwind CSS, and Supabase. It
also includes optional macOS, Linux, and Microsoft Store Windows desktop shells and integrations for GitHub,
GitLab, Stripe, and OpenRouter.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/captures/heroBoard-en-dark.webp">
  <img src="public/captures/heroBoard-en-light.webp" alt="A minddy project board with issues grouped by status" width="100%">
</picture>

## Use minddy

- **minddy Cloud** at [www.minddy.app](https://www.minddy.app): hosted by
  minddy, with a free plan. Collaborators do not add a per-person charge; see
  [pricing](https://www.minddy.app/pricing) for plans and limits.
- **Desktop app** for macOS, Windows and Linux, from the
  [download page](https://www.minddy.app/download).
- **Self-hosted**, on your own computer or server, with no minddy account. The
  desktop app's **Self-host minddy › Install on this computer** installs a
  local instance for you. For a server, the
  [self-hosting installer](https://www.minddy.app/self-hosting/install) guides
  you through a Docker Compose install that bundles Supabase, or a connection
  to a managed Supabase project.

## Connect a coding agent

minddy includes a remote MCP server with OAuth 2.1 sign-in, so there is no API
key to create. On minddy Cloud the endpoint is `https://www.minddy.app/api/mcp`;
a self-hosted instance serves it at `/api/mcp` on its own address. For Claude
Code:

```bash
claude mcp add --scope user --transport http minddy https://www.minddy.app/api/mcp
```

For Codex:

```bash
codex mcp add minddy --url https://www.minddy.app/api/mcp && codex mcp login minddy
```

For Cursor, add the server to `~/.cursor/mcp.json`:

```json
{ "mcpServers": { "minddy": { "url": "https://www.minddy.app/api/mcp" } } }
```

The agent then reads issues, writes implementation plans, updates task states
and comments on its progress. Setup steps for Claude Desktop, Gemini CLI,
OpenCode, VS Code and Windsurf, and the list of MCP tools, are in the
[minddy MCP guide](https://www.minddy.app/docs/minddy-mcp).

## Product tour

### Track work with Numo

Start one Numo conversation from its page or the contextual floating button.
Numo answers with project context and updates Minddy directly: it creates and
triages issues, fills cycles, writes pages, and runs scheduled routines. Coding
stays with your own agent: copy an issue as a prompt, then review the linked pull
request in Minddy.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/captures/workflowIssue-en-dark.webp">
  <img src="public/captures/workflowIssue-en-light.webp" alt="A minddy board with the new issue dialog open" width="100%">
</picture>

### Keep durable knowledge beside the backlog

Write specifications, decisions, runbooks, and meeting notes in a nested project
wiki. Pages support rich Markdown, issue mentions, attachments, history, and
read-only sharing, so both people and connected agents can work from the same
source of truth.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/captures/pagesEditor-en-dark.webp">
  <img src="public/captures/pagesEditor-en-light.webp" alt="The minddy page editor showing a release process document" width="100%">
</picture>

### Connect customer feedback to delivery

Publish a feedback board where users can submit requests and vote. The team can
triage posts, reply publicly, merge duplicates, and link feedback to issues so
its public status follows the work through delivery.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/captures/feedbackBoard-en-dark.webp">
  <img src="public/captures/feedbackBoard-en-light.webp" alt="A public minddy feedback board with requests, statuses, and vote counts" width="100%">
</picture>

## Develop locally

This is the contributor setup. To run your own instance, use the self-hosting
options in [Use minddy](#use-minddy).

Requirements: Node.js 24.22.3 or a later 24.x and pnpm 10 (the versions used by CI), plus a Supabase
project for an interactive application.

```bash
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

`.env.example` documents every optional integration and the Supabase dashboard
settings. At minimum, set `MINDDY_PUBLIC_SUPABASE_URL`,
`MINDDY_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` for a local
application that can access its data. Never commit `.env` or production
credentials.

The development command builds the page-markdown bundle before starting
Next.js. See [CONTRIBUTING.md](CONTRIBUTING.md) before running code from
an untrusted pull request: dependency installation, tests, and development
commands execute repository code.

Minddy Cloud is the hosted and operated option from Minddy. **Self-hosted** is
the same public core on infrastructure you control: no Minddy account, Stripe,
PostHog, or managed provider is required. The [edition guide](docs/editions.md)
explains the choice, data flows, responsibilities, and costs in one place.
To install your own instance, start with the
[step-by-step self-hosting installer](https://www.minddy.app/self-hosting/install)
for this computer or a shared server. On a Linux server with Docker,
`curl -fsSL https://www.minddy.app/install.sh | sudo sh` verifies the signed
release bundle and installs an instance. On your own computer, the desktop app's
**Self-host minddy › Install on this computer** runs the whole local
installation for you. Use
[docs/self-hosting.md](docs/self-hosting.md) as the technical reference for
topology, configuration, and reproducible Supabase bootstrap. On a fresh local clone, use
`pnpm bootstrap:supabase` before `pnpm dev` instead of manually applying SQL in
the Supabase dashboard. After installation, follow the
[self-hosted operations runbook](docs/self-hosting-operations.md) for upgrades,
coordinated Postgres and Storage backups, disaster recovery, and rollback.
Release acceptance is recorded with the isolated
[clean-room self-hosting scenario](docs/self-hosting-clean-room.md).
The official multi-architecture OCI image, its tag policy, and verification
commands are documented in [docs/container-image.md](docs/container-image.md).

## Common commands

```bash
pnpm dev          # run the web app locally
pnpm lint         # lint
pnpm typecheck    # type-check
pnpm test         # run the test suite
pnpm build        # production build
pnpm desktop:dev  # run the optional desktop shell
```

## Architecture and deployment

Development follows a trunk-based branch contract: short-lived work branches
merge by pull request into `main`, the integration branch and preview candidate.
After CI and explicit production approval, automation fast-forwards
`production` to the selected `main` SHA. There is no long-lived `develop` or
release branch, and no human writes directly to `production`.

- **Web app:** Next.js App Router, React, Tailwind CSS, and Minddy's own UI
  components (`components/ui/`, Radix-based).
- **Data and auth:** Supabase Postgres, Auth, Storage, and Realtime.
- **Numo and agent integration:** Unified Numo conversations, scheduled routines,
  and an OAuth 2.1 MCP endpoint for external agents.
- **Deployment:** `pnpm deploy` is the interactive maintainer entry point. It
  detects whether to release the public core, deploy the Minddy Cloud web app,
  and publish desktop applications for macOS, Linux, and Windows, with
  automatic, all, custom, and Windows-only modes. The Windows-only mode reuses
  an existing core release and avoids starting macOS or Linux runners. The
  assistant waits for CI, requests an approved fast-forward from
  `main` to `production`, verifies the Vercel Production deployment, and only
  tags that deployed SHA. Builds and production secrets never come from the
  maintainer's machine. Self-hosters should adapt its `production`/Vercel
  conventions to their own hosting.

Public releases are distinct from deployments. Their SemVer/tag policy,
artifacts, checksums, migrations, CI provenance, desktop distribution, and
rollback procedure are documented in [docs/releases.md](docs/releases.md).
Linux installation, GPG verification, XDG paths, and update behavior are
documented in [docs/linux-desktop.md](docs/linux-desktop.md). The registration
of the MCP server in the public registry after each release is documented in
[docs/mcp-registry-publication.md](docs/mcp-registry-publication.md).

The CI workflow is the source of truth for checks. It runs the public-repository
check, lint, typecheck, desktop and mobile bundle builds, tests, and dependency audit. See
[CONTRIBUTING.md](CONTRIBUTING.md) for contribution and review guidance, and
[SECURITY.md](SECURITY.md) for the security model and vulnerability reporting.

## Community and governance

- Propose bugs and improvements through the repository's structured issue
  forms, and read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull
  request.
- Ask usage and self-hosting questions in GitHub Discussions. The boundaries
  between best-effort community help and commercial support are documented in
  [SUPPORT.md](SUPPORT.md).
- Project roles, decisions, reviews, protected branches, and dependency policy
  are defined in [GOVERNANCE.md](GOVERNANCE.md).
- Participation is subject to the [Code of Conduct](CODE_OF_CONDUCT.md). Report
  vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Compared with other trackers

Side-by-side comparisons, with sources for each competitor's claims:
[Linear](https://www.minddy.app/alternatives/linear),
[Jira](https://www.minddy.app/alternatives/jira),
[Notion](https://www.minddy.app/alternatives/notion),
[Plane](https://www.minddy.app/alternatives/plane),
[OpenProject](https://www.minddy.app/alternatives/openproject) and
[Taiga](https://www.minddy.app/alternatives/taiga).

## License

minddy is released under the [GNU AGPL v3.0 only](LICENSE). If you operate a
modified version for users over a network, you must offer those users the
corresponding source code. See the [licensing policy](docs/licensing.md),
including the limits on use of the minddy name and logos.
