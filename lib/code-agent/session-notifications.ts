import { codeSessionHref } from "@/lib/app-urls";
import type { DesktopLocalNotificationPayload } from "@/lib/desktop/local-notification";
import { CODE_AGENT_CLI_LABELS } from "./capabilities";
import type { CodeEvent } from "./events";
import type { CodeSession } from "./sessions";

/**
 * The desktop app's banners for the code agent sessions it runs (MIN-1132):
 * one when a turn ends, and one when the CLI waits for an answer or a
 * permission. They show only while the window does not have the focus.
 */

/** Past this age an event is history, replayed after a reload or a reconnection. */
export const CODE_NOTICE_FRESH_MS = 60_000;
const TITLE_MAX = 120;
const BODY_MAX = 300;

/** The strings a banner needs, already translated. */
export interface CodeNoticeText {
  finished(cli: string): string;
  failed(cli: string): string;
  approval(tool: string): string;
}

type NoticeEvent = Extract<CodeEvent, { type: "turn_finished" | "question" | "approval" }>;

/** Events after which a banner about the session has nothing left to say. */
const SUPERSEDES = new Set<CodeEvent["type"]>([
  "user_message", "turn_started", "turn_finished", "question_answered", "approval_resolved",
]);

/** A sub-agent's end is part of its turn; what it asks still needs the person. */
function isNotice(event: CodeEvent): event is NoticeEvent {
  if (event.type === "question" || event.type === "approval") return true;
  return event.type === "turn_finished" && !event.parent && event.reason !== "interrupted";
}

function clip(text: string, max: number): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

/** Opens the conversation where it is listed: in its issue, or in the assistant. */
export function codeSessionTarget(session: Pick<CodeSession, "id" | "origin" | "issueId" | "projectId">): string {
  return session.origin === "issue" && session.issueId && session.projectId
    ? codeSessionHref(session.id, { project: session.projectId, issue: { id: session.issueId } })
    : codeSessionHref(session.id);
}

function noticeOf(session: CodeSession, event: NoticeEvent, text: CodeNoticeText): DesktopLocalNotificationPayload {
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  const body = event.type === "question" ? event.questions[0].question
    : event.type === "approval" ? text.approval(event.tool)
    : event.reason === "error" ? text.failed(cli) : text.finished(cli);
  return {
    id: `code:${session.id}:${event.seq}`,
    title: clip(session.title ?? "", TITLE_MAX) || cli,
    body: clip(body, BODY_MAX),
    target: codeSessionTarget(session),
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

/** Turns the events of the recorded sessions into banners, at most one per session. */
export class CodeSessionNotifier {
  private readonly shown = new Map<string, string>();
  private readonly seen = new Map<string, number>();

  constructor(private readonly deps: CodeNotifierDeps) {}

  readonly receive = (session: CodeSession, events: readonly CodeEvent[]): void => {
    const from = this.seen.get(session.id) ?? -1;
    const fresh = events.filter((event) => event.seq > from);
    if (fresh.length === 0) return;
    this.seen.set(session.id, Math.max(...fresh.map((event) => event.seq)));

    let notice: NoticeEvent | null = null;
    let superseded = false;
    for (const event of fresh) {
      const subagentTurn = event.parent && (event.type === "turn_started" || event.type === "turn_finished");
      if (SUPERSEDES.has(event.type) && !subagentTurn) {
        notice = null;
        superseded = true;
      }
      if (isNotice(event)) notice = event;
    }
    if (superseded) this.dismiss(session.id);

    const now = this.deps.now?.() ?? Date.now();
    if (!notice || this.deps.focused() || now - Date.parse(notice.at) > CODE_NOTICE_FRESH_MS) return;
    const payload = noticeOf(session, notice, this.deps.text());
    this.shown.set(session.id, payload.id);
    this.deps.show(payload);
  };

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
