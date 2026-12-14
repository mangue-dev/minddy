import { createHash, randomBytes } from "node:crypto";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import net from "node:net";
import path from "node:path";
import { app, safeStorage } from "electron";

import {
  DEFAULT_PORTS,
  LEGACY_PROJECT_ID,
  LOCAL_APP_PORT,
  LOG_GENERATIONS,
  LOG_ROTATE_BYTES,
  chooseSupabasePorts,
  configPorts,
  configPostgresMajor,
  configProjectId,
  durableKeys,
  newProjectId,
  parseInstanceState,
  renderSupabaseConfig,
  rotatedLogName,
  validProjectId,
  withRestoredKeys,
  type LocalInstanceState,
} from "@/lib/desktop/local-instance";
import { installMessage } from "@/lib/desktop/local-installer";
import { InstallFailure } from "./local-toolchain";

/**
 * MIN-1147 — where the instance the app runs lives on disk, and the kit of
 * scripts it is prepared with. See `lib/desktop/local-instance.ts`.
 */

/** Injected by `scripts/build-desktop.mjs`: the digest of the kit's manifest. */
declare const __MINDDY_SELF_HOST_KIT_SHA256__: string;

/** The one instance the app manages until MIN-858 allows a second. */
export const DEFAULT_INSTANCE_ID = "default";

function userData(): string {
  return app.getPath("userData");
}

export function instancesRoot(): string {
  return path.join(userData(), "instances");
}

export function instanceDir(id: string): string {
  if (!/^[a-z0-9-]{1,40}$/.test(id)) throw new Error("Invalid instance id.");
  return path.join(instancesRoot(), id);
}

export function instanceEnvFile(state: Pick<LocalInstanceState, "id">): string {
  return path.join(instanceDir(state.id), ".env.local");
}

export function instanceLogsDir(state: Pick<LocalInstanceState, "id">): string {
  return path.join(instanceDir(state.id), "logs");
}

export function instanceBackupsDir(state: Pick<LocalInstanceState, "id">): string {
  return path.join(instanceDir(state.id), "backups");
}

function stateFile(id: string): string {
  return path.join(instanceDir(id), "instance.json");
}

/** Writes a file through a temporary name, so a crash never leaves half of it. */
export function writeFileAtomic(file: string, text: string, mode = 0o600): void {
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, text, { encoding: "utf8", mode });
  renameSync(temporary, file);
}

export function readInstance(id: string): LocalInstanceState | null {
  try {
    return parseInstanceState(JSON.parse(readFileSync(stateFile(id), "utf8")));
  } catch {
    return null;
  }
}

export function writeInstance(state: LocalInstanceState): void {
  writeFileAtomic(stateFile(state.id), `${JSON.stringify(state, null, 2)}\n`);
}

// ---------------------------------------------------------------------------
// The kit
// ---------------------------------------------------------------------------

/** The kit inside the app: `Resources/self-host`, or `desktop/dist/self-host` in development. */
export function kitRoot(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, "self-host")
    : path.join(app.getAppPath(), "dist", "self-host");
}

