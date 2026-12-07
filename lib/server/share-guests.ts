import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import { SESSION_COOKIE_OPTIONS } from "@/lib/session-cookies";
import { getServiceClient } from "@/lib/supabase-service";
import { afterOrNow } from "@/lib/server/after-safe";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { displayName } from "@/lib/display-name";
import { sha256Hex } from "@/lib/server/oauth/crypto";
import { decodeGuestName, encodeGuestName } from "@/lib/server/share-guest-content";
import { shareCookieKey } from "@/lib/server/view-shares";
import type { ShareGuestSummary } from "@/lib/types";

/**
 * GUESTS of a share link (MIN-1065): visitors who comment or edit without a
 * minddy account.
 *
 * Reading a protected share only takes its password. Commenting or editing
 * also takes a name, typed once, which opens a session on THAT share: a row
 * here, and an HTTP-only cookie holding an opaque token whose SHA-256 digest
 * is all the database keeps (the model of `feedback/identity.ts`).
 *
 * A session stops working, without anyone deleting it, when
 * - a member removes the guest (`revoked_at`);
 * - the share's generation moves: its password, level or access changed, or
 *   it was disabled. The session was opened under settings that no longer
 *   hold, so the visitor starts over: password, then name;
 * - it has not been used for `SESSION_IDLE_MS`.
 *
 * Guests are not project members and do not count toward a plan's guest
 * limit: they see one branch of pages, through one link.
 */

const SESSION_PREFIX = "sgs_";
/** A session unused for this long is over. */
const SESSION_IDLE_MS = 30 * 24 * 60 * 60 * 1000;
/** `last_seen_at` moves at most this often. */
const SEEN_REFRESH_MS = 5 * 60 * 1000;
/** Live guests one share accepts. A link is shared with a team, not a crowd. */
export const MAX_SHARE_GUESTS = 200;
/** A name, not a sentence. */
export const MAX_GUEST_NAME_LENGTH = 60;

/** The guest session cookie of one share, sent on every path. */
export function shareGuestCookieName(token: string): string {
  return `mdy_share_guest_${shareCookieKey(token)}`;
}

export function shareGuestCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: SESSION_COOKIE_OPTIONS.secure,
    path: "/",
    maxAge: Math.floor(SESSION_IDLE_MS / 1000),
  };
}

/**
 * The name as it will be stored and shown: trimmed, single-spaced, without
 * control characters. Null when nothing readable is left.
 */
export function normalizeGuestName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.normalize("NFC")
    // oxlint-disable-next-line no-control-regex -- removing control characters is the purpose: a name with a line break or a direction override would disguise who wrote a comment.
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "")
    .replace(/\s+/g, " ").trim();
  if (!name || name.length > MAX_GUEST_NAME_LENGTH) return null;
  return name;
}

export interface ShareGuestSession {
  id: string;
  shareId: string;
  projectId: string;
  name: string;
  generation: number;
}

export type CreateShareGuestResult =
  | { ok: true; guest: ShareGuestSession; token: string }
  | { ok: false; reason: "share_closed" | "stale" | "too_many_guests" | "database_error" };

/**
 * Open a guest session. The caller has already checked the share's password
 * (its unlock cookie) and that the share grants more than reading; the
 * guarded function checks the share again under its row lock, at the
 * generation the caller read.
 */
