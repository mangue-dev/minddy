"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { isMentionLinkType, mentionTargetKey, type MentionLinkType, type MentionMeta } from "@/lib/mention-link";
import { isObjectiveStatus, type ObjectiveStatus } from "@/lib/objective-validation";
import { isPullRequestState, type PullRequestState } from "@/lib/pull-request-contract";
import { isIssueStatus, type IssueStatus } from "@/lib/issue-constants";
import { pageFetch } from "@/lib/share-request";

/**
 * What the signed-in reader may see of a typed mention (MIN-734), resolved by
 * the server (`POST /api/mentions/resolve`, lib/server/mention-access.ts):
 * the target's current label, or `null` when it is not theirs to see. A
 * mention's stored label is never shown in its place — it would reveal the
 * name of a page, objective or project to someone without access.
 *
 * Requests are batched across every mention on screen and cached in memory
 * only, for a minute, so a rename shows up without a reload.
 */

/** `status`: an objective's, for the glyph of its pill (MIN-785).
    `service`: an MCP connection's known service, for its logo (MIN-879). */
type Entry = {
  label: string | null;
  status?: ObjectiveStatus;
  service?: string;
  /** A page's emoji and whether it is a database, for its glyph (MIN-879). */
  page?: { icon: string | null; database: boolean };
  /** A pull request's state, for the color of its pill (MIN-906). */
  prState?: PullRequestState;
  /** A member's avatar seed, for their portrait (MIN-964). */
  seed?: string;
  /** An issue's status, for its glyph before any issue list has loaded (MIN-1006). */
  issueStatus?: IssueStatus;
  /** An issue's title, whose start its pill shows after the identifier. */
  issueTitle?: string;
  /** An issue's, objective's or page's project, for the link of its pill. */
  projectId?: string;
  at: number;
};

const TTL_MS = 60_000;
/** Types whose pill shows something only the resolution answers. */
const SERVER_FIGURES: ReadonlySet<MentionLinkType> = new Set(["mcp", "page", "pull_request", "member"]);
const BATCH = 200;

const cache = new Map<string, Entry>();
/** What each queued key asks the server: its type, id and skill project. */
const refs = new Map<string, { type: MentionLinkType; id: string; meta?: { project: string } }>();
const queued = new Set<string>();
const inFlight = new Set<string>();
/** Keys asked again while their answer was already on its way: that answer
    may predate the change, so they are asked once more when it lands. */
const askAgain = new Set<string>();
/** Who waits for the next answer about a key (refreshResolvedMention). */
const waiters = new Map<string, Array<(entry: Entry | undefined) => void>>();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let version = 0;

const keyOf = (type: MentionLinkType, id: string, meta?: MentionMeta | null) =>
  mentionTargetKey(type, id, meta);

function notify() {
  version += 1;
  for (const listener of listeners) listener();
}

/** One mention as the server answers it (`POST /api/mentions/resolve`). */
export interface ResolvedMentionAnswer {
  type: string; id: string; meta?: MentionMeta; label: string | null;
  status?: unknown; service?: unknown; icon?: unknown; database?: unknown; prState?: unknown;
  seed?: unknown;
  issueStatus?: unknown;
  issueTitle?: unknown;
  projectId?: unknown;
}

function entryOf(mention: ResolvedMentionAnswer, at: number): Entry {
  return {
    label: mention.label,
    ...(isObjectiveStatus(mention.status) ? { status: mention.status } : {}),
    ...(typeof mention.service === "string" ? { service: mention.service } : {}),
    ...(typeof mention.database === "boolean"
      ? { page: { icon: typeof mention.icon === "string" ? mention.icon : null, database: mention.database } }
      : {}),
    ...(isPullRequestState(mention.prState) ? { prState: mention.prState } : {}),
    ...(typeof mention.seed === "string" ? { seed: mention.seed } : {}),
    ...(isIssueStatus(mention.issueStatus) ? { issueStatus: mention.issueStatus } : {}),
    ...(typeof mention.issueTitle === "string" && mention.issueTitle ? { issueTitle: mention.issueTitle } : {}),
    ...(typeof mention.projectId === "string" ? { projectId: mention.projectId } : {}),
    at,
  };
}

/**
 * Record mentions the server already resolved for this reader alongside
 * another answer (Home's word, MIN-1006): their pills appear named at once
 * instead of asking. Entries of an unknown type are ignored.
 */
