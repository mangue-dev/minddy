"use client";

import { fetchClientRead } from "./client-read";
import { pageFetch } from "./share-request";

import type { Page, PageVersion } from "./pages";
import type { IssueEvent, PageBacklink, PageShare, ShareAccess, ShareGuestSummary } from "./types";
import type { PageComment } from "./page-comments";
import type {
  CollabCatchUp,
  CollabField,
  CollabSubmission,
  CollabSubmitResult,
  PageCollaborationSnapshot,
} from "./page-collaboration";
import { trackEvent } from "./analytics";
import { lengthBucket } from "./analytics-sanitize";

/**
 * The HTTP client for pages (MIN-266) — enough to read and write a page from
 * the browser, without knowing anything about the shape of the routes.
 *
 * The LIST does not carry the body of the documents (the server does not send it):
 * it is what feeds the sidebar tree, once for the entire project.
 * The body arrives page by page, upon opening.
 */

/** A page without its body — what the list renders. */
export type PageSummary = Omit<Page, "content">;

/**
 * An error that keeps its CODE.
 *
 * The cycle refusal (409) is indistinguishable from another failure by its
 * message — it is translated on the server side, therefore unreadable for code. The tree has
 * yet needs to make the difference: a 409 catches up (we put the page
 * back where it was and we say so), a network failure does not.
 */
export class PageApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "PageApiError";
  }
}

/**
 * The writing refused because the page moved under our feet (MIN-271).
 *
 * It carries the page from the SERVER, body included: this is what allows to
 * to merge by block immediately (`lib/pages-merge.ts`) instead to go
 * request the document again — one more round trip, exactly at the moment when
 * two people are writing at the same time.
 */
export class PageConflictError extends PageApiError {
  constructor(
    message: string,
    readonly page: Page
  ) {
    super(message, 409);
    this.name = "PageConflictError";
  }
}

/** The move refused because it would close a loop (lib/server/pages.ts).
 A 409 of VERSION carries its page: it is not the same refusal, and the tree should not say "loop" to someone who has simply been overtaken. */
export function isPageCycleError(error: unknown): boolean {
  return (
    error instanceof PageApiError &&
    error.status === 409 &&
    !(error instanceof PageConflictError)
  );
}

async function ok(response: Response, fallback: string): Promise<void> {
  if (response.ok) return;
  const data = (await response.json().catch(() => null)) as
    | { error?: string; conflict?: boolean; page?: Page }
    | null;
  const message = data?.error || fallback;
  if (response.status === 409 && data?.conflict && data.page) {
    throw new PageConflictError(message, data.page);
  }
  throw new PageApiError(message, response.status);
}

async function json<T>(response: Response, fallback: string): Promise<T> {
  await ok(response, fallback);
  return (await response.json()) as T;
}

/** All living pages of the project, flat (`buildPageTree` makes the tree). */
export async function fetchPagesApi(projectId: string, signal?: AbortSignal): Promise<PageSummary[]> {
  return json(
    await fetchClientRead(`/api/projects/${projectId}/pages`, { signal }),
    "Request failed"
  );
}

/** A page with his body. */
export async function fetchPageApi(
  projectId: string,
  pageId: string,
  signal?: AbortSignal,
): Promise<Page> {
  return json(
    await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}`, { signal }),
    "Request failed"
  );
}

/** A page as Markdown, its title and body: the single-page export, read as text. */
export async function fetchPageMarkdownApi(projectId: string, pageId: string): Promise<string> {
  const response = await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}/export`);
  await ok(response, "Request failed");
  return response.text();
}


export interface CreatePageInput {
  /** Optional fractional position for insertion next to an existing entry. */
  position?: string;
  database_schema?: import("./page-databases").DatabaseProperty[];
  /** Client-assigned identity used by the optimistic page creation path. */
  id?: string;
  title?: string;
  icon?: string | null;
  /** Parent page ID. Omit to create a root page. */
  parent_id?: string | null;
  content?: unknown;
  /**
 * The body in MARKDOWN, projected in JSON by the server (`content` wins
 * if both are there). Projecting on the server keeps the page schema out of
 * the caller's browser bundle.
 */
  markdown?: string;
}

