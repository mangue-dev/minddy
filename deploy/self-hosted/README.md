# Self-hosted deployment assets

This directory is reserved for versioned minddy self-hosting assets. It belongs
to the public main repository; no second deployment repository is part of the
supported distribution.

## Reference Compose profiles

Both profiles use the release-pinned images recorded in `compatibility.json`.
Copy `.env.example` to a protected `.env`, replace every placeholder, and use
the tagged release directory rather than a development checkout. The guided
file deliberately contains only deployment settings; use the root
[`../../.env.example`](../../.env.example) for an exhaustive list of optional
application integrations.

On a Linux server with Docker, the normal first installation is one command,
`curl -fsSL https://www.minddy.app/install.sh | sudo sh`. Each release
attaches `minddy-self-hosted.tar.gz`, built by
[`scripts/build-self-hosted-bundle.mjs`](../../scripts/build-self-hosted-bundle.mjs)
from this directory's runtime files, `minddyctl` and a `release.env` that pins
the application and `minddy-ops` image digests; `install.sh` verifies its
Sigstore signature before unpacking it. `minddyctl` then runs the installer,
migrations and doctor in the `minddy-ops` image built from
[`ops.Dockerfile`](ops.Dockerfile). See
[docs/self-hosting.md](../../docs/self-hosting.md#installation-one-command-on-a-server).
`sudo minddyctl update` later moves the server to the next release, with a
backup first and a return to the previous release on failure; see
[updates of a minddyctl server](../../docs/self-hosting-operations.md#updates-of-a-minddyctl-server).

From a clone of the release tag, use `pnpm self-host:install`. It makes
the same configuration explicit, refuses to replace an existing environment
file, and then starts the profile and bootstrap. Run `pnpm self-host:doctor`
afterward for a redacted health and configuration report. The manual commands
below remain the advanced/operator-controlled path.

### Managed Supabase

Use `compose.managed.yml` when the operator already has a compatible managed or
self-hosted Supabase project. It starts minddy and Caddy; it never starts,
copies, or changes Supabase services.

```bash
export MINDDY_DEPLOY_DIR=/srv/minddy/release/deploy/self-hosted
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
sudo install -d -m 0700 -o "$(id -un)" /etc/minddy
install -m 600 "$MINDDY_DEPLOY_DIR/.env.example" "$MINDDY_ENV_FILE"
# Edit $MINDDY_ENV_FILE, including the Supabase Cloud URL and keys.
docker compose --env-file "$MINDDY_ENV_FILE" \
  -f "$MINDDY_DEPLOY_DIR/compose.managed.yml" up -d
```

The same command starts the scheduler, which drives Numo turns and routines.
No additional profile, desktop app, or external execution account is required.
Numo does not run code, so neither profile contains a container runner or
mounts the Docker socket.

### Official Supabase stack

Use `compose.full.yml` only with the upstream revision recorded in the matching
compatibility row. `scripts/fetch-official-supabase.mjs` creates an isolated
upstream checkout at the pinned commit. It refuses a non-empty target and
verifies both upstream files before Compose reads them. That checkout is an
operator-owned input, not a copy maintained in this repository.

```bash
export MINDDY_RELEASE_DIR=/srv/minddy/release
export MINDDY_DEPLOY_DIR="$MINDDY_RELEASE_DIR/deploy/self-hosted"
export MINDDY_SUPABASE_DIR=/srv/minddy/supabase
node "$MINDDY_RELEASE_DIR/scripts/fetch-official-supabase.mjs" \
  --destination "$MINDDY_SUPABASE_DIR"
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
sudo install -d -m 0700 -o "$(id -un)" /etc/minddy
install -m 600 "$MINDDY_DEPLOY_DIR/.env.example" "$MINDDY_ENV_FILE"
# Configure the upstream Docker environment and minddy variables in this file.
docker compose --env-file "$MINDDY_ENV_FILE" \
  -f "$MINDDY_SUPABASE_DIR/docker/docker-compose.yml" \
  -f "$MINDDY_DEPLOY_DIR/compose.full.yml" up -d
```

The full profile removes every upstream public host port, including the API
gateway's. Caddy is the only public service.

The full profile starts the upstream services minddy calls: PostgreSQL, Auth,
PostgREST, Realtime, Storage and the API gateway. minddy has no Edge Function,
never asks Storage to transform an image and connects to PostgreSQL directly,
so Compose profiles keep Edge Functions, imgproxy and Supavisor off
(`supabase-unused`). Studio and postgres-meta, the operator's tools, start on
request with `minddyctl studio` (profile `studio`). The upstream file stays
unchanged; `minddyctl up` removes the containers of these services left by an
earlier release. PostgreSQL binds only to the host
loopback on `MINDDY_POSTGRES_BIND_PORT` for bootstrap and maintenance. Upstream
PostgreSQL and Storage paths remain persistent exactly as defined by the
official distribution; Caddy
uses the named `caddy_data` and `caddy_config` volumes for certificates and
state. Do not change individual upstream service images or make local edits in
`$MINDDY_SUPABASE_DIR`; fetch the next matrix-pinned revision during an upgrade.

## TLS and network boundary

For a public deployment, set `MINDDY_HOST` and `MINDDY_SITE_ADDRESS` to the DNS
hostname and provide `CADDY_EMAIL`. Caddy then obtains and renews certificates
automatically, with P-384 keys (`key_type` in the Caddyfiles); a certificate
issued before that setting keeps its key until it renews. Ensure ports 80 and
443 reach the host and DNS resolves before starting the profile. For a
pre-existing TLS load balancer, bind Caddy to loopback with
`MINDDY_HTTP_BIND_ADDRESS=127.0.0.1` and configure that balancer to proxy to it.

Both profiles support a server confined to a trusted private network. Set
`MINDDY_HOST` to its private IPv4 address and
`MINDDY_SITE_ADDRESS=http://<private-ip>`. For the complete profile, also set
`SUPABASE_SITE_ADDRESS=http://<private-ip>:8000` and
`MINDDY_SUPABASE_HTTP_BIND_ADDRESS=0.0.0.0`. Restrict ports 80 and 8000 to the
LAN, keep router ports 80, 443, and 8000 closed, and never expose this HTTP mode
to the internet.

For public HTTPS, the complete profile also requires `SUPABASE_HOST`; Caddy
terminates TLS for it and sends API traffic to the upstream `api-gw` service. For a
private full stack, the installer derives the Supabase API address from the
server IP and uses port 8000. PostgreSQL and all other internal service ports
are never published by the reference profile.

## Scheduled jobs and checks

`scheduler.mjs` holds no job list: every minute it asks the internal `minddy`
service which jobs are due (`/api/cron/schedule`), calls them and reports each
run back, all with `CRON_SECRET`. A job missed while the server was stopped
runs once at the next start. `CRON_SECRET` is generated by the installer and
the scheduler starts by default.

Releases up to v0.11.0 also shipped an `agent-runner` service. It no longer
exists: when upgrading, start the profile with `--remove-orphans` so Compose
deletes the retired container, and remove `AGENT_EXECUTION_BACKEND`,
`AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, and `AGENT_CONTROL_ORIGIN` from the
protected environment. The application joins the `app_egress` network for
outbound Supabase, AI provider, and forge traffic.

Run the versioned validation before an operator smoke test:

```bash
node "$MINDDY_RELEASE_DIR/scripts/validate-self-hosted-compose.mjs"
```

It renders both Compose profiles with safe disposable values and confirms that
the pinned Caddy and scheduler images include `linux/amd64` and `linux/arm64`.
For a live smoke test, use a disposable Supabase project and a disposable DNS
name. The command starts a fresh profile, waits for health checks, proves Caddy
serves the app and redirects HTTP to HTTPS, restarts the application and proxy,
and starts scheduled jobs:

```bash
node -- "$MINDDY_RELEASE_DIR/scripts/smoke-self-hosted-compose.mjs" \
  --profile managed \
  --env-file "$MINDDY_ENV_FILE" \
  --public-url "https://tickets.example.test"
```

After creating a project and attachment, pass an authenticated, stable read URL
with `--persistence-url` to compare its response before and after the restart.
Inspect `docker compose logs scheduler` after the next schedule boundary for the
expected endpoint calls. Each call prints one line with its time, endpoint, HTTP
status and duration. A non-2xx status, a network error or no response within
300 seconds is printed to standard error with its reason; a pass that times out
may still be running in the application. A pass missed while the scheduler was
stopped is not run again. Record the TLS certificate issuer and the preserved
project and attachment before declaring a public instance ready.
