# Operate a self-hosted minddy instance

Use the same release checkout, protected environment file, and Compose files
as the [guided installation](self-hosting.md). A source build or a Supabase CLI
local stack is a different instance and cannot validate this installation.

## Reference Compose context

Open Bash and set paths to the instance you installed. These values are paths,
not credentials. The installer writes `MINDDY_ENV_FILE` to
`/etc/minddy/minddy.env`, outside release checkouts; an installation created by
an earlier installer may keep its `deploy/self-hosted/.env` path.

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

For `managed`, set `MODE=managed`; the function then uses only the managed
profile.

A server installed with `install.sh` keeps a different layout: the release
files sit flat in `/opt/minddy/current` (no `deploy/self-hosted/` folder), the
full profile's upstream directory is `/var/lib/minddy/supabase`, and
`/etc/minddy/minddyctl.conf` records the mode and both paths. Use `sudo
minddyctl` for `up`, `down`, `status`, `logs`, `migrate` and `doctor`; it sets
`MINDDY_DEPLOY_DIR` and `MINDDY_OPS_IMAGE` for Compose. Procedures it does not
cover yet use the context above with `CURRENT_RELEASE_DIR=/opt/minddy/current`,
`SUPABASE_DIR=/var/lib/minddy/supabase`, the compose file path without
`deploy/self-hosted/`, and those two variables exported from
`minddyctl.conf` and `/opt/minddy/current/release.env`. They run `pnpm`
scripts from a clone of the same tag. After editing `/etc/minddy/minddy.env`,
run `sudo minddyctl up`: the application reads `minddy.env.app`, which `up`
derives from it. Never run bare `docker compose` in the upstream Supabase directory:
it would omit the generated environment and minddy overlay. The full profile
uses fixed upstream container names, so two full stacks need separate Docker
daemons or must be operated sequentially.

The environment contains the public URLs, image pin, encryption secrets, and
absolute deployment paths. Do not `source` it as shell code or print it in a
report. The full profile routes server HTTP requests to the upstream API
gateway service, `http://api-gw:8000`, through `SUPABASE_INTERNAL_URL`; browsers, session-cookie names, generated
links, and attachment URLs retain the public Supabase origin.

Start the minddy scripts that accept `--env-file` as `node -- scripts/<name>.mjs`.
Node reads `--env-file` as its own option anywhere on its command line: it
loads the file into its environment, and it exits with code 9 when the file does
not exist yet. The `--` passes every later argument to the script. The
`pnpm self-host:*` commands already include it.

## Restart and recover an interrupted installation

