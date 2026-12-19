#!/usr/bin/env node
/** Read-only diagnostics for an installed reference self-hosted profile. */
import { lookup } from "node:dns/promises";
import { existsSync, readFileSync, statfsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

import { DEFAULT_ENV_FILE, fullMaintenanceApiUrl, fullBootstrapDatabaseUrl, parseEnvironment } from "./self-hosting-install.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = resolve(SCRIPT_DIR, "..");
const DEFAULT_DEPLOY_DIR = resolve(ROOT_DIR, "deploy/self-hosted");
/**
 * The optional capabilities of `lib/capabilities.ts` this doctor reports in
 * one line, each with the variables that switch it on (any of them, set and
 * not "0" or "false", or equal to `equals` when given). The forge, Auth mail and scheduler capabilities have
 * their own findings. `scripts/self-hosting-tools.test.mjs` checks every id
 * and variable against `lib/capabilities.ts`.
 */
export const OPTIONAL_INTEGRATIONS = [
  { capability: "managedAi", variables: ["MINDDY_MANAGED_AI"] },
  // Optional (MIN-860): without it each account adds its own AI provider key.
  // The file only holds OpenRouter; every provider, OpenRouter included, can
  // also be added in Administration → AI, which the file does not show (MIN-852).
  { capability: "instanceAi", variables: ["OPENROUTER_API_KEY"] },
  { capability: "managedBilling", variables: ["MINDDY_MANAGED_BILLING"] },
  { capability: "analytics", variables: ["POSTHOG_API_KEY", "MINDDY_PUBLIC_POSTHOG_KEY"] },
  { capability: "transactionalEmail", variables: ["EMAIL_PROVIDER"], equals: "resend" },
  { capability: "webPush", variables: ["VAPID_PRIVATE_KEY"] },
  { capability: "apns", variables: ["APNS_PRIVATE_KEY"] },
  { capability: "wns", variables: ["WNS_CLIENT_SECRET"] },
];

/**
 * The variables an administrator may override from Administration →
 * Variables (MIN-847, MIN-1185), copied from the allowlist of `lib/instance-variables.ts`
 * (the same test keeps both lists equal). When the environment file sets
 * `MINDDY_CONFIG_OVERRIDES=1`, the database may hold a value the file lacks,
 * so the doctor cannot conclude from the file alone that one is missing.
 */
export const OVERRIDABLE_VARIABLES = [
  "ADMIN_EMAILS",
  "MINDDY_AUTH_EMAIL",
  "EMAIL_PROVIDER",
  "RESEND_API_KEY",
  "INVITATION_EMAIL_FROM",
  "FEEDBACK_EMAIL_FROM",
  "PRODUCT_EMAIL_FROM",
  "GITHUB_APP_ID",
  "GITHUB_APP_SLUG",
  "GITHUB_APP_CLIENT_ID",
  "GITHUB_APP_CLIENT_SECRET",
  "GITHUB_APP_PRIVATE_KEY",
  "GITHUB_WEBHOOK_SECRET",
  "GITLAB_OAUTH_CLIENT_ID",
  "GITLAB_OAUTH_CLIENT_SECRET",
  "GITLAB_WEBHOOK_SECRET",
  "MINDDY_FORGE_RELAY",
  "POSTHOG_API_KEY",
  "POSTHOG_HOST",
  "MINDDY_PUBLIC_POSTHOG_KEY",
  "MINDDY_PUBLIC_POSTHOG_HOST",
  "MINDDY_PUBLIC_SITE_NAME",
  "MINDDY_PUBLIC_CONTACT_EMAIL",
  "MINDDY_RECOMMENDED_MODELS_URL",
  "MINDDY_PUBLISH_MODEL_CONFIG",
];

// The instance AI's providers live in the database whatever the overrides switch says (MIN-852).
const INSTANCE_AI_NOTE = "The instance AI's providers can also be added in Administration → AI, so check there.";
// Without a VAPID pair in the file, the instance creates its own (MIN-856).
const WEB_PUSH_NOTE = "Without VAPID keys in this file, the instance creates its own for Web Push over HTTPS; check the Push notifications section of the Instance tab in Administration.";
const OVERRIDES_NOTE = "Instance overrides are enabled (MINDDY_CONFIG_OVERRIDES=1): values set in Administration → Variables win over this file, so check the actual state there.";

export function overridesEnabled(values) {
  return values.MINDDY_CONFIG_OVERRIDES?.trim() === "1";
}

function overridable(keys) {
  return keys.some((key) => OVERRIDABLE_VARIABLES.includes(key));
}

export function parseArgs(argv) {
  const options = { deployDir: DEFAULT_DEPLOY_DIR, envFile: DEFAULT_ENV_FILE, mode: "managed", network: true };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      const next = argv[++index];
      if (!next || next.startsWith("--")) throw new Error(`${arg} expects a value.`);
      return next;
    };
    if (arg === "--") continue;
    if (arg === "--env-file") options.envFile = resolve(value());
    else if (arg === "--deploy-dir") options.deployDir = resolve(value());
    else if (arg === "--mode") options.mode = value();
    else if (arg === "--supabase-compose") options.supabaseCompose = resolve(value());
    else if (arg === "--db-url") options.dbUrl = value();
    else if (arg === "--skip-network") options.network = false;
    else if (arg === "--maintenance") options.maintenance = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--compose-ps") options.composePs = resolve(value());
    else if (arg === "--docker-root") options.dockerRoot = value();
    else if (arg === "--docker-root-available") options.dockerRootAvailable = Number(value());
    else if (arg === "--help" || arg === "-h") options.help = true;
    else throw new Error(`unknown option: ${arg}. See --help.`);
  }
  if (!['managed', 'full'].includes(options.mode)) throw new Error("--mode must be managed or full.");
  return options;
}

