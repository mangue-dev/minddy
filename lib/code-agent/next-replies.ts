import type { CodeEvent } from "./events";

/**
 * The replies the agent offers at the end of a turn (MIN-1302): one to three
 * messages the person sends with one click, such as "Open a pull request" or
 * an answer to the question the agent ended on.
 *
 * The agent writes them itself, in a block that closes its last message, as
 * `CODE_REPLIES_INSTRUCTIONS` asks: every CLI can, without a tool call. The
 * session manager takes the block out of the text before anything shows or
 * stores it, and keeps its lines as the text event's `suggestions`.
 *
 * A reply has no separate label. The agent may have read hostile content, so
 * the button shows exactly the message it sends.
 *
 * Pure and client-safe.
 */

/** Replies kept from one message. */
export const CODE_REPLIES_MAX = 3;
/** Characters of one reply. A longer one is dropped: cut, it would say something else. */
export const CODE_REPLY_MAX_CHARS = 200;

const OPEN = "<minddy-replies>";
const CLOSE = "</minddy-replies>";

export const CODE_REPLIES_INSTRUCTIONS = `End the last message of a turn with one to ${CODE_REPLIES_MAX} replies the person could send you next, whenever the work has a likely next step (commit, open a pull request, run or add tests, go on with the plan) or you ask them something, even if your message already lists the options. minddy takes this block out of your message and shows each line as a button that sends it as is:

${OPEN}
- Commit this and open a pull request
- Add a test for the empty list first
${CLOSE}

Write each reply as the person would say it to you, in the language of their own messages (the example is in English, yours may not be), in plain text and under 80 characters, the best one first. The block is the very end of the message; don't mention it. Leave it out when nothing is left to do or answer, such as after a simple fact, and never write it in a file, a commit or a pull request.`;

/** The tags as agents really write them: Codex puts spaces inside at times. */
const OPEN_TAG = /<[ \t]*minddy-replies[ \t]*>/g;
const CLOSE_TAG = /<[ \t]*\/[ \t]*minddy-replies[ \t]*>/;
const OPEN_LINE = /^[ \t]*<[ \t]*minddy-replies[ \t]*>/m;
/** Characters a button would not show, or that would show its text in another order. */
const HIDDEN_CHARS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

const LIST_ITEM = /^(?:[-*•]|\d+[.)])\s+/;

/**
 * A message without its closing block, and the replies the block held. A
 * block that something follows is part of what the message says, and stays.
 */
export function takeCodeReplies(text: string): { text: string; replies: string[] } {
  const untouched = { text, replies: [] };
  const opening = [...text.matchAll(OPEN_TAG)].at(-1);
  if (!opening) return untouched;
  const open = opening.index;
  if (text.slice(0, open).split("\n").at(-1)?.trim()) return untouched;
  const rest = text.slice(open + opening[0].length);
  const closing = CLOSE_TAG.exec(rest);
  if (closing && rest.slice(closing.index + closing[0].length).trim()) return untouched;
  const lines = (closing ? rest.slice(0, closing.index) : rest).split("\n").map((line) => line.trim()).filter(Boolean);
  // Without its closing tag, only a plain list can be told from the message itself.
  if (!closing && !lines.every((line) => LIST_ITEM.test(line))) return untouched;
  const replies = lines.map((line) => line.replace(LIST_ITEM, "").trim())
    .filter((line) => line && line.length <= CODE_REPLY_MAX_CHARS && !HIDDEN_CHARS.test(line));
  return { text: text.slice(0, open).trimEnd(), replies: [...new Set(replies)].slice(0, CODE_REPLIES_MAX) };
}

/**
 * Keeps the block out of a message while it is being written. `push` returns
 * what may show of each piece: a line that could still become the opening tag
 * waits for the next one. The message's final text puts back anything held
 * that was not the block after all.
 */
export class CodeRepliesFilter {
  /** The line being written, or what is left to look at. */
  private tail = "";
  /** How much of `tail` was already returned. */
  private shown = 0;
  private hidden = false;

  push(delta: string): string {
    if (this.hidden) return "";
    const text = this.tail + delta;
    const open = OPEN_LINE.exec(text);
    if (open) {
      this.hidden = true;
      return text.slice(this.shown, Math.max(this.shown, open.index));
    }
    const lineStart = text.lastIndexOf("\n") + 1;
    const line = text.slice(lineStart);
    const started = line.replace(/[ \t]/g, "");
    const end = started && OPEN.startsWith(started) ? lineStart : text.length;
    const visible = text.slice(this.shown, Math.max(this.shown, end));
    this.tail = line;
    this.shown = Math.max(this.shown, end) - lineStart;
    return visible;
  }
}

/**
 * The replies to offer now: those of the last message of a turn that ended
 * well. A message from the person, a new turn, a stop or a failure takes them
 * away.
 */
export function codeNextReplies(events: readonly CodeEvent[]): readonly string[] {
  for (let index = events.length - 1, ended = false; index >= 0; index -= 1) {
    const event = events[index];
    if (event.parent) continue;
    if (event.type === "turn_finished" && !ended) {
      if (event.reason !== "done") return [];
      ended = true;
    } else if (event.type === "user_message" || event.type === "turn_started" || event.type === "turn_finished") {
      return [];
    } else if (event.type === "text" && ended) {
      return event.suggestions ?? [];
    }
  }
  return [];
}
