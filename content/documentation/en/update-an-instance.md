---
{
  "id": "update-an-instance",
  "locale": "en",
  "title": "Instance updates",
  "shareHighlights": [
    {
      "text": "updates",
      "tone": "sage",
      "icon": "cycle"
    }
  ],
  "summary": "Update a self-hosted minddy instance one published release at a time: back up, apply migrations, then verify recovery before reopening.",
  "topic": "Operate an instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "docs/self-hosting-distribution.md",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "components/admin/admin-instance-status.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (0.60.2 release review: the installer's --update moves the server to the latest release, checked against deploy/self-hosted/install.sh; not replayed on a server; figure carried forward unchanged); agent:claude-code (0.60.1 release review: the installer's --update finishes a v0.60.0 installation, checked against deploy/self-hosted/install.sh and deploy/self-hosted/minddyctl and their tests; not replayed on a server; figure carried forward unchanged); agent:claude-code (MIN-1242: v0.60.0 named as the release that pins self-hosted/v0.8.7, checked against deploy/self-hosted/compatibility.json and the upstream Compose file, whose SHA-256 was recomputed; the preview server runs that release; the move sequence was not replayed; figure carried forward unchanged); agent:claude-code (MIN-1264: GHSA-r7g6-jjgr-mh3q range and scenarios read on the GitHub advisory, the sign-up change read in the GoTrue v2.197.0 and v2.199.0 sources, the manual linking default read in v2.195.0 to v2.200.0, gotrue v2.197.0 in self-hosted/v0.8.4, v2.198.0 in v0.8.5 and v2.199.0 in v0.8.6 read in the upstream Compose files; the account query run on the preview database; the printenv command not run on a full-profile server; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1247: GHSA-3vm6-7667-4q5h ranges read on the GitHub advisory, gotrue v2.197.0 in self-hosted/v0.8.4 and v2.200.0 in self-hosted/v0.8.7 read in the upstream Compose files, the OAuth server's default and the routes it guards read in the GoTrue v2.197.0 source, the setting's merge checked with docker compose config against the overlay; check command not run on a self-hosted instance; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-654: the first official release with the Storage signed-URL fix and the last ones with PostgreSQL 17.6 read in the upstream self-hosted/v0.8.7 Compose file and changelog; that release run on the preview server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-654: the full profile's ES256 session signing keys, the ensureSigningKeys step and their addition by minddyctl up and update checked against deploy/self-hosted/compose.full.yml, scripts/self-hosting-install.mjs and scripts/self-hosting-ops.mjs with their unit tests; a full-profile instance installed without keys on a disposable server, then given its keys through minddy-ops render-env: sessions opened before kept working, new ES256 sessions accepted by the application, PostgREST and Realtime, forged tokens refused; the renewal after a rollback read in lib/session-revocation.ts, not exercised; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1222: the full profile's on-demand services (Studio and postgres-meta in profile studio; Supavisor, imgproxy and Edge Functions in profile supabase-unused), the removed Edge Functions bundle step and the rm line checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl with docker compose config and the minddyctl stub tests; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1191: GHSA-96wh-5j83-x95c and GHSA-3m3f-pjv4-x2fp ranges read on the GitHub advisories, storage-api v1.89.12 in self-hosted/v0.8.4 and v1.98.7 in self-hosted/v0.8.6 read in the upstream Compose files, the single-tenant JWT_JWKS fallback read in the storage-api v1.89.12 source, the JWT_JWKS merge checked with docker compose config against the overlay; check command not run on a self-hosted instance; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-853: #minddyctl rewritten for minddyctl update, minddyctl rollback, the Updates section of the Instance tab and install.sh --update, with a pointer from #update-an-instance; checked against deploy/self-hosted/minddyctl, deploy/self-hosted/install.sh, scripts/self-hosting-ops.mjs, components/admin/admin-instance-status.tsx and messages/*.json with their unit tests and stub commands; no update run on a real server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: backups of a minddyctl server now point to minddyctl backup, checked against deploy/self-hosted/minddyctl; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1144: minddyctl adopt and the installer's refusal to change an installed release checked against deploy/self-hosted/minddyctl, install.sh and scripts/self-hosting-ops.mjs with their tests, stub commands only; no server adopted; figure carried forward unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-891: GHSA-2p28-q2vx-mw6w ranges read on the GitHub advisory, storage-api v1.81.0 read in the pinned self-hosted/v0.8.3 Compose file, S3_PROTOCOL_ENABLED merge checked with docker compose config against the overlay; no operator rehearsal; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-936: GHSA-fgvp-cqg6-q8h2 range and fix read on the GitHub advisory, storage-api v1.81.0 in self-hosted/v0.8.3 and v1.89.12 in self-hosted/v0.8.4 read in the upstream Compose files, token issuers checked in the installer, the overlays and the code that writes auth users; check commands not run on a self-hosted instance; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-986: CVE-2026-6460 fixed minors read in the PostgreSQL announcement, supabase/postgres:17.6.1.136 read in the self-hosted/v0.8.3 and v0.8.4 Compose files, 17.12.0.000 index digest and amd64/arm64 manifests read on Docker Hub; a 17.6.1.136 data volume restarted on 17.12.0.000 on a local Docker host, data kept and supabase_vault updated with the documented command; full profile not reinstalled; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: v0.40.0 named as the release that pins self-hosted/v0.8.4 and PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1264 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1247 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-654 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-654 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1191 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1145 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1144 section; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-891 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-936 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-986 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Update an instance without losing recovery"
  ],
  "figures": [
    {
      "id": "update-an-instance-flow",
      "kind": "diagram",
      "src": "/documentation/en/update-an-instance-flow.svg",
      "alt": "Diagram: Stop writes and scheduled work. Seal a complete pre-update backup. Target migrations, then target application. Verify recovery and reopen access.",
      "caption": "Read the stages in order. Stop writes and scheduled work. Seal a complete pre-update backup. Target migrations, then target application. Verify recovery and reopen access.",
      "revision": 24,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Stop writes and scheduled work"
          },
          {
            "title": "Seal a complete pre-update backup"
          },
          {
            "title": "Target migrations, then target application"
          },
          {
            "title": "Verify recovery and reopen access"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "update-an-instance-flow"
  ]
}
---

## Prepare the next release {#update-an-instance}

On a server installed with `minddyctl`, use [`minddyctl update`](#minddyctl) instead of the steps below. Upgrade one published release at a time. Inspect release notes, migration differences and compatibility rows. Do not combine a minddy update with a PostgreSQL major upgrade or a change of individual Supabase images. When the target row pins a new official Supabase release, [move the upstream checkout](#supabase-release) during the same outage. Verify target source, asset checksums and OCI digest and prepare it in a separate release directory with frozen dependencies. Announce the outage and abort deadline. Confirm a usable off-host backup and recent restoration. Preserve the current restartable application and its protected environment.

Some migrations permanently delete data of retired features. Updating from v0.11.0 to v0.20.0 removes the custom domain records, the code-agent runs and conversations with their history and connections, and the command palette's saved views (personal bookmarks; board views remain). After these migrations, only the complete pre-update backup can bring them back.


![Diagram: Stop writes and scheduled work. Seal a complete pre-update backup. Target migrations, then target application. Verify recovery and reopen access.](/documentation/en/update-an-instance-flow.svg)

## Update the full reference profile {#full}

Use the [installed full-profile Compose context](/docs/backups-and-restoration#context). Stop public ingress, all writes, workers and scheduler, then make the complete sealed backup. Copy the current environment mode `0600` to `TARGET_ENV_FILE` and change only `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR` and `MINDDY_ENV_FILE` for the verified target. Preserve URLs, credentials, encryption keys and feature choices. Delete `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` and the Vercel Sandbox variables `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT_ID` if an earlier release left them: the application no longer reads them, and `--remove-orphans` removes the retired `agent-runner` container. Run the sequence below from the installed context. It starts only backend dependencies, applies target migrations and checks application readiness while scheduler and Caddy remain stopped. The full profile no longer starts Studio, postgres-meta, Supavisor, imgproxy or Edge Functions, which minddy does not call; the `rm` line after the final `compose up` removes the containers an earlier release left. On a `minddyctl` server, `sudo minddyctl studio` opens Studio when you need it.

For the v0.10.30 to v0.11.0 update, the target introduces `MINDDY_DATA_ROOT_KEY`. Add it only when the existing configuration has no root; preserve every existing credential-encryption secret. The command below writes a new 32-byte root directly to the protected target file without displaying it and refuses to replace an invalid saved value. When the source is v0.11.0 or later, the root normally exists and the command only checks it. A root alone does not enable workspace-content encryption: an environment without `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` keeps it disabled.

Releases after v0.50.0 sign sessions in the full profile with an ES256 key pair of the instance's own, so the application checks each session itself instead of asking Auth on every request. The private key, in `JWT_KEYS`, reaches Auth alone; the public key, in `JWT_JWKS`, goes to PostgREST and Realtime. The `ensureSigningKeys` step below adds both to the target file when it has none and never replaces keys already set. Sessions opened before the update stay valid, and Storage keeps checking signed URLs with the JWT secret alone.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_ENV_FILE=/etc/minddy/target.env
install -m 0600 "$MINDDY_ENV_FILE" "$TARGET_ENV_FILE"
compose up -d --wait db database-access api-gw auth rest storage
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node --input-type=module <<'NODE'
import {readFileSync, writeFileSync, chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parseEnvironment} from './scripts/self-hosting-install.mjs';
const file = process.env.TARGET_ENV_FILE;
const text = readFileSync(file, 'utf8');
const values = parseEnvironment(text);
if (Object.hasOwn(values, 'MINDDY_DATA_ROOT_KEY')) {
  if (!/^[a-f0-9]{64}$/i.test(values.MINDDY_DATA_ROOT_KEY)) {
    throw new Error('Recover the valid existing root key; do not replace it.');
  }
} else {
  writeFileSync(file, text + '\nMINDDY_DATA_ROOT_KEY=' + randomBytes(32).toString('hex') + '\n', {mode: 0o600});
  chmodSync(file, 0o600);
}
NODE
node --input-type=module -e '
  import {ensureSigningKeys} from "./scripts/self-hosting-install.mjs";
  ensureSigningKeys(process.env.TARGET_ENV_FILE);
'
SUPABASE_DB_URL="$(node --input-type=module -e '
  import {readFileSync} from "node:fs";
  import {parseEnvironment,fullBootstrapDatabaseUrl} from "./scripts/self-hosting-install.mjs";
  console.log(fullBootstrapDatabaseUrl(parseEnvironment(readFileSync(process.env.TARGET_ENV_FILE,"utf8"))));
')"
node -- scripts/bootstrap-supabase.mjs --db-url "$SUPABASE_DB_URL" \
  --env-file "$TARGET_ENV_FILE" --existing-env --supabase-url http://127.0.0.1:8001 --enable scheduler
unset SUPABASE_DB_URL
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
export MINDDY_ENV_FILE="$TARGET_ENV_FILE"
compose pull minddy
compose up -d --wait --remove-orphans minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
compose --profile studio --profile supabase-unused rm --stop --force \
  studio meta supavisor imgproxy functions
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

## Move to a new pinned Supabase release {#supabase-release}

v0.20.1 pins official Supabase `self-hosted/v0.8.3` instead of `self-hosted/v0.7.2`; this clears the October 2026 Storage and Realtime security advisories. v0.40.0 pins `self-hosted/v0.8.4` instead of `self-hosted/v0.8.3`; run the same sequence when updating from v0.30.1. v0.60.0 pins `self-hosted/v0.8.7` instead of `self-hosted/v0.8.4`, which brings the Storage and Auth fixes described below; run the same sequence when updating from v0.50.0 or earlier. When the target row pins another Supabase release, run the commands below in the full profile after the sealed backup and before the update sequence above. Never check out the new commit in the existing upstream directory, which holds the database and Storage files. Fetch it into a new directory with the target tooling, then move the data while every service is stopped. From `self-hosted/v0.8.3`, Envoy replaces Kong and the gateway service is named `api-gw`, so the sequence removes the stopped `supabase-kong` container. The protected environment needs no new variable.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_SUPABASE_DIR=/srv/minddy/supabase-vX.Y.NEXT
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node scripts/fetch-official-supabase.mjs --destination "$TARGET_SUPABASE_DIR"
compose stop
SOURCE_VOLUMES="$SUPABASE_DIR/docker/volumes"
TARGET_VOLUMES="$TARGET_SUPABASE_DIR/docker/volumes"
test ! -e "$TARGET_VOLUMES/db/data"
sudo mv "$SOURCE_VOLUMES/db/data" "$TARGET_VOLUMES/db/data"
if [ -d "$SOURCE_VOLUMES/storage" ]; then
  sudo find "$SOURCE_VOLUMES/storage" -mindepth 1 -maxdepth 1 ! -name .gitkeep \
    -exec mv -t "$TARGET_VOLUMES/storage" {} +
fi
if [ -d "$SOURCE_VOLUMES/snippets" ]; then
  sudo mv "$SOURCE_VOLUMES/snippets" "$TARGET_VOLUMES/snippets"
fi
docker rm supabase-kong 2>/dev/null || true
export SUPABASE_DIR="$TARGET_SUPABASE_DIR"
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
```

Then run the full-profile update sequence. Keep the previous upstream directory until the reopened instance passes its checks. To roll back, restore the sealed backup with the previous release and its saved upstream commit.

Official Supabase releases up to `self-hosted/v0.8.3` ship a Storage version affected by GHSA-2p28-q2vx-mw6w: a captured signed S3 request can be replayed after it expires. minddy does not use the Storage S3 endpoint, so releases after v0.20.1 turn it off in the full profile and refuse `/storage/v1/s3` at Caddy. On v0.20.1 or earlier, add this block to `compose.full.yml` in your current release directory, then run `compose up -d --wait storage`. If you run your own Supabase for the managed profile, move Storage to 1.84.14 or later or set `S3_PROTOCOL_ENABLED=false` on it. A Supabase Cloud project receives the fix from Supabase.

```yaml
services:
  storage:
    environment:
      S3_PROTOCOL_ENABLED: "false"
```

The Storage version in `self-hosted/v0.8.3` is also affected by GHSA-fgvp-cqg6-q8h2: a request carrying a validly signed token with `role: "none"` bypasses the row-level security of the Storage tables. Only a token issuer the instance trusts can sign such a token, and the reference profiles have none: minddy signs only the `anon` and `service_role` keys, and Auth signs the role stored for each user, which minddy never changes. v0.40.0 moves the full profile to `self-hosted/v0.8.4`, which ships the fixed Storage; do not upgrade the Storage image on its own. On v0.30.1 or earlier, check that the `auth` service sets no `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` variable and that every user has the `authenticated` role. If a hook is enabled, remove it or make it emit an existing database role; tokens it already signed stay valid until `JWT_EXPIRY` has passed. If you run your own Supabase for the managed profile, move Storage to 1.89.9 or later. A Supabase Cloud project receives the fix from Supabase.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

Storage before 1.105.1 accepts a signed URL signed with any key of the key set it trusts (GHSA-96wh-5j83-x95c). The first official Supabase release with the fix is `self-hosted/v0.8.7`. Only someone who holds the private part of one of those keys can forge such a URL. The reference profiles give Storage no key set: it checks signed URLs with the JWT secret alone, and whoever holds that secret already controls the instance. Releases after v0.50.0 pin an empty set on `storage` in the full profile, so a key added later for another service does not reach Storage. On v0.50.0 or earlier, the command below must print `no key set` or `{"keys":[]}`; otherwise add the block below to `compose.full.yml` in your current release directory, then run `compose up -d --wait storage`. Storage up to 1.89.9 also lets an S3 presigned upload URL copy any object (GHSA-3m3f-pjv4-x2fp); `self-hosted/v0.8.4` ships Storage 1.89.12, and the full profile turns the S3 protocol off. If you run your own Supabase for the managed profile, move Storage to 1.105.1 or later, which fixes both. A Supabase Cloud project receives the fixes from Supabase.

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

```yaml
services:
  storage:
    environment:
      JWT_JWKS: '{"keys":[]}'
```

Auth before 2.200.0 accepts the tokens of its own OAuth 2.1 server on endpoints meant for the user's session (GHSA-3vm6-7667-4q5h). An application the user authorized could then change their account data, and in some configurations their password. The first official Supabase release with the fix is `self-hosted/v0.8.7`. An instance is exposed only if this OAuth server is on. It is off by default, and minddy does not use it: agents that connect over MCP go through the application's own OAuth server. Releases after v0.50.0 keep it off in the full profile and on the local instance. On v0.50.0 or earlier in the full profile, the command below must print `false` or `not set`; otherwise add the block below to `compose.full.yml` in your current release directory, then run `compose up -d --wait auth`. Tokens already issued stay valid until `JWT_EXPIRY` has passed. If you run your own Supabase for the managed profile, move Auth to 2.200.0 or later, or keep its OAuth server off. A Supabase Cloud project receives the fix from Supabase.

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

```yaml
services:
  auth:
    environment:
      GOTRUE_OAUTH_SERVER_ENABLED: "false"
```

Auth before 2.199.0 can hand over an account that has both an email address and a phone number when only one of them is confirmed (GHSA-r7g6-jjgr-mh3q): signing up with the unconfirmed one opens the account without its password. The first official Supabase release with the fix is `self-hosted/v0.8.6`. minddy never creates such an account. The Auth Admin API, Studio, a SQL query or manual account linking can. Manual linking is off by default, and releases after v0.50.0 keep it off in the full profile and on the local instance. In the full profile, run the commands below. On v0.50.0 or earlier, the first must print `false` or `not set`; otherwise add it with the value `"false"` to `compose.full.yml`, next to `GOTRUE_OAUTH_SERVER_ENABLED` as above, then run `compose up -d --wait auth`. While Auth is older than 2.199.0, the second must print `0`; otherwise check the unconfirmed address or number of each account with its owner, then confirm or remove that address or number. If you run your own Supabase for the managed profile, move Auth to 2.199.0 or later. A Supabase Cloud project already has the fix.

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

Official Supabase releases up to `self-hosted/v0.8.7` ship PostgreSQL 17.6, affected by CVE-2026-6460: a database role that can create objects can run code on the database server. From v0.40.0, releases pin the patched `supabase/postgres:17.12.0.000` image on `db` in the full profile. It stays on PostgreSQL 17, so the existing data starts as is, with no conversion. On v0.30.1 or earlier, take a sealed backup, add the `image` line below under `db` in `compose.full.yml` in your current release directory, then run `compose up -d --wait`.

```yaml
services:
  db:
    image: supabase/postgres:17.12.0.000@sha256:8630950b489ecc70563300180287a98c192a4a48f5ae00b4febdaeea1abe85de
```

```bash
compose exec db psql -U postgres -Atc "show server_version"
compose exec db psql -U postgres -Atc "select e.extname from pg_extension e join pg_available_extensions a on a.name = e.extname where a.default_version <> e.extversion"
compose exec db psql -U postgres -Atc "alter extension supabase_vault update"
```

The first command must print 17.12 or later. The second lists the extensions to update; coming from 17.6 it lists `supabase_vault`, which the third command updates. If you run your own Supabase for the managed profile, move PostgreSQL to 17.12 or later (15.20 on PostgreSQL 15). A Supabase Cloud project is upgraded from its dashboard once Supabase offers 17.12.

## Keep managed and source operations separate {#managed-source}

Managed OCI uses the same protected target-environment and image sequence, with provider-controlled backup and database/Storage migration access rather than starting local backend services. Source delivery builds the target tag, blocks public API writes, performs a logical/provider backup, applies bootstrap using target code and starts the target production service behind maintenance. Do not substitute a source process to validate an OCI update. Do not start old code against changed schema unless the release explicitly guarantees compatibility.


The local Compose commands in the following source procedure apply only when the operator controls that backend. With provider-managed Supabase, replace backend stop/start and migration access with the provider’s supported operations, retain the protected minddy environment and complete provider data backup, then run the verified target application.


For the source procedure, set `MINDDY_REPO` to the tagged source repository, `SUPABASE_COMPOSE_DIR` to the operator-controlled backend from the [logical backup context](/docs/backups-and-restoration#outage), `TO_TAG` to the actual next published and verified tag, and `TARGET_RELEASE_DIR` to its separately built checkout. Supply the matching database and public API variables privately. After bootstrap and verification, start the target with `pnpm start` or your existing process supervisor behind maintenance, then reopen only after the checks below.

```bash
test "$(git -C "$TARGET_RELEASE_DIR" rev-parse HEAD)" = \
  "$(git -C "$MINDDY_REPO" rev-parse "${TO_TAG}^{commit}")"
test -d "$TARGET_RELEASE_DIR/.next"
cd "$SUPABASE_COMPOSE_DIR"
docker compose up -d storage imgproxy
cd "$TARGET_RELEASE_DIR"
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
curl --fail --silent --show-error "$MINDDY_PUBLIC_SUPABASE_URL/auth/v1/health"
```

## Servers managed by minddyctl {#minddyctl}

A server installed with [one command](/docs/installation#one-command) keeps its configuration in `/etc/minddy` and its release under `/opt/minddy/current`. It updates with one button or one command; the procedures above are for instances that `minddyctl` does not manage.

In the [administration console](/docs/instance-administration#instance-health), the **Instance** tab has an **Updates** section. When a release is out, it shows **Update available** with a link to the release notes. **Update** asks for a confirmation and your two-factor code, then the host agent runs the update: the section shows each step, and the page comes back once the new version answers. **Last update** then says how it ended. On the server, the same update is one command; `--check` only says which release comes next:

```bash
sudo minddyctl update --check
sudo minddyctl update
```

`minddyctl update` downloads the release and verifies its signature as the installer does, then checks the move against the release's compatibility table. It backs the server up with [`minddyctl backup`](/docs/backups-and-restoration#minddyctl), writes the new image pins to `/etc/minddy/minddy.env`, pulls the images, applies the migrations and starts the new version. It ends by checking that the application answers with that version.

Releases install one at a time: `update` moves to the release after the installed one, never further. Run it again for each release until the newest. `--to` names the next release explicitly and refuses any other. When the next release moves the official Supabase files of the full profile, `update` stops before changing anything; that release's notes give the steps.

If a step fails before the new release is in place, nothing changed and the installed version keeps running. If the new version does not start or does not answer, `minddyctl` puts back the previous release's files and configuration and starts it again, with the same data: each release's migrations stay compatible with the release before it. To go back by hand after an update that worked, run `sudo minddyctl rollback`. If the previous release does not work with the data either, restore the backup taken before the update with [`minddyctl restore`](/docs/backups-and-restoration#minddyctl-restore).

In the full profile, `minddyctl up` and `minddyctl update` also add the [session signing keys](#full) to `/etc/minddy/minddy.env` when it has none. A rollback restores the configuration saved before the update, without these keys: each browser then renews its session once, without signing in again.

On a server whose `minddyctl` has no `update` command yet, run the installer with `--update`. It verifies and places the newest release, or the one `MINDDY_VERSION` names, then runs that release's `minddyctl update`:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --update
```

Installing again without `--update` never changes the release of an installed server. The same command finishes an installation of v0.60.0, whose installer stops before the backup passphrase, the daily backup and the host agent: it moves the server to the latest release and sets them up.

An instance installed from the sources can be taken over by `minddyctl` without reinstalling. Its protected environment must be `/etc/minddy/minddy.env` (mode `0600`); move it there first if it lives elsewhere. Run the installer with `--adopt`: it verifies and places the release files, then adopts the instance instead of asking the installation questions. The application keeps the version that `MINDDY_IMAGE` pins in the environment. For the full profile, `--supabase-dir` names the official Supabase directory that holds `docker/volumes`. Then restart the stack from the release files and check it:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \
  --adopt --mode full --supabase-dir /srv/minddy/supabase
sudo minddyctl up
sudo minddyctl doctor
```

The Compose project keeps its name, so `up` recreates the same containers and keeps their data. `adopt` checks the required variables, writes `minddy.env.app` and `minddyctl.conf` and changes nothing else. From then on, Compose reads this release's files from `/opt/minddy/current`.

On the full profile, Auth signs sessions with a key of the instance's own. Releases after v0.60.2 can replace it; do it once a year. The API stops for about a second, live updates for a few more, and nobody is signed out:

```bash
sudo minddyctl signing-key rotate
# One hour later, once the access tokens of the previous key have expired:
sudo minddyctl signing-key retire
```

`rotate` signs new sessions with a new key and still accepts those of the previous one; `retire` ends that. Neither replaces `JWT_SECRET`: if `/etc/minddy/minddy.env` or a decrypted backup leaked, they are not enough.

## Verify and reopen deliberately {#verify}

Run maintenance doctor before public ingress and jobs, then ordinary doctor after reopening. Sign in, verify retained project/issue identifiers, create/edit demo work, upload/download an attachment and compare its SHA-256, check Realtime and one harmless job. Confirm a revoked integration key still fails. Record image digest and migration history. On failure, keep the failed stack stopped; incompatible post-migration rollback restores the complete pre-update set on a blank target. There are no generated down migrations.
