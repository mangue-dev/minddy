/**
 * The instance the desktop app runs on this computer (MIN-1147), without
 * Electron.
 *
 * An instance is a folder of the app's own (`userData/instances/<id>/`) and
 * the Docker resources named after its `projectId`:
 *
 * - the Supabase CLI stack (`supabase_db_<projectId>` and its siblings), whose
 *   volumes hold the data and are never recreated;
 * - the minddy server, the release's OCI image pinned by digest, in the
 *   container `minddy_app_<projectId>`;
 * - the scheduler (MIN-865), in `minddy_scheduler_<projectId>`.
 *
 * The folder holds what the app needs to start them: `instance.json` (this
 * file's `LocalInstanceState`), `.env.local`, the Supabase configuration
 * rendered for this instance's ports, logs and backups. The code that runs
 * against it (the bootstrap scripts) ships inside the app and never lives in
 * the folder.
 *
 * Everything here is pure so it can be tested; `desktop/src/local-instance-store.ts`
 * and `desktop/src/local-backend.ts` run it.
 */

import { parseEnvFile } from "./local-account";
import { withEnvValue } from "./local-installer";
import { tomlValue, withProjectId, withTomlValue } from "../../scripts/supabase-config-toml.mjs";

/** The app port the window's local policy is tied to (`LOCAL_INSTANCE_ORIGIN`). */
export const LOCAL_APP_PORT = 6463;
/** The port the server listens on inside its container. */
export const CONTAINER_APP_PORT = 3000;

export interface LocalInstancePorts {
  /**
   * minddy, on the loopback. Fixed: the window's local policy is tied to it. A
   * second instance beside this one runs from a clone (`pnpm self-host:local --
   * --instance <name>`, MIN-858), on ports that stay out of the app's first blocks.
   */
  app: number;
  /** The Supabase API gateway (`[api] port`). */
  api: number;
  /** PostgreSQL (`[db] port`). */
  db: number;
  /** The CLI's shadow database, used by `db diff` only (`[db] shadow_port`). */
  shadow: number;
}

/** The ports of every instance installed before MIN-1147: `supabase/config.toml`'s own. */
export const DEFAULT_PORTS: LocalInstancePorts = { app: LOCAL_APP_PORT, api: 54321, db: 54322, shadow: 54320 };

export interface LocalInstanceState {
  format: 1;
  /** The folder name under `userData/instances/`. */
  id: string;
  /** The Supabase CLI project: it names the containers and, above all, the volumes. */
  projectId: string;
  ports: LocalInstancePorts;
  /** The PostgreSQL major the data was written with; never changed by an update. */
  postgresMajor: number;
  /** The release that last started healthy, null before the first start. */
  release: string | null;
  /** The server image that last started healthy. */
  image: string | null;
  /** The image before `image`, what a failed update rolls back to. */
  previousImage: string | null;
  /** The release the person chose to leave out (MIN-1368); the next one is asked about. */
  skippedRelease?: string;
  createdAt: string;
  /** The folder of an instance installed before MIN-1147 (a Git clone), when adopted from one. */
  legacyRoot?: string;
  /** Whether the app installed Docker itself: only then may an uninstall offer to remove it. */
  dockerInstalledByApp?: boolean;
}

/** The project of the instances installed by cloning: their volumes carry this name. */
export const LEGACY_PROJECT_ID = "minddy";

/**
 * A project id of the app's own: the Supabase stack of a person developing
 * minddy is called `minddy` too, and must never be the one the app stops,
 * migrates or deletes.
 */
export function newProjectId(randomHex: string): string {
  if (!/^[0-9a-f]{6,}$/.test(randomHex)) throw new Error("newProjectId needs at least six hexadecimal characters.");
  return `minddy_desktop_${randomHex.slice(0, 8)}`;
}

/** A project id the CLI and Docker accept, and that cannot leave a command line. */
export function validProjectId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z][a-z0-9_-]{1,62}$/.test(value);
}

function validPort(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1024 && value <= 65535;
}

