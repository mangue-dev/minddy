import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  assertEnvironmentDirectory,
  bootstrapArguments,
  checkpointPath,
  command,
  combineFullEnvironmentTemplates,
  createEnvironmentFile,
  createSigningKeys,
  createSupabaseJwt,
  ensureSigningKeys,
  environmentValues,
  fullBootstrapDatabaseUrl,
  generatedValues,
  inferCapabilities,
  normalizeAppOrigin,
  normalizeImageReference,
  ownedPublishedPorts,
  parseArgs as parseInstallArgs,
  parseEnvironment,
  retireSigningKey,
  rotateSigningKey,
  recordCheckpoint,
  renderAppEnvironment,
  renderEnvironment,
} from "./self-hosting-install.mjs";
import {
  authEmailFinding,
  compatibilityFinding,
  configFindings,
  configurationFinding,
  disabledCapabilities,
  diskFindings,
  forgeAccessFinding,
  localOwnerAdminFinding,
  optionalCapabilitiesFinding,
  OPTIONAL_INTEGRATIONS,
  OVERRIDABLE_VARIABLES,
  parseArgs as parseDoctorArgs,
  redact,
  schedulerFinding,
  totpFinding,
  withOverridesNote,
} from "./self-hosting-doctor.mjs";
import { maintenanceMessage, parseArgs as parseMaintenanceArgs } from "./self-hosting-maintenance.mjs";

// Node treats `--env-file` as its own option even after the script path and
// exits with code 9 when that file does not exist yet.
test("self-hosting package scripts pass --env-file to the script instead of Node", (t) => {
  const root = new URL("..", import.meta.url).pathname;
  const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts;
  const directory = mkdtempSync(join(tmpdir(), "minddy-env-file-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const missing = join(directory, "not-created-yet.env");
  for (const name of ["bootstrap:supabase", "self-host:install", "self-host:doctor", "self-host:update", "self-host:backup", "self-host:restore", "smoke:self-hosted-compose"]) {
    const result = spawnSync("sh", ["-c", `${scripts[name]} --help --env-file "$1"`, "sh", missing], { cwd: root, encoding: "utf8" });
    assert.notEqual(result.status, 9, `${name}: ${result.stderr}`);
    assert.doesNotMatch(result.stderr, /^node: /m, name);
  }
});

test("the installer starts bootstrap with --env-file after the Node argument separator", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-bootstrap-args-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const envFile = join(directory, "not-created-yet.env");
  const args = bootstrapArguments({ dbUrl: "postgresql://localhost/minddy", envFile, mode: "full" }, {});
  assert.equal(args[0], "--");
  const probe = join(directory, "argv.mjs");
  writeFileSync(probe, "process.stdout.write(JSON.stringify(process.argv.slice(2)));");
  const result = spawnSync(process.execPath, ["--", probe, ...args.slice(2)], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).slice(2, 4), ["--env-file", envFile]);
});

test("installation commands tolerate output larger than the default subprocess buffer", () => {
  assert.doesNotThrow(() => command(process.execPath, ["-e", "process.stdout.write('x'.repeat(2 * 1024 * 1024))"]));
});

test("installation output exhaustion gives a resumable image pull remedy", () => {
  assert.throws(() => command("docker", ["compose", "pull"], {
    run() { return { error: Object.assign(new Error("output too large"), { code: "ENOBUFS" }), status: null }; },
  }), /pull --quiet.*--skip-pull/);
});

test("maintenance checks reject a running scheduler without weakening normal diagnostics", () => {
  const options = parseDoctorArgs(["--maintenance", "--skip-network"]);
  assert.equal(options.maintenance, true);
  const active = [{ Service: "scheduler" }];
  assert.equal(schedulerFinding(active, options.maintenance).state, "fail");
  assert.equal(schedulerFinding([], options.maintenance).state, "pass");
  assert.equal(schedulerFinding(active).state, "pass");
  assert.equal(schedulerFinding([]).state, "fail");
  assert.equal(schedulerFinding([{ Name: "minddy-full-scheduler-1" }], true).state, "fail");
});

