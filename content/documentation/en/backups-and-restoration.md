---
{
  "id": "backups-and-restoration",
  "locale": "en",
  "title": "Backups and restoration",
  "shareHighlights": [
    {
      "text": "Backups",
      "tone": "sage",
      "icon": "database"
    }
  ],
  "summary": "Back up a minddyctl server while it runs and restore it on the same or a new server, or preserve database, Storage, configuration and keys by hand and restore them to a blank target.",
  "topic": "Operate an instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H11",
    "H12",
    "H14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "content/knowledge/self-hosting-operations.md"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-654: #minddyctl-continuous and #minddyctl-restore-moment, checked against deploy/self-hosted/minddyctl, compose.continuous.yml and continuous-backup.mjs; turned on, restored to a chosen moment, restored to the last change and restored from an archive on a disposable server; no screenshot in scope); agent:claude-code (MIN-1222: the restore sequence compiles the offline main function only for a release up to 0.50 and no longer starts imgproxy, checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: new minddyctl section checked against deploy/self-hosted/minddyctl, install.sh, scripts/self-hosting-ops.mjs and scripts/self-hosting-backup.mjs, their unit tests with stub commands and the CI integration test that backs up, restores and verifies against the Supabase CLI stack; no backup or restore run on a real server; no screenshot in scope); agent:claude-code (MIN-1143: example MINDDY_ENV_FILE aligned on the installer default /etc/minddy/minddy.env from scripts/self-hosting-install.mjs; command change only; no screenshot in scope); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-654 #minddyctl-continuous and #minddyctl-restore-moment, written in plain English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1145 new minddyctl section; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1143 command path only; no prose changed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-788 changed passages; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "update-an-instance"
  ],
  "aliases": [
    "back-up-the-reference-instance",
    "self-hosting-operations",
    "logical-and-provider-backups",
    "restore-and-roll-back"
  ],
  "tags": [
    "Back up and restore a server installed with minddyctl",
    "Create a cold backup of the full filesystem profile",
    "Create a logical or provider-managed backup",
    "Restore a complete set to a blank target"
  ],
  "figures": [
    {
      "id": "restore-and-roll-back-flow",
      "kind": "diagram",
      "src": "/documentation/en/restore-and-roll-back-flow.svg",
      "alt": "Diagram: Verified complete off-host backup. Blank isolated target with matching versions. Restore database, raw bytes and keys together. Verify account/content/file bytes before opening.",
      "caption": "Read the stages in order. Verified complete off-host backup. Blank isolated target with matching versions. Restore database, raw bytes and keys together. Verify account/content/file bytes before opening.",
      "revision": 13,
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
            "title": "Verified complete off-host backup"
          },
          {
            "title": "Blank isolated target with matching versions"
          },
          {
            "title": "Restore database, raw bytes and keys together"
          },
          {
            "title": "Verify account/content/file bytes before opening"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "restore-and-roll-back-flow"
  ]
}
---

A recoverable backup keeps the database, raw Storage bytes, configuration, encryption keys and application release together. Choose the filesystem, logical or provider procedure for your installed profile, preserve the matching set off-host and rehearse restoration to a blank target before relying on it. Restoring a backup can lose writes made after that backup.

## Back up and restore a server installed with minddyctl {#minddyctl}

