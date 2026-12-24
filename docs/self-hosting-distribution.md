# Self-hosted distribution contract

This document is the binding distribution and compatibility contract for a
self-hosted minddy release. It applies to every public `vMAJOR.MINOR.PATCH`
tag and is the entry point before following the installation and operations
runbooks.

## Distribution decision

The public [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy)
repository is the only minddy distribution repository. Source, migrations,
self-hosting documentation, compatibility records, checksums, and future
deployment assets belong there and are released together from an immutable tag.
There is no separate minddy self-hosting repository, private deployment
repository, or unversioned installer that an operator must trust.

The canonical artifacts are the tagged source release and its GitHub release
assets, plus the official image at `ghcr.io/mangue-dev/minddy:vX.Y.Z`. The image
digest, platform list, SBOM/provenance locations, and signature identity are
recorded in the release manifest and documented in
[container-image.md](container-image.md). A Helm chart or installer is not an
additional supported distribution until it is versioned under
`deploy/self-hosted/`, listed in the release manifest, and documented here. The
upstream Supabase Docker configuration remains an external dependency; minddy
does not fork or republish it.

Each public release guarantees all of the following:

- a complete source tree, migration history, bootstrap and verification scripts;
- a compatibility entry in
  [`deploy/self-hosted/compatibility.json`](../deploy/self-hosted/compatibility.json);
- release notes, checksums, migration diff, immutable source tag, and a
  signed multi-platform OCI image with attached SBOM and provenance; and
- documentation for installation, maintenance, backup, restoration, and
  rollback.

It does not guarantee an operator's DNS, certificates, host capacity, upstream
Supabase availability, backup retention, or optional third-party service.

## Supported deployment paths

Both paths require minddy's Node.js application, one canonical app
origin, and a Supabase service offering Postgres, Auth, Storage, and Realtime.
PostgreSQL by itself is not a supported substitute.

| Path | minddy provides | Operator provides and operates | Support boundary |
| --- | --- | --- | --- |
| **Simple** | Tagged application source, migrations, bootstrap/verification scripts, and runbooks | A managed Supabase project, app host, reverse proxy, secrets, backups, and scheduler | Supported when the Supabase project exposes the required APIs and `pnpm verify:supabase` succeeds. The managed provider's control plane and service incidents are outside minddy support. |
| **Complete** | The same minddy materials and an exact upstream Supabase compatibility pin | A complete official Supabase Docker stack, app host, proxy, secrets, persistent storage, backups, monitoring, and scheduler | Supported only with the upstream official Compose set and version in the compatibility matrix. Altered images, community charts, and individually upgraded Supabase services are operator-managed variants. |

The Supabase CLI local stack serves development, release acceptance and the
single-user installation the desktop app manages on one computer, where minddy
listens on loopback only. It must not be exposed as a shared or production
service and is not the complete deployment path.

The versioned reference Compose profiles live in
[`deploy/self-hosted/`](../deploy/self-hosted/). The managed profile consumes an
operator-provided Supabase endpoint. The complete profile is an overlay applied
to a checksum-verified, commit-pinned checkout of the official Supabase Docker
directory; this repository never carries a maintained copy of that stack.

Every release also publishes what a server needs to run either profile with
Docker as its only prerequisite:

- `ghcr.io/mangue-dev/minddy-ops`, built from
  [`deploy/self-hosted/ops.Dockerfile`](../deploy/self-hosted/ops.Dockerfile)
  for amd64 and arm64 with the same tag, scan, provenance attestation and
  keyless signature as the application image. It holds Node.js, `psql`, the
  installer, the migration runner, the doctor and the migrations, and never
  receives the Docker socket. Its digest is recorded in the release manifest
  (`opsContainer`) and in `minddy-v<version>-ops-container.txt`; a
  compatibility row that names `opsImage` must pin the same tag.
