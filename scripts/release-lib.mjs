import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?$/;

export function assertVersion(version) {
  if (!VERSION_PATTERN.test(version)) {
    throw new Error(`invalid SemVer version: ${version}`);
  }
  return version;
}

/**
 * The iOS app's version for a release: the App Store reads only one to three
 * integers (`CFBundleShortVersionString`), so a pre-release keeps its numbers.
 */
export function appStoreVersion(version) {
  return assertVersion(version).split("-")[0];
}

/** `MARKETING_VERSION` of each build configuration in an Xcode project file. */
export function xcodeMarketingVersions(project) {
  return [...project.matchAll(/MARKETING_VERSION = ([^;]+);/gu)].map((match) => match[1].trim());
}

/** The Xcode project file with every `MARKETING_VERSION` set for `version`. */
export function setXcodeMarketingVersion(project, version) {
  const target = appStoreVersion(version);
  return project.replace(/MARKETING_VERSION = [^;]+;/gu, `MARKETING_VERSION = ${target};`);
}

// Oldest official Supabase Docker release whose image set clears these advisories:
// - Storage: GHSA-67rp-h2mf-ph72, GHSA-8rrf-w776-x75g, GHSA-fgvp-cqg6-q8h2 (RLS
//   bypass with a signed `role: "none"` token, fixed in 1.89.9),
//   GHSA-3m3f-pjv4-x2fp (an unsigned `x-amz-copy-source` header turns an S3
//   presigned upload into a copy of any object, fixed in 1.89.10) and
//   GHSA-96wh-5j83-x95c (signed URLs forged with an unrelated trusted key, fixed
//   in 1.105.1);
// - Auth: takeover of a partially confirmed account (GHSA-r7g6-jjgr-mh3q, fixed in
//   2.199.0) and OAuth server tokens accepted on session endpoints
//   (GHSA-3vm6-7667-4q5h, fixed in 2.200.0);
// - Realtime: GHSA-hg9h-6mhq-6c2v (CVE-2026-54238), GHSA-9vjf-j9f7-j42c and
//   GHSA-2rcv-vpjw-5g6c (cross-tenant access to private channels, fixed in 2.146.0).
// Rows published before a floor was raised stay unchanged; the next release
// adds a row that reaches it.
export const MINIMUM_OFFICIAL_SUPABASE_RELEASE = "self-hosted/v0.8.7";

// First image versions past those advisories' affected ranges; the pinned
// upstream Compose file must reach them.
export const MINIMUM_OFFICIAL_SUPABASE_IMAGES = {
  "supabase/gotrue": "2.200.0",
  "supabase/realtime": "2.146.0",
  "supabase/storage-api": "1.105.1",
};

function numericVersion(value) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(value ?? "");
  return match ? match.slice(1).map(Number) : null;
}

export function isVersionAtLeast(value, minimum) {
  const actual = numericVersion(value);
  const floor = numericVersion(minimum);
  if (!actual || !floor) return false;
  for (let index = 0; index < 3; index += 1) {
    if (actual[index] !== floor[index]) return actual[index] > floor[index];
  }
  return true;
}

export function assertOfficialSupabaseRelease(release) {
  const prefix = "self-hosted/";
  const minimum = MINIMUM_OFFICIAL_SUPABASE_RELEASE;
  if (
    typeof release !== "string" ||
    !release.startsWith(prefix) ||
    !isVersionAtLeast(release.slice(prefix.length), minimum.slice(prefix.length))
  ) {
    throw new Error(
      `the complete official Supabase profile must pin ${minimum} or later, not ${release ?? "nothing"}`,
    );
  }
  return release;
}

function imageTags(compose, image) {
  return [...compose.matchAll(/^\s*image:\s*(\S+)\s*$/gm)]
    .map((match) => {
      const reference = match[1];
      const separator = reference.lastIndexOf(":");
      return separator === -1
        ? { name: reference, tag: "" }
        : { name: reference.slice(0, separator), tag: reference.slice(separator + 1) };
    })
    .filter((reference) => reference.name === image)
    .map((reference) => reference.tag);
}

