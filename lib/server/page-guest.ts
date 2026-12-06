import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import type { SupabaseClient } from "@supabase/supabase-js";

import { descendantIds } from "@/lib/pages";
import type { ShareAccess } from "@/lib/types";

/**
 * The GUEST of a share link, as the page modules see them (MIN-1065).
 *
 * A guest reaches the same server code as a member, through the same routes.
 * What differs is decided in three places only: `resolvePageActor`
 * (lib/server/page-actor.ts) authenticates the link and fills the slot below,
 * `pageActorAccess` answers the project-level question every page module
 * asks, and `guestReachesPage` keeps a guest inside the shared branch.
 *
 * ## The actor id of a guest is not a user id
 *
 * Page code threads the actor as `actorId: string`. A guest's is
 * `share:<share id>` (reading) or `guest:<guest id>` (named, commenting or
 * editing), never a UUID. Two consequences, both intended:
 *
 * - it grants nothing by itself: `currentPageGuest` only returns the guest
 *   that the authentication boundary resolved for THIS request, so a guest id
 *   that reaches a module outside that request reads as no access;
 * - a code path that was not taught about guests and writes the id into an
 *   account column fails on the database's UUID check instead of storing a
 *   wrong author.
 */
export interface GuestPageActor {
  kind: "guest";
  /** `guest:<id>` with a session, `share:<id>` without. */
  id: string;
  shareId: string;
  /** The share's URL token, as the visitor presented it. */
  token: string;
  /** Null for a visitor who only reads. */
  guestId: string | null;
  name: string | null;
  projectId: string;
  rootPageId: string;
  includeChildren: boolean;
  access: ShareAccess;
  canComment: boolean;
  canWrite: boolean;
  generation: number;
}

const GUEST_PREFIX = "guest:";
const SHARE_PREFIX = "share:";

export function guestActorId(shareId: string, guestId: string | null): string {
  return guestId ? `${GUEST_PREFIX}${guestId}` : `${SHARE_PREFIX}${shareId}`;
}

/** Whether an actor id names a share visitor rather than an account. */
export function isGuestActorId(actorId: string | null | undefined): boolean {
  return typeof actorId === "string" &&
    (actorId.startsWith(GUEST_PREFIX) || actorId.startsWith(SHARE_PREFIX));
}

/** The account behind an actor id, or null for a share visitor. */
export function actorUserId(actorId: string | null | undefined): string | null {
  return actorId && !isGuestActorId(actorId) ? actorId : null;
}

/** The guest session behind an actor id, or null (an account, a reader). */
export function actorGuestId(actorId: string | null | undefined): string | null {
  return typeof actorId === "string" && actorId.startsWith(GUEST_PREFIX)
    ? actorId.slice(GUEST_PREFIX.length) : null;
}

/** The author columns of a row written by `actorId`: one of the two at most. */
export function authorColumns<User extends string, Guest extends string>(
  actorId: string | null | undefined,
  userColumn: User,
  guestColumn: Guest
): Record<User | Guest, string | null> {
  return {
    [userColumn]: actorUserId(actorId),
    [guestColumn]: actorGuestId(actorId),
  } as Record<User | Guest, string | null>;
}

interface GuestSlot {
  guest: GuestPageActor | null;
  /** The shared branch, read once per request. */
  branch: Promise<Set<string>> | null;
}

const guestSlot = new AsyncLocalStorage<GuestSlot>();

/**
 * Open the slot in the CALLER's async context: synchronously, before the
 * caller's first `await`, like `openRequestActorSlot`. Only
 * `resolvePageActor` calls it.
 */
export function openPageGuestSlot(): void {
  guestSlot.enterWith({ guest: null, branch: null });
}

/** Record the guest the authentication boundary resolved for this request. */
export function setPageGuest(guest: GuestPageActor): void {
  const slot = guestSlot.getStore();
  if (!slot) throw new Error("No page guest slot is open");
  slot.guest = guest;
  slot.branch = null;
}

/** Run `work` as `guest`: for tests and for code outside a route handler. */
export function withPageGuest<T>(guest: GuestPageActor, work: () => T): T {
  return guestSlot.run({ guest, branch: null }, work);
}

/**
 * The guest behind `actorId`, when this request authenticated them. A guest
 * id that does not match the request's guest answers null: no access.
 */
export function currentPageGuest(actorId: string | null | undefined): GuestPageActor | null {
  if (!isGuestActorId(actorId)) return null;
  const guest = guestSlot.getStore()?.guest ?? null;
  return guest && guest.id === actorId ? guest : null;
}

/** What a page module needs to know about its actor in a project. */
export interface PageActorAccess {
  canWrite: boolean;
  canComment: boolean;
  /** Null for a member. */
  guest: GuestPageActor | null;
}

/**
 * The ids of the shared branch: the root alone, or the root and its live
 * descendants when the share includes subpages. Read once per request.
 */
export function guestBranch(service: SupabaseClient, guest: GuestPageActor): Promise<Set<string>> {
  const slot = guestSlot.getStore();
  if (slot?.guest === guest && slot.branch) return slot.branch;
  const read = readBranch(service, guest);
  if (slot?.guest === guest) slot.branch = read;
  return read;
}

async function readBranch(service: SupabaseClient, guest: GuestPageActor): Promise<Set<string>> {
  const { data: root, error: rootError } = await service.from("pages").select("id")
    .eq("id", guest.rootPageId).eq("project_id", guest.projectId)
    .is("deleted_at", null).maybeSingle();
  if (rootError) throw new Error("Unable to read the shared page");
  if (!root) return new Set();
  if (!guest.includeChildren) return new Set([guest.rootPageId]);
  const hierarchy: { id: string; parent_id: string | null }[] = [];
  for (let after: string | null = null; ;) {
    let query = service.from("pages").select("id, parent_id")
      .eq("project_id", guest.projectId).is("deleted_at", null).order("id").limit(1000);
    if (after) query = query.gt("id", after);
    const { data, error } = await query;
    if (error) throw new Error("Unable to read the shared branch");
    hierarchy.push(...((data ?? []) as { id: string; parent_id: string | null }[]));
    if (!data || data.length < 1000) break;
    after = data[data.length - 1].id as string;
  }
  return new Set([guest.rootPageId, ...descendantIds(hierarchy, guest.rootPageId)]);
}

/** Whether `pageId` is the shared page or, with subpages included, below it. */
export async function guestReachesPage(
  service: SupabaseClient,
  guest: GuestPageActor,
  pageId: string
): Promise<boolean> {
  if (pageId === guest.rootPageId) return (await guestBranch(service, guest)).size > 0;
  if (!guest.includeChildren) return false;
  return (await guestBranch(service, guest)).has(pageId);
}

/** A page created inside the branch during this request joins it. */
export function noteGuestBranchPage(guest: GuestPageActor, pageId: string): void {
  const slot = guestSlot.getStore();
  if (slot?.guest !== guest || !slot.branch) return;
  slot.branch = slot.branch.then((ids) => new Set([...ids, pageId]));
}
