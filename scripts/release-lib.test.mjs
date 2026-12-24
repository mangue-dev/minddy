import assert from "node:assert/strict";
import test from "node:test";
import {
  assertAuthOAuthServerMitigation,
  assertAuthPartialConfirmationMitigation,
  assertOfficialSupabaseImages,
  assertPostgresPatched,
  assertReleaseCompatibility,
  assertStorageS3ProtocolMitigation,
  assertStorageSignedUrlMitigation,
  assertStudioPatched,
  assertVersion,
  isVersionAtLeast,
} from "./release-lib.mjs";

test("assertVersion accepts SemVer and rejects ambiguous versions", () => {
  assert.equal(assertVersion("1.2.3"), "1.2.3");
  assert.equal(assertVersion("1.2.3-rc.1"), "1.2.3-rc.1");
  assert.throws(() => assertVersion("v1.2.3"), /invalid SemVer/);
  assert.throws(() => assertVersion("1.2"), /invalid SemVer/);
  assert.throws(() => assertVersion("1.2.3.4"), /invalid SemVer/);
});

function compatibilityEntry(overrides = {}) {
  return {
    minddyRelease: "1.2.3",
    tag: "v1.2.3",
    supportedTopologies: ["simple-managed-supabase", "complete-official-supabase"],
    referenceCompose: { minddyImage: "ghcr.io/mangue-dev/minddy:v1.2.3" },
    supabase: { completeOfficial: { release: "self-hosted/v0.8.7" } },
    ...overrides,
  };
}

test("release compatibility requires one exact row for the version being published", () => {
  const row = compatibilityEntry();
  assert.equal(
    assertReleaseCompatibility({ schemaVersion: 1, entries: [row] }, "1.2.3"),
    row,
  );
  assert.throws(
    () => assertReleaseCompatibility({ schemaVersion: 1, entries: [] }, "1.2.3"),
    /exactly one row/,
  );
  assert.throws(
    () => assertReleaseCompatibility({ schemaVersion: 1, entries: [row, row] }, "1.2.3"),
    /exactly one row/,
  );
  assert.throws(
    () => assertReleaseCompatibility(
      { schemaVersion: 1, entries: [compatibilityEntry({ tag: "v1.2.4" })] },
      "1.2.3",
    ),
    /pair 1\.2\.3 with v1\.2\.3/,
  );
});

test("release compatibility pins the official image and both supported topologies", () => {
  assert.throws(
    () => assertReleaseCompatibility(
      {
        schemaVersion: 1,
        entries: [compatibilityEntry({
          referenceCompose: { minddyImage: "ghcr.io/mangue-dev/minddy:v1.2" },
        })],
      },
      "1.2.3",
    ),
    /ghcr\.io\/mangue-dev\/minddy:v1\.2\.3/,
  );
  assert.throws(
    () => assertReleaseCompatibility(
      {
        schemaVersion: 1,
        entries: [compatibilityEntry({ supportedTopologies: ["simple-managed-supabase"] })],
      },
      "1.2.3",
    ),
    /complete-official-supabase/,
  );
});

test("release compatibility pins the operations image to the same tag when the row names it", () => {
  const publish = (opsImage) => assertReleaseCompatibility(
    {
      schemaVersion: 1,
      entries: [compatibilityEntry({
        referenceCompose: { minddyImage: "ghcr.io/mangue-dev/minddy:v1.2.3", opsImage },
      })],
    },
    "1.2.3",
  );
  assert.equal(publish(undefined).referenceCompose.opsImage, undefined);
  assert.equal(publish("ghcr.io/mangue-dev/minddy-ops:v1.2.3").referenceCompose.opsImage, "ghcr.io/mangue-dev/minddy-ops:v1.2.3");
  assert.throws(() => publish("ghcr.io/mangue-dev/minddy-ops:v1.2.2"), /minddy-ops:v1\.2\.3/);
});

