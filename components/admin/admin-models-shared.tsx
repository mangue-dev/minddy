"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import type { MessageKey } from "@/lib/i18n-keys";
import type { AiConfigField } from "@/lib/ai-model-config";
import type { ModelConfigFileError } from "@/lib/ai-model-config-file";

export type ConfigValues = Record<string, string | null>;

/** Key for the `Admin` namespace. Used for keys assembled at runtime, which must
 * be explicitly cast there (convention: cf. lib/i18n-keys.ts). */
export type AdminKey = MessageKey<"Admin">;

/** A refused save; `code` names a refusal the dashboard can localize. */
export class ConfigSaveError extends Error {
  constructor(message: string, readonly code: string | null) {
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
    | { error?: string; code?: string }
    | null;
  if (!res.ok) {
    throw new ConfigSaveError(body?.error ?? `HTTP ${res.status}`, body?.code ?? null);
  }
}

/** Decision-model refusals (MIN-694) — typed table, no key assembled at runtime. */
export const DECISION_MODEL_ERROR_KEYS: Record<string, AdminKey> = {
  catalog_unavailable: "decisionModelErrors.catalog_unavailable",
  not_a_decision_model: "decisionModelErrors.not_a_decision_model",
  compatibility_check_failed: "decisionModelErrors.compatibility_check_failed",
  // Embedding and transcription fields are checked against their catalog family (MIN-717).
  capability_mismatch: "decisionModelErrors.capability_mismatch",
};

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
