import "server-only";

import {
  clearAppConfigValue,
  getAppConfigValues,
  setAppConfigValue,
} from "@/lib/server/app-config";
import {
  AI_MODEL_CONFIG_FIELDS,
  AI_MODEL_CONFIG_KEYS,
  fieldTakesProvider,
  legacyKeysOf,
  getAiConfigField,
  providerConfigKey,
} from "@/lib/ai-model-config";
import {
  INSTANCE_AI_PROVIDER_IDS,
  isInstanceAiProvider,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import {
  diffModelConfig,
  MODEL_CONFIG_FILE_KEYS,
  parseModelConfigFile,
  type ModelConfigChange,
  type ModelConfigFileError,
} from "@/lib/ai-model-config-file";
import { isReasoningLevel, REASONING_LEVELS } from "@/lib/agent-reasoning";
import { providerSupportsModelKey } from "@/lib/model-catalog-capability";
import {
  DECISION_ENGINES,
  DECISION_MODEL_TIMEOUT_MS,
  isDecisionEngine,
  type DecisionModelFailure,
} from "@/lib/decision-engine";
import { validateDecisionModelChoice } from "@/lib/server/decisions/model-validation";
import { validateCatalogCapabilityChoice } from "@/lib/server/model-capability-validation";

/**
 * Writes of the instance model configuration (MIN-829): the dashboard rows,
 * an imported file and Numo's admin tools all go through here, so a value one
 * of them refuses is refused by all. Callers own the admin check.
 */

/** Error text per decision-model refusal; the dashboard localizes by `code`. */
const DECISION_MODEL_ERRORS = {
  catalog_unavailable: "The decision model catalog is unavailable; the setting was not changed",
  not_a_decision_model: "Model is not a decision model of the platform catalog",
  compatibility_check_failed: "Model failed the decision compatibility check",
} as const;

/**
 * Why a candidate failed the test decision (MIN-1192), for the callers that
 * read `error` (Numo's admin tools, an imported file): the dashboard
 * localizes the same refusal from `reason`.
 */
const DECISION_CHECK_FAILURES: Record<DecisionModelFailure, string> = {
  no_key: "no OpenRouter key could run the test decision",
  http: "the provider refused the test decision",
  timeout: `the model did not answer within ${DECISION_MODEL_TIMEOUT_MS / 1000} seconds`,
  network: "OpenRouter could not be reached",
  invalid_response: "the model's answer could not be read",
};

export function decisionCheckError(check: {
  reason?: DecisionModelFailure;
  httpStatus?: number;
  detail?: string;
}): string {
  if (!check.reason) return DECISION_MODEL_ERRORS.compatibility_check_failed;
  const status = check.httpStatus ? ` (HTTP ${check.httpStatus})` : "";
  const detail = check.detail ? `: ${check.detail}` : "";
  return `${DECISION_MODEL_ERRORS.compatibility_check_failed}: ${DECISION_CHECK_FAILURES[check.reason]}${status}${detail}`;
}

/** Roomy bound — the longest legitimate value is the recommended-models JSON list. */
const MAX_VALUE_LENGTH = 10_000;

export type AiConfigRefusal = {
  ok: false;
  status: number;
  error: string;
  code?: string;
  reason?: string;
  /** A failed decision-model check: the provider's HTTP status and its own words. */
  httpStatus?: number;
  detail?: string;
};

export type AiConfigCheck = { ok: true; value: string } | AiConfigRefusal;

/**
 * Values about to be written with the one checked (an imported file, a batch
 * of Numo changes): a role's model is checked against the provider the same
 * write sets, not the stored one.
 */
export interface AiConfigContext {
  pending?: Readonly<Record<string, string>>;
}

/** Providers whose model ids have a known shape: with a vendor, or without. */
const NATIVE_ID_SHAPE: ReadonlySet<InstanceAiProviderId> = new Set(["openrouter", "openai", "anthropic", "google"]);

/**
 * The provider a role runs on (MIN-852): its provider row (`llm_provider`
 * for the three language-model tiers), pending or stored. A role without
 * one runs on OpenRouter, as the runtime reads a model saved without one.
 */
async function roleProvider(modelKey: string, context?: AiConfigContext): Promise<InstanceAiProviderId> {
  const key = providerConfigKey(modelKey);
  const value = context?.pending && key in context.pending
    ? context.pending[key]
    : (await getAppConfigValues([key]))[key];
  const provider = value?.trim();
  return provider && isInstanceAiProvider(provider) ? provider : "openrouter";
}

/**
 * Every stored value of the registry and its suffixes, counts included: the
 * models file leaves counts out, the dashboard and the admin tools do not.
 *
 * A role still running on a retired row (its MIN-829 category default, or
 * for the light tier the single language model of MIN-954) reads as
 * that value (MIN-954): the dashboard, an export and an import's preview show
 * the model the role really runs, and the next save of the role clears the
 * retired rows.
 */
export async function readAiConfigValues(): Promise<Record<string, string | null>> {
  const counts = AI_MODEL_CONFIG_FIELDS.filter((field) => field.kind === "count").map((field) => field.key);
  const legacy = MODEL_CONFIG_FILE_KEYS.flatMap((key) => legacyKeysOf(key));
  const stored = await getAppConfigValues([...MODEL_CONFIG_FILE_KEYS, ...counts, ...legacy]);
  const values: Record<string, string | null> = {};
  for (const key of [...MODEL_CONFIG_FILE_KEYS, ...counts]) values[key] = stored[key] ?? null;
  for (const key of MODEL_CONFIG_FILE_KEYS) {
    if (values[key]?.trim()) continue;
    const inherited = legacyKeysOf(key).find((row) => stored[row]?.trim());
    if (inherited) values[key] = stored[inherited] ?? null;
  }
  return values;
}

/**
 * Checks one value without writing it. An EMPTY value is always accepted: it
 * clears the row so the default applies again. A recommended-models list must
 * survive the runtime parser — otherwise we would store a value the picker
 * silently replaces with the built-in defaults.
 */
export async function checkAiConfigValue(
  key: string,
  value: unknown,
  context?: AiConfigContext,
): Promise<AiConfigCheck> {
  if (!AI_MODEL_CONFIG_KEYS.has(key)) return { ok: false, status: 400, error: "Invalid key" };
  if (typeof value !== "string") return { ok: false, status: 400, error: "Value must be a string" };
  if (value.length > MAX_VALUE_LENGTH) return { ok: false, status: 400, error: "Value too long" };

  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: "" };
  const field = getAiConfigField(key);

  if (field?.kind === "count") {
    const max = field.max ?? Number.MAX_SAFE_INTEGER;
    if (!/^\d+$/.test(trimmed) || Number(trimmed) > max) {
      return { ok: false, status: 400, error: `Value must be a whole number from 0 to ${max}` };
    }
    return { ok: true, value: String(Number(trimmed)) };
  }
  if (field?.kind === "engine" && !isDecisionEngine(trimmed)) {
    return {
      ok: false,
      status: 400,
      error: `Decision engine must be one of: ${DECISION_ENGINES.join(", ")}`,
    };
  }
  // A provider the instance does not share is accepted (an imported file may
  // name one): the role runs on the default provider until it is added, and
  // the AI tab says so. A provider that cannot serve the role is not.
  if (field?.kind === "provider" && (!isInstanceAiProvider(trimmed) ||
    (field.modelKey && !providerSupportsModelKey(trimmed, field.modelKey)))) {
    return {
      ok: false,
      status: 400,
      error: `Provider must be one of: ${INSTANCE_AI_PROVIDER_IDS.join(", ")}, and serve this role`,
      code: "invalid_provider",
    };
  }
  if (field?.kind === "reasoning" && !isReasoningLevel(trimmed)) {
    return {
      ok: false,
      status: 400,
      error: `Reasoning level must be one of: ${REASONING_LEVELS.join(", ")}`,
    };
  }

  // The global decision model (MIN-694) is checked against the decision
  // catalog and probed before it is written: a refused choice must never be
  // stored, or every decision would silently fall back to the LLM.
  if (field?.catalogCapability === "decision") {
    const check = await validateDecisionModelChoice(trimmed);
    if (!check.ok) {
      return {
        ok: false,
        status: check.status,
        error: check.code === "compatibility_check_failed"
          ? decisionCheckError(check)
          : DECISION_MODEL_ERRORS[check.code],
        code: check.code,
        ...(check.reason ? { reason: check.reason } : {}),
        ...(check.httpStatus ? { httpStatus: check.httpStatus } : {}),
        ...(check.detail ? { detail: check.detail } : {}),
      };
    }
  }

  if (field && fieldTakesProvider(field)) {
    const provider = await roleProvider(key, context);
    // OpenRouter ids name their vendor (`openai/gpt-5.2`); the native APIs'
    // own ids do not (`gpt-5.2`). The other shape is a model of another
    // provider. Gateways and generic endpoints name their models freely.
    if (NATIVE_ID_SHAPE.has(provider) && (provider === "openrouter") !== trimmed.includes("/")) {
      return {
        ok: false,
        status: 400,
        error: `Model is not a ${provider} model id`,
        code: "provider_mismatch",
      };
    }
    // Embedding and transcription fields (MIN-717) must name a model of that
    // family in the catalog of the role's provider; a text role on a
    // provider's own key must name one of its models (MIN-852). BYOK
    // provider defaults (`modelId`) live in a namespace these catalogs do not
    // describe.
    const capability = field.catalogCapability ?? "text";
    if (capability !== "decision" && (capability !== "text" || provider !== "openrouter")) {
      const check = await validateCatalogCapabilityChoice(trimmed, capability, undefined, provider);
      if (!check.ok) {
        return {
          ok: false,
          status: 400,
          error: capability === "text"
            ? `Model is not in the ${provider} catalog`
            : `Model is not a ${capability} model of the ${provider} catalog`,
          code: check.code,
        };
      }
    }
  }

  return { ok: true, value: trimmed };
}