```bash
compose stop minddy
cd "$CURRENT_RELEASE_DIR"
pnpm self-host:install -- --non-interactive --mode "$MODE" \
  --supabase-dir "$SUPABASE_DIR" --env-file "$MINDDY_ENV_FILE"
pnpm self-host:doctor -- --mode "$MODE" --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

In managed mode also supply the managed database connection to the installer
and doctor. In full mode it is derived privately from the existing environment.
A retry retains the image and generated secrets. PostgreSQL stays on its
internal network; a separate TCP proxy publishes only the host loopback port
54322 and API port 8001 for bootstrap and maintenance while Caddy is stopped. The installer recognizes ports owned by
the same running Compose project. It recompiles the pinned upstream main Edge
Function with frozen `jose` dependencies and networking disabled, then restarts
that stateless service. No JSR registry access is needed during startup.

## Hot backups and restores of a minddyctl server

A server installed with `install.sh` backs itself up with `minddyctl backup`
(MIN-1145); the public manual's backups article documents the commands, the
schedule and `/etc/minddy/backup.env`. This section records how they work, for
diagnosis and for recovery when a restore stops halfway. The cold procedures
below remain for source installations and as a last resort.

The work runs in the `minddy-ops` image, which never receives the Docker
socket. `scripts/self-hosting-backup.mjs` holds the archive format and the
database steps; `scripts/self-hosting-ops.mjs` exposes them as the `backup`,
`backup-open`, `restore-config`, `restore-database` and `backup-verify`
commands that `minddyctl` calls.

- **Consistency.** A `REPEATABLE READ` session exports a snapshot with
  `pg_export_snapshot()`, counts the rows of every table in it, and
  `pg_dump --snapshot` dumps `public`, `auth`, `storage` and
  `supabase_migrations` from the same snapshot as `supabase_admin`. Storage
  files are read afterwards, with `DAC_READ_SEARCH` and their `user.*`
  extended attributes. An object uploaded or deleted while the backup runs
  can have its file without its row, or its row without its file; every
  other object matches.
- **Archive.** A tar of `manifest.json` (release, Supabase pin, migration
  head, per-table row counts, SHA-256 of every file), `database/minddy.dump`
  (custom format), `config/` (`minddy.env`, `minddyctl.conf`, `backup.env`) and
  `storage/`, encrypted as it is written: a clear header (magic `MINDDYBK`,
  format, scrypt parameters and salt) authenticated as the data of every
  AES-256-GCM record of 1 MiB. A truncated, reordered or altered archive fails
  to open. The pgsodium key in the `db-config` volume is not archived: minddy
  keeps nothing in Supabase Vault, and the `vault` schema is not dumped.
- **Status.** `backup` and `backup-verify` write
  `/var/lib/minddy/status/backup.json` and `verify.json` (`ok`, timings,
  archive, size, SHA-256, remote copy, error). When the container dies before
  it can write, `minddyctl` records the failure itself with its run id. These
  files are what the administration reads (MIN-1146).
- **Restore (full profile).** `backup-open` decrypts into
  `/var/lib/minddy/restore-<id>`, checks every hash and refuses a newer release,
  a migration this release does not ship or another Supabase pin, before
  anything changes. `restore-config` puts the configuration back and keeps the
  replaced `minddy.env` as `minddy.env.before-restore-<archive id>`. `minddyctl`
  then stops the stack, renames `volumes/db/data` and `volumes/storage` to
  `*.before-restore-<id>`, starts the platform services on an empty data
  directory and runs `restore-database`: migrations as `postgres` up to the
  archive's head, then one transaction that sets
  `session_replication_role = replica`, truncates the archived tables of
  `public`, `auth` and `storage` and loads their rows with
  `pg_restore --data-only` (`auth.schema_migrations` and `storage.migrations`
  belong to the new services and are skipped). The row counts must equal the
  manifest's before the newer migrations run. `ops bootstrap`, the Storage
  files and a full `up` finish the restore.
- **A restore that stops halfway.** Before the stack is stopped, nothing has
  changed. After that, put the previous instance back by stopping the stack,
  moving the `*.before-restore-<id>` directories back to `volumes/db/data` and
  `volumes/storage`, restoring `minddy.env.before-restore-<archive id>` if the
  configuration changed, and running `minddyctl up`. The opened archive under
  `/var/lib/minddy/restore-<id>` holds data and keys in clear; `minddyctl`
  deletes it on exit, including on failure.
- **Verify.** `backup verify` starts the `supabase/postgres` image of
  `compose.full.yml` on an internal network, drops its `auth`, `storage`,
  `supabase_migrations` and `public` schemas, restores the dump with
  `--no-owner --no-privileges` (publications, event triggers and grants are
  filtered out), then compares tables, row counts and the migration head with
  the manifest and unwraps up to 20 `envelope_data_keys` with the archived
  `MINDDY_DATA_ROOT_KEY`.

### Continuous backups

`minddyctl backup continuous --on` adds `compose.continuous.yml` to every
Compose command of the complete profile while `MINDDY_BACKUP_CONTINUOUS=on` in
`/etc/minddy/backup.env`. Without it, the database runs exactly as
`compose.full.yml` sets it.

- **Path of a change.** PostgreSQL closes a WAL file at least every five
  minutes (`archive_timeout`) and copies it into
  `/var/lib/minddy/continuous/wal-spool`. The `continuous-backup` service runs
  `continuous-backup.mjs` in the `minddy-ops` image, as the database's user
  (100:101), without capabilities, and sends each file with WAL-G before it
  deletes it. The database never waits for the network; a bucket that does not
  answer fills the disk instead.
- **What it stores.** Under `<prefix>continuous/<id>/`: the WAL files, a base
  backup every day after 01:00 UTC (full once a week, a difference otherwise)
  and tar archives of the Storage files (new ones every hour, all of them once
  a week). WAL-G encrypts everything with `MINDDY_BACKUP_CONTINUOUS_KEY`, which
  the daily archive carries in `config/backup.env`.
- **One folder per history.** A restore gives the database a history of its
  own, so it changes `MINDDY_BACKUP_CONTINUOUS_ID` and starts with a full
  backup. Two servers never write into the same folder. Retention works inside
  the current folder only.
- **WAL-G.** `minddyctl` downloads the version pinned at the top of the script
  from GitHub into `/var/lib/minddy/continuous/bin` and checks its SHA-256. To
  change the version, change the URL and both hashes together, then run a
  restore with it. When an update cannot download the new one, the previous
  one stays in use.
- **`restore --to`.** Everything is downloaded into
  `/var/lib/minddy/restore-<id>` while minddy runs. The stack then stops,
  `volumes/db/data` moves to `data.before-restore-<id>`, and PostgreSQL replays
  the WAL files in a container named `minddy-recovery-<id>`, with archiving off
  and no other service. If the replay fails, the previous folder comes back
  and minddy starts on it. For `latest` on the same server, the files still in
  the spool are replayed too.
- **Upstream command.** `compose.continuous.yml` repeats the upstream `db`
  command to add the archiving settings;
  `scripts/validate-self-hosted-compose.mjs` fails when upstream changes it.

CI runs `scripts/self-hosting-backup.integration.test.mjs` in the installer
job: it backs up a running Supabase CLI stack with the `minddy-ops` image,
destroys it, restores into a stack started without migrations, checks the
sign-in, the Storage bytes and the table owners, then verifies the archive in a
throwaway database.

## The host agent and the admin dashboard's operations

The admin dashboard's **Instance** tab (MIN-1146) shows the server's state and
requests four operations: `backup`, `restart`, `doctor` and `update`. The app has no
access to Docker, so a host agent installed by `minddyctl` sits between the two.
`minddyctl install` and `minddyctl restore` install it; on a server installed
earlier, `sudo minddyctl agent install` adds it and `sudo minddyctl agent
remove` takes it away.

The agent is three systemd units that call `minddyctl agent`:
`minddy-agent.timer` runs it every minute, `minddy-agent.path` runs it as soon
as a request lands, and `minddy-agent.service` is the oneshot run itself. Each
run takes a lock (`flock`, or a lock directory without it), writes the state,
handles the waiting requests and writes the state again. An operation runs in
the background while the run keeps refreshing the state about every 30
seconds, so the dashboard sees it go from running to its result.

Everything lives under `$MINDDY_STATE_DIR/ops` (`/var/lib/minddy/ops`):

| Path | Written by | Mounted in the app |
| --- | --- | --- |
| `state/status.json` | the agent, root, `0644`, atomic rename | `/var/lib/minddy-ops/state`, read-only |
| `state/measures` | the agent, root, `0644`, one line every five minutes | with `state/` |
| `requests/` | the app (uid `10001`, directory `0700`) | `/var/lib/minddy-ops/requests`, read-write |

The app finds them through `MINDDY_OPS_DIR=/var/lib/minddy-ops`, which both
Compose profiles set. Without it, or when `status.json` is older than five
minutes, the tab shows the command to run on the server instead of a button.
`minddyctl status --json` prints the same state document on demand. Results
are kept as `status/operations/<id>.json` (the last 20), and the last
`minddyctl doctor --json` report as `status/doctor.json`.

`state/measures` is the history behind the tab's **Usage history** charts: a
line holds the Unix time, the processor's ticks since the host started (all,
idle), then the memory and the disk in KiB (available, total), with `-` for a
value the host does not give. The agent keeps the last thirty days, about
600 KB; deleting the file starts the history again.

The state carries the release and image, `docker compose ps` for every
service, the free space of Docker's data directory, the available memory, the
processor share used since the previous reading, the last backup and archive
check, the last diagnostic and the recent results. The scheduled jobs are not
in it: the scheduler reports each run to the app itself (see
[scheduled jobs](self-hosting.md#scheduled-jobs)).
`archive` is there while continuous backups are on, or when a writer other than
`minddyctl` adds it for a database it archives itself: `lastSentAt`, and
`pendingSince`, the date of the oldest change still waiting. The tab says **Late** after ten minutes.
It also carries the published releases: at most every six hours the agent
reads the latest release tag from GitHub (a `HEAD` request on the latest
release page) and the release list of `deploy/self-hosted/compatibility.json`
on the `production` branch, and caches the result in `status/releases`. The
state reports `latestRelease` and `nextRelease`, the release after the
installed one, which the dashboard's **Update** button installs.
`MINDDY_UPDATE_CHECK=0` in `/etc/minddy/minddyctl.conf` turns these requests
off. The last update's progress and result, `status/update.json`, is embedded
as `update`.

The alerts administrators receive (`lib/instance-alerts.ts` holds the ranges)
come from the same document. `/api/cron/instance-alerts` compares it with the
normal ranges every five minutes and keeps the watched problems in
`instance_alerts`; each change of a row is a conditional write, so an app
running several containers sends each message once. The scheduler cannot report
its own silence, so every app process also checks its last report every five
minutes and runs the pass itself while none arrives. Nothing outside the server
watches it: with the whole server or its database down, no alert leaves. The
operator's view is in the manual's
[Get told about a problem](../content/documentation/en/self-hosted-diagnostics.md#alerts).

### Threat model

A compromised app can write files in `requests/` and nothing else on the host.
The agent treats each file as hostile:

- it first moves the entry into `ops/inbox/`, which only root reaches, so the
  app cannot swap it for a link or a pipe between the checks and the read;
- the name must be `<uuid>.json` exactly (a trailing newline is refused), the
  file a regular file (never a symlink), at most 200 bytes and one line;
- the whole line must match the one canonical form
  `{"id":"<uuid>","operation":"backup|restart|doctor|update","requestedAt":"<ISO date>"}`,
  with the id equal to the file name, so no parameter reaches a command;
- at most five requests are read per run and one operation runs at a time;
  dot files (the app's temporary files) are removed after a minute.

A refused request is deleted and logged to journald as
`minddy-agent: refused <name>: <reason>`; nothing runs. While an update
started on the server holds `update.lock`, a valid request is refused and its
result says so (`refused`). A result still `running` when the next pass takes
the agent's lock, after a reboot or a killed pass, is settled as failed, and an
`update.json` still `running` with no live process behind its lock is settled
the same way, so the dashboard never waits forever. The operations themselves are the `minddyctl backup`, `restart`,
`doctor` and `update --yes` commands, unchanged. No release reaches the agent
from the app: `update` installs the release after the installed one, which the
agent computes itself. The app records who asked for each operation in
`app_config` (`instance_operations_history`, the last 20) after checking the
administrator session and a recent second factor; the agent never trusts the
request for identity. Read the agent's log with
`journalctl -u minddy-agent.service`.

`minddyctl restart` recreates the `minddy` container alone with its rendered
environment and waits for its health check, which is how a variable that
applies after a restart takes effect.

## Updates of a minddyctl server

`minddyctl update` moves a server installed with `install.sh` to the next
published release; the dashboard's **Update** button runs the same command
through the agent. The public guide is
[Instance updates](../content/documentation/en/update-an-instance.md#minddyctl).
The steps, each recorded in `status/update.json` (`download`, `backup`,
`pull`, `migrate`, `start`, `check`, then `rollback` on failure):

1. download the release bundle and verify its Sigstore signature against the
   release workflow, with the same signer, issuer and cosign image as
   `install.sh`;
2. unpack it into `/opt/minddy/releases/v<target>` (an existing folder is
   reused only when its `release.env` is identical), pull the target's
   `minddy-ops` image and run its `update-check`, which refuses a target with
   no row in its own compatibility table, a skipped release, a move backwards,
   and, in the full profile, a change of the official Supabase release;
3. run `minddyctl backup` and record the archive name;
4. save `minddy.env` as `minddy.env.before-update`, write the target's five
   pins (`MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_OPS_IMAGE`, `CADDY_IMAGE`,
   `SCHEDULER_IMAGE`) into `minddy.env`, point `/opt/minddy/current` at the
   target and pull the images;
5. render the application environment (which, in the full profile, also adds
   the [session signing keys](#session-signing-keys) when the file has none)
   and run the target's `bootstrap`
   (migrations), then start the stack and recreate the services that mount a
   file of the release through `/opt/minddy/current` (`caddy`, `scheduler`,
   and `database-access` in the full profile): their Compose configuration
   does not change, so `up` alone would keep the previous release's files;
6. ask the running application for `/api/version` from inside its container
   and compare `release` with the target.

A failure before step 4 changes nothing. A failure from step 4 on restores
`minddy.env.before-update` and the previous `current` link and starts the
previous release again, without touching the database: each release's
migrations stay compatible with the release before it (see
[database environments](database-environments.md)). `minddyctl rollback` does
the same by hand while `minddy.env.before-update` exists. When the previous
release does not start either, the state stays `failed` at step `rollback` and
the operator restores the pre-update archive. An update interrupted by Ctrl-C
or `systemctl stop` records `failed` at step `stopped`, with `minddyctl
rollback` as the way back when the target was already set up.

The application reports its own release in `/api/version` from
`NEXT_PUBLIC_APP_VERSION`; the release workflow also builds the image with
`MINDDY_GIT_COMMIT_SHA`, so a self-hosted instance shows the new-version banner
after an update like the hosted one. A server whose `minddyctl` predates
`update` moves with `install.sh --update`, which places the target release
without switching to it and runs that release's `minddyctl update --to
<target>`. The same command repairs a 0.60.0 server whose installation stopped at
`ops bootstrap`: an update that finds no backup passphrase creates it first,
then turns on the daily backup and the host agent.

## Complete cold backup for the full reference profile

This Linux procedure covers the pinned official Supabase **filesystem Storage**
layout. It stops the whole Compose project, including PostgreSQL, before
copying physical database files. It preserves Auth, application data, Storage
metadata and bytes, migration history, policies, Vault keys, and configuration
at one consistent point. Use the same CPU architecture and exact PostgreSQL
image when restoring it. A PostgreSQL major upgrade requires a separate logical
migration. For managed Supabase or S3, use the logical/provider procedure below.

Set an encrypted destination with sufficient space outside the active data
folder. Announce the write outage; stop any external workers that access the
database directly. Do not use `down --volumes` on the source.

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
# No writes or open PostgreSQL files remain after every service has stopped.
sudo tar --numeric-owner --acls --xattrs -C "$SUPABASE_DIR" \
  -czf "$BACKUP_DIR/supabase-docker.tar.gz" docker
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/instance.env"
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" -czf - -C /keys . > "$BACKUP_DIR/db-config.tar.gz"
# Keep the deployed Compose files. Recompile the offline function bundle on restore.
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

Copy this sealed, encrypted set to an independent backup disk or host and
verify the checksums there. Keep TLS certificate storage separately if your
certificate policy requires retaining it; Caddy can otherwise obtain new
certificates after restore. A local second copy checks the procedure, but is
not protection against host loss. Preserve the verified release assets and
OCI digests with the backup. Retain the original database image by digest;
`postgres-image-id.txt` detects a different local image before physical restore.
The sealed `instance.env` contains `MINDDY_DATA_ROOT_KEY`; a database or Storage
backup alone cannot decrypt application content. Because this complete backup
includes both key and data, its outer encryption and access controls are the
confidentiality boundary. Verify that the restored environment uses the same key.
For a planned change of that key, follow the
[offline root-key rotation procedure](security/encryption/root-key-rotation.md)
while all application instances are stopped.

Keep writes closed through an update. For a backup-only operation, resume with
`compose up -d --wait` after the sealed copy has been verified.

## Update the installed OCI instance

The order is **stop writes → sealed backup → target migrations → target image →
verify → reopen**. Download the next release into a separate checkout, verify
its tag, asset checksums and signed OCI digest as in
[clean-room verification](self-hosting-clean-room.md#1-prepare-the-disposable-host),
and run its frozen dependency install. Compare compatibility rows first. When
the target row pins another official Supabase release, also follow
[the upstream release change](#move-to-a-new-pinned-supabase-release) inside
the same outage; never change individual upstream images.

Make a protected copy of the current environment for the target. In that copy,
change only `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR`, and
`MINDDY_ENV_FILE` to the verified target identities and absolute paths. Retain
all credentials, URLs, encryption keys and feature choices. This deliberate
configuration change is why a resumed installer rejects a different `--image`.
An environment created by an earlier release may also contain
`AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET` and
`AGENT_CONTROL_ORIGIN`. The application no longer reads them; delete them from
the target copy. The `--remove-orphans` flag below deletes the retired
`agent-runner` container.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_ENV_FILE=/etc/minddy/target.env
install -m 0600 "$MINDDY_ENV_FILE" "$TARGET_ENV_FILE"
# Edit the four deployment identity fields in TARGET_ENV_FILE as described above.
# Review the release notes and the migration diff before proceeding.
compose up -d --wait db database-access api-gw auth rest storage
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
# Derive the loopback URL without putting a password in shell history or logs.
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
# Services the full profile no longer starts (MIN-1222); --remove-orphans keeps them.
compose --profile studio --profile supabase-unused rm --stop --force \
  studio meta supavisor imgproxy functions
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

The scheduler stays stopped through the maintenance doctor check, so no
scheduled job runs while Caddy and the scheduler are stopped. The final `compose up` starts scheduling
and public ingress only after those checks pass. Run the ordinary doctor again
after reopening; `--maintenance` deliberately rejects a running scheduler.

Caddy stays stopped until the final full-stack startup, so both public entry points stay
closed during migrations. Then sign in, verify the recorded project and issue
identifiers, download the attachment and compare its SHA-256, and check the
revoked integration key still fails. Reopen external workers only after these
checks. Record the exact image digest and migration history. Managed mode uses
the same target-environment and image sequence, with provider-controlled database
and Storage backup/migration access instead of starting local database services.

## Move to a new pinned Supabase release

A target compatibility row can pin a newer `self-hosted/vX.Y.Z` release of
official Supabase, as v0.20.1 does with `self-hosted/v0.8.3` to clear the
Storage and Realtime advisories of October 2026. The minddy update and the
upstream change then share one outage and one sealed backup. The PostgreSQL
major version must stay the same; a major upgrade requires a separate logical
migration.

The full overlay drops every Linux capability from the services that do not
need root's rights (the gateway, Auth, PostgREST, Realtime, Storage, the
application, Caddy and the scheduler) and gives back only `DAC_OVERRIDE` to
Storage and `NET_BIND_SERVICE` to Caddy. When a new upstream release changes a
service's user or entrypoint, check on a test instance that every service of
`compose ps` still reaches `healthy`, and that an upload to Storage succeeds,
before moving the production instance.

`self-hosted/v0.8.3` still ships Storage 1.81.0, affected by
GHSA-2p28-q2vx-mw6w, so the full overlay turns off the Storage S3 protocol,
which minddy does not use. On v0.20.1, add the same
`S3_PROTOCOL_ENABLED: "false"` entry under `storage` in the release's
`compose.full.yml` and run `compose up -d --wait storage`.

### Storage role `none` advisory

`self-hosted/v0.8.3` ships Storage 1.81.0, also affected by
GHSA-fgvp-cqg6-q8h2: a validly signed token with `role: "none"` makes Storage
run its queries as `supabase_storage_admin`, which owns the Storage tables and
bypasses their row-level security. Storage 1.89.9 fixes it, and official
`self-hosted/v0.8.4` ships Storage 1.89.12. v0.40.0 moves to it with the
sequence below, and v0.60.0 to `self-hosted/v0.8.7`, below which release
preparation refuses a new row; do not upgrade the Storage image alone.

The reference profiles have no issuer for that role, so the advisory needs no
interim setting. On v0.30.1 and earlier, confirm it on the instance: the
`auth` service sets no `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` variable, and every
user has the `authenticated` role.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc \
  "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

If a hook is enabled, remove it or make it emit an existing database role, and
treat tokens it already signed as valid until `JWT_EXPIRY` has passed. Storage
logs still show `role: none` for such requests, so search them for it.

Never check out the new commit in the existing upstream directory: it holds the
live database and Storage bytes. Fetch the target checkout into a new directory
with the target release tooling, then move the data directories into it after
the cold backup has stopped every service. From `self-hosted/v0.8.3`, Envoy
replaces Kong and its service is named `api-gw`; remove the stopped
`supabase-kong` container, which the new Compose files no longer define. In
the full profile, run this after the sealed backup and before the update
sequence above, which then starts `api-gw` with the target overlay.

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

The named `db-config` and Storage volumes belong to the `minddy-full` Compose
project and stay attached. Keep the previous upstream directory until the
reopened instance passes its checks; rolling back means restoring the sealed
backup with the previous release and its saved upstream commit. The existing
environment needs no new upstream variable, and the overlay removes the
gateway's host port, so `API_GW_HTTP_PORT` has no effect.

### PostgreSQL CVE-2026-6460

Official releases up to `self-hosted/v0.8.7` run `supabase/postgres:17.6.1.136`
(PostgreSQL 17.6). Below 17.12, a role that can create objects can run code as
the operating-system user of the database server. Releases after v0.30.1 pin the
patched image on `db` in `compose.full.yml`. It stays on major 17, so the data
directory starts as is with no `pg_upgrade`, and the image ships its C
extensions built against 17.12. The release update
sequence picks it up; it is not an individual service upgrade, since the
override belongs to the minddy release and the validator checks it.

On v0.30.1 and earlier, take the sealed backup, add this block to the current
release's `compose.full.yml`, then restart the database and the services that
depend on it:

```yaml
services:
  db:
    image: supabase/postgres:17.12.0.000@sha256:8630950b489ecc70563300180287a98c192a4a48f5ae00b4febdaeea1abe85de