test("release compatibility refuses an official Supabase release with vulnerable Auth, Storage or Realtime", () => {
  const publish = (release) => assertReleaseCompatibility(
    { schemaVersion: 1, entries: [compatibilityEntry({ supabase: { completeOfficial: { release } } })] },
    "1.2.3",
  );
  assert.doesNotThrow(() => publish("self-hosted/v0.8.7"));
  assert.doesNotThrow(() => publish("self-hosted/v0.10.0"));
  // v0.8.6 ships gotrue 2.199.0, affected by GHSA-3vm6-7667-4q5h.
  assert.throws(() => publish("self-hosted/v0.8.6"), /self-hosted\/v0\.8\.7 or later, not self-hosted\/v0\.8\.6/);
  assert.throws(() => publish("self-hosted/v0.7.2"), /self-hosted\/v0\.8\.7 or later, not self-hosted\/v0\.7\.2/);
  assert.throws(() => publish("v0.8.7"), /self-hosted\/v0\.8\.7 or later/);
  assert.throws(
    () => assertReleaseCompatibility({ schemaVersion: 1, entries: [compatibilityEntry({ supabase: undefined })] }, "1.2.3"),
    /not nothing/,
  );
});

test("version floors compare numerically and reject unparseable tags", () => {
  assert.equal(isVersionAtLeast("v1.80.2", "1.80.2"), true);
  assert.equal(isVersionAtLeast("1.81.0", "1.80.2"), true);
  assert.equal(isVersionAtLeast("v1.80.10", "1.80.2"), true);
  assert.equal(isVersionAtLeast("v1.60.4", "1.80.2"), false);
  assert.equal(isVersionAtLeast("latest", "1.80.2"), false);
});

test("the pinned upstream Compose file must ship patched Auth, Realtime and Storage images", () => {
  const compose = (auth, realtime, storage) =>
    `services:\n  auth:\n    image: supabase/gotrue:${auth}\n  realtime:\n    image: supabase/realtime:${realtime}\n  storage:\n    image: supabase/storage-api:${storage}\n`;
  assert.doesNotThrow(() => assertOfficialSupabaseImages(compose("v2.200.0", "v2.190.20", "v1.112.8")));
  assert.doesNotThrow(() => assertOfficialSupabaseImages(compose("v2.200.0", "v2.146.0", "v1.105.1")));
  // GHSA-3vm6-7667-4q5h: Auth before 2.200.0 accepts its OAuth server's tokens on session endpoints.
  assert.throws(
    () => assertOfficialSupabaseImages(compose("v2.199.0", "v2.190.20", "v1.112.8")),
    /supabase\/gotrue:v2\.199\.0; 2\.200\.0 or later/,
  );
  // GHSA-2rcv-vpjw-5g6c: Realtime before 2.146.0 opens private channels across tenants.
  assert.throws(
    () => assertOfficialSupabaseImages(compose("v2.200.0", "v2.145.9", "v1.112.8")),
    /supabase\/realtime:v2\.145\.9; 2\.146\.0 or later/,
  );
  // GHSA-96wh-5j83-x95c: Storage before 1.105.1 accepts signed URLs from unrelated trusted keys.
  assert.throws(
    () => assertOfficialSupabaseImages(compose("v2.200.0", "v2.190.20", "v1.105.0")),
    /supabase\/storage-api:v1\.105\.0; 1\.105\.1 or later/,
  );
  // GHSA-fgvp-cqg6-q8h2: Storage up to 1.89.8 accepts a signed `role: "none"` token.
  assert.throws(
    () => assertOfficialSupabaseImages(compose("v2.200.0", "v2.190.20", "v1.89.8")),
    /supabase\/storage-api:v1\.89\.8; 1\.105\.1 or later/,
  );
  assert.throws(
    () => assertOfficialSupabaseImages(
      "services:\n  auth:\n    image: supabase/gotrue:v2.200.0\n  realtime:\n    image: supabase/realtime:v2.190.20\n",
    ),
    /does not declare supabase\/storage-api/,
  );
});