export function help() {
  return `Usage: pnpm self-host:doctor -- [options]

This command is read-only and never prints environment values or secrets.

Options:
  --env-file <path>          Protected deployment environment file
                             (default: /etc/minddy/minddy.env).
  --mode managed|full        Reference Compose profile (default: managed).
  --supabase-compose <path>  Upstream Compose file required for full mode.
  --db-url <postgres-url>    Enables read-only migration and Storage checks.
  --skip-network             Skip DNS, TLS, and public health checks.
  --maintenance              Require the scheduler to remain stopped during checks.
  --json                     Emit a machine-readable redacted report.
  --compose-ps <file>        Read \`docker compose ps --format json\` output from a file
                             instead of running Docker (the ops image has no Docker).
  --docker-root <path> --docker-root-available <bytes>
                             Docker data root and its free space, measured on the host.
  -h, --help                 Show this help.`;
}

export function redact(text) {
  return String(text)
    .replace(/(postgres(?:ql)?:\/\/[^:\s/]+:)[^@\s]+@/gi, "$1[redacted]@")
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1[redacted]");
}

export function configFindings(values) {
  const required = [
    "MINDDY_HOST",
    "MINDDY_PUBLIC_APP_URL",
    "MINDDY_PUBLIC_SUPABASE_URL",
    "MINDDY_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "ADMIN_EMAILS",
    "CRON_SECRET",
  ];
  return required.filter((key) => !values[key] || values[key].startsWith("replace-with"));
}

function switchedOn(value) {
  const trimmed = value?.trim();
  return Boolean(trimmed) && trimmed !== "0" && trimmed.toLowerCase() !== "false";
}

export function disabledCapabilities(values) {
  return OPTIONAL_INTEGRATIONS
    .filter((integration) => !integration.variables.some((name) =>
      integration.equals ? values[name]?.trim() === integration.equals : switchedOn(values[name])))
    .map((integration) => integration.capability);
}

/**
 * The required values the file lacks. With instance overrides on, a missing
 * overridable value (ADMIN_EMAILS) may live in the database: it is reported
 * as a warning to check in Administration → Variables, not as a failure.
 */
