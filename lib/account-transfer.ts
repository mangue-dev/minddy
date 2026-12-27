/**
 * Stable envelope for account transfers between minddy instances.
 *
 * The transfer format is intentionally separate from database migrations. An
 * instance may have a newer schema while still accepting older transfer files;
 * the importer owns the small compatibility layer at the boundary.
 */

export const ACCOUNT_TRANSFER_FORMAT = "minddy-account-transfer" as const;
export const ACCOUNT_TRANSFER_VERSION = 1;
/**
 * Version 4 (MIN-721) no longer carries the retired code-agent sections, so an
 * older reader that still requires them reports an unsupported version instead
 * of a missing field. Versions 2 and 3 remain readable.
 */
export const CURRENT_ACCOUNT_EXPORT_VERSION = 4;
export const SUPPORTED_ACCOUNT_EXPORT_VERSIONS = [2, 3, CURRENT_ACCOUNT_EXPORT_VERSION] as const;
/**
 * Sections written by older exports for retired features. For the code agent
 * (MIN-721), `preferences` held its default model, reasoning, branch prefix and
 * sandbox settings, and `code_agent_conversations` its conversation history.
 * `saved_views` held the command palette bookmarks (MIN-725). Their tables no
 * longer exist, so these sections are accepted without validation and left out
 * of the normalized document.
 */
export const RETIRED_ACCOUNT_TRANSFER_SECTIONS = [
  "preferences",
  "code_agent_conversations",
  "saved_views",
] as const;
export const MAX_ACCOUNT_TRANSFER_BYTES = 100 * 1024 * 1024;

export type TransferRow = Record<string, unknown>;

/**
 * The one list of the sections of an export file. The readme, the validator,
 * the normalized document and the `AccountExport` type are all derived from
 * it, so a section is added or removed here and nowhere else.
 *
 * - `kind`: `rows` is an array of records, `object` is one record or null,
 *   `account` is the login identity.
 * - `presence`: a `required` section must be in the file; an `optional` one
 *   may be missing in older exports and is normalized to none.
 * - `inDocument`: whether the importer reads the section. An export-only
 *   section is written but left out of the normalized document.
 * - `readme`: the text written for the person who opens the file.
 *
 * `lib/account-data-manifest.ts` maps each section to the tables it reads;
 * `lib/account-transfer.test.ts` fails when the two lists differ.
 */
