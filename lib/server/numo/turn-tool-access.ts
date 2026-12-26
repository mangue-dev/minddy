import "server-only";

import {
  ADMIN_ASSISTANT_TOOLS,
  ADMIN_BACKGROUND_GRANT,
  type AdminGrant,
} from "@/lib/server/assistant/admin-tools";
import { proactiveExclusion, proactiveToolSet } from "@/lib/server/assistant/proactive-guard";
import {
  CONVERSATION_ONLY_TOOLS,
  JOURNAL_TOOLS,
  MEMBERS_ONLY_TOOLS,
  MEMORY_TOOLS,
  REMINDER_TOOLS,
  REMINDER_WRITE_TOOLS,
  ROUTINE_EXCLUDED_TOOLS,
  ROUTINE_OWNER_STARTED_TOOLS,
  WAITS_FOR_USER_TOOLS,
  numoToolCapability,
  numoToolPolicy,
  type SensitiveCategory,
} from "@/lib/server/assistant/tool-policy";
import { CONVERSATION_ASSISTANT_TOOLS, type AssistantToolDef } from "@/lib/server/assistant/tools";
import { withoutWebSearch } from "@/lib/server/web-search";
import type { NumoJournalSource } from "./journal-content";
import type { NumoTurnIntent } from "./turns";
import type { NumoReminderIntent } from "./watch-prompt";

/**
 * Who a Numo turn acts for and who is watching, which decides the tools it is
 * offered and those `executeTool` refuses before any handler runs:
 * - `documentation`: the public help, `get_help` only;
 * - `conversation`: the user talks to Numo;
 * - `mention`: an @Numo mention, replied on a project's shared thread;
 * - `routine`: an occurrence of a routine, unattended (MIN-1106);
 * - `reminder`: a reminder the user set that fired with `act` (MIN-923), unattended;
 * - `recurring_reminder`: an occurrence of a recurring reminder (MIN-953),
 *   under the background guard with the categories the user granted it;
 * - `wake`: background Numo woken by workspace events (MIN-929), under the
 *   background guard with the user's memories.
 */
export type NumoTurnKind =
  | "documentation"
  | "conversation"
  | "mention"
  | "routine"
  | "reminder"
  | "recurring_reminder"
  | "wake";

/** What a turn may do with its tools, computed once from its intent. */
export interface TurnToolMode {
  kind: NumoTurnKind;
  /**
   * Numo's memory (MIN-915): read in every turn of a user with the memory
   * on, written (with the history search, MIN-956) only where the user talks
   * to Numo directly.
   */
  memory: "off" | "read" | "write";
  /**
   * Numo's journal (MIN-927), with the source its entries record. A mention
   * and a routine run on other people's words: they see and close only the
   * entries of the turn's project and those about no project (`scoped`).
   */
  journal: { source: NumoJournalSource; scoped: boolean } | null;
  /** The reminder a `reminder` or `recurring_reminder` turn carries out. */
  reminder: NumoReminderIntent | null;
  /** The categories the user granted a recurring reminder, in place of memories. */
  reminderGrants: readonly SensitiveCategory[] | null;
  /** The routine a `routine` turn is an occurrence of; it carries the turn's usage. */
  routineId: string | null;
  /**
   * A routine occurrence its owner started, on schedule or by hand, rather
   * than one another person's action triggered (MIN-1172). Only these may call
   * the owner's outside connections. False outside routines, and for an
   * occurrence whose origin is unknown.
   */
  routineStartedByOwner: boolean;
  /** A turn that reads its own project and nothing else (a forge review, MIN-1106). */
  readOnly: boolean;
  /** Its reply is posted on the forge: it may not read what stays with the members (MIN-1253). */
  repliesOnForge: boolean;
  webSearch: boolean;
}

type TurnModeIntent = Partial<Pick<NumoTurnIntent,
  "documentation" | "projectId" | "webSearchEnabled" | "memoryEnabled" | "triggerSource" |
  "readOnlyProject" | "repliesOnForge" | "routineId" | "routineOrigin" | "wake" | "reminder">>;

/**
 * Every producer of an intent sets at most one of these: a turn that claimed
 * two would get the looser rules of one of them, so it is refused instead.
 * The public help may still sit on any conversation, and stays the strictest.
 */
function assertOneTurnKind(intent: TurnModeIntent): void {
  const kinds = [intent.wake, intent.routineId, intent.reminder, intent.triggerSource === "mention"]
    .filter(Boolean).length;
  if (kinds > 1) throw new Error("A Numo turn intent names more than one turn kind");
}

function turnKind(intent: TurnModeIntent): NumoTurnKind {
  if (intent.documentation) return "documentation";
  assertOneTurnKind(intent);
  if (intent.wake) return "wake";
  if (intent.routineId) return "routine";
  if (intent.reminder) return intent.reminder.recurring ? "recurring_reminder" : "reminder";
  return intent.triggerSource === "mention" ? "mention" : "conversation";
}

