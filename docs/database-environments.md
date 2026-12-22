# Database environments

Minddy Cloud runs two databases. Preview and production never share one, so
a migration under test cannot change production data.

| Environment | Origin | Git branch | Supabase | Receives migrations |
| --- | --- | --- | --- | --- |
| Production | `www.minddy.app` | `production` | project `minddy` (`cmzrlbnlytvgnomzgmqf`) | only from the protected `Promote production` workflow, at release |
| Preview | `preview.minddy.app` | `main` | the full self-hosted stack on the preview server, API at `preview-auth.minddy.app` | during development, by the author of the migration, and at each deployment of `main` |
| Local | `localhost` | any | `supabase start` (Docker) | `npm run bootstrap:supabase` |

Since 2026-12-21 the preview runs on its own server (MIN-654): the `cloud`
edition of the application with the full self-hosted profile, including its
own PostgreSQL, Auth, Storage, Realtime and `scheduler`. Each push to `main`
deploys there ([releases](releases.md#branch-contract)). The persistent
`preview` branch of the `minddy` Supabase project (`dehkvxlygczjbnbubffn`)
served preview until then; its data was copied to the server, and it no
longer receives migrations or traffic until it is deleted. Keep the Supabase
GitHub integration disabled on the project: it would push migrations to
production on every merge to `production`, outside the approval gate.

Development, verification and pull request evidence use the preview
database: a local `.env`, the capture scripts and the test accounts all point
there. The `.env` names the preview API (`https://preview-auth.minddy.app`,
with `MINDDY_PUBLIC_SUPABASE_PROJECT_REF=dehkvxlygczjbnbubffn` so the session
cookie keeps its name) and the preview server's keys. PostgreSQL is not exposed
on the internet: it is reached through an SSH tunnel to the server's loopback
database proxy (`database-access`, port 54322 on the server), with the
database URL kept in the `.env` as `MINDDY_PREVIEW_DB_URL`. Pick a free local
port for the tunnel: a local self-hosted instance already uses 54322. Production is read only to diagnose an incident, and is written only by
the release.

## Moving a migration from preview to production

1. **Write** a timestamped file under `supabase/migrations/`. Its version must
   be unique and later than every applied version:
   `ls supabase/migrations | sed 's/_.*//' | sort | uniq -d` must print
   nothing (`lib/schema-guardrails.test.ts` enforces it). Two files sharing a
   version leave one of them pending forever without an error.
2. **Apply it to preview.** Open the tunnel, then run the migration runner
   of the self-hosted edition with the preview URL, first as a dry run:

   ```bash
   ssh -f -N -L 55432:127.0.0.1:54322 <preview server>
   export MINDDY_DB_URL="$(sed -n 's/^MINDDY_PREVIEW_DB_URL=//p' .env)"
   node scripts/self-hosting-migrate.mjs --dry-run   # only the new file is listed
   node scripts/self-hosting-migrate.mjs
   ```

   The runner records each file in `supabase_migrations.schema_migrations`,
   as the Supabase CLI does. Verify the objects on preview. A migration not
   applied by hand is applied by the deployment of the merge, before the new
   application starts.

   Until the pull request merges, `main` does not ship the migration. The
   preview server (`MINDDY_APP_ENV=preview`) accepts this: its deployments name
   the versions ahead in their log, leave them applied and continue. Any other
   server refuses to deploy a release older than its database. The runner
   refuses too when run from a branch that lacks a version applied from
   another: bring that branch up to date once the other one has merged.
3. **Open the pull request.** Its description states that the migration is
   applied to preview and how it was verified there. Merging into `main`
   deploys preview against a database that already has the schema.
4. **Release.** `Promote production` applies every pending migration after the
   `cloud-production` approval and before it fast-forwards `production`. The
   step checks for duplicate versions, records the `supabase db push
   --dry-run` plan in the job summary, then runs `supabase db push` against the
   `PRODUCTION_DATABASE_URL` secret of the `cloud-production` environment
   (the session pooler connection string, because GitHub runners have no IPv6
   route to the direct database host). Vercel then builds the promoted SHA,
   whose preflight finds the new schema.

   Once production runs on its own server, no migration leaves the GitHub
   runner any more: the deployment command applies them on the server, after a
   snapshot of the database and before the new application starts. See
   [promotion to the production server](releases.md#promotion-to-the-production-server).

Never run `supabase db push`, `supabase db reset` or a `--linked` write against
production by hand, and never relink the local CLI to production to apply a
migration.

### Keep migrations backward compatible

Between the migration step and the end of the Vercel deployment, the code
already serving production runs against the new schema. A failed deployment
leaves it there longer. Each migration must therefore work with the
previous release:

- add tables, columns, functions and policies before the code that uses them;
- remove or rename in a later release, once no deployed code reads the old
  shape. A column dropped before its readers are gone turns their queries into
  PostgREST errors, which many reads surface as empty lists;
- make a new `NOT NULL` column nullable or defaulted first, and backfill it in a
  separate step.

A migration that fails in `Promote production` stops the promotion before
`production` moves: production keeps its code, and the database keeps the
statements committed before the failure. Fix it with a new migration on
`main`; do not edit an applied file.

## Refreshing the preview database

Preview drifts from production as abandoned migrations and test data
accumulate. Before each release, compare the two histories: the preview's
(`node scripts/self-hosting-migrate.mjs --status` through the tunnel) and the
job summary of the last `Promote production` run. Preview may be ahead by the
migrations waiting for the next release, never behind. `--status` lists as
`ahead` each applied version absent from `supabase/migrations/`: it belongs to
an open pull request, or it is an abandoned migration to clean up.

- **An abandoned migration** applied to preview but removed from the branch:
  revert its objects on preview with SQL, then delete its row from
  `supabase_migrations.schema_migrations`.
- **A full refresh** rebuilds preview from the repository: replace the preview
  server's database with an empty bootstrap of the self-hosted edition, then
  replay the capture world (`captures/world/seed/`, see the `capture-world`
  skill), recreate the capture admin
  (`node captures/world/admin-account.mjs --apply --reset`) and refresh the
  saved sessions. The server's operations runbook, kept outside this
  repository, holds the commands.

Preview never receives a copy of production data. A copy would make preview a
production data store and would need the production encryption root key.

## Deployment configuration

Vercel builds production only: `git.deploymentEnabled` in `vercel.json`
enables Git deployments for the `production` branch alone, so pushes to `main`
and pull requests no longer produce Vercel preview deployments. Production's
variables stay on Vercel until production moves to its own server too.

| Variable | Production (Vercel) | Preview (server) |
| --- | --- | --- |
| `MINDDY_PUBLIC_SUPABASE_URL`, `MINDDY_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | production project | the preview server's API and keys |
| `MINDDY_DATA_ROOT_KEY`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `GIT_STATE_SECRET`, `GITLAB_TOKEN_ENCRYPTION_SECRET`, `CRON_SECRET` | production values | independent values, carried over from the preview branch |
| `MINDDY_PRODUCTION_SUPABASE_URL` | production project URL | unset |
| `MINDDY_PUBLIC_SUPABASE_PROJECT_REF` | `cmzrlbnlytvgnomzgmqf` (custom domain) | `dehkvxlygczjbnbubffn` (keeps the session cookie name) |
| `MINDDY_APP_ENV` | unset (`VERCEL_ENV` decides) | `preview` |

Production's project URL is its custom domain, `https://auth.minddy.app`
([custom API domain](auth-supabase-config.md#custom-api-domain-production)),
which is why it also declares its project ref.

The encryption secrets protect data stored in one database. Independent preview
values keep a leaked preview variable from opening production data or backups.
`MINDDY_PRODUCTION_SUPABASE_URL` declares which database is production:
`npm run check:deployment-db` refuses a production build that targets another
database. Compare `/api/runtime-config` on both origins after a change; their
`supabaseUrl` values must differ.

The preview server's Auth takes its settings from its environment files: SMTP,
`SITE_URL` (`https://preview.minddy.app`), the redirect allowlist and the
sign-in providers. See [the Auth configuration record](auth-supabase-config.md#the-preview-server).

## What preview does not run

- **Vercel crons** run on production only. Preview runs the same list from its
  `scheduler` service instead (see [Scheduled jobs on preview](#scheduled-jobs-on-preview)).
- **Forge and Stripe webhooks** target production. Pull request
  synchronization, forge mentions and Stripe events reach preview only through
  a separately registered app or test-mode endpoint.
- **The public changelog** is published to production Storage. Set
  `MINDDY_CHANGELOG_URL` on preview to read production's public changelog, or
  preview shows the bundled history: every release synchronized into the
  repository after its publication (`npm run changelog:sync-history`).
- **Accounts are separate.** A production account does not exist on preview.
  The desktop app therefore has no preview channel (MIN-765): it opens
  production, and the team opens preview in a development shell with
  `MINDDY_DESKTOP_ORIGIN=https://preview.minddy.app`.

## Demo forge

Forge webhooks do not reach preview, and a real repository brings real pull
requests into a shared database. To test the pull request screens there,
preview and local development offer a demo forge (MIN-1094): a GitHub or
GitLab connection recorded like a real one, whose repositories and pull
requests live in minddy's database.

- **Where it exists.** `MINDDY_DEMO_FORGE=true` turns it on, and a Vercel
  production deployment (`VERCEL_ENV=production`) ignores the variable. Set it
  in the preview server's environment file and in a local `.env`, never on
  production. A server that declares `MINDDY_APP_ENV=production` also
  ignores it, so production keeps that guard once it leaves Vercel. Off,
  the wizard offers no demo connection, the demo actions of the Git routes
  answer 404, and a demo connection already in the database is refused
  rather than served by the real forge (`lib/server/git/demo-forge-flag.ts`).
- **What it is.** A `git_connections` row with `source = 'demo'` and no token
  or installation. Its account is `demo-<first 8 characters of the user id>`,
  with three repositories (`storefront`, `billing-api`, `design-system`).
  `forgeFor()` serves a demo connection from `lib/server/agent/demo-forge/`
  instead of the GitHub or GitLab API; everything above the `Forge` interface
  runs unchanged.
- **What it holds.** One `demo_forge_repositories` row per repository, sealed
  under the owner's key and created when the repository is first read. The
  seed has one pull request of each kind: ready to merge, draft, failing
  checks, merge conflict, review requested on a branch behind `main`, open and
  resolved review threads, merged, and a large diff. The repository's Git
  settings add more from the same templates.
- **What works.** Comments, line comments and replies, reviews, resolving a
  thread, reactions, merge, close and reopen, draft and ready, updating the
  branch, and rerunning a check, which settles after 20 seconds. Issue sync,
  webhooks, OAuth and the forge relay are out of scope.
- **Removing it.** Disconnecting the demo account in the account settings
  unlinks its projects and deletes its pull requests and repository state.
  Unlinking a demo repository from its last project deletes that repository's
  pull requests and state.

## Scheduled jobs on preview

Vercel runs the `crons` of `vercel.json` on production deployments only. The
preview server runs the `scheduler` service of the full self-hosted profile
instead, as any self-hosted instance does: every minute it asks
`/api/cron/schedule` which jobs of `lib/scheduled-jobs.ts` are due, then calls
each route with the preview `CRON_SECRET`. Reminders, routines, background
Numo, retries, key rotation, billing sync, FX rates and retention sweeps
therefore run on preview as they do in production. The `scheduler`
container's log on the preview server lists every call with its HTTP status;
a `401` means its `CRON_SECRET` no longer matches the application's.

Until 2026-12-21, `pg_cron` jobs on the preview Supabase branch played this
role. They were removed when the preview moved to its own server, so nothing
schedules jobs on the former preview branch any more.

## Preview is for the team only

Preview is not a place for real work: its code has not been validated for
production, its database can be reset, and the services listed above do not
run there. Two layers keep visitors out.

- **Sign-ups are closed in Auth.** The preview server's Auth runs with
  `DISABLE_SIGNUP=true` (production is unchanged). Sign-ups for a new account
  fail with `signup_disabled`; existing accounts still sign in. Create a
  preview account through the admin API with the email confirmed, as the
  capture seeds (`captures/world/seed/`) and
  `captures/world/admin-account.mjs` do.
- **The interface explains it** whenever `getAppEnv()` is `preview`
  (`lib/env.ts`). Vercel sets it through `VERCEL_ENV`; the preview server
  declares `MINDDY_APP_ENV=preview` at runtime, because one image serves both
  environments, and the browser receives it through the runtime
  configuration. The same value closes `robots.txt`, adds
  `X-Robots-Tag: noindex, nofollow` to every page and tags analytics events.
  A warning banner
  (`components/preview-env-banner.tsx`) sits above the public navigation and
  on the auth screens; the app itself does not show it, since whoever is
  signed in there holds a test account. Sign-up calls to action point to
  `https://www.minddy.app/signup` through `signupHref()`, the login screen has
  no "Create an account" link, and `/signup` shows a closed message linking to
  the production sign-up. Production, local and self-hosted instances never
  resolve to `preview` and show none of this.

The interface only explains the closure; Auth enforces it. Do not reopen
sign-ups on the preview server to test the sign-up journey: run it locally.

## Deployment preflight

Vercel builds run `npm run check:deployment-db` before compiling the app. The
check first applies the environment rule above. It then reads the target
PostgREST OpenAPI schema with the deployment's service credentials and
requires the auth and Realtime RPCs used by this candidate, plus the
`user_numo_preferences` table and its account/provider/model columns. Missing
configuration, an unavailable schema, or a missing required entry stops the
build before Vercel replaces the current deployment. It does not apply
migrations, change grants, query account data, or substitute weaker
authorization checks. Local builds and immutable self-hosted image builds
remain independent of a running database; self-hosted upgrades still use the
bootstrap verification.

This check detects missing entry points, not complete migration compatibility.
Keep the required schema entries current when adding mandatory startup
dependencies.

Numo's personal model defaults require
`20270109200040_personal_numo_model_preferences.sql`. A failed preference read
does not remove the model catalog: `/api/assistant/models` reports the database
failure and returns the available choices with an unknown (`null`) default.
An explicit model can still be selected. Settings reads and turn admission
without an explicit model continue to fail rather than silently replace a saved
choice. `DatabaseOperationError` exceptions report only structural failure kind,
code and HTTP status to PostHog, alongside the operation name in the exception;
upstream database messages, hints and row values are not retained by that wrapper.

Worker Stop prefers `request_numo_worker_stop`, introduced by
`20270109200021_numo_durable_worker_stop.sql`. Until that additive migration is
applied, only a PostgREST missing-function response (`PGRST202`) enables the
compatibility path: retire the existing Numo parent and clear its claim before
discarding the selected worker's steering/input and storing its interrupt.
Storage errors fail the request and leave the revocation durable for a retry;
unrelated workers are never interrupted. Conversation status uses a timestamp
compare-and-set to preserve a concurrent new turn.

## Recovering a code/schema mismatch

1. Read the deployment's runtime errors and identify the missing function.
2. Compare `/api/runtime-config` on preview and production, and verify that
   each deployment targets its own database.
3. List the migrations applied to the affected database without changing
   it: `node scripts/self-hosting-migrate.mjs --status` through the tunnel for
   preview, `supabase migration list` for production.
4. On preview, apply the missing migration with the migration runner and
   redeploy.
   On production, restore the last compatible ready deployment, then ship the
   migration through `Promote production`; do not apply it by hand.
5. After the fix, verify login, authenticated APIs, MFA, and private Realtime
   subscriptions.

If an upgrade stops with `existing_storage_object_scope_invalid`, inspect the
affected object's account/project attribution and its attachment, page, and
message references. Preserve confirmed unreferenced objects from deleted
accounts in a private quarantine bucket through the Storage API, retaining
their original paths and verifying byte hashes. Keep a recovery manifest and
then retry the migration. Do not delete Storage metadata directly or bypass
the validation to make the migration pass.