/**
 * Model emptied = back to the default: delete the row instead of writing the
 * default id, so that the setting follows later product changes. A role's
 * retired rows (`legacyKeysOf`) and any routing shortcut are cleared with
 * it, so the role runs exactly what the administrator set, default included
 * (MIN-954).
 */
async function store(key: string, value: string): Promise<void> {
  const legacy = legacyKeysOf(key);
  await keepSharedLegacyValue(key, legacy);
  if (!value) await clearAppConfigValue(key);
  else await setAppConfigValue(key, value);
  // Rows the dashboard no longer sets, so they never linger unseen: the
  // retired rows and, for a model, the routing shortcuts (MIN-954).
  const isModel = getAiConfigField(key)?.kind === "model";
  const rows = isModel
    ? [`${key}_suffix`, ...legacy.flatMap((row) => [row, `${row}_suffix`])]
    : legacy;
  for (const row of rows) await clearAppConfigValue(row);
}

/**
 * A retired row several keys read (the single reasoning level, a provider's
 * single language model default: MIN-1097) is cleared when one of them is
 * saved. Each other key still reading it first gets the value as its own
 * row, so saving one tier never changes another.
 */
async function keepSharedLegacyValue(key: string, legacy: readonly string[]): Promise<void> {
  if (legacy.length === 0) return;
  const siblings = MODEL_CONFIG_FILE_KEYS.filter((candidate) =>
    candidate !== key && legacyKeysOf(candidate).some((row) => legacy.includes(row)));
  if (siblings.length === 0) return;
  const stored = await getAppConfigValues([...siblings, ...legacy]);
  const inherited = legacy.map((row) => stored[row]?.trim()).find(Boolean);
  if (!inherited) return;
  for (const sibling of siblings) {
    if (!stored[sibling]?.trim()) await setAppConfigValue(sibling, inherited);
  }
}