export const ACCOUNT_TRANSFER_SECTIONS = {
  account: {
    kind: "account",
    presence: "required",
    inDocument: true,
    readme:
      "Your login identity (id, email, providers, dates) and the settings saved on the " +
      "account. Restored by import: your preferences (language, appearance, notifications, " +
      "Smart Fill, cycles, Numo and keyboard settings, onboarding progress, dictation " +
      "vocabulary). The id, email and sign-in details stay with the destination account.",
  },
  numo_preferences: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "Your Numo defaults: model, reasoning level and the choice per task tier. Restored " +
      "by import.",
  },
  /** Decision settings (MIN-980). Optional in older exports. */
  decision_preferences: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "How Numo handles decisions on your behalf, with its provider and model. Restored by " +
      "import.",
  },
  /** Numo's memory (MIN-915). Optional in older exports. */
  numo_memories: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "What Numo remembers about you and your projects. Restored by import.",
  },
  /** Numo's journal (MIN-927). Export only: the importer ignores it. */
  numo_journal_entries: {
    kind: "rows",
    presence: "optional",
    inDocument: false,
    readme:
      "Numo's working journal: notes it kept about what it did and noticed, with their " +
      "source and dates. Export only: it describes a moment, so an import does not bring " +
      "it back.",
  },
  /** Numo's reminders (MIN-923). Export only, like the journal. */
  numo_watches: {
    kind: "rows",
    presence: "optional",
    inDocument: false,
    readme:
      "Reminders and watches Numo set for you on records. Export only: a watch belongs to " +
      "the moment and the records it followed, so an import does not bring it back.",
  },
  owned_projects: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Full content of the projects you own, including their AI instructions and icon. " +
      "Deleting your account deletes these projects, their issues and their members. " +
      "Restored by import.",
  },
  memberships: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your role in each project you belong to. An import checks it to decide what you may " +
      "write, but does not create it: the project owner grants access at the destination.",
  },
  /** Projects hidden from the sidebar (MIN-692). Optional in older exports. */
  hidden_projects: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "Projects you hid from your sidebar and lists. Restored by import for the projects " +
      "that exist at the destination and that you can access; the other ids are dropped.",
  },
  issues: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Issues you created or that are assigned to you, plus all the issues of the projects " +
      "you own. Restored by import.",
  },
  comments: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Comments on those issues. Restored by import.",
  },
  attachments: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Resources you added: files with their content so they can be transferred, links " +
      "with their URL, and project pages referenced by id. Restored by import.",
  },
  page_files: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Files and images you placed inside the body of a page, content included so they can " +
      "be transferred. They are listed apart from attachments: they are part of the " +
      "document, not attached to an issue. Restored by import.",
  },
  pages: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The wiki pages of the projects you own, body included. The document is stored as " +
      "JSON, the same as the editor holds. A page can also be exported as Markdown from " +
      "its menu in the app. Restored by import.",
  },
  objectives: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The objectives of your projects. Restored by import.",
  },
  categories: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "The categories of your projects. Restored by import.",
  },
  issue_categories: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "Which categories each issue carries. Restored by import.",
  },
  views: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your saved views, with their filters. Restored by import.",
  },
  agent_routines: {
    kind: "rows",
    presence: "optional",
    inDocument: true,
    readme:
      "The routines of your projects: their trigger, instructions and schedule. Restored " +
      "by import.",
  },
  /** Workflows of the owned projects (MIN-1284). Export only: a share link or a file adds one elsewhere. */
  project_workflows: {
    kind: "rows",
    presence: "optional",
    inDocument: false,
    readme:
      "The workflows of your projects, with their steps and instructions. Export only: to " +
      "use one elsewhere, import it there from its share link or its file.",
  },
  cycles: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your cycles and what they contain. Restored by import.",
  },
  scratchpad: {
    kind: "object",
    presence: "optional",
    inDocument: true,
    readme:
      "Your personal scratchpad. Restored by import.",
  },
  assistant_conversations: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your Numo conversations with all their messages. Restored by import.",
  },
  /** Code agent conversations (MIN-1132). Export only: they belong to a device. */
  code_sessions: {
    kind: "rows",
    presence: "optional",
    inDocument: false,
    readme:
      "The code agent conversations you started, with their parameters and every saved " +
      "event. Export only: a conversation runs on the computer that started it, so an " +
      "import does not bring it back.",
  },
  notifications: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your inbox notifications. Restored by import.",
  },
  push_devices: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The devices registered for push notifications: transport, label, state and dates. " +
      "The endpoints and keys are secrets and are not included. Export only.",
  },
  statistics: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The activity events that feed your statistics. Restored by import.",
  },
  billing: {
    kind: "object",
    presence: "optional",
    inDocument: true,
    readme:
      "Your subscription state, without payment or Stripe identifiers. Export only: " +
      "billing is not transferred between accounts.",
  },
  ai_usage: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The ledger of AI calls made for the account. Export only: it is minddy's usage " +
      "record, so an import never writes it.",
  },
  api_keys: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your API keys: name, displayed prefix and dates. The key itself is never exported. " +
      "Export only.",
  },
  connected_apps: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The apps you authorized to access your account. Export only: authorize them again " +
      "at the destination.",
  },
  git_connections: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The Git accounts linked to your projects, by account name. Tokens never leave. " +
      "Export only.",
  },
  git_user_identities: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "Your linked Git identities, by account name. Tokens never leave. Export only.",
  },
  model_keys: {
    kind: "rows",
    presence: "required",
    inDocument: true,
    readme:
      "The AI provider keys you added: provider, displayed prefix, base URL and dates. The " +
      "key itself is never exported. Export only.",
  },
} as const satisfies Record<string, AccountTransferSection>;

export interface AccountTransferSection {
  kind: "account" | "rows" | "object";
  presence: "required" | "optional";
  inDocument: boolean;
  readme: string;
}

type Sections = typeof ACCOUNT_TRANSFER_SECTIONS;
export type AccountTransferSectionKey = keyof Sections;
type SectionValue<K extends AccountTransferSectionKey> =
  Sections[K]["kind"] extends "rows" ? TransferRow[]
    : Sections[K]["kind"] extends "object" ? TransferRow | null
      : TransferRow;
type DocumentKey = { [K in AccountTransferSectionKey]: Sections[K]["inDocument"] extends true ? K : never }[AccountTransferSectionKey];
type OptionalRowsKey = { [K in DocumentKey]: Sections[K] extends { kind: "rows"; presence: "optional" } ? K : never }[DocumentKey];

/** Sections of a file the account import reads, in the order of the file. */
export type AccountTransferSections =
  { [K in Exclude<DocumentKey, OptionalRowsKey>]: SectionValue<K> } &
  { [K in OptionalRowsKey]?: SectionValue<K> };