```

```bash
compose up -d --wait
compose exec db psql -U postgres -Atc "show server_version"
compose exec db psql -U postgres -Atc \
  "select e.extname, e.extversion, a.default_version from pg_extension e
   join pg_available_extensions a on a.name = e.extname
   where a.default_version <> e.extversion"
```

The first query must print 17.12 or later. The second lists extensions whose
SQL objects lag their new library; from 17.6.1.136 it lists `supabase_vault`
(0.3.1 to 0.3.2). Run `ALTER EXTENSION <name> UPDATE` for each, as `postgres`,
before reopening the instance.

### Studio CVE-2026-144665

Studio builds before `2026.06.01-sha-a4334a2` copy Table Editor filter values
written as `ARRAY[...]` into SQL unescaped, so a crafted Table Editor link runs
SQL with Studio's privileges when a project member opens it. Every upstream
release a compatibility row pins ships a later build (`self-hosted/v0.7.2`:
`2026.08.03`, v0.8.3: `2026.10.12`, v0.8.4: `2026.11.02`, v0.8.7:
`2026.12.21`), so no supported
installation needs action, and `assertStudioPatched` refuses a future row that
would pin an older one. If you changed the `studio` image yourself, check its
tag with `docker compose ps studio`.

The upstream gateway serves Studio on every path outside the Supabase APIs,
behind the shared dashboard password, so a crafted link to the public Supabase
origin reached it. `Caddyfile.full` now forwards only `/auth/v1`, `/rest/v1`,
`/realtime/v1`, `/storage/v1`, `/functions/v1` and `/graphql/v1`, and answers
404 elsewhere, Studio and postgres-meta (`/pg/`) included. Since MIN-1222,
neither runs until you ask: `sudo minddyctl studio` starts both, then tunnel
the loopback maintenance port from your workstation with
`ssh -L 8001:127.0.0.1:8001 <server>`, browse to `http://127.0.0.1:8001` and
sign in with `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD`.
`sudo minddyctl studio stop` closes them; `minddyctl up` closes them too.