export function primeResolvedMentions(mentions: readonly ResolvedMentionAnswer[]): void {
  if (mentions.length === 0) return;
  const now = Date.now();
  for (const mention of mentions) {
    if (!isMentionLinkType(mention.type) || typeof mention.id !== "string") continue;
    cache.set(keyOf(mention.type, mention.id, mention.meta), entryOf(mention, now));
  }
  notify();
}

async function flush() {
  timer = null;
  const keys = [...queued];
  queued.clear();
  for (let start = 0; start < keys.length; start += BATCH) {
    const chunk = keys.slice(start, start + BATCH);
    for (const key of chunk) inFlight.add(key);
    try {
      const response = await pageFetch("/api/mentions/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refs: chunk.map((key) => refs.get(key)) }),
      });
      const now = Date.now();
      if (response.ok) {
        const { mentions } = (await response.json()) as { mentions: ResolvedMentionAnswer[] };
        for (const [index, mention] of mentions.entries()) {
          // The answer follows the request's order: its key is the request's.
          cache.set(chunk[index] ?? `${mention.type}:${mention.id}`, entryOf(mention, now));
        }
      } else {
        // Not resolved is not resolvable: stay neutral, retry after the TTL.
        for (const key of chunk) cache.set(key, { label: null, at: now });
      }
    } catch {
      for (const key of chunk) cache.set(key, { label: null, at: Date.now() - TTL_MS / 2 });
    } finally {
      for (const key of chunk) {
        inFlight.delete(key);
        if (askAgain.delete(key)) {
          const ref = refs.get(key);
          refs.delete(key);
          if (ref) request(key, ref.type, ref.id, ref.meta);
          continue;
        }
        refs.delete(key);
        const waiting = waiters.get(key);
        waiters.delete(key);
        for (const resolve of waiting ?? []) resolve(cache.get(key));
      }
      notify();
    }
  }
}