/** Every section of an export file; the export always writes all of them. */
export type AccountExportSections = { [K in AccountTransferSectionKey]: SectionValue<K> };

const SECTION_ENTRIES = Object.entries(ACCOUNT_TRANSFER_SECTIONS) as
  Array<[AccountTransferSectionKey, AccountTransferSection]>;
const sectionKeys = (kind: AccountTransferSection["kind"], presence?: AccountTransferSection["presence"]) =>
  SECTION_ENTRIES
    .filter(([, section]) => section.inDocument && section.kind === kind &&
      (presence === undefined || section.presence === presence))
    .map(([key]) => key);

export interface AccountTransferDocument extends AccountTransferSections {
  transfer_format?: typeof ACCOUNT_TRANSFER_FORMAT;
  transfer_version?: number;
  format_version: number;
  exported_at: string;
  readme?: Record<string, string>;
}

export type TransferValidationError =
  | "notObject"
  | "unsupportedVersion"
  | "missingField"
  | "invalidField";

export type TransferValidationResult =
  | { ok: true; document: AccountTransferDocument }
  | { ok: false; error: TransferValidationError; field?: string };

const REQUIRED_ARRAYS = sectionKeys("rows", "required");
const OPTIONAL_ARRAYS = sectionKeys("rows", "optional");
const OBJECT_SECTIONS = sectionKeys("object");

function isRecord(value: unknown): value is TransferRow {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    isRecord(value) &&
    Object.values(value).every((item) => typeof item === "string")
  );
}

/**
 * Validate and normalize the current envelope and legacy format v2 and v3 files.
 * Retired sections (`RETIRED_ACCOUNT_TRANSFER_SECTIONS`) are ignored.
 */
export function validateAccountTransfer(input: unknown): TransferValidationResult {
  if (!isRecord(input)) return { ok: false, error: "notObject" };

  const formatVersion = input.format_version;
  if (
    typeof formatVersion !== "number" ||
    !SUPPORTED_ACCOUNT_EXPORT_VERSIONS.includes(
      formatVersion as (typeof SUPPORTED_ACCOUNT_EXPORT_VERSIONS)[number],
    )
  ) {
    return { ok: false, error: "unsupportedVersion", field: "format_version" };
  }
  if (
    input.transfer_format !== undefined &&
    input.transfer_format !== ACCOUNT_TRANSFER_FORMAT
  ) {
    return { ok: false, error: "invalidField", field: "transfer_format" };
  }
  if (
    input.transfer_version !== undefined &&
    input.transfer_version !== ACCOUNT_TRANSFER_VERSION
  ) {
    return { ok: false, error: "unsupportedVersion", field: "transfer_version" };
  }
  if (typeof input.exported_at !== "string") {
    return { ok: false, error: "missingField", field: "exported_at" };
  }
  if (!isRecord(input.account)) {
    return { ok: false, error: "missingField", field: "account" };
  }

  for (const field of REQUIRED_ARRAYS) {
    if (!Array.isArray(input[field])) {
      return { ok: false, error: "missingField", field };
    }
    if (!input[field].every(isRecord)) {
      return { ok: false, error: "invalidField", field };
    }
  }

  for (const field of OPTIONAL_ARRAYS) {
    if (input[field] !== undefined &&
      (!Array.isArray(input[field]) || !input[field].every(isRecord))) {
      return { ok: false, error: "invalidField", field };
    }
  }

  for (const field of OBJECT_SECTIONS) {
    if (input[field] !== null && input[field] !== undefined && !isRecord(input[field])) {
      return { ok: false, error: "invalidField", field };
    }
  }
  if (input.readme !== undefined && !isStringRecord(input.readme)) {
    return { ok: false, error: "invalidField", field: "readme" };
  }

  const sections: Record<string, unknown> = {};
  for (const [key, section] of SECTION_ENTRIES) {
    if (!section.inDocument) continue;
    if (section.kind === "rows") {
      sections[key] = section.presence === "required" ? input[key] : input[key] ?? [];
    } else if (section.kind === "object") {
      sections[key] = input[key] ?? null;
    } else {
      sections[key] = input[key];
    }
  }

  return {
    ok: true,
    document: {
      transfer_format: ACCOUNT_TRANSFER_FORMAT,
      transfer_version: ACCOUNT_TRANSFER_VERSION,
      format_version: formatVersion,
      exported_at: input.exported_at as string,
      readme: input.readme as Record<string, string> | undefined,
      ...sections,
    } as AccountTransferDocument,
  };
}