export function configurationFinding(values) {
  const missing = configFindings(values);
  if (missing.length === 0) return { name: "Configuration", state: "pass", detail: "required self-hosted configuration is present (values redacted)." };
  const fileOnly = overridesEnabled(values) ? missing.filter((key) => !overridable([key])) : missing;
  const maybeOverridden = missing.filter((key) => !fileOnly.includes(key));
  if (fileOnly.length > 0) return { name: "Configuration", state: "fail", detail: `missing or placeholder values: ${missing.join(", ")}.` };
  return { name: "Configuration", state: "warn", detail: `not in the environment file: ${maybeOverridden.join(", ")}. ${OVERRIDES_NOTE}` };
}

export function optionalCapabilitiesFinding(values) {
  const disabled = disabledCapabilities(values);
  if (disabled.length === 0) return { name: "Optional capabilities", state: "pass", detail: "every optional capability is configured." };
  const overriddenAway = overridesEnabled(values) && OPTIONAL_INTEGRATIONS.some(
    (integration) => disabled.includes(integration.capability) && overridable(integration.variables),
  );
  const aiNote = (disabled.includes("instanceAi") ? ` ${INSTANCE_AI_NOTE}` : "") +
    (disabled.includes("webPush") ? ` ${WEB_PUSH_NOTE}` : "");
  return {
    name: "Optional capabilities",
    state: "pass",
    detail: `not configured in the environment file: ${disabled.join(", ")}.${aiNote}${overriddenAway ? ` ${OVERRIDES_NOTE}` : ""}`,
  };
}

/** Appends the overrides note to a finding whose variables an administrator may set. */
export function withOverridesNote(finding, values, keys) {
  if (!overridesEnabled(values) || !overridable(keys) || (finding.state === "pass" && !/^(off|disabled)/.test(finding.detail))) return finding;
  return { ...finding, detail: `${finding.detail} ${OVERRIDES_NOTE}` };
}

/**
 * Whether Supabase Auth sends mail, as minddy resolves it (MIN-855, mirrors
 * `resolveAuthEmail` in lib/capabilities.ts). An instance without Auth mail is
 * a supported mode: sign-up needs no confirmation and password resets go
 * through an administrator. Only a contradiction is a warning: Auth mail
 * declared on while the full profile still points at the upstream placeholder.
 */
export function authEmailFinding(values, mode) {
  const explicit = values.MINDDY_AUTH_EMAIL?.trim();
  const smtpHost = values.SMTP_HOST?.trim();
  const realSmtp = Boolean(smtpHost) && smtpHost !== "supabase-mail";
  const enabled = explicit === "1" || (explicit !== "0" && (values.MINDDY_EDITION?.trim() === "cloud" || realSmtp));
  if (enabled && mode === "full" && !realSmtp) {
    return { name: "Auth email", state: "warn", detail: "MINDDY_AUTH_EMAIL=1 but SMTP_HOST is unset or the upstream placeholder: confirmation and reset emails cannot leave. Set provider SMTP, or MINDDY_AUTH_EMAIL=0 to run without Auth mail." };
  }
  return enabled
    ? { name: "Auth email", state: "pass", detail: "Supabase Auth sends confirmation and password reset emails; test both deliveries after changing SMTP." }
    : { name: "Auth email", state: "pass", detail: "off: accounts are created without email confirmation, and administrators create password reset links from the admin dashboard." };
}

/**
 * How this installation reaches github.com/gitlab.com: the managed forge
 * relay, an operator-owned app, or nothing. The operator-owned app takes
 * precedence for new connections when both are configured (existing
 * connections keep the channel they were established through), mirroring
 * `lib/capabilities.ts`. The relay is the DEFAULT: with no operator-owned
 * app and no explicit opt-out (`--no-forge-relay` → MINDDY_FORGE_RELAY=0),
 * the instance provisions its relay identity automatically on first connect.
 *
 * Both relay modes (pinned variables or automatic provisioning) store
 * relayed tokens encrypted at rest and sign git states with instance-side
 * secrets: without them every connect fails at use time, exactly like the
 * `incomplete` state of the capability catalog.
 */