/** Reads `instance.json`, or null when it is missing a field the app relies on. */
export function parseInstanceState(raw: unknown): LocalInstanceState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Partial<LocalInstanceState> & { ports?: Partial<LocalInstancePorts> };
  if (value.format !== 1 || typeof value.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(value.id)) return null;
  if (!validProjectId(value.projectId)) return null;
  const ports = value.ports;
  if (!ports || !validPort(ports.app) || !validPort(ports.api) || !validPort(ports.db) || !validPort(ports.shadow)) return null;
  if (typeof value.postgresMajor !== "number" || !Number.isInteger(value.postgresMajor)) return null;
  const text = (field: unknown) => (typeof field === "string" && field.length > 0 ? field : null);
  return {
    format: 1,
    id: value.id,
    projectId: value.projectId,
    ports: { app: ports.app, api: ports.api, db: ports.db, shadow: ports.shadow },
    postgresMajor: value.postgresMajor,
    release: text(value.release),
    image: text(value.image),
    previousImage: text(value.previousImage),
    ...(text(value.skippedRelease) ? { skippedRelease: value.skippedRelease } : {}),
    createdAt: text(value.createdAt) ?? new Date(0).toISOString(),
    ...(text(value.legacyRoot) ? { legacyRoot: value.legacyRoot } : {}),
    ...(value.dockerInstalledByApp === true ? { dockerInstalledByApp: true } : {}),
  };
}

/**
 * The Supabase ports of the `index`-th block: 54320-54322 first, then every
 * hundred above. The app tries them in order and keeps the first free block.
 */
export function supabasePortBlock(index: number): Omit<LocalInstancePorts, "app"> {
  const base = DEFAULT_PORTS.shadow + index * 100;
  return { shadow: base, api: base + 1, db: base + 2 };
}

/** How many blocks the app tries before it gives up (54320 to 59220). */
export const PORT_BLOCKS = 50;

/**
 * The first block whose three ports are all free. `isFree` probes one port on
 * the loopback; the app port is the window's and is checked on its own.
 */
export async function chooseSupabasePorts(
  isFree: (port: number) => Promise<boolean>,
): Promise<Omit<LocalInstancePorts, "app"> | null> {
  for (let index = 0; index < PORT_BLOCKS; index += 1) {
    const block = supabasePortBlock(index);
    let free = true;
    for (const port of [block.api, block.db, block.shadow]) {
      if (!(await isFree(port))) {
        free = false;
        break;
      }
    }
    if (free) return block;
  }
  return null;
}

/** The PostgreSQL major a `config.toml` asks for (`[db] major_version`). */
export function configPostgresMajor(configText: string): number | null {
  const value = tomlValue(configText, "db", "major_version");
  return value && /^\d+$/.test(value) ? Number(value) : null;
}

/** The project id a `config.toml` declares (the top-level `project_id`). */
export function configProjectId(configText: string): string | null {
  return /^\s*project_id\s*=\s*"([^"]+)"/m.exec(configText)?.[1] ?? null;
}

/** The ports a `config.toml` declares, the CLI's defaults where it is silent. */
export function configPorts(configText: string): Omit<LocalInstancePorts, "app"> {
  const read = (section: string, key: string, fallback: number) => {
    const value = tomlValue(configText, section, key);
    return value && /^\d+$/.test(value) ? Number(value) : fallback;
  };
  return {
    api: read("api", "port", DEFAULT_PORTS.api),
    db: read("db", "port", DEFAULT_PORTS.db),
    shadow: read("db", "shadow_port", DEFAULT_PORTS.shadow),
  };
}

/**
 * The release's `supabase/config.toml`, rendered for one instance: its
 * project (hence its volumes), its ports, and the PostgreSQL major its data
 * was written with. A release that moves to a newer major does not move an
 * existing instance: that takes a dump and a restore the person agrees to.
 *
 * Sign-ups are closed (MIN-1163): the instance has one account, which the app
 * creates through Auth's admin API, and that API ignores the setting. The
 * repository's own configuration keeps them open for development.
 */
export function renderSupabaseConfig(template: string, state: LocalInstanceState): string {
  let text = withProjectId(template, state.projectId);
  text = withTomlValue(text, "api", "port", String(state.ports.api));
  text = withTomlValue(text, "db", "port", String(state.ports.db));
  text = withTomlValue(text, "db", "shadow_port", String(state.ports.shadow));
  text = withTomlValue(text, "db", "major_version", String(state.postgresMajor));
  text = withTomlValue(text, "auth", "enable_signup", "false");
  return text;
}

// ---------------------------------------------------------------------------
// Containers
// ---------------------------------------------------------------------------

/** Every container the app creates carries it, so it never touches anybody else's. */
export const INSTANCE_LABEL = "app.minddy.desktop.instance";
export const ROLE_LABEL = "app.minddy.desktop.role";
export const RELEASE_LABEL = "app.minddy.desktop.release";