test("the installer creates a readable self-hosted configuration with integrations disabled", () => {
  const options = parseInstallArgs([
    "--non-interactive",
    "--mode", "managed",
    "--domain", "tickets.example.test",
    "--admin-email", "ops@example.test",
    "--supabase-url", "https://supabase.example.test",
    "--anon-key", "anon-key",
    "--service-role-key", "service-role-key",
    "--image", `ghcr.io/mangue-dev/minddy@sha256:${"b".repeat(64)}`,
  ]);
  const values = environmentValues(options, {
    CRON_SECRET: "cron", POSTGRES_PASSWORD: "postgres", JWT_SECRET: "jwt", ANON_KEY: "anon", SERVICE_ROLE_KEY: "service",
    SECRET_KEY_BASE: "base", VAULT_ENC_KEY: "vault", PG_META_CRYPTO_KEY: "meta", LOGFLARE_PUBLIC_ACCESS_TOKEN: "public",
    LOGFLARE_PRIVATE_ACCESS_TOKEN: "private", S3_PROTOCOL_ACCESS_KEY_ID: "access", S3_PROTOCOL_ACCESS_KEY_SECRET: "storage",
  });
  const rendered = renderEnvironment("MINDDY_IMAGE=ghcr.io/mangue-dev/minddy:v0.10.19\nMINDDY_HOST=tickets.example.com\nADMIN_EMAILS=ops@example.com\nMINDDY_MANAGED_AI=1\nMINDDY_MANAGED_BILLING=1\n", values);
  const parsed = parseEnvironment(rendered);
  assert.equal(parsed.MINDDY_HOST, "tickets.example.test");
  assert.equal(parsed.ADMIN_EMAILS, "ops@example.test");
  assert.equal(parsed.MINDDY_MANAGED_AI, "0");
  assert.equal(parsed.MINDDY_MANAGED_BILLING, "0");
  assert.equal(parsed.MINDDY_IMAGE, `ghcr.io/mangue-dev/minddy@sha256:${"b".repeat(64)}`);
});

test("the installer scopes generated configuration to selected useful features", () => {
  const capabilities = new Set(["application-email", "web-push"]);
  const options = parseInstallArgs([
    "--non-interactive", "--mode", "managed", "--domain", "tickets.example.test",
    "--admin-email", "ops@example.test", "--supabase-url", "https://project.supabase.co",
    "--anon-key", "anon", "--service-role-key", "service",
    ...[...capabilities].flatMap((capability) => ["--enable", capability]),
  ]);
  const generated = generatedValues(options.capabilities);
  const values = environmentValues(options, generated);
  assert.equal(values.EMAIL_PROVIDER, "resend");
  assert.equal(values.AGENT_EXECUTION_BACKEND, undefined);
  assert.equal(values.AGENT_RUNNER_URL, undefined);
  assert.equal(values.VAPID_SUBJECT, "mailto:ops@example.test");
  assert.ok(values.MINDDY_PUBLIC_VAPID_PUBLIC_KEY);
  assert.ok(values.VAPID_PRIVATE_KEY);
  assert.ok(values.GIT_STATE_SECRET);
  assert.ok(values.GIT_TOKEN_ENCRYPTION_SECRET);
  assert.ok(values.CRON_SECRET);
  assert.equal(values.AGENT_RUNNER_SECRET, undefined);
  assert.equal(values.MINDDY_CONTENT_ENCRYPTION_ENABLED, "true");
  assert.match(values.MINDDY_DATA_ROOT_KEY, /^[a-f0-9]{64}$/);
  assert.notEqual(values.MINDDY_DATA_ROOT_KEY, values.AI_KEY_ENCRYPTION_SECRET);
  assert.deepEqual([...inferCapabilities(values)].sort(), [...capabilities].sort());
  assert.throws(() => parseInstallArgs(["--enable", "posthog"]), /unknown optional capability/);
  assert.throws(() => parseInstallArgs(["--enable", "github"]), /unknown optional capability/);
});

test("the forge relay is on by default and --no-forge-relay writes the opt-out", () => {
  const base = [
    "--non-interactive", "--mode", "managed", "--domain", "tickets.example.test",
    "--admin-email", "ops@example.test", "--supabase-url", "https://project.supabase.co",
    "--anon-key", "anon", "--service-role-key", "service",
  ];
  const defaultValues = environmentValues(parseInstallArgs(base));
  assert.equal(defaultValues.MINDDY_FORGE_RELAY, undefined);
  const optedOut = environmentValues(parseInstallArgs([...base, "--no-forge-relay"]));
  assert.equal(optedOut.MINDDY_FORGE_RELAY, "0");
});

test("the admin dashboard may edit instance variables unless the operator declines (MIN-847)", () => {
  const base = [
    "--non-interactive", "--mode", "managed", "--domain", "tickets.example.test",
    "--admin-email", "ops@example.test", "--supabase-url", "https://project.supabase.co",
    "--anon-key", "anon", "--service-role-key", "service",
  ];
  assert.equal(environmentValues(parseInstallArgs(base)).MINDDY_CONFIG_OVERRIDES, "1");
  assert.equal(
    environmentValues(parseInstallArgs([...base, "--config-overrides", "disabled"])).MINDDY_CONFIG_OVERRIDES,
    "0",
  );
  assert.throws(() => parseInstallArgs([...base, "--config-overrides", "sometimes"]), /enabled or disabled/);
});