export function forgeAccessFinding(values) {
  const relayConfigured = Boolean(
    values.MINDDY_FORGE_RELAY_URL?.trim() &&
      values.MINDDY_FORGE_RELAY_INSTANCE_ID?.trim() &&
      values.MINDDY_FORGE_RELAY_SECRET?.trim(),
  );
  const githubLocal = Boolean(values.GITHUB_APP_ID?.trim() && values.GITHUB_APP_SLUG?.trim() && values.GITHUB_APP_PRIVATE_KEY?.trim());
  const gitlabLocal = Boolean(values.GITLAB_OAUTH_CLIENT_ID?.trim() && values.GITLAB_OAUTH_CLIENT_SECRET?.trim());
  if (githubLocal || gitlabLocal) {
    return {
      name: "Forge access",
      state: "pass",
      detail: `operator-owned app (${[githubLocal && "GitHub", gitlabLocal && "GitLab"].filter(Boolean).join(", ")}).`,
    };
  }
  if (values.MINDDY_FORGE_RELAY?.trim() === "0") {
    return {
      name: "Forge access",
      state: "pass",
      detail: "disabled: forge relay opt-out (--no-forge-relay) and no operator-owned app.",
    };
  }
  const missingState = !values.GIT_STATE_SECRET?.trim();
  const missingTokenCrypto = !(
    values.GIT_TOKEN_ENCRYPTION_SECRET?.trim() ||
    values.GITLAB_TOKEN_ENCRYPTION_SECRET?.trim()
  );
  const missingSecrets = [
    ...(missingState ? ["GIT_STATE_SECRET"] : []),
    ...(missingTokenCrypto ? ["GIT_TOKEN_ENCRYPTION_SECRET"] : []),
  ];
  if (relayConfigured) {
    const webhookSecret = values.MINDDY_FORGE_RELAY_WEBHOOK_SECRET?.trim() ?? "";
    const missingWebhookSecret = !webhookSecret || webhookSecret.length < 32;
    if (missingWebhookSecret || missingSecrets.length > 0) {
      const missing = [
        ...missingSecrets,
        ...(missingWebhookSecret ? ["MINDDY_FORGE_RELAY_WEBHOOK_SECRET (32+ characters)"] : []),
      ];
      return {
        name: "Forge access",
        state: "fail",
        detail: `managed forge relay is configured but missing: ${missing.join(", ")}.`,
      };
    }
    return {
      name: "Forge access",
      state: "pass",
      detail: "managed forge relay (github, gitlab); no operator-owned app variables are read.",
    };
  }
  const partial = values.MINDDY_FORGE_RELAY_URL?.trim() || values.MINDDY_FORGE_RELAY_INSTANCE_ID?.trim() || values.MINDDY_FORGE_RELAY_SECRET?.trim();
  if (partial) {
    return {
      name: "Forge access",
      state: "pass",
      detail: "forge relay configuration is incomplete; the automatic relay provisioning stays available unless the partial variables are removed.",
    };
  }
  if (missingSecrets.length > 0) {
    return {
      name: "Forge access",
      state: "fail",
      detail: `managed forge relay (automatic) is the default channel but missing: ${missingSecrets.join(", ")}.`,
    };
  }
  return {
    name: "Forge access",
    state: "pass",
    detail: "managed forge relay (automatic): GitHub and GitLab connect from within the app; credentials are provisioned on first connect.",
  };
}

const TOTP_SWITCHES = ["GOTRUE_MFA_TOTP_ENROLL_ENABLED", "GOTRUE_MFA_TOTP_VERIFY_ENABLED"];

/**
 * MIN-857 — administrators need a verified TOTP factor, so an Auth service
 * that refuses TOTP leaves the admin dashboard unreachable. GoTrue allows
 * TOTP unless told otherwise: the finding fails when the environment file or
 * a Compose file of the profile switches it off.
 */
export function totpFinding(values, composeTexts = []) {
  const disabled = TOTP_SWITCHES.filter(
    (key) =>
      values[key]?.trim().toLowerCase() === "false" ||
      composeTexts.some((text) => new RegExp(`\\b${key}\\s*[:=]\\s*["']?false\\b`, "i").test(text)),
  );
  if (disabled.length > 0) {
    return { name: "Two-factor authentication", state: "fail", detail: `TOTP is disabled (${disabled.join(", ")}=false): administrators cannot enroll a factor, so the admin dashboard is unreachable. Remove the setting and restart the auth service.` };
  }
  return { name: "Two-factor authentication", state: "pass", detail: "TOTP is not disabled; administrators turn it on in their security settings before they open the admin dashboard." };
}