export function turnToolMode(intent: TurnModeIntent): TurnToolMode {
  const kind = turnKind(intent);
  const memoryOn = kind !== "documentation" && intent.memoryEnabled !== false;
  // A reminder's turn journals as the conversation it was set in.
  const journalSource: NumoJournalSource | null = kind === "documentation" ? null
    : kind === "wake" || kind === "routine" || kind === "mention" ? kind
    : "conversation";
  return {
    kind,
    memory: !memoryOn ? "off" : kind === "conversation" ? "write" : "read",
    journal: journalSource && {
      source: journalSource,
      scoped: kind === "routine" || kind === "mention",
    },
    reminder: kind === "reminder" || kind === "recurring_reminder" ? intent.reminder ?? null : null,
    reminderGrants: intent.reminder?.recurring?.grants ?? null,
    routineId: kind === "routine" ? intent.routineId ?? null : null,
    routineStartedByOwner: kind === "routine" &&
      (intent.routineOrigin === "scheduled" || intent.routineOrigin === "manual"),
    readOnly: intent.readOnlyProject === true,
    // A forge review queued before the flag existed answers there too.
    repliesOnForge: intent.repliesOnForge === true || intent.readOnlyProject === true,
    webSearch: intent.webSearchEnabled !== false,
  };
}

/** A turn nobody watches whose every call goes through `guardProactiveTool` first. */
export function runsUnderBackgroundGuard(mode: TurnToolMode): boolean {
  return mode.kind === "wake" || mode.kind === "recurring_reminder";
}

/**
 * The instance administration grant a turn may hold (MIN-829, MIN-944,
 * MIN-953), still to be checked live: the admin session a conversation was
 * admitted from; a session-less grant for an admin account's wake, and for a
 * recurring reminder granted `administration`. Mentions, routines and the
 * public help never hold one.
 */
export function adminGrantToVerify(mode: TurnToolMode,
  adminSession: NumoTurnIntent["adminSession"]): AdminGrant | null {
  switch (mode.kind) {
    case "conversation":
      return adminSession ?? null;
    case "wake":
      return ADMIN_BACKGROUND_GRANT;
    case "recurring_reminder":
      return mode.reminderGrants?.includes("administration") ? ADMIN_BACKGROUND_GRANT : null;
    default:
      return null;
  }
}

/**
 * The tools a turn bound to a project where the user is a Reader may use:
 * reads (personal and project), plus comments when the owner allowed them.
 */
export function readerToolSet<Tool extends AssistantToolDef>(
  tools: readonly Tool[],
  canComment: boolean,
): Tool[] {
  return tools.filter((tool) => {
    const capability = numoToolCapability(tool.function.name);
    return (
      capability === "personal" ||
      capability === "read" ||
      (canComment && capability === "comment")
    );
  });
}

/** The tools a turn offers, decided before its prompt is written. */
export function offeredTools(mode: TurnToolMode, grants: {
  /** Checked live by the caller (`adminGrantToVerify`). */
  adminGrant: AdminGrant | null;
  /** Set when the user is a Reader in the turn's project. */
  readerAccess: { canComment: boolean } | null;
}): AssistantToolDef[] {
  let tools = mode.kind === "documentation"
    ? CONVERSATION_ASSISTANT_TOOLS.filter((tool) => tool.function.name === "get_help")
    : attendedTools(mode, grants);
  if (mode.readOnly) {
    tools = readerToolSet(tools, false).filter((tool) => numoToolPolicy(tool.function.name)?.scope === "project");
  }
  if (mode.repliesOnForge) tools = tools.filter((tool) => !MEMBERS_ONLY_TOOLS.has(tool.function.name));
  return tools;
}

function attendedTools(mode: TurnToolMode, grants: Parameters<typeof offeredTools>[1]): AssistantToolDef[] {
  const { kind } = mode;
  const without = (names: ReadonlySet<string>) => (tool: AssistantToolDef) => !names.has(tool.function.name);
  let tools: AssistantToolDef[] = grants.adminGrant
    ? [...CONVERSATION_ASSISTANT_TOOLS, ...ADMIN_ASSISTANT_TOOLS]
    : CONVERSATION_ASSISTANT_TOOLS;
  if (!mode.webSearch) tools = withoutWebSearch(tools);
  if (mode.memory !== "write") tools = tools.filter(without(MEMORY_TOOLS));
  if (!mode.journal) tools = tools.filter(without(JOURNAL_TOOLS));
  if (kind !== "conversation") tools = tools.filter(without(CONVERSATION_ONLY_TOOLS));
  if (kind === "routine" || kind === "reminder" || kind === "recurring_reminder") {
    tools = tools.filter(without(WAITS_FOR_USER_TOOLS));
  }
  if (kind === "routine") tools = tools.filter(without(ROUTINE_EXCLUDED_TOOLS));
  if (kind === "routine" && !mode.routineStartedByOwner) tools = tools.filter(without(ROUTINE_OWNER_STARTED_TOOLS));
  if (kind === "routine" || kind === "mention") tools = tools.filter(without(REMINDER_TOOLS));
  if (kind === "reminder" || kind === "recurring_reminder") tools = tools.filter(without(REMINDER_WRITE_TOOLS));
  // The guarded tools of a background turn take the memory that allows them
  // (`authorized_by`); a recurring reminder's grants decide instead.
  if (kind === "wake") tools = proactiveToolSet(tools);
  else if (kind === "recurring_reminder") tools = proactiveToolSet(tools, { reminderGrants: mode.reminderGrants });
  // A mention runs on the shared surface of one project, so a reader's
  // mention is offered read tools only (plus comments when allowed). Chat
  // conversations stay cross-project: there the per-call capability gate in
  // executeTool refuses writes in read-only projects.
  if (grants.readerAccess && kind === "mention") tools = readerToolSet(tools, grants.readerAccess.canComment);
  return tools;
}

