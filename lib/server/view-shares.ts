import "server-only";

import { materializePendingPages } from "@/lib/server/pages";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { getServiceClient } from "@/lib/supabase-service";
import { getProjectAccess } from "@/lib/server/project-access";
import { memberRoleFromRow, projectCapabilities } from "@/lib/project-roles";
import { publicProjectIconRoute } from "@/lib/server/project-icon-content";
import { decodeProjectName } from "@/lib/server/project-content";
import { decodeView } from "@/lib/server/view-content";
import { decodePageProjection } from "@/lib/server/page-content";
import { authenticationProof } from "@/lib/server/encryption/auth-proof";
import { decodeShareToken, encodeShareToken, shareTokenLookup,
  shouldProtectShareTokens } from "@/lib/server/encryption/share-token-content";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import { sha256Hex } from "@/lib/server/oauth/crypto";
import type { PageShare, ShareAccess, View, ViewShare } from "@/lib/types";
import type { Page } from "@/lib/pages";

/**
 * Public-link sharing of a saved view (MIN-26). One share per view, opt-in:
 * no row = private. The owner dialog receives the decrypted URL token and,
 * for the "password" level, the row holds a
 * scrypt(salt) hash of the password.
 *
 * view_shares is RLS deny-all: every read/write goes through the service
 * client, with access enforced HERE like lib/server/views.ts — the actor must
 * access the project, and a personal view (user_id not null) is only its
 * owner's; anything else reads as not found, the same signal RLS gives.
 *
 * ── A Wiki PAGE is another target (MIN-283) ──────────────────────
 *
 * The same table, the same `token` column, the same scrypt hash, the same
 * unlocking cookie: a published page only brings its target
 * (`page_id`) and its page-specific setting (`include_children`). Secret
 * hash, verify, unlock — is written only once below and
 * serves both; this is the reason for enlargement, and the only thing
 * never duplicate if a third target one day appears.
 */

export type ViewShareResult =
  | { ok: true; share: ViewShare | null }
  | {
      ok: false;
      status: number;
      /** Key into the ApiErrors i18n namespace. */
      errorKey:
        | "viewNotFound"
        | "passwordRequired"
        | "passwordTooShort"
        | "globalViewsNotShareable"
        | "readOnlyProject"
        | "databaseError";
    };

/** The path-scoped unlock cookie of links unlocked before MIN-1065. */
export const SHARE_UNLOCK_COOKIE = "mdy_share_unlock";

/**
 * A short, stable key for the cookies of ONE share (MIN-1065).
 *
 * A guest's requests go to the application's page API, outside `/p/<token>`,
 * so the cookies that authorize them cannot be scoped by path any more. They
 * are scoped by name instead: one unlock cookie and one guest session cookie
 * per share, each named after a digest of the share's token.
 */
export function shareCookieKey(token: string): string {
  return sha256Hex(`minddy-share-cookie:${token}`).slice(0, 16);
}

/** The unlock cookie of one share, sent on every path. */
export function shareUnlockCookieName(token: string): string {
  return `${SHARE_UNLOCK_COOKIE}_${shareCookieKey(token)}`;
}

/** Bind unlock cookies to the share, password, generation and a server-only secret.
 * Password changes, access changes, share replacement and service-key rotation
 * revoke existing cookies. A database-only reader cannot mint a cookie from the
 * stored password hash. Generation 1 keeps the value issued before shares had
 * a generation, so links unlocked before MIN-1065 stay unlocked.
 */
export function unlockCookieValue(token: string, passwordHash: string, generation = 1): string {
  return authenticationProof("share_unlock",
    generation > 1 ? [token, passwordHash, String(generation)] : [token, passwordHash]);
}

/**
 * Does the presented cookie open THIS share? In constant time (MIN-347).
 *
 * The value of the cookie IS the secret that gives access: compare it with `===`
 * stops at the first byte that differs, and this duration is measured. It was the
 * only comparison of repository secrecy which was not in constant time, on
 * an anonymous door that you can question as much as you want.
 *
 * Lengths compared first: `timingSafeEqual` LEVE on two buffers of
 * different sizes, and the expected length is public (64 hex characters).
 */