export async function createPageApi(
  projectId: string,
  input: CreatePageInput = {},
  options: { keepalive?: boolean } = {},
): Promise<Page> {
  return json(
    await pageFetch(`/api/projects/${projectId}/pages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      keepalive: options.keepalive,
    }),
    "Create failed"
  );
}

export interface UpdatePageInput {
  title?: string;
  icon?: string | null;
  /**
 * Move. The server REFUSES (409) to put a page under one of its own descendants: the depth is unlimited, a loop would send the tree into infinite recursion.
 */
  parent_id?: string | null;
  /** Fractional index calculated by `positionBetween` (lib/pages.ts). */
  position?: string;
  content?: unknown;
  /** Pinned to the top of the secondary bar — shared by the project. */
  favorite?: boolean;
  /** Its place among the favorites (`positionBetween` keys); null forgets it. */
  favorite_position?: string | null;
  /**
 * The version this body is based on (MIN-271). Sent WITH a
 * `content`, it makes it a conditional write: the server responds
 * 409 (`PageConflictError`) rather than overwriting what someone else has written
 * in the meantime. Without it, the last one to save wins, silently.
 */
  version?: number;
}

export async function updatePageApi(
  projectId: string,
  pageId: string,
  input: UpdatePageInput
): Promise<Page> {
  return json(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
    "Update failed"
  );
}

/**
 * An image icon for a page (MIN-1153), from a sent file or a site's favicon.
 * Resolves the icon value, which the caller then saves as it saves an emoji.
 */
export async function uploadPageIconApi(projectId: string, pageId: string, file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file, file.name);
  const { icon } = await json<{ icon: string }>(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/icon`, { method: "POST", body: form }),
    "Upload failed",
  );
  return icon;
}

export async function importPageIconApi(projectId: string, pageId: string, siteUrl: string): Promise<string> {
  const { icon } = await json<{ icon: string }>(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/icon`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ site_url: siteUrl }),
    }),
    "Import failed",
  );
  return icon;
}

/**
 * The writing of the LAST CHANCE, when the tab leaves.
 *
 * An ordinary `fetch` launched from `pagehide` is canceled with the document: the
 * second of typing which had not yet left was lost at each
 * refresh, and the page reopened to the previous version. `keepalive` tells
 * the browser to complete the request even once the page is destroyed.
 *
 * Neither promise nor error to recover: there is no one left to read them.
 * `sendBeacon` is not suitable — it does not know how to make a PATCH.
 */
export function updatePageOnUnload(
  projectId: string,
  pageId: string,
  input: UpdatePageInput
): void {
  void pageFetch(`/api/projects/${projectId}/pages/${pageId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    keepalive: true,
  }).catch(() => {});
}

/**
 * Copy — also recursive: the page AND its subpages, internal links
 * rewritten to the copy. Returns the ROOT of the copy.
 */
export async function duplicatePageApi(
  projectId: string,
  pageId: string,
  ids?: Record<string, string>,
): Promise<Page> {
  return json(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/duplicate`, {
      method: "POST",
      ...(ids ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) } : {}),
    }),
    "Duplicate failed"
  );
}

/** Trash — recursive: the page AND its subpages. Nothing is destroyed. */
export async function trashPageApi(
  projectId: string,
  pageId: string
): Promise<{ trashed: number }> {
  return json(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}`, {
      method: "DELETE",
    }),
    "Delete failed"
  );
}

/**
 * DESTROYS a page that remains empty - no trash, nothing to restore.
 *
 * The only caller is the start of a page that we have just created and where we have
 * nothing written (lib/pages-draft.ts). The server rechecks that it is indeed empty
 * and without subpage, and responds 409 otherwise: this path cannot make
 * disappear from the content.
 */