- `minddy-self-hosted.tar.gz`, a reproducible archive of the runtime files of
  `deploy/self-hosted/`, `minddyctl` and a `release.env` pinning both image
  digests, and `install.sh`. Both are signed with `cosign sign-blob` by the
  release workflow on `production`; their `.sigstore.json` bundles and
  `SHA256SUMS` entries are release assets. `install.sh` refuses a bundle whose
  signature does not match that workflow identity.

Public deployments require HTTPS. The documented localhost and private IPv4
HTTP modes are supported for isolated local or private-network use; they do not
provide TLS or qualify as public Internet deployments.

## Compatibility matrix

[`deploy/self-hosted/compatibility.json`](../deploy/self-hosted/compatibility.json)
is the machine-readable source of truth. The entry matching a release tag is
the only supported matrix for that release. Its values are intentionally exact:

- production hosts are Linux `amd64` or Linux `arm64`; other CPU architectures
  are not release-supported;
- the host must meet the recorded Docker Engine and Docker Compose plugin
  minimums; Docker Desktop is suitable for local acceptance but is not a
  production platform guarantee;
- the complete path uses the exact official Supabase Compose release recorded
  in the row's `supabase.completeOfficial` field and the image set it pins;
  upgrading a service image by hand is unsupported; and
- the simple path supports a managed service that provides the listed APIs and
  passes the release's verification command. A managed service has no
  operator-selected server version, so API capability—not an inferred internal
  version—is the compatibility check.

A new row must also clear the Supabase security floor. Release preparation
(`assertReleaseCompatibility` in `scripts/release-lib.mjs`) refuses a complete
path older than `MINIMUM_OFFICIAL_SUPABASE_RELEASE`, and
`pnpm validate:self-hosted-compose` refuses a pinned upstream Compose file whose
Realtime or Storage image is older than `MINIMUM_OFFICIAL_SUPABASE_IMAGES`.
Raise both constants, with the advisory identifiers in their comment, when a
Supabase advisory affects a service the complete path ships. When no official
release ships the fix yet, apply the advisory's workaround in
`compose.full.yml` and guard it in the validator, as
`assertStorageS3ProtocolMitigation` does for GHSA-2p28-q2vx-mw6w: it refuses a
pinned Storage image below `STORAGE_S3_PROTOCOL_PATCHED` unless the overlay
sets `S3_PROTOCOL_ENABLED: "false"` on `storage`, and
`assertStorageSignedUrlMitigation` for GHSA-96wh-5j83-x95c: it refuses a pinned
Storage image below `STORAGE_SIGNED_URL_PATCHED` unless the overlay gives
`storage` an empty `JWT_JWKS` set. `assertAuthOAuthServerMitigation` does the
same for GHSA-3vm6-7667-4q5h: it refuses a pinned Auth image below
`AUTH_OAUTH_TOKENS_PATCHED` unless the overlay sets
`GOTRUE_OAUTH_SERVER_ENABLED: "false"` on `auth`.
`assertAuthPartialConfirmationMitigation` covers GHSA-r7g6-jjgr-mh3q: below
`AUTH_PARTIAL_CONFIRMATION_PATCHED`, the overlay must keep manual linking and
the phone provider off on `auth`. A fix that only a newer
image of one service carries is pinned by digest on that service in the
overlay instead: `assertPostgresPatched` refuses an effective `db` image (the
overlay's, else upstream's) below the PostgreSQL minor of
`POSTGRES_PATCHED_MINORS` (CVE-2026-6460), and `compose.full.yml` pins
`supabase/postgres:17.12.0.000` until an official release ships it. Likewise,
`assertStudioPatched` refuses an effective `studio` image whose build date is
before `STUDIO_PATCHED_BUILD` (CVE-2026-144665, SQL injection through Table
Editor `ARRAY[...]` filters); every pinned release from `self-hosted/v0.7.2` on
already ships a later Studio build. Rows published
before a floor existed stay unchanged; their operators move to the first
release that clears it. The floor for GHSA-fgvp-cqg6-q8h2
(`self-hosted/v0.8.4`, Storage 1.89.9) was raised after v0.30.1; the v0.40.0
row is the first to reach it. The Storage floor moved to 1.89.10 for
GHSA-3m3f-pjv4-x2fp after v0.50.0; `self-hosted/v0.8.4` already clears it. The
v0.60.0 row moves to `self-hosted/v0.8.7` and raises the floors to it: Storage
1.105.1 (GHSA-96wh-5j83-x95c), Auth 2.200.0 (GHSA-r7g6-jjgr-mh3q and
GHSA-3vm6-7667-4q5h) and Realtime 2.146.0 (GHSA-2rcv-vpjw-5g6c).

