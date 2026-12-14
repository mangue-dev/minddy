/**
 * MIN-1142 — the secrets and the network of a local Supabase stack.
 *
 * `supabase start` signs its API keys with a JWT secret every copy of the
 * Supabase CLI shares, and publishes its ports on every network interface. A
 * local minddy therefore gets, on each installation:
 *
 * - its own JWT secret, the anon and service_role keys signed with it, and its
 *   own opaque `sb_publishable_…` / `sb_secret_…` keys. They live in the
 *   installation's `.env.local` under the `SUPABASE_AUTH_*` names the CLI reads
 *   from the environment, so the repository never holds them;
 * - a Docker network whose published ports bind to 127.0.0.1 by default,
 *   named by `SUPABASE_NETWORK_ID`, which the CLI also reads from that file;
 * - a `docker` wrapper (MIN-1162) that gives each published port that
 *   address explicitly, since Docker Desktop ignores the network's default;
 *   on Windows, a Docker API proxy does the same
 *   (`scripts/docker-loopback-proxy.mjs`, MIN-1174).
 *
 * The CLI offers no setting for the Postgres password (it stays `postgres`):
 * publishing on the loopback is what keeps the database off the local network.
 *
 * Pure functions only, shared by `scripts/bootstrap-supabase.mjs` and the
 * desktop app (`desktop/src/local-runtime.ts`), which fixes instances whose
 * clone predates this module.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** The CLI's public default JWT secret (`pkg/config/apikeys.go`), refused as an installation's own. */
export const CLI_DEFAULT_JWT_SECRET = "super-secret-jwt-token-with-at-least-32-characters-long";
/**
 * SHA-256 of the CLI's default `sb_publishable_…` and `sb_secret_…` keys, also
 * refused. Hashes rather than the keys, so secret scanners see no key here.
 */
const CLI_DEFAULT_OPAQUE_KEY_HASHES = new Set([
  "9705102db0d5f99ee08daa19a73e510d9877a2a9add9369da247cbbe6c2a0140",
  "c85debb55f2f204d868cc1552c42faa143b4c675f61363ab040dd50b5b5304cd",
]);

/** Whether `key` is one of the CLI's default opaque keys. */
export function isCliDefaultOpaqueKey(key) {
  return typeof key === "string" && CLI_DEFAULT_OPAQUE_KEY_HASHES.has(createHash("sha256").update(key).digest("hex"));
}

export const JWT_SECRET_KEY = "SUPABASE_AUTH_JWT_SECRET";
export const ANON_KEY = "SUPABASE_AUTH_ANON_KEY";
export const SERVICE_ROLE_KEY = "SUPABASE_AUTH_SERVICE_ROLE_KEY";
export const PUBLISHABLE_KEY = "SUPABASE_AUTH_PUBLISHABLE_KEY";
export const SECRET_KEY = "SUPABASE_AUTH_SECRET_KEY";
export const NETWORK_ID_KEY = "SUPABASE_NETWORK_ID";

/** What the CLI reads from the environment to configure the local stack. */
export const LOCAL_STACK_KEYS = [JWT_SECRET_KEY, ANON_KEY, SERVICE_ROLE_KEY, PUBLISHABLE_KEY, SECRET_KEY, NETWORK_ID_KEY];

/** The copies the application reads, kept equal to the stack's keys. */
export const APP_ANON_KEY = "MINDDY_PUBLIC_SUPABASE_ANON_KEY";
export const APP_SERVICE_ROLE_KEY = "SUPABASE_SERVICE_ROLE_KEY";

/** The Docker network of the local stack; its published ports bind to the loopback. */
export const LOCAL_NETWORK_ID = "minddy_local";
export const LOOPBACK_BINDING_OPTION = "com.docker.network.bridge.host_binding_ipv4";
export const LOOPBACK_ADDRESS = "127.0.0.1";

/** Ten years, like the keys the CLI signs: they never expire under a running instance. */
const KEY_LIFETIME_SECONDS = 10 * 365 * 24 * 60 * 60;

const base64url = (value) => Buffer.from(value).toString("base64url");

