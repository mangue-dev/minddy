import "server-only";

import { getDeploymentEdition } from "@/lib/env";
import { getAgentProvider, resolveProviderBaseUrl } from "@/lib/agent-providers";
import {
  INSTANCE_AI_PROVIDERS_ENV,
  INSTANCE_AI_PROVIDER_IDS,
  OPENROUTER_FILE_KEY,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import { clearAppConfigValue, getAppConfigValues, setAppConfigValue } from "@/lib/server/app-config";
import { decryptUserAiKey, encryptUserAiKey, keyPrefix } from "@/lib/server/agent/byok-credentials";

/**
 * The providers of the instance AI (MIN-852), added by an administrator in
 * Administration → AI: the same providers, keys and base URLs an account
 * connects in its own AI settings, held for the whole instance.
 *
 * Each provider is one `app_config` row (`instance_ai_provider:<id>`): only
 * `service_role` can read it (RLS on, no policy), the system-scope codec
 * encrypts the row whenever content encryption is on, and the key inside is
 * sealed like an account's own key (`encryptUserAiKey`, AES-256-GCM under
 * `AI_KEY_ENCRYPTION_SECRET`). The secret never leaves the server: the
 * screens read a prefix of the key.
 *
 * The rows are read into this process at startup, then every minute, and at
 * once in the process that writes them, so a change reaches every server
 * process within a minute. The ids they hold are published in
 * `MINDDY_INSTANCE_AI_PROVIDERS` for the environment-based readers
 * (capabilities, managed services); the keys stay in this module.
 *
 * Before the AI tab, OpenRouter's key was `OPENROUTER_API_KEY`, in the
 * environment file or overridden from the Instance tab (MIN-860). Both are
 * still read: the file's key as OpenRouter's when no row replaces it, and
 * the former override as OpenRouter's row until the AI tab saves one.
 */

const ROW_PREFIX = "instance_ai_provider:";
/** The former Instance-tab override of OpenRouter's key (MIN-860). */
const LEGACY_OPENROUTER_ROW = `instance_variable:${OPENROUTER_FILE_KEY}`;
const REFRESH_MS = 60_000;

interface StoredCredential {
  /** The plain key, once read; the row holds it sealed (`key_encrypted`). */
  key: string;
  base_url: string | null;
  validated_at: string | null;
  updated_at: string;
  updated_by: string | null;
}

export interface InstanceAiCredential {
  apiKey: string;
  baseUrl: string;
}

/** What the AI tab shows of a provider: never its key. */
export interface InstanceAiProviderView {
  provider: InstanceAiProviderId;
  key_prefix: string | null;
  base_url: string | null;
  /** When the provider last recognized the key; `null` = never confirmed. */
  validated_at: string | null;
  updated_at: string | null;
  /** `file`: OpenRouter's key from the environment file, read-only here. */
  source: "app" | "file";
}

interface ProcessState {
  rows: Map<InstanceAiProviderId, StoredCredential>;
  timer?: ReturnType<typeof setInterval>;
}
const STATE_KEY = Symbol.for("minddy.instanceAiCredentials");

function processState(): ProcessState {
  const holder = globalThis as unknown as Record<symbol, ProcessState | undefined>;
  let state = holder[STATE_KEY];
  if (!state) {
    state = { rows: new Map() };
    holder[STATE_KEY] = state;
  }
  return state;
}

const rowKey = (provider: InstanceAiProviderId) => `${ROW_PREFIX}${provider}`;

function parseRow(raw: string | null | undefined): StoredCredential | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredCredential> & { key_encrypted?: unknown };
    const key = typeof value.key_encrypted === "string" ? decryptUserAiKey(value.key_encrypted) : null;
    if (!key?.trim()) return null;
    return {
      key,
      base_url: typeof value.base_url === "string" ? value.base_url : null,
      validated_at: typeof value.validated_at === "string" ? value.validated_at : null,
      updated_at: typeof value.updated_at === "string" ? value.updated_at : new Date(0).toISOString(),
      updated_by: typeof value.updated_by === "string" ? value.updated_by : null,
    };
  } catch {
    return null;
  }
}

function publish(rows: Map<InstanceAiProviderId, StoredCredential>): void {
  processState().rows = rows;
  const ids = INSTANCE_AI_PROVIDER_IDS.filter((id) => rows.has(id));
  if (ids.length > 0) process.env[INSTANCE_AI_PROVIDERS_ENV] = ids.join(",");
  else delete process.env[INSTANCE_AI_PROVIDERS_ENV];
}