function sha256(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

/**
 * Checks the kit's manifest against the digest built into the main bundle,
 * then every script against the manifest, before any of them runs. A kit
 * changed after installation (a writable install folder on Windows or Linux)
 * is refused rather than run with the app's identity.
 */
export function verifiedKit(): { root: string; files: Record<string, string> } {
  const root = kitRoot();
  const manifestText = readFileSync(path.join(root, "kit-manifest.json"), "utf8");
  if (createHash("sha256").update(manifestText).digest("hex") !== __MINDDY_SELF_HOST_KIT_SHA256__) {
    throw new Error("The app's self-hosting files do not match this version of minddy. Reinstall minddy.");
  }
  const files = (JSON.parse(manifestText) as { files: Record<string, string> }).files;
  for (const [file, digest] of Object.entries(files)) {
    if (!file.endsWith(".mjs") && !file.endsWith("config.toml")) continue;
    if (sha256(path.join(root, file)) !== digest) {
      throw new Error(`The app's self-hosting file ${file} was changed. Reinstall minddy.`);
    }
  }
  return { root, files };
}

/** The PostgreSQL major of the release the app ships. */
export function kitPostgresMajor(): number {
  const major = configPostgresMajor(readFileSync(path.join(kitRoot(), "supabase", "config.toml"), "utf8"));
  if (!major) throw new Error("The app's supabase/config.toml has no PostgreSQL major version.");
  return major;
}

/**
 * Gives the instance folder the release's Supabase files: migrations and
 * email templates replaced as a whole, the configuration rendered for the
 * instance's project and ports. The CLI writes its own `supabase/.temp` next
 * to them; nothing of the volumes is touched.
 */
export function syncInstanceFiles(state: LocalInstanceState): void {
  const { root } = verifiedKit();
  const target = path.join(instanceDir(state.id), "supabase");
  mkdirSync(target, { recursive: true, mode: 0o700 });
  for (const folder of ["migrations", "email-templates"]) {
    const staging = path.join(target, `.${folder}.next`);
    rmSync(staging, { recursive: true, force: true });
    cpSync(path.join(root, "supabase", folder), staging, { recursive: true });
    rmSync(path.join(target, folder), { recursive: true, force: true });
    renameSync(staging, path.join(target, folder));
  }
  const template = readFileSync(path.join(root, "supabase", "config.toml"), "utf8");
  writeFileAtomic(path.join(target, "config.toml"), renderSupabaseConfig(template, state), 0o644);
}

// ---------------------------------------------------------------------------
// Durable keys, sealed by the system keychain
// ---------------------------------------------------------------------------

function keysFile(projectId: string): string {
  if (!validProjectId(projectId)) throw new Error("Invalid project id.");
  return path.join(userData(), "instance-keys", `${projectId}.json`);
}

/**
 * Seals the instance's durable keys (`DURABLE_KEYS`) with `safeStorage`,
 * outside the instance folder: an uninstall that keeps the data, or a lost
 * folder, does not lose what the data was encrypted with.
 */
export async function rememberKeys(state: LocalInstanceState): Promise<void> {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return;
    const keys = durableKeys(readFileSync(instanceEnvFile(state), "utf8"));
    if (Object.keys(keys).length === 0) return;
    const sealed = (await safeStorage.encryptStringAsync(JSON.stringify(keys))).toString("base64");
    writeFileAtomic(keysFile(state.projectId), `${JSON.stringify({ sealed }, null, 2)}\n`);
  } catch {
    console.warn("[local-instance] the instance's keys could not be saved in the system keychain.");
  }
}

export async function rememberedKeys(projectId: string): Promise<Record<string, string> | null> {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return null;
    const { sealed } = JSON.parse(readFileSync(keysFile(projectId), "utf8")) as { sealed?: unknown };
    if (typeof sealed !== "string") return null;
    const decrypted = await safeStorage.decryptStringAsync(Buffer.from(sealed, "base64"));
    const keys: unknown = JSON.parse(decrypted.result);
    return typeof keys === "object" && keys !== null ? (keys as Record<string, string>) : null;
  } catch {
    return null;
  }
}

/** Projects the app remembers keys for: the candidates a reinstall may find data of. */
export function rememberedProjects(): string[] {
  try {
    return readdirSync(path.join(userData(), "instance-keys"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.slice(0, -".json".length))
      .filter(validProjectId);
  } catch {
    return [];
  }
}

export function forgetKeys(projectId: string): void {
  rmSync(keysFile(projectId), { force: true });
}

/** Puts the remembered keys back into `.env.local` where it lacks them. */
export async function restoreKeys(state: LocalInstanceState): Promise<string[]> {
  const keys = await rememberedKeys(state.projectId);
  if (!keys) return [];
  const file = instanceEnvFile(state);
  const before = existsSync(file) ? readFileSync(file, "utf8") : "";
  const { text, restored } = withRestoredKeys(before, keys);
  if (restored.length > 0) writeFileAtomic(file, text);
  return restored;
}

// ---------------------------------------------------------------------------
// Creating and adopting an instance
// ---------------------------------------------------------------------------

/** Whether nothing listens on `port` on the loopback. */
export function portFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once("error", () => resolve(false));
    server.listen({ host: "127.0.0.1", port }, () => server.close(() => resolve(true)));
  });
}

