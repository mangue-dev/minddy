import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import {
  assertAuthOAuthServerMitigation,
  assertAuthPartialConfirmationMitigation,
  assertStorageSignedUrlMitigation,
} from "./release-lib.mjs";
import {
  assertReleaseReferences,
  createDisposableEnvironment,
  REQUIRED_PROFILE_FILES,
  assertDatabaseCommandKept,
} from "./validate-self-hosted-compose.mjs";

const root = resolve(import.meta.dirname, "..");
const compatibility = JSON.parse(readFileSync(resolve(root, "deploy/self-hosted/compatibility.json"), "utf8"));
const entry = compatibility.entries[0];

test("the release profile inventory includes both Compose paths and their runtime assets", () => {
  assert.deepEqual(REQUIRED_PROFILE_FILES, [
    "deploy/self-hosted/compose.managed.yml",
    "deploy/self-hosted/compose.full.yml",
    "deploy/self-hosted/compose.continuous.yml",
    "deploy/self-hosted/continuous-backup.mjs",
    "deploy/self-hosted/Caddyfile",
    "deploy/self-hosted/Caddyfile.full",
    "deploy/self-hosted/scheduler.mjs",
    "deploy/self-hosted/database-proxy.mjs",
    "deploy/self-hosted/.env.example",
  ]);
});

test("the full profile starts only the upstream services minddy calls (MIN-1222)", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  const service = (name) => new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z-]+:\\n|\\n\\S|(?![\\s\\S]))`, "m").exec(profile)?.[1] ?? "";
  for (const name of ["studio", "meta"]) assert.match(service(name), /profiles: \["studio"\]/, name);
  for (const name of ["supavisor", "imgproxy", "functions"]) assert.match(service(name), /profiles: \["supabase-unused"\]/, name);
  for (const name of ["db", "auth", "rest", "realtime", "storage", "api-gw", "minddy", "caddy", "scheduler", "database-access"]) {
    assert.doesNotMatch(service(name), /profiles:/, name);
  }
  // A started service cannot depend on one its profile leaves off.
  assert.match(service("api-gw"), /depends_on: !reset \{\}/);
  const storage = service("storage");
  assert.match(storage, /ENABLE_IMAGE_TRANSFORMATION: "false"/);
  assert.match(storage, /depends_on: !override\n\s+db:\n\s+condition: service_healthy\n\s+rest:\n\s+condition: service_started\n/);
  assert.doesNotMatch(storage, /imgproxy/);
});

test("the full profile runs its health checks once a minute and keeps Realtime's upstream flag (MIN-1222)", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  const service = (name) => new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z-]+:\\n|\\n\\S|(?![\\s\\S]))`, "m").exec(profile)?.[1] ?? "";
  assert.match(profile, /^x-healthcheck-at-rest: &healthcheck-at-rest\n {2}interval: 60s\n {2}start_period: 120s\n {2}start_interval: 2s\n/m);
  for (const name of ["db", "auth", "rest", "realtime", "storage", "api-gw"]) {
    assert.match(service(name), /(^|\n) {4}healthcheck: \*healthcheck-at-rest\n/, name);
  }
  for (const name of ["database-access", "minddy", "caddy", "scheduler"]) {
    assert.match(service(name), /(^|\n) {4}healthcheck:\n {6}<<: \*healthcheck-at-rest\n/, name);
  }
  // Replacing ERL_AFLAGS drops the upstream value: TCP distribution must stay.
  assert.match(service("realtime"), /ERL_AFLAGS: "-proto_dist inet_tcp /);
});

test("the full profile keeps application and Supabase traffic on internal networks", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  assert.match(profile, /networks:\n[\s\S]*?default:\n\s+internal: true/);
  assert.match(profile, /minddy:[\s\S]*?networks:\n\s+- default\n\s+- private\n\s+- app_egress/);
  assert.match(profile, /caddy:[\s\S]*?networks:\n\s+- default\n\s+- edge\n\s+- private/);
  assert.match(profile, /auth:[\s\S]*?networks:\n\s+- default\n\s+- auth_egress/);
});

