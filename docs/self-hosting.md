# Self-host minddy

Start a new installation with the
[step-by-step installer](https://www.minddy.app/self-hosting/install), which
guides you through the local or shared-server choices. Use this document as
the technical reference for prerequisites, configuration, and verification.

This guide installs a functional minddy instance from a clean clone. It is
written as an execution contract: an operator or an AI agent can follow it
without access to Minddy Cloud, a Minddy account, or any Minddy-managed
provider. For the Cloud/self-hosted decision, data flows, and responsibility
split, start with [the edition guide](editions.md).

The supported result lets users sign up, create projects and issues, use
attachments, and receive realtime updates. For operations after installation,
read [the operations runbook](self-hosting-operations.md). For release
acceptance on an isolated host, use [the clean-room scenario](self-hosting-clean-room.md).
Before choosing a topology, read the binding
[self-hosted distribution contract](self-hosting-distribution.md), including
its release compatibility matrix and responsibility split.

## Install the desktop app first

Self-hosting is configured and opened from the minddy desktop app. Before
installing a local instance or preparing a server, install the signed app from
[minddy.app/download](https://www.minddy.app/download) and confirm that it opens.
Windows installation goes through Microsoft Store; there is no `.exe` installer.
macOS and Linux use the downloads shown for their platform.

Keep the app installed throughout this guide. The app starts on minddy Cloud's
sign-up; **Self-host minddy** under its sign-in and sign-up forms opens the
app's self-hosting page, which works offline and offers three cards: install
minddy on this computer, install it on a server (this guide), or use an
existing installation, which groups an existing local clone and a server
address on one screen. The same page opens from the native **minddy** menu
(**Connect to a Server…**) and from **Account settings › Preferences › Desktop
app › Connected server › Change…**. The menu stays the recovery surface when a
server cannot load: macOS shows it in the global menu bar; Windows and Linux
reveal the hidden menu bar when you press **Alt**.

## Supported topology

minddy consists of a Node.js web application and a complete Supabase stack.
PostgreSQL alone is not supported: the application also requires Supabase Auth,
Storage, and Realtime.

| Component | Supported choices | Required |
| --- | --- | --- |
| Web application | Any host that can run a Next.js production server behind HTTPS | Yes |
| Database, Auth, Realtime, Storage | A Supabase Cloud project on `supabase.com`, or the official self-hosted Supabase distribution | Yes |
| Object storage | The Storage backend of that Supabase instance (local volume or its configured S3-compatible backend) | Yes |
| Scheduled work | Built-in scheduler in the reference Compose profiles, or an equivalent HTTP scheduler | Yes in the reference server installation |
| Auth email | SMTP configured in Supabase/GoTrue, or none ([without Auth mail](self-hosting-auth.md#run-without-auth-mail)) | No; recommended for a public service |
| Application email | Resend, explicitly configured, or no provider; `console` is development-only | No |
| AI | Per-user provider keys reachable from the server, the optional instance AI (providers added in Administration → AI, or `OPENROUTER_API_KEY`, shared with every account), or managed AI in the cloud edition | No |
| GitHub, GitLab, application email, scheduled routines | Operator-owned accounts and explicit configuration | No |
| Web Push (browsers) | The instance's own VAPID pair, created on first start, or a pair in the environment file | No; needs an HTTPS address |

A Supabase Cloud project receives Storage and Realtime security updates from
Supabase. An operator-run Supabase must not run a Storage (`storage-api`), Auth
(`gotrue`) or Realtime image older than the floors in
`MINIMUM_OFFICIAL_SUPABASE_IMAGES` (`scripts/release-lib.mjs`):

- Storage 1.105.1 for GHSA-67rp-h2mf-ph72, GHSA-8rrf-w776-x75g,
  GHSA-fgvp-cqg6-q8h2, GHSA-3m3f-pjv4-x2fp and GHSA-96wh-5j83-x95c;
- Auth 2.200.0 for GHSA-r7g6-jjgr-mh3q and GHSA-3vm6-7667-4q5h;
- Realtime 2.146.0 for GHSA-hg9h-6mhq-6c2v (CVE-2026-54238),
  GHSA-9vjf-j9f7-j42c and GHSA-2rcv-vpjw-5g6c.

`self-hosted/v0.8.7`, pinned from v0.60.0, is the first official release that
reaches all three. The signed-upload bypass in
GHSA-8rrf-w776-x75g affects private buckets even though minddy never issues
signed upload URLs, because the vulnerable route ships with every Storage
server. Upgrade by moving to a newer official Supabase release as a whole.

Storage up to 1.84.13 also lets a captured signed S3 request be replayed after
it expires (GHSA-2p28-q2vx-mw6w, fixed in 1.84.14). Official releases up to
`self-hosted/v0.8.3` lack the fix; `self-hosted/v0.8.4`, pinned from v0.40.0,
ships Storage 1.89.12. minddy never uses the Storage S3 protocol, so
the full profile still sets `S3_PROTOCOL_ENABLED: "false"` on `storage` and Caddy
answers 404 on `/storage/v1/s3`. An operator-run Supabase behind the managed
profile needs Storage 1.84.14 or later, or the same setting.

Storage up to 1.89.8 runs a request signed with `role: "none"` as its own
database user, which owns the Storage tables, so the request bypasses their
row-level security (GHSA-fgvp-cqg6-q8h2, fixed in 1.89.9). Only a trusted
token issuer can produce such a token. minddy signs `anon` and `service_role`
keys at installation, GoTrue signs the `role` column of `auth.users`, which
minddy never writes, and neither reference profile enables a custom
access-token hook. A Supabase Cloud project is already patched. v0.40.0 pins
a fixed official release (`self-hosted/v0.8.4`). On v0.30.1 and earlier, or
with an older operator-run Storage, do not enable an access-token hook or
another issuer that can sign `role: "none"`; [the operations reference](self-hosting-operations.md#storage-role-none-advisory)
gives the check for an existing instance.

Storage up to 1.89.9 also lets the holder of an S3 presigned upload URL add an
unsigned `x-amz-copy-source` header and copy any object the signing key reaches
(GHSA-3m3f-pjv4-x2fp, fixed in 1.89.10). `self-hosted/v0.8.4` ships Storage
1.89.12, and the full profile keeps the S3 protocol off.

Storage before 1.105.1 verifies signed-URL tokens against every key of its
`JWT_JWKS` set (GHSA-96wh-5j83-x95c): whoever holds the private part of an
asymmetric Auth key or a third-party issuer's key in that set can forge a
signed download, upload or image URL. `self-hosted/v0.8.7` is the first
official release with the fix (Storage 1.112.8). Upstream leaves `JWT_JWKS`
unset on `storage`, so Storage trusts only `JWT_SECRET`, and whoever holds that
secret can already sign `service_role`. The full profile pins
`JWT_JWKS: '{"keys":[]}'` on `storage` so that a key set added later does not
reach it, and `validate-self-hosted-compose` refuses a pinned Storage image
below `STORAGE_SIGNED_URL_PATCHED` without that setting
(`assertStorageSignedUrlMitigation`). minddy issues signed download URLs through
the Storage API only and never S3 presigned URLs. An operator-run Supabase
behind the managed profile needs Storage 1.105.1 or later, or a `JWT_JWKS` set
whose private keys only the operator holds.

Auth before 2.200.0 accepts the tokens of its own OAuth 2.1 server on endpoints
meant for the user's session (GHSA-3vm6-7667-4q5h): an application the user
authorized could change their account data, including the password when Auth
does not ask to sign in again. `self-hosted/v0.8.7` is the first official
release with the fix; `self-hosted/v0.8.4` ships 2.197.0. Only an Auth service
whose OAuth server is on issues such tokens. It is off by default, and minddy
never uses it: the OAuth server of its MCP endpoint is the application's own.
The full profile pins `GOTRUE_OAUTH_SERVER_ENABLED: "false"` on `auth`, and
`validate-self-hosted-compose` refuses a pinned Auth image below
`AUTH_OAUTH_TOKENS_PATCHED` without that setting
(`assertAuthOAuthServerMitigation`). The local instance gets the same setting
from `[auth.oauth_server]` in `supabase/config.toml`. An operator-run Supabase
behind the managed profile needs Auth 2.200.0 or later, or its OAuth server
off.

Auth before 2.199.0 also hands over a partially confirmed account
(GHSA-r7g6-jjgr-mh3q): when only the phone number of an account is confirmed,
or only its e-mail address, signing up with the other identifier returns that
account's session without its password. minddy creates accounts by e-mail
address only, already confirmed or confirmed by Auth, and never links a
provider by hand. The full profile pins
`GOTRUE_SECURITY_MANUAL_LINKING_ENABLED` and `GOTRUE_EXTERNAL_PHONE_ENABLED` to
`"false"` on `auth`, and `validate-self-hosted-compose` refuses a pinned Auth
image below `AUTH_PARTIAL_CONFIRMATION_PATCHED` without them
(`assertAuthPartialConfirmationMitigation`). The local instance sets
`enable_manual_linking = false` in `supabase/config.toml`, and the CLI leaves
the phone provider off. Accounts an operator creates through the Admin API,
Studio or SQL are outside these settings: confirm both identifiers, or set only
one.

Auth in the full profile signs sessions with its own P-256 key (ES256), kept
in `JWT_KEYS`, and only `rest` and `realtime` receive the public half, in
`JWT_JWKS`; `storage` keeps its empty set. The operations reference explains
[the session signing keys](self-hosting-operations.md#session-signing-keys).

PostgreSQL before 17.12 (and 14.25, 15.20, 16.16, 18.7 on the other majors)
lets a database role that can create objects run code as the operating-system
user of the server (CVE-2026-6460). Official releases up to
`self-hosted/v0.8.7` ship `supabase/postgres:17.6.1.136`, which runs 17.6, so
the full profile pins `supabase/postgres:17.12.0.000` by digest on `db`, and
`validate-self-hosted-compose` refuses an effective `db` image below the
patched minor (`assertPostgresPatched` in `scripts/release-lib.mjs`). The
migration `20270109200131_revoke_schema_create_from_api_roles.sql` also denies
`anon`, `authenticated`, `authenticator` and `service_role` CREATE on the
`public` and `graphql_public` schemas and on the database. An operator-run
Supabase behind the managed profile needs the patched minor of its major. A
Supabase Cloud project is upgraded from its dashboard once Supabase offers
17.12; [the operations reference](self-hosting-operations.md#postgresql-cve-2026-6460)
gives the steps for an existing instance.

GitHub integration targets `github.com` and GitLab integration targets
`gitlab.com`. GitHub Enterprise Server and self-managed GitLab are not silently
substituted and are currently unsupported by these adapters.

GitHub and GitLab integrations are optional. Configure operator-owned GitHub
App and GitLab OAuth app credentials if you need them; without them, a user who
explicitly starts a Git connection can use the managed forge relay. It is a
connection channel, not a prerequisite for running the core: a self-hosted
instance can leave Git disabled or opt out with `--no-forge-relay` (or
`MINDDY_FORGE_RELAY=0`) and use operator-owned apps only. The relay's data flow
and operating model are documented in `docs/managed-forge-relay-plan.md`.

The relay needs nothing on the instance beyond `GIT_STATE_SECRET` and
`GIT_TOKEN_ENCRYPTION_SECRET`, which the installer generates. The instance
registers itself with the control plane at `https://minddy.app` on the first
connect, so it needs outbound HTTPS to that host. Through the relay, minddy
receives the instance ID and host name, issues short-lived installation tokens,
brokers GitHub and GitLab sign-ins (the GitLab refresh token transits it),
forwards webhook events of linked repositories and mirrors the list of linked
repositories; ticket, page and comment content never leaves the instance.
Administration → Instance → Git shows which channel each forge uses, the
registration state with its last failure (unreachable, refused, missing
secrets, storage) and a button to register again; with
`MINDDY_CONFIG_OVERRIDES=1` it also switches the relay off or on through the
`MINDDY_FORGE_RELAY` override (`0` or `1`). Webhook fan-out refuses private
targets, so an instance on `localhost` or a private network receives no live
forge events: pull requests catch up when their list opens and default-branch
commits every 15 minutes, while issue sync and forge-side Numo mentions wait
for a public address.

Do not configure a Minddy Cloud URL, key, sender address, analytics host, VAPID
subject, or Apple bundle ID on a third-party instance. An absent optional
integration stays disabled; it does not fall back to Minddy infrastructure.

The one Minddy Cloud request an instance makes on its own is the read of the
AI models minddy recommends (MIN-1184): an anonymous `GET` of
`MINDDY_RECOMMENDED_MODELS_URL`, by default
`https://www.minddy.app/api/recommended-models`, at most every 6 hours, with a
4-second timeout and a 64 KB limit. It sends nothing about the instance. The
file only fills the AI roles an administrator keeps at their default; without
it, the models built into the release apply. An empty or `off` value turns the
read off, and another instance's URL reads that instance's published file
instead (`MINDDY_PUBLISH_MODEL_CONFIG=1` there).

### Push notifications

A self-hosted instance pushes to browsers without a relay (MIN-856). When the
environment file sets neither `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` nor
`VAPID_PRIVATE_KEY`, the instance generates a VAPID pair on its first start and
stores it as the `web_push_vapid` row of `app_config`, readable only by
`service_role` and encrypted by the system-scope codec when content encryption
is on (`lib/server/push/instance-vapid.ts`). Concurrent first starts keep the
first row written. Each server process reads the row at startup and every
minute; only the public key is published to the process environment, as
`MINDDY_INSTANCE_VAPID_PUBLIC_KEY`.

- A pair in the environment file always wins and is never mixed with the
  generated one: setting only one half turns Web Push off.
- The VAPID subject is `VAPID_SUBJECT` when set (it must start with `mailto:`
  or `https://`), else the HTTPS origin of `MINDDY_PUBLIC_APP_URL`. On plain
  HTTP without `VAPID_SUBJECT`, Web Push stays off; browsers also refuse push
  outside HTTPS and `localhost`.
- Administration → Instance → Push notifications shows the source and subject
  and regenerates the generated pair (fresh second factor required). Existing
  browser subscriptions then fail with 403 until the app re-subscribes, which
  it does when it next opens in that browser. Other processes switch within
  two minutes.
- Browsers deliver through their vendor's push service (Google, Mozilla,
  Apple), which sees the instance's IP address, timing and payload size, not
  the encrypted content. Devices need internet access to that service.
- APNs (iOS and macOS apps) and WNS (Windows app) need minddy's publisher
  credentials, so a self-hosted instance does not reach those apps. The desktop
  app falls back to local banners while it runs; the iOS app shows no push.

## Prerequisites

A server installed with [one command](#installation-one-command-on-a-server)
needs Linux on x86-64 or arm64, Docker Engine and the Docker Compose plugin at
the minimums of the [compatibility matrix](../deploy/self-hosted/compatibility.json),
and nothing else. The installation from a clone and the local topology need:

- Node.js 24.22.3 or a later 24.x and pnpm 10.34.10;
- Git and the [Supabase CLI](https://supabase.com/docs/guides/local-development);
- `psql` for remote-stack verification;
- Docker for the local Supabase topology, or an already-running managed or
  self-hosted Supabase project for the remote topology. A complete production
  deployment must meet the Docker Engine and Docker Compose plugin minimums in
  the [compatibility matrix](../deploy/self-hosted/compatibility.json).

Keep secrets in a host secrets manager or a mode-`0600` environment file. Never
commit `.env.local`, a service-role key, database URL, private key, or backup.

## Configuration contract

`.env.example` is the exhaustive reference for integration-specific settings.
This table is the short operational classification.

| Class | Variables | How to obtain them |
| --- | --- | --- |
| Required to run a deployed instance | `MINDDY_PUBLIC_APP_URL`, `MINDDY_PUBLIC_SUPABASE_URL`, `MINDDY_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Set the selected public HTTPS or private HTTP origin. Copy the Supabase API URL, anon key, and service-role key from Supabase Cloud or the selected stack. Never expose the service-role key to a browser. |
| Generated bootstrap secrets | `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY`, `CRON_SECRET` | The guided installers write missing values without replacing existing ones. Generate a replacement with `openssl rand -hex 32`; rotate it deliberately and preserve the old value when encrypted existing data requires it. |
| Recommended instance identity | `MINDDY_PUBLIC_SITE_NAME`, `MINDDY_PUBLIC_CONTACT_EMAIL`, `ADMIN_EMAILS`, `OAUTH_ISSUER` | Choose operator-owned public values. `OAUTH_ISSUER` is normally empty and is only needed when OAuth/MCP is intentionally published at an origin different from the app origin. |
| Optional product feedback | `MINDDY_FEEDBACK_KEY`, `MINDDY_DOCUMENTATION_FEEDBACK_KEY` | Use separate server-only feedback integration keys for general app feedback and documentation error reports. Select the Documentation objective on the documentation integration. Reports require sign-in; their article metadata is appended by the server after submission. The documentation report button is disabled when its key is absent. |
| Optional capability settings | `EMAIL_PROVIDER`, Resend sender/key variables, GitHub/GitLab variables, PostHog pairs, `MINDDY_PUBLIC_ERROR_TRACKING`, VAPID/APNs/WNS variables, `OPENROUTER_API_KEY`, and the matching integration secrets | Configure the complete set for the capability, following the comments in `.env.example`. An incomplete set is reported as disabled or incomplete rather than using an implicit provider. Error tracking additionally requires the explicit `MINDDY_PUBLIC_ERROR_TRACKING=1` opt-in (see [docs/error-tracking.md](error-tracking.md)). |
| Cloud-reserved settings | `MINDDY_MANAGED_AI`, `MINDDY_MANAGED_BILLING`, `MINDDY_MANAGED_FORGE`, `OPENROUTER_MANAGEMENT_KEY`, Stripe price/key variables, `MINDDY_DESKTOP_FEED_URL`, `BLOB_READ_WRITE_TOKEN`, `APPLE_KEYCHAIN_PROFILE` | Leave absent or set the managed flags to `0` when self-hosting. They are for Minddy-operated managed services, release distribution, or build infrastructure—not prerequisites for the open-source core. |

`SUPABASE_SERVICE_ROLE_KEY` is required when `NODE_ENV=production`. The
server installer always creates the AI-key, feedback-SSO, and scheduler
secrets. Git provider credentials are optional and remain operator-owned.
Secrets
must be at least 32 characters where the application validates them.

### Capacity recommendations

Treat these as resources available to minddy and Docker, not the machine's
total installed capacity.

| Route | Minimum | Recommended |
| --- | --- | --- |
| Single-user local minimal stack | 4 GB free RAM, 2 CPU cores, 10 GB free SSD | 8 GB free RAM, 4 CPU cores, 20 GB free SSD |
| Dedicated server with Supabase Cloud | 4 GB RAM, 2 CPU cores, 20 GB SSD | 8 GB RAM, 4 CPU cores, 40 GB or more SSD |
| Dedicated server with Supabase on the same host | 8 GB RAM, 4 CPU cores, 60 GB SSD | 16 GB or more RAM, 6 CPU cores, 100 GB or more SSD |

The same-host figures follow the [official Supabase Docker capacity guidance](https://supabase.com/docs/guides/self-hosting/docker).
The reference Compose profiles set memory ceilings, not reservations: 2 GB for
the application, at most 1 GB for each other service, and none for
PostgreSQL, which also gets `oom_score_adj: -500` and a 1 GB `/dev/shm`. A
leaking service is stopped alone instead of the kernel picking the database.
Under its 2 GB, Node.js sizes its heap at about 1.1 GB; crawling every public
page five times in a row levelled off at 750 MB.
The complete profile starts ten containers: PostgreSQL, Auth, PostgREST,
Realtime, Storage, the API gateway, the loopback database proxy, minddy, Caddy
and the scheduler. Like the local minimal stack, it leaves off Edge Functions,
image transformation (imgproxy) and the pooler (Supavisor), which minddy never
calls, and starts Studio and postgres-meta only through `minddyctl studio`
(MIN-1222). Measured at rest on minddy Cloud's preview server, the same stack
with the pooler, imgproxy and postgres-meta still running used about 1 GB.
Database, attachments, and backup storage grow over time; keep restorable
backups on separate storage.

### Storage quota

A self-hosted instance sells no plan, so its accounts have no storage quota
(MIN-1157); the per-file limits and the server's disk are what bound uploads.
The quota functions (`storage_quota_ok_for`, `account_storage_quota_allows`)
read `public.instance_storage_policy`: without a row they apply the plan
quotas, as minddy Cloud does; with a row every account's limit is its
`account_quota_bytes`, NULL for no limit. The server inserts that row, with no
limit, when it starts with `MINDDY_EDITION=self-hosted`
([`lib/server/instance-storage-policy.ts`](../lib/server/instance-storage-policy.ts)),
and never changes a row that exists. An instance updated from an earlier
release gets it at its first start. Never start a self-hosted server against
a minddy Cloud database (production or preview): the row would lift its
quotas until it is deleted.

### Numo conversations and routines

The reference server installation includes interactive Numo conversations and
scheduled routines. A request from the Numo page, the contextual floating
button, an in-product action, or a due routine enters the same conversation
path, and Numo answers with Minddy tools and the connected forges. Numo does not
run code: the reference profiles contain no container runner, and no service
receives the Docker socket.

The installer generates `CRON_SECRET`; the bundled scheduler uses it to call the
authenticated cron routes. Starting Numo from either the web or desktop app uses
the same server path, and no desktop application needs to stay online for
scheduled work.

An environment created by an earlier release may still contain
`AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, and
`AGENT_CONTROL_ORIGIN`, or the Vercel Sandbox variables `VERCEL_TOKEN`,
`VERCEL_TEAM_ID`, and `VERCEL_PROJECT_ID`. The application ignores them; delete
them when you next edit the environment file.

For a public service, set `MINDDY_PUBLIC_APP_URL` to one absolute HTTPS origin with
no path or trailing slash. It is used for invitation links, OAuth/MCP metadata,
and webhook callbacks. The supported single-user command sets it to
`http://localhost:6463`. The ordinary development command keeps its separate
`http://localhost:3000` fallback.

## Installation: local Supabase from a clean clone

Use this topology for development and evaluation. For release acceptance, use
the [tagged reference-profile procedure](self-hosting-clean-room.md) instead.
This local topology starts Docker services from the versioned
[`supabase/config.toml`](../supabase/config.toml).

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

The desktop app does not need these steps (MIN-1147): choose **Self-host
minddy** under its sign-in form (or **Connect to a Server…**), then **Install on
this computer**. It needs only Docker (Engine 27.0 or later) and the Supabase
CLI, and installs, updates or starts them: the Supabase CLI binary of the pinned
version, checked against the SHA-256 the app carries, in an app-owned
`toolchain` folder under the app's user data, and Docker Desktop
(signature-checked, macOS and Windows) or Docker Engine (Linux, one `pkexec`
prompt; sign out and back in afterwards). Nothing is cloned or built. The
instance lives in `instances/default` under the app's user data (`.env.local`,
the release's `supabase/` configuration, `instance.json`, logs and backups),
runs the release's server image pinned by digest in Docker, and has its own
Supabase project (`minddy_desktop_<8 hex>`), hence its own volumes, and its own
ports (54321/54322 or the next free block of 100). The bootstrap scripts ship
inside the app as a kit whose manifest digest the build injects
(`scripts/desktop-self-host-kit.mjs`); the app runs them in an Electron utility
process with `MINDDY_SELF_HOST_ROOT` set to the instance folder. Durable keys are
also sealed with `safeStorage`, so a reinstall over kept volumes reuses them. The
installer writes `ADMIN_EMAILS`, applies the migrations, starts the server and
scheduler containers, then creates the instance's owner in the local Supabase
(`owner@local.minddy.app`, administrator through `ADMIN_EMAILS`, named after the
computer's account) with a generated password kept in the system keychain; from
then on the app signs that account in by itself whenever the window shows this
instance, so there is no email or password to type. The installer also writes
`MINDDY_LOCAL_OWNER_ADMIN=1`: the server then waives the second factor for
administrators, but only on the self-hosted edition with a loopback
`MINDDY_PUBLIC_APP_URL` (`lib/local-owner-admin.ts`), and ignores the marker
with a warning anywhere else. Where it applies, two-factor authentication is not
offered (MIN-1164): the runtime configuration tells the browser
(`secondFactorWaived`), the security settings hide it, and
`POST /api/account/mfa` refuses to turn it on. The app signs its account in with
the password alone, and the database's pre-request check refuses that
first-level session once `mfa_enabled` is set, so a factor enrolled with an
earlier release is turned off with the service key before the app hands the
session over (`desktop/src/local-account.ts`). **Set my password** in the security settings gives
that account a password for a browser on the same computer and updates the
keychain copy. The same marker closes sign-ups (MIN-1163): the runtime
configuration carries `signupsClosed`, `POST /api/auth/signup` refuses, and the
app renders the instance's `supabase/config.toml` with `[auth] enable_signup =
false` (the owner is created through Auth's admin API, which ignores it), and
restarts a running stack that still accepts sign-ups. After **Sign out**, the
tab's session storage keeps a marker (`lib/desktop/local-sign-out.ts`) so the
sign-in page shows a signed-out screen instead of signing straight back in; a
sign-in that does not finish within 30 seconds ends on a retry, never on an
endless loading screen. A failed step says why in plain words when it recognizes the
cause (`lib/desktop/local-docker.ts`); **Try again** resumes without downloading
again.

When the app ships a new release, the next start asks whether to update the
instance. An update is a backup through the ops image (`backup`, the MIN-1145
archive format), the new image, the migrations, the start and `/api/health`, and
back to the previous image if it does not answer. **Later** (until the app quits)
and **Skip this version** (until the app ships another release) start the
instance on its own image without applying the new migrations; **Update to minddy
X…** in the native menu updates it on demand. The PostgreSQL major version recorded for the
instance never changes. The native **minddy > Local Instance** menu restarts,
backs up, restores (ops image `backup-open` and `restore-database`, into a new
Supabase project so the current volumes stay; the restored instance runs the
app's release), exports a redacted diagnostic
and uninstalls, keeping or deleting the data. A desktop release build reads the
pinned images from the release's `minddy-vX-container.txt` and
`minddy-vX-ops-container.txt` (`scripts/desktop-release-images.mjs`). An
instance that an app release up to 0.50 installed as a clone is adopted at its
next start with the same project, ports and keys, and goes through the update
steps. A clone you prepared yourself keeps its own accounts and normal sign-in.

For a clone you prepared yourself, open the native **minddy** menu, press
**Alt** first on Windows or Linux, and choose **Connect to a Server… > Use an
existing installation > On this computer**. Select the cloned folder. The desktop app invokes `self-host:local --no-open`, checks the
dedicated port, bootstraps the minimal Supabase stack, builds minddy when needed,
waits for `/api/health`, and opens sign-up in its own window. It remembers the
folder for later launches. Quitting minddy stops both the application and its
local Supabase backend; reopening minddy starts both again.

The app-owned launcher binds minddy to loopback on port `6463`, validates
migration names and order, applies migrations, reconciles Storage, and writes
only missing `.env.local` values, except the local stack's keys described
below. The minimal profile leaves unused Supabase services stopped. If startup
fails, the server choice page shows the error; run the launcher in a terminal,
as described below, to read its full output.

### What the local stack exposes, and with which secrets

`supabase start` alone signs its API keys with a JWT secret every copy of the
Supabase CLI shares, and publishes its ports on every interface. Local mode of
`pnpm bootstrap:supabase` (which `self-host:local` runs) replaces both
([`scripts/local-supabase-secrets.mjs`](../scripts/local-supabase-secrets.mjs)):

| What | Where it lives | Notes |
| --- | --- | --- |
| JWT secret, `anon` and `service_role` keys signed with it, `sb_publishable_…` and `sb_secret_…` keys | `.env.local`, as `SUPABASE_AUTH_JWT_SECRET`, `SUPABASE_AUTH_ANON_KEY`, `SUPABASE_AUTH_SERVICE_ROLE_KEY`, `SUPABASE_AUTH_PUBLISHABLE_KEY`, `SUPABASE_AUTH_SECRET_KEY` | Generated once per installation. The CLI reads these names from the environment and from `.env.local`; the bootstrap also passes them to every CLI command. `MINDDY_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are kept equal to them. |
| Docker network `minddy_local` | `SUPABASE_NETWORK_ID` in `.env.local` | Created with `com.docker.network.bridge.host_binding_ipv4=127.0.0.1`. Docker Desktop ignores that option, so the bootstrap also gives each published port `127.0.0.1` itself: on macOS and Linux it runs the Supabase CLI with a `docker` wrapper first on `PATH`; on Windows, where the CLI only starts `docker.exe`, it points `DOCKER_HOST` at a Docker API proxy of its own (`scripts/docker-loopback-proxy.mjs`) that rewrites container creation: the API (54321), PostgreSQL (54322) and, in the full profile, Studio and Mailpit stay on the loopback. If a port is still published beyond the loopback after a restart, the bootstrap stops the stack and fails. A network named by hand is kept, and its ports are checked. |
| PostgreSQL password | Fixed by the Supabase CLI: `postgres` | The CLI offers no setting for it. Publishing on the loopback keeps the database off the network; programs on the same computer can still reach it. |

After `supabase start`, the bootstrap inspects the running containers and
restarts the stack once (`supabase stop` keeps the Docker volumes) when Auth
still signs with another JWT secret, when a container publishes a port beyond
the loopback, or when TOTP is off although `supabase/config.toml` turns it on.
A container that still publishes beyond the loopback after that restart, as
with a container engine that ignores the network option, is reported in the
output. If `supabase status` then reports keys other than the installation's,
the bootstrap stops: the CLI did not apply them.

An instance started before this change gets new keys at its first start with
it. Sessions signed with the old secret stop working; the desktop app's managed
account signs in again by itself. For instances it installed, the desktop app
writes the keys, creates the network and stops a stack still running with the
old keys before the launcher starts
([`desktop/src/local-stack-secrets.ts`](../desktop/src/local-stack-secrets.ts)),
so a clone pinned to an earlier release is fixed too.

For troubleshooting only, `pnpm self-host:local` can run the same launcher in a
terminal. Stop that process with `Ctrl+C` before returning to **Use an existing
installation › On this computer**; the desktop app refuses to claim a server owned by another
process. `--keep-backend` deliberately leaves Supabase allocated and is not part
of the normal desktop flow.

The launcher serves the build as the release image does: it copies
`.next/static` and `public/` into `.next/standalone` and runs
`node .next/standalone/server.js` on `127.0.0.1`. That server reads no `.env*`
file of the clone, so the launcher loads them itself, in the order
`next start` uses (`.env.production.local`, `.env.local`, `.env.production`,
`.env`, under the shell's values), and sets `__NEXT_PROCESSED_ENV` so the
copies in `.next/standalone` stay out.

The launcher builds the app again when the version or, in a Git checkout, the
commit changes, or when `.next` holds no standalone server. The build does not depend on the address it is served at (the
release image runs one build anywhere), so every instance of a clone shares
`.next`. Local edits that are not committed keep the previous build;
`--rebuild` forces a new one.

### A second instance from a clone

`pnpm self-host:local -- --instance <name>` (MIN-858) runs a separate instance
beside the clone's own stack and the desktop app's, without editing the
repository ([`scripts/local-instance.mjs`](../scripts/local-instance.mjs)):

- Its folder is `.minddy/instances/<name>/` in the clone, ignored by Git. It
  holds `instance.json` (the ports), the instance's `.env.local`, and a
  `supabase/` folder with the repository's migrations and email templates,
  copied at each start, and `config.toml` rendered for the instance. The
  launcher sets `MINDDY_SELF_HOST_ROOT` to the folder before it loads the
  bootstrap, as the desktop app does, so the Supabase CLI works there.
- Its Supabase project is `minddy-<name>`: the hyphen keeps it apart from a
  clone's `minddy` and from the desktop app's `minddy_desktop_<8 hex>`, so it
  never shares their containers or volumes. The name alone makes the project,
  and volumes belong to the whole machine: a new instance is refused when
  Docker already holds volumes of its project, such as another clone's or
  worktree's instance of the same name.
- Its ports are chosen at the first start and kept: a block of three Supabase
  ports (shadow, API, database) from 55320 upwards, starting at a block derived
  from the name, plus an app port of 6463 plus the block's index, or `--port`.
  The desktop app fills blocks from 54320 upwards, so the two rarely meet; a
  block is kept only when its ports are free, and never when another instance
  of the clone recorded them, even stopped. `auth.site_url` follows the app
  port.
- Its server pins the session cookie to the project
  (`MINDDY_PUBLIC_SUPABASE_PROJECT_REF=minddy-<name>`, unless its `.env.local`
  sets one). Browsers ignore the port, so every instance on `127.0.0.1` would
  otherwise share `sb-127-auth-token`, and signing in to one would sign the
  other out.
- The server runs with the instance's `.env.local` only. The build would also
  load the clone's `.env.local`, usually a developer's, pointing at another
  database; the launcher sets `__NEXT_PROCESSED_ENV`, Next's own marker for an
  already loaded environment, which keeps every `.env*` file of the clone out.
  A tooling test checks that `@next/env` still honours it.

`--instance <name> --stop` stops a stack left running with `--keep-backend`.
`--instance <name> --destroy` asks for the name (or `--yes`), runs
`supabase stop --project-id minddy-<name> --no-backup`, removes any volume of the project that remains,
then deletes the folder; it keeps the folder when a volume could not be
removed, so the keys never go while data written with them stays. Both name
the project: without it, the CLI takes the first `supabase/config.toml` it
finds upwards, the clone's own when the instance's is missing. Neither option
touches a stack that has no name.

To reset an evaluation stack, explicitly destroy its local data and bootstrap it
again:

```bash
supabase db reset --local
pnpm bootstrap:supabase
```

`supabase db reset --local` is destructive. It is not an update or recovery
procedure for a running instance.

## Installation: one command on a server

`deploy/self-hosted/install.sh`, attached to every release and served at
`https://www.minddy.app/install.sh` (a redirect to the latest release asset),
installs either reference profile on a Linux server whose only prerequisite is
Docker:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh
```

When Docker is missing on Debian or Ubuntu, the script offers to install
Docker Engine from `download.docker.com` with Docker's documented apt
procedure (`--install-docker` accepts without asking; with neither the flag nor
a terminal it stops). It checks the repository key against Docker's published
fingerprint before apt trusts it, and refuses when `docker.io`, Podman, a Snap
Docker or another conflicting package is installed. Other distributions get
the link to Docker's installation guide. It never upgrades an existing Docker.

The script checks Docker and Compose, downloads `minddy-self-hosted.tar.gz`
from the release and verifies its Sigstore bundle with Cosign (the host binary
when present, otherwise the digest-pinned Cosign image) against the
`release.yml@refs/heads/production` identity before unpacking it. It places the
release in `/opt/minddy/releases/v<version>`, points `/opt/minddy/current` and
`/usr/local/bin/minddyctl` at it, then runs `minddyctl install` with its
arguments. `MINDDY_VERSION=vX.Y.Z` pins the release; `install.sh` itself has a
`.sigstore.json` so an operator can verify it before running it, as the
installation wizard and the manual show.

`minddyctl` is a POSIX shell script; every step that needs Node.js runs in the
`minddy-ops` image that `release.env` in the bundle pins by digest:

| Command | What it does |
| --- | --- |
| `install` | Asks the questions in a networkless ops container, writes `/etc/minddy/minddy.env` (`0600`), `minddy.env.app` and `minddyctl.conf`, pulls the images, starts the stack and runs the bootstrap |
| `adopt` | Takes over an instance installed from a clone, without changing it (`install.sh --adopt` places the release first) |
| `up`, `down`, `status`, `logs` | Compose operations on the installed profile; `up` rewrites `minddy.env.app` and removes the containers of the on-demand services (complete profile) |
| `studio`, `studio stop` | Starts or stops Supabase Studio and postgres-meta on the loopback maintenance port (complete profile) |
| `signing-key rotate`, `signing-key retire` | Replaces the key that signs sessions, then stops accepting the previous one (complete profile, see [Session signing keys](self-hosting-operations.md#session-signing-keys)) |
| `migrate` | Applies pending migrations from the ops container |
| `doctor` | Runs the doctor with the Compose state and Docker data-root facts the container cannot see |
| `update` | Moves to the next published release: verified download, backup, new image pins, migrations, start and check, with an automatic return to the previous release on failure (`--check` only reports the next release) |
| `rollback` | Returns to the release before the last update, keeping the data |
| `version` | Prints the installed release |

The ops service never receives the Docker socket. `minddyctl` runs Compose on
the host and starts the ops container on the `maintenance` network (full
profile) or `app_egress` (managed profile).

Migrations run through `scripts/self-hosting-migrate.mjs` (`pnpm
self-host:migrate`), which reads and writes
`supabase_migrations.schema_migrations` as the Supabase CLI does: each pending
file runs in one transaction with its history row, so an instance can move
between the CLI and the runner. `pnpm bootstrap:supabase -- --db-url` uses the
same runner.

The application container reads `/etc/minddy/minddy.env.app`, which the
installer and `minddyctl up` derive from `minddy.env` without the database
password, the PostgreSQL URL and the Supabase-only secrets. New installations
turn `MINDDY_CONFIG_OVERRIDES` on.

The installer does not change the release of an installed server: when
`/etc/minddy/minddyctl.conf` exists and `/opt/minddy/current` holds another
release, it stops before unpacking anything and points to `minddyctl update`
(see [updates of a minddyctl server](self-hosting-operations.md#updates-of-a-minddyctl-server)).
`install.sh --update` covers a server whose `minddyctl` has no `update` yet,
and one whose 0.60.0 installation stopped before its backup passphrase was set.
Backups and restores
are `minddyctl backup` and `minddyctl restore`: installation asks for the
backup passphrase and turns on a daily backup, and `install.sh --restore
<archive>` rebuilds an instance on a new server (see
[hot backups and restores](self-hosting-operations.md#hot-backups-and-restores-of-a-minddyctl-server)).

## Installation: Supabase Cloud or self-hosted Supabase

### Guided reference-profile installation

Do not install v0.11.0: its published profiles never become healthy (see
[release v0.11.0](#release-v0110)).

For either versioned Compose profile, use the guided installer from the release
directory. It asks for the deployment mode, app address, administrator, and
only the optional capabilities that should be enabled. It generates distinct
secrets, creates `/etc/minddy/minddy.env` with mode `0600`, pulls and starts
the selected stack, and runs the existing idempotent Supabase bootstrap. The
environment file lives outside the release directory, so every later release
reads the same file; `--env-file` selects another path. Create its folder once,
as an administrator. The bootstrap applies migrations and checks the database
with `psql`: the installer stops before writing anything when it is missing.

```bash
sudo install -d -m 0700 -o "$(id -un)" /etc/minddy
pnpm self-host:install
```

For non-interactive automation, pass every required input explicitly. Supabase
Cloud mode requires credentials for a project on `supabase.com`; full mode requires
the pinned upstream checkout and a PostgreSQL connection that is reachable by
the host running the bootstrap.

```bash
pnpm self-host:install -- --non-interactive --mode managed \
  --app-url https://tickets.example.com --admin-email ops@example.com \
  --supabase-url https://project.supabase.co --anon-key '...' \
  --service-role-key '...' --db-url 'postgresql://postgres:...@db.example.com:5432/postgres' \
  --image 'ghcr.io/mangue-dev/minddy@sha256:replace-with-the-release-digest'
```

A server on a trusted home or office network does not need a domain. Use its
private IPv4 address with either Supabase Cloud or the complete Supabase stack,
and do not forward its ports on the router. The lower-memory Cloud example is:

```bash
pnpm self-host:install -- --non-interactive --mode managed \
  --app-url http://192.168.1.50 --admin-email ops@example.com \
  --supabase-url https://project.supabase.co --anon-key '...' \
  --service-role-key '...' --db-url 'postgresql://postgres:...@db.example.com:5432/postgres' \
  --image 'ghcr.io/mangue-dev/minddy@sha256:replace-with-the-release-digest'
```

Private HTTP is accepted only for localhost and private IPv4 addresses. To run
Supabase on that same private server, fetch the pinned upstream checkout and use
full mode without `--supabase-host`:

```bash
node scripts/fetch-official-supabase.mjs --destination /srv/minddy/supabase
pnpm self-host:install -- --non-interactive --mode full \
  --app-url http://192.168.1.50 --admin-email ops@example.com \
  --supabase-dir /srv/minddy/supabase \
  --image 'ghcr.io/mangue-dev/minddy@sha256:replace-with-the-release-digest'
```

This exposes minddy at `http://192.168.1.50` and the Supabase API at
`http://192.168.1.50:8000`. Restrict inbound TCP ports 80 and 8000 to the
trusted LAN, keep 443 closed unless it is otherwise needed, and never forward
80, 443, or 8000 on the router. A domain and HTTPS can be added later using the
operations runbook.

Authentication email is optional. Without it, the instance runs
[without Auth mail](self-hosting-auth.md#run-without-auth-mail): sign-up needs no
confirmation and administrators create password reset links. To send it, set up
SMTP. The upstream template's `SMTP_HOST=supabase-mail` is a placeholder; the
production profile does not provide an inbox. First add `--skip-start` to
generate the protected environment, then edit its `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USER`, `SMTP_PASS`, `SMTP_ADMIN_EMAIL`, and `SMTP_SENDER_NAME` with your
provider's settings. Keep `ENABLE_EMAIL_AUTOCONFIRM=false`. Rerun the same
installer after configuration.
Optional `application-email` notifications do not configure Auth email. An
isolated, free confirmation inbox is documented only for the
[disposable acceptance test](self-hosting-clean-room.md#local-confirmation-mailbox-disposable-full-profile-test-only).

Before supplying `--image`, download the matching GitHub Release assets, verify
`SHA256SUMS`, and copy the `reference` value from `release-manifest.json`. The
option accepts only the immutable official GHCR digest, never a moving tag. The
installer never replaces an existing `.env` or changes its image pin. A later
invocation reuses that file and safely repeats Compose pulls, `up`, migrations,
and bucket reconciliation; it does not rotate data-encryption or cron secrets. Public
DNS, firewall ports 80 and 443, Supabase provisioning, and a restorable
backup policy remain operator responsibilities. The scheduler starts as a core
service; managed AI, billing, analytics, email, Git hosting, and
other external integrations remain off unless configured deliberately.

The guided page and installer expose only two optional self-host choices:
`application-email` and `web-push`. Repeat `--enable <feature>` in
non-interactive commands. GitHub and GitLab need no setup: they connect from
within the app through the managed forge relay, and `--no-forge-relay` opts
out for deployments that must never contact minddy infrastructure. The
installer generates only the internal secrets required by those choices and
leaves external provider credentials blank for the operator to supply.
Stripe billing, PostHog analytics, Minddy-managed AI, and APNs release credentials are intentionally not offered as
initial self-host options.

Run the read-only diagnostic after installation and after maintenance. It
redacts credentials while checking configuration, compatibility, containers,
DNS/TLS, app health, scheduler state, disk space, and—when a database
URL is supplied—migrations and Storage.

```bash
pnpm self-host:doctor -- --mode managed --db-url 'postgresql://postgres:...@db.example.com:5432/postgres'
```

### Connect the desktop app to this instance

The native application menu is the source-selection and recovery surface on
macOS, Windows, and Linux. It remains available even when the selected server
cannot load. On macOS, open the global **minddy** menu. On Windows or Linux,
press **Alt** to reveal the hidden menu bar, then open **minddy**.

- Choose **Connect to a Server… › Use an existing installation**, enter the
  minddy application origin (for example, `https://tickets.example.com`) in
  **Server address**, and select **Connect**. Servers require HTTPS; HTTP is
  accepted only for localhost (`localhost`, `127.0.0.1`, `[::1]`). Expose a
  server on a private network over HTTPS, for example through a reverse proxy
  with a certificate.
- Choose **On this computer** on that screen only when the data source is a
  local clone. Stop any terminal-owned `pnpm self-host:local` process
  first, then select the clone's root folder; the app owns the local minddy and
  Supabase lifecycle from that point.
- Choose **Use minddy Cloud** from the same **minddy** menu to remove the custom
  source and return to Minddy Cloud.

The selected source is stored on that computer. Cookies are not copied between
Minddy Cloud and a self-hosted server, so the first switch can require signing
in or creating an account on the selected instance. An instance installed with
**Install on this computer** is the exception: the app signs its local account
in by itself.

The update, backup, and restore entry points are safety gates for the operation
runbook. They verify the inputs they can safely verify but never guess a Storage
backend or overwrite configuration or a restore target.

```bash
pnpm self-host:backup -- --backup-dir /mnt/backup/minddy/20260819T120000Z-v0.10.19
pnpm self-host:update -- --from-release v0.10.19 --to-release v0.10.20 \
  --backup-dir /mnt/backup/minddy/verified-v0.10.19
pnpm self-host:restore -- --backup-dir /mnt/backup/minddy/verified-v0.10.19 \
  --confirm-blank-target
```

First provision the Supabase project or self-hosted stack. Its API/Auth,
Storage, Realtime, and PostgreSQL endpoint must be reachable from the
application host. Use a database URL for a role allowed to apply migrations.

Export the transient inputs in a protected shell, then run the same bootstrap:

```bash
export MINDDY_PUBLIC_APP_URL='https://tickets.example.test'
export MINDDY_PUBLIC_SUPABASE_URL='https://supabase.example.test'
export MINDDY_PUBLIC_SUPABASE_ANON_KEY='...'
export SUPABASE_SERVICE_ROLE_KEY='...'
export SUPABASE_DB_URL='postgresql://postgres:...@db.example.test:5432/postgres'
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL"
```

The script does not derive API keys from a database URL. It verifies required
Supabase schemas, the `extensions.vector` extension, Realtime publication,
application configuration, buckets, and Storage policies. Buckets are managed
through the Storage API because a PostgreSQL schema dump does not create their
object-store backing data.

Install the produced `.env.local` values into the application host's secrets
manager, add `MINDDY_PUBLIC_APP_URL` and identity values, then start the
official release image. First follow [release verification](container-image.md#verify-a-published-image)
to set `IMAGE` to the verified digest in this shell:

```bash
docker run --env-file /etc/minddy/minddy.env \
  --publish 127.0.0.1:3000:3000 \
  "$IMAGE"
```

Build the image without operator-specific public settings. Changing a
`MINDDY_PUBLIC_*` value requires a restart, not a rebuild.

## Reference Docker Compose profiles

The versioned profiles in
[`deploy/self-hosted/`](../deploy/self-hosted/) turn the official release image
into two supported deployment paths:

- `compose.managed.yml` runs minddy behind Caddy with an operator-provided
  Supabase project; and
- `compose.full.yml` overlays minddy, Caddy, and scheduled jobs on the
  exact official Supabase Docker revision recorded in the compatibility matrix.

The full profile does not copy Supabase into this repository. Fetch its pinned
upstream Docker directory with `scripts/fetch-official-supabase.mjs`, combine it
with the profile as shown in that directory's README, and keep every upstream
service image unchanged. Public paths expose only Caddy ports 80 and 443; a
private full-stack path additionally exposes Caddy port 8000 to its LAN. The
full profile binds PostgreSQL to loopback for bootstrap and maintenance.
They use health checks and start scheduling and server-side agent execution by
default. The README also documents automatic Caddy TLS and the loopback option
for an existing TLS load balancer.

## Production configuration outside the repository

The following Supabase settings are not controlled by SQL migrations and must
be recorded in your platform configuration:

- Auth Site URL: the same value as `MINDDY_PUBLIC_APP_URL`.
- Auth redirect URLs: `<app-origin>/auth/callback` plus any intentional preview
  callback origins.
- Auth SMTP and templates: copy the versioned templates in
  `supabase/email-templates/`, use an operator-controlled sender/domain, and set
  `MINDDY_AUTH_EMAIL=1` so minddy relies on them. Without SMTP, leave it unset
  and the instance runs without Auth mail.
- Social sign-in providers: configure their client IDs and secrets in Supabase,
  not in the Next.js environment.
- Auth password, session, MFA, and rate-limit policy: start from
  [operator Auth configuration](self-hosting-auth.md) and adapt it to your own
  risk policy.

## Scheduled jobs

The job list lives in [`lib/scheduled-jobs.ts`](../lib/scheduled-jobs.ts);
[`vercel.json`](../vercel.json) must match it, which
`lib/scheduled-jobs.test.ts` checks. The reference server installer generates
`CRON_SECRET` and starts the scheduler,
[`deploy/self-hosted/scheduler.mjs`](../deploy/self-hosted/scheduler.mjs). It
holds no list of its own: every minute it asks `GET /api/cron/schedule` which
jobs are due, calls each due path, and reports the run with
`POST /api/cron/schedule`. A job is due when its latest scheduled time (UTC) is
later than its last recorded run, so a pass missed while the host slept or the
scheduler was stopped runs once when it starts again, never once per missed
occurrence. A failed run does not cover its occurrence: it is retried 15
minutes later, then after as long as it has been failing (`failingSince` in
the record), until it succeeds or the next occurrence comes. An occurrence still running is not called twice; a job due every
minute still gets one call per minute. Runs are recorded per job in
`app_config` (`scheduled_job_run:<name>`, service role only), which feeds
**Scheduled jobs** in the admin dashboard. Routines keep their own rule:
`claimRoutine` runs a missed occurrence once and moves on to the next one.

`pnpm self-host:local` passes `--enable scheduler` to the bootstrap, so the
clone's `.env.local` gets a `CRON_SECRET`, and runs the same scheduler beside
the server, against `http://127.0.0.1:<port>`. It stops with the server, and
exits on its own when the launcher's IPC channel closes. A local instance
therefore runs its jobs only while it runs, and catches up once on the next
start.

Custom deployments may run that script with `CRON_SECRET` and
`MINDDY_SCHEDULER_URL`, or invoke the paths and schedules of the list from an
equivalent scheduler, which then catches nothing up and reports nothing to the
dashboard. Each request must include:

```text
Authorization: Bearer <CRON_SECRET>
```

Do not log that header. Keep the scheduler disabled during maintenance and
restore; re-enable it only after the application and Supabase checks pass.

## Existing instances with pre-baseline migration history

New instances apply the baseline and initial-data migrations directly. An older
instance that already applied the historical migration set must not run `db
push` until its migration history has been repaired. Take a restorable backup,
verify schema drift, and perform this maintenance-window-only procedure:

```bash
pnpm repair:squashed-migrations -- --linked
pnpm repair:squashed-migrations -- --linked --apply
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL"
```

If the older instance has manually applied SQL, first compare it with the
baseline and create a versioned migration for intentional differences. Use the
explicit `--allow-manual-schema` mode only after reading its displayed
fingerprint and backup warning.

## Verify and troubleshoot installation

Verify a remote instance without changing its schema:

```bash
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```

For local verification, run `pnpm verify:supabase --local`. Common failures:

- Missing Docker or Supabase CLI: install the missing prerequisite, then rerun
  the idempotent bootstrap.
- Missing remote API values: set all three Supabase variables; the database URL
  alone is insufficient.
- Bucket verification error: preserve the error, check the Storage service and
  service-role key, then rerun bootstrap. Do not delete a non-empty `avatars`
  bucket merely to clear the warning.
- Application starts with the wrong public URL: correct
  `MINDDY_PUBLIC_APP_URL`, then restart the container.

For updates, backups, restores, rollback decisions, and the wider diagnostic
table, continue with [the operations runbook](self-hosting-operations.md).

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

The desktop app's built-in local installer (**Install on this computer**) writes
`MINDDY_CONTENT_ENCRYPTION_ENABLED=true` and the root key into the clone's
`.env.local` itself, before the bootstrap runs, and keeps a copy of the root key
in the system keychain (`safeStorage`). A reinstall that starts from an empty
`.env.local` reuses that copy, because the local Supabase volumes outlive the
installation folder. Releases up to 0.50 left app-installed instances with
encryption off: their bootstrap took the file the installer had already written
for an earlier installation. At the next start of an instance it installed
(`.git/minddy-desktop-install`), the app turns encryption on, keeps the saved
root key, adds a `CRON_SECRET`, and calls `/api/cron/encryption-maintenance`
in bounded passes until one finds nothing left. The scheduler runs that job
once an hour, so the app runs these passes at every start; the window stays
usable meanwhile, a notification reports the end of the first catch-up, and
the outcome is kept in `local-encryption.json` in the app's data folder.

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
holds `MINDDY_PUBLIC_SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`) stays disabled
until deliberately configured; a file with other values only, such as the
administrator written before the first bootstrap, counts as a new installation.
A missing root on an enabled instance blocks installation and must be
recovered. For a deliberate mode change, preserve the root, update the flag in
the protected environment and restart the application. Turning encryption off
never decrypts or permits plaintext writes to already protected data. Replacing
a root requires the guarded offline rewrap procedure in
`docs/security/encryption/root-key-rotation.md`. Rehearse database, Storage and
matching-key recovery in an isolated environment, and protect retained backups.


## Release v0.11.0

The published v0.11.0 profiles do not reach a healthy state: their
`agent-runner` image lacks `agent-runner-storage.mjs`, the deployment template
still records `MINDDY_RELEASE=0.10.30`, the scheduler omits
`/api/cron/numo-turns`, and the offline function compiler expects jose 6.2.3
while the frozen dependency resolves to 6.2.12. Install a later release
instead. Move an existing v0.11.0 instance to a later release with the update
procedure and start it with `--remove-orphans`, which removes the retired
runner; do not mount runner files or weaken container isolation to keep it.
