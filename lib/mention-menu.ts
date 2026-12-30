import { isExactIssueQuery, orderIssuesForSearch } from "@/lib/issue-search-order";
import { foldSearchText } from "./search-fold";

export interface MentionSearchItem {
  type: string;
  label: string;
  keywords?: readonly string[];
  /** Issues: their status, which orders them (MIN-726). */
  status?: string;
  /** A contextual section (a sub-page, a relation, the issue's own due date):
      listed before every other match. */
  section?: string;
}

export interface ActiveMentionQuery {
  /** Offset of the triggering `@` in the text node. */
  start: number;
  /** Caret offset in the text node. */
  end: number;
  /** Search text without the triggering `@`. */
  query: string;
}

/**
 * The exit gestures: a space right after the bare trigger, or, once a query
 * is typed, two spaces in a row — or what macOS makes of them, a period
 * followed by a space (its "add period with double-space" substitution), at
 * the end of the query.
 */
const QUERY_EXIT = /^[ \u00a0]|[ \u00a0]{2}|\.[ \u00a0]$/;

/** The brackets a mention may follow, as in “(@Camille)”, and what closes them. */
const CLOSERS: Readonly<Record<string, string>> = { "(": ")", "[": "]" };

/** The open query of `trigger` (“@”, “/”) right before the caret, at the
    start of the text, after a space or after one of `openers`. */
function activeTrigger(trigger: string, openers = ""): RegExp {
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const char = escape(trigger);
  return new RegExp(`(^|[\\t \\u00a0\\r\\n${escape(openers)}])${char}([^${char}\\r\\n]*)$`);
}
// “/” does not follow a bracket: “(/usr/bin)” is a path.
const ACTIVE_MENTION = activeTrigger("@", Object.keys(CLOSERS).join(""));

/** Whether the query closes the bracket its “@” stands in, as “(@login)” does.
    A pair opened inside the query is part of it: “(@Billing (beta”. */
function leavesBracket(opener: string, query: string): boolean {
  const closer = CLOSERS[opener];
  if (!closer) return false;
  let depth = 0;
  for (const char of query) {
    if (char === closer && depth === 0) return true;
    if (char === opener) depth += 1;
    else if (char === closer) depth -= 1;
  }
  return false;
}

/**
 * Reads the active mention immediately before the caret.
 *
 * Once something is typed after the `@`, a single regular or non-breaking
 * space remains part of the query so full names and multi-word titles can be
 * searched, and two consecutive spaces end the mention mode. A space right
 * after a bare `@` ends it at once. Either way the text stays untouched. An
 * `@` right after an opening bracket is a mention too, until that
 * bracket closes.
 */
export function findActiveMentionQuery(
  textBeforeCaret: string,
): ActiveMentionQuery | null {
  return findActiveTriggerQuery(textBeforeCaret, "@");
}

/** The same reading for any trigger: “/” follows the rules of “@”. */
export function findActiveTriggerQuery(
  textBeforeCaret: string,
  trigger: string,
): ActiveMentionQuery | null {
  const match = (trigger === "@" ? ACTIVE_MENTION : activeTrigger(trigger)).exec(textBeforeCaret);
  if (!match || QUERY_EXIT.test(match[2]) || leavesBracket(match[1], match[2])) return null;

  const start = (match.index ?? 0) + match[1].length;
  return {
    start,
    end: textBeforeCaret.length,
    query: match[2],
  };
}

/**
 * Stable ordering: put what the surface is tied to first (its contextual
 * sections), then Numo, preserve source order, and place tickets last, with
 * only the pull requests under them (MIN-1009). Tickets far outnumber every
 * other target, so a query aimed at a routine or an MCP server must not find
 * it below a screen of tickets that happen to match.
 * Among tickets, the issue search order applies (MIN-726): work under way
 * first, closed and triage tickets last, and the ticket whose identifier is
 * the query before all.
 */
export function orderMentionItems<T extends MentionSearchItem>(
  items: readonly T[],
  query = "",
): T[] {
  const pinned: T[] = [];
  const numo: T[] = [];
  const other: T[] = [];
  const issues: T[] = [];
  const pullRequests: T[] = [];
  for (const item of items) {
    (item.section ? pinned
      : item.type === "numo" ? numo
      : item.type === "issue" ? issues
      : item.type === "pull_request" ? pullRequests
      : other).push(item);
  }
  const orderedIssues = orderIssuesForSearch(
    issues,
    (item) => item.status,
    (item) => isExactIssueQuery(query, item.label),
  );
  return [...pinned, ...numo, ...other, ...orderedIssues, ...pullRequests];
}

/**
 * Adds the dates a query suggests to an ordered list: first when the query
 * clearly is a date, otherwise just above the tickets and pull requests, which
 * stay at the bottom of the menu (MIN-1009).
 */
export function withDateMentions<T extends MentionSearchItem>(
  ordered: readonly T[],
  dates: readonly T[],
  first: boolean,
): T[] {
  if (first) return [...dates, ...ordered];
  const tail = ordered.findIndex(
    (item) => !item.section && (item.type === "issue" || item.type === "pull_request"),
  );
  if (tail < 0) return [...ordered, ...dates];
  return [...ordered.slice(0, tail), ...dates, ...ordered.slice(tail)];
}

/** An option's folded label and keywords, kept as long as the option is: every
    keystroke compares them again, over thousands of options. */
const foldedTerms = new WeakMap<MentionSearchItem, string[]>();

function searchTerms(item: MentionSearchItem): string[] {
  let terms = foldedTerms.get(item);
  if (!terms) {
    terms = [item.label, ...(item.keywords ?? [])].map(foldSearchText);
    foldedTerms.set(item, terms);
  }
  return terms;
}

/** Matches a mention query without imposing an artificial result limit. */
export function filterMentionItems<T extends MentionSearchItem>(
  items: readonly T[],
  query: string,
): T[] {
  const normalized = foldSearchText(query.trim());
  const matches = normalized
    ? items.filter((item) => searchTerms(item).some((term) => term.includes(normalized)))
    : [...items];
  return orderMentionItems(matches, query);
}
