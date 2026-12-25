import type { AssistantMessage } from "./assistant-types";
import { assistantMessageReasoning } from "./assistant-reasoning";

/**
 * Splits Numo's thread into turns: what Numo did before answering
 * (narration, tool calls) folds into a “Worked for X” accordion, and only the
 * final answer stays visible below it. The user follows the work, then reads
 * the answer.
 *
 * A turn is a user message, then everything Numo produces up to its answer.
 * User messages stay visible and separate turns, with two exceptions: the
 * answer to an ask_user question continues the same turn (Numo only paused),
 * so asking a question never opens a second accordion, and a message the
 * caller says joined the running turn (`joinsTurn`) is a step of it.
 */

export type AssistantTurn = {
  kind: "turn";
  /**
   * Stable for the whole turn (taken from the user message that opens it), so
   * the same accordion instance lives from the work to the answer and closes
   * with its animation. Prefixed, because the opening message renders as a
   * sibling block keyed by its own id.
   */
  key: string;
  /** The turn's intermediate messages, folded into the accordion. */
  work: AssistantMessage[];
  /** The answer that ends the turn, shown under the accordion (`null` until it arrives). */
  summary: AssistantMessage | null;
  /** ISO start of the turn: when the user sent, not Numo's first step. */
  startedAt: string;
  /** ISO end, or `null` while the turn runs (live timer). */
  endedAt: string | null;
  active: boolean;
};

export type AssistantBlock =
  | { kind: "message"; message: AssistantMessage }
  | AssistantTurn;

/** Messages the thread does not show, neither as work nor as an answer. */
function isHidden(m: AssistantMessage): boolean {
  return m.role === "tool" || m.role === "system";
}

/**
 * Tools whose call ends a turn even without text, handing back to the user:
 * a seed proposal (`propose_backlog`, MIN-173) waits for the user to create
 * it, so it stays on screen under the accordion instead of folding.
 *
 * Narrower than `WAITS_FOR_USER_TOOL_NAMES` on purpose: `ask_user`
 * also waits for the user, but a question is a pause inside the work, not
 * its end. The answer continues the same turn (see `answersAskUser`), so the
 * whole exchange shares one accordion.
 */
const HANDS_BACK = new Set(["propose_backlog"]);

/**
 * Whether a user message coming right after `prev` answers an `ask_user`
 * question: it does when `prev` is an assistant message with an `ask_user`
 * call. The server loop resumes on that answer, and the shell shows it in
 * the ask_user line instead of a bubble.
 */
export function answersAskUser(prev: AssistantMessage | null): boolean {
  return (
    prev?.role === "assistant" &&
    (prev.tool_calls ?? []).some((tc) => tc.function.name === "ask_user")
  );
}

function closesTurn(m: AssistantMessage, running: boolean): boolean {
  if (m.role !== "assistant") return false;
  const calls = m.tool_calls ?? [];
  if (calls.some((tc) => HANDS_BACK.has(tc.function.name))) return true;
  // While the turn runs, text that comes with tool calls introduces them: it
  // is work, not an answer that would leave the accordion and come back.
  return Boolean(m.content?.trim()) && !(running && calls.length > 0);
}

/**
 * Ids of the messages that get a Copy button: a turn's answer, the message
 * left alone under the folded “Worked for X” accordion. Folded messages get
 * none: they are intermediate work, not an answer to take away.
 *
 * A running turn gets none either. While tools run, the latest text sits in
 * the answer's position although it is only narration, so the button would
 * jump from message to message before landing on the real answer.
 */
export function copyableMessageIds(blocks: AssistantBlock[]): Set<string> {
  const ids = new Set<string>();
  for (const block of blocks) {
    if (block.kind === "message") {
      const m = block.message;
      if (m.role === "assistant" && m.content) ids.add(m.id);
    } else if (!block.active && block.summary?.content) {
      ids.add(block.summary.id);
    }
  }
  return ids;
}

