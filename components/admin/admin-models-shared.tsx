"use client";

import { createContext, useCallback, useContext } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import type { MessageKey } from "@/lib/i18n-keys";
import {
  getAiConfigField,
  providerConfigKey,
  providerDefaultModelKey,
  type AiConfigField,
} from "@/lib/ai-model-config";
import {
  defaultInstanceAiProvider,
  isInstanceAiProvider,
  savedModelReadsAsOpenRouter,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import type { ModelConfigFileError } from "@/lib/ai-model-config-file";
import { providerSupportsModelKey } from "@/lib/model-catalog-capability";
import { DECISION_MODEL_TIMEOUT_MS } from "@/lib/decision-engine";

export type ConfigValues = Record<string, string | null>;

/** Key for the `Admin` namespace. Used for keys assembled at runtime, which must
 * be explicitly cast there (convention: cf. lib/i18n-keys.ts). */
export type AdminKey = MessageKey<"Admin">;

/** A refused save; `code` names a refusal the dashboard can localize. */
export class ConfigSaveError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    /** A failed test decision (MIN-1192): its cause, HTTP status and the provider's own words. */
    readonly check: { reason?: string; httpStatus?: number; detail?: string } = {},
  ) {
    super(message);
  }
}

/** Saves one value. */
export async function patchConfig(key: string, value: string): Promise<void> {
  const res = await fetch("/api/admin/app-config", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
  const body = (await res.json().catch(() => null)) as
    | { error?: string; code?: string; reason?: string; httpStatus?: number; detail?: string }
    | null;
  if (!res.ok) {
    throw new ConfigSaveError(body?.error ?? `HTTP ${res.status}`, body?.code ?? null, {
      ...(typeof body?.reason === "string" ? { reason: body.reason } : {}),
      ...(typeof body?.httpStatus === "number" ? { httpStatus: body.httpStatus } : {}),
      ...(typeof body?.detail === "string" ? { detail: body.detail } : {}),
    });
  }
}

/** Decision-model refusals (MIN-694) — typed table, no key assembled at runtime. */
export const DECISION_MODEL_ERROR_KEYS: Record<string, AdminKey> = {
  catalog_unavailable: "decisionModelErrors.catalog_unavailable",
  not_a_decision_model: "decisionModelErrors.not_a_decision_model",
  compatibility_check_failed: "decisionModelErrors.compatibility_check_failed",
  // Embedding and transcription fields are checked against their catalog family (MIN-717).
  capability_mismatch: "decisionModelErrors.capability_mismatch",
  // A model of another provider than the role's (MIN-852).
  provider_mismatch: "decisionModelErrors.provider_mismatch",
};

/** A refusal as the dashboard shows it: a localized message and, when there is one, the provider's own words. */
export interface ConfigSaveErrorMessage {
  key: AdminKey | null;
  values?: { seconds: number };
  /** The server's text, when no key localizes the refusal. */
  fallback: string;
  description?: string;
}

/**
 * Which part of the test decision failed (MIN-1192): a refused key, spent
 * credits, another refusal, an unreadable answer, a slow model, an
 * unreachable OpenRouter or no key at all. A refusal without a cause keeps
 * the general message.
 */
export function configSaveErrorMessage(error: unknown): ConfigSaveErrorMessage {
  const fallback = error instanceof Error ? error.message : String(error);
  if (!(error instanceof ConfigSaveError) || !error.code) return { key: null, fallback };
  const { reason, httpStatus, detail } = error.check;
  const description = detail ? { description: detail } : {};
  if (error.code === "compatibility_check_failed") {
    switch (reason) {
      case "no_key":
        return { key: "decisionModelErrors.check_no_key", fallback };
      case "http":
        if (httpStatus === 401 || httpStatus === 403) {
          return { key: "decisionModelErrors.check_key_refused", fallback, ...description };
        }
        if (httpStatus === 402 || httpStatus === 429) {
          return { key: "decisionModelErrors.check_limit_reached", fallback, ...description };
        }
        // An administrator reads the status when the provider said nothing else.
        return {
          key: "decisionModelErrors.check_refused",
          fallback,
          ...(detail ? description : httpStatus ? { description: `HTTP ${httpStatus}` } : {}),
        };
      case "invalid_response":
        return { key: "decisionModelErrors.check_invalid_response", fallback, ...description };
      case "timeout":
        return {
          key: "decisionModelErrors.check_timeout",
          values: { seconds: DECISION_MODEL_TIMEOUT_MS / 1000 },
          fallback,
        };
      case "network":
        return { key: "decisionModelErrors.check_network", fallback };
    }
  }
  return { key: DECISION_MODEL_ERROR_KEYS[error.code] ?? null, fallback, ...description };
}

/** Shows a refused save as an error toast, the provider's own words underneath. */
export function useConfigSaveErrorToast(): (error: unknown) => void {
  const t = useTranslations("Admin");
  return useCallback((error: unknown) => {
    const message = configSaveErrorMessage(error);
    toast.error(
      message.key ? t(message.key, message.values) : message.fallback,
      message.description ? { description: message.description } : undefined,
    );
  }, [t]);
}

/**
 * Where a role's model runs on a self-hosted instance (MIN-852), read the
 * way the runtime reads it (`resolveFromValues`).
 */
export interface RoleProviderState {
  /** The provider row as stored (`llm_provider` for the language models); `null` when unset. */
  stored: InstanceAiProviderId | null;
  /** The provider the role is set to: its row, else OpenRouter for a set model, else the default. */
  chosen: InstanceAiProviderId;
  /** The provider whose catalog the picker lists, and that runs the role. */
  listed: InstanceAiProviderId;
  /** The providers of the instance that offer this kind of model. */
  serving: InstanceAiProviderId[];
  /** Set when `chosen` is not a provider of the instance: the role runs on `listed` with its default model. */
  unavailable: boolean;
  /**
   * Whether the saved model belongs to `listed`. A model saved without a
   * provider is an OpenRouter id; on an instance without OpenRouter the role
   * runs its provider's default model instead (MIN-1180).
   */
  savedModelApplies: boolean;
}

export function roleProviderState(
  modelKey: string,
  values: ConfigValues,
  providers: readonly InstanceAiProviderId[],
): RoleProviderState {
  const raw = values[providerConfigKey(modelKey)]?.trim() ?? "";
  const stored = isInstanceAiProvider(raw) ? raw : null;
  const serving = providers.filter((provider) => providerSupportsModelKey(provider, modelKey));
  const fallback = defaultInstanceAiProvider(providers, modelKey) ?? "openrouter";
  // Read like the runtime (`resolveFromValues`): a model saved without a
  // provider is an OpenRouter id only where OpenRouter is configured (MIN-1180).
  const legacyOpenRouter = !stored && !!values[modelKey]?.trim() && savedModelReadsAsOpenRouter(providers);
  const chosen = stored ?? (legacyOpenRouter ? "openrouter" : fallback);
  // Without any shared provider there is nothing to fall back on.
  const unavailable = providers.length > 0 && !serving.includes(chosen);
  return {
    stored,
    chosen,
    listed: unavailable ? fallback : chosen,
    serving,
    unavailable,
    savedModelApplies: !unavailable && (stored !== null || legacyOpenRouter),
  };
}

/**
 * The model a role runs by default on a provider: the role's built-in model
 * on OpenRouter, the provider's own default otherwise (MIN-852).
 */
export function roleDefaultModel(
  field: AiConfigField,
  provider: InstanceAiProviderId,
  values: ConfigValues,
  recommended: RecommendedModels = NO_RECOMMENDATION,
): RoleDefault {
  // What minddy Cloud recommends for an empty role (MIN-1184), as the
  // runtime reads it (`resolveFromValues`): a role model only on the
  // provider it was recommended for.
  const recommendedProvider = recommended[providerConfigKey(field.key)] || "openrouter";
  const recommendedModel = provider === recommendedProvider ? recommended[field.key] : undefined;
  if (recommendedModel) return { model: recommendedModel, recommended: true };
  if (provider === "openrouter") return { model: field.fallback || null, recommended: false };
  const key = providerDefaultModelKey(provider, field.key);
  if (!key) return { model: null, recommended: false };
  const saved = values[key]?.trim();
  if (saved) return { model: saved, recommended: false };
  if (recommended[key]) return { model: recommended[key], recommended: true };
  return { model: getAiConfigField(key)?.fallback || null, recommended: false };
}

/** The model a role left empty runs, and whether minddy Cloud recommended it. */
export interface RoleDefault {
  model: string | null;
  recommended: boolean;
}

/** Values minddy Cloud recommends, by `app_config` key (MIN-1184). */
export type RecommendedModels = Readonly<Record<string, string>>;

const NO_RECOMMENDATION: RecommendedModels = {};

/** The recommended values, provided once by the AI tab. */
export const RecommendedModelsContext = createContext<RecommendedModels>(NO_RECOMMENDATION);

export function useRecommendedModels(): RecommendedModels {
  return useContext(RecommendedModelsContext);
}

const NO_UNSERVED: readonly string[] = [];

/**
 * The model keys whose saved OpenRouter model OpenRouter no longer lists
 * (MIN-1193), provided once by the AI tab: their row says so, since the
 * role quietly runs its default model meanwhile.
 */
export const UnservedModelsContext = createContext<readonly string[]>(NO_UNSERVED);

export function useModelUnserved(key: string): boolean {
  return useContext(UnservedModelsContext).includes(key);
}

/** Import refusals — typed table, no key assembled at runtime. */
export const FILE_ERROR_KEYS: Record<ModelConfigFileError | "refused", AdminKey> = {
  invalid_json: "modelsFile.errors.invalid_json",
  not_a_model_config: "modelsFile.errors.not_a_model_config",
  newer_version: "modelsFile.errors.newer_version",
  invalid_value: "modelsFile.errors.invalid_value",
  refused: "modelsFile.errors.refused",
};

/** Records `onSaved` callers report: the saved key and its value. */
export type OnSaved = (key: string, value: string) => void;

/** A field's label, whatever kind of key it is. */
export function useFieldLabel() {
  const t = useTranslations("Admin");
  return useCallback(
    (field: AiConfigField): string => {
      if (field.adminLabel) return field.adminLabel;
      // A role's provider (MIN-852) is named after its role.
      const modelField = field.kind === "provider" && field.modelKey ? getAiConfigField(field.modelKey) : undefined;
      if (modelField) {
        const roleKey = `fields.${modelField.key}.label` as AdminKey;
        return t("providerFieldLabel", { role: t.has(roleKey) ? t(roleKey) : modelField.key });
      }
      const key = `fields.${field.key}.label` as AdminKey;
      return t.has(key) ? t(key) : field.key;
    },
    [t],
  );
}
export function RowSkeleton() {
  return (
    <div className="flex flex-col gap-2 py-3.5">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-full max-w-md" />
    </div>
  );
}
