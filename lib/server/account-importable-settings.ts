import "server-only";
import { locales } from "@/i18n/config";
import { AUTO_ASSIGN_ON_START_META_KEY } from "@/lib/auto-assign-on-start";
import { ACCOUNT_THEME_META_KEY } from "@/lib/account-theme";
import { ANALYTICS_CONSENT_META_KEY } from "@/lib/cookie-consent";
import {
  CYCLES_ENABLED_META_KEY,
  CYCLE_AUTO_CAPTURE_COMPLETED_META_KEY,
  CYCLE_AUTO_CAPTURE_STARTED_META_KEY,
  CYCLE_DURATION_WEEKS_META_KEY,
  CYCLE_INTENSITY_META_KEY,
  CYCLE_START_DOW_META_KEY,
  CYCLE_UPCOMING_COUNT_META_KEY,
} from "@/lib/cycle-prefs";
import { DICTATION_CLEANUP_META_KEY } from "@/lib/dictation-context";
import { DICTATION_VOCABULARY_META_KEY } from "@/lib/dictation-vocabulary";
import { HAPTICS_META_KEY } from "@/lib/mobile/haptics";
import {
  FORMER_PULL_REQUEST_SWITCH, NOTIFICATION_CATEGORIES, NOTIFICATION_CATEGORY_META_KEYS,
} from "@/lib/notification-prefs";
import { PRODUCT_EMAIL_CATEGORIES, PRODUCT_EMAIL_CATEGORY_META_KEYS } from "@/lib/product-email-prefs";
import { NUMO_BACKGROUND_META_KEY } from "@/lib/numo-background";
import { NUMO_DEFAULT_STATUS_OPTIONS } from "@/lib/numo-default-status";
import { NUMO_MEMORY_META_KEY } from "@/lib/numo-memory";
import { ONBOARDING_CURRENT_VERSION, ONBOARDING_STEPS, ONBOARDING_VERSION_META_KEY } from "@/lib/onboarding";
import {
  CODE_AUTO_FIX_META_KEY, CODE_AUTO_MERGE_META_KEY, CODE_AUTO_OPEN_PR_META_KEY,
} from "@/lib/code-agent/pull-request-preferences";
import { PROMPT_COPY_AUTO_START_META_KEY } from "@/lib/prompt-copy-auto-start";
import {
  ISSUE_INDEXING_META_KEY,
  SMART_FILL_CREATED_META_KEY,
  SMART_FILL_META_KEY,
  SMART_FILL_OBJECTIVES_META_KEY,
  SMART_FILL_OBJECTIVE_NAME_META_KEY,
  SMART_FILL_REEVALUATE_META_KEY,
  SMART_FILL_RELATIONS_META_KEY,
  SMART_FILL_TITLE_META_KEY,
  SMART_FILL_TRIAGE_META_KEY,
} from "@/lib/smart-fill";
import {
  DARK_THEME_PRESETS,
  LIGHT_THEME_PRESETS,
  THEME_PRESET_META_KEYS,
  THEME_TRANSPARENCY_META_KEY,
} from "@/lib/theme-presets";
import { WEEK_START_META_KEY, WEEK_START_OPTIONS } from "@/lib/week-start";

/**
 * Every account setting the account import restores, in one table (MIN-1124).
 * `lib/server/account-settings.ts` is the editor of these settings and
 * `account-importable-settings.test.ts` fails when it exposes a setting that
 * is neither listed here nor in `SKIPPED_ACCOUNT_SETTINGS`, so a new setting
 * cannot be left out of the import by accident.
 */
export type ImportableSetting =
  | { key: string; kind: "boolean" }
  | { key: string; kind: "enum"; values: readonly string[] }
  | { key: string; kind: "integer"; min: number; max: number }
  /** A trimmed, non-empty string of at most 200 characters. */
  | { key: string; kind: "name" }
  /** The dictation vocabulary, normalized like the settings screen does. */
  | { key: string; kind: "vocabulary" }
  /** Onboarding step ids, deduplicated; retired ids travel too. */
  | { key: string; kind: "steps"; values: readonly string[] };

const booleans = (...keys: readonly string[]): ImportableSetting[] =>
  keys.map((key) => ({ key, kind: "boolean" }));