export async function discardPageApi(
  projectId: string,
  pageId: string
): Promise<void> {
  await ok(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}?discard=1`, {
      method: "DELETE",
    }),
    "Delete failed"
  );
}

/**
 * The same destruction, when the tab leaves — same reason as
 * `updatePageOnUnload`: an ordinary `fetch` launched from `pagehide` dies
 * with the document.
 */
export function discardPageOnUnload(projectId: string, pageId: string): void {
  void pageFetch(`/api/projects/${projectId}/pages/${pageId}?discard=1`, {
    method: "DELETE",
    keepalive: true,
  }).catch(() => {});
}

/** Immediate rollback (an “Undo” toast). */
export async function restorePageApi(
  projectId: string,
  pageId: string
): Promise<{ restored: number }> {
  return json(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/restore`, {
      method: "POST",
    }),
    "Restore failed"
  );
}

/* ─── L'historique (MIN-277) ───────────────────────────────────────────────── */

/** The previous states of a page, from newest to oldest, without body. */
export async function fetchPageVersionsApi(
  projectId: string,
  pageId: string
): Promise<PageVersion[]> {
  const data = await json<{ versions: PageVersion[] }>(
    await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}/versions`),
    "Request failed"
  );
  return data.versions;
}

/** ONE version, including body — what the read-only preview shows. */
export async function fetchPageVersionApi(
  projectId: string,
  pageId: string,
  versionId: string
): Promise<PageVersion> {
  return json(
    await fetchClientRead(
      `/api/projects/${projectId}/pages/${pageId}/versions/${versionId}`
    ),
    "Request failed"
  );
}

/**
 * Returns a version. Returns the written page, body included.
 *
 * A writing like any other: it increments the `version` of the page — therefore
 * the open editor must reload on it rather than continuing on its own,
 * which is now expired.
 */
export async function restorePageVersionApi(
  projectId: string,
  pageId: string,
  versionId: string
): Promise<Page> {
  return json(
    await pageFetch(
      `/api/projects/${projectId}/pages/${pageId}/versions/${versionId}/restore`,
      { method: "POST" }
    ),
    "Restore failed"
  );
}

/* ─── Activity (MIN-278) ───────────────────────── ────────────────────────── */

/**
 * The log of a page — created, modified, trashed, restored —
 * in chronological order, with its actors already resolved by the server.
 *
 * The rows are `IssueEvent` and this is not a misnomer: the table is
 * the same (`issue_events`, polymorphic from the objectives), and this is what
 * allows them to be rendered with the existing activity component rather than a second one, to keep in phase with the first.
 */
/** Who cites this page (MIN-279) — resources AND mentions, faded. */
export async function fetchPageBacklinksApi(
  projectId: string,
  pageId: string
): Promise<PageBacklink[]> {
  return json(
    await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}/backlinks`),
    "Request failed"
  );
}

export async function fetchPageEventsApi(
  projectId: string,
  pageId: string
): Promise<IssueEvent[]> {
  return json(
    await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}/events`),
    "Request failed"
  );
}

/* ── One-page COMMENTS (MIN-282) ──────────────────────────────────__keep in a request: what is read where — next to its block, or in
 the activity of the page — is a display decision (lib/page-comments.ts),
 not one more request. */

export async function fetchPageCommentsApi(
  projectId: string,
  pageId: string
): Promise<PageComment[]> {
  return json(
    await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}/comments`),
    "Request failed"
  );
}

export async function addPageCommentApi(
  projectId: string,
  pageId: string,
  input: {
    id?: string;
    body: string;
    /** The anchor: the commented block. Absent = a comment on the page. */
    blockId?: string | null;
    /** The selected extract, frozen with the comment. */
    quote?: string | null;
    parentId?: string | null;
    mentionedUserIds?: string[];
  }
): Promise<PageComment> {
  // Only metadata: the length in slices, never the text — the same
  // rule that the other three threads (lib/comments-api.ts).
  trackEvent("comment_added", {
    target: "page",
    length_bucket: lengthBucket(input.body),
    is_reply: !!input.parentId,
    mention_count: input.mentionedUserIds?.length ?? 0,
    anchored: !!input.blockId,
  });
  return json(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: input.id,
        body: input.body,
        block_id: input.blockId ?? null,
        quote: input.quote ?? null,
        parent_id: input.parentId ?? null,
        mentioned_user_ids: input.mentionedUserIds ?? [],
      }),
    }),
    "Request failed"
  );
}

