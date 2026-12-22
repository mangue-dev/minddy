import type { ReasoningLevel } from "./agent-reasoning";
import type { ObjectiveStatus } from "./objective-validation";
import type { ResourceInput } from "./types";
import type { IssueStatus } from "./issue-constants";
import type { SelfHostingHelpContext } from "./self-hosting-help-context";

export type ConversationStatus = "idle" | "generating" | "error";
export type NumoTurnStatus =
  | "queued"
  | "running"
  | "waiting_input"
  | "stopping"
  | "stopped"
  | "retryable"
  | "reconciling"
  | "completed"
  | "failed";

export interface NumoTurnActivity {
  id: string;
  seq: number;
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface Conversation {
  id: string;
  project_id: string | null;
  user_id: string;
  title: string | null;
  status: ConversationStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  /** Joined project name, present on list responses in global mode. */
  project?: { name: string } | null;
}

export interface NumoConversation extends Omit<Conversation, "user_id"> {
  user_id: string | null;
  source: "assistant";
  /** The assistant conversation row behind the common Numo identity. */
  legacy_id: string;
  archived_at: string | null;
  pinned_at: string | null;
  last_read_at: string | null;
  /** Time of Numo's latest answer; null while the conversation has none. */
  last_answer_at: string | null;
  /**
   * Time of the latest message of any role, or the creation while there is
   * none. The history orders and dates conversations by it, not by
   * `updated_at`, which background writes move.
   */
  last_activity_at: string;
  /** Provider of the conversation (MIN-826); null follows Numo's default provider. */
  provider?: string | null;
  /** Explicit conversation choice; null follows the account default. */
  model?: string | null;
  /** Explicit conversation choice; null follows the default reasoning level. */
  reasoning_level?: ReasoningLevel | null;
}

export interface NumoMessage extends AssistantMessage {
  source: "assistant";
  kind: "message" | "action";
  turn_id: string | null;
}

export interface NumoConversationDetail {
  conversation: NumoConversation;
  messages: NumoMessage[];
  actions: NumoMessage[];
  turns: Array<{
    id: string; conversation_id: string; run_id: string;
    status: NumoTurnStatus; model: string | null;
    reasoning_level: string | null; initiated_by: string | null;
    cost_usd: number; outcome: string | null; error_message: string | null;
    started_at: string | null; completed_at: string | null;
    created_at: string; updated_at: string;
  }>;
  /** Trigger provenance when this conversation is a routine occurrence. */
  routine_occurrence?: {
    id: string;
    routine_id: string;
    origin: "scheduled" | "manual" | "event" | "database";
    event_id?: number | null;
    subject_id?: string | null;
    subject_type?: "issue" | "page" | "feedback" | null;
    scheduled_for: string | null;
    created_at: string;
  } | null;
}

export interface NumoConversationPatch {
  title?: string | null;
  pinned?: boolean;
  archived?: boolean;
  read?: boolean;
  /** Provider of the conversation (MIN-826); null follows Numo's default provider. */
  provider?: string | null;
  model?: string | null;
  /** Null follows the instance assistant reasoning default. */
  reasoningLevel?: ReasoningLevel | null;
}

export interface AssistantToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
  /**
   * Provider data echoed back with the call on the next round: Gemini 3 puts
   * its `thought_signature` here and rejects a later round without it.
   */
  extra_content?: unknown;
}

export interface AssistantMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string | null;
  tool_calls: AssistantToolCall[] | null;
  tool_call_id: string | null;
  tool_name: string | null;
  /** On user messages, `metadata.attachments` carries the files sent with the
      message (AttachmentInput[] shape) — chat files have no DB row. */
  metadata: Record<string, unknown>;
  /**
   * The page context the message was sent with (open issue, objective…),
   * persisted so the chat can render a context badge above the user bubble.
   * Only set on user messages sent from a contextual surface; null otherwise.
   */
  context?: AssistantPageContext | null;
  created_at: string;
}

/** What a pinned pill can refer to. */
export const ASSISTANT_PINNED_KINDS = ["issue", "project", "member", "objective", "page"] as const;

/**
 * A context element chosen by hand (the composer's @ button): an issue, a
 * project, a team member, an objective or a page. The label comes from the
 * client, so Numo can name the element without resolving its id again.
 */
export interface AssistantPinnedContext {
  /** Validated project provenance of the referenced resource. */
  projectId?: string;
  kind: (typeof ASSISTANT_PINNED_KINDS)[number];
  id: string;
  /** What the pill displays, such as "MIN-42", "minddy" or a member's name. */
  label: string;
  /** Secondary detail: issue title, member email. */
  detail?: string;
  /** Members: the portrait seed (public.user_avatars), which is not always
   *  the user id: inferring it would show another face. */
  avatarSeed?: string;
  /** Objectives: their color, worn by their target here as everywhere else. */
  color?: string | null;
  /** Objectives: their status, shown instead of the target (MIN-785). */
  objectiveStatus?: ObjectiveStatus;
  /** Wiki pages: their emoji, when they have one. */
  icon?: string | null;
}

/** What an "@" mention in a message can name. */
export const ASSISTANT_MENTION_TYPES = ["member", "project", "issue", "objective", "page"] as const;