test("a pinned Storage image below the S3 replay fix requires the overlay to disable the S3 protocol", () => {
  const upstream = (storage) => `services:\n  storage:\n    image: supabase/storage-api:${storage}\n`;
  const overlay = (value) =>
    `services:\n  db:\n    ports: !reset []\n\n  storage:\n    environment:\n      S3_PROTOCOL_ENABLED: ${value}\n\n  minddy:\n    image: x\n`;
  assert.doesNotThrow(() => assertStorageS3ProtocolMitigation(upstream("v1.81.0"), overlay('"false"')));
  assert.doesNotThrow(() => assertStorageS3ProtocolMitigation(upstream("v1.84.14"), "services:\n"));
  assert.throws(
    () => assertStorageS3ProtocolMitigation(upstream("v1.84.13"), "services:\n"),
    /storage-api:v1\.84\.13, below 1\.84\.14; compose\.full\.yml must set S3_PROTOCOL_ENABLED/,
  );
  assert.throws(() => assertStorageS3ProtocolMitigation(upstream("v1.81.0"), overlay('"true"')), /S3_PROTOCOL_ENABLED/);
  // The setting only counts on the storage service, not on a neighbour.
  assert.throws(
    () => assertStorageS3ProtocolMitigation(
      upstream("v1.81.0"),
      'services:\n  storage:\n    restart: always\n  minddy:\n    environment:\n      S3_PROTOCOL_ENABLED: "false"\n',
    ),
    /S3_PROTOCOL_ENABLED/,
  );
});

test("a pinned Storage image below the signed-URL fix requires the overlay to empty its JWKS", () => {
  const upstream = (storage) => `services:\n  storage:\n    image: supabase/storage-api:${storage}\n`;
  const overlay = (value) =>
    `services:\n  storage:\n    environment:\n      S3_PROTOCOL_ENABLED: "false"\n      JWT_JWKS: ${value}\n\n  minddy:\n    image: x\n`;
  assert.doesNotThrow(() => assertStorageSignedUrlMitigation(upstream("v1.89.12"), overlay(`'{"keys":[]}'`)));
  assert.doesNotThrow(() => assertStorageSignedUrlMitigation(upstream("v1.89.12"), overlay(`'{ "keys": [ ] }'`)));
  assert.doesNotThrow(() => assertStorageSignedUrlMitigation(upstream("v1.105.1"), "services:\n"));
  // GHSA-96wh-5j83-x95c: before 1.105.1, any key of the set can sign a Storage URL.
  assert.throws(
    () => assertStorageSignedUrlMitigation(upstream("v1.105.0"), "services:\n"),
    /storage-api:v1\.105\.0, below 1\.105\.1; compose\.full\.yml must set JWT_JWKS/,
  );
  assert.throws(
    () => assertStorageSignedUrlMitigation(upstream("v1.89.12"), overlay(`'{"keys":[{"kty":"EC","kid":"x"}]}'`)),
    /JWT_JWKS/,
  );
  assert.throws(() => assertStorageSignedUrlMitigation(upstream("v1.89.12"), overlay("${JWT_JWKS}")), /JWT_JWKS/);
  // The setting only counts on the storage service, not on a neighbour.
  assert.throws(
    () => assertStorageSignedUrlMitigation(
      upstream("v1.89.12"),
      `services:\n  storage:\n    restart: always\n  minddy:\n    environment:\n      JWT_JWKS: '{"keys":[]}'\n`,
    ),
    /JWT_JWKS/,
  );
});