export async function updatePageCommentApi(
  projectId: string,
  pageId: string,
  commentId: string,
  body: string
): Promise<PageComment> {
  return json(
    await pageFetch(
      `/api/projects/${projectId}/pages/${pageId}/comments/${commentId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      }
    ),
    "Request failed"
  );
}

/** Resolve a thread, or reopen it: the same request in both directions. */
export async function resolvePageThreadApi(
  projectId: string,
  pageId: string,
  commentId: string,
  resolved: boolean
): Promise<PageComment> {
  return json(
    await pageFetch(
      `/api/projects/${projectId}/pages/${pageId}/comments/${commentId}/resolve`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolved }),
      }
    ),
    "Request failed"
  );
}

export async function deletePageCommentApi(
  projectId: string,
  pageId: string,
  commentId: string,
  missingOk = false,
): Promise<void> {
  const response = await pageFetch(
    `/api/projects/${projectId}/pages/${pageId}/comments/${commentId}`,
    { method: "DELETE" },
  );
  if (missingOk && response.status === 404) return;
  await ok(response, "Request failed");
  trackEvent("comment_deleted", { target: "page" });
}

/* ── Publish and export (MIN-283) ──────────────────── ───────────────────── */

/** A page's share (`null` = private) and the guests who joined it. */
export interface PageShareState {
  share: PageShare | null;
  guests: ShareGuestSummary[];
}

export async function fetchPageShareApi(
  projectId: string,
  pageId: string
): Promise<PageShareState> {
  const data = await json<{ share: PageShare | null; guests?: ShareGuestSummary[] }>(
    await fetchClientRead(`/api/projects/${projectId}/pages/${pageId}/share`),
    "Request failed"
  );
  return { share: data.share, guests: data.guests ?? [] };
}

export async function updatePageShareApi(
  projectId: string,
  pageId: string,
  input: {
    level: "password" | "public";
    /** What the link grants. Only a password-protected link grants more than reading. */
    access?: ShareAccess;
    password?: string;
    include_children?: boolean;
  }
): Promise<PageShare> {
  trackEvent("page_published", {
    has_password: input.level === "password",
    with_children: input.include_children === true,
  });
  const data = await json<{ share: PageShare }>(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/share`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
    "Request failed"
  );
  return data.share;
}

/** End one guest's session on a page's share; the link and the others stay. */
export async function removePageShareGuestApi(
  projectId: string,
  pageId: string,
  guestId: string
): Promise<void> {
  await json<{ ok: boolean }>(
    await pageFetch(
      `/api/projects/${projectId}/pages/${pageId}/share?guest=${encodeURIComponent(guestId)}`,
      { method: "DELETE" }
    ),
    "Request failed"
  );
}

export async function deletePageShareApi(
  projectId: string,
  pageId: string
): Promise<void> {
  trackEvent("page_unpublished", {});
  await json<{ ok: boolean }>(
    await pageFetch(`/api/projects/${projectId}/pages/${pageId}/share`, {
      method: "DELETE",
    }),
    "Request failed"
  );
}

/**
 * Download a page in markdown — alone (`.md`) or with its branch (`.zip`) —
 * or a database's entries as one table (`format: "csv"`, MIN-1079).
 *
 * The file goes through a blob and a programmed anchor rather than through a
 * navigation: the route requires the session, and a `window.open` on a
 * `Content-Disposition: attachment` leaves an empty tab behind on
 * multiple browsers. The NAME comes from the server (`Content-Disposition`), only
 * place that knows the file name rule.
 */
export async function downloadPageExportApi(
  projectId: string,
  pageId: string,
  { branch = false, format }: { branch?: boolean; format?: "csv" } = {}
): Promise<void> {
  const extension = format ?? (branch ? "zip" : "md");
  trackEvent("page_exported", { format: extension });
  const query = format ? `?format=${format}` : branch ? "?scope=branch" : "";
  const response = await fetchClientRead(
    `/api/projects/${projectId}/pages/${pageId}/export${query}`,
    undefined,
    // Complete archive generation and attachment transfer can exceed normal reads.
    { timeoutMs: null },
  );
  await ok(response, "Request failed");
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = encoded ? decodeURIComponent(encoded) : `page.${extension}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoked on next tick: Safari reads the URL AFTER the click.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ── Live collaboration (MIN-688) ─────────────────────────────────────────── */

const collaborationUrl = (projectId: string, pageId: string) =>
  `/api/projects/${projectId}/pages/${pageId}/collaboration`;

/**
 * The latest collaboration token per page: every collaboration answer may
 * renew it, and a batch sends it so the server can skip its access queries.
 * It expires within a minute; a stale one only costs the server a check.
 */
const COLLAB_TOKEN_HEADER = "x-minddy-collab-token";
const collaborationTokens = new Map<string, string>();

function keepCollaborationToken(pageId: string, response: Response): void {
  const token = response.headers.get(COLLAB_TOKEN_HEADER);
  if (token) collaborationTokens.set(pageId, token);
}

/**
 * How long a warmed session snapshot may be adopted by the surface that opens.
 * Memory only and consumed once: the live streams catch up from the snapshot's
 * revision on attach, so an adopted snapshot is never trusted past that.
 */
export const COLLABORATION_WARM_MS = 10_000;
const warmedCollaboration = new Map<string, {
  at: number;
  promise: Promise<PageCollaborationSnapshot>;
  /** Set once the read has landed, so an opening surface can take it synchronously. */
  value?: PageCollaborationSnapshot;
}>();
const warmKey = (projectId: string, pageId: string) => `${projectId}:${pageId}`;

async function readCollaborationSnapshot(
  projectId: string,
  pageId: string,
  signal?: AbortSignal
): Promise<PageCollaborationSnapshot> {
  const response = await fetchClientRead(collaborationUrl(projectId, pageId), { signal });
  keepCollaborationToken(pageId, response);
  return json(response, "Request failed");
}

/**
 * Starts the session snapshot read on browsing intent (hover, focus, press), so
 * the surface that opens adopts it instead of starting the read after it
 * mounts. One warm read per page per window; a failure is simply dropped.
 */
export function warmPageCollaboration(projectId: string, pageId: string, now = Date.now()): void {
  const key = warmKey(projectId, pageId);
  const existing = warmedCollaboration.get(key);
  if (existing && now - existing.at < COLLABORATION_WARM_MS) return;
  const promise = readCollaborationSnapshot(projectId, pageId);
  const entry: { at: number; promise: Promise<PageCollaborationSnapshot>; value?: PageCollaborationSnapshot } = { at: now, promise };
  warmedCollaboration.set(key, entry);
  promise.then((value) => { entry.value = value; }, () => {
    if (warmedCollaboration.get(key) === entry) warmedCollaboration.delete(key);
  });
}

/**
 * The warmed snapshot when its read has already landed, consumed like an
 * adoption by `fetchPageCollaborationApi`; otherwise null. It lets the surface
 * build its session before the first paint instead of painting a skeleton
 * frame while a resolved promise settles.
 */
export function takeLandedPageCollaboration(
  projectId: string,
  pageId: string,
  now = Date.now(),
): PageCollaborationSnapshot | null {
  const key = warmKey(projectId, pageId);
  const warmed = warmedCollaboration.get(key);
  if (!warmed?.value || now - warmed.at >= COLLABORATION_WARM_MS) return null;
  warmedCollaboration.delete(key);
  return warmed.value;
}

/** The session snapshot: both streams of the page, from one server read. */
export async function fetchPageCollaborationApi(
  projectId: string,
  pageId: string,
  signal?: AbortSignal
): Promise<PageCollaborationSnapshot> {
  const key = warmKey(projectId, pageId);
  const warmed = warmedCollaboration.get(key);
  if (warmed) {
    if (Date.now() - warmed.at < COLLABORATION_WARM_MS) {
      try {
        const snapshot = await warmed.promise;
        // An aborted caller (an effect replayed on mount) leaves the snapshot
        // to the read that replaces it.
        signal?.throwIfAborted();
        if (warmedCollaboration.get(key) === warmed) warmedCollaboration.delete(key);
        return snapshot;
      } catch (error) {
        if (signal?.aborted) throw error;
        // The warm read failed: fall through to a real, observable read.
        if (warmedCollaboration.get(key) === warmed) warmedCollaboration.delete(key);
      }
    } else {
      warmedCollaboration.delete(key);
    }
  }
  return readCollaborationSnapshot(projectId, pageId, signal);
}

/** Accepted steps of a stream after `since`, or a reset with a fresh snapshot. */
export async function fetchPageCollaborationStepsApi(
  projectId: string,
  pageId: string,
  field: CollabField,
  since: number,
  signal?: AbortSignal
): Promise<CollabCatchUp> {
  const query = new URLSearchParams({ field, since: String(since) });
  const response = await fetchClientRead(`${collaborationUrl(projectId, pageId)}?${query}`, { signal });
  keepCollaborationToken(pageId, response);
  return json(response, "Request failed");
}

/**
 * Sends one batch. `behind` and `refused` are answers, not failures; anything
 * else (network, authorization, server error) throws, and the session decides
 * whether the batch may have been accepted before it retries.
 */
export async function submitPageCollaborationApi(
  projectId: string,
  pageId: string,
  submission: CollabSubmission,
  { keepalive = false }: { keepalive?: boolean } = {}
): Promise<CollabSubmitResult> {
  const token = collaborationTokens.get(pageId);
  const response = await pageFetch(collaborationUrl(projectId, pageId), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { [COLLAB_TOKEN_HEADER]: token } : {}),
    },
    body: JSON.stringify(submission),
    keepalive,
  });
  keepCollaborationToken(pageId, response);
  // 400 and 413 carry a definitive refusal (an invalid or oversized batch):
  // reading them as failures would retry the same steps forever.
  if (response.ok || response.status === 400 || response.status === 409 ||
      response.status === 413 || response.status === 422) {
    const data = (await response.json().catch(() => null)) as CollabSubmitResult | null;
    if (data && (data.status === "accepted" || data.status === "behind" || data.status === "refused")) {
      return data;
    }
  }
  await ok(response, "Update failed");
  throw new PageApiError("Update failed", response.status);
}

/** The caret channels of the share links that cover a page (MIN-1065); a member's read. */
export async function fetchPageShareLiveTopicsApi(projectId: string, pageId: string): Promise<string[]> {
  const response = await fetch(`/api/projects/${projectId}/pages/${pageId}/share-live`);
  if (!response.ok) return [];
  const data = (await response.json().catch(() => null)) as { topics?: unknown } | null;
  return Array.isArray(data?.topics) ? data.topics.filter((topic): topic is string => typeof topic === "string") : [];
}

/** A share guest as a mention menu lists them: `label` is "Name (guest)". */
export interface ShareGuestPerson { id: string; name: string; label: string }

/** The share guests a page's mention menu offers beside the members (MIN-1065). */
export async function fetchShareGuestPeopleApi(projectId: string): Promise<ShareGuestPerson[]> {
  const response = await pageFetch(`/api/projects/${projectId}/share-guests`);
  if (!response.ok) return [];
  const data = (await response.json().catch(() => null)) as { guests?: unknown } | null;
  return Array.isArray(data?.guests)
    ? data.guests.filter((guest): guest is ShareGuestPerson =>
        typeof guest?.id === "string" && typeof guest?.name === "string" && typeof guest?.label === "string")
    : [];
}