export function unlockCookieMatches(
  cookie: string | null | undefined,
  token: string,
  passwordHash: string,
  generation = 1
): boolean {
  if (!cookie) return false;
  const provided = Buffer.from(cookie);
  const expected = Buffer.from(unlockCookieValue(token, passwordHash, generation));
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/** Minimum share password length (MIN-347).

    A protected share is an ANONYMOUS door: no one is identified behind it,
    and the only secret is this password. He had none, so “1”
    was an acceptable setting — that is, a share declared as protected
    and open in fact. Eight characters against a salty scrypt, with the counter
    persistent of `share_unlock_attempts` on top: this is what makes the
    online guessing impractical.

    Value lives in an isomorphic module: the dialogues announce it, this
    function enforces it. */
export { MIN_SHARE_PASSWORD_LENGTH };

export function hashSharePassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifySharePassword(
  password: string,
  salt: string,
  hash: string
): boolean {
  const computed = scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, "hex");
  return computed.length === stored.length && timingSafeEqual(computed, stored);
}

/** The share row shape the service client reads (never sent to clients as-is). */
interface ShareRow {
  id: string;
  token: string;
  level: "password" | "public";
  password_salt: string | null;
  password_hash: string | null;
  created_by: string | null;
  /** Target page (MIN-283): the branch leaves with it, or does not leave. */
  include_children: boolean;
  /** What the link grants (MIN-1065). */
  access: ShareAccess;
  /** Rotates with the password, the level, the access and the disabled state. */
  generation: number;
  /** A disabled link answers like an unknown one. */
  disabled_at: string | null;
}

const SHARE_SELECT =
  "id, token, level, password_salt, password_hash, created_by, include_children, access, generation, disabled_at";

/** The row as stored, with the columns that arrive as text or absent normalized. */
function normalizeShareRow<Row extends Record<string, unknown>>(row: Row): Row & ShareRow {
  return {
    ...row,
    access: row.access === "comment" || row.access === "edit" ? row.access : "read",
    generation: Number(row.generation ?? 1) || 1,
    disabled_at: (row.disabled_at as string | null | undefined) ?? null,
  } as Row & ShareRow;
}

/** Same access rule as updateView: project access, personal view = owner only.
    Global views (project_id null) are not shareable in v1 — the public share
    renderer is single-project. Reading, publishing and revoking a link all
    need write access: readers never see share tokens (MIN-693). */
async function resolveShareView(
  viewId: string,
  actorId: string
): Promise<
  | { ok: true }
  | {
      ok: false;
      status: 400 | 403 | 404;
      errorKey: "viewNotFound" | "globalViewsNotShareable" | "readOnlyProject";
    }
> {
  const service = getServiceClient();
  const { data: view } = await service
    .from("views")
    .select("id, project_id, user_id")
    .eq("id", viewId)
    .maybeSingle();
  if (!view) return { ok: false, status: 404, errorKey: "viewNotFound" };
  if (view.user_id && view.user_id !== actorId) {
    return { ok: false, status: 404, errorKey: "viewNotFound" };
  }
  if (view.project_id === null) {
    return { ok: false, status: 400, errorKey: "globalViewsNotShareable" };
  }
  const access = await getProjectAccess(actorId, view.project_id as string);
  if (!access) return { ok: false, status: 404, errorKey: "viewNotFound" };
  if (!access.canWrite) return { ok: false, status: 403, errorKey: "readOnlyProject" };
  return { ok: true };
}