test("the application container reads its own file, which leaves out the stack's secrets", async () => {
  const { APP_EXCLUDED_KEYS, renderAppEnvironment } = await import("./self-hosting-install.mjs");
  for (const name of ["managed", "full"]) {
    const profile = readFileSync(resolve(root, `deploy/self-hosted/compose.${name}.yml`), "utf8");
    const service = /^  minddy:\n([\s\S]*?)\n  [a-z-]+:\n/m.exec(profile)?.[1] ?? "";
    assert.match(service, /env_file:\n\s+- \$\{MINDDY_ENV_FILE:\?[^}]*\}\.app\n/, name);
  }
  for (const secret of ["POSTGRES_PASSWORD", "JWT_SECRET", "SECRET_KEY_BASE", "VAULT_ENC_KEY", "PG_META_CRYPTO_KEY", "DASHBOARD_PASSWORD", "SMTP_PASS", "REALTIME_DB_ENC_KEY", "S3_PROTOCOL_ACCESS_KEY_ID", "S3_PROTOCOL_ACCESS_KEY_SECRET", "MINIO_ROOT_PASSWORD", "SUPABASE_SECRET_KEY", "JWT_KEYS", "MINDDY_DB_URL"]) {
    assert.ok(APP_EXCLUDED_KEYS.has(secret), secret);
  }
  const rendered = renderAppEnvironment('MINDDY_PUBLIC_APP_URL=https://x.example\nPOSTGRES_PASSWORD=secret\n# comment\nSMTP_HOST=smtp.example\nSUPABASE_SERVICE_ROLE_KEY="a b"\nMINDDY_DB_URL=postgresql://u:p@h/d\n');
  assert.match(rendered, /^MINDDY_PUBLIC_APP_URL=https:\/\/x\.example$/m);
  assert.match(rendered, /^SMTP_HOST=smtp\.example$/m);
  assert.match(rendered, /^SUPABASE_SERVICE_ROLE_KEY="a b"$/m);
  assert.doesNotMatch(rendered, /POSTGRES_PASSWORD|MINDDY_DB_URL|secret/);
});

test("the ops service runs only on request, without the Docker socket or privileges", () => {
  for (const [name, network] of [["managed", "app_egress"], ["full", "maintenance"]]) {
    const profile = readFileSync(resolve(root, `deploy/self-hosted/compose.${name}.yml`), "utf8");
    const service = /^  ops:\n([\s\S]*?)\n(?:\S|$)/m.exec(profile)?.[1] ?? "";
    assert.match(service, /profiles: \["ops"\]/, name);
    assert.match(service, /read_only: true/, name);
    assert.match(service, /cap_drop: \["ALL"\]/, name);
    assert.match(service, /no-new-privileges:true/, name);
    assert.match(service, new RegExp(`networks:\\n\\s+- ${network}\\n?$`), name);
    assert.doesNotMatch(service, /docker\.sock|privileged|ports:/, name);
    assert.match(service, /:ro\n/, `${name}: the release directory is mounted read-only`);
  }
});