export type ContainerRole = "app" | "scheduler";

export function containerName(state: Pick<LocalInstanceState, "projectId">, role: ContainerRole): string {
  return `minddy_${role}_${state.projectId}`;
}

/** The Supabase CLI's gateway container, reachable by name on the stack's network. */
export function kongContainer(projectId: string): string {
  return `supabase_kong_${projectId}`;
}

export function databaseContainer(projectId: string): string {
  return `supabase_db_${projectId}`;
}

/** The label the Supabase CLI gives the containers and volumes of a project. */
export const CLI_PROJECT_LABEL = "com.supabase.cli.project";

/**
 * The project's volumes among all of Docker's, by name: an older CLI did not
 * label them. The service is matched whole, so `minddy` never takes a volume
 * of a project called `other_minddy`.
 */
export function projectVolumes(names: readonly string[], projectId: string): string[] {
  const services = ["db", "storage", "config", "edge_runtime", "inbucket", "analytics", "vector", "studio", "imgproxy", "functions"];
  return names.filter((name) => services.some((service) => name === `supabase_${service}_${projectId}`));
}

/** The volumes the CLI creates for a project; the database is the one that matters. */
export function databaseVolume(projectId: string): string {
  return `supabase_db_${projectId}`;
}

/**
 * The server's environment: the instance's `.env.local`, with what differs
 * inside a container. The browser keeps reaching Supabase on the loopback
 * (`MINDDY_PUBLIC_SUPABASE_URL`); the server reaches it by container name.
 * Docker's env file takes values verbatim, so quotes are resolved here, and a
 * value Docker cannot carry (a line break) is refused rather than cut.
 */
export function appContainerEnvironment(
  envText: string,
  state: Pick<LocalInstanceState, "projectId" | "ports">,
  extra: Record<string, string> = {},
): string {
  const values: Record<string, string> = {
    ...parseEnvFile(envText),
    ...extra,
    SUPABASE_INTERNAL_URL: `http://${kongContainer(state.projectId)}:8000`,
    MINDDY_PUBLIC_APP_URL: `http://localhost:${state.ports.app}`,
    HOSTNAME: "0.0.0.0",
    PORT: String(CONTAINER_APP_PORT),
    NODE_ENV: "production",
  };
  const lines: string[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (/[\r\n]/.test(value)) throw new Error(`${key} holds a line break, which Docker cannot pass to the server.`);
    lines.push(`${key}=${value}`);
  }
  return `${lines.join("\n")}\n`;
}

function labels(state: Pick<LocalInstanceState, "id">, role: ContainerRole, release: string): string[] {
  return ["--label", `${INSTANCE_LABEL}=${state.id}`, "--label", `${ROLE_LABEL}=${role}`, "--label", `${RELEASE_LABEL}=${release}`];
}

/**
 * `docker run` for the server. It publishes on the loopback only, restarts
 * with Docker (a crash, or Docker started again after a reboot while the app
 * runs), and carries the same health check as the Compose profile.
 */
export function appRunArguments(options: {
  state: Pick<LocalInstanceState, "id" | "projectId" | "ports">;
  image: string;
  release: string;
  network: string;
  envFile: string;
}): string[] {
  const { state, image, release, network, envFile } = options;
  return [
    "run",
    "--detach",
    "--name",
    containerName(state, "app"),
    ...labels(state, "app", release),
    "--network",
    network,
    "--restart",
    "unless-stopped",
    "--publish",
    `127.0.0.1:${state.ports.app}:${CONTAINER_APP_PORT}`,
    "--env-file",
    envFile,
    "--health-cmd",
    `node -e "fetch('http://127.0.0.1:${CONTAINER_APP_PORT}/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"`,
    // Once a minute at rest, every 2 seconds while it starts (MIN-1222): each
    // check starts a Node.js process in the container.
    "--health-interval",
    "60s",
    "--health-start-period",
    "120s",
    "--health-start-interval",
    "2s",
    "--cap-drop",
    "ALL",
    "--security-opt",
    "no-new-privileges:true",
    image,
  ];
}

/**
 * `docker run` for the scheduler: the Compose profile's `scheduler.mjs`, given
 * as the program text so no folder of this computer has to be shared with
 * Docker. It asks the server what is due, so a pass missed while the computer
 * slept runs once at the next start (MIN-865).
 */