### Session signing keys

Since MIN-654, Auth in the full profile signs sessions with a P-256 key
(ES256) instead of `JWT_SECRET`. The application then verifies a session
locally against the public key set Auth publishes
(`lib/server/auth-jwks.ts`, fetched through `SUPABASE_INTERNAL_URL`), instead of
calling Auth's `/user` endpoint on every request (`lib/server/api-auth.ts`). The
live session and MFA check stays. On the Cloud's production server, at 50
simultaneous users, the 95th-percentile response time fell from 1.66 s to
0.96 s, and Auth's CPU from 26 % of a core to 1 %.

`ensureSigningKeys` in `scripts/self-hosting-install.mjs` writes two lines to
the deployment file, in the shape of the official
`utils/add-new-auth-keys.sh`:

| Variable | Holds | Read by |
| --- | --- | --- |
| `JWT_KEYS` | the P-256 private key, then `JWT_SECRET` as an `oct` key | `auth` (`GOTRUE_JWT_KEYS`) |
| `JWT_JWKS` | the P-256 public key, then `JWT_SECRET` as an `oct` key | `rest` (upstream `PGRST_JWT_SECRET`), `realtime` (`API_JWT_JWKS`) |

The secret stays in both sets: it signs the `anon` and `service_role` keys, and
the sessions signed before the change. Neither line reaches the application
(`APP_EXCLUDED_KEYS`); Auth publishes only the public key at
`/auth/v1/.well-known/jwks.json`. `storage` keeps its empty set (see
[Storage signed-URL advisories](#storage-signed-url-advisories)): minddy
reaches Storage with the `service_role` key alone, signed with the secret.

The installer adds the keys to a new full-profile file, and `minddy-ops
render-env` adds them before every `minddyctl up` and update to a file that
has none. It never replaces a key set, and a file with only one of the two
lines is left as it is, with a warning. Without the lines, `compose.full.yml`
passes `[]` and `{"keys":[]}`, and the stack signs with `JWT_SECRET` as before.
A rollback restores `minddy.env.before-update`, without the keys: access tokens
signed with the P-256 key are then refused, and the browser renews its session
once from its refresh token (`lib/session-revocation.ts`). Check a running
stack:

```bash
compose exec auth printenv GOTRUE_JWT_KEYS | grep -c '"EC"'
curl -fsS "$MINDDY_PUBLIC_SUPABASE_URL/auth/v1/.well-known/jwks.json"
```

#### Rotate the key

Once a year, on releases after v0.60.2:

```bash
sudo minddyctl signing-key rotate
# One hour later (JWT_EXPIRY), once the previous key's access tokens have expired:
sudo minddyctl signing-key retire
```

`rotate` (`rotateSigningKey` in `scripts/self-hosting-install.mjs`) writes a new
P-256 key as the only one with the `sign` operation, reduces the previous key
to its public half in both sets, and drops its private half. `minddyctl` then
recreates `realtime`, `rest` and `auth`, in that order: a verifier always knows
a key before Auth signs with it, so stopping halfway breaks nothing and
`minddyctl up` completes it. The application needs no restart; it fetches a key
it does not know. `retire` removes the previous key and recreates the same
services. A second `rotate` is refused until then.

Rehearsed on the Cloud's preview: a session opened before the rotation kept
working on the application, PostgREST, Auth and Realtime, a new sign-in used
the new key, and renewing the old session moved it to that key. After `retire`,
a token of the previous key was refused although it had not expired. PostgREST
answers 503 for under a second; Realtime takes about twelve to come back, and
clients reconnect alone.

- Retiring early signs nobody out: each open session renews once.
- The application keeps a retired public key for up to ten minutes
  (`JWKS_MAX_AGE_MS` in `lib/server/auth-jwks.ts`). If the private key leaked,
  run `retire` right after `rotate`, then `minddyctl restart`.
- `JWT_SECRET` stays trusted in both sets, so a rotation is not enough when the
  whole deployment file leaked.
- A backup or a rollback file made before the rotation holds the previous key:
  restoring it makes open sessions renew once.

#### Before another signature algorithm

NIST disallows new signatures with P-256, so with ES256, after 2027
([public-key algorithms](security-model.md#public-key-algorithms)). Two
algorithms can replace it:

- **ES384** (P-384), which NIST deprecates after 2028 and disallows after 2032.
  Auth 2.200.0 can sign with it, Realtime 2.190.20 accepts it, and
  `@supabase/auth-js` verifies it from 2.121.0, the version the application
  pins (`lib/server/api-auth-jwks.test.ts`). `createSigningKeys` and
  `readKeySets` in `scripts/self-hosting-install.mjs` still accept ES256 alone,
  and PostgREST has not been tried with it.
- **ML-DSA** (RFC 9964), which is post-quantum. Auth 2.201.0 cannot sign with
  it.

Three things to check before any change of algorithm:

- **Every verifier first.** For a published key of an algorithm that
  `@supabase/auth-js` does not know, `getClaims` throws and the application
  answers 503 to every request. Its support must ship in the application before
  Auth signs with the new key. PostgREST and Realtime need it too.
- **Size.** Measured with the pinned `@supabase/ssr`, for a synthetic Google
  account with a photo and saved preferences: the session `Cookie` header is
  7.6 kB with ES256 (3 cookies), 11.9 kB with ML-DSA-44 (4), 13.5 kB with
  ML-DSA-65 (5) and 15.8 kB with ML-DSA-87 (5). It fits: the application
  accepts 64 kB of headers (`--max-http-header-size` in `Dockerfile`),
  PostgREST at least 45 kB, the Supabase gateway 60 kB, Cloudflare 128 kB, and
  Caddy let through every size tried. A Node.js server left at its default of
  16 kB would not do.
- **Speed.** On an Apple silicon Mac, one verification takes 38 µs with ES256,
  and 52, 79 and 131 µs with the three ML-DSA levels: local verification stays
  worthwhile. Signing goes from 25 µs to between 250 and 500 µs, once per
  sign-in or renewal. ES384 is the slow one: on an x64 server with Node.js 24,
  verifying takes about 830 µs, against 85 µs with ES256 and 210 µs with
  ML-DSA-65. Measure the application again after the change.

### Storage signed-URL advisories

Storage before 1.105.1 accepts a signed URL signed by any key of its `JWT_JWKS`
set (GHSA-96wh-5j83-x95c); `self-hosted/v0.8.7` is the first official release
with the fix. Upstream leaves that set unset, so Storage trusts `JWT_SECRET`
alone; releases after v0.50.0 pin `JWT_JWKS: '{"keys":[]}'` on `storage` in `compose.full.yml`. On
v0.50.0 or earlier, check the running service; it must print `no key set` or
`{"keys":[]}`:

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

Otherwise add the same entry under `storage` in the release's
`compose.full.yml` and run `compose up -d --wait storage`. Do not upgrade the
Storage image alone. Storage up to 1.89.9 also lets an S3 presigned upload URL
copy any object (GHSA-3m3f-pjv4-x2fp); `self-hosted/v0.8.4` ships 1.89.12 and
the full profile keeps the S3 protocol off, so no supported installation needs
action for it.

### Auth OAuth server advisory

Auth before 2.200.0 accepts the tokens of its own OAuth 2.1 server on endpoints
meant for the user's session (GHSA-3vm6-7667-4q5h); `self-hosted/v0.8.7` is the
first official release with the fix. That server is off by default and minddy
never uses it; releases after v0.50.0 pin `GOTRUE_OAUTH_SERVER_ENABLED: "false"`
on `auth` in `compose.full.yml`. On v0.50.0 or earlier, check the running
service; it must print `false` or `not set`:

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

Otherwise add the same entry under `auth` in the release's `compose.full.yml`
and run `compose up -d --wait auth`. Auth then refuses every `/oauth/` route and
no longer renews the sessions of OAuth clients; the access tokens they already
hold stay valid until `JWT_EXPIRY` has passed. Do not upgrade the Auth image
alone.

### Partially confirmed accounts advisory

Auth before 2.199.0 gives a session to whoever signs up with the unconfirmed
identifier of an account whose other identifier, e-mail address or phone number,
is confirmed (GHSA-r7g6-jjgr-mh3q); `self-hosted/v0.8.6` is the first official
release with the fix. minddy never creates such an account; the Admin API,
Studio, SQL or manual account linking can. Releases after v0.50.0 pin
`GOTRUE_SECURITY_MANUAL_LINKING_ENABLED: "false"` on `auth` in
`compose.full.yml`. On v0.50.0 or earlier, the first command must print `false`
or `not set`. On any release that ships Auth below 2.199.0, the second must
print `0`:

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

Otherwise set the variable to `"false"` under `auth` as above. For each account
the second command counts, check the unconfirmed address or number with its
owner, then confirm or remove that address or number.

## Restore the full profile to a blank target

Restore with the release that made the backup and its saved upstream commit.
Releases before v0.20.1 pin `self-hosted/v0.7.2`, whose gateway service is
named `kong` instead of `api-gw`.

Use a new host/VM with the same architecture or, for a disposable rehearsal,
stop and remove source containers **without removing their data** before using
a new upstream checkout and new Compose volumes. Fixed upstream container names
prevent simultaneous full stacks on one daemon. Keep the source data directories
and sealed backup untouched.

1. Verify the backup checksums. Obtain the saved source tag and pinned upstream
   checkout in new directories. Install the frozen tooling dependencies.
2. Before extraction, verify that the target has no `docker/volumes/db/data`
   directory, no Storage objects, and no `db-config` volume. Record those facts.
   Do not run the normal installer or bootstrap against this empty target.
3. Extract `supabase-docker.tar.gz` into the new upstream directory with
   `sudo tar --numeric-owner --acls --xattrs -xzf`. This restores the **cold**
   PostgreSQL files and raw Storage together. Create a new named volume and
   extract `db-config.tar.gz` into it with the saved PostgreSQL image as a helper.
   Mount it at `/etc/postgresql-custom` using a target-only Compose override
   (`volumes: { db-config: { name: <new-volume-name> } }`).
4. Restore the protected environment. Change its absolute deployment paths,
   public origins and Auth redirect values for the new host; preserve passwords,
   JWT, Vault and application encryption keys. For a release up to 0.50,
   compile the offline main function into the new environment's `.functions`
   directory; later releases leave Edge Functions off. Start only the database,
   loopback proxy and Supabase dependencies, using the same Compose files plus
   that volume override. Compare the database image ID before starting it.
5. Start minddy with Caddy and the scheduler still stopped. Run
   the maintenance doctor against the restored database and migration history. Do not bootstrap a
   different release over the restored snapshot.
6. Start Caddy and the scheduler after the maintenance checks pass. Run the
   ordinary doctor, sign in with the restored account and MFA, and verify project,
   issue, integration and attachment identifiers plus the downloaded bytes.
   Confirm links, OAuth, MCP and callbacks use the new public origin. Record
   the target directories/volume name, counts and attachment SHA-256.

For a sequential rehearsal, the commands below create separate restored data
and volume identities. Run them from the saved source release tooling, after
verifying the backup and obtaining a fresh pinned upstream checkout. Replace the
example paths and volume names with new, unused values. `compose down` removes
only the stopped source containers and networks; its bind directories and named
volumes remain. Remove any disposable inbox container first if it holds those
networks open.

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
# Edit deployment paths, public origins, SITE_URL, SUPABASE_PUBLIC_URL,
# API_EXTERNAL_URL, host/site addresses, and ADDITIONAL_REDIRECT_URLS.
# Review the HTTP bind addresses when moving between localhost and a private LAN.
# Retain every secret and the saved release/image identity.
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
# Create without starting; compare the resolved database image before it reads data.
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
# Releases up to 0.50 run Edge Functions from a bundle they compile first.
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

Keep `RESTORE_OVERRIDE` in the restored instance's Compose context for every
future mutation, backup and update. A bare two-file `up` would select the source
volume names again. The doctor reads project status and the loopback API without
recreating containers. Start a new disposable inbox on the restored networks if
confirmation or recovery email is part of the rehearsal.

A rollback after migrations uses this complete pre-update backup on a blank
target. Changing only the application image back is allowed only when the
release notes explicitly guarantee schema compatibility. Keep the failed
updated stack stopped until the restored instance passes verification.

## Managed or custom Storage backups

The following logical procedure is for operator-managed source deployments,
managed Supabase and custom Storage backends. It is not a continuation of the
reference full-profile cold backup above. Map its database, Storage and proxy
commands to the **same** installed instance; provider snapshots must include raw
Storage bytes separately from PostgreSQL. Managed providers own their platform
roles and server filesystem, so use their supported restore workflow.

See the [logical backup and restore procedure](self-hosting-logical-operations.md)
for SQL schema/data exports, managed policies and provider Storage requirements.

## Filesystem Storage named volumes

A filesystem Storage named volume needs a separate sealed byte archive and a new named-volume restore target. The reference backup and restoration commands detect and preserve this profile; the upstream directory archive alone contains only bind-mounted bytes. See the [Docker Desktop Storage procedure](https://www.minddy.app/docs/storage-and-attachments#docker-desktop).