function isLoopbackOrigin(value) {
  try {
    const url = new URL(String(value ?? "").trim());
    const host = url.hostname.toLowerCase();
    return (url.protocol === "http:" || url.protocol === "https:") &&
      (host === "localhost" || host === "[::1]" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host));
  } catch {
    return false;
  }
}

/**
 * `MINDDY_LOCAL_OWNER_ADMIN` lets administrators skip the second factor only
 * on the desktop app's own local instance (`lib/local-owner-admin.ts`).
 * Anywhere else the app ignores it; the doctor says so, since it was most
 * likely copied from a local `.env.local`. Null when the marker is absent.
 */
export function localOwnerAdminFinding(values) {
  const marker = values.MINDDY_LOCAL_OWNER_ADMIN?.trim();
  if (!marker || marker === "0") return null;
  const edition = values.MINDDY_EDITION?.trim();
  const applies = marker === "1" && (!edition || edition === "self-hosted") && isLoopbackOrigin(values.MINDDY_PUBLIC_APP_URL);
  return applies
    ? { name: "Local owner admin access", state: "pass", detail: "administrators of this local instance open the admin dashboard without a second factor." }
    : { name: "Local owner admin access", state: "warn", detail: "MINDDY_LOCAL_OWNER_ADMIN is ignored: it applies only to the desktop app's local instance on a loopback address. Remove it; administrators need two-factor authentication here." };
}

function composeTexts(options) {
  try {
    return composeFiles(options).filter((file) => existsSync(file)).map((file) => readFileSync(file, "utf8"));
  } catch {
    return [];
  }
}

function composeFiles(options) {
  const overlay = resolve(options.deployDir, `compose.${options.mode}.yml`);
  if (options.mode === "managed") return [overlay];
  if (!options.supabaseCompose) throw new Error("full mode requires --supabase-compose pointing to the pinned upstream Compose file.");
  return [options.supabaseCompose, overlay];
}

function run(command, args, env = {}) {
  const result = spawnSync(command, args, { cwd: ROOT_DIR, encoding: "utf8", env: { ...process.env, ...env } });
  if (result.error) return { ok: false, detail: result.error.code === "ENOENT" ? `${command} is not installed.` : result.error.message };
  return { ok: result.status === 0, detail: redact((result.stderr || result.stdout).trim()), stdout: result.stdout };
}

function composeStatus(options) {
  let result;
  if (options.composePs) {
    result = { ok: true, stdout: readFileSync(options.composePs, "utf8") };
  } else {
    let files;
    try {
      files = composeFiles(options);
    } catch (error) {
      return { ok: false, detail: error instanceof Error ? error.message : String(error) };
    }
    result = run("docker", ["compose", "--env-file", options.envFile, ...files.flatMap((file) => ["-f", file]), "ps", "--format", "json"]);
  }
  if (!result.ok) return result;
  try {
    const output = result.stdout.trim();
    let parsed = output ? JSON.parse(output) : [];
    if (!Array.isArray(parsed)) parsed = [parsed];
    const records = parsed;
    const unhealthy = records.filter((record) => /unhealthy|exited|dead/i.test(`${record.Health ?? ""} ${record.State ?? ""}`));
    return { ok: records.length > 0 && unhealthy.length === 0, detail: records.length === 0 ? "no Compose services are running." : unhealthy.length ? `${unhealthy.map((record) => record.Service ?? record.Name).join(", ")} is not healthy.` : `${records.length} services are running.`, records };
  } catch {
    try {
      const records = result.stdout.trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
      const unhealthy = records.filter((record) => /unhealthy|exited|dead/i.test(`${record.Health ?? ""} ${record.State ?? ""}`));
      return { ok: records.length > 0 && unhealthy.length === 0, detail: records.length === 0 ? "no Compose services are running." : unhealthy.length ? `${unhealthy.map((record) => record.Service ?? record.Name).join(", ")} is not healthy.` : `${records.length} services are running.`, records };
    } catch {
      return { ok: false, detail: "Docker Compose returned an unreadable status." };
    }
  }
}