/** Why a turn that answers on the forge cannot use a `membersOnly` tool. */
const FORGE_REPLY_REFUSAL =
  "Your answer is posted on the forge, outside minddy, so you cannot read what only the project's members see. Do not retry.";

const DOCUMENTATION_REFUSAL = "Only public documentation help is available in this conversation.";

/** Why a routine run cannot use an administrative or outward tool (MIN-1106). */
const ROUTINE_EXCLUDED_REFUSAL =
  "A routine cannot do this: it runs unattended, so it does not administer the project or the account, act on pull requests, reply publicly or set up outside connections. Leave it to the owner with notify_me.";

/** Why an occurrence another person's action triggered cannot use the owner's connections (MIN-1172). */
const ROUTINE_TRIGGERED_REFUSAL =
  "This occurrence was triggered by an event, not started by the routine's owner, so it cannot use the owner's MCP connections. Do not retry: state in your result which step needed a connection and was not done, and tell the owner with notify_me.";

/** Why a routine run cannot use a tool that waits for the user. */
export const UNATTENDED_REFUSAL =
  "This routine runs unattended: nobody can answer or review. Make the reasonable choice and state it in your result, or leave the decision to the owner with notify_me.";

/**
 * Reminders (MIN-923) are set and cancelled only at the user's request in a
 * conversation with Numo. A routine or a mention runs on other people's
 * words, and a mention replies on a shared thread, so neither sees them.
 */
function reminderToolRefusal(mode: TurnToolMode, toolName: string): string | null {
  if (!REMINDER_TOOLS.has(toolName)) return null;
  if (mode.kind === "routine" || mode.kind === "mention") {
    return `${toolName} is not available here: reminders are set, listed and cancelled only in a conversation with the user. Do not retry.`;
  }
  if (REMINDER_WRITE_TOOLS.has(toolName) && mode.kind !== "conversation") {
    return `${toolName} is not available in this turn: reminders are set and cancelled only when the user asks in a conversation. Do not retry.`;
  }
  return null;
}

/** What a one-off reminder's unattended turn refuses, with the reason the model reads. */
function oneOffReminderRefusal(toolName: string): string | null {
  if (WAITS_FOR_USER_TOOLS.has(toolName)) {
    return `${toolName} is not available: this reminder turn runs unattended and nobody can answer. Decide, or leave it to the user in your reply.`;
  }
  if (numoToolPolicy(toolName)?.sensitive) {
    return `${toolName} is refused in a reminder turn: it needs the user. Say in your reply what you would do and leave it to them.`;
  }
  return null;
}

/**
 * Why this turn may not run a tool at all, whatever its arguments, or null.
 * `executeTool` asks before anything else; the project, the role and the
 * background guard are checked per call after it.
 */
export function turnToolRefusal(mode: TurnToolMode, toolName: string): string | null {
  const reminder = reminderToolRefusal(mode, toolName);
  if (reminder) return reminder;
  if (mode.kind !== "conversation" && mode.kind !== "documentation" && CONVERSATION_ONLY_TOOLS.has(toolName)) {
    return `${toolName} is not available here: it runs only when the user asks in a conversation with you. Do not retry; say what is left for them to ask.`;
  }
  if (mode.repliesOnForge && MEMBERS_ONLY_TOOLS.has(toolName)) return FORGE_REPLY_REFUSAL;
  switch (mode.kind) {
    case "documentation":
      return toolName === "get_help" ? null : DOCUMENTATION_REFUSAL;
    case "reminder":
      return oneOffReminderRefusal(toolName);
    case "wake":
    case "recurring_reminder":
      return proactiveExclusion(toolName);
    case "routine":
      if (WAITS_FOR_USER_TOOLS.has(toolName)) return UNATTENDED_REFUSAL;
      if (ROUTINE_EXCLUDED_TOOLS.has(toolName)) return ROUTINE_EXCLUDED_REFUSAL;
      return ROUTINE_OWNER_STARTED_TOOLS.has(toolName) && !mode.routineStartedByOwner ? ROUTINE_TRIGGERED_REFUSAL : null;
    default:
      return null;
  }
}