export async function createShareGuest({
  shareId,
  projectId,
  generation,
  name,
  userId = null,
}: {
  shareId: string;
  projectId: string;
  generation: number;
  name: string;
  /** The minddy account of a visitor who happens to be signed in. */
  userId?: string | null;
}): Promise<CreateShareGuestResult> {
  const id = randomUUID();
  const token = SESSION_PREFIX + randomBytes(32).toString("base64url");
  let storedName: string;
  try {
    storedName = await encodeGuestName(projectId, id, name);
  } catch {
    console.error("[share-guests] name encoding failed");
    return { ok: false, reason: "database_error" };
  }
  const { data, error } = await getServiceClient().rpc("create_share_guest_guarded", {
    p_id: id,
    p_share_id: shareId,
    p_generation: generation,
    p_display_name: storedName,
    p_session_token_hash: sha256Hex(token),
    p_user_id: userId,
    p_max_guests: MAX_SHARE_GUESTS,
  });
  if (error) {
    console.error("[share-guests] create failed:", error.message);
    return { ok: false, reason: "database_error" };
  }
  const result = data as { status?: unknown; guest?: Record<string, unknown> } | null;
  if (result?.status === "share_closed" || result?.status === "stale" ||
      result?.status === "too_many_guests") {
    return { ok: false, reason: result.status };
  }
  if (result?.status !== "ok" || result.guest?.id !== id) {
    console.error("[share-guests] invalid guarded create response");
    return { ok: false, reason: "database_error" };
  }
  return {
    ok: true,
    token,
    guest: { id, shareId, projectId, name, generation: Number(result.guest.generation) },
  };
}

/**
 * The guest a session cookie names on this share, or null: unknown token,
 * another share, removed guest, session opened under an older generation, or
 * idle for too long.
 */
export async function resolveShareGuest(
  share: { id: string; generation: number },
  token: string | null | undefined
): Promise<ShareGuestSession | null> {
  if (!token || !token.startsWith(SESSION_PREFIX) || token.length > 128) return null;
  const service = getServiceClient();
  const { data, error } = await service.from("share_guests")
    .select("id, share_id, project_id, display_name, generation, revoked_at, last_seen_at")
    .eq("session_token_hash", sha256Hex(token))
    .maybeSingle();
  if (error) throw new Error("Unable to read the guest session");
  if (!data || data.share_id !== share.id || data.revoked_at) return null;
  if (Number(data.generation) !== share.generation) return null;
  const lastSeen = new Date(data.last_seen_at as string).getTime();
  const now = Date.now();
  if (!Number.isFinite(lastSeen) || now - lastSeen > SESSION_IDLE_MS) return null;

  if (now - lastSeen > SEEN_REFRESH_MS) {
    afterOrNow(async () => {
      const { error: seenError } = await service.from("share_guests")
        .update({ last_seen_at: new Date(now).toISOString() }).eq("id", data.id as string);
      if (seenError) console.error("[share-guests] last seen update failed");
    });
  }

  return {
    id: data.id as string,
    shareId: data.share_id as string,
    projectId: data.project_id as string,
    name: await decodeGuestName(data.project_id as string, data.id as string,
      data.display_name as string),
    generation: Number(data.generation),
  };
}

/**
 * Remove a guest from a share. `actorId` is the member who removes them, or
 * null when the guest leaves on their own. The caller has authorized it.
 */
export async function revokeShareGuest(
  shareId: string,
  guestId: string,
  actorId: string | null
): Promise<boolean> {
  const { data, error } = await getServiceClient().rpc("revoke_share_guest_guarded", {
    p_guest_id: guestId, p_share_id: shareId, p_actor: actorId,
  });
  if (error) {
    console.error("[share-guests] revoke failed:", error.message);
    return false;
  }
  return (data as { status?: unknown } | null)?.status === "revoked";
}

/**
 * Everyone who joined a share with a name, most recently active first: the
 * link's history, kept when its settings change. `active` tells the guests
 * whose session still works (not removed, not idle, opened under the current
 * generation) from those who would have to join again. The caller has
 * authorized the read.
 */