test("a private server uses its LAN origin without requesting a domain", () => {
  const options = parseInstallArgs([
    "--non-interactive",
    "--mode", "managed",
    "--app-url", "http://192.168.1.50",
    "--admin-email", "ops@example.test",
    "--supabase-url", "https://project.supabase.co",
    "--anon-key", "anon-key",
    "--service-role-key", "service-role-key",
  ]);
  const values = environmentValues(options);
  assert.equal(values.MINDDY_HOST, "192.168.1.50");
  assert.equal(values.MINDDY_SITE_ADDRESS, "http://192.168.1.50");
  assert.equal(values.MINDDY_PUBLIC_APP_URL, "http://192.168.1.50");
  assert.equal(normalizeAppOrigin("https://tickets.example.test/"), "https://tickets.example.test");
  assert.throws(() => normalizeAppOrigin("http://203.0.113.20"), /must use HTTPS/);
});

test("the complete local Supabase stack uses a dedicated private LAN port", () => {
  const values = environmentValues(parseInstallArgs([
    "--non-interactive",
    "--mode", "full",
    "--app-url", "http://10.0.0.8",
    "--admin-email", "ops@example.test",
    "--supabase-dir", "/srv/minddy/supabase",
  ]));
  assert.equal(values.MINDDY_PUBLIC_APP_URL, "http://10.0.0.8");
  assert.equal(values.MINDDY_PUBLIC_SUPABASE_URL, "http://10.0.0.8:8000");
  assert.equal(values.SUPABASE_SITE_ADDRESS, "http://10.0.0.8:8000");
  assert.equal(values.MINDDY_SUPABASE_HTTP_BIND_ADDRESS, "0.0.0.0");
  assert.equal(values.MINDDY_SUPABASE_HTTP_PORT, "8000");
});

test("the complete public Supabase stack keeps its API port on loopback", () => {
  const values = environmentValues(parseInstallArgs([
    "--non-interactive",
    "--mode", "full",
    "--app-url", "https://tickets.example.test",
    "--admin-email", "ops@example.test",
    "--supabase-host", "supabase.example.test",
    "--supabase-dir", "/srv/minddy/supabase",
  ]));
  assert.equal(values.MINDDY_PUBLIC_SUPABASE_URL, "https://supabase.example.test");
  assert.equal(values.SUPABASE_SITE_ADDRESS, "supabase.example.test");
  assert.equal(values.MINDDY_SUPABASE_HTTP_BIND_ADDRESS, "127.0.0.1");
});

test("the installer accepts only the release's immutable OCI pin", () => {
  const image = `ghcr.io/mangue-dev/minddy@sha256:${"a".repeat(64)}`;
  const options = parseInstallArgs(["--image", image]);
  assert.equal(options.image, image);
  assert.equal(normalizeImageReference(image), image);
  assert.throws(() => normalizeImageReference("ghcr.io/mangue-dev/minddy:v0.10.19"), /immutable minddy OCI digest/);
  assert.throws(() => normalizeImageReference(`ghcr.io/example/minddy@sha256:${"a".repeat(64)}`), /immutable minddy OCI digest/);
});