function request(key: string, type: MentionLinkType, id: string, meta?: MentionMeta | null) {
  if (queued.has(key) || inFlight.has(key)) return;
  refs.set(key, { type, id, ...(type === "skill" && meta?.project ? { meta: { project: meta.project } } : {}) });
  queued.add(key);
  timer ??= setTimeout(() => void flush(), 0);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Asks the server again for a target whose label or figure just changed,
 * keeping the pill as it is until the answer: a member who renamed
 * themselves or changed their avatar (MIN-964), an issue Numo just moved
 * (lib/mention-live.ts). A pill resolved earlier otherwise kept the old
 * state for a minute, and longer when nothing re-rendered it. `known` is
 * what the change already says, shown at once: an issue's or objective's
 * new status.
 *
 * A target never resolved here is asked too when a pill showed it: an issue
 * pill named from the palette index has no entry, and the index does not
 * follow a change whose broadcast carries no content (an issue's carries
 * only its id). An answer already on its way may predate the change, so it
 * is asked once more when it lands. The promise settles with the fresh
 * answer, `undefined` when nothing was asked.
 */
export function refreshResolvedMention(
  type: MentionLinkType,
  id: string,
  known?: Pick<Entry, "issueStatus" | "status">,
): Promise<Pick<Entry, "label" | "issueStatus" | "issueTitle" | "status"> | undefined> {
  const key = keyOf(type, id);
  const entry = cache.get(key);
  if (entry) {
    cache.set(key, { ...entry, ...known, at: 0 });
    notify();
  } else if (!shown.has(key)) {
    return Promise.resolve(undefined);
  }
  const fresh = new Promise<Entry | undefined>((resolve) => {
    waiters.set(key, [...(waiters.get(key) ?? []), resolve]);
  });
  if (inFlight.has(key)) askAgain.add(key);
  else request(key, type, id);
  return fresh;
}

/** The project the server named for a target, `undefined` when unknown. */
export function resolvedMentionProject(type: MentionLinkType, id: string): string | undefined {
  return cache.get(keyOf(type, id))?.projectId;
}

/** The resolution of one mention: `undefined` while it loads. */
export function useResolvedMentionLabel(
  type: MentionLinkType | null,
  id: string | null,
  meta?: MentionMeta | null
): string | null | undefined {
  // The server render resolves nothing (`0`): it has no session, and the
  // browser's first render must match it.
  const current = useSyncExternalStore(subscribe, () => version, () => -1);
  const key = type && id ? keyOf(type, id, meta) : null;
  const entry = key && current !== -1 ? cache.get(key) : undefined;
  const stale = !entry || Date.now() - entry.at > TTL_MS;
  const project = meta?.project;
  // The request is a side effect: it runs after the render, never during it.
  useEffect(() => {
    if (key && type && id && stale) request(key, type, id, project ? { project } : null);
  }, [key, type, id, project, stale]);
  if (!key) return null;
  return entry ? entry.label : undefined;
}

const NO_LABELS: ReadonlyMap<string, string> = new Map();

/**
 * The names of several targets at once, by id, for text that quotes them
 * rather than showing pills: the lines of an agent's calls. A target still
 * loading, or not the reader's to see, is left out.
 */
export function useResolvedMentionLabels(
  targets: readonly { type: MentionLinkType; id: string }[],
): ReadonlyMap<string, string> {
  // A string, so that an answer about another mention changes nothing here.
  const read = () => JSON.stringify(targets.flatMap(({ type, id }) => {
    const label = cache.get(keyOf(type, id))?.label;
    return label ? [[id, label]] : [];
  }));
  const labels = useSyncExternalStore(subscribe, read, () => "[]");
  useEffect(() => {
    for (const { type, id } of targets) {
      const key = keyOf(type, id);
      if (!cache.has(key)) request(key, type, id);
    }
  }, [targets]);
  return useMemo(() => (labels === "[]" ? NO_LABELS : new Map(JSON.parse(labels) as [string, string][])), [labels]);
}

/**
 * Resolves once no mention is waiting for the server: every request queued
 * by the pills on screen has been answered. A view that reveals its content
 * in one step (the home page) awaits it so its pills appear with their names
 * rather than resolving one after the other.
 */
export function mentionsSettled(): Promise<void> {
  const idle = () => queued.size === 0 && inFlight.size === 0;
  if (idle()) return Promise.resolve();
  return new Promise((resolve) => {
    const check = () => {
      if (!idle()) return;
      listeners.delete(check);
      resolve();
    };
    listeners.add(check);
  });
}

/**
 * What the server returned with a resolved mention besides its label, read
 * from the same cache and in ONE subscription: an objective's status for the
 * glyph of its pill (MIN-785), an MCP connection's service for its logo, a
 * page's emoji and database flag for its glyph (MIN-879), a pull request's
 * state for its color (MIN-906), a member's avatar seed for their portrait
 * (MIN-964), an issue's status for its glyph (MIN-1006). `undefined` until
 * it is known. It never requests: the label hook beside it does.
 */
export function useResolvedMentionDetails(
  type: MentionLinkType | null,
  id: string | null,
): Pick<Entry, "status" | "service" | "page" | "prState" | "seed" | "issueStatus" | "issueTitle"> | undefined {
  const current = useSyncExternalStore(subscribe, () => version, () => -1);
  if (!type || !id || current === -1) return undefined;
  return cache.get(keyOf(type, id));
}

/**
 * Record what the reader already knows: a mention picked from the menu is a
 * target they can see, under the label the menu showed. Its pill appears at
 * once instead of waiting for the server.
 */
export function primeMentionLabel(
  type: MentionLinkType,
  id: string,
  label: string,
  status?: ObjectiveStatus,
  meta?: MentionMeta | null
): void {
  // A pill whose figure only the server knows (an MCP logo, a page's emoji,
  // a pull request's state) shows the picked label at once, and still asks.
  const at = SERVER_FIGURES.has(type) ? 0 : Date.now();
  cache.set(keyOf(type, id, meta), { label, ...(status ? { status } : {}), at });
  notify();
}

/**
 * The label already known for a target, without asking: one the reader
 * picked or the server answered. `null` when the reader may not see it,
 * `undefined` when it is not known yet.
 */
export function knownMentionLabel(
  type: MentionLinkType,
  id: string,
  meta?: MentionMeta | null
): string | null | undefined {
  return cache.get(keyOf(type, id, meta))?.label;
}

/** What each typed pill on screen showed: what a copy of it may carry. */
const shown = new Map<string, string | null>();

/** Record the label a pill shows (`null`: the neutral one). */
export function rememberShownMention(type: MentionLinkType, id: string, label: string | null): void {
  shown.set(keyOf(type, id), label);
}

/** The label a pill showed for this target, `undefined` if none showed it. */
export function shownMentionLabel(type: MentionLinkType, id: string): string | null | undefined {
  return shown.get(keyOf(type, id));
}

/** For tests: forget everything resolved so far. */
export function resetMentionResolution(): void {
  cache.clear();
  refs.clear();
  shown.clear();
  queued.clear();
  inFlight.clear();
  askAgain.clear();
  waiters.clear();
  if (timer) clearTimeout(timer);
  timer = null;
  notify();
}