export function assertOfficialSupabaseImages(compose) {
  for (const [image, minimum] of Object.entries(MINIMUM_OFFICIAL_SUPABASE_IMAGES)) {
    const tags = imageTags(compose, image);
    if (tags.length === 0) throw new Error(`the pinned upstream Compose file does not declare ${image}`);
    for (const tag of tags) {
      if (!isVersionAtLeast(tag, minimum)) {
        throw new Error(`the pinned upstream Compose file uses ${image}:${tag}; ${minimum} or later is required`);
      }
    }
  }
}

// First Storage version that bounds the lifetime of signed S3 requests
// (GHSA-2p28-q2vx-mw6w). With an older pin, the complete profile must keep the
// Storage S3 protocol off.
export const STORAGE_S3_PROTOCOL_PATCHED = "1.84.14";

function serviceBlock(compose, service) {
  const lines = compose.split("\n");
  const start = lines.findIndex((line) => line.trimEnd() === `  ${service}:`);
  if (start === -1) return "";
  const end = lines.findIndex((line, index) => index > start && /^ {0,2}\S/.test(line));
  return lines.slice(start + 1, end === -1 ? undefined : end).join("\n");
}

export function assertStorageS3ProtocolMitigation(upstreamCompose, overlayCompose) {
  const tags = imageTags(upstreamCompose, "supabase/storage-api");
  if (tags.length > 0 && tags.every((tag) => isVersionAtLeast(tag, STORAGE_S3_PROTOCOL_PATCHED))) return;
  if (!/^\s+S3_PROTOCOL_ENABLED:\s*["']?false["']?\s*$/m.test(serviceBlock(overlayCompose, "storage"))) {
    throw new Error(
      `the pinned upstream Compose file uses supabase/storage-api:${tags.join(", ") || "unknown"}, ` +
        `below ${STORAGE_S3_PROTOCOL_PATCHED}; compose.full.yml must set S3_PROTOCOL_ENABLED: "false" on storage`,
    );
  }
}

// First Storage version that verifies signed-URL tokens only against its own
// URL-signing keys (GHSA-96wh-5j83-x95c): before it, a private key of any JWK
// in `JWT_JWKS` (asymmetric Auth keys, third-party issuers) forges a signed
// download, upload or render URL. self-hosted/v0.8.7 is the first official
// release past it; with an older pin, the complete profile must give Storage
// an empty key set. Tokens then verify against the legacy JWT secret alone,
// whose holder can already sign `service_role`.
export const STORAGE_SIGNED_URL_PATCHED = "1.105.1";

function hasEmptyKeySet(block) {
  const value = /^\s+JWT_JWKS:\s*(.+?)\s*$/m.exec(block)?.[1];
  if (!value) return false;
  const unquoted = /^(['"])(.*)\1$/.exec(value)?.[2] ?? value;
  try {
    const keySet = JSON.parse(unquoted);
    return Array.isArray(keySet?.keys) && keySet.keys.length === 0;
  } catch {
    return false;
  }
}

export function assertStorageSignedUrlMitigation(upstreamCompose, overlayCompose) {
  const tags = imageTags(upstreamCompose, "supabase/storage-api");
  if (tags.length > 0 && tags.every((tag) => isVersionAtLeast(tag, STORAGE_SIGNED_URL_PATCHED))) return;
  if (!hasEmptyKeySet(serviceBlock(overlayCompose, "storage"))) {
    throw new Error(
      `the pinned upstream Compose file uses supabase/storage-api:${tags.join(", ") || "unknown"}, ` +
        `below ${STORAGE_SIGNED_URL_PATCHED}; compose.full.yml must set JWT_JWKS: '{"keys":[]}' on storage`,
    );
  }
}

// First Auth (GoTrue) version that refuses the OAuth 2.1 access tokens and the
// OpenID Connect ID tokens of its own OAuth server on the endpoints meant for
// the user's session (GHSA-3vm6-7667-4q5h): before it, a client the user
// authorized could change their e-mail address or password. self-hosted/v0.8.7
// is the first official release that ships it; with an older pin, the complete
// profile must keep that OAuth server off. minddy never uses it: the OAuth
// server of its MCP endpoint is the application's own.
export const AUTH_OAUTH_TOKENS_PATCHED = "2.200.0";

export function assertAuthOAuthServerMitigation(upstreamCompose, overlayCompose) {
  const tags = imageTags(upstreamCompose, "supabase/gotrue");
  if (tags.length > 0 && tags.every((tag) => isVersionAtLeast(tag, AUTH_OAUTH_TOKENS_PATCHED))) return;
  if (!/^\s+GOTRUE_OAUTH_SERVER_ENABLED:\s*["']?false["']?\s*$/m.test(serviceBlock(overlayCompose, "auth"))) {
    throw new Error(
      `the pinned upstream Compose file uses supabase/gotrue:${tags.join(", ") || "unknown"}, ` +
        `below ${AUTH_OAUTH_TOKENS_PATCHED}; compose.full.yml must set GOTRUE_OAUTH_SERVER_ENABLED: "false" on auth`,
    );
  }
}

// First Auth version whose sign-up refuses an account confirmed by its other
// identifier (GHSA-r7g6-jjgr-mh3q): before it, signing up with the unconfirmed
// address of a phone-confirmed account, or the reverse, returned that account's
// session. With an older pin, the complete profile must keep off both ways Auth
// itself can produce such an account: manual linking and the phone provider.
export const AUTH_PARTIAL_CONFIRMATION_PATCHED = "2.199.0";
const AUTH_PARTIAL_CONFIRMATION_SETTINGS = [
  "GOTRUE_SECURITY_MANUAL_LINKING_ENABLED",
  "GOTRUE_EXTERNAL_PHONE_ENABLED",
];

export function assertAuthPartialConfirmationMitigation(upstreamCompose, overlayCompose) {
  const tags = imageTags(upstreamCompose, "supabase/gotrue");
  if (tags.length > 0 && tags.every((tag) => isVersionAtLeast(tag, AUTH_PARTIAL_CONFIRMATION_PATCHED))) return;
  const auth = serviceBlock(overlayCompose, "auth");
  for (const setting of AUTH_PARTIAL_CONFIRMATION_SETTINGS) {
    if (new RegExp(`^\\s+${setting}:\\s*["']?false["']?\\s*$`, "m").test(auth)) continue;
    throw new Error(
      `the pinned upstream Compose file uses supabase/gotrue:${tags.join(", ") || "unknown"}, ` +
        `below ${AUTH_PARTIAL_CONFIRMATION_PATCHED}; compose.full.yml must set ${setting}: "false" on auth`,
    );
  }
}

// First PostgreSQL minor of each major that fixes CVE-2026-6460 (type confusion
// letting a role that can create objects run code as the server's OS user).
export const POSTGRES_PATCHED_MINORS = { 14: 25, 15: 20, 16: 16, 17: 12, 18: 7 };

// Supabase tags read `<major>.<minor>.<patch>.<build>`. The older `17.6.1.x`
// series shipped later PostgreSQL minors under the same prefix, but every one
// of its tags predates 17.12, so reading its prefix as 17.6 refuses it as it should.
export function postgresImageVersion(reference) {
  const match = /^supabase\/postgres:(\d+)\.(\d+)(?:\.[0-9A-Za-z.-]*)?(?:@sha256:[0-9a-f]{64})?$/.exec(reference ?? "");
  return match ? { major: Number(match[1]), minor: Number(match[2]) } : null;
}

function serviceImage(compose, service) {
  return /^\s+image:\s*["']?([^"'\s]+)["']?\s*$/m.exec(serviceBlock(compose, service))?.[1] ?? null;
}

/** The `db` image the complete profile runs: the overlay's when it sets one, else upstream's. */
export function assertPostgresPatched(upstreamCompose, overlayCompose) {
  const image = serviceImage(overlayCompose, "db") ?? serviceImage(upstreamCompose, "db");
  const version = postgresImageVersion(image);
  const floor = version ? POSTGRES_PATCHED_MINORS[version.major] : undefined;
  if (!version || floor === undefined || version.minor < floor) {
    const required = Object.entries(POSTGRES_PATCHED_MINORS).map(([major, minor]) => `${major}.${minor}`).join(", ");
    throw new Error(
      `the complete profile runs ${image ?? "no db image"}; CVE-2026-6460 requires PostgreSQL ${required} or later ` +
        "on its major, so compose.full.yml must pin a patched supabase/postgres image on db",
    );
  }
  return image;
}

// First Studio build that escapes Table Editor filter values written as
// `ARRAY[...]` (CVE-2026-144665: a crafted Table Editor link ran arbitrary SQL
// with Studio's privileges). Studio tags read `<YYYY>.<MM>.<DD>-sha-<commit>`.
export const STUDIO_PATCHED_BUILD = "2026.06.01";

export function studioImageBuild(reference) {
  const match = /^supabase\/studio:(\d{4})\.(\d{2})\.(\d{2})-sha-[0-9a-f]+(?:@sha256:[0-9a-f]{64})?$/.exec(reference ?? "");
  return match ? `${match[1]}.${match[2]}.${match[3]}` : null;
}

/** The `studio` image the complete profile runs: the overlay's when it sets one, else upstream's. */
export function assertStudioPatched(upstreamCompose, overlayCompose) {
  const image = serviceImage(overlayCompose, "studio") ?? serviceImage(upstreamCompose, "studio");
  const build = studioImageBuild(image);
  // Zero-padded dates compare correctly as strings.
  if (!build || build < STUDIO_PATCHED_BUILD) {
    throw new Error(
      `the complete profile runs ${image ?? "no studio image"}; CVE-2026-144665 requires a supabase/studio ` +
        `build from ${STUDIO_PATCHED_BUILD} or later, so pin an upstream release that ships one`,
    );
  }
  return image;
}

export function assertReleaseCompatibility(compatibility, version) {
  const tag = `v${assertVersion(version)}`;
  if (compatibility?.schemaVersion !== 1 || !Array.isArray(compatibility.entries)) {
    throw new Error("deploy/self-hosted/compatibility.json must use schema version 1 and contain an entries array");
  }

  const matches = compatibility.entries.filter(
    (entry) => entry?.minddyRelease === version || entry?.tag === tag,
  );
  if (matches.length !== 1) {
    throw new Error(
      `deploy/self-hosted/compatibility.json must contain exactly one row for minddy ${version}`,
    );
  }

  const entry = matches[0];
  if (entry.minddyRelease !== version || entry.tag !== tag) {
    throw new Error(`the self-hosted compatibility row must pair ${version} with ${tag}`);
  }

  const expectedImage = `ghcr.io/mangue-dev/minddy:${tag}`;
  if (entry.referenceCompose?.minddyImage !== expectedImage) {
    throw new Error(`the self-hosted compatibility row must reference ${expectedImage}`);
  }
  // Rows from 0.51.0 on name the operations image that minddyctl runs.
  const opsImage = entry.referenceCompose?.opsImage;
  const expectedOpsImage = `ghcr.io/mangue-dev/minddy-ops:${tag}`;
  if (opsImage !== undefined && opsImage !== expectedOpsImage) {
    throw new Error(`the self-hosted compatibility row must reference ${expectedOpsImage}`);
  }

  const requiredTopologies = ["simple-managed-supabase", "complete-official-supabase"];
  for (const topology of requiredTopologies) {
    if (!entry.supportedTopologies?.includes(topology)) {
      throw new Error(`the self-hosted compatibility row must support ${topology}`);
    }
  }

  assertOfficialSupabaseRelease(entry.supabase?.completeOfficial?.release);

  return entry;
}

export async function sha256(path) {
  return createHash("sha256").update(await readFile(path)).digest("hex");
}

/** Rewrites SHA256SUMS for every other file of a release folder. */
export async function writeChecksums(output) {
  const names = (await readdir(output)).filter((name) => name !== "SHA256SUMS").sort();
  const lines = [];
  for (const name of names) lines.push(`${await sha256(join(output, name))}  ${name}`);
  await writeFile(join(output, "SHA256SUMS"), `${lines.join("\n")}\n`);
}