A server installed with [one command](/docs/installation#one-command) backs itself up every night without stopping. Each backup is one encrypted archive that holds the database, the Storage files, the configuration in `/etc/minddy` and the keys that open the data: `MINDDY_DATA_ROOT_KEY` and the JWT secret. The database is read from a single snapshot, so your team keeps working during the backup and the archive matches one point in time. The procedures in the later sections remain for instances installed from the sources, and as a last resort.

### Back up now {#minddyctl-backup}

```bash
sudo minddyctl backup
```

The archive goes to `/var/lib/minddy/backups`. Its name carries its date and the release that made it, for example `minddy-20261212T033000Z-vX.Y.Z.minddy-backup`. Set `MINDDY_BACKUP_DIR` in `/etc/minddy/backup.env` to write it elsewhere. Before it starts, the backup checks the free space and stops if the disk cannot hold about twice the database plus the Storage files. A failed backup exits with a non-zero code, prints the reason and records it in `/var/lib/minddy/status/backup.json`. Scheduled backups also log to `journalctl -u minddy-backup`.

With the managed profile, the archive holds the configuration and the keys only. The database and the files stay in your Supabase project: rely on its backups for them.

### Keep the passphrase {#minddyctl-passphrase}

Archives are encrypted with a passphrase (AES-256-GCM, with a key derived by scrypt). The installer asks for one, or generates one when you press Enter, and stores it in `/etc/minddy/backup.passphrase` with mode `0600`. Keep a copy away from the server, in a password manager for example. Nobody can read an archive without it, and a restore on a new server needs it. To change it:

```bash
sudo minddyctl backup passphrase
```

New archives use the new passphrase. Older archives keep the previous one: keep it until they expire.

### Schedule, retention and a copy off the server {#minddyctl-schedule}

Installation turns on a daily backup at 03:30 with the `minddy-backup.timer` systemd timer. It may start up to 10 minutes later, and it runs at the next boot if the server was off at that time. To change the time, turn it off or see the next run:

```bash
sudo minddyctl backup schedule --at 02:00
sudo minddyctl backup schedule --off
sudo minddyctl backup schedule --status
```

On a host without systemd, run `minddyctl backup` from your own scheduler. After each backup, minddy keeps the newest archive of each of the last 7 days that have one and of each of the last 4 weeks, and deletes the others. Set `MINDDY_BACKUP_KEEP_DAILY` and `MINDDY_BACKUP_KEEP_WEEKLY` in `/etc/minddy/backup.env` to keep more or fewer.

These archives sit on the server's disk and are lost with it. To copy each archive to an S3-compatible bucket, add the destination to `/etc/minddy/backup.env`:

```bash
MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com
MINDDY_BACKUP_S3_BUCKET=minddy-backups
MINDDY_BACKUP_S3_REGION=us-east-1
MINDDY_BACKUP_S3_PREFIX=minddy/
MINDDY_BACKUP_S3_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

The endpoint must use `https://`. A failed copy fails the backup. Retention deletes the archives on the server only: set an expiry rule on the bucket for the copies.

### Send every change to the bucket {#minddyctl-continuous}

On the complete profile, minddy can also send the changes to the bucket all day long. If the server is lost, the database is missing about 5 minutes of changes at most instead of a day, and you can return it to a chosen moment. Set the `MINDDY_BACKUP_S3_` values above, then turn it on:

```bash
sudo minddyctl backup continuous --on
sudo minddyctl backup continuous --status
sudo minddyctl backup continuous --off
```

`--on` downloads WAL-G from GitHub, checks that the bucket accepts an encrypted file, then restarts the database: minddy does not answer for about 20 seconds. The server then sends the changes to the database at least every 5 minutes, the new Storage files every hour and a copy of the database every night. Everything is encrypted before it leaves the server.

Run `sudo minddyctl backup` right after turning it on, and keep that archive and its passphrase away from the server. The archive holds the key that opens the bucket’s content, and a restore on a new server starts from an archive, so keep the daily backup on too.

minddy keeps at least the last 21 days and deletes what is older. To change that, set `MINDDY_BACKUP_CONTINUOUS_DAYS` in `/etc/minddy/backup.env`, from 7 to 365, then run `sudo minddyctl up`. If the bucket has an expiry rule, limit it to the archives, whose names start with `minddy/minddy-` with the prefix above. A rule that also covers the `continuous/` folder makes restores impossible.

While the bucket does not answer, the changes wait on the server’s disk: up to 5 GB a day on a quiet server, more on a busy one. The **Instance** tab in Administration shows **Late** when one has waited for more than ten minutes.

### Check an archive {#minddyctl-verify}

```bash
sudo minddyctl backup verify /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Verification decrypts the archive and checks the SHA-256 of every file. It restores the database into a throwaway PostgreSQL container with no network access, compares the tables and their row counts with the archive and checks the last migration. Then it opens a sample of the stored data keys with the archived `MINDDY_DATA_ROOT_KEY`. The running instance is not touched. The result goes to `/var/lib/minddy/status/verify.json`. Check an archive after the first scheduled backup and after each passphrase change.

### Restore on the same server {#minddyctl-restore}

```bash
sudo minddyctl restore /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Type `RESTORE` to confirm, or add `--yes` in a script. minddy stops during the restore, and the changes made after the backup are lost. The command checks the archive before it changes anything. It moves the current database and Storage files aside to `/var/lib/minddy/supabase/docker/volumes/*.before-restore-<date>` and keeps the current configuration as `/etc/minddy/minddy.env.before-restore-<date>`. It then starts a new database, applies the migrations up to the archive's last one, loads every row in a single transaction and compares the row counts with the archive. Last, it applies the newer migrations, puts the Storage files back and starts minddy. Delete the `before-restore` folders once you have checked the instance.

The restore refuses an archive made by a newer minddy release or with another Supabase version. Restore it with the release named in its file name, then update.

### Return to a chosen moment {#minddyctl-restore-moment}

With [continuous backups](#minddyctl-continuous), give a date and time with its time zone, `Z` for UTC or an offset such as `+01:00`, or `latest` for the last change:

```bash
sudo minddyctl restore --to 2026-12-24T14:30:00Z
sudo minddyctl restore --to latest
```

Every change made to the database after that moment is lost. minddy keeps running during the download and stops while it replays the changes. Storage files deleted since that moment are put back, and those added since stay. The replaced database is set aside in `/var/lib/minddy/supabase/docker/volumes/db/data.before-restore-<date>`: delete that folder once you have checked the instance. If the changes cannot be replayed, the current database comes back.

On a new server with the same processor architecture, restore an archive first, as described below. At the end, the command prints the `minddyctl restore --to latest --from` command that replays the changes made after that archive.

After a restore, the backups go on in a new folder under `continuous/` in the bucket. Delete the previous folder yourself once you no longer need to return to a moment it covers.

### Restore on a new server {#minddyctl-new-server}

Use this when the server is lost, or to move minddy to another server. Copy the archive and the passphrase file to the new server, for example to `/root`. Then install the release named in the archive's file name with `--restore` instead of answering the installation questions:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo MINDDY_VERSION=vX.Y.Z sh -s -- --restore /root/minddy-20261212T033000Z-vX.Y.Z.minddy-backup --passphrase-file /root/backup.passphrase
```

The installer checks and places the release as for an installation, then restores the configuration, the database and the files. The passphrase becomes this server's, and the daily backup is turned on. The restored configuration keeps the instance's address: point its DNS name to the new server, and Caddy obtains the certificate once the name resolves. Sign in and download an attachment before you open the instance to your team.

## Create a cold backup of the full filesystem profile {#back-up-the-reference-instance}

On a server installed with minddyctl, use [`minddyctl backup`](#minddyctl-backup) instead: this cold copy is a last resort there. Use this Linux procedure only for the full reference profile with the pinned official Supabase filesystem Storage layout. A physical restore requires the same CPU architecture and exact PostgreSQL image. Managed Supabase, S3 and source deployments use the logical/provider procedure. Announce a write outage and stop external workers. Keep the backup destination encrypted, large enough and outside active data. Never use `down --volumes` on the source. The backup captures database, Auth, Storage records and bytes, migrations, policies, Vault keys, configuration and release identities together.

### Set the installed Compose context {#context}

Replace the example release and paths with the instance actually installed. Set `MODE=full`. Preserve any existing restore override in every Compose command. Never run bare upstream `docker compose` because it omits the minddy overlay and protected environment. Do not source or print the environment. The following backup stops every service before copying PostgreSQL files.

```bash
set -euo pipefail
export MODE=full
export CURRENT_RELEASE_DIR=/srv/minddy/releases/vX.Y.Z
export SUPABASE_DIR=/srv/minddy/supabase
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
compose() {
  local files=()
  if [ "$MODE" = full ]; then
    files+=(-f "$SUPABASE_DIR/docker/docker-compose.yml")
  fi
  files+=(-f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.$MODE.yml")
  if [ -n "${RESTORE_OVERRIDE:-}" ]; then
    files+=(-f "$RESTORE_OVERRIDE")
  fi
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
compose ps
```

### Seal the matching set {#backup}

Run the cold-copy sequence below while all writes remain stopped. It records the source and image identities, archives upstream filesystem data and the `db-config` key volume and preserves the deployment files and protected environment. A `db-config` lookup failure is an abort condition. Preserve release assets and OCI digests; retain the database image by digest for restoration. A backup containing the root key and ciphertext relies on its outer encryption and access controls for confidentiality.

```bash
export BACKUP_DIR="$BACKUP_ROOT/$(date -u +%Y%m%dT%H%M%SZ)"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR"
compose ps --format json > "$BACKUP_DIR/services.json"
compose images --format json > "$BACKUP_DIR/images.json"
git -C "$CURRENT_RELEASE_DIR" rev-parse HEAD > "$BACKUP_DIR/source-commit.txt"
git -C "$SUPABASE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
DB_CONTAINER="$(compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
test -n "$DB_CONFIG_VOLUME"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/postgres-image-id.txt"
STORAGE_CONTAINER="$(compose ps -q storage)"
test -n "$STORAGE_CONTAINER"
STORAGE_VOLUME="$(docker inspect "$STORAGE_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/storage"}}{{.Name}}{{end}}{{end}}')"
compose stop
sudo tar --numeric-owner --acls --xattrs -C "$SUPABASE_DIR" \
  -czf "$BACKUP_DIR/supabase-docker.tar.gz" docker
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/instance.env"
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" -czf - -C /keys . > "$BACKUP_DIR/db-config.tar.gz"
if [ -n "$STORAGE_VOLUME" ]; then
  docker run --rm --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$STORAGE_VOLUME,dst=/objects,readonly" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /objects . \
    > "$BACKUP_DIR/storage-volume.tar.gz"
fi
tar -C "$CURRENT_RELEASE_DIR" -czf "$BACKUP_DIR/deployment.tar.gz" deploy/self-hosted
if [ -n "${RESTORE_OVERRIDE:-}" ]; then
  install -m 0600 "$RESTORE_OVERRIDE" "$BACKUP_DIR/source-volume-override.yml"
fi
sudo chown "$(id -u):$(id -g)" "$BACKUP_DIR/supabase-docker.tar.gz"
(
  cd "$BACKUP_DIR"
  find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
  sha256sum --check SHA256SUMS
)
```

### Verify off-host and rehearse restoration {#verify}

Copy the sealed set to an independent disk or host and verify `SHA256SUMS` there. A second copy on the same host is insufficient protection against host loss. Keep TLS certificate storage separately if your retention policy requires it. For backup-only maintenance, restart with `compose up -d --wait` after verifying the sealed copy. Before calling the backup usable, restore it to a blank isolated target, authenticate including MFA, inspect retained issues and download attachments with matching SHA-256. Keep the matching historical keys.

The cold-backup command also detects a filesystem Storage named volume and archives its bytes separately. A bind mount remains covered by `supabase-docker.tar.gz`. Neither case covers an S3/provider backend.

## Create a logical or provider-managed backup {#logical-and-provider-backups}

Use this procedure for source, managed database or custom Storage deployments. Keep the database, raw Storage and proxy commands mapped to the same installed instance. The `self-host:backup`, `self-host:update` and `self-host:restore` commands are read-only safety gates, not backup, deployment or restoration. A complete backup contains PostgreSQL including auth, storage metadata and migration history, raw Storage bytes, protected configuration and keys and the exact source/Supabase identities from one write-consistent point.

### Provider-managed Supabase {#provider}

For Supabase managed by a provider, record the project, database version, backup or snapshot identifier and its recovery point. Close minddy, workers and scheduled writes, then use the provider’s supported consistency or maintenance controls for direct Auth, PostgREST and Storage writes. If those controls are unavailable, record that limit; stopping the application alone is insufficient. Use the SQL exports below only when your database role and provider support them, including Auth, Storage metadata, migration history and managed policies. Preserve raw object bytes using the provider-supported export or immutable backend snapshot separately from SQL. Preserve minddy’s protected environment and encryption keys, plus the Auth/SMTP, URL, proxy and job settings you control. Platform roles and `pgsodium` keys may be provider-owned: do not pretend they are local files. The following `SUPABASE_COMPOSE_DIR`, `docker compose`, `supabase.env`, `pgsodium` and filesystem tar blocks apply only to an operator-controlled Supabase backend. Validate the provider’s complete restore into a separate empty project before relying on the copy. No provider backup/restore was executed for this documentation revision.

### Block writes and export SQL {#outage}

Close the application, workers, scheduler and public Supabase API. Direct PostgREST and Storage writes remain possible if you stop only the web app. Set `SUPABASE_DB_URL` privately, `FROM_TAG` to the release tag currently installed and `BACKUP_DIR` to a new encrypted destination. Run the SQL exports below with the selected release tooling. Confirm every SQL file is non-empty and `data.sql` includes `COPY` sections for `auth.users`, `storage.objects` and application tables. The regular schema dump omits migration history, so its two separate exports are mandatory. Preserve managed Storage and Realtime policies.

```bash
set -euo pipefail
export MINDDY_REPO=/srv/minddy/source
export MINDDY_CURRENT_DIR=/srv/minddy/current
export SUPABASE_COMPOSE_DIR=/srv/supabase/docker
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
export FROM_TAG=v0.11.0
```

```bash
export BACKUP_ID="$(date -u +%Y%m%dT%H%M%SZ)-${FROM_TAG}"
export BACKUP_DIR="$BACKUP_ROOT/$BACKUP_ID"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR/database" "$BACKUP_DIR/config"
git -C "$MINDDY_CURRENT_DIR" rev-parse HEAD > "$BACKUP_DIR/minddy-commit.txt"
git -C "$MINDDY_CURRENT_DIR" describe --tags --always --dirty > "$BACKUP_DIR/minddy-version.txt"
cd "$SUPABASE_COMPOSE_DIR"
git -C "$SUPABASE_COMPOSE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
docker compose images > "$BACKUP_DIR/supabase-images.txt"
docker compose ps > "$BACKUP_DIR/supabase-services.txt"
```

```bash
cd "$MINDDY_REPO"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/data.sql" --use-copy --data-only \
  -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_schema.sql" --schema supabase_migrations
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_data.sql" --use-copy --data-only \
  --schema supabase_migrations
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -At \
  -f scripts/export-managed-policies.sql \
  > "$BACKUP_DIR/database/managed_policies.sql"
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc "
  select jsonb_build_object(
    'auth.users', (select count(*) from auth.users),
    'public.projects', (select count(*) from public.projects),
    'public.issues', (select count(*) from public.issues),
    'public.attachments', (select count(*) from public.attachments),
    'storage.buckets', (select count(*) from storage.buckets),
    'storage.objects', (select count(*) from storage.objects)
  )::text
" > "$BACKUP_DIR/database/counts.json"
```

### Preserve raw bytes and configuration {#bytes}

For operator-controlled filesystem Storage, stop storage and `imgproxy` after the SQL dump and archive the backend directory with numeric owners, ACLs and extended attributes. For S3, create an immutable raw backend snapshot/version instead. Never restore via `/storage/v1/s3`: it creates conflicting metadata. Managed providers control platform roles and filesystem access; use their supported backup and restore process and record its scope. Copy application/Supabase configuration, proxies, jobs, Auth templates, SMTP and any `pgsodium` root key privately. Include `MINDDY_DATA_ROOT_KEY` and retained encryption secrets. Database SQL alone does not contain attachment bytes.

For the pinned operator-controlled backend, preserve the complete `db-config` volume rather than only copying `pgsodium_root.key`. The helper below retains numeric ownership, permissions, ACLs and extended attributes; retain its exact PostgreSQL image for recovery. A different key mount requires a verified backend-specific procedure. Do not omit keys or assume a newly generated root can read restored Vault data.

```bash
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/config/minddy.env"
install -m 0600 "$SUPABASE_COMPOSE_DIR/.env" "$BACKUP_DIR/config/supabase.env"
tar --exclude='./volumes' --exclude='./.git' \
  -C "$SUPABASE_COMPOSE_DIR" \
  -czf "$BACKUP_DIR/config/supabase-compose.tar.gz" .
cd "$SUPABASE_COMPOSE_DIR"
DB_CONTAINER="$(docker compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/config/postgres-image-id.txt"
if [ -z "$DB_CONFIG_VOLUME" ]; then
  echo "This key mount needs a verified backend-specific backup and restore procedure." >&2
  exit 1
fi
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /keys . \
  > "$BACKUP_DIR/config/db-config.tar.gz"
```

```bash
cd "$SUPABASE_COMPOSE_DIR"
docker compose stop storage imgproxy
test -d "$SUPABASE_COMPOSE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$SUPABASE_COMPOSE_DIR/volumes" \
  -czf "$BACKUP_DIR/storage-files.tar.gz" storage
tar -tzf "$BACKUP_DIR/storage-files.tar.gz" > "$BACKUP_DIR/storage-files.list"
cd "$BACKUP_DIR"
find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
sha256sum --check SHA256SUMS
```

### Seal and test the backup {#logical-and-provider-backups-verify}

Generate and verify `SHA256SUMS` over the complete set, encrypt it, copy it off-host and verify again there. Record release and image identities, object counts and sample file hashes. A successful export is not a restore proof. Rehearse a blank-target restore using the saved versions and configuration before relying on the set; report provider limitations explicitly.

## Restore a complete set to a blank target {#restore-and-roll-back}

Restore an archive made by `minddyctl backup` with [`minddyctl restore`](#minddyctl-restore), on the same server or [on a new one](#minddyctl-new-server). Restoration is destructive for its target and is not a merge. Fetch the sealed off-host backup, verify `SHA256SUMS` and retain the source data unchanged. Keep target public ingress, scheduler and external workers stopped. Full-profile physical restoration needs the saved architecture and exact PostgreSQL image. Obtain the saved source tag and pinned upstream in new directories and install frozen tooling. Confirm no target database data directory, Storage objects or `db-config` volume exists. Do not run ordinary installer/bootstrap over an empty physical restore target.


![Diagram: Verified complete off-host backup. Blank isolated target with matching versions. Restore database, raw bytes and keys together. Verify account/content/file bytes before opening.](/documentation/en/restore-and-roll-back-flow.svg)

### Restore full-profile filesystem data {#physical}

Use the complete physical sequence below with new unused paths and volume names. It removes stopped source containers without deleting their volumes, extracts cold PostgreSQL and Storage together, restores `db-config` with the saved image and compares that image before starting PostgreSQL. Edit only target paths, public origins and Auth redirects in the protected restored environment. Preserve JWT, passwords, Vault and application keys and saved image/release identity. Keep `RESTORE_OVERRIDE` for every later operation; omitting it can select source volumes. For a release up to 0.50, recompile the offline main function first; then start dependencies and the application and check maintenance readiness before reopening.


Before the first `compose down`, define the source instance’s [installed Compose context](/docs/backups-and-restoration#context), including its existing override.

When `storage-volume.tar.gz` exists, restore it into a new Linux named volume and attach that exact volume through the persistent restore override before starting Storage. The empty-target guard also applies to this volume.

```bash
compose down
export CURRENT_RELEASE_DIR=/srv/minddy/releases/saved-source
export SUPABASE_DIR=/srv/minddy/supabase-restored
export MINDDY_ENV_FILE=/etc/minddy/restored.env
export RESTORE_OVERRIDE=/etc/minddy/restore-volumes.yml
export RESTORE_DB_CONFIG=minddy-restored-db-config
(cd "$BACKUP_DIR"; sha256sum --check SHA256SUMS)
test ! -d "$SUPABASE_DIR/docker/volumes/db/data"
test -z "$(find "$SUPABASE_DIR/docker/volumes/storage" -type f -print -quit 2>/dev/null)"
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing restore volume." >&2
  exit 1
fi
sudo tar --numeric-owner --acls --xattrs -xzf "$BACKUP_DIR/supabase-docker.tar.gz" \
  -C "$SUPABASE_DIR"
install -m 0600 "$BACKUP_DIR/instance.env" "$MINDDY_ENV_FILE"
cat > "$RESTORE_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
  deno-cache:
    name: minddy-restored-deno-cache
  caddy_data:
    name: minddy-restored-caddy-data
  caddy_config:
    name: minddy-restored-caddy-config
EOF
compose() {
  local files=(
    -f "$SUPABASE_DIR/docker/docker-compose.yml"
    -f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.full.yml"
    -f "$RESTORE_OVERRIDE"
  )
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" -xzf - -C /keys < "$BACKUP_DIR/db-config.tar.gz"
if [ -f "$BACKUP_DIR/storage-volume.tar.gz" ]; then
  export RESTORE_STORAGE_VOLUME=minddy-restored-filesystem-storage
  if docker volume inspect "$RESTORE_STORAGE_VOLUME" >/dev/null 2>&1; then
    echo "Refusing to overwrite an existing Storage restore volume." >&2
    exit 1
  fi
  docker volume create "$RESTORE_STORAGE_VOLUME"
  docker run --rm -i --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$RESTORE_STORAGE_VOLUME,dst=/objects" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /objects \
    < "$BACKUP_DIR/storage-volume.tar.gz"
  cat >> "$RESTORE_OVERRIDE" <<EOF
  $RESTORE_STORAGE_VOLUME:
    external: true
services:
  storage:
    volumes:
      - $RESTORE_STORAGE_VOLUME:/var/lib/storage
EOF
fi
compose create db
test "$(docker inspect "$(compose ps --all -q db)" --format '{{.Image}}')" = \
  "$BACKUP_HELPER_IMAGE"
cd "$CURRENT_RELEASE_DIR"
pnpm install --frozen-lockfile
if [ -f scripts/prepare-self-hosted-functions.mjs ]; then
  node -- scripts/prepare-self-hosted-functions.mjs --supabase-dir "$SUPABASE_DIR" \
    --env-file "$MINDDY_ENV_FILE"
fi
compose up -d --wait db database-access api-gw auth rest storage
compose up -d --wait minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

### Restore managed or source backups {#logical}

For logical restoration, provision a blank stack with recorded PostgreSQL/Supabase versions and the matching configuration/keys. Confirm the target database and raw Storage destination before executing SQL. Restore roles, schema and data in one transaction, then migration history and managed policies. Stop target Storage and restore raw filesystem bytes or the S3 snapshot into a new empty backend. Do not upload through the Storage API. Managed providers require their supported restore workflow rather than filesystem commands. Check out the saved application commit and preserve its keys while changing isolated target origins.


The following logical extraction, `run.sh` and filesystem Storage commands are only for an operator-controlled backend. For provider-managed Supabase, restore database and raw object bytes into an empty provider target using its supported process, then configure and start minddy using the [source installation procedure](/docs/installation#source). Do not run local Compose commands for a supabase.com project.

Before the first database start, the sequence below restores the saved key-volume archive into a new volume and adds a unique `docker-compose.restore-keys.*.yml` to the installed Compose file list. Keep that override for every later operation. Legacy backups containing only `pgsodium_root.key` must use a verified recovery procedure that restores its original ownership, permissions and mount before startup; the sequence stops rather than generating replacement keys.

Prepare the saved upstream Supabase checkout first, with its original static files under `volumes/`, and point `RESTORE_SUPABASE_DIR` to its `docker` directory. The configuration archive deliberately excludes `volumes/`; it cannot provision this checkout by itself. The checks below require its saved commit and initialization files and reject existing database or Storage data. Keep public ingress blocked, and run the Bash sequence with `set -euo pipefail` so a failed check or extraction stops before startup.

```bash
set -euo pipefail
export RESTORE_DB_URL='postgresql://postgres:...@restore-db:5432/postgres'
export RESTORE_SUPABASE_URL='https://restore-supabase.example.test'
export RESTORE_APP_URL='https://restore-tickets.example.test'
export RESTORE_ANON_KEY='...'
export RESTORE_SERVICE_ROLE_KEY='...'
export RESTORE_SUPABASE_DIR=/srv/restore/supabase/docker
test "$(git -C "$RESTORE_SUPABASE_DIR" rev-parse HEAD)" = \
  "$(cat "$BACKUP_DIR/supabase-commit.txt")"
for file in volumes/db/realtime.sql volumes/db/webhooks.sql volumes/db/roles.sql \
  volumes/db/jwt.sql volumes/db/_supabase.sql volumes/db/logs.sql \
  volumes/db/pooler.sql volumes/api/envoy/envoy.yaml volumes/api/envoy/cds.yaml \
  volumes/api/envoy/lds.template.yaml volumes/api/envoy/docker-entrypoint.sh \
  volumes/pooler/pooler.exs; do
  test -f "$RESTORE_SUPABASE_DIR/$file"
done
test ! -d "$RESTORE_SUPABASE_DIR/volumes/db/data"
if [ -e "$RESTORE_SUPABASE_DIR/volumes/storage" ]; then
  STORAGE_FIRST_OBJECT="$(find "$RESTORE_SUPABASE_DIR/volumes/storage" -type f -print -quit)"
  test -z "$STORAGE_FIRST_OBJECT"
fi
tar -C "$RESTORE_SUPABASE_DIR" \
  -xzf "$BACKUP_DIR/config/supabase-compose.tar.gz"
install -m 0600 "$BACKUP_DIR/config/supabase.env" "$RESTORE_SUPABASE_DIR/.env"
cd "$RESTORE_SUPABASE_DIR"
if [ -f "$BACKUP_DIR/config/pgsodium_root.key" ] && \
   [ ! -f "$BACKUP_DIR/config/db-config.tar.gz" ]; then
  echo "Legacy standalone key backup: restore its original ownership and mount before startup." >&2
  exit 1
fi
test -f "$BACKUP_DIR/config/db-config.tar.gz"
test -f "$BACKUP_DIR/config/postgres-image-id.txt"
export RESTORE_DB_CONFIG=minddy-logical-restored-db-config
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing key restore volume." >&2
  exit 1
fi
RESTORE_KEYS_OVERRIDE="$(mktemp docker-compose.restore-keys.XXXXXX.yml)"
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/config/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /keys \
  < "$BACKUP_DIR/config/db-config.tar.gz"
cat > "$RESTORE_KEYS_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
EOF
sh run.sh config add "$RESTORE_KEYS_OVERRIDE"
sh run.sh start
psql "$RESTORE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc \
  'select current_database(), inet_server_addr(), version()'
```

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/roles.sql" \
  --file "$BACKUP_DIR/database/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$BACKUP_DIR/database/data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/history_schema.sql" \
  --file "$BACKUP_DIR/database/history_data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/managed_policies.sql" \
  --dbname "$RESTORE_DB_URL"
```

```bash
cd "$RESTORE_SUPABASE_DIR"
docker compose stop storage imgproxy
test -d "$RESTORE_SUPABASE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$RESTORE_SUPABASE_DIR/volumes" \
  -xzf "$BACKUP_DIR/storage-files.tar.gz"
docker compose up -d storage imgproxy
```

```bash
export RESTORE_RELEASE_DIR="/srv/restore/minddy/releases/$BACKUP_ID"
git -C "$MINDDY_REPO" worktree add --detach "$RESTORE_RELEASE_DIR" \
  "$(cat "$BACKUP_DIR/minddy-commit.txt")"
cd "$RESTORE_RELEASE_DIR"
install -m 0600 "$BACKUP_DIR/config/minddy.env" .env.local
export MINDDY_PUBLIC_SUPABASE_URL="$RESTORE_SUPABASE_URL"
export MINDDY_PUBLIC_SUPABASE_ANON_KEY="$RESTORE_ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$RESTORE_SERVICE_ROLE_KEY"
export MINDDY_PUBLIC_APP_URL="$RESTORE_APP_URL"
pnpm install --frozen-lockfile
pnpm build
pnpm verify:supabase --db-url "$RESTORE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```


After the source build and verification above, start the recovered application with `pnpm start` or the recorded process supervisor from the [source installation procedure](/docs/installation#source). Keep public ingress and jobs closed until the checks below pass.

### Prove recovery before relying on it {#restore-and-roll-back-verify}

Compare recorded database/object counts. Authenticate with the restored account and MFA, read encrypted project/issue/page content and download objects from every bucket with matching SHA-256. Check restored integrations, revoked keys, Realtime, jobs, OAuth/MCP and callback origins. Record destination paths, volumes, versions, elapsed time and observed data loss window. After migration failure, use the matching pre-update set for rollback. Reopening writes after backup introduces later changes that a rollback can lose. Never invent reverse migrations or claim a successful restore from healthy containers alone.
