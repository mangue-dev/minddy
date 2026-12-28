---
id: self-hosting
title: Self-hosting minddy
summary: Choose a supported topology, install minddy, configure its services, and understand the operator boundary.
category: deployment
audience: both
tags: [self-hosting, self host, deployment, docker, supabase, installation, local, server, numo]
lastReviewed: 2026-12-20
---

minddy is open source under the GNU AGPL v3.0 only. The only supported distribution is the public `mangue-dev/minddy` repository and its immutable tagged release assets. Do not use a moving branch, an unofficial deployment repository, or a third-party image. The exact release row in `deploy/self-hosted/compatibility.json` is the source of truth for the supported image tag, Supabase Compose revision, host architectures, and Docker minimums; the immutable image digest comes from the matching GitHub Release manifest.

## Install the desktop app first

For a new installation, start with the
[step-by-step self-hosting installer](https://www.minddy.app/self-hosting/install).
It guides the local or shared-server setup. Use this article for the supporting
topology, configuration, and verification details.

The supported self-host flow starts in the signed minddy desktop app. Install it
from [minddy.app/download](https://www.minddy.app/download) before preparing a
local clone or server. Windows installs through Microsoft Store and has no
`.exe`; macOS and Linux use their platform downloads. Confirm that the app opens.
Its native **minddy** menu selects the data source. Press **Alt** to reveal that
menu on Windows or Linux; macOS uses its global menu bar.

## What a self-hosted instance contains

The application is a Node.js/Next.js production server. It requires a Supabase service that provides all four of PostgreSQL, Auth, Storage, and Realtime; PostgreSQL alone is not sufficient. Storage metadata and file bytes are both part of the deployment. The two supported server paths are:

- **Managed Supabase:** minddy runs on the operator's host and connects to a compatible Supabase Cloud or operator-managed Supabase project.
- **Complete Supabase:** minddy runs with the exact official Supabase Docker release pinned by the compatibility matrix. The upstream checkout is fetched separately and is overlaid by `deploy/self-hosted/compose.full.yml`; minddy does not maintain a fork.

The Supabase CLI local stack serves development, evaluation and the single-user installation the desktop app manages on one computer, listening on loopback only. Each local installation generates its own Supabase JWT secret and API keys in `.env.local`; its PostgreSQL keeps the Supabase CLI's `postgres` password, which only that computer can reach. An instance started before these keys existed gets them at its next start and restarts Supabase once; accounts signed in to it sign in again. It is not a shared or production deployment, and release acceptance uses the tagged clean-room procedure (`docs/self-hosting-clean-room.md`), not a local build. Production hosts are Linux `amd64` or `arm64` on the versions recorded by the selected release. A public installation needs an operator-controlled reverse proxy with HTTPS. A private installation may use an RFC1918 or link-local IPv4 address over HTTP only when it stays on a trusted LAN and no router port is forwarded.

Minddy Cloud is not a dependency or fallback. A self-hosted instance does not silently use Minddy Cloud URLs, keys, analytics, billing, email, VAPID, Apple, or managed AI infrastructure. Missing optional integrations stay disabled. One deliberate exception: GitHub and GitLab integration works by default through minddy's managed forge relay; opt out with `MINDDY_FORGE_RELAY=0` (or install with `--no-forge-relay`) to rely only on operator-owned apps. Admin dashboard → Instance → Git shows the channel of each forge, the relay registration and its last failure, and switches the relay when instance variables can be overridden. The operator owns the host, OS, Docker, Supabase, DNS, TLS, firewall, access control, secrets, email, backups, restore drills, monitoring, incident response, and data-protection obligations.

## Prerequisites and secrets

For a local clone you prepare yourself, install Node.js 24.22.3 or a later 24.x, pnpm 10.34.10 through Corepack, Git, the Supabase CLI, and Docker with a running daemon; the desktop app's **Install on this computer** needs none of them except Docker and the Supabase CLI, which it installs itself. For a server installed from a clone, also install `psql` and meet the selected release's Docker Engine and Docker Compose minimums. Keep secrets in a host secret manager or a mode-0600 environment file; never commit `.env.local`, `deploy/self-hosted/.env`, database URLs, service-role keys, private keys, or backups.

The deployed application needs these values:

- `MINDDY_PUBLIC_APP_URL`: one absolute canonical origin with no path or trailing slash; it is used for account links, OAuth/MCP metadata, and callbacks.
- `MINDDY_PUBLIC_SUPABASE_URL` and `MINDDY_PUBLIC_SUPABASE_ANON_KEY`: the public API origin and anon key of the selected Supabase service.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only and required in production; never expose it to a browser.

The installer generates `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY`, and `CRON_SECRET` on every installation; `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` and its private counterpart are written to the file when the `web-push` capability is selected. Without them, a self-hosted instance served over HTTPS creates its own VAPID pair on first start and keeps it in its database, so browsers receive notifications straight from the instance; the iOS, macOS and Windows apps cannot receive push from a self-hosted instance. Preserve encryption secrets when upgrading. Configure a complete set of external credentials for any optional capability; an incomplete set is disabled rather than guessed. Leave `MINDDY_MANAGED_AI=0` and `MINDDY_MANAGED_BILLING=0` for self-hosting.

## Numo and routines

The reference server profiles include Numo conversations and scheduled routines. The `scheduler` container calls the authenticated cron routes with `CRON_SECRET`, which the installer generates; a job missed while the server was stopped runs once when the scheduler starts again. Numo works on tracker content and connected forges; it does not run code, so the profiles contain no container runner and no service receives the Docker socket. No Vercel account or desktop computer needs to remain online.

An instance upgraded from an earlier release may still contain `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, or `AGENT_CONTROL_ORIGIN`. The application ignores them; remove them from the environment file and start the profile with `--remove-orphans` so Compose deletes the retired `agent-runner` container.

## Local installation

For a local single-user instance, open **Self-host minddy** in the desktop app
(under the sign-in and sign-up forms, or **minddy > Connect to a Server…**; on
Windows or Linux, press **Alt** first) and choose **Install on this computer**.
The app checks the Supabase CLI and Docker (Engine 27.0 or later) and installs,
updates or starts them, then runs the release's server image, pinned by digest,
in Docker beside a minimal Supabase stack of its own (project
`minddy_desktop_<8 characters>`, so a developer's Supabase project is never
touched). Nothing is cloned or built on the computer, and there is no folder to
choose: the instance's settings, logs and backups live in `instances/default`
under the app's user data, its data in Docker volumes, and its keys also in the
system keychain. The app creates a local administrator account
(`owner@local.minddy.app`) whose generated password stays in the system
keychain. There is no sign-up or email step: the app opens the instance already
signed in. On that instance only, administrators open the admin dashboard
without a second factor (`MINDDY_LOCAL_OWNER_ADMIN=1`, honored only on a
loopback app address); **Set my password** in the security settings gives the
account a password for a browser on the same computer. A failed step says why in
plain words (Docker stopped, disk full, WSL 2 missing, port busy, Linux
permission, Docker too old) and offers the fix; **Try again** resumes without
downloading again. The installation shows four stages (**Prepare Docker**,
**Download minddy**, **Prepare the database**, **Open minddy**) and says **Your
turn** when a system window waits for the person.

When a new desktop app version brings a new release, the next start asks before
updating the instance. **Update** backs up the data, applies the migrations,
starts the new image and checks `/api/health`; if the new release does not
answer, the previous image runs again. **Later** keeps the current release until
the app is opened again, and **Skip this version** until the app brings a newer
release. **Update to minddy X…** in the **Local Instance** menu runs an update
that was put off. The PostgreSQL major version of an existing instance never changes. The
native **minddy > Local Instance** menu restarts the instance, backs it up,
restores an archive (including one from a server, with its passphrase file; a
restore also installs a waiting update),
exports a redacted diagnostic and uninstalls it, keeping or deleting the data.
**Delete the local instance**, in the desktop section of the account preferences
and on **Self-host minddy**, does the same.
Quitting the app stops minddy and its Supabase stack but not Docker. An
instance installed in a folder by an app release up to 0.50 is taken over at its
first start, with the same project, ports and keys, through the update steps and
without the question.

To prepare the clone yourself instead, use a clean clone:

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

Open **minddy > Connect to a Server… > Use an existing installation > On this
computer** and select the clone. On Windows or Linux, press **Alt** first. The
app invokes the local launcher with browser navigation disabled, starts the
minimal Supabase stack, applies migrations and Storage configuration, builds
minddy when needed, waits for health, and opens sign-up in its own window; a
clone you prepared keeps its own accounts and normal sign-in. In both cases the
app owns shutdown and later restarts. A terminal-owned `pnpm self-host:local`
process is a troubleshooting fallback only and must be stopped before the app
can reclaim the folder.

To run a second instance beside the everyday one, for a test or a branch, run
`pnpm self-host:local -- --instance <name>` in a clone. It gets its own
Supabase project (`minddy-<name>`), accounts, data and ports, kept in the
clone's `.minddy/instances/<name>/` folder, without changing the clone's own
configuration. `--instance <name> --stop` stops its Supabase stack and keeps the
data; `--instance <name> --destroy` deletes the instance and its data after the
name is typed to confirm.

A local instance runs its scheduled jobs (routines, Numo's background work,
page rewriting, Smart Fill, automatic assignment, search indexing, file cleanup) only
while it runs: the launcher starts the scheduler with the app and stops it with
the app. When the computer sleeps or the app is closed, nothing runs; on the
next start each job that missed its time runs once, and a routine run that
started late says so in its runs.

A local instance answers on this computer only, so nothing outside it can reach
it. An integration key works from code running on the same computer, such as an
app in development, but not from a deployed app, another device or an online
service. A shared link would open on this computer only, so a local instance
has no **Share** button and offers no new shared link, invitation or
collaboration board; the feedback setup offers the API alone. What was shared
before stays in the project's **Sharing** settings, to open or turn off. The
integration setup says who can call the API, and a key created
through MCP or Numo returns a `reachability` note in its `usage`. On a self-hosted
server whose address is on a private network or VPN, sharing stays available and
notes under the links say that only connected devices can reach it. Outgoing webhooks and Numo's connections
to online services still work. To receive integrations or visitors, run minddy
on a server with an address they can reach; the desktop app opens no tunnel.

`supabase db reset --local` destroys local data and is only for resetting an
evaluation stack, never for recovery.

## Server installation

On a Linux server (x86-64 or arm64), one command installs either profile. Docker Engine and the Compose plugin are its only prerequisite; on Debian or Ubuntu, the script offers to install them from Docker's repository when they are missing (`--install-docker` accepts without asking), and on other distributions you install Docker first:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh
```

The script verifies the signed release bundle with Cosign before unpacking it in `/opt/minddy`, then asks for the address, the profile (`full` or `managed`) and the administrator email, plus the Supabase details in managed mode. It needs no Git, Node.js, `pnpm`, Supabase CLI or `psql` on the server: the questions, migrations and diagnostics run in the `minddy-ops` image pinned by digest, which never receives the Docker socket. The configuration goes to `/etc/minddy`. Then manage the instance with `sudo minddyctl status`, `logs`, `doctor`, `migrate`, `up` (after editing `/etc/minddy/minddy.env`) and `down`. To verify `install.sh` itself first, download it with its `.sigstore.json` from the release and check it with `cosign verify-blob`; the manual's installation article gives the full command. The installer does not move an installed server to another release. An instance installed from a clone can be taken over with `install.sh --adopt`.

From a clone of the release tag, run `pnpm self-host:install` from the tagged release directory. The guided installer asks for the mode, app origin, administrator, and selected optional capabilities; generates secrets; creates `/etc/minddy/minddy.env` with mode 0600, outside the release directory (create that folder once with `sudo install -d -m 0700 -o "$(id -un)" /etc/minddy`, and install `psql`, which the bootstrap uses); starts the selected Compose profile; and runs the idempotent Supabase bootstrap. Prefer the managed profile when Supabase already exists. Use the complete profile only with the checksum-verified, commit-pinned official Supabase checkout.

For automation, provide every input explicitly. Use the immutable official GHCR digest from the matching GitHub Release manifest, never a moving tag:

```bash
pnpm self-host:install -- --non-interactive --mode managed \
  --app-url https://tickets.example.com --admin-email ops@example.com \
  --supabase-url https://project.supabase.co --anon-key '...' \
  --service-role-key '...' --db-url 'postgresql://postgres:...@db.example.com:5432/postgres' \
  --image 'ghcr.io/mangue-dev/minddy@sha256:<release-digest>'
```

The two initial optional choices are `application-email` and `web-push`. GitHub and GitLab integrations connect by default through the managed forge relay described above and target `github.com` and `gitlab.com`, not GitHub Enterprise Server or self-managed GitLab. Stripe, PostHog/Vercel analytics, Minddy-managed AI, and APNs/WNS release credentials are intentionally not initial self-host choices.

For a public server, configure DNS, ports 80/443, Caddy or another reverse proxy, and matching Auth Site URL and redirect URLs. For a trusted private IPv4 installation, use private HTTP, restrict access to the LAN, and never forward ports 80, 443, 8000, database ports, or container ports on the router. The complete profile exposes only the proxy publicly and binds PostgreSQL to loopback. Do not expose Studio, PostgreSQL, Supavisor, or internal services. Behind a CDN or another proxy, `MINDDY_TRUSTED_PROXIES` lists its address ranges and `MINDDY_CLIENT_IP_HEADER` names the header that carries the visitor's address (`CF-Connecting-IP` for Cloudflare); Caddy then passes that address to the application and Supabase and ignores the header on other connections.

After installation, run the read-only diagnostic and resolve every failure:

```bash
pnpm self-host:doctor -- --mode managed --db-url 'postgresql://postgres:...'
```

It checks redacted configuration, release compatibility, containers, scheduler, disk space, and—when given a database URL—migrations and Storage. Confirm the app origin, health endpoint, Auth email delivery when SMTP is configured, a test account, a project, an issue, an attachment, and a first restorable backup before declaring the instance ready.

To make a self-hosted server the desktop app's data source, open the native
**minddy** menu on macOS or press **Alt** to reveal it on Windows and Linux. Choose
**Connect to a Server…**, then **Use an existing installation**, enter the
application's HTTPS origin in **Server address**, and connect. HTTP works only
for this computer (`localhost`); reach a server on a private network over HTTPS.
The menu remains usable if that origin fails to load. **Use minddy Cloud**, on
the same screen or in the menu, removes the custom source. Use **Use an existing
installation › On this computer** only for a local clone folder, not for a
remote server; stop a terminal-owned local launcher first. The source choice is
stored on the computer, and Cloud and self-hosted sessions remain separate.

## Supabase and application configuration

The selected Supabase API/Auth, Storage, Realtime, and PostgreSQL endpoints must be reachable from the application host. The bootstrap does not derive Supabase API keys from a database URL. Supply the public URL, anon key, service-role key, and a migration-capable database URL; it verifies required schemas, `extensions.vector`, Realtime publication, application configuration, Storage buckets, and Storage policies. Buckets are reconciled through the Storage API because SQL dumps do not contain object-store bytes.

Configure Supabase Auth with the exact app origin and `/auth/callback`. Auth email is optional: with an operator-owned SMTP sender, use the versioned templates in `supabase/email-templates/` and set `MINDDY_AUTH_EMAIL=1`; without it, sign-up needs no confirmation and administrators create password reset links from the admin dashboard. Social sign-in credentials belong in Supabase. Application email is optional, but `console` is development-only. Scheduled requests use `Authorization: Bearer <CRON_SECRET>`; never log that header. Disable the scheduler during maintenance and restore.

## Moving data from Minddy Cloud

The Data section of account settings can export a JSON transfer file and restore it on another minddy instance. Import is additive: it preserves project, issue, page, and personal-data IDs when safe; conflicts receive new IDs and are reported. It does not transfer passwords, API keys, OAuth tokens, repository credentials, or billing subscriptions. Reconnect those services on the self-hosted destination. Export from Cloud, install and verify the destination, then import and review the reported conflicts.

## Workspace encryption setup

Minddy supports server-side AES-256-GCM encryption for workspace content and
files. Versioned project, user and system data keys are wrapped by
`MINDDY_DATA_ROOT_KEY`, a dedicated 32-byte key stored outside PostgreSQL.
The application decrypts for authorized access and AI processing. This is not
end-to-end encryption: a compromised application runtime or access to both the
root key and database can expose content. Auth login emails and routing metadata
remain readable; exports and content sent to external providers need their own
protection.

The server installer and local Supabase bootstrap generate the root key.
For a manual setup, generate it once with `openssl rand -hex 32` and store it in
the protected server environment. Never reuse an AI or forge secret, put the root
in SQL or a client bundle, or regenerate it during an update. Losing it makes
protected content unreadable. Keep a protected recovery copy, including the
historical roots needed for older backups. Encrypt and restrict access to any
backup that contains both the environment and database.

New local and server installations enable encryption by default. The guide offers
an explicit enabled/disabled choice and includes it in both the manual commands
and copied assistant prompt. Both modes generate the dedicated root key; the
opt-out affects workspace content encryption, not saved provider credentials.

For a new server installation, pass `--encryption enabled` (the default) or
`--encryption disabled` to `pnpm self-host:install`. The installer writes
`MINDDY_CONTENT_ENCRYPTION_ENABLED=true` or `false` accordingly, plus an
independent `MINDDY_DATA_ROOT_KEY` in the mode-0600 deployment environment.
The same choice applies to both managed and full Supabase profiles.

The desktop app's built-in local installer writes
`MINDDY_CONTENT_ENCRYPTION_ENABLED=true` and the root key into the instance's
`.env.local` itself, and keeps a copy of the root key in the system keychain; a
reinstall over kept data reuses it. An instance installed by app
releases up to 0.50 may have started with encryption off: the app turns it on
at the next start, keeps the saved root key, and encrypts the existing content
in bounded maintenance passes while the instance stays usable. A notification
reports the end of that catch-up.

For a clone you prepare yourself, record the choice before opening the clone in
the desktop app:

```sh
pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled
# Use --encryption disabled instead to opt out.
```

This prepares the schema, Storage and `.env.local`, including the selected flag
and root key. Later desktop starts reuse those settings. Complete installation
and its migration/verification checks before importing data or using the instance.
Scheduled maintenance advances bounded legacy conversion and key rotation; an
initial flag or generated key alone does not prove historical data and retained
copies have all been converted. Use `docs/security/encryption/` for rollout,
readiness and recovery checks on existing data.

Reruns preserve the saved flag and root key. A conflicting explicit CLI choice
fails with instructions to review the environment instead of silently replacing
it. An existing installation without the flag (an environment that already
holds the Supabase URL or service key) stays disabled until deliberately
configured; a file with other values only counts as a new installation. A missing
root on an enabled instance blocks installation and must be recovered. For a deliberate mode change, preserve the root, update the flag in
the protected environment and restart the application. Turning encryption off
never decrypts or permits plaintext writes to already protected data. Replacing
a root requires the guarded offline rewrap procedure in
`docs/security/encryption/root-key-rotation.md`. Rehearse database, Storage and
matching-key recovery in an isolated environment, and protect retained backups.
