import "server-only";
import type { AdminGrant } from "../admin-tools";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TurnToolMode } from "@/lib/server/numo/turn-tool-access";
import type { IssueStatusValue } from "@/lib/issue-validation";

// ── Tool execution ─────────────────────────────────────────────────────
// Reads go through the user's RLS client (tenant isolation for free); writes
// go through the Phase-1 lib/server/* mutation cores (service client) with
// actorId = the requesting user, AFTER an explicit getProjectAccess check —
// every event/notification stays attributed to the human who asked.

export interface ToolContext {
  /** What this turn may do with its tools: its kind and grants (turn-tool-access.ts). */
  mode: TurnToolMode;
  /** Cancels the database transport of project and issue listing tools. */
  readAbortSignal?: AbortSignal;
  /**
   * The project the turn was opened from. Context only: every project tool
   * names its own target in `project_id`.
   */
  projectId: string | null;
  userId: string;
  /** Model of the current generation — Numo's PR comments carry it in their signature. */
  model?: string;
  /** The feedback post a @Numo feedback comment is on — the feedback tools
      default to it when the model omits feedback_post_id. Null otherwise. */
  feedbackPostId?: string | null;
  /** RLS client bound to the user's session (reads). */
  supabase: SupabaseClient;
  /** Service client (auth admin lookups). */
  service: SupabaseClient;
  locale: string;
  /** User or routine IANA timezone used for calendar-bound cycle resolution. */
  timezone?: string;
  /** Landing status for issues Numo creates without an explicit status —
      the user's Account → Preferences choice. Defaults to 'triage'. */
  numoDefaultStatus?: IssueStatusValue;
  /**
   * The ledger run the `web_search` lines of this turn attach to, and the
   * counter (mutated) that caps its searches. Whether the turn offers web
   * search at all is `mode.webSearch`.
   */
  webSearch?: WebSearchTurn;
  /** Conversation for the turn (ledger drill-down). Null outside chat. */
  conversationId?: string | null;
  /** Durable parent turn and current call correlation for delegated workers. */
  turnId?: string;
  toolCallId?: string;
  /** Shared ceiling and routine identity of the durable Numo operation. */
  operationBudgetUsd?: number | null;
  operationBudgetPercent?: number | null;
  /**
   * The administrator session this turn was admitted from (MIN-829), or the
   * background grant of an admin account's background turn (MIN-944). Every
   * admin tool re-verifies it before running.
   */
  adminGrant?: AdminGrant | null;
  /**
   * Called after a journal entry was written or closed in this turn: the
   * turn then rewrites Numo's word on the home page once it ends (MIN-930).
   */
  onJournalChange?: () => void;
}

/** Web search in one turn (one Numo answer, one @Numo reply). */
interface WebSearchTurn {
  runId: string;
  /** Searches already made this turn: the cap's count and the ledger `seq`. */
  used: number;
}

export interface ToolExecution {
  result: unknown;
  success: boolean;
  /**
   * What the MODEL reads back, when it is not what the screen shows. A seed
   * proposal (MIN-173) holds forty titles with their descriptions: the thread
   * displays them, while the model has just written them and has nothing
   * more to do with them. `result` goes to the browser and the message
   * metadata, `modelResult` to the conversation history.
   */
  modelResult?: unknown;
  /**
   * The live secrets `result` carries, such as a board's SSO secret
   * (MIN-343). They reach the browser with the live result and nowhere else:
   * the loop replaces them before writing `assistant_messages` and before
   * handing back to the model. A secret left in the history would be sent to
   * the provider on every turn, readable in the database and repeated in the
   * account export, for a value used once under its owner's eyes. The model
   * never sees the value, so it cannot copy it into its answer: the screen
   * shows it (`SecretCallout`), and the prompt says so.
   */
  secrets?: string[];
  /**
   * The turn ends here and hands over to the user, as `ask_user` does:
   * nothing the loop could chain is useful until they answer what this
   * result shows them.
   */
  pause?: boolean;
}