/**
 * A new instance: its own project (so the stack of a person developing
 * minddy, called `minddy` too, is never touched), and the first block of
 * free Supabase ports. `projectId` reuses a project whose volumes a reinstall
 * found, with its remembered keys.
 */
export async function createInstance(options: { projectId?: string } = {}): Promise<LocalInstanceState> {
  const ports = await chooseSupabasePorts(portFree);
  if (!ports) throw new InstallFailure(installMessage("noFreePorts"));
  const state: LocalInstanceState = {
    format: 1,
    id: DEFAULT_INSTANCE_ID,
    projectId: options.projectId ?? newProjectId(randomBytes(4).toString("hex")),
    ports: { app: LOCAL_APP_PORT, ...ports },
    postgresMajor: kitPostgresMajor(),
    release: null,
    image: null,
    previousImage: null,
    createdAt: new Date().toISOString(),
  };
  mkdirSync(instanceDir(state.id), { recursive: true, mode: 0o700 });
  writeInstance(state);
  return state;
}

/**
 * An installation made by the app before MIN-1147 was a Git clone, started
 * with `pnpm self-host:local`. It becomes an instance with the same project
 * (hence the same volumes and data), the same ports and the same keys: its
 * `.env.local` is copied, never moved, so the clone is left as it was. Its
 * release is recorded, so its first start goes through the update sequence
 * and takes a backup before the new server touches the data.
 */
export function adoptLegacyClone(root: string): LocalInstanceState {
  const configText = readFileSync(path.join(root, "supabase", "config.toml"), "utf8");
  const projectId = configProjectId(configText) ?? LEGACY_PROJECT_ID;
  if (!validProjectId(projectId)) throw new Error("The previous installation's project id cannot be used.");
  let release: string | null = null;
  try {
    release = (JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { version?: string }).version ?? null;
  } catch {
    // Unknown: the first start then counts as an installation, not an update.
  }
  const state: LocalInstanceState = {
    format: 1,
    id: DEFAULT_INSTANCE_ID,
    projectId,
    ports: { app: DEFAULT_PORTS.app, ...configPorts(configText) },
    postgresMajor: configPostgresMajor(configText) ?? kitPostgresMajor(),
    release,
    image: null,
    previousImage: null,
    createdAt: new Date().toISOString(),
    legacyRoot: root,
  };
  mkdirSync(instanceDir(state.id), { recursive: true, mode: 0o700 });
  const envFile = path.join(root, ".env.local");
  if (existsSync(envFile)) writeFileAtomic(instanceEnvFile(state), readFileSync(envFile, "utf8"));
  writeInstance(state);
  return state;
}

/** Deletes the instance folder: configuration, logs and backups. */
export function removeInstanceFolder(id: string): void {
  rmSync(instanceDir(id), { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// Logs
// ---------------------------------------------------------------------------

/** The log of what the app did with the instance: starts, updates, failures. */
export const RUNTIME_LOG = "runtime.log";

/** Appends to one of the instance's logs, rotating it past `LOG_ROTATE_BYTES`. */
export function appendLog(state: Pick<LocalInstanceState, "id">, name: string, text: string): void {
  try {
    const dir = instanceLogsDir(state);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const file = path.join(dir, name);
    if (existsSync(file) && statSync(file).size > LOG_ROTATE_BYTES) {
      rmSync(path.join(dir, rotatedLogName(name, LOG_GENERATIONS)), { force: true });
      for (let generation = LOG_GENERATIONS - 1; generation >= 0; generation -= 1) {
        const from = path.join(dir, rotatedLogName(name, generation));
        if (existsSync(from)) renameSync(from, path.join(dir, rotatedLogName(name, generation + 1)));
      }
    }
    appendFileSync(file, text.endsWith("\n") ? text : `${text}\n`, { encoding: "utf8", mode: 0o600 });
  } catch {
    // A full disk must not stop the instance from starting; the log is a convenience.
  }
}

export function readLog(state: Pick<LocalInstanceState, "id">, name: string): string {
  try {
    return readFileSync(path.join(instanceLogsDir(state), name), "utf8");
  } catch {
    return "";
  }
}