export async function listShareGuests(
  share: { id: string; generation: number; projectId: string; disabled?: boolean },
  actorId: string | null = null
): Promise<ShareGuestSummary[]> {
  const { data, error } = await getServiceClient().from("share_guests")
    .select("id, project_id, display_name, created_at, last_seen_at, generation, revoked_at")
    .eq("share_id", share.id)
    .order("last_seen_at", { ascending: false })
    .limit(MAX_SHARE_GUESTS);
  if (error) throw new Error("Unable to list the share's guests");
  const idleBefore = Date.now() - SESSION_IDLE_MS;
  return Promise.all((data ?? []).map(async (row) => ({
    id: row.id as string,
    name: await decodeGuestName(share.projectId, row.id as string,
      row.display_name as string, actorId),
    created_at: row.created_at as string,
    last_seen_at: row.last_seen_at as string,
    active: !share.disabled
      && row.revoked_at == null
      && Number(row.generation) === share.generation
      && new Date(row.last_seen_at as string).getTime() >= idleBefore,
  })));
}

/**
 * The guests who can still act on the project's page links, or on one link
 * with `shareId`: who a mention menu offers beside the members. Not removed,
 * joined under their link's current generation, on a link that is enabled.
 * The caller has authorized the read.
 */
export async function listProjectShareGuests(
  projectId: string,
  shareId: string | null = null,
  actorId: string | null = null
): Promise<{ id: string; name: string }[]> {
  let query = getServiceClient().from("share_guests")
    .select("id, display_name, generation, view_shares!inner(generation, disabled_at, page_id)")
    .eq("project_id", projectId).is("revoked_at", null)
    .gte("last_seen_at", new Date(Date.now() - SESSION_IDLE_MS).toISOString())
    .is("view_shares.disabled_at", null).not("view_shares.page_id", "is", null)
    .order("created_at", { ascending: true }).limit(MAX_SHARE_GUESTS);
  if (shareId) query = query.eq("share_id", shareId);
  const { data, error } = await query;
  if (error) throw new Error("Unable to list the project's guests");
  const live = (data ?? []).filter((row) => {
    const share = row.view_shares as unknown as { generation: number } | { generation: number }[] | null;
    const generation = Array.isArray(share) ? share[0]?.generation : share?.generation;
    return Number(row.generation) === Number(generation);
  });
  return Promise.all(live.map(async (row) => ({
    id: row.id as string,
    name: await decodeGuestName(projectId, row.id as string, row.display_name as string, actorId),
  })));
}

/**
 * The names of guests, for a surface that shows the authors of page gestures.
 * Guests of another project never resolve: the lookup is scoped to
 * `projectId`, which the caller has authorized.
 */
export async function shareGuestNames(
  projectId: string,
  guestIds: readonly string[],
  actorId: string | null = null
): Promise<Map<string, string>> {
  const ids = [...new Set(guestIds.filter(Boolean))];
  const names = new Map<string, string>();
  for (let offset = 0; offset < ids.length; offset += 200) {
    const batch = ids.slice(offset, offset + 200);
    const { data, error } = await getServiceClient().from("share_guests")
      .select("id, display_name").eq("project_id", projectId).in("id", batch);
    if (error) throw new Error("Unable to read guest names");
    await Promise.all((data ?? []).map(async (row) => {
      names.set(row.id as string, await decodeGuestName(projectId, row.id as string,
        row.display_name as string, actorId));
    }));
  }
  return names;
}

/**
 * The names of the guests rows of several projects carry (notifications).
 * Each guest resolves within the project its own row names, which the caller
 * has checked the reader can see.
 */
export async function shareGuestNamesOfRows(
  rows: readonly { project_id?: string | null; guest_id?: string | null }[],
  actorId: string | null = null
): Promise<Map<string, string>> {
  const byProject = new Map<string, string[]>();
  for (const row of rows) {
    if (!row.project_id || !row.guest_id) continue;
    byProject.set(row.project_id, [...(byProject.get(row.project_id) ?? []), row.guest_id]);
  }
  const names = new Map<string, string>();
  await Promise.all([...byProject].map(async ([projectId, guestIds]) => {
    for (const [id, name] of await shareGuestNames(projectId, guestIds, actorId)) names.set(id, name);
  }));
  return names;
}