/**
 * An "@" mention written in the message (team member, project, issue,
 * objective or page), resolved while typing. Persisted on the user message's
 * `metadata.mentions`: it restores the pill in the bubble and tells Numo
 * exactly what the name refers to.
 */
export interface AssistantMention {
  projectId?: string;
  type: (typeof ASSISTANT_MENTION_TYPES)[number];
  id: string;
  /** The text written after the “@” in the message. */
  label: string;
  /** Zero-based occurrence of this exact token label in a persisted prompt. */
  occurrence?: number;
  /** Members: the portrait seed — see AssistantPinnedContext.avatarSeed. */
  avatarSeed?: string;
  /** Objectives: their color; see AssistantPinnedContext.color. */
  color?: string | null;
  /** Wiki pages: their emoji (MIN-273). */
  icon?: string | null;
  /** Issues: workflow state captured for immediate rendering; live sources
      win. Objectives: the issue state their status borrows (MIN-785). */
  status?: IssueStatus;
}

/** A repository skill explicitly attached to one Numo message. */
export interface AssistantSkillSelection {
  projectId?: string;
  /** Repository-relative SKILL.md entrypoint; it is the stable selection id. */
  path: string;
  name: string;
  description: string;
}

/**
 * Structured "what the user is currently looking at" context, attached to a
 * chat request so Numo can resolve deictic references ("this ticket", "this
 * view") to a concrete issue/board without guessing. Derived ambiently from
 * the page the user is on. Plain opens with no surface leave it undefined.
 * Client-set, server-validated.
 */
export interface AssistantPageContext {
  /** Public guide context; this surface only permits documentation help. */
  documentation?: { articleId: string | null; locale: string; selfHosting?: SelfHostingHelpContext };
  projectId?: string;
  /** The account-level inbox is the current ambient surface. */
  inbox?: true;
  /** The settings surface the assistant was opened from. */
  settings?: "account" | "project";
  /** The admin dashboard tab the assistant was opened from (MIN-829). */
  admin?: "accounts" | "costs" | "ai" | "instance" | "variables";
  /**
   * Context pinned by hand from the composer (@ button), as opposed to the
   * rest of this object, inferred from the page. It survives navigation: the
   * user chose it, not the page.
   */
  pinned?: AssistantPinnedContext[];
  /** Legacy (pre views-v2): the board tab the message was sent from. No longer
      populated — kept so old persisted messages still render their badge. */
  onglet?: "my" | "all";
  /** The issue open in the side panel (or selected in triage), when any. */
  issueId?: string;
  /** Issues selected for a bulk assistant request. */
  issueIds?: string[];
  /** Project provenance aligned with issueIds, resolved by the server. */
  issueProjectIds?: string[];
  issueIdentifiers?: string[];
  issueTitles?: string[];
  /** Human identifier ("MIND-42") — used for the context badge. */
  issueIdentifier?: string;
  issueTitle?: string;
  /** The objective whose filtered board is displayed, when any. */
  objectiveId?: string;
  objectiveName?: string;
  /** Its color — what its target wears on the context pill. */
  objectiveColor?: string | null;
  /** Its status, whose glyph the context pill shows (MIN-785). */
  objectiveStatus?: ObjectiveStatus;
  /** The feedback post open in the team dashboard, when any (MIN-52). */
  feedbackId?: string;
  feedbackTitle?: string;
  /** The routine open in the Agents page's Routines tab, when any (MIN-185). */
  routineId?: string;
  routineTitle?: string;
  /** The code agent conversation open on the Agents page, when any (MIN-1253). */
  codeSessionId?: string;
  codeSessionTitle?: string;
  /**
   * Sent from the routines home composer (MIN-983): the user describes a
   * routine to set up, not a task to do once.
   */
  newRoutine?: true;
  /** Canonical Minddy pull-request row. Unlike `prRunId`, this also exists for
      human pull requests and survives worker changes. */
  pullRequestId?: string;
  prNumber?: number;
  prState?: string;
  /** Selected head/base refs retained with the voluntary request. */
  prHeadRef?: string;
  prBaseRef?: string;
  /** Canonical agent run id backing the PR — what read_pull_request resolves. */
  prRunId?: string;
  /** Historical worker explicitly selected for continuation through Numo. */
  codeWorkerRunId?: string;
  /** The saved kanban view currently selected on the board, when any. */
  viewId?: string;
  viewName?: string;
  /** The cycle displayed in cycle mode (MIN-32), when any. */
  cycleId?: string;
  /** Human date-range label ("Jul 6–19"), used for the context badge. */
  cycleLabel?: string;
  /**
   * The open wiki page (MIN-273). The title travels with the id so the pill
   * shows it without reading the page again, and Numo can name the page
   * before its first tool call.
   */
  pageId?: string;
  pageTitle?: string;
  pageIcon?: string | null;
  /**
   * Client-only hint that the open page is a database, so the empty composer
   * offers database suggestions. The chat route never forwards it: the server
   * derives `pageIsDatabase` on its own.
   */
  pageDatabase?: true;
  /**
   * Set by the server, never read from the request: the open page is a
   * database, so "a view" means one of its saved views, not a board view.
   */
  pageIsDatabase?: boolean;
  /**
   * A passage the user selected in an editor and handed to Numo ("Ask Numo"
   * in the selection toolbar). It belongs to the message being written: the
   * composer drops it once that message is sent. Normalized and capped by
   * `normalizeSelectionText` on both sides (lib/assistant-selection.ts).
   */
  selection?: AssistantSelectionContext;
  /**
   * Records the user selected together on a list surface (MIN-873), all of
   * one kind. Tickets keep their own `issueIds` lists.
   */
  selectedItems?: AssistantSelectedItem[];
}