test("every full-profile route to Supabase targets the gateway service the overlay closes", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  const caddy = readFileSync(resolve(root, "deploy/self-hosted/Caddyfile.full"), "utf8");
  const proxy = readFileSync(resolve(root, "deploy/self-hosted/database-proxy.mjs"), "utf8");
  // Upstream self-hosted/v0.8.3 renamed its gateway service from kong to api-gw.
  const gateway = /^  ([a-z-]+):\n(?:    (?:<<: |cap_add: |# ).*\n)*    ports: !reset \[\]\n/m.exec(profile)?.[1];
  assert.equal(gateway, "api-gw");
  assert.match(profile, new RegExp(`SUPABASE_INTERNAL_URL: http://${gateway}:8000\\n`));
  assert.equal([...profile.matchAll(/^      ([a-z-]+):\n        condition: service_healthy$/gm)]
    .filter((match) => match[1] === gateway).length, 2);
  assert.match(caddy, new RegExp(`reverse_proxy ${gateway}:8000 \\{\\n`));
  assert.match(proxy, new RegExp(`host: "${gateway}", port: 8000`));
});

test("full-profile services that do not need root's rights run without capabilities", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  assert.match(profile, /^x-unprivileged: &unprivileged\n  cap_drop: \["ALL"\]\n  security_opt:\n    - no-new-privileges:true\n/m);
  for (const service of ["api-gw", "storage", "realtime", "rest", "auth", "minddy", "caddy", "scheduler"]) {
    assert.match(profile, new RegExp(`^  ${service}:\\n    <<: \\*unprivileged\\n`, "m"), service);
  }
  // Only what a service cannot start without comes back.
  assert.deepEqual([...profile.matchAll(/^    cap_add: (.*)$/gm)].map((match) => match[1]), [
    '["DAC_OVERRIDE"]',
    '["NET_BIND_SERVICE"]',
  ]);
  // The API host does not name the gateway's software (server: envoy).
  const caddy = readFileSync(resolve(root, "deploy/self-hosted/Caddyfile.full"), "utf8");
  assert.match(caddy, /reverse_proxy api-gw:8000 \{\n\s+header_up X-Forwarded-For \{client_ip\}\n\s+header_down -Server\n/);
});

test("the full profile turns off the Storage S3 protocol and refuses its public route", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  const caddy = readFileSync(resolve(root, "deploy/self-hosted/Caddyfile.full"), "utf8");
  assert.match(profile, /^  storage:\n(?:    (?:<<: |cap_add: |# ).*\n)*    environment:\n      S3_PROTOCOL_ENABLED: "false"$/m);
  // The refusal must precede the Supabase gateway proxy in the same site block.
  assert.match(caddy, /\{\$SUPABASE_SITE_ADDRESS\}[\s\S]*?respond \/storage\/v1\/s3\* 404\n(?:\s+#.*\n)*\s+reverse_proxy api-gw:8000/);
});

test("the full profile keeps the Storage key set empty while the pinned Storage predates the signed-URL fix", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  // self-hosted/v0.8.4 ships storage-api v1.89.12, below 1.105.1 (GHSA-96wh-5j83-x95c).
  const upstream = "services:\n  storage:\n    image: supabase/storage-api:v1.89.12\n";
  assert.doesNotThrow(() => assertStorageSignedUrlMitigation(upstream, profile));
});

test("the full profile keeps Auth's OAuth server off while the pinned Auth predates the OAuth token fix", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  // self-hosted/v0.8.4 ships gotrue v2.197.0, below 2.200.0 (GHSA-3vm6-7667-4q5h).
  const upstream = "services:\n  auth:\n    image: supabase/gotrue:v2.197.0\n";
  assert.doesNotThrow(() => assertAuthOAuthServerMitigation(upstream, profile));
});

test("the full profile keeps Auth from producing partially confirmed accounts while the pinned Auth predates the fix", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  // self-hosted/v0.8.4 ships gotrue v2.197.0, below 2.199.0 (GHSA-r7g6-jjgr-mh3q).
  const upstream = "services:\n  auth:\n    image: supabase/gotrue:v2.197.0\n";
  assert.doesNotThrow(() => assertAuthPartialConfirmationMitigation(upstream, profile));
});

test("the full profile publishes the Supabase APIs only, never Studio or postgres-meta", () => {
  const caddy = readFileSync(resolve(root, "deploy/self-hosted/Caddyfile.full"), "utf8");
  const site = /\{\$SUPABASE_SITE_ADDRESS\} \{\n([\s\S]*?)\n\}/.exec(caddy)?.[1] ?? "";
  const pattern = /@not_supabase_api not path_regexp (\S+)\n\s+respond @not_supabase_api 404\n/.exec(site)?.[1];
  assert.ok(pattern, "the Supabase site must answer 404 outside its API prefixes");
  // The refusal must come before the gateway proxy in the same site block.
  assert.ok(site.indexOf("respond @not_supabase_api 404") < site.indexOf("reverse_proxy api-gw:8000"));
  const published = new RegExp(pattern);
  for (const path of ["/auth/v1/verify", "/rest/v1/issues", "/realtime/v1/websocket", "/storage/v1/object/x", "/functions/v1/main", "/graphql/v1"]) {
    assert.ok(published.test(path), `${path} must reach the gateway`);
  }
  // Studio is the gateway's catch-all route; /pg/ is postgres-meta.
  for (const path of ["/", "/project/default/editor", "/api/platform/profile", "/api/mcp", "/mcp", "/pg/query", "/authx/v1/", "/auth/v10/"]) {
    assert.ok(!published.test(path), `${path} must not reach the gateway`);
  }
});

test("the full profile enforces the application password policy and leaked-password checks", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  assert.match(profile, /GOTRUE_PASSWORD_MIN_LENGTH: "8"/);
  assert.match(
    profile,
    /GOTRUE_PASSWORD_REQUIRED_CHARACTERS: "abcdefghijklmnopqrstuvwxyz:ABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789"/,
  );
  assert.match(profile, /GOTRUE_PASSWORD_HIBP_ENABLED: "true"/);
  assert.match(profile, /GOTRUE_PASSWORD_HIBP_FAIL_CLOSED: "true"/);
  assert.match(profile, /GOTRUE_SESSIONS_TIMEBOX: "8760h"/);
  assert.match(profile, /GOTRUE_SESSIONS_INACTIVITY_TIMEOUT: "720h"/);
});

test("the full profile closes the phone sign-up the upstream example opens", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  // Literal values: ENABLE_PHONE_SIGNUP=true in an existing protected file
  // must not open it again.
  assert.match(profile, /GOTRUE_EXTERNAL_PHONE_ENABLED: "false"/);
  assert.match(profile, /GOTRUE_SMS_AUTOCONFIRM: "false"/);
});