/**
 * Name the share guest who wrote each page last, for the "Edited by" line.
 * A page a member wrote last is returned as it is.
 */
export async function nameLastGuestWriters<T extends { updated_by?: string | null; updated_guest_id?: string | null }>(
  projectId: string,
  pages: readonly T[],
  actorId: string | null = null
): Promise<(T & { updated_guest_name?: string })[]> {
  const guestIds = pages.flatMap((page) =>
    !page.updated_by && page.updated_guest_id ? [page.updated_guest_id] : []);
  if (guestIds.length === 0) return [...pages];
  const names = await shareGuestNames(projectId, guestIds, actorId);
  return pages.map((page) => {
    const name = !page.updated_by && page.updated_guest_id ? names.get(page.updated_guest_id) : undefined;
    return name ? { ...page, updated_guest_name: name } : page;
  });
}

/**
 * Name the authors of rows about a page (comments, activity) for whoever
 * reads them.
 *
 * `guest_name` goes on every row a share guest wrote, for members and guests
 * alike. A guest reader has no member list to resolve accounts from, so with
 * `forGuest` the rows written by an account also carry `author_name`: the
 * display name, never the email address.
 */
export async function nameRowAuthors<T extends Record<string, unknown>>(
  projectId: string,
  rows: T[],
  { accountColumn, forGuest = false, actorId = null }: {
    accountColumn: "author_id" | "actor_id";
    forGuest?: boolean;
    actorId?: string | null;
  }
): Promise<(T & { guest_name?: string; author_name?: string })[]> {
  const guestIds = rows.map((row) => row.guest_id).filter((id): id is string => typeof id === "string");
  const accountIds = forGuest
    ? rows.map((row) => row[accountColumn]).filter((id): id is string => typeof id === "string")
    : [];
  if (guestIds.length === 0 && accountIds.length === 0) return rows;
  const [guests, accounts] = await Promise.all([
    guestIds.length ? shareGuestNames(projectId, guestIds, actorId) : new Map<string, string>(),
    accountIds.length ? fetchAuthUsersById(getServiceClient(), [...new Set(accountIds)]) : null,
  ]);
  return rows.map((row) => {
    const guestName = typeof row.guest_id === "string" ? guests.get(row.guest_id) : undefined;
    const account = accounts && typeof row[accountColumn] === "string"
      ? accounts.get(row[accountColumn] as string) : undefined;
    return {
      ...row,
      ...(guestName ? { guest_name: guestName } : {}),
      ...(account ? { author_name: displayName(toNamed(account), "") } : {}),
    };
  });
}

/** An edit of one page by one guest is reported to the database this often. */
const EDIT_REPORT_MS = 5 * 60 * 1000;
const reportedEdits = new Map<string, number>();

/**
 * Count one guest gesture in the share's daily statistics. Best effort.
 *
 * Typing arrives several batches a second: an edit is reported once per
 * guest, page and five minutes from this instance. The database counts it
 * once per guest, page and day whatever reaches it.
 */
export function recordShareGuestActivity(
  guest: { shareId: string; guestId: string | null },
  kind: "comment" | "edit",
  pageId: string | null = null
): void {
  if (!guest.guestId) return;
  const guestId = guest.guestId;
  if (kind === "edit") {
    const key = `${guestId}:${pageId ?? ""}`;
    const now = Date.now();
    const last = reportedEdits.get(key);
    if (last !== undefined && now - last < EDIT_REPORT_MS) return;
    if (reportedEdits.size > 5_000) reportedEdits.clear();
    reportedEdits.set(key, now);
  }
  afterOrNow(async () => {
    const { error } = await getServiceClient().rpc("record_share_guest_activity", {
      p_share: guest.shareId, p_guest: guestId, p_kind: kind, p_page: pageId,
    });
    if (error) console.error("[share-guests] activity count failed");
  });
}