/**
 * One record of a group selected on a list surface other than an issue board
 * (MIN-873): feedback posts, routines, objectives or wiki pages. The label is
 * the record's title, so Numo can name it before its first tool call.
 */
export interface AssistantSelectedItem {
  kind: AssistantSelectedItemKind;
  id: string;
  label: string;
}

export const ASSISTANT_SELECTED_ITEM_KINDS = ["feedback", "routine", "objective", "page"] as const;

export type AssistantSelectedItemKind = (typeof ASSISTANT_SELECTED_ITEM_KINDS)[number];

/** The quoted passage of `AssistantPageContext.selection`. */
interface AssistantSelectionContext {
  text: string;
}

/** The intent sources a client may send to the chat route. */
export const CLIENT_NUMO_INTENT_SOURCES = [
  "home",
  "issue",
  "objective",
  "feedback",
  "page",
  "scratchpad",
  "pull_request",
  "bulk",
] as const;

/** Where a voluntary request entered Numo. This is product context, not an
 * execution choice: repository work is still delegated by Numo itself. */
export type NumoIntentSource =
  | (typeof CLIENT_NUMO_INTENT_SOURCES)[number]
  // The rest are set by the server only.
  | "code_worker"
  | "routine"
  /** Background Numo (MIN-929): a wake on workspace events, never a client gesture. */
  | "background"
  /** A reminder the user asked Numo for (MIN-923) whose condition was met. */
  | "reminder";

export const NUMO_INTENT_ACTIONS = [
  "discuss",
  "implement",
  "plan",
  "verify",
  "custom",
  "review",
  "fix",
  "promote",
] as const;

/** The distinction the originating action promised to preserve. */
export type NumoIntentAction = (typeof NUMO_INTENT_ACTIONS)[number];

/**
 * The single client-side entry contract for a voluntary Numo request.
 *
 * Every source supplies the original wording plus structured source context.
 * Model selection, Minddy tools and code-worker delegation remain decisions of
 * the common conversation runtime rather than fields on this payload.
 */
export interface NumoIntent {
  source: NumoIntentSource;
  action: NumoIntentAction;
  projectId: string | null;
  /** Omit when the gesture only opens the shared composer with source context. */
  prompt?: string;
  pageContext?: AssistantPageContext;
  mentions?: AssistantMention[];
  attachments?: ResourceInput[];
}

// Request body for chat endpoint
export interface AssistantChatRequest {
  /** Idempotency key for one user intent. Reuse it when the same POST is retried. */
  requestId?: string;
  /** Identity reserved by the browser before the first response headers arrive. */
  newConversationId?: string;
  conversationId?: string;
  projectId?: string;
  message: string;
  /** Voluntary entry provenance, persisted with the user message. */
  intent?: Pick<NumoIntent, "source" | "action">;
  /**
   * The version of Numo's Home summary this first message answers (MIN-933):
   * the new conversation opens with it as Numo's first message.
   */
  homeBriefId?: string;
  /** Exact pending delegated-worker question answered by this card submission. */
  workerInput?: {
    parentTurnId: string;
    runId: string;
    questionId: string;
  };
  /** Conversation provider (MIN-826): `minddy` or a credential provider; null follows the Numo default. */
  provider?: string | null;
  /** Model selected for this conversation; omitted/null follows its default. */
  model?: string | null;
  /** Reasoning selected for this conversation; omitted/null follows its default. */
  reasoningLevel?: ReasoningLevel | null;
  /**
   * What the user is currently viewing (open issue, objective, page).
   * Injected into the prompt so Numo can resolve "this issue" precisely.
   * Carried on the messages of the originating session.
   */
  pageContext?: AssistantPageContext;
  /**
   * Files already uploaded to the `attachments` bucket under `chat/{uid}/…`
   * (AttachmentInput[] shape) — validated server-side against that prefix and
   * persisted on the user message's metadata.
   */
  attachments?: Array<{
    storage_path: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
  }>;
  /**
   * The "@" mentions written in the message, resolved by the client.
   * Persisted on the message metadata and given to Numo as name → id lines.
   */
  mentions?: AssistantMention[];
  /** Repository entrypoints selected through the slash or add menu. */
  skillPaths?: string[];
  skills?: AssistantSkillSelection[];
  /**
   * The browser's IANA zone (MIN-185). Without it, "create a routine every
   * Monday at 1 p.m." would silently run in UTC, which nobody notices until
   * the routine runs. Only the client knows it.
   */
  timezone?: string;
}
