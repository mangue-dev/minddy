import "server-only";

import { AI_MODEL_CONFIG_FIELDS, providerConfigKey } from "@/lib/ai-model-config";
import { parseModelConfigFile } from "@/lib/ai-model-config-file";
import { nativeAnthropicModelId } from "@/lib/anthropic-model-capabilities";
import { getDeploymentEdition } from "@/lib/env";
import { afterOrNow } from "@/lib/server/after-safe";

/**
 * The models minddy Cloud recommends (MIN-1184), read from its public
 * `GET /api/recommended-models` file, so a self-hosted instance's defaults
 * follow new models without waiting for a release.
 *
 * This read is the one exception to MIN-406, which keeps a self-hosted
 * instance from calling minddy Cloud: an anonymous GET of a public file that
 * sends nothing about the instance. It is on by default; the operator turns
 * it off with an empty (or `off`) `MINDDY_RECOMMENDED_MODELS_URL`, or points
 * it at another instance that publishes its file. minddy Cloud never reads
 * its own file.
 *
 * The file only fills what the administrator left empty, below every saved
 * value and above the built-in fallbacks (`lib/server/model-config.ts`). A
 * valid file is kept for 6 hours; a failed read keeps the last valid one, and
 * without one the built-in fallbacks apply.
 */

export const DEFAULT_RECOMMENDED_MODELS_URL = "https://www.minddy.app/api/recommended-models";
export const RECOMMENDED_MODELS_TTL_MS = 6 * 60 * 60 * 1000;
/** A failed read is not retried before this, so an offline instance does not wait on every call. */
const RETRY_AFTER_FAILURE_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4000;
/** The file names a few dozen model ids; anything larger is not one. */
const MAX_FILE_BYTES = 64 * 1024;

/**
 * The keys a recommendation may fill: each role's model and the provider it
 * names for it (a role model only applies on that provider), and each
 * provider's default models. Reasoning levels and the decision engine stay
 * the instance's own.
 */
const RECOMMENDABLE_KEYS: ReadonlySet<string> = new Set(
  AI_MODEL_CONFIG_FIELDS.flatMap((field) => {
    if (field.kind === "modelId") return [field.key];
    if (field.kind !== "model") return [];
    const providerKey = providerConfigKey(field.key);
    return AI_MODEL_CONFIG_FIELDS.some((candidate) => candidate.key === providerKey)
      ? [field.key, providerKey]
      : [field.key];
  }),
);

export type RecommendedModelValues = Readonly<Record<string, string>>;

const NONE: RecommendedModelValues = Object.freeze({});

interface CacheState {
  url: string | null;
  values: RecommendedModelValues;
  /** When the values were read; 0 before the first valid read. */
  fetchedAt: number;
  /** Earliest time of the next attempt after a failure. */
  retryAt: number;
  inflight: Promise<void> | null;
}

const state: CacheState = { url: null, values: NONE, fetchedAt: 0, retryAt: 0, inflight: null };

/** The URL to read, or null when the read is off. */
export function recommendedModelsUrl(
  env: Readonly<Record<string, string | undefined>> = process.env,
): string | null {
  if (getDeploymentEdition() === "cloud") return null;
  const raw = env.MINDDY_RECOMMENDED_MODELS_URL;
  if (raw === undefined) return DEFAULT_RECOMMENDED_MODELS_URL;
  const value = raw.trim();
  if (!value || value.toLowerCase() === "off") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * The recommendable values of a file, or null when it is not a valid one.
 * Anthropic defaults are read in Anthropic's own spelling: a file exported
 * before the catalog wrote it (`claude-sonnet-5.5`) would get a 404.
 */
export function recommendedValuesFromFile(input: unknown): Record<string, string> | null {
  const parsed = parseModelConfigFile(input);
  if (!parsed.ok) return null;
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed.values)) {
    if (!value || !RECOMMENDABLE_KEYS.has(key)) continue;
    values[key] = key.startsWith("byok_default_anthropic_") ? nativeAnthropicModelId(value) : value;
  }
  return values;
}

async function readBody(response: Response): Promise<string | null> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_FILE_BYTES) return null;
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_FILE_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function refresh(url: string, http: typeof fetch): Promise<void> {
  try {
    const response = await http(url, {
      headers: { accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const text = response.ok ? await readBody(response) : null;
    const values = text === null ? null : recommendedValuesFromFile(text);
    if (!values) throw new Error(response.ok ? "not a valid models file" : `HTTP ${response.status}`);
    if (state.url !== url) return;
    state.values = Object.freeze(values);
    state.fetchedAt = Date.now();
    state.retryAt = 0;
  } catch (error) {
    if (state.url !== url) return;
    state.retryAt = Date.now() + RETRY_AFTER_FAILURE_MS;
    console.warn("[recommended-models] read failed, keeping the last values:", (error as Error).message);
  }
}

/** Starts a read when the cache is stale, and returns it (or null when none is due). */
function startRefreshIfDue(http: typeof fetch): Promise<void> | null {
  const url = recommendedModelsUrl();
  if (url !== state.url) {
    // Another source (or none): what the previous one said no longer applies.
    state.url = url;
    state.values = NONE;
    state.fetchedAt = 0;
    state.retryAt = 0;
    state.inflight = null;
  }
  if (!url) return null;
  if (state.inflight) return state.inflight;
  const now = Date.now();
  if (state.fetchedAt && now - state.fetchedAt < RECOMMENDED_MODELS_TTL_MS) return null;
  if (now < state.retryAt) return null;
  const run = refresh(url, http).finally(() => {
    if (state.inflight === run) state.inflight = null;
  });
  state.inflight = run;
  return run;
}

/**
 * The recommended values as last read, without waiting: a stale or missing
 * file is read in the background. For synchronous resolution
 * (`resolveFromValues`).
 */
export function recommendedModelValues(http: typeof fetch = fetch): RecommendedModelValues {
  const due = startRefreshIfDue(http);
  if (due) afterOrNow(() => due);
  return state.url ? state.values : NONE;
}

/**
 * The recommended values, waiting (4 s at most) for the first read when none
 * succeeded yet; a stale file is still answered at once and read again in
 * the background.
 */
export async function loadRecommendedModelValues(http: typeof fetch = fetch): Promise<RecommendedModelValues> {
  const due = startRefreshIfDue(http);
  if (due) {
    if (state.fetchedAt) afterOrNow(() => due);
    else await due;
  }
  return state.url ? state.values : NONE;
}

/** Test hook: forgets every read. */
export function resetRecommendedModelsCache(): void {
  state.url = null;
  state.values = NONE;
  state.fetchedAt = 0;
  state.retryAt = 0;
  state.inflight = null;
}
