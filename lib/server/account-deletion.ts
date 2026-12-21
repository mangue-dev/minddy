import { issueStore } from "@/lib/server/issue-store";
import { commentStore } from "@/lib/server/comment-store";
import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { cancelStripeSubscription,
  listLiveStripeSubscriptionIds, isStripeConfigured } from "@/lib/server/stripe";
import { deleteUserAiKey } from "@/lib/server/managed-ai-key";
import { pageFilePathsForProjects } from "@/lib/server/page-files";
import { FORGE_ATTACHMENTS_BUCKET } from "@/lib/forge-image-assets";
import {
  forgeAttachmentPathsForProjects,
  listStoragePrefix,
  projectIconPaths,
} from "@/lib/server/project-storage";
import { decodeProjectName } from "@/lib/server/project-content";
import { revokeAppleAuthorizations } from "@/lib/server/apple-sign-in";

/**
 * Account deletion (MIN-119, GDPR art. 17 — right to erasure).
 *
 * Immediate and definitive: no trash, no grace period. The scheme
 * is already done for this — `auth.users` cascades over everything that is personal and
 * sets the author columns to NULL, so that the thread of a shared ticket
 * remains readable without no longer designating anyone.
 *
 * THE consequence to never be silenced : `projects.owner_id … on delete cascade`.
 * Deleting your account destroys the projects you own, with their
 * tickets, their files and the access of their other members. It is the role of
 * `previewAccountDeletion()` to encrypt it BEFORE the person confirms —
 * an irreversible deletion is only acceptable if it has been announced.
 *
 * The order of operations counts: what the cascade does not take away must leave
 * first, otherwise we lose track of what needed to be cleaned.
 * 1. the Stripe subscription (no reason to continue charging);
 * 2. the storage objects (LINES cascade, not FILES);
 * 3. the managed AI key and the Sign in with Apple authorization, held by
 *    third parties;
 * 4. the account itself, which takes away the rest. In the same transaction, a
 *    trigger on `auth.users` deletes the owned projects before the author
 *    columns are cleared (MIN-1239, `delete_account_owned_projects`).
 */

type Service = ReturnType<typeof getServiceClient>;

async function listAccountScopedIds(
  service: Service,
  table: "projects",
  userId: string,
): Promise<string[]> {
  const ids: string[] = [];
  let lastId: string | null = null;
  for (;;) {
    let query = service.from(table).select("id").eq("owner_id", userId)
      .order("id", { ascending: true }).limit(500);
    if (lastId) query = query.gt("id", lastId);
    const { data, error } = await query;
    if (error) throw new Error(`Unable to enumerate ${table} for account erasure`);
    ids.push(...(data ?? []).map((row) => row.id as string));
    if (!data || data.length < 500) return ids;
    lastId = data[data.length - 1].id as string;
  }
}

export interface DeletionPreview {
  /** Projects that will be destroyed — those that the person owns. */
  ownedProjects: Array<{ id: string; name: string; memberCount: number }>;
  /** Tickets contained in these projects. */
  issueCount: number;
  /** Members of other accounts who will lose access. */
  affectedMemberCount: number;
  /** Comments written by the person, here and elsewhere. */
  commentCount: number;
  /** Is a paid subscription in progress? */
  hasActiveSubscription: boolean;
}