test("a pinned Auth image below the OAuth token fix requires the overlay to keep the OAuth server off", () => {
  const upstream = (auth) => `services:\n  auth:\n    image: supabase/gotrue:${auth}\n`;
  const overlay = (value) =>
    `services:\n  auth:\n    environment:\n      GOTRUE_OAUTH_SERVER_ENABLED: ${value}\n\n  minddy:\n    image: x\n`;
  assert.doesNotThrow(() => assertAuthOAuthServerMitigation(upstream("v2.197.0"), overlay('"false"')));
  assert.doesNotThrow(() => assertAuthOAuthServerMitigation(upstream("v2.200.0"), "services:\n"));
  // GHSA-3vm6-7667-4q5h: 2.198.0 refused access tokens only, not ID tokens.
  assert.throws(
    () => assertAuthOAuthServerMitigation(upstream("v2.199.0"), "services:\n"),
    /gotrue:v2\.199\.0, below 2\.200\.0; compose\.full\.yml must set GOTRUE_OAUTH_SERVER_ENABLED/,
  );
  assert.throws(() => assertAuthOAuthServerMitigation(upstream("v2.197.0"), overlay('"true"')), /GOTRUE_OAUTH_SERVER_ENABLED/);
  assert.throws(
    () => assertAuthOAuthServerMitigation(upstream("v2.197.0"), overlay("${OAUTH_SERVER_ENABLED:-false}")),
    /GOTRUE_OAUTH_SERVER_ENABLED/,
  );
  assert.throws(() => assertAuthOAuthServerMitigation("services:\n", "services:\n"), /gotrue:unknown/);
  // The setting only counts on the auth service, not on a neighbour.
  assert.throws(
    () => assertAuthOAuthServerMitigation(
      upstream("v2.197.0"),
      'services:\n  auth:\n    restart: always\n  minddy:\n    environment:\n      GOTRUE_OAUTH_SERVER_ENABLED: "false"\n',
    ),
    /GOTRUE_OAUTH_SERVER_ENABLED/,
  );
});

test("a pinned Auth image below the partial confirmation fix requires manual linking and the phone provider off", () => {
  const upstream = (auth) => `services:\n  auth:\n    image: supabase/gotrue:${auth}\n`;
  const overlay = (linking, phone) =>
    "services:\n  auth:\n    environment:\n" +
    `      GOTRUE_SECURITY_MANUAL_LINKING_ENABLED: ${linking}\n      GOTRUE_EXTERNAL_PHONE_ENABLED: ${phone}\n`;
  assert.doesNotThrow(() => assertAuthPartialConfirmationMitigation(upstream("v2.198.0"), overlay('"false"', '"false"')));
  assert.doesNotThrow(() => assertAuthPartialConfirmationMitigation(upstream("v2.199.0"), "services:\n"));
  assert.throws(
    () => assertAuthPartialConfirmationMitigation(upstream("v2.198.0"), overlay('"true"', '"false"')),
    /gotrue:v2\.198\.0, below 2\.199\.0; compose\.full\.yml must set GOTRUE_SECURITY_MANUAL_LINKING_ENABLED/,
  );
  // A value read from the protected file could turn the provider back on.
  assert.throws(
    () => assertAuthPartialConfirmationMitigation(upstream("v2.198.0"), overlay('"false"', "${ENABLE_PHONE_SIGNUP}")),
    /must set GOTRUE_EXTERNAL_PHONE_ENABLED/,
  );
  assert.throws(() => assertAuthPartialConfirmationMitigation("services:\n", "services:\n"), /gotrue:unknown/);
});