/**
 * Reads the rows into this process. A failed read keeps the providers in
 * place and never throws: an unreachable database must not stop the app.
 * minddy Cloud has no instance AI, so it holds none.
 */
export async function hydrateInstanceAiCredentials(): Promise<void> {
  if (getDeploymentEdition() === "cloud") {
    publish(new Map());
    return;
  }
  try {
    const keys = [...INSTANCE_AI_PROVIDER_IDS.map(rowKey), LEGACY_OPENROUTER_ROW];
    const values = await getAppConfigValues(keys);
    const rows = new Map<InstanceAiProviderId, StoredCredential>();
    for (const provider of INSTANCE_AI_PROVIDER_IDS) {
      const row = parseRow(values[rowKey(provider)]);
      if (row) rows.set(provider, row);
    }
    const legacy = values[LEGACY_OPENROUTER_ROW]?.trim();
    if (!rows.has("openrouter") && legacy) {
      rows.set("openrouter", { key: legacy, base_url: null, validated_at: null, updated_at: new Date(0).toISOString(), updated_by: null });
    }
    publish(rows);
  } catch (error) {
    console.error("[instance-ai] providers unreadable, keeping current ones:", (error as Error).message);
  }
}

/** Called once by `instrumentation.ts`: read now, then every minute. */
export async function startInstanceAiCredentials(): Promise<void> {
  await hydrateInstanceAiCredentials();
  const state = processState();
  if (state.timer || getDeploymentEdition() === "cloud") return;
  state.timer = setInterval(() => void hydrateInstanceAiCredentials(), REFRESH_MS);
  state.timer.unref?.();
}

/**
 * The key and endpoint the instance AI calls `provider` with, or `null`.
 * A row saved in the AI tab wins over the environment file's OpenRouter key.
 */
export function instanceAiCredential(provider: InstanceAiProviderId): InstanceAiCredential | null {
  const row = processState().rows.get(provider);
  const fileKey = provider === "openrouter" ? process.env[OPENROUTER_FILE_KEY]?.trim() : undefined;
  const apiKey = row?.key.trim() || fileKey;
  if (!apiKey) return null;
  const baseUrl = resolveProviderBaseUrl(provider, row?.base_url);
  return baseUrl ? { apiKey, baseUrl } : null;
}

/** The providers of the instance AI as the AI tab lists them. */
export function listInstanceAiProviders(): InstanceAiProviderView[] {
  const { rows } = processState();
  const views: InstanceAiProviderView[] = [];
  for (const provider of INSTANCE_AI_PROVIDER_IDS) {
    const row = rows.get(provider);
    if (row) {
      views.push({
        provider,
        key_prefix: keyPrefix(row.key),
        base_url: getAgentProvider(provider)?.requiresBaseUrl ? row.base_url : null,
        validated_at: row.validated_at,
        updated_at: row.updated_at,
        source: "app",
      });
    } else if (provider === "openrouter" && process.env[OPENROUTER_FILE_KEY]?.trim()) {
      views.push({
        provider,
        key_prefix: keyPrefix(process.env[OPENROUTER_FILE_KEY]!.trim()),
        base_url: null,
        validated_at: null,
        updated_at: null,
        source: "file",
      });
    }
  }
  return views;
}

/** Stores a provider's key, already checked with the provider by the caller. */
export async function saveInstanceAiProvider(input: {
  provider: InstanceAiProviderId;
  key: string;
  baseUrl: string | null;
  validatedAt: string | null;
  actorId: string;
}): Promise<void> {
  const row = {
    key_encrypted: encryptUserAiKey(input.key),
    base_url: input.baseUrl,
    validated_at: input.validatedAt,
    updated_at: new Date().toISOString(),
    updated_by: input.actorId,
  };
  await setAppConfigValue(rowKey(input.provider), JSON.stringify(row));
  // The former override would come back if the row were removed later.
  if (input.provider === "openrouter") await clearAppConfigValue(LEGACY_OPENROUTER_ROW);
  await hydrateInstanceAiCredentials();
}

/** Removes a provider's row. OpenRouter then falls back on the file's key, if any. */
export async function removeInstanceAiProvider(provider: InstanceAiProviderId): Promise<void> {
  await clearAppConfigValue(rowKey(provider));
  if (provider === "openrouter") await clearAppConfigValue(LEGACY_OPENROUTER_ROW);
  await hydrateInstanceAiCredentials();
}