test("Auth counts its attempts per visitor address", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  // Without this header Auth silently skips every per-address limit (MIN-1241).
  assert.match(profile, /GOTRUE_RATE_LIMIT_HEADER: X-Forwarded-For\n/);
});

test("Auth keeps no database connection long enough to outlive a database restart", () => {
  const profile = readFileSync(resolve(root, "deploy/self-hosted/compose.full.yml"), "utf8");
  // Auth answers one 500 for each idle connection PostgreSQL has closed.
  assert.match(profile, /GOTRUE_DB_CONN_MAX_IDLE_TIME: 1s\n/);
});

test("services that run a plain Node.js script stop on SIGTERM", () => {
  // Node.js as process 1 ignores the signal, and the whole stop waits for it.
  for (const file of ["compose.full.yml", "compose.managed.yml"]) {
    const profile = readFileSync(resolve(root, `deploy/self-hosted/${file}`), "utf8");
    const scripts = profile.split(/\n(?=  [a-z-]+:\n)/)
      .filter((service) => /^    command: \["node", /m.test(service));
    assert.equal(scripts.length, file === "compose.full.yml" ? 2 : 1, file);
    for (const service of scripts) assert.match(service, /^    init: true$/m, service.trim().split("\n")[0]);
  }
});

test("every public self-hosted endpoint receives a one-year HSTS policy", () => {
  const managed = readFileSync(resolve(root, "deploy/self-hosted/Caddyfile"), "utf8");
  const full = readFileSync(resolve(root, "deploy/self-hosted/Caddyfile.full"), "utf8");
  assert.match(
    managed,
    /\{\$MINDDY_SITE_ADDRESS\}[\s\S]*?Strict-Transport-Security "max-age=31536000; includeSubDomains"/,
  );
  assert.match(
    full,
    /\{\$MINDDY_SITE_ADDRESS\}[\s\S]*?Strict-Transport-Security "max-age=31536000; includeSubDomains"/,
  );
  assert.match(
    full,
    /\{\$SUPABASE_SITE_ADDRESS\}[\s\S]*?Strict-Transport-Security "max-age=31536000; includeSubDomains"/,
  );
});

test("the application's own HSTS header does not double the proxy's", () => {
  for (const file of ["Caddyfile", "Caddyfile.full"]) {
    const caddyfile = readFileSync(resolve(root, `deploy/self-hosted/${file}`), "utf8");
    // SSL Labs ignores the policy when a response carries it twice.
    assert.match(
      caddyfile,
      /reverse_proxy minddy:3000 \{\n[^}]*\{client_ip\}\n\s+header_down -Strict-Transport-Security\n\s+\}/,
      file,
    );
  }
});