/** What deletion will destroy, encrypted, for the confirmation screen. */
export async function previewAccountDeletion(userId: string): Promise<DeletionPreview> {
  const service = getServiceClient();

  const { data: projects } = await service
    .from("projects")
    .select("id, name, encrypted_content, encryption_version")
    .eq("owner_id", userId)
    .is("deleted_at", null);

  const ownedIds = (projects ?? []).map((p) => p.id as string);

  const [members, issues, comments, billing] = await Promise.all([
    ownedIds.length
      ? service.from("project_members").select("project_id, user_id").in("project_id", ownedIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    ownedIds.length
      ? issueStore(service).select("id", { count: "exact", head: true }).in("project_id", ownedIds)
      : Promise.resolve({ count: 0 }),
    commentStore(service, "comments").select("id", { count: "exact", head: true }).eq("author_id", userId),
    service
      .from("billing_accounts")
      .select("stripe_subscription_id, stripe_subscription_status")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const memberRows = (members.data ?? []) as Array<{ project_id: string; user_id: string }>;
  const perProject = new Map<string, number>();
  const others = new Set<string>();
  for (const row of memberRows) {
    perProject.set(row.project_id, (perProject.get(row.project_id) ?? 0) + 1);
    if (row.user_id !== userId) others.add(row.user_id);
  }

  const status = billing.data?.stripe_subscription_status as string | undefined;

  return {
    ownedProjects: await Promise.all((projects ?? []).map(async (p) => ({
      id: p.id as string,
      name: await decodeProjectName(p, userId),
      // +1: the owner has no line in project_members.
      memberCount: (perProject.get(p.id as string) ?? 0) + 1,
    }))),
    issueCount: issues.count ?? 0,
    affectedMemberCount: others.size,
    commentCount: comments.count ?? 0,
    hasActiveSubscription:
      !!billing.data?.stripe_subscription_id &&
      (status === "active" || status === "trialing" || status === "past_due"),
  };
}

export interface DeletionResult {
  deletedProjects: number;
  removedStorageObjects: number;
  subscriptionCanceled: boolean;
  /** What could not be cleaned — the deletion of the account took place when
 itself, these lines are used to finish the cleaning by hand. */
  warnings: string[];
}

/** Deletes a batch of objects, without ever failing to delete the account. */
async function removeObjects(
  service: Service,
  bucket: string,
  paths: string[],
  warnings: string[]
): Promise<number> {
  if (paths.length === 0) return 0;
  // Storage caps a `remove`: we cut it.
  let removed = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const chunk = paths.slice(i, i + 100);
    const { error } = await service.storage.from(bucket).remove(chunk);
    if (error) warnings.push(`storage ${bucket}: ${error.message}`);
    else removed += chunk.length;
  }
  return removed;
}

/**
 * Clears the account and everything related to it. Idempotent in fact: a
 * second call to an account that has already left fails at step 4 with a clear
 * message, it does not destroy anything else.
 */
export async function deleteAccount(userId: string): Promise<DeletionResult> {
  const service = getServiceClient();
  const warnings: string[] = [];

  // ── 1. Stripe subscription ─────────────────────────────────────────────
  let subscriptionCanceled = false;
  const { data: billing } = await service
    .from("billing_accounts")
    .select("stripe_customer_id, stripe_subscription_id, stripe_subscription_status")
    .eq("user_id", userId)
    .maybeSingle();

  const subscriptionId = billing?.stripe_subscription_id as string | undefined;
  const status = billing?.stripe_subscription_status as string | undefined;
  const customerId = billing?.stripe_customer_id as string | undefined;
  if (isStripeConfigured() && (customerId || (subscriptionId && status !== "canceled"))) {
    try {
      // Every subscription of the customer, not only the tracked one: a
      // second paid checkout would otherwise keep billing a deleted account
      // (MIN-1106).
      const live = new Set(customerId ? await listLiveStripeSubscriptionIds(customerId) : []);
      if (subscriptionId && status !== "canceled") live.add(subscriptionId);
      for (const id of live) await cancelStripeSubscription(id);
      subscriptionCanceled = live.size > 0;
    } catch (e) {
      // We continue: leaving a subscription pending is a problem of
      // billing to be paid by hand, not a reason to refuse a right.
      warnings.push(`stripe: ${(e as Error).message}`);
    }
  }

  // ── 2. Storage paths ───────────────────────────────────────────────────
  // The `attachments` lines cascade with the project, the FILES do not: without
  // this passage they would remain in the bucket with nothing left to designate them.
  // Paths are READ here, while their rows still exist, but the objects are only
  // removed once the account row is gone (MIN-767): a database failure must
  // leave a whole account behind, not one whose files were already erased.
  const ownedIds = await listAccountScopedIds(service, "projects", userId);
  const pending: Array<{ bucket: string; paths: string[] }> = [];

  if (ownedIds.length) {
    // A link type resource has no object — `storage_path` null.
    const { data: attachments } = await service
      .from("attachments")
      .select("storage_path")
      .in("project_id", ownedIds)
      .not("storage_path", "is", null);
    pending.push({
      bucket: "attachments",
      paths: (attachments ?? []).map((a) => a.storage_path as string),
    });

    // Files placed IN page bodies (MIN-280): same bucket, same
    // rule, other table. Without this passage, deleting an account would leave
    // storage all the images from the wikis of its projects.
    pending.push({
      bucket: "attachments",
      paths: await pageFilePathsForProjects(service, ownedIds),
    });

    // Project icons: one per project, extension unknown → we list.
    pending.push({ bucket: "project-icons", paths: await projectIconPaths(service, ownedIds) });

    // Remove private, project-scoped forge objects and historical PR paths
    // whose repository has no surviving project link.
    pending.push({
      bucket: FORGE_ATTACHMENTS_BUCKET,
      paths: await forgeAttachmentPathsForProjects(service, ownedIds),
    });
  }

  // Assistant chat uploads: no basic lines, only
  // objects under `chat/{user_id}/`.
  pending.push({
    bucket: "attachments",
    paths: await listStoragePrefix(service, "attachments", `chat/${userId}`),
  });

  // The auth-user cascade removes the avatar row, not the public storage
  // object. Read its path while the row still exists.
  const { data: avatar } = await service
    .from("user_avatars")
    .select("image_path")
    .eq("user_id", userId)
    .maybeSingle();
  const avatarPath = avatar?.image_path as string | null | undefined;
  if (avatarPath) pending.push({ bucket: "user-avatars", paths: [avatarPath] });

  // ── 3. Managed AI key ──────────────────────────────────────────────────
  // Deleted at OpenRouter, then its row (MIN-761). A failure is reported, not
  // fatal: the row cascades with the account and the admin orphan sweep
  // removes the key it no longer references.
  try {
    await deleteUserAiKey(userId);
  } catch (e) {
    warnings.push(`managed AI key: ${(e as Error).message}`);
  }

  // Sign in with Apple (App Review guideline 5.1.1(v)): the authorization
  // is revoked at Apple while its tokens, which cascade with the account,
  // still exist. A refusal is reported, not fatal.
  const apple = await revokeAppleAuthorizations(userId, service);
  warnings.push(...apple.warnings);

  // ── 4. The account ─────────────────────────────────────────────────────
  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);

  // ── 5. Storage objects ─────────────────────────────────────────────────
  let removedStorageObjects = 0;
  for (const { bucket, paths } of pending) {
    removedStorageObjects += await removeObjects(service, bucket, paths, warnings);
  }

  return {
    deletedProjects: ownedIds.length,
    removedStorageObjects,
    subscriptionCanceled,
    warnings,
  };
}
