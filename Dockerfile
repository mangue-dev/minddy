# syntax=docker/dockerfile:1.7

# The build stage contains the package manager and compiler. The final image
# only contains the traced Next.js server and its production dependencies.
# Install and trace native dependencies on the target platform as well.
FROM node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54 AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable && corepack prepare pnpm@10.34.10 --activate

FROM base AS dependencies

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
COPY patches ./patches

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile

FROM dependencies AS build

COPY . .

# Runtime configuration is intentionally not supplied at build time. The
# application validates operator settings during process startup instead.
ENV NEXT_TELEMETRY_DISABLED=1
# The commit the release workflow builds (MIN-853): /api/version reports it and
# open tabs compare it with their own to offer a reload after an update.
ARG MINDDY_GIT_COMMIT_SHA=""
ENV MINDDY_GIT_COMMIT_SHA=$MINDDY_GIT_COMMIT_SHA
# Commits since the release tag, shown after the version (0.50.0-3). The build
# context has no .git, so the workflow measures it on its checkout.
ARG MINDDY_VERSION_COMMITS=""
ENV MINDDY_VERSION_COMMITS=$MINDDY_VERSION_COMMITS

RUN pnpm run build

# Three things in the standalone output the image does not need (MIN-1222):
# the build trace files (*.nft.json, about 70 MB), which only list what the
# build copied there; sharp's musl builds (about 18 MB), which Next.js traces
# beside the glibc ones this Debian image loads; and the traced copy of public/
# (about 64 MB, traced because server code checks files there), which the
# runtime stage copies whole on its own, so the image held it in two layers.
# The sharp check of the runtime stage fails the build if the glibc build ever
# goes missing.
RUN find .next/standalone -name '*.nft.json' -delete \
    && find .next/standalone/node_modules -depth -name '*linuxmusl*' -exec rm -rf {} + \
    && rm -rf .next/standalone/public

# The newest migration this image was built with (MIN-1160): the desktop app
# reads it before migrating and refuses an image older than its own kit.
RUN ls supabase/migrations | grep '\.sql$' | sort | tail -n 1 | sed 's/\.sql$//' > /app/.minddy-schema \
    && test -s /app/.minddy-schema

FROM node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54 AS runtime

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ARG MINDDY_GIT_COMMIT_SHA=""
ENV MINDDY_GIT_COMMIT_SHA=$MINDDY_GIT_COMMIT_SHA

WORKDIR /app

RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
      /usr/local/bin/pnpm /usr/local/bin/pnpx /usr/local/bin/yarn /usr/local/bin/yarnpkg \
    && apt-get update \
    && apt-get install --yes --no-install-recommends apt bsdutils ca-certificates libapt-pkg6.0 \
      libblkid1 libc-bin libc6 libmount1 libpam-modules libpam-modules-bin libpam-runtime libpam0g \
      libpcre2-8-0 libsmartcols1 libuuid1 libzstd1 login mount passwd perl-base util-linux util-linux-extra zlib1g \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 minddy \
    && useradd --uid 10001 --gid minddy --create-home --shell /usr/sbin/nologin minddy

COPY --from=build --chown=minddy:minddy /app/public ./public
COPY --from=build --chown=minddy:minddy /app/supabase/email-templates ./supabase/email-templates
COPY --from=build --chown=minddy:minddy /app/.next/standalone ./
COPY --from=build --chown=minddy:minddy /app/.next/static ./.next/static
COPY --from=build --chown=minddy:minddy /app/.minddy-schema ./.minddy-schema

USER minddy

# Liveness alone cannot detect a native module copied from another architecture.
# Execute an image operation in every target image before it can be published.
RUN node -e "require('sharp')({ create: { width: 1, height: 1, channels: 4, background: '#000000' } }).png().toBuffer().then(() => console.log('Native image operation passed for ' + process.arch), (error) => { console.error(error); process.exit(1); })"

EXPOSE 3000

# Same rhythm as the Compose profile and the desktop app (MIN-1222): once a
# minute at rest, every 2 seconds while the server starts.
HEALTHCHECK --interval=60s --timeout=5s --start-period=120s --start-interval=2s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

# Cookies are scoped to a host, not a port: an instance served on localhost
# receives the Supabase sessions of every other server that ran there (another
# instance, a development server). A few of them pass Node's 16 KiB header
# limit, and every page then answers 431 with an empty body.
CMD ["node", "--max-http-header-size=65536", "server.js"]