The matrix is changed in the same pull request as a compatibility change. A
later minddy release may add a new row, but it never silently widens the
support promise of an already-published tag.

## Data and upgrade contract

minddy migrations are forward-only. New installations start from
`20270106090000_baseline.sql` and apply the later versioned files in
`supabase/migrations/` using `pnpm bootstrap:supabase` or, on a server
installed with `install.sh`, `minddyctl migrate`. Both use
`scripts/self-hosting-migrate.mjs`, which records each file in
`supabase_migrations.schema_migrations` like the Supabase CLI. Existing instances with
pre-baseline history must use the documented
`pnpm repair:squashed-migrations` procedure before migration.

An operator upgrades one published minddy release at a time: block writes,
create and verify a restorable database-plus-Storage backup, apply the target
migrations, deploy the target application, verify, then reopen writes. The
application and schema are one release set. There are no generated down
migrations; a rollback after an incompatible migration restores the matching
application, PostgreSQL, Storage bytes, and configuration backup together.

## Network, jobs, and persistence

The operator terminates TLS at an operator-controlled reverse proxy such as
Caddy or Nginx. Public HTTP must redirect to HTTPS. The proxy exposes the app
and, where needed, the Supabase API at their configured public origins; it must
not expose PostgreSQL, Studio, or internal service ports to the Internet.
`MINDDY_PUBLIC_APP_URL`, Supabase Auth URLs, OAuth callbacks, and any proxy
headers must agree on that canonical origin.

The reference Compose profiles start their HTTP scheduler by default. Other
deployments must provide an equivalent scheduler for the documented authenticated
HTTP endpoints and their schedules in `vercel.json`. The operator protects
`CRON_SECRET`, observes executions, and disables jobs during maintenance and
restore. Without a running scheduler, those jobs do not execute.

Persistent data consists of PostgreSQL, Supabase Storage object bytes, and the
operator's encrypted configuration and secrets. A complete backup captures all
three at one write-consistent point, plus the minddy tag and full Supabase
image/configuration identities. Local Docker volumes and S3-compatible Storage
are both valid when they are durable and are backed up with the corresponding
metadata. Ephemeral container filesystems are not persistent storage.

## Support policy and responsibility split

Minddy maintainers support the latest public release and its documented
previous-release upgrade path for the two matrix paths above. Support means
maintaining release metadata, migrations, verification tooling, and
best-effort community diagnosis of reproducible minddy defects. It does not
include operating an operator's infrastructure, providing an SLA, recovering
operator data, or supporting unpinned derivative deployments.

The operator is responsible for host and OS patching, capacity, Docker and
Supabase lifecycle, DNS, TLS, firewalling, access control, secrets, email,
backups, restore drills, monitoring, incident response, data-protection duties,
and every optional integration account. Minddy Cloud is a separate operated
service and is never a dependency or fallback for a self-hosted instance.

For installation, start with the
[step-by-step installer](https://www.minddy.app/self-hosting/install). Use
[self-hosting.md](self-hosting.md) for the supporting technical procedures. For an upgrade,
backup, restore, or rollback, use
[self-hosting-operations.md](self-hosting-operations.md).