/**
 * Whether an answer reached without any work still shows how long it took
 * (MIN-1326): only a reply of a single line goes without its header, so the
 * header of a running turn does not leave for an answer worth reading.
 */
export function answerKeepsWorkHeader(answer: AssistantMessage | null): boolean {
  return answer?.content?.trim().includes("\n") ?? false;
}

export function buildAssistantBlocks(
  messages: AssistantMessage[],
  options: {
    /** Numo is working: the last turn is active (accordion open, live timer). */
    active?: boolean;
    /**
     * The running turn has produced something new (text being written, or a
     * tool call). The last message received is then no longer the turn's
     * answer: its text is narration and goes back into the work, otherwise it
     * would show under work newer than itself.
     */
    pendingWork?: boolean;
    /**
     * A user message that joined the running turn (the code agent takes one
     * at its next step): it is a step of that turn's work, and opens neither
     * a turn nor an accordion of its own.
     */
    joinsTurn?: (message: AssistantMessage) => boolean;
    /**
     * Keeps the last answer in its turn even when it took no work. A host that
     * draws live turns sets it: the answer then stays the same element once
     * the turn ends, and the work header above it can leave gradually.
     */
    keepLastTurn?: boolean;
  } = {},
): AssistantBlock[] {
  const { active = false, pendingWork = false, joinsTurn, keepLastTurn = false } = options;
  const blocks: AssistantBlock[] = [];
  let work: AssistantMessage[] = [];
  // The user message that opened the current turn: it gives the turn its key
  // and the timer's start (sending is when the wait begins).
  let opener: AssistantMessage | null = null;

  const flush = (isActive: boolean, isLast = false) => {
    const last = work[work.length - 1];
    const summary =
      last && closesTurn(last, isActive) && !(isActive && pendingWork) ? last : null;
    const folded = summary ? work.slice(0, -1) : work;

    // Nothing to fold (a one-line answer without work, or an empty turn): plain
    // messages, since an empty accordion would say nothing. A running turn
    // keeps its block, which holds the timer of the work in progress.
    if (
      !isActive &&
      folded.length === 0 &&
      !assistantMessageReasoning(summary) &&
      !(opener && answerKeepsWorkHeader(summary)) &&
      !(isLast && keepLastTurn && summary && opener)
    ) {
      for (const m of work) blocks.push({ kind: "message", message: m });
      work = [];
      return;
    }

    const startedAt =
      opener?.created_at || folded[0]?.created_at || last?.created_at || "";
    blocks.push({
      kind: "turn",
      key: `turn-${opener?.id ?? folded[0]?.id ?? last?.id ?? blocks.length}`,
      work: folded,
      summary,
      startedAt,
      endedAt: isActive ? null : (summary ?? last)?.created_at || startedAt,
      active: isActive,
    });
    work = [];
  };

  // The last visible message, which tells a new user message apart from an
  // ask_user answer.
  let prevVisible: AssistantMessage | null = null;

  for (const m of messages) {
    if (isHidden(m)) continue;
    if (m.role === "user") {
      if (answersAskUser(prevVisible)) {
        // An answer to an ask_user question does not close the turn: Numo
        // merely paused mid-work. The message rides inside the ongoing turn
        // (the shell maps it onto the ask_user line instead of showing a
        // bubble), which keeps the turn's key, timer and accordion.
        prevVisible = m;
        continue;
      }
      if (opener && joinsTurn?.(m)) {
        work.push(m);
        prevVisible = m;
        continue;
      }
      // A new user message closes the previous turn (finished, or stopped
      // without an answer, whose work then shows as it is) and opens the next.
      flush(false);
      blocks.push({ kind: "message", message: m });
      opener = m;
      prevVisible = m;
      continue;
    }
    work.push(m);
    prevVisible = m;
  }
  flush(active, true);

  return blocks;
}