async function networkFindings(values) {
  const findings = [];
  const hostname = values.MINDDY_HOST;
  const appUrl = values.MINDDY_PUBLIC_APP_URL;
  const privateHttp = appUrl?.startsWith("http://");
  if (!hostname || hostname === "localhost") {
    findings.push({ name: "Network address", state: "warn", detail: "public DNS/TLS check skipped for localhost." });
  } else if (privateHttp) {
    findings.push({ name: "Network address", state: "warn", detail: "private HTTP mode is enabled; keep the server behind the LAN firewall and do not forward its ports." });
  } else {
    try {
      const addresses = await lookup(hostname, { all: true });
      findings.push({ name: "DNS", state: "pass", detail: `${addresses.length} DNS record(s) resolve.` });
    } catch (error) {
      findings.push({ name: "DNS", state: "fail", detail: redact(error instanceof Error ? error.message : error) });
    }
  }
  try {
    const response = await fetch(`${appUrl.replace(/\/$/, "")}/api/health`, { signal: AbortSignal.timeout(10_000) });
    findings.push({ name: privateHttp ? "Application health" : "TLS and application health", state: response.ok ? "pass" : "fail", detail: response.ok ? `Health endpoint returned ${response.status}.` : `health endpoint returned ${response.status}.` });
  } catch (error) {
    findings.push({ name: "TLS and application health", state: "fail", detail: redact(error instanceof Error ? error.message : error) });
  }
  return findings;
}

export function compatibilityFinding(values) {
  const path = resolve(ROOT_DIR, "deploy/self-hosted/compatibility.json");
  const compatibility = JSON.parse(readFileSync(path, "utf8"));
  const entry = compatibility.entries.find((candidate) => candidate.minddyRelease === values.MINDDY_RELEASE);
  if (!entry) return { name: "Version compatibility", state: "fail", detail: "MINDDY_RELEASE has no compatibility entry." };
  const image = values.MINDDY_IMAGE;
  const immutableReleaseImage = /^ghcr\.io\/mangue-dev\/minddy@sha256:[a-f0-9]{64}$/.test(image ?? "");
  if (entry.referenceCompose.minddyImage !== image && !immutableReleaseImage) {
    return { name: "Version compatibility", state: "fail", detail: "MINDDY_IMAGE does not match the selected release compatibility row or a verified immutable minddy digest." };
  }
  return {
    name: "Version compatibility",
    state: "pass",
    detail: immutableReleaseImage
      ? `release ${values.MINDDY_RELEASE} uses an immutable image digest; verify its release-manifest.json before deployment.`
      : `release ${values.MINDDY_RELEASE} matches its compatibility row.`,
  };
}

const LOW_DISK_GIB = 5;

/**
 * Free space where the instance grows: the Docker data root holds the
 * database, Storage and image volumes, and is often on another filesystem
 * than the deployment directory. `measure` returns the available bytes.
 */
export function diskFindings(deployDir, dockerRoot, measure = availableBytes, dockerRootAvailable) {
  const measured = (name, label, directory, measureWith = measure) => {
    try {
      const gib = measureWith(directory) / 1024 ** 3;
      return { name, state: gib < LOW_DISK_GIB ? "warn" : "pass", detail: `${gib.toFixed(1)} GiB available on ${label}.` };
    } catch (error) {
      const absent = error?.code === "ENOENT";
      return { name, state: "warn", detail: absent ? `${directory} is not on this host (Docker Desktop keeps it in its virtual machine); check free space there.` : redact(error instanceof Error ? error.message : error) };
    }
  };
  return [
    measured("Disk space", "the deployment filesystem", deployDir),
    dockerRoot
      ? measured("Docker disk space", `the Docker data root (${dockerRoot}), where the database and Storage volumes grow`, dockerRoot,
        Number.isFinite(dockerRootAvailable) ? () => dockerRootAvailable : measure)
      : { name: "Docker disk space", state: "warn", detail: "Docker did not report its data root (docker info); check free space where its volumes live." },
  ];
}

function availableBytes(directory) {
  const stats = statfsSync(directory);
  return Number(stats.bavail) * Number(stats.bsize);
}