export async function getViewShare(
  viewId: string,
  actorId: string
): Promise<ViewShareResult> {
  const resolved = await resolveShareView(viewId, actorId);
  if (!resolved.ok) return resolved;

  const service = getServiceClient();
  const { data, error } = await service
    .from("view_shares")
    .select(SHARE_SELECT)
    .eq("view_id", viewId)
    .maybeSingle();
  if (error) {
    console.error("[view-shares] read failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const row = data ? normalizeShareRow(data) : null;
  return { ok: true, share: row && !row.disabled_at ? { level: row.level,
    token: await decodeShareToken(row.id, row.token) } : null };
}

export async function upsertViewShare({
  viewId,
  actorId,
  level,
  password,
}: {
  viewId: string;
  actorId: string;
  level: "password" | "public";
  password?: string;
}): Promise<ViewShareResult> {
  const resolved = await resolveShareView(viewId, actorId);
  if (!resolved.ok) return resolved;

  // A provided password is prepared outside the transaction because scrypt is
  // deliberately expensive. If it is omitted, the RPC preserves credentials
  // from the row it locks, rather than credentials from a stale application read.
  let password_salt: string | null = null;
  let password_hash: string | null = null;
  if (level === "password") {
    const trimmed = password?.trim();
    if (trimmed) {
      if (trimmed.length < MIN_SHARE_PASSWORD_LENGTH) {
        return { ok: false, status: 400, errorKey: "passwordTooShort" };
      }
      ({ salt: password_salt, hash: password_hash } = hashSharePassword(trimmed));
    }
  }

  const service = getServiceClient();
  const protectedTokens = await shouldProtectShareTokens(service);
  const id = randomUUID();
  const token = randomBytes(16).toString("base64url");
  const { data, error } = protectedTokens
    ? await service.rpc("upsert_view_share_guarded_protected", {
        p_id: id, p_view_id: viewId, p_level: level,
        p_token_cipher: await encodeShareToken(id, token),
        p_token_lookup: await shareTokenLookup(token),
        p_password_salt: password_salt, p_password_hash: password_hash,
        p_created_by: actorId,
      })
    : await service.rpc("upsert_view_share_guarded", {
        p_view_id: viewId, p_level: level, p_token: token,
        p_password_salt: password_salt, p_password_hash: password_hash,
        p_created_by: actorId,
      });
  if (error) {
    console.error("[view-shares] upsert failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const result = data as { status?: unknown; share?: unknown } | null;
  if (result?.status === "password_required") {
    return { ok: false, status: 400, errorKey: "passwordRequired" };
  }
  const row = result?.share as ShareRow | undefined;
  if (result?.status !== "ok" || !row?.token || !row.level) {
    console.error("[view-shares] invalid guarded upsert response");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, share: { level: row.level,
    token: await decodeShareToken(row.id, row.token) } };
}

export async function deleteViewShare(
  viewId: string,
  actorId: string
): Promise<ViewShareResult> {
  const resolved = await resolveShareView(viewId, actorId);
  if (!resolved.ok) return resolved;

  const { data, error } = await getServiceClient().rpc("revoke_view_share_guarded", {
    p_view_id: viewId,
  });
  if (error) {
    console.error("[view-shares] delete failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const result = data as { status?: unknown } | null;
  if (result?.status !== "absent" && result?.status !== "revoked") {
    console.error("[view-shares] invalid guarded revoke response");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, share: null };
}

/** The project, as the two public surfaces call it.

    `icon_url` is one of them: a published page bears the LOGO of the project in its
    header, like the feedback board (MIN-283). On a document sent to
    a customer is the only thing that says who it comes from. */
export interface PublicShareProject {
  id: string;
  key: string;
  name: string;
  owner_id: string;
  icon_url: string | null;
  orb_seed: string | null;
}

/** Everything the public /share/[token] page needs to authorize a visitor. */
export interface PublicShareContext {
  share: ShareRow;
  view: View;
  project: PublicShareProject;
}

/** What /p/[token] needs to know to make a page published (MIN-283). */
export interface PublicPageShareContext {
  share: ShareRow;
  page: Page;
  project: PublicShareProject;
}

/**
 * A sharing token, resolved on ITS target.
 *
 * The token is drawn from the same hat for both, and it is unique in the
 * table: it is therefore here, and nowhere else, that we learn what it is
 * is about. Both public routes call the same function and refuse this
 * which is not for them — a page token opened on `/share/…` is a 404,
 * pas un rendu de travers.
 */
export type PublicShareTarget =
  | ({ kind: "view" } & PublicShareContext)
  | ({ kind: "page" } & PublicPageShareContext);

/** A share row with its clear token and its target ids. */
export type ResolvedShareRow = ShareRow & { view_id: string | null; page_id: string | null };

/**
 * A share URL token → its live row, or null. Nothing about the target is read
 * here: this is what a guest's API request pays on every call (MIN-1065), and
 * what the public pages build on. A disabled share answers null.
 */
export async function findShareByToken(token: string): Promise<ResolvedShareRow | null> {
  if (!token || token.length > 256) return null;
  const service = getServiceClient();

  const select = `${SHARE_SELECT}, view_id, page_id`;
  const protectedTokens = await shouldProtectShareTokens(service);
  const indexed = protectedTokens
    ? await service.from("view_shares").select(select)
        .eq("token_lookup", await shareTokenLookup(token)).maybeSingle()
    : { data: null, error: null };
  if (indexed.error) throw indexed.error;
  const legacy = indexed.data ? null : await service.from("view_shares")
    .select(select).eq("token", token).maybeSingle();
  if (legacy?.error) throw legacy.error;
  const row = indexed.data ?? legacy?.data;
  if (!row) return null;
  const clearToken = await decodeShareToken(row.id as string, row.token as string);
  const supplied = Buffer.from(token);
  const expected = Buffer.from(clearToken);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
    return null;
  const share = normalizeShareRow({ ...(row as Record<string, unknown>), token: clearToken }) as
    unknown as ResolvedShareRow;
  return share.disabled_at ? null : share;
}

/**
 * The project of a shared page, when the page and the project are both live.
 * A trashed page or a deleted project closes its link without anyone
 * disabling it.
 */
export async function liveSharedPageProject(pageId: string): Promise<string | null> {
  const { data } = await getServiceClient().from("pages")
    .select("project_id, projects!inner(id, deleted_at)")
    .eq("id", pageId).is("deleted_at", null).is("projects.deleted_at", null)
    .maybeSingle();
  return (data?.project_id as string | undefined) ?? null;
}

/** Resolve a share URL token → share + target + live project, or null (→ 404). */
export async function getPublicShareTarget(
  token: string
): Promise<PublicShareTarget | null> {
  const row = await findShareByToken(token);
  if (!row) return null;
  const service = getServiceClient();
  const share: ShareRow = row;

  if (row.page_id) {
    // A trashed page ceases to be public immediately: the link
    // responds 404 without having to unpublish manually. The dividing line,
    // it survives — restoring the page returns the link, with the same token.
    // Typing still pending in the collaboration journal is written into the
    // row first: a public reader sees the latest text (MIN-688).
    await materializePendingPages(service, [row.page_id as string]);
    const { data: page } = await service
      .from("pages")
      .select("*")
      .eq("id", row.page_id as string)
      .is("deleted_at", null)
      .maybeSingle();
    if (!page) return null;
    const project = await livePublicProject(page.project_id as string);
    if (!project) return null;
    return { kind: "page", share,
      page: await decodePageProjection(page, null) as Page,
      project: { ...project, // The route serves the logo only once the share is unlocked.
        icon_url: publicProjectIconRoute(project.icon_url, token, "share") } };
  }

  const { data: view } = await service
    .from("views")
    .select("*")
    .eq("id", row.view_id as string)
    .maybeSingle();
  if (!view) return null;
  const project = await livePublicProject(view.project_id as string);
  if (!project) return null;
  // A personal view's link speaks for its owner: it closes when that person
  // leaves the project or can no longer write in it (MIN-1106). Nothing else
  // disables it, and nobody else can see it to revoke it.
  if (typeof view.user_id === "string" &&
      !await canStillPublish(project, view.user_id)) return null;
  return { kind: "view", share,
    view: await decodeView(view, null) as unknown as View,
    project: { ...project, icon_url: publicProjectIconRoute(project.icon_url, token, "share") } };
}

/** Resolve a share URL token → share + view + live project, or null (→ 404).
    A page token makes it `null`: it's not that door. */
export async function getPublicShareByToken(
  token: string
): Promise<PublicShareContext | null> {
  const target = await getPublicShareTarget(token);
  return target?.kind === "view" ? target : null;
}

/** Resolve a share URL token → share + page + live project, or null (→ 404). */
export async function getPublicPageShareByToken(
  token: string
): Promise<PublicPageShareContext | null> {
  const target = await getPublicShareTarget(token);
  return target?.kind === "page" ? target : null;
}

/** Whether a member may still publish a link of their own in the project. */
async function canStillPublish(
  project: { id: string; owner_id: string },
  userId: string,
): Promise<boolean> {
  if (project.owner_id === userId) return true;
  const { data, error } = await getServiceClient().from("project_members")
    .select("role, can_comment").eq("project_id", project.id).eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  return projectCapabilities(memberRoleFromRow(data.role), data.can_comment === true).canWrite;
}

export async function livePublicProject(
  projectId: string
): Promise<PublicShareProject | null> {
  const { data } = await getServiceClient()
    .from("projects")
    .select("id, key, name, owner_id, icon_url, orb_seed, encrypted_content, encryption_version")
    .eq("id", projectId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  return { id: data.id, key: data.key, owner_id: data.owner_id,
    icon_url: data.icon_url, orb_seed: data.orb_seed,
    name: await decodeProjectName(data) };
}

/* ── The PAGE as a target (MIN-283) ──────────────────── ───────────────────── */

export type PageShareResult =
  | { ok: true; share: PageShare | null }
  | {
      ok: false;
      status: number;
      /** Key into the ApiErrors i18n namespace. */
      errorKey:
        | "pageNotFound"
        | "passwordRequired"
        | "passwordTooShort"
        | "shareAccessNeedsPassword"
        | "readOnlyProject"
        | "databaseError";
    };

/** The share returned to the people who manage it: the link and its settings. */
function toPageShare(row: ShareRow): PageShare {
  return {
    level: row.level,
    token: row.token,
    include_children: row.include_children,
    access: row.access,
  };
}

/**
 * The page must exist, not be in the trash, and its project must be
 * accessible to the actor. Everything else reads “page not found” — the same
 * signal that RLS would give, and the only one that says nothing about what
 * exists elsewhere.
 */
async function resolveSharePage(
  pageId: string,
  actorId: string
): Promise<
  | { ok: true; projectId: string }
  | { ok: false; status: 403 | 404; errorKey: "pageNotFound" | "readOnlyProject" }
> {
  const service = getServiceClient();
  const { data: page } = await service
    .from("pages")
    .select("id, project_id")
    .eq("id", pageId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!page) return { ok: false, status: 404, errorKey: "pageNotFound" };
  const access = await getProjectAccess(actorId, page.project_id as string);
  if (!access) return { ok: false, status: 404, errorKey: "pageNotFound" };
  // Readers neither see the share token nor share or disable (MIN-693).
  if (!access.canWrite) return { ok: false, status: 403, errorKey: "readOnlyProject" };
  return { ok: true, projectId: page.project_id as string };
}

/** The share row of a page, disabled or not, with its clear token. */
async function readPageShareRow(pageId: string): Promise<ShareRow | null> {
  const { data, error } = await getServiceClient()
    .from("view_shares")
    .select(SHARE_SELECT)
    .eq("page_id", pageId)
    .maybeSingle();
  if (error) throw new Error("Unable to read the page share");
  if (!data) return null;
  const row = normalizeShareRow(data);
  return { ...row, token: await decodeShareToken(row.id, row.token) };
}

/** A page's active share for the people who manage it; null when there is none. */
export async function getPageShare(
  pageId: string,
  actorId: string
): Promise<PageShareResult> {
  const resolved = await resolveSharePage(pageId, actorId);
  if (!resolved.ok) return resolved;
  try {
    const row = await readPageShareRow(pageId);
    return { ok: true, share: row && !row.disabled_at ? toPageShare(row) : null };
  } catch {
    console.error("[view-shares] page read failed");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
}

/**
 * The share a manager's request may act on: the page's share row, its
 * project, and the proof that the actor may write there. Null when any of it
 * is missing, which every caller answers as not found.
 */
export async function managedPageShare(
  pageId: string,
  actorId: string
): Promise<{ shareId: string; projectId: string; generation: number; disabled: boolean } | null> {
  const resolved = await resolveSharePage(pageId, actorId);
  if (!resolved.ok) return null;
  const row = await readPageShareRow(pageId);
  return row ? {
    shareId: row.id, projectId: resolved.projectId,
    generation: row.generation, disabled: !!row.disabled_at,
  } : null;
}

/**
 * Share a page, or change the settings of its share.
 *
 * The token SURVIVES changes of level, access and settings, like a view's: a
 * link already sent to a customer should not die because “include subpages”
 * was ticked. Only a link that was DISABLED gets a new address when it is
 * enabled again: it was withdrawn on purpose.
 *
 * A public link is read-only (MIN-1065). Commenting and editing identify the
 * visitor by a name they type, which is only acceptable behind a password.
 * The database refuses the combination too; this answer just names it.
 *
 * One guarded function writes the row: it locks the page's share, keeps the
 * stored password when none is supplied, forces subpages for a database (its
 * entries ARE subpages) and records the change in the permission trail.
 */
export async function upsertPageShare({
  pageId,
  actorId,
  level,
  access,
  password,
  includeChildren,
}: {
  pageId: string;
  actorId: string;
  level: "password" | "public";
  /** Omitted: the stored access for a protected link, `read` otherwise. */
  access?: ShareAccess;
  password?: string;
  includeChildren?: boolean;
}): Promise<PageShareResult> {
  const resolved = await resolveSharePage(pageId, actorId);
  if (!resolved.ok) return resolved;
  if (level === "public" && access && access !== "read") {
    return { ok: false, status: 400, errorKey: "shareAccessNeedsPassword" };
  }

  let existing: ShareRow | null;
  try {
    existing = await readPageShareRow(pageId);
  } catch {
    console.error("[view-shares] page read failed");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }

  // A provided password is hashed outside the transaction: scrypt is
  // deliberately expensive. Omitted, the function keeps the stored one.
  let password_salt: string | null = null;
  let password_hash: string | null = null;
  if (level === "password") {
    const trimmed = password?.trim();
    if (trimmed) {
      if (trimmed.length < MIN_SHARE_PASSWORD_LENGTH) {
        return { ok: false, status: 400, errorKey: "passwordTooShort" };
      }
      ({ salt: password_salt, hash: password_hash } = hashSharePassword(trimmed));
    }
  }

  const service = getServiceClient();
  // A new address for a new share, and for one enabled again after it was
  // disabled; the function ignores it for a share that is live.
  const needsToken = !existing || !!existing.disabled_at;
  const token = needsToken ? randomBytes(16).toString("base64url") : null;
  const id = existing?.id ?? randomUUID();
  const protect = token !== null && await shouldProtectShareTokens(service);
  const { data, error } = await service.rpc("upsert_page_share_guarded", {
    p_id: id,
    p_page_id: pageId,
    p_level: level,
    p_access: level === "public" ? "read"
      : access ?? (existing && !existing.disabled_at ? existing.access : "read"),
    p_token: token === null ? null : protect ? await encodeShareToken(id, token) : token,
    p_token_lookup: token !== null && protect ? await shareTokenLookup(token) : null,
    p_password_salt: password_salt,
    p_password_hash: password_hash,
    p_include_children: includeChildren ?? null,
    p_actor: actorId,
  });
  if (error) {
    console.error("[view-shares] page upsert failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const result = data as { status?: unknown; share?: Record<string, unknown> } | null;
  if (result?.status === "password_required") {
    return { ok: false, status: 400, errorKey: "passwordRequired" };
  }
  if (result?.status === "page_not_found") {
    return { ok: false, status: 404, errorKey: "pageNotFound" };
  }
  if (result?.status !== "ok" || !result.share?.id || !result.share.token) {
    console.error("[view-shares] invalid guarded page upsert response");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const row = normalizeShareRow(result.share);
  return { ok: true, share: toPageShare({ ...row,
    token: await decodeShareToken(row.id, row.token) }) };
}

/**
 * Stop sharing a page: the link stops responding immediately and its guests
 * lose their session. The row stays, disabled, so the statistics of the link
 * remain readable on the project's shared items page.
 */
export async function deletePageShare(
  pageId: string,
  actorId: string
): Promise<PageShareResult> {
  const resolved = await resolveSharePage(pageId, actorId);
  if (!resolved.ok) return resolved;

  const service = getServiceClient();
  const { data: row, error: readError } = await service.from("view_shares")
    .select("id").eq("page_id", pageId).maybeSingle();
  if (readError) {
    console.error("[view-shares] page read failed:", readError.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!row) return { ok: true, share: null };
  const { data, error } = await service.rpc("disable_share_guarded", {
    p_share_id: row.id, p_actor: actorId,
  });
  const status = (data as { status?: unknown } | null)?.status;
  if (error || (status !== "disabled" && status !== "absent")) {
    console.error("[view-shares] page disable failed:", error?.message ?? "invalid response");
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, share: null };
}
