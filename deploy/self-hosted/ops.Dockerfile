# syntax=docker/dockerfile:1.7

# minddy-ops: the operations image of a self-hosted server (MIN-1144).
# minddyctl runs it for the installation, migrations, the bootstrap, the
# diagnosis, and backups and restores (MIN-1145), so the host needs Docker
# and nothing else. It never receives the Docker socket; it reaches
# PostgreSQL over the Compose maintenance network.
#
# Build from the repository root:
#   docker build -f deploy/self-hosted/ops.Dockerfile .
# deploy/self-hosted/ops.Dockerfile.dockerignore limits the build context.

# Debian trixie ships the PostgreSQL 17 client, the server's major version.
FROM node:24.22.3-trixie-slim@sha256:4d00acb4bcc42c454c4eb801526f7ad7f772ea3bd4fd168c5cc2e384abcbb9d4 AS inputs

RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

# The official Supabase Docker files of this release, at the commit and with
# the checksums the compatibility matrix pins. The script refuses any other.
COPY package.json pnpm-lock.yaml ./
COPY deploy/self-hosted/compatibility.json deploy/self-hosted/functions-bundle.json deploy/self-hosted/
COPY scripts/fetch-official-supabase.mjs scripts/
RUN node scripts/fetch-official-supabase.mjs --destination /supabase-official \
    && rm -rf /supabase-official/.git

# The Edge Functions bundle vendors jose. Take the version the bundle pins and
# check the tarball against the integrity the lockfile records.
RUN <<'EOF'
set -eu
node --input-type=module <<'JS'
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
const version = JSON.parse(readFileSync("deploy/self-hosted/functions-bundle.json", "utf8")).joseVersion;
const entry = new RegExp(`\\n  jose@${version.replaceAll(".", "\\.")}:\\n    resolution: \\{integrity: (sha512-[A-Za-z0-9+/=]+)\\}`).exec(readFileSync("pnpm-lock.yaml", "utf8"));
if (!entry) throw new Error(`jose ${version} is not in pnpm-lock.yaml`);
const [{ filename }] = JSON.parse(execFileSync("npm", ["pack", `jose@${version}`, "--json", "--silent"], { encoding: "utf8" }));
const integrity = `sha512-${createHash("sha512").update(readFileSync(filename)).digest("base64")}`;
if (integrity !== entry[1]) throw new Error(`jose ${version} does not match the lockfile integrity`);
mkdirSync("/vendor/node_modules/jose", { recursive: true });
execFileSync("tar", ["-xzf", filename, "-C", "/vendor/node_modules/jose", "--strip-components=1"]);
JS
EOF

FROM node:24.22.3-trixie-slim@sha256:4d00acb4bcc42c454c4eb801526f7ad7f772ea3bd4fd168c5cc2e384abcbb9d4 AS runtime

ENV NODE_ENV=production

# Only the PostgreSQL client is added. npm, corepack and their binaries go:
# nothing in this image installs packages at run time. The upgrade takes the
# Debian security fixes published since the pinned base image, which the
# release scan would otherwise report (glibc, for one).
RUN apt-get update \
    && apt-get upgrade --yes --no-install-recommends \
    && apt-get install --yes --no-install-recommends ca-certificates postgresql-client-17 \
    && rm -rf /var/lib/apt/lists/* \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    && psql --version

WORKDIR /opt/minddy-ops

COPY package.json ./
COPY deploy/self-hosted/compatibility.json deploy/self-hosted/functions-bundle.json deploy/self-hosted/.env.example deploy/self-hosted/
COPY supabase/migrations supabase/migrations
COPY scripts/self-hosting-ops.mjs scripts/self-hosting-install.mjs scripts/self-hosting-doctor.mjs \
     scripts/self-hosting-migrate.mjs scripts/self-hosting-encryption.mjs scripts/bootstrap-supabase.mjs \
     scripts/local-supabase-secrets.mjs scripts/docker-loopback-proxy.mjs scripts/prepare-self-hosted-functions.mjs \
     scripts/reconcile-storage-buckets.mjs scripts/verify-supabase-bootstrap.mjs \
     scripts/self-hosting-backup.mjs scripts/rewrap-data-root.mjs scripts/self-host-root.mjs scripts/
# The backup verification opens a sample of data keys with the archived root key.
COPY lib/server/encryption/root-key-crypto.mjs lib/server/encryption/
COPY --from=inputs /supabase-official supabase-official
COPY --from=inputs /vendor/node_modules node_modules

# The image must answer before it can be published.
RUN node scripts/self-hosting-ops.mjs version \
    && node scripts/self-hosting-migrate.mjs --help > /dev/null \
    && node --input-type=module -e 'await import("/opt/minddy-ops/scripts/rewrap-data-root.mjs")' \
    && pg_dump --version && pg_restore --version && tar --version | head -n 1

# Root inside the container, without capabilities: the configuration files
# it writes in /etc/minddy belong to root with mode 0600, like the host
# directory minddyctl creates. Compose adds read_only and no-new-privileges.
ENTRYPOINT ["node", "/opt/minddy-ops/scripts/self-hosting-ops.mjs"]
CMD ["--help"]
