import "server-only";
import { sanitizeVocabulary } from "@/lib/dictation-vocabulary";
import { NUMO_BACKGROUND_META_KEY } from "@/lib/numo-background";
import { resolveNumoMemoryEnabled } from "@/lib/numo-memory";
import { IMPORTABLE_ACCOUNT_SETTINGS, type ImportableSetting } from "./account-importable-settings";

const MAX_NAME_LENGTH = 200;

function restoredValue(setting: ImportableSetting, value: unknown): { value: unknown } | null {
  switch (setting.kind) {
    case "boolean":
      return typeof value === "boolean" ? { value } : null;
    case "enum":
      return typeof value === "string" && setting.values.includes(value) ? { value } : null;
    case "integer":
      return typeof value === "number" && Number.isInteger(value) && value >= setting.min && value <= setting.max
        ? { value } : null;
    case "name":
      return typeof value === "string" && value.trim() && value.length <= MAX_NAME_LENGTH ? { value } : null;
    case "vocabulary":
      return Array.isArray(value) ? { value: sanitizeVocabulary(value) } : null;
    case "steps":
      return Array.isArray(value)
        ? { value: [...new Set(value.filter((step) => setting.values.includes(step)))] }
        : null;
  }
}

/** Auth contains public identity and bounded product preferences, never arbitrary imported content. */
export function selectImportedAccountMetadata(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const setting of IMPORTABLE_ACCOUNT_SETTINGS) {
    const restored = restoredValue(setting, source[setting.key]);
    if (restored) result[setting.key] = restored.value;
  }
  return result;
}

/**
 * The metadata the destination account ends up with: its current metadata
 * overlaid with the imported settings. Background Numo reads its standing
 * instructions from the memory, so it only comes back switched on while the
 * memory is on after the merge.
 */
export function mergeImportedAccountMetadata(
  current: Record<string, unknown>,
  imported: unknown,
): Record<string, unknown> {
  const merged = { ...current, ...selectImportedAccountMetadata(imported) };
  if (merged[NUMO_BACKGROUND_META_KEY] === true && !resolveNumoMemoryEnabled(merged)) {
    merged[NUMO_BACKGROUND_META_KEY] = false;
  }
  return merged;
}