test("both server profiles request P-384 certificates and keep Caddy's key exchange", () => {
  for (const file of ["Caddyfile", "Caddyfile.full"]) {
    const caddyfile = readFileSync(resolve(root, `deploy/self-hosted/${file}`), "utf8");
    assert.match(caddyfile, /^\{\n(?: .*\n)*? {2}key_type p384\n/, file);
    // An explicit list would freeze it and could drop X25519MLKEM768, which Caddy offers by default.
    assert.doesNotMatch(caddyfile, /^\s*curves\s/m, file);
  }
  // Before 2.11.3, key_type also asks a public authority for private names and
  // addresses, which then get no certificate instead of one from Caddy's own.
  const { caddyImage } = compatibility.entries.at(-1).referenceCompose;
  const [major, minor, patch] = caddyImage.match(/^caddy:(\d+)\.(\d+)\.(\d+)-/).slice(1).map(Number);
  assert.ok(major * 1e6 + minor * 1e3 + patch >= 2_011_003, caddyImage);
});

test("both server profiles bound database import request bodies at the proxy", () => {
  for (const file of ["Caddyfile", "Caddyfile.full"]) {
    const caddyfile = readFileSync(resolve(root, `deploy/self-hosted/${file}`), "utf8");
    assert.match(
      caddyfile,
      /@database_import path_regexp database_import \^\/api\/projects\/\[\^\/\]\+\/pages\/\[\^\/\]\+\/import\/\?\$/,
    );
    assert.match(
      caddyfile,
      /request_body @database_import \{\n\s+max_size 21MiB\n\s+\}/,
    );
    assert.match(
      caddyfile,
      /@database_import_plan path_regexp database_import_plan \^\/api\/projects\/\[\^\/\]\+\/pages\/import-plan\/\?\$/,
    );
    assert.match(
      caddyfile,
      /request_body @database_import_plan \{\n\s+max_size 2MiB\n\s+\}/,
    );
  }
});

test("both server profiles include routines without a privileged container runner", () => {
  for (const name of ["managed", "full"]) {
    const profile = readFileSync(resolve(root, `deploy/self-hosted/compose.${name}.yml`), "utf8");
    assert.match(profile, /\n  scheduler:\n/);
    assert.doesNotMatch(profile, /scheduled-jobs/);
    assert.match(profile, /minddy:[\s\S]*?networks:\n(?:\s+- (?:default|private)\n)+\s+- app_egress/);
    assert.doesNotMatch(profile, /agent-runner|agent_egress/);
    assert.doesNotMatch(profile, /docker\.sock/);
  }
});

test("the disposable environment uses the compatibility-pinned images", () => {
  const environment = createDisposableEnvironment(entry, "/tmp/minddy-compose-test");
  assert.doesNotThrow(() => assertReleaseReferences(entry, environment));
  assert.equal(environment.MINDDY_IMAGE, entry.referenceCompose.minddyImage);
  assert.equal(environment.CADDY_IMAGE, entry.referenceCompose.caddyImage);
  assert.equal(environment.SCHEDULER_IMAGE, entry.referenceCompose.schedulerImage);
});

test("a changed image or missing release architecture is rejected", () => {
  const environment = createDisposableEnvironment(entry, "/tmp/minddy-compose-test");
  environment.MINDDY_OPS_IMAGE = "";
  assert.doesNotThrow(() => assertReleaseReferences(entry, environment), "empty means the operations image of the release");
  environment.CADDY_IMAGE = "caddy:latest";
  assert.throws(() => assertReleaseReferences(entry, environment), /CADDY_IMAGE must be pinned/);
  assert.throws(
    () => assertReleaseReferences({ ...entry, application: { ...entry.application, architectures: ["linux/amd64"] } }, createDisposableEnvironment(entry, "/tmp/minddy-compose-test")),
    /linux\/amd64 and linux\/arm64/,
  );
});

test("continuous backups keep the upstream database command", () => {
  const profile = (command) => ({ services: { db: { command } } });
  const upstream = ["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"];
  assert.doesNotThrow(() => assertDatabaseCommandKept(profile(upstream), profile([...upstream, "-c", "archive_mode=on"])));
  assert.throws(() => assertDatabaseCommandKept(profile([...upstream, "-c", "new=1"]), profile([...upstream, "-c", "archive_mode=on"])), /compose\.continuous\.yml/);
});