test("installer checkpoints are non-secret and survive a resume", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-install-checkpoint-"));
  const envFile = join(directory, ".env");
  try {
    recordCheckpoint(envFile, "configuration");
    recordCheckpoint(envFile, "configuration");
    const state = JSON.parse(readFileSync(checkpointPath(envFile), "utf8"));
    assert.equal(Object.keys(state.phases).length, 1);
    assert.ok(state.phases.configuration);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("installer never overwrites an operator environment file", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-install-no-overwrite-"));
  const envFile = join(directory, ".env");
  try {
    writeFileSync(envFile, "OPERATOR_VALUE=preserved\n", { mode: 0o600 });
    assert.throws(() => createEnvironmentFile(envFile, "OPERATOR_VALUE=replaced\n"), /EEXIST/);
    assert.equal(readFileSync(envFile, "utf8"), "OPERATOR_VALUE=preserved\n");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("complete-stack credentials are internally paired", () => {
  const token = createSupabaseJwt("test-secret", "service_role");
  const [header, payload, signature] = token.split(".");
  assert.ok(header && payload && signature);
  assert.match(Buffer.from(payload, "base64url").toString(), /service_role/);
});

test("session signing keys: Auth gets the private key, the verifiers only the public one", () => {
  const { JWT_KEYS, JWT_JWKS } = createSigningKeys("test-secret");
  const [ecPrivate, secret] = JSON.parse(JWT_KEYS);
  const { keys } = JSON.parse(JWT_JWKS);
  assert.equal(ecPrivate.alg, "ES256");
  assert.deepEqual(ecPrivate.key_ops, ["sign", "verify"]);
  assert.ok(ecPrivate.d, "Auth signs with the private key");
  assert.equal(keys[0].kid, ecPrivate.kid);
  assert.deepEqual(keys.map((key) => key.d), [undefined, undefined], "no private part in the verifiers' set");
  // The JWT secret stays trusted: it signs the anon and service_role keys.
  for (const key of [secret, keys[1]]) {
    assert.deepEqual(key, { kty: "oct", k: Buffer.from("test-secret").toString("base64url"), alg: "HS256" });
  }
  const data = Buffer.from("header.payload");
  const signature = sign("sha256", data, { key: createPrivateKey({ key: ecPrivate, format: "jwk" }), dsaEncoding: "ieee-p1363" });
  assert.ok(verify("sha256", data, { key: createPublicKey({ key: keys[0], format: "jwk" }), dsaEncoding: "ieee-p1363" }, signature));
  assert.notEqual(createSigningKeys("test-secret").JWT_KEYS, JWT_KEYS, "each installation draws its own key");
});

test("the signing keys are added once to a deployment file that has none, never replaced", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-signing-keys-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const envFile = join(directory, "minddy.env");
  const logs = [];
  const log = (line) => logs.push(line);
  writeFileSync(envFile, "JWT_SECRET=test-secret\nJWT_KEYS=\nPOSTGRES_PASSWORD=kept\n", { mode: 0o600 });

  assert.equal(ensureSigningKeys(envFile, { dryRun: true, log }), false);
  assert.doesNotMatch(readFileSync(envFile, "utf8"), /JWT_KEYS=\[/, "a dry run writes nothing");

  assert.equal(ensureSigningKeys(envFile, { log }), true);
  const written = readFileSync(envFile, "utf8");
  const values = parseEnvironment(written);
  assert.equal(JSON.parse(values.JWT_KEYS)[0].alg, "ES256", "the empty line is filled in place");
  assert.equal(JSON.parse(values.JWT_JWKS).keys.length, 2, "the missing line is added");
  assert.equal(values.POSTGRES_PASSWORD, "kept");
  assert.equal(written.match(/^JWT_KEYS=/gm).length, 1);
  assert.equal(statSync(envFile).mode & 0o777, 0o600);
  assert.equal(ensureSigningKeys(envFile, { log }), false, "a second start changes nothing");
  assert.equal(readFileSync(envFile, "utf8"), written);

  const app = renderAppEnvironment(written);
  assert.doesNotMatch(app, /JWT_KEYS|JWT_JWKS|"d":/, "the application file never holds the keys");

  const operator = "JWT_SECRET=s\nJWT_KEYS=[]\nJWT_JWKS={\"keys\":[{\"kty\":\"RSA\"}]}\n";
  writeFileSync(envFile, operator);
  assert.equal(ensureSigningKeys(envFile, { log }), false);
  assert.equal(readFileSync(envFile, "utf8"), operator, "a key set the operator wrote is kept");
  assert.match(logs.at(-1), /sets only one of JWT_KEYS and JWT_JWKS/);
});

test("a rotation signs with a new key and keeps only the public half of the previous one", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-rotation-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const envFile = join(directory, "minddy.env");
  const log = () => {};
  const first = createSigningKeys("test-secret");
  const [before, secret] = JSON.parse(first.JWT_KEYS);
  // Merged environment files repeat names, and Compose reads the last line.
  const pair = `JWT_KEYS=${first.JWT_KEYS}\nJWT_JWKS=${first.JWT_JWKS}\n`;
  writeFileSync(envFile, `JWT_SECRET=test-secret\n${pair}POSTGRES_PASSWORD=kept\n${pair}`, { mode: 0o600 });
  const read = () => {
    const text = readFileSync(envFile, "utf8");
    assert.equal(text.match(/^JWT_KEYS=/gm).length, 1, "no stale copy of the keys");
    assert.match(text, /^POSTGRES_PASSWORD=kept$/m);
    const values = parseEnvironment(text);
    return { text, privateKeys: JSON.parse(values.JWT_KEYS), publicKeys: JSON.parse(values.JWT_JWKS).keys };
  };

  rotateSigningKey(envFile, { log });
  const rotated = read();
  const [next, previous, oct] = rotated.privateKeys;
  assert.notEqual(next.kid, before.kid);
  assert.deepEqual(next.key_ops, ["sign", "verify"]);
  assert.equal(previous.kid, before.kid);
  assert.deepEqual(previous.key_ops, ["verify"], "Auth refuses two signing keys");
  assert.ok(!rotated.text.includes(before.d), "the previous private key is gone");
  assert.deepEqual(oct, secret);
  assert.deepEqual(rotated.publicKeys.map((key) => key.kid), [next.kid, before.kid, undefined]);
  assert.ok(rotated.publicKeys.every((key) => key.d === undefined));
  assert.equal(statSync(envFile).mode & 0o777, 0o600);

  // A token of each key verifies against the published set during the overlap.
  for (const signer of [before, next]) {
    const data = Buffer.from("header.payload");
    const signature = sign("sha256", data, { key: createPrivateKey({ key: signer, format: "jwk" }), dsaEncoding: "ieee-p1363" });
    const jwk = rotated.publicKeys.find((key) => key.kid === signer.kid);
    assert.ok(verify("sha256", data, { key: createPublicKey({ key: jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" }, signature));
  }

  assert.throws(() => rotateSigningKey(envFile, { log }), /signing-key retire first/);
  assert.equal(readFileSync(envFile, "utf8"), rotated.text);

  assert.equal(retireSigningKey(envFile, { log }), true);
  const retired = read();
  assert.deepEqual(retired.privateKeys, [next, secret]);
  assert.deepEqual(retired.publicKeys.map((key) => key.kid), [next.kid, undefined]);
  assert.equal(retireSigningKey(envFile, { log }), false, "nothing left to retire");
});

test("a rotation refuses key sets it cannot keep valid, and never prints them", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-rotation-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const envFile = join(directory, "minddy.env");
  const { JWT_KEYS, JWT_JWKS } = createSigningKeys("test-secret");
  const other = createSigningKeys("test-secret");
  for (const [text, reason] of [
    ["JWT_SECRET=s\n", /no complete session signing key/],
    [`JWT_SECRET=s\nJWT_KEYS=${JWT_KEYS}\nJWT_JWKS=${other.JWT_JWKS}\n`, /does not hold the current signing key/],
    [`JWT_SECRET=s\nJWT_KEYS=${JWT_KEYS.slice(0, -1)}\nJWT_JWKS=${JWT_JWKS}\n`, /not a valid key set/],
    [`JWT_SECRET=s\nJWT_KEYS=${JWT_KEYS.replaceAll("ES256", "ES384")}\nJWT_JWKS=${JWT_JWKS}\n`, /exactly one ES256 signing key/],
  ]) {
    writeFileSync(envFile, text);
    assert.throws(() => rotateSigningKey(envFile, { log: () => {} }), (error) => {
      assert.match(error.message, reason);
      assert.ok(!error.message.includes(JSON.parse(JWT_KEYS)[0].d));
      return true;
    });
    assert.equal(readFileSync(envFile, "utf8"), text);
  }
});

test("the complete profile includes upstream defaults and derives a loopback bootstrap URL", () => {
  const template = combineFullEnvironmentTemplates(
    "POSTGRES_HOST=db\nPOSTGRES_DB=postgres\n",
    "MINDDY_HOST=tickets.example.com\nMINDDY_POSTGRES_BIND_PORT=54322\n",
  );
  assert.match(template, /POSTGRES_HOST=db/);
  assert.match(template, /MINDDY_HOST=tickets\.example\.com/);
  assert.equal(
    fullBootstrapDatabaseUrl({ POSTGRES_PASSWORD: "secret/with?symbols", MINDDY_POSTGRES_BIND_PORT: "55432" }),
    "postgresql://postgres:secret%2Fwith%3Fsymbols@127.0.0.1:55432/postgres",
  );
});

test("the doctor reports only keys and redacts connection passwords", () => {
  assert.deepEqual(configFindings({ MINDDY_HOST: "host" }), [
    "MINDDY_PUBLIC_APP_URL", "MINDDY_PUBLIC_SUPABASE_URL", "MINDDY_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_EMAILS",
    "CRON_SECRET",
  ]);
  assert.ok(disabledCapabilities({ MINDDY_MANAGED_AI: "0", STRIPE_SECRET_KEY: "" }).includes("managedAi"));
  // The instance AI is optional: reported as not configured, never as missing.
  assert.ok(disabledCapabilities({}).includes("instanceAi"));
  assert.ok(!disabledCapabilities({ OPENROUTER_API_KEY: "sk-or-instance" }).includes("instanceAi"));
  // Other providers are added in Administration → AI, which the doctor points to (MIN-852).
  assert.match(optionalCapabilitiesFinding({}).detail, /instanceAi\b.*Administration → AI/);
  assert.ok(!configFindings({ MINDDY_HOST: "host" }).includes("OPENROUTER_API_KEY"));
  assert.ok(disabledCapabilities({ EMAIL_PROVIDER: "console" }).includes("transactionalEmail"));
  assert.ok(!disabledCapabilities({ EMAIL_PROVIDER: "resend" }).includes("transactionalEmail"));
  assert.doesNotMatch(redact("postgresql://postgres:private@example.test/db Bearer abc.def"), /private|abc\.def/);
  assert.equal(parseDoctorArgs(["--mode", "full", "--supabase-compose", "/tmp/docker-compose.yml"]).mode, "full");
  const digest = `ghcr.io/mangue-dev/minddy@sha256:${"a".repeat(64)}`;
  assert.deepEqual(compatibilityFinding({ MINDDY_RELEASE: "0.10.19", MINDDY_IMAGE: digest }), {
    name: "Version compatibility",
    state: "pass",
    detail: "release 0.10.19 uses an immutable image digest; verify its release-manifest.json before deployment.",
  });
});

// The doctor is plain Node and cannot import the TypeScript catalogs, so it
// keeps copies of their names; these tests fail when the copies drift.
test("the doctor's optional capabilities are the ones lib/capabilities.ts resolves", () => {
  const source = readFileSync(new URL("../lib/capabilities.ts", import.meta.url), "utf8");
  const union = source.match(/export type CapabilityId =([^;]+);/)[1];
  const ids = [...union.matchAll(/"([A-Za-z]+)"/g)].map((match) => match[1]);
  // Required, or reported by a finding of its own (forge access, Auth mail, scheduler).
  const ownFindings = ["supabase", "storage", "scheduler", "authEmail", "github", "gitlab"];
  assert.deepEqual(
    OPTIONAL_INTEGRATIONS.map((integration) => integration.capability).sort(),
    ids.filter((id) => !ownFindings.includes(id)).sort(),
  );
  // The instance AI's keys come from its provider registry (MIN-852).
  const registry = readFileSync(new URL("../lib/instance-ai-providers.ts", import.meta.url), "utf8");
  for (const integration of OPTIONAL_INTEGRATIONS) {
    for (const variable of integration.variables) assert.match(`${source}\n${registry}`, new RegExp(`[".]${variable}\\b`), variable);
  }
});

test("the doctor's overridable variables are the allowlist of lib/instance-variables.ts", () => {
  const source = readFileSync(new URL("../lib/instance-variables.ts", import.meta.url), "utf8");
  const registry = source.slice(source.indexOf("export const INSTANCE_VARIABLES"), source.indexOf("export const CONFIG_OVERRIDES_SWITCH"));
  const keys = [...registry.matchAll(/\{ key: "([A-Z0-9_]+)"/g)].map((match) => match[1]);
  assert.ok(keys.length > 10);
  assert.deepEqual([...OVERRIDABLE_VARIABLES].sort(), keys.sort());
});

test("with instance overrides on, the doctor no longer concludes from the file alone", () => {
  const complete = {
    MINDDY_HOST: "minddy.example.test",
    MINDDY_PUBLIC_APP_URL: "https://minddy.example.test",
    MINDDY_PUBLIC_SUPABASE_URL: "https://supabase.example.test",
    MINDDY_PUBLIC_SUPABASE_ANON_KEY: "anon",
    SUPABASE_SERVICE_ROLE_KEY: "service",
    CRON_SECRET: "cron",
  };
  // ADMIN_EMAILS may be set in Administration → Variables.
  assert.equal(configurationFinding(complete).state, "fail");
  const overridden = configurationFinding({ ...complete, MINDDY_CONFIG_OVERRIDES: "1" });
  assert.equal(overridden.state, "warn");
  assert.match(overridden.detail, /ADMIN_EMAILS.*Administration → Variables/);
  // CRON_SECRET never comes from the database.
  assert.equal(configurationFinding({ ...complete, CRON_SECRET: "", MINDDY_CONFIG_OVERRIDES: "1" }).state, "fail");

  assert.doesNotMatch(optionalCapabilitiesFinding({}).detail, /Administration → Variables/);
  assert.match(optionalCapabilitiesFinding({ MINDDY_CONFIG_OVERRIDES: "1" }).detail, /analytics.*Administration → Variables/);

  const authOff = authEmailFinding({}, "managed");
  assert.equal(withOverridesNote(authOff, {}, ["MINDDY_AUTH_EMAIL"]), authOff);
  assert.match(withOverridesNote(authOff, { MINDDY_CONFIG_OVERRIDES: "1" }, ["MINDDY_AUTH_EMAIL"]).detail, /Administration → Variables/);
  const authOn = authEmailFinding({ MINDDY_AUTH_EMAIL: "1", SMTP_HOST: "smtp.example.test" }, "full");
  assert.equal(withOverridesNote(authOn, { MINDDY_CONFIG_OVERRIDES: "1" }, ["MINDDY_AUTH_EMAIL"]), authOn);
  // Infrastructure secrets are never overridable.
  const failing = { name: "Forge access", state: "fail", detail: "missing: GIT_STATE_SECRET." };
  assert.equal(withOverridesNote(failing, { MINDDY_CONFIG_OVERRIDES: "1" }, ["GIT_STATE_SECRET"]), failing);
});

test("the doctor measures free space in Docker's data root, not only the deployment directory", () => {
  const free = { "/srv/minddy": 50 * 1024 ** 3, "/var/lib/docker": 2 * 1024 ** 3 };
  const [deploy, docker] = diskFindings("/srv/minddy", "/var/lib/docker", (directory) => free[directory]);
  assert.equal(deploy.state, "pass");
  assert.equal(docker.name, "Docker disk space");
  assert.equal(docker.state, "warn");
  assert.match(docker.detail, /2\.0 GiB available on the Docker data root \(\/var\/lib\/docker\)/);
  assert.equal(diskFindings("/srv/minddy", null, () => free["/srv/minddy"])[1].state, "warn");
  const missing = Object.assign(new Error("ENOENT"), { code: "ENOENT" });
  assert.match(diskFindings("/srv/minddy", "/var/lib/docker", (directory) => {
    if (directory === "/var/lib/docker") throw missing;
    return free[directory];
  })[1].detail, /not on this host/);
});

test("the installer, doctor and maintenance commands share /etc/minddy/minddy.env", () => {
  assert.equal(parseInstallArgs([]).envFile, "/etc/minddy/minddy.env");
  assert.equal(parseDoctorArgs([]).envFile, "/etc/minddy/minddy.env");
  assert.equal(parseMaintenanceArgs(["backup"]).envFile, "/etc/minddy/minddy.env");
  const denied = Object.assign(new Error("EACCES"), { code: "EACCES" });
  assert.throws(
    () => assertEnvironmentDirectory("/etc/minddy/minddy.env", () => {}, () => { throw denied; }),
    /\/etc\/minddy is not writable\. Create it once with: sudo install -d -m 0700 -o "\$\(id -un\)" \/etc\/minddy/,
  );
  assert.doesNotThrow(() => assertEnvironmentDirectory("/etc/minddy/minddy.env", () => {}, () => {}));
});

test("maintenance commands remain explicit safety gates", () => {
  const options = parseMaintenanceArgs(["restore", "--backup-dir", "/tmp/backup", "--confirm-blank-target"]);
  assert.equal(options.confirmBlankTarget, true);
  assert.match(maintenanceMessage(options, { MINDDY_RELEASE: "0.10.19" }), /Restore preflight/);
  assert.throws(() => maintenanceMessage({ action: "restore", backupDir: "/tmp/backup" }, { MINDDY_RELEASE: "0.10.19" }), /confirm-blank-target/);
});

test("the doctor names the forge access mode: relay, operator-owned app, or disabled", () => {
  const relay = {
    MINDDY_FORGE_RELAY_URL: "https://forge-relay.minddy.app",
    MINDDY_FORGE_RELAY_INSTANCE_ID: "instance-id",
    MINDDY_FORGE_RELAY_SECRET: "instance-secret",
    MINDDY_FORGE_RELAY_WEBHOOK_SECRET: "x".repeat(32),
    GIT_STATE_SECRET: "state-secret",
    GIT_TOKEN_ENCRYPTION_SECRET: "token-crypto-secret",
  };
  assert.equal(forgeAccessFinding(relay).detail, "managed forge relay (github, gitlab); no operator-owned app variables are read.");
  assert.equal(
    forgeAccessFinding({ ...relay, GITHUB_APP_ID: "1", GITHUB_APP_SLUG: "app", GITHUB_APP_PRIVATE_KEY: "key" }).detail,
    "operator-owned app (GitHub).",
  );
  // The relay is the DEFAULT on a self-hosted instance: with no variables at
  // all, credentials are provisioned automatically on first connect.
  assert.equal(
    forgeAccessFinding({ GIT_STATE_SECRET: "state-secret", GIT_TOKEN_ENCRYPTION_SECRET: "token-crypto-secret" }).detail,
    "managed forge relay (automatic): GitHub and GitLab connect from within the app; credentials are provisioned on first connect.",
  );
  assert.equal(
    forgeAccessFinding({ MINDDY_FORGE_RELAY: "0" }).detail,
    "disabled: forge relay opt-out (--no-forge-relay) and no operator-owned app.",
  );
  assert.equal(forgeAccessFinding({ MINDDY_FORGE_RELAY_URL: "https://forge-relay.minddy.app" }).detail, "forge relay configuration is incomplete; the automatic relay provisioning stays available unless the partial variables are removed.");
  assert.equal(forgeAccessFinding({ ...relay, GIT_STATE_SECRET: "" }).state, "fail");
  assert.equal(
    forgeAccessFinding({ ...relay, MINDDY_FORGE_RELAY_WEBHOOK_SECRET: "short" }).state,
    "fail",
  );
  assert.equal(
    forgeAccessFinding({ ...relay, MINDDY_FORGE_RELAY_WEBHOOK_SECRET: "x".repeat(32) }).detail,
    "managed forge relay (github, gitlab); no operator-owned app variables are read.",
  );
  // Both relay modes fail WITHOUT the instance-side secrets: connects would
  // 503 at use time even though the doctor's other checks stay green.
  const missingBoth = forgeAccessFinding({});
  assert.equal(missingBoth.state, "fail");
  assert.match(missingBoth.detail, /GIT_STATE_SECRET, GIT_TOKEN_ENCRYPTION_SECRET/);
  assert.match(forgeAccessFinding({ GIT_STATE_SECRET: "state-secret" }).detail, /GIT_TOKEN_ENCRYPTION_SECRET/);
});


test("resume skips only published ports belonging to running containers of the selected deployment", () => {
  const container = (project, running, bindings) => ({ Config: { Labels: { "com.docker.compose.project": project } }, State: { Running: running }, NetworkSettings: { Ports: bindings } });
  assert.deepEqual([...ownedPublishedPorts([
    container("minddy-full", true, { "80/tcp": [{ HostIp: "0.0.0.0", HostPort: "80" }], "443/tcp": null }),
    container("minddy-managed", true, { "443/tcp": [{ HostPort: "443" }] }),
    container("minddy-full", false, { "8000/tcp": [{ HostPort: "8000" }] }),
  ], "minddy-full")], [80]);
});

test("doctor treats an instance without Auth mail as supported (MIN-855)", () => {
  assert.equal(authEmailFinding({}, "managed").state, "pass");
  assert.match(authEmailFinding({ SMTP_HOST: "supabase-mail" }, "full").detail, /^off:/);
  assert.match(authEmailFinding({ SMTP_HOST: "smtp.example.test" }, "full").detail, /sends confirmation/);
  assert.equal(authEmailFinding({ MINDDY_AUTH_EMAIL: "1", SMTP_HOST: "supabase-mail" }, "full").state, "warn");
  assert.match(authEmailFinding({ MINDDY_AUTH_EMAIL: "1" }, "managed").detail, /sends confirmation/);
  assert.match(authEmailFinding({ MINDDY_AUTH_EMAIL: "0", SMTP_HOST: "smtp.example.test" }, "full").detail, /^off:/);
});

test("the doctor fails when TOTP is switched off, since administrators could not enroll (MIN-857)", () => {
  assert.equal(totpFinding({}).state, "pass");
  assert.equal(totpFinding({ GOTRUE_MFA_TOTP_ENROLL_ENABLED: "false" }).state, "fail");
  const fromCompose = totpFinding({}, ["services:\n  auth:\n    environment:\n      GOTRUE_MFA_TOTP_VERIFY_ENABLED: \"false\"\n"]);
  assert.equal(fromCompose.state, "fail");
  assert.match(fromCompose.detail, /GOTRUE_MFA_TOTP_VERIFY_ENABLED=false.*admin dashboard is unreachable/);
  assert.equal(totpFinding({}, ["GOTRUE_MFA_TOTP_ENROLL_ENABLED: \"true\""]).state, "pass");
});

test("the doctor reports a local owner marker that does not apply (MIN-857)", () => {
  assert.equal(localOwnerAdminFinding({}), null);
  assert.equal(localOwnerAdminFinding({ MINDDY_LOCAL_OWNER_ADMIN: "0" }), null);
  assert.equal(
    localOwnerAdminFinding({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_PUBLIC_APP_URL: "http://localhost:6463" }).state,
    "pass",
  );
  const server = localOwnerAdminFinding({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_PUBLIC_APP_URL: "https://minddy.example.com" });
  assert.equal(server.state, "warn");
  assert.match(server.detail, /ignored/);
  assert.equal(
    localOwnerAdminFinding({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "cloud", MINDDY_PUBLIC_APP_URL: "http://localhost:3000" }).state,
    "warn",
  );
});