export function schedulerRunArguments(options: {
  state: Pick<LocalInstanceState, "id" | "projectId">;
  image: string;
  release: string;
  network: string;
  source: string;
}): string[] {
  const { state, image, release, network, source } = options;
  return [
    "run",
    "--detach",
    // Node.js as process 1 ignores SIGTERM: `docker stop` waited out its delay.
    "--init",
    "--name",
    containerName(state, "scheduler"),
    ...labels(state, "scheduler", release),
    "--network",
    network,
    "--restart",
    "unless-stopped",
    "--read-only",
    "--cap-drop",
    "ALL",
    "--security-opt",
    "no-new-privileges:true",
    "--user",
    "node",
    "--env",
    `MINDDY_SCHEDULER_URL=http://${containerName(state, "app")}:${CONTAINER_APP_PORT}`,
    // The value stays out of the command line: `docker run --env KEY` copies it
    // from the environment of the docker command itself.
    "--env",
    "CRON_SECRET",
    image,
    "node",
    "--input-type=module",
    "--eval",
    source,
  ];
}

// ---------------------------------------------------------------------------
// Supervision
// ---------------------------------------------------------------------------

/** One line of `docker ps --format '{{json .}}'`, the fields the app reads. */
export interface ContainerListing {
  Names?: string;
  State?: string;
  Status?: string;
  Labels?: string;
  Image?: string;
}

export interface ObservedContainer {
  name: string;
  running: boolean;
  /** Stopped by itself or crashing in a loop (`exited`, `restarting`, `dead`). */
  stopped: boolean;
  healthy: boolean | null;
  image: string;
  release: string | null;
}

/** Reads `docker ps --all --format '{{json .}}'` output. */
export function parseContainerListing(output: string): ObservedContainer[] {
  const containers: ObservedContainer[] = [];
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let entry: ContainerListing;
    try {
      entry = JSON.parse(line) as ContainerListing;
    } catch {
      continue;
    }
    const status = entry.Status ?? "";
    const release = /(?:^|,)app\.minddy\.desktop\.release=([^,]+)/.exec(entry.Labels ?? "")?.[1] ?? null;
    containers.push({
      name: (entry.Names ?? "").split(",")[0],
      running: entry.State === "running",
      stopped: entry.State === "exited" || entry.State === "restarting" || entry.State === "dead",
      healthy: /\(healthy\)/.test(status) ? true : /\(unhealthy\)/.test(status) ? false : null,
      image: entry.Image ?? "",
      release,
    });
  }
  return containers;
}

/**
 * What the app does with the server container it finds when the instance
 * starts. One it runs at the expected image is adopted as is: the app was
 * closed without stopping it (a crash, a forced quit) and nothing needs to
 * restart. Anything else is replaced; the data is in the volumes, not here.
 */
export type ServerContainerPlan = "adopt" | "replace" | "create";

export function serverContainerPlan(found: ObservedContainer | undefined, image: string): ServerContainerPlan {
  if (!found) return "create";
  return found.running && found.healthy !== false && found.image === image ? "adopt" : "replace";
}

/**
 * What a start must do for the release the app ships. A new release, or the
 * same release with another image, goes through the update sequence: backup,
 * migrations, start, health check, and back to the previous image on failure.
 */
export function needsUpdate(state: Pick<LocalInstanceState, "release" | "image">, release: string, image: string | null): boolean {
  return state.release !== null && (state.release !== release || state.image !== image);
}

/**
 * Whether the person can keep the instance on its release: the app has the
 * image it runs. A clone adopted from before MIN-1147 has none, so its first
 * start updates.
 */
export function canStayOnRelease(
  state: Pick<LocalInstanceState, "release" | "image">,
): state is { release: string; image: string } {
  return state.release !== null && state.image !== null;
}

/** The steps of an update, in order, as the update screen lists them. */
export const UPDATE_STEPS = ["backup", "pull", "migrate", "start", "check"] as const;
export type UpdateStep = (typeof UPDATE_STEPS)[number];

/** Seconds before the n-th automatic restart: 5, 15, 45… capped at five minutes. */
export function restartDelayMs(attempt: number): number {
  return Math.min(5_000 * 3 ** Math.max(0, attempt), 5 * 60_000);
}

/** After this many failed restarts in a row the app stops trying and asks. */
export const MAX_AUTOMATIC_RESTARTS = 5;

// ---------------------------------------------------------------------------
// Logs and diagnostics
// ---------------------------------------------------------------------------