/** An HS256 key with the claims Supabase's own API keys carry. */
export function signLocalJwt(jwtSecret, role, now = Date.now()) {
  const issuedAt = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({ iss: "supabase", role, iat: issuedAt, exp: issuedAt + KEY_LIFETIME_SECONDS }),
  );
  const signature = createHmac("sha256", jwtSecret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}

/** Whether `token` is an HS256 JWT for `role`, signed with `jwtSecret`. */
export function localJwtMatches(token, jwtSecret, role) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (header.alg !== "HS256" || payload.role !== role) return false;
  } catch {
    return false;
  }
  const expected = createHmac("sha256", jwtSecret).update(`${parts[0]}.${parts[1]}`).digest();
  const actual = Buffer.from(parts[2], "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** A fresh set of stack secrets for one installation. */
export function generateLocalSupabaseSecrets({ random = randomBytes, now = Date.now() } = {}) {
  const jwtSecret = random(32).toString("hex");
  return {
    [JWT_SECRET_KEY]: jwtSecret,
    [ANON_KEY]: signLocalJwt(jwtSecret, "anon", now),
    [SERVICE_ROLE_KEY]: signLocalJwt(jwtSecret, "service_role", now),
    [PUBLISHABLE_KEY]: `sb_publishable_${random(24).toString("base64url")}`,
    [SECRET_KEY]: `sb_secret_${random(24).toString("base64url")}`,
  };
}

/**
 * Whether `env` already holds a complete set of the installation's own
 * secrets: a JWT secret that is not the CLI's, both keys signed with it, and
 * opaque keys that are not the CLI's.
 */
export function hasOwnLocalSecrets(env) {
  const secret = env[JWT_SECRET_KEY];
  if (!secret || secret.length < 32 || secret === CLI_DEFAULT_JWT_SECRET) return false;
  if (!localJwtMatches(env[ANON_KEY], secret, "anon")) return false;
  if (!localJwtMatches(env[SERVICE_ROLE_KEY], secret, "service_role")) return false;
  const publishable = env[PUBLISHABLE_KEY];
  const opaque = env[SECRET_KEY];
  return (
    typeof publishable === "string" &&
    publishable.startsWith("sb_publishable_") &&
    !isCliDefaultOpaqueKey(publishable) &&
    typeof opaque === "string" &&
    opaque.startsWith("sb_secret_") &&
    !isCliDefaultOpaqueKey(opaque)
  );
}

/** Reads `KEY=value` lines; quotes around a value are dropped. */
export function parseLocalEnv(text) {
  const values = {};
  for (const raw of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(raw);
    if (!match || raw.trim().startsWith("#")) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

/** Sets one `KEY=value` line, in place when the key is already there. */
export function setLocalEnvValue(text, key, value) {
  const line = `${key}=${value}`;
  const lines = text.length > 0 ? text.replace(/\n$/, "").split("\n") : [];
  const index = lines.findIndex((entry) => new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`).test(entry));
  if (index >= 0) lines[index] = line;
  else lines.push(line);
  return `${lines.join("\n")}\n`;
}

/**
 * Gives an installation's `.env.local` its own stack secrets and the loopback
 * network, keeping every other line. Secrets it already holds are kept; a
 * missing, partial or default set is replaced by a new one. The keys the
 * application reads are set to the stack's, which `supabase status` would
 * otherwise only add when absent.
 *
 * `rotated` is true when an installed instance (one whose application keys
 * were already written) gets new secrets: the sessions signed with the old
 * secret stop working, and a running stack must restart to use the new one.
 */
export function withLocalSupabaseSecrets(text, generate = generateLocalSupabaseSecrets) {
  const env = parseLocalEnv(text);
  const own = hasOwnLocalSecrets(env);
  const secrets = own
    ? Object.fromEntries([JWT_SECRET_KEY, ANON_KEY, SERVICE_ROLE_KEY, PUBLISHABLE_KEY, SECRET_KEY].map((key) => [key, env[key]]))
    : generate();
  let next = text;
  if (!own) {
    for (const [key, value] of Object.entries(secrets)) next = setLocalEnvValue(next, key, value);
  }
  // A network someone named on purpose is theirs; the bootstrap reports its ports.
  if (!env[NETWORK_ID_KEY]) next = setLocalEnvValue(next, NETWORK_ID_KEY, LOCAL_NETWORK_ID);
  if (env[APP_ANON_KEY] !== secrets[ANON_KEY]) next = setLocalEnvValue(next, APP_ANON_KEY, secrets[ANON_KEY]);
  if (env[APP_SERVICE_ROLE_KEY] !== secrets[SERVICE_ROLE_KEY]) {
    next = setLocalEnvValue(next, APP_SERVICE_ROLE_KEY, secrets[SERVICE_ROLE_KEY]);
  }
  const installed = Boolean(env[APP_ANON_KEY] || env[APP_SERVICE_ROLE_KEY]);
  return { text: next, rotated: !own && installed, secrets: { ...secrets, [NETWORK_ID_KEY]: parseLocalEnv(next)[NETWORK_ID_KEY] } };
}

/** `docker network create` arguments for the loopback network. */
export function loopbackNetworkCreateArgs(networkId = LOCAL_NETWORK_ID) {
  return ["network", "create", "--driver", "bridge", "--opt", `${LOOPBACK_BINDING_OPTION}=${LOOPBACK_ADDRESS}`, networkId];
}

/** Whether `docker network inspect`'s `.Options` bind published ports to the loopback. */
export function networkBindsLoopback(options) {
  return Boolean(options && typeof options === "object" && options[LOOPBACK_BINDING_OPTION] === LOOPBACK_ADDRESS);
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1", "localhost"]);

/**
 * The published addresses of a container that answer beyond this computer,
 * from `docker inspect`'s `.NetworkSettings.Ports`. An empty host address is
 * every interface.
 */
export function exposedBindings(ports) {
  if (!ports || typeof ports !== "object") return [];
  const exposed = [];
  for (const bindings of Object.values(ports)) {
    if (!Array.isArray(bindings)) continue;
    for (const binding of bindings) {
      const host = typeof binding?.HostIp === "string" ? binding.HostIp : "";
      if (!LOOPBACK_HOSTS.has(host)) exposed.push(`${host || "0.0.0.0"}:${binding?.HostPort ?? "?"}`);
    }
  }
  return exposed;
}

/**
 * MIN-1162 — Docker Desktop 4.102 (engine 29.10) ignores the loopback
 * network's default address: a port published without an address
 * (`-p 54321:8000`, the only form the Supabase CLI uses) answers on every
 * interface, IPv4 and IPv6. The CLI has no setting for that address, but it
 * creates each container by running the `docker` command it finds on PATH.
 *
 * This POSIX wrapper goes first on that PATH: `docker create` and
 * `docker run` get `127.0.0.1:` before each `-p` / `--publish` value that
 * names no address, then the real Docker command runs with the arguments
 * otherwise unchanged. Every other command passes through untouched.
 * `realDocker` is an absolute path, quoted for the shell here.
 */
export function loopbackDockerWrapper(realDocker) {
  const quoted = `'${String(realDocker).replaceAll("'", `'\\''`)}'`;
  return `#!/bin/sh
# Written by minddy's Supabase bootstrap (MIN-1162): publishes the local
# stack's ports on ${LOOPBACK_ADDRESS} only, then runs Docker's own command.
rewrite=
case "$1" in
  create|run) rewrite=1 ;;
  container) case "$2" in create|run) rewrite=1 ;; esac ;;
esac
if [ -n "$rewrite" ]; then
  publish=
  for argument do
    shift
    if [ -n "$publish" ]; then
      case "$argument" in
        *:*:*) ;;
        *[!0-9a-z:/-]*) ;;
        [0-9]*:[0-9]*) argument="${LOOPBACK_ADDRESS}:$argument" ;;
        [0-9]*) argument="${LOOPBACK_ADDRESS}::$argument" ;;
      esac
    fi
    case "$argument" in
      -p|--publish) publish=1 ;;
      *) publish= ;;
    esac
    set -- "$@" "$argument"
  done
fi
exec ${quoted} "$@"
`;
}

/** The marker a failure carries so the desktop app can name it in its catalog (`DesktopWelcome.<code>`). */
export function kitProblem(code) {
  return `[minddy:${code}]`;
}
