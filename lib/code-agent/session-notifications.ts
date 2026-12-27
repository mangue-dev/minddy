import { agentSessionHref } from "@/lib/app-urls";
import type { DesktopLocalNotificationPayload } from "@/lib/desktop/local-notification";
import { CODE_AGENT_CLI_LABELS } from "./capabilities";
import type { CodeEvent } from "./events";
import type { CodeSession, CodeSessionActivity } from "./sessions";

/**
 * What minddy says when a code agent hands a conversation back (MIN-1132):
 * its turn ended, or the CLI waits for an answer or a permission. The desktop
 * app shows it as a banner while its window does not have the focus, for the
 * sessions it runs and for those of the owner's other machines (MIN-1304).
 * When the person is not at that computer, the server pushes the same words to
 * the device they are using (`lib/server/code-sessions/notices.ts`).
 */

/** Past this age an event is history, replayed after a reload or a reconnection. */
export const CODE_NOTICE_FRESH_MS = 60_000;
/** A conversation handed back longer ago, while this computer slept, shows its unread dot only. */
export const CODE_REMOTE_NOTICE_FRESH_MS = 10 * 60_000;
const TITLE_MAX = 120;
const BODY_MAX = 300;

/** The strings a banner needs, already translated. */
export interface CodeNoticeText {
  finished(cli: string): string;
  failed(cli: string): string;
  approval(tool: string): string;
}

export type CodeNoticeEvent = Extract<CodeEvent, { type: "turn_finished" | "question" | "approval" }>;

/** Events after which a banner about the session has nothing left to say. */
const SUPERSEDES = new Set<CodeEvent["type"]>([
  "user_message", "turn_started", "turn_finished", "question_answered", "approval_resolved",
]);

/** The kinds that decide what the last notice of a conversation is. */
export const CODE_NOTICE_KINDS: readonly CodeEvent["type"][] = [...SUPERSEDES, "question", "approval"];

/** A sub-agent's end is part of its turn; what it asks still needs the person. */
function isNotice(event: CodeEvent): event is CodeNoticeEvent {
  if (event.type === "question" || event.type === "approval") return true;
  return event.type === "turn_finished" && !event.parent && event.reason !== "interrupted";
}

function clip(text: string, max: number): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

/** What these events, in order, leave to say, and whether they made an earlier notice pointless. */
export function lastCodeNotice(events: readonly CodeEvent[]): { notice: CodeNoticeEvent | null; superseded: boolean } {
  let notice: CodeNoticeEvent | null = null;
  let superseded = false;
  for (const event of events) {
    const subagentTurn = event.parent && (event.type === "turn_started" || event.type === "turn_finished");
    if (SUPERSEDES.has(event.type) && !subagentTurn) {
      notice = null;
      superseded = true;
    }
    if (isNotice(event)) notice = event;
  }
  return { notice, superseded };
}

/** The words of a notice and the conversation it opens. */
export function codeNoticePayload(session: Pick<CodeSession, "id" | "cli" | "title">, event: CodeNoticeEvent,
  text: CodeNoticeText): DesktopLocalNotificationPayload & { target: string } {
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  const body = event.type === "question" ? event.questions[0].question
    : event.type === "approval" ? text.approval(event.tool)
    : event.reason === "error" ? text.failed(cli) : text.finished(cli);
  return {
    id: `code:${session.id}:${event.seq}`,
    title: clip(session.title ?? "", TITLE_MAX) || cli,
    body: clip(body, BODY_MAX),
    // The Agents page lists every conversation, those of an issue included.
    target: agentSessionHref(session.id),
  };
}

export interface CodeNotifierDeps {
  show(payload: DesktopLocalNotificationPayload): void;
  dismiss(id: string): void;
  /** The person is in the app: it shows what happens by itself. */
  focused(): boolean;
  text(): CodeNoticeText;
  now?(): number;
}

/** Turns what the sessions say into banners, at most one per session. */
export class CodeSessionNotifier {
  private readonly shown = new Map<string, string>();
  private readonly seen = new Map<string, number>();

  constructor(private readonly deps: CodeNotifierDeps) {}

  readonly receive = (session: CodeSession, events: readonly CodeEvent[]): void => {
    const from = this.seen.get(session.id) ?? -1;
    const fresh = events.filter((event) => event.seq > from);
    if (fresh.length === 0) return;
    this.seen.set(session.id, Math.max(...fresh.map((event) => event.seq)));

    const { notice, superseded } = lastCodeNotice(fresh);
    if (superseded) this.dismiss(session.id);
    const now = this.deps.now?.() ?? Date.now();
    if (notice && now - Date.parse(notice.at) <= CODE_NOTICE_FRESH_MS) this.show(session, notice);
  };

  /**
   * A session that runs on another machine was handed back. Its event may be
   * older than that: a command left in the background ran on after the turn.
   */
  readonly announce = (session: CodeSession, notice: CodeNoticeEvent): void => {
    if (notice.seq <= (this.seen.get(session.id) ?? -1)) return;
    this.seen.set(session.id, notice.seq);
    this.dismiss(session.id);
    this.show(session, notice);
  };

  /** The person saw the conversation, here or on another device. */
  readonly read = (sessionId: string): void => this.dismiss(sessionId);

  private show(session: CodeSession, notice: CodeNoticeEvent): void {
    if (this.deps.focused()) return;
    const payload = codeNoticePayload(session, notice, this.deps.text());
    this.shown.set(session.id, payload.id);
    this.deps.show(payload);
  }

  /** The account left, or the page goes away. */
  dismissAll(): void {
    for (const sessionId of this.shown.keys()) this.dismiss(sessionId);
  }

  private dismiss(sessionId: string): void {
    const id = this.shown.get(sessionId);
    if (!id) return;
    this.shown.delete(sessionId);
    this.deps.dismiss(id);
  }
}

export interface CodeActivityContext {
  now: number;
  /** A chat of this window shows the conversation. */
  onScreen(sessionId: string): boolean;
  /** This computer runs the session: its own events say what happens. */
  recorded(sessionId: string): boolean;
}

/**
 * Compares each reading of the account's activity with the one before
 * (MIN-1304): which conversations another machine handed back, and which ones
 * were read on another device. The first reading is a state, not news.
 */
export class CodeActivityWatcher {
  private previous: ReadonlyMap<string, CodeSessionActivity> | null = null;

  next(sessions: readonly CodeSessionActivity[], context: CodeActivityContext): { handedBack: string[]; read: string[] } {
    const before = this.previous;
    const current = new Map(sessions.map((session) => [session.id, session]));
    this.previous = current;
    if (!before) return { handedBack: [], read: [] };

    const handedBack = sessions.filter((session) => session.unread && session.unreadSince !== null
      && session.unreadSince !== before.get(session.id)?.unreadSince
      && context.now - Date.parse(session.unreadSince) <= CODE_REMOTE_NOTICE_FRESH_MS
      && !context.recorded(session.id)).map((session) => session.id);
    const read = [...before.values()].filter(({ id, unread, status }) => {
      const now = current.get(id);
      // A chat behind another window marks its conversation read, yet nobody looked at it.
      if (unread && !now?.unread && !context.onScreen(id)) return true;
      // Answered from another device.
      return now?.status === "running" && status !== "running" && !context.recorded(id);
    }).map((session) => session.id);
    return { handedBack, read };
  }
}