export type AiConfigWrite =
  | { ok: true; key: string; value: string }
  | AiConfigRefusal;

/** Checks then writes one value. */
export async function writeAiConfigValue(
  key: string,
  value: unknown,
  context?: AiConfigContext,
): Promise<AiConfigWrite> {
  const check = await checkAiConfigValue(key, value, context);
  if (!check.ok) return check;
  await store(key, check.value);
  return { ok: true, key, value: check.value };
}

export type AiConfigImport =
  | { ok: true; applied: boolean; changes: ModelConfigChange[]; ignored: string[]; upgraded: boolean }
  | { ok: false; status: number; error: ModelConfigFileError | "refused"; detail?: string; key?: string; code?: string };

/**
 * Previews or applies a configuration file. Every changed value is checked
 * BEFORE the first write: a file with one refused model changes nothing.
 */
export async function importAiConfigFile(input: unknown, apply: boolean): Promise<AiConfigImport> {
  const parsed = parseModelConfigFile(input);
  if (!parsed.ok) {
    return {
      ok: false,
      status: parsed.error === "newer_version" ? 409 : 400,
      error: parsed.error,
      ...(parsed.detail ? { detail: parsed.detail } : {}),
    };
  }
  const changes = diffModelConfig(await readAiConfigValues(), parsed.values);
  const summary = { changes, ignored: parsed.ignored, upgraded: parsed.upgraded };
  if (!apply || changes.length === 0) return { ok: true, applied: false, ...summary };

  const checked: Array<{ key: string; value: string }> = [];
  for (const change of changes) {
    const check = await checkAiConfigValue(change.key, change.to ?? "", { pending: parsed.values });
    if (!check.ok) {
      return {
        ok: false,
        status: check.status,
        error: "refused",
        detail: check.error,
        key: change.key,
        ...(check.code ? { code: check.code } : {}),
      };
    }
    checked.push({ key: change.key, value: check.value });
  }
  for (const { key, value } of checked) await store(key, value);
  return { ok: true, applied: true, ...summary };
}