/** A log file is rotated past this size; the app keeps the current file and three before it. */
export const LOG_ROTATE_BYTES = 2 * 1024 * 1024;
export const LOG_GENERATIONS = 3;

/** `backend.log` → `backend.1.log` → … → dropped past `LOG_GENERATIONS`. */
export function rotatedLogName(file: string, generation: number): string {
  return generation === 0 ? file : file.replace(/(\.log)?$/, `.${generation}.log`);
}

const SECRET_KEY = /(KEY|SECRET|PASSWORD|PASSPHRASE|TOKEN|PRIVATE)/i;

/**
 * A diagnostic leaves this computer in an email or a ticket: every value of a
 * secret-looking variable, every JWT and every key-looking string is masked.
 */
export function redactDiagnostic(text: string): string {
  return text
    .replace(/^(\s*(?:export\s+)?[A-Za-z0-9_]*)(=|:\s*)(.*)$/gm, (line, key: string, separator: string) =>
      SECRET_KEY.test(key) ? `${key}${separator}[redacted]` : line)
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[redacted-jwt]")
    .replace(/\b(sb_(?:secret|publishable)_[A-Za-z0-9_-]{8,})\b/g, "[redacted-key]")
    .replace(/(postgres(?:ql)?:\/\/[^:/\s]+:)[^@\s]+@/g, "$1[redacted]@");
}

/** The lines kept from each log in a diagnostic. */
export const DIAGNOSTIC_LOG_LINES = 300;

export function tailLines(text: string, count = DIAGNOSTIC_LOG_LINES): string {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines.slice(-count).join("\n");
}

// ---------------------------------------------------------------------------
// Durable keys
// ---------------------------------------------------------------------------

/**
 * The values whose loss makes existing data unreadable or unusable: the
 * content root key and the secrets that encrypt stored AI keys and SSO
 * settings, the stack's JWT secret and the keys signed with it, and the
 * scheduler's secret. The app keeps a keychain-sealed copy of them outside
 * the instance folder, per project, and a reinstall that finds the project's
 * volumes takes them back instead of generating new ones.
 */
export const DURABLE_KEYS = [
  "MINDDY_DATA_ROOT_KEY",
  "AI_KEY_ENCRYPTION_SECRET",
  "FEEDBACK_SSO_ENCRYPTION_SECRET",
  "SUPABASE_AUTH_JWT_SECRET",
  "SUPABASE_AUTH_ANON_KEY",
  "SUPABASE_AUTH_SERVICE_ROLE_KEY",
  "SUPABASE_AUTH_PUBLISHABLE_KEY",
  "SUPABASE_AUTH_SECRET_KEY",
  "CRON_SECRET",
] as const;

export function durableKeys(envText: string): Record<string, string> {
  const env = parseEnvFile(envText);
  const keys: Record<string, string> = {};
  for (const key of DURABLE_KEYS) {
    if (env[key]?.trim()) keys[key] = env[key];
  }
  return keys;
}

/**
 * Puts back the remembered keys `.env.local` lacks. A key already in the
 * file wins: it is what the running data was written with.
 */
export function withRestoredKeys(envText: string, keys: Record<string, string>): { text: string; restored: string[] } {
  const env = parseEnvFile(envText);
  const restored = DURABLE_KEYS.filter((key) => !env[key]?.trim() && typeof keys[key] === "string" && keys[key].length > 0);
  if (restored.length === 0) return { text: envText, restored };
  const base = envText.length > 0 && !envText.endsWith("\n") ? `${envText}\n` : envText;
  return { text: `${base}${restored.map((key) => `${key}=${keys[key]}`).join("\n")}\n`, restored };
}

/**
 * What an archive's configuration gives the instance it is restored into:
 * the keys its data was encrypted with. The rest of an archived
 * configuration (a server's addresses, its own Supabase keys) describes
 * another installation; this one keeps its addresses and stack keys.
 */
export const ARCHIVE_DATA_KEYS = [
  "MINDDY_DATA_ROOT_KEY",
  "AI_KEY_ENCRYPTION_SECRET",
  "FEEDBACK_SSO_ENCRYPTION_SECRET",
] as const;

export function withArchivedDataKeys(currentEnv: string, archivedEnv: string): string {
  const archived = parseEnvFile(archivedEnv);
  let text = currentEnv;
  for (const key of ARCHIVE_DATA_KEYS) {
    const value = archived[key]?.trim();
    if (value) text = withEnvValue(text, key, value);
  }
  return text;
}