test("the complete profile must run a PostgreSQL image past CVE-2026-6460", () => {
  const upstream = (tag) => `services:\n  db:\n    image: supabase/postgres:${tag}\n    restart: unless-stopped\n`;
  const overlay = (image) => `services:\n  db:\n    image: ${image}\n    ports: !reset []\n\n  minddy:\n    image: x\n`;
  const digest = `@sha256:${"a".repeat(64)}`;
  const patched = `supabase/postgres:17.12.0.000${digest}`;
  assert.equal(assertPostgresPatched(upstream("17.6.1.136"), overlay(patched)), patched);
  assert.doesNotThrow(() => assertPostgresPatched(upstream("17.12.0.000"), "services:\n  db:\n    ports: !reset []\n"));
  assert.doesNotThrow(() => assertPostgresPatched(upstream("15.20.0.000"), "services:\n"));
  // The 17.6.1.x series ran up to 17.11 under its old prefix: still refused.
  assert.throws(() => assertPostgresPatched(upstream("17.6.1.136"), "services:\n"), /17\.6\.1\.136; CVE-2026-6460/);
  assert.throws(() => assertPostgresPatched(upstream("17.12.0.000"), overlay("supabase/postgres:17.11.0.019")), /17\.11\.0\.019/);
  assert.throws(() => assertPostgresPatched(upstream("15.19.0.019"), "services:\n"), /CVE-2026-6460/);
  // An image on another service, or a foreign repository on db, does not count.
  assert.throws(
    () => assertPostgresPatched(upstream("17.6.1.136"), `services:\n  minddy:\n    image: ${patched}\n`),
    /17\.6\.1\.136/,
  );
  assert.throws(() => assertPostgresPatched(upstream("17.12.0.000"), overlay("postgres:17.12")), /postgres:17\.12;/);
});

test("the complete profile must run a Studio build past CVE-2026-144665", () => {
  const upstream = (tag) => `services:\n  studio:\n    container_name: supabase-studio\n    image: supabase/studio:${tag}\n    restart: unless-stopped\n`;
  const overlay = (image) => `services:\n  studio:\n    image: ${image}\n\n  minddy:\n    image: x\n`;
  const digest = `@sha256:${"b".repeat(64)}`;
  assert.equal(
    assertStudioPatched(upstream("2026.11.02-sha-a05e7ec"), "services:\n"),
    "supabase/studio:2026.11.02-sha-a05e7ec",
  );
  assert.doesNotThrow(() => assertStudioPatched(upstream("2026.06.01-sha-a4334a2"), "services:\n"));
  assert.doesNotThrow(() => assertStudioPatched(upstream("2026.05.18-sha-1234567"), overlay(`supabase/studio:2026.08.03-sha-022b374${digest}`)));
  assert.throws(() => assertStudioPatched(upstream("2026.05.18-sha-1234567"), "services:\n"), /2026\.05\.18-sha-1234567; CVE-2026-144665/);
  assert.throws(() => assertStudioPatched(upstream("2026.11.02-sha-a05e7ec"), overlay("supabase/studio:2025.12.01-sha-abcdef0")), /2025\.12\.01/);
  // An unreadable tag, a foreign repository or a missing studio service fails closed.
  assert.throws(() => assertStudioPatched(upstream("latest"), "services:\n"), /studio:latest;/);
  assert.throws(() => assertStudioPatched(upstream("2026.11.02-sha-a05e7ec"), overlay("example/studio:2026.11.02-sha-a05e7ec")), /example\/studio/);
  assert.throws(() => assertStudioPatched("services:\n", "services:\n"), /no studio image/);
});

test("sets the iOS app's version from the release, in numbers only", async () => {
  const { appStoreVersion, setXcodeMarketingVersion, xcodeMarketingVersions } = await import("./release-lib.mjs");
  const project = "a\n\t\t\t\tMARKETING_VERSION = 0.30.1;\nb\n\t\t\t\tMARKETING_VERSION = 0.30.1;\n";
  assert.equal(appStoreVersion("1.2.3-rc.1"), "1.2.3");
  assert.deepEqual(xcodeMarketingVersions(setXcodeMarketingVersion(project, "0.40.0")), ["0.40.0", "0.40.0"]);
  assert.deepEqual(xcodeMarketingVersions(setXcodeMarketingVersion(project, "1.0.0-beta.2")), ["1.0.0", "1.0.0"]);
  assert.throws(() => setXcodeMarketingVersion(project, "next"));
});