export const IMPORTABLE_ACCOUNT_SETTINGS: readonly ImportableSetting[] = [
  ...booleans(
    "auto_assign_created", AUTO_ASSIGN_ON_START_META_KEY, PROMPT_COPY_AUTO_START_META_KEY,
    CODE_AUTO_FIX_META_KEY, CODE_AUTO_MERGE_META_KEY, CODE_AUTO_OPEN_PR_META_KEY,
    SMART_FILL_META_KEY, SMART_FILL_CREATED_META_KEY, SMART_FILL_TRIAGE_META_KEY,
    SMART_FILL_REEVALUATE_META_KEY, SMART_FILL_TITLE_META_KEY, SMART_FILL_RELATIONS_META_KEY,
    SMART_FILL_OBJECTIVES_META_KEY, SMART_FILL_OBJECTIVE_NAME_META_KEY, ISSUE_INDEXING_META_KEY,
    CYCLES_ENABLED_META_KEY, CYCLE_AUTO_CAPTURE_STARTED_META_KEY, CYCLE_AUTO_CAPTURE_COMPLETED_META_KEY,
    ...NOTIFICATION_CATEGORIES.map((category) => NOTIFICATION_CATEGORY_META_KEYS[category]),
    // Read, no longer written: an older archive says it for all six pull request switches.
    FORMER_PULL_REQUEST_SWITCH,
    ...PRODUCT_EMAIL_CATEGORIES.map((category) => PRODUCT_EMAIL_CATEGORY_META_KEYS[category]),
    NUMO_MEMORY_META_KEY, NUMO_BACKGROUND_META_KEY,
    DICTATION_CLEANUP_META_KEY, HAPTICS_META_KEY, THEME_TRANSPARENCY_META_KEY,
    // Onboarding and prompt state of the account, not editable in Account settings.
    "onboarding_started", "onboarding_dismissed", "desktop_prompt_dismissed",
  ),
  { key: ACCOUNT_THEME_META_KEY, kind: "enum", values: ["light", "dark", "system"] },
  { key: "locale", kind: "enum", values: locales },
  // Mode-specific palettes (MIN-696): a dark id is not a valid light palette.
  { key: THEME_PRESET_META_KEYS.light, kind: "enum", values: LIGHT_THEME_PRESETS },
  { key: THEME_PRESET_META_KEYS.dark, kind: "enum", values: DARK_THEME_PRESETS },
  { key: ANALYTICS_CONSENT_META_KEY, kind: "enum", values: ["accepted", "declined"] },
  { key: CYCLE_INTENSITY_META_KEY, kind: "enum", values: ["light", "medium", "heavy"] },
  { key: "numo_default_status", kind: "enum", values: NUMO_DEFAULT_STATUS_OPTIONS },
  { key: WEEK_START_META_KEY, kind: "enum", values: WEEK_START_OPTIONS },
  { key: CYCLE_DURATION_WEEKS_META_KEY, kind: "integer", min: 1, max: 2 },
  { key: CYCLE_START_DOW_META_KEY, kind: "integer", min: 1, max: 7 },
  { key: CYCLE_UPCOMING_COUNT_META_KEY, kind: "integer", min: 1, max: 4 },
  { key: ONBOARDING_VERSION_META_KEY, kind: "integer", min: 1, max: ONBOARDING_CURRENT_VERSION },
  { key: "display_name", kind: "name" },
  { key: "full_name", kind: "name" },
  { key: "name", kind: "name" },
  { key: DICTATION_VOCABULARY_META_KEY, kind: "vocabulary" },
  {
    key: "onboarding_steps",
    kind: "steps",
    // Retired step ids travel too: they are part of what the account had, and
    // the onboarding reader ignores or translates them.
    values: [...ONBOARDING_STEPS, "key", "issue", "import", "cycles"],
  },
];

/** Settings the account editor exposes that the import deliberately does not restore. */
export const SKIPPED_ACCOUNT_SETTINGS: Readonly<Record<string, string>> = {
  email: "bound to the destination account's login; a transfer never changes it",
  hidden_project_ids: "restored from the `hidden_projects` section, mapped to the projects that exist at the destination",
};