function dockerRootDir() {
  const result = run("docker", ["info", "--format", "{{.DockerRootDir}}"]);
  const root = result.ok ? result.stdout.trim() : "";
  return root.startsWith("/") ? root : null;
}

function verificationFinding(options, values) {
  if (!options.dbUrl) return { name: "Database, Storage, and migrations", state: "warn", detail: "not checked; rerun with --db-url to verify PostgreSQL, migration state, and Storage." };
  const result = run(process.execPath, [resolve(SCRIPT_DIR, "verify-supabase-bootstrap.mjs"), "--from-bootstrap-env"], {
    MDY_BOOTSTRAP_DB_URL: options.dbUrl,
    MDY_BOOTSTRAP_SUPABASE_URL: options.mode === "full" ? fullMaintenanceApiUrl(values) : values.MINDDY_PUBLIC_SUPABASE_URL,
    MDY_BOOTSTRAP_SERVICE_ROLE_KEY: values.SUPABASE_SERVICE_ROLE_KEY,
  });
  return { name: "Database, Storage, and migrations", state: result.ok ? "pass" : "fail", detail: result.ok ? "PostgreSQL, migration invariants, and Storage buckets verified." : result.detail || "verification failed." };
}

export function schedulerFinding(records = [], maintenance = false) {
  const running = records.some((record) => /scheduler/.test(record.Service ?? record.Name ?? ""));
  if (maintenance) return { name: "Scheduler", state: running ? "fail" : "pass", detail: running ? "stop the routine scheduler before maintenance checks." : "routine scheduler is intentionally stopped for maintenance." };
  return { name: "Scheduler", state: running ? "pass" : "fail", detail: running ? "routine scheduler container is running." : "routine scheduler container is missing." };
}

export async function diagnose(options) {
  const findings = [];
  if (!existsSync(options.envFile)) return [{ name: "Configuration", state: "fail", detail: "environment file is missing." }];
  const values = parseEnvironment(readFileSync(options.envFile, "utf8"));
  // Inside the ops image, the URL reaches PostgreSQL through the maintenance network.
  options.dbUrl ??= process.env.MINDDY_DB_URL;
  if (options.mode === "full" && !options.dbUrl && values.POSTGRES_PASSWORD) {
    options = { ...options, dbUrl: fullBootstrapDatabaseUrl(values) };
  }
  findings.push(configurationFinding(values));
  findings.push(compatibilityFinding(values));
  findings.push(withOverridesNote(authEmailFinding(values, options.mode), values, ["MINDDY_AUTH_EMAIL"]));
  findings.push(totpFinding(values, composeTexts(options)));
  const localOwner = localOwnerAdminFinding(values);
  if (localOwner) findings.push(localOwner);
  const status = composeStatus(options);
  findings.push({ name: "Container health", state: status.ok ? "pass" : "fail", detail: status.detail });
  findings.push(verificationFinding(options, values));
  findings.push(schedulerFinding(status.records, options.maintenance));
  findings.push(...diskFindings(options.deployDir, options.dockerRoot ?? dockerRootDir(), availableBytes, options.dockerRootAvailable));
  const forge = forgeAccessFinding(values);
  // Only an absent app can come from the database: the instance secrets a
  // failing finding names are never overridable.
  findings.push(forge.state === "pass" ? withOverridesNote(forge, values, ["GITHUB_APP_ID", "GITLAB_OAUTH_CLIENT_ID", "MINDDY_FORGE_RELAY"]) : forge);
  findings.push(optionalCapabilitiesFinding(values));
  if (options.network) findings.push(...await networkFindings(values));
  return findings;
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) return console.log(help());
  const findings = await diagnose(options);
  if (options.json) console.log(JSON.stringify({ findings }, null, 2));
  else for (const finding of findings) console.log(`${finding.state === "pass" ? "✓" : finding.state === "warn" ? "!" : "✗"} ${finding.name}: ${finding.detail}`);
  if (findings.some((finding) => finding.state === "fail")) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`Self-hosted diagnosis failed: ${redact(error instanceof Error ? error.message : error)}`);
    process.exitCode = 1;
  });
}
