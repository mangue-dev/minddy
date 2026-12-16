// Mentions in a database text cell (MIN-1187).
//
// A text cell stores plain text, and a mention inside it is the same
// `[@](mention:type/id)` link a page body stores (MIN-872). The cell editor is
// a plain textarea, kept for speed: there a mention reads `@Label`, and these
// helpers turn the stored text into that draft and the draft back into the
// stored text. Nothing here touches the DOM, so the database view pays for
// mentions only in the cells that hold one.

import { mentionMarkdown, mentionPlainText, splitMentionLinks, type MentionLink } from "@/lib/mention-link";

/** The longest text a cell stores, mentions written as their links. */
export const DATABASE_TEXT_MAX_LENGTH = 2000;

/** One mention of a draft: what the textarea shows, and what is stored. */
export interface DatabaseMentionToken {
  text: string;
  markdown: string;
}

/** Whether a cell's text holds a mention: a substring test, no parsing. */
export function hasDatabaseMention(value: unknown): boolean {
  return typeof value === "string" && value.includes("](mention:");
}

/**
 * The textarea draft of a stored text: each mention reads `@Label`, the label
 * `labelOf` gives it (its current one for this reader). The tokens remember
 * which link each `@Label` stands for.
 */
export function databaseTextDraft(
  stored: string,
  labelOf: (link: MentionLink) => string,
): { draft: string; tokens: DatabaseMentionToken[] } {
  if (!hasDatabaseMention(stored)) return { draft: stored, tokens: [] };
  const tokens: DatabaseMentionToken[] = [];
  let draft = "";
  for (const piece of splitMentionLinks(stored)) {
    if (typeof piece === "string") {
      draft += piece;
      continue;
    }
    const text = `@${labelOf(piece)}`;
    // A new mention stores no label (MIN-872); one written before keeps its
    // own, so the cell is saved unchanged when only its text is edited.
    tokens.push({ text, markdown: mentionMarkdown(piece.type, piece.id, piece.label, piece.meta) });
    draft += text;
  }
  return { draft, tokens };
}

/** A token's text ends where a word could not go on: `@Ann` is not in `@Anna`. */
function endsToken(draft: string, end: number): boolean {
  return end >= draft.length || !/[\p{L}\p{N}_-]/u.test(draft[end]);
}

/**
 * The stored text of a draft. Each `@Label` still written as its token was
 * inserted becomes its link again, in the order the tokens of one label were
 * made; a token the person edited or deleted is plain text, as typed.
 */
export function databaseTextStored(draft: string, tokens: readonly DatabaseMentionToken[]): string {
  if (tokens.length === 0) return draft;
  const queues = new Map<string, string[]>();
  for (const token of tokens) {
    const queue = queues.get(token.text);
    if (queue) queue.push(token.markdown);
    else queues.set(token.text, [token.markdown]);
  }
  // Longest first, so `@Ann Lee` is read before `@Ann`.
  const texts = [...queues.keys()].sort((a, b) => b.length - a.length);
  let stored = "";
  let index = 0;
  while (index < draft.length) {
    const at = draft.indexOf("@", index);
    if (at < 0) break;
    stored += draft.slice(index, at);
    const text = texts.find((candidate) =>
      queues.get(candidate)?.length && draft.startsWith(candidate, at) && endsToken(draft, at + candidate.length));
    if (text) {
      stored += queues.get(text)?.shift() ?? text;
      index = at + text.length;
    } else {
      stored += "@";
      index = at + 1;
    }
  }
  return stored + draft.slice(index);
}

/** How many more characters the stored text takes than its draft. */
export function databaseTextOverhead(draft: string, tokens: readonly DatabaseMentionToken[]): number {
  return tokens.length === 0 ? 0 : databaseTextStored(draft, tokens).length - draft.length;
}

/**
 * The text a search or a filter reads: a mention counts as `@` and its stored
 * label (none since MIN-872), never as the address it links to.
 */
export function databaseTextSearchable(value: string): string {
  return hasDatabaseMention(value) ? mentionPlainText(value) : value;
}
