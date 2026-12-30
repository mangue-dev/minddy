import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createTranslator } from "next-intl";

import { getServiceClient } from "@/lib/supabase-service";
import { getProjectAccess, type ProjectAccess } from "@/lib/server/project-access";
import {
  fetchAuthUsersById,
  findAuthUserByEmail,
  toNamed,
} from "@/lib/server/auth-users";
import { displayName } from "@/lib/display-name";
import { getMemberLimit } from "@/lib/server/entitlements";
import { afterOrNow } from "@/lib/server/after-safe";
import { isPushConfigured } from "@/lib/server/push/vapid";
import { isApnsConfigured } from "@/lib/server/push/apns";
import { notificationDevicesOf } from "@/lib/server/push/routing";
import { sendPushToDevices } from "@/lib/server/push/send";
import { sendInvitationEmail } from "@/lib/server/invitation-email";
import { loadInvitationProjectIcon } from "@/lib/server/invitation-email-icon";
import { findAvatarSeed } from "@/lib/server/avatar-seeds";
import { capability, instanceCanInvite } from "@/lib/server/capabilities";
import { hasTrustedAddress, instanceHasMail, isAddressUnverified } from "@/lib/server/address-trust";
import type { Invitation } from "@/lib/types";
import { isMemberRole, type MemberRole } from "@/lib/project-roles";
import { intlLocaleByLocale, type Locale } from "@/i18n/config";
import { pushMessages, toPushLocale } from "@/lib/server/push/payload";
import { readProjectNames } from "@/lib/server/project-content";
import {
  decryptInvitationEmail,
  encryptInvitationEmail,
  invitationEmailIndex,
  isInvitationEncryptionConfigured,
  isInvitationEncryptionEnabled,
  shouldProtectInvitations,
  legacyInvitationEmailColumns,
  missingInvitationEncryptionSchema,
  type InvitationEmailColumns,
} from "@/lib/server/encryption/invitation-email";
import { createInvitationToken } from "@/lib/server/encryption/invitation-token-digest";
import { interruptGuestCodeSessions } from "@/lib/server/code-sessions/sharing";
import { resolveCollaborator } from "@/lib/server/collaborators";
import { normalizeEmailAddress } from "@/lib/auth-entry";

/**
 * Shared project-membership cores, used by /api/projects/[id]/members and the
 * assistant's member tools. Writes go through the customer service (RLS bypassed),
 * so access is enforced HERE: the owner and members invite, readers do not
 * (MIN-1105); an invitation is cancelled or resent by the owner or by whoever
 * sent it; removing another member is owner-only, and a member may remove only
 * themselves (leave).
 *
 * **We invite an ADDRESS, not an account** (MIN-197). The invitation is a line
 * `project_invitations` that the guest accepts from his inbox; it can be born
 * without `invited_user_id` when the address does not yet have a minddy account, and gets
 * attached to an account later — at the first session whose verified email
 * matches (`attachPendingInvitations`, called by /auth/callback). Email delivery
 * is best-effort and optional: without an email provider, the invitation remains
 * available in the in-app inbox once that verified account exists.
 *
 * We NEVER join automatically: acceptance remains a gesture from
 * the guest (PATCH /api/projects/invitations).
 */

/** Invitations one account may send or resend in a day, across its projects. */
export const INVITATIONS_PER_DAY = 50;

/**
 * Whether the account still has invitations left today: the rows it created,
 * resent or cancelled in the last 24 hours, whatever became of them.
 */
async function withinInvitationBudget(service: SupabaseClient, actorId: string): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await service
    .from("project_invitations")
    .select("id", { count: "exact", head: true })
    .eq("invited_by", actorId)
    // `updated_at` starts at the creation and moves on every resend or
    // cancellation (`project_invitations_set_updated_at`).
    .gte("updated_at", since);
  if (error) {
    // Fail closed: an unknown count must not send an unbounded email.
    console.error("[members] invitation budget read failed:", error.message);
    return false;
  }
  return (count ?? 0) < INVITATIONS_PER_DAY;
}

/**
 * Who may invite into a project (MIN-1105): the owner and members, the same
 * people who may write. A reader only reads, invitations included.
 */
export function canInvite(access: Pick<ProjectAccess, "canWrite">): boolean {
  return access.canWrite;
}

type InviteError =
  | "projectNotFound"
  | "readerCannotInvite"
  | "localInstanceCannotInvite"
  | "invalidEmail"
  | "collaboratorNotFound"
  | "invalidRole"
  | "alreadyOwner"
  | "alreadyMember"
  | "invitationAlreadyPending"
  | "invitationDailyLimit"
  | "memberLimitReached"
  | "databaseError";

export async function inviteMember({
  projectId,
  actorId,
  email,
  userId,
  role = "member",
  canComment = false,
  origin,
  locale = "en",
}: {
  projectId: string;
  actorId: string;
  email?: unknown;
  /**
   * Invite an account instead of an address (MIN-689). Allowed only for
   * someone who has joined another project of the inviter; their verified
   * email is then resolved here, never taken from the caller.
   */
  userId?: unknown;
  /** Role granted on acceptance (MIN-693): `member` (default) or `reader`. */
  role?: unknown;
  /** Reader-only: allowed to comment once accepted. */
  canComment?: unknown;
  /** Origin of the deployment, for the email link. Default: the canonical URL. */
  origin?: string;
  /** Email language. We do not know that of the guest — we take that of
 the inviter, who is the person from whom the guest is waiting for the message. */
  locale?: Locale;
}): Promise<
  | {
      ok: true;
      invitation: Invitation;
      /** Whether an email goes to the address; without application mail
       * the inviter shares the invite link instead (MIN-855). */
      emailed: boolean;
    }
  | {
      ok: false;
      status: number;
      errorKey: InviteError;
      /** Values ​​of the message when its key carries a placeholder (`{limit}`). */
      errorParams?: Record<string, string | number>;
    }
> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!canInvite(access)) {
    return { ok: false, status: 403, errorKey: "readerCannotInvite" };
  }
  if (!instanceCanInvite()) {
    return { ok: false, status: 403, errorKey: "localInstanceCannotInvite" };
  }

  if (!isMemberRole(role) || typeof canComment !== "boolean") {
    return { ok: false, status: 400, errorKey: "invalidRole" };
  }
  const invitedCanComment = role === "reader" && canComment;

  let normalized =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  let collaborator: { id: string; email: string } | null = null;
  if (userId !== undefined && userId !== null) {
    collaborator = typeof userId === "string" && userId
      ? await resolveCollaborator(getServiceClient(), actorId, userId)
      : null;
    // The same answer whether the account is unknown, unverified or simply
    // not a collaborator: an id must not probe who exists.
    if (!collaborator) return { ok: false, status: 404, errorKey: "collaboratorNotFound" };
    normalized = collaborator.email;
  }
  // One plain mailbox: it becomes the recipient of an email we send.
  const mailbox = normalizeEmailAddress(normalized);
  if (!mailbox) return { ok: false, status: 400, errorKey: "invalidEmail" };
  normalized = mailbox;

  const service = getServiceClient();

  // Each invitation may send an email to any address, under the inviter's
  // project name and display name. Cancelling frees the address at once, so
  // without a durable budget an invite and cancel loop relays email
  // (MIN-1106). Cancelled rows are kept, so they count.
  if (!(await withinInvitationBudget(service, actorId))) {
    return { ok: false, status: 429, errorKey: "invitationDailyLimit" };
  }

  // Resolve the email to an existing minddy account — live, via Supabase Auth.
  // `null` is no longer a rejection (MIN-197): the invitation goes out
  // anyway, without `invited_user_id`, and the email does the rest.
  // A collaborator is already known by id: no need to search the accounts
  // by address, which pages through every user.
  // An account whose address is not proven (MIN-855) is not given what is
  // sent to that address: the invitation waits on the address, as for no
  // account, until it is verified or the invite link is used.
  const byAddress = collaborator ? null : await findAuthUserByEmail(service, normalized);
  const provenAddress = byAddress && (!isAddressUnverified(byAddress) || !instanceHasMail());
  const memberUser = collaborator ?? (provenAddress ? byAddress : null);
  if (memberUser) {
    if (memberUser.id === access.project.owner_id) {
      return { ok: false, status: 409, errorKey: "alreadyOwner" };
    }

    const { data: existingMember } = await service
      .from("project_members")
      .select("user_id")
      .eq("project_id", projectId)
      .eq("user_id", memberUser.id)
      .maybeSingle();
    if (existingMember) {
      return { ok: false, status: 409, errorKey: "alreadyMember" };
    }
  }

  // The seats are the owner's: a member inviting fills the owner's plan, not
  // their own.
  const memberLimit = await getMemberLimit(access.project.owner_id);

  // The RPC locks the project before re-checking ownership, deleting an expired
  // invitation for this address, counting occupied slots, and inserting. Two
  // concurrent requests therefore cannot consume the same final slot.
  const encrypted = await shouldProtectInvitations();
  if (encrypted && !isInvitationEncryptionConfigured()) {
    console.error("[members] invitation encryption is enabled without a valid data root key");
    return { ok: false, status: 503, errorKey: "databaseError" };
  }
  const invitationId = encrypted ? randomUUID() : null;
  const invitationToken = encrypted ? createInvitationToken() : null;
  let encryptedEmail: Awaited<ReturnType<typeof encryptInvitationEmail>> | null = null;
  if (encrypted) {
    try {
      encryptedEmail = await encryptInvitationEmail(normalized, projectId, invitationId!);
    } catch (error) {
      console.error("[members] invitation encryption failed:", error);
      return { ok: false, status: 503, errorKey: "databaseError" };
    }
  }
  const { data: invitation, error } = encrypted
    ? await service.rpc("create_project_invitation_encrypted_role_guarded", {
      p_id: invitationId,
      p_project_id: projectId,
      p_actor_id: actorId,
      p_legacy_email: normalized,
      p_email_ciphertext: encryptedEmail!.invited_email_ciphertext,
      p_email_blind_index: encryptedEmail!.invited_email_blind_index,
      p_encryption_version: encryptedEmail!.encryption_version,
      p_token_digest: invitationToken!.digest,
      p_invited_user_id: memberUser?.id ?? null,
      p_member_limit: memberLimit,
      p_role: role,
      p_can_comment: invitedCanComment,
    })
    : await service.rpc("create_project_invitation_role_guarded", {
      p_project_id: projectId,
      p_actor_id: actorId,
      p_invited_email: normalized,
      p_invited_user_id: memberUser?.id ?? null,
      p_member_limit: memberLimit,
      p_role: role,
      p_can_comment: invitedCanComment,
    });

  if (error) {
    if (error.message.includes("tenant_guard_forbidden")) {
      return { ok: false, status: 404, errorKey: "projectNotFound" };
    }
    if (error.message.includes("member_limit_reached")) {
      return {
        ok: false,
        status: 403,
        errorKey: "memberLimitReached",
        errorParams: { limit: memberLimit ?? 0 },
      };
    }
    if (error.message.includes("invitation_already_owner")) {
      return { ok: false, status: 409, errorKey: "alreadyOwner" };
    }
    if (error.message.includes("invitation_already_member")) {
      return { ok: false, status: 409, errorKey: "alreadyMember" };
    }
    if (error.code === "23505") {
      return { ok: false, status: 409, errorKey: "invitationAlreadyPending" };
    }
    console.error("[members] invite failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!invitation || typeof invitation !== "object" || Array.isArray(invitation)) {
    return { ok: false, status: 500, errorKey: "databaseError" };
  }

  // An invitation lands in the inbox WITHOUT going through `notifications`: it
  // lives in his table, responds instead of reading himself, and disappears once
  // answered. It therefore escapes the push connection of `insertNotifications`, and
  // it’s precisely the inbox line that most expects a notification — we
  // push it here, by hand (MIN-183).
  if (memberUser) pushInvitation(memberUser.id, actorId, projectId);

  // Email delivery, when configured, happens AFTER the response via `afterOrNow`:
  // a detached promise could be frozen with the invocation and die in flight
  // (CLAUDE.md). The durable invitation does not depend on this best-effort
  // delivery and still attaches to the recipient's in-app inbox.
  //
  // The rendered line is RECOMPOSED field by field, and not obtained by subtracting
  // the token of a `...row`: two columns have nothing to do in the response —
  // the `token`, secret of the email, and `invited_user_id`, which would say if the address
  // has a minddy account. A whitelist keeps them both, including
  // the columns that the table will gain later; a restrictive `select`, he
  // allows itself to be expanded by a word without anything indicating it.
  const raw = invitation as Invitation & { token: string };
  const row: Invitation = {
    id: raw.id,
    project_id: raw.project_id,
    invited_email: normalized,
    status: raw.status,
    created_at: raw.created_at,
    expires_at: raw.expires_at ?? null,
    role,
    can_comment: invitedCanComment,
  };
  const token = invitationToken?.raw ?? raw.token;
  const emailed = invitationEmailAvailable();
  if (emailed) {
    afterOrNow(async () => {
      await deliverInvitationEmail({ access, actorId, to: normalized, token, locale, origin });
    });
  }

  // The token does NOT come out of the function: the caller would return it in JSON to
  // who invites, and he has nothing to do about it — it's a secret of the email.
  return { ok: true, invitation: row, emailed };
}

/**
 * Attaches invitations left pending on its address
 * to an account (MIN-197). Called at the arrival of a session (/auth/callback), where the email is
 * VERIFIED by Supabase — and it is the email, not the link token, which is authentic.
 * Best-effort end-to-end: the inviter will know nothing of a failure, and the invitee
 * will try again the next time session (`claimPendingInvitationsLate`).
 */
export async function attachPendingInvitations(user: {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  app_metadata?: User["app_metadata"];
}): Promise<void> {
  const email = user.email?.trim().toLowerCase();
  // An unconfirmed email establishes nothing: without this guard, it would be enough to
  // register with someone else's address to retrieve their
  // invitations. OAuth (Google/GitHub) returns an already confirmed email.
  // Nor does an address created without mail confirmation once the instance
  // has mail to prove it with (MIN-855).
  if (!email || !hasTrustedAddress(user)) return;

  const service = getServiceClient();
  const attach = (column: string, value: string) => service
    .from("project_invitations")
    .update({ invited_user_id: user.id })
    .eq(column, value)
    .is("invited_user_id", null)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .select("id, invited_by, project_id");

  const matches = [attach("invited_email", email)];
  if (isInvitationEncryptionConfigured()) {
    try {
      matches.push(attach("invited_email_blind_index", await invitationEmailIndex(email)));
    } catch {
      console.error("[members] invitation_index_unavailable");
    }
  }
  const results = await Promise.all(matches);
  for (const result of results) {
    if (result.error) {
      console.error("[members] invitation_attach_failed");
      continue;
    }
    for (const row of result.data ?? []) {
      pushInvitation(user.id, row.invited_by as string, row.project_id as string);
    }
  }
}

/**
 * Catch-up (MIN-197). `/auth/callback` is NOT traversed by any session:
 * a password connection never passes through it. The case happens for real —
 * the recipient's email antivirus visits the confirmation link before
 * him, GoTrue confirms the account, the person ends up on /login with
 * `confirmation_failed` (MIN-117) and logs in by password. Her invitation
 * is then never claimed: she dies at 30 days old without anyone seeing her.
 *
 * Called upon reading someone's invitations — the only place where
 * the lack of attachment is visible.
 *
 * **The email verification is repeated here, on the service side.** The `user` that
 * `getAuthedUser` renders is reconstructed from the JWT claims and does not carry
 * `email_confirmed_at`; as for `user_metadata.email_verified`, it is
 * MODIFIABLE by the account itself (`auth.updateUser({ data })`) and does not prove
 * therefore nothing. We reread the account using the admin API, of which `fetchAuthUsersById` serves
 * a 60 s cache — otherwise the guard of `attachPendingInvitations` would be a silent no-op, or worse, a guard that we believe is held.
 *
 * A read probe first, so as not to pay for either the admin round trip or a
 * UPDATE in the common case, which is "there is nothing to claim."
 *
 * @returns `true` if something could be attached — the caller rereads then.
 */
export async function claimPendingInvitationsLate(user: {
  id: string;
  email?: string | null;
}): Promise<boolean> {
  const email = user.email?.trim().toLowerCase();
  if (!email) return false;

  const service = getServiceClient();
  const probe = (column: string, value: string) => service
    .from("project_invitations")
    .select("id")
    .eq(column, value)
    .is("invited_user_id", null)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .limit(1);
  const probes = [probe("invited_email", email)];
  if (isInvitationEncryptionConfigured()) {
    try {
      probes.push(probe("invited_email_blind_index", await invitationEmailIndex(email)));
    } catch {
      console.error("[members] invitation_index_unavailable");
    }
  }
  const matches = await Promise.all(probes);
  for (const result of matches) {
    if (result.error) {
      console.error("[members] invitation_late_claim_probe_failed");
    }
  }
  if (!matches.some((result) => result.data && result.data.length > 0)) return false;

  const account = (await fetchAuthUsersById(service, [user.id])).get(user.id);
  if (!account) return false;
  await attachPendingInvitations(account);
  return true;
}

/** The system notification of an invitation. Best-effort from start to finish. */
function pushInvitation(inviteeId: string, inviterId: string, projectId: string): void {
  if (!isPushConfigured() && !isApnsConfigured()) return;
  afterOrNow(async () => {
    const service = getServiceClient();
    const [inviters, { data: inviteeData }, projectNames] = await Promise.all([
      fetchAuthUsersById(service, [inviterId]),
      service.auth.admin.getUserById(inviteeId),
      readProjectNames(service, [projectId]),
    ]);
    const inviterName = displayName(toNamed(inviters.get(inviterId)), "");
    const locale = toPushLocale(
      typeof inviteeData?.user?.user_metadata?.locale === "string"
        ? inviteeData.user.user_metadata.locale
        : null,
    );
    const messages = pushMessages(locale);
    const t = createTranslator({ locale, messages, namespace: "Inbox" });

    // The same lines as the inbox row (MIN-975): the inviter, then the
    // project they invite to. A project whose name cannot be read is not
    // pushed: “Invited you to join” alone says nothing.
    const projectName = projectNames.get(projectId);
    if (!projectName) return;
    await sendPushToDevices(service, await notificationDevicesOf(service, inviteeId, "inbox"), {
      title: inviterName || t("someone"),
      body: t("titleInvitation", { target: projectName }),
      lang: intlLocaleByLocale[locale],
      url: "/inbox",
      tag: "/inbox",
      channel: "inbox",
    });
  });
}

/** Remove a member: the owner removes anyone, a member removes only themselves
    (leave). The owner is not a `project_members` row and cannot be removed.
    The guarded function also unassigns the person's open issues, clears
    their objective leads and retires the invite link they could read
    (MIN-1106), in the same transaction as the removal. */
export async function removeMember({
  projectId,
  actorId,
  userId,
}: {
  projectId: string;
  actorId: string;
  userId: string;
}): Promise<
  | { ok: true }
  | {
      ok: false;
      status: number;
      errorKey: "projectNotFound" | "ownerOnly" | "cannotRemoveOwner" | "databaseError";
    }
> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };

  if (userId === access.project.owner_id) {
    return { ok: false, status: 400, errorKey: "cannotRemoveOwner" };
  }

  const isSelfLeave = userId === actorId;
  if (!access.isOwner && !isSelfLeave) {
    return { ok: false, status: 403, errorKey: "ownerOnly" };
  }

  const { error } = await getServiceClient().rpc("remove_project_member_guarded", {
    p_project_id: projectId,
    p_actor_id: actorId,
    p_user_id: userId,
  });
  if (error) {
    if (error.message.includes("project_not_found")) {
      return { ok: false, status: 404, errorKey: "projectNotFound" };
    }
    if (error.message.includes("member_is_owner")) {
      return { ok: false, status: 400, errorKey: "cannotRemoveOwner" };
    }
    if (error.message.includes("owner_only")) {
      return { ok: false, status: 403, errorKey: "ownerOnly" };
    }
    console.error("[members] remove failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }

  // Their agents stop on the others' runners, and the others' on theirs (MIN-1275).
  await interruptGuestCodeSessions(projectId, { memberId: userId });
  return { ok: true };
}

/** Cancel a still-pending invitation: the owner cancels any, a member only
    those they sent (MIN-1105). Someone else's invitation answers like an
    unknown one, so an id does not tell who invited whom. */
export async function cancelInvitation({
  projectId,
  actorId,
  invitationId,
}: {
  projectId: string;
  actorId: string;
  invitationId: string;
}): Promise<
  | { ok: true }
  | {
      ok: false;
      status: number;
      errorKey: "projectNotFound" | "readerCannotInvite" | "databaseError";
    }
> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!canInvite(access)) return { ok: false, status: 403, errorKey: "readerCannotInvite" };

  const service = getServiceClient();
  const respondedAt = new Date().toISOString();
  const cancel = (patch: Record<string, unknown>) => {
    const query = service
      .from("project_invitations")
      .update(patch)
      .eq("id", invitationId)
      .eq("project_id", projectId)
      .eq("status", "pending");
    return access.isOwner ? query : query.eq("invited_by", actorId);
  };
  const current = await cancel({
    status: "cancelled",
    responded_at: respondedAt,
    invited_email: null,
    invited_email_ciphertext: null,
    invited_email_blind_index: null,
  });
  const error = missingInvitationEncryptionSchema(current.error) && !isInvitationEncryptionEnabled()
    ? (await cancel({ status: "cancelled", responded_at: respondedAt })).error
    : current.error;
  if (error) {
    console.error("[members] cancel invite failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true };
}

/** Whether an invitation email can go out: a provider, or the console in development. */
function invitationEmailAvailable(): boolean {
  const consoleEmail =
    process.env.EMAIL_PROVIDER?.trim() === "console" &&
    process.env.NODE_ENV !== "production";
  return capability("transactionalEmail").configured || consoleEmail;
}

/** The invitation email, signed with the inviter's name and the project's icon. */
async function deliverInvitationEmail({
  access,
  actorId,
  to,
  token,
  locale,
  origin,
}: {
  access: ProjectAccess;
  actorId: string;
  to: string;
  token: string;
  locale: Locale;
  origin?: string;
}): Promise<boolean> {
  const service = getServiceClient();
  // `findAvatarSeed`, not `fetchAvatarSeed`: the latter falls back to the
  // account id, which would then appear in the email's image URL.
  const [inviters, inviterAvatar, projectIconImage] = await Promise.all([
    fetchAuthUsersById(service, [actorId]),
    findAvatarSeed(service, actorId),
    loadInvitationProjectIcon(access.project.id, access.project.icon_url),
  ]);
  const named = toNamed(inviters.get(actorId));
  return sendInvitationEmail({
    to,
    inviterName: displayName(named, ""),
    inviterAvatar,
    projectName: access.project.name,
    projectId: access.project.id,
    projectOrbSeed: access.project.orb_seed,
    projectIconUrl: access.project.icon_url,
    projectIconImage,
    token,
    locale,
    origin,
  });
}

const INVITATION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Send a pending invitation again (MIN-1105): it lives 30 more days from now
 * and the email goes out with a NEW link, since the old token is only stored
 * as a digest. The owner resends any invitation, a member those they sent.
 * The in-app inbox line needs nothing: it is the same row.
 */
export async function resendInvitation({
  projectId,
  actorId,
  invitationId,
  origin,
  locale = "en",
}: {
  projectId: string;
  actorId: string;
  invitationId: string;
  origin?: string;
  locale?: Locale;
}): Promise<
  | { ok: true; expiresAt: string; emailed: boolean }
  | {
      ok: false;
      status: number;
      errorKey:
        | "projectNotFound"
        | "readerCannotInvite"
        | "invitationNotFound"
        | "invitationDailyLimit"
        | "databaseError";
    }
> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!canInvite(access)) return { ok: false, status: 403, errorKey: "readerCannotInvite" };

  const service = getServiceClient();
  if (!(await withinInvitationBudget(service, actorId))) {
    return { ok: false, status: 429, errorKey: "invitationDailyLimit" };
  }
  // An expired invitation no longer holds a guest slot: reviving it would
  // go past the plan's limit, which is only counted at creation (MIN-1106).
  const now = new Date().toISOString();
  const select = (columns: string) => {
    const query = service
      .from("project_invitations")
      .select(columns)
      .eq("id", invitationId)
      .eq("project_id", projectId)
      .eq("status", "pending")
      .gt("expires_at", now);
    return (access.isOwner ? query : query.eq("invited_by", actorId)).maybeSingle();
  };
  const current = await select("id, project_id, invited_email, invited_email_ciphertext, invited_email_blind_index, encryption_version, invited_user_id");
  const loaded = missingInvitationEncryptionSchema(current.error)
    ? await select("id, project_id, invited_email, invited_user_id").then((legacy) => ({
      ...legacy,
      data: legacy.data && legacyInvitationEmailColumns(legacy.data as unknown as { invited_email: string | null }),
    }))
    : current;
  if (loaded.error) {
    console.error("[members] resend lookup failed:", loaded.error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  const row = loaded.data as (InvitationEmailColumns & {
    id: string;
    project_id: string;
    invited_user_id?: string | null;
  }) | null;
  if (!row) return { ok: false, status: 404, errorKey: "invitationNotFound" };

  let email: string;
  try {
    email = await decryptInvitationEmail(row, { actorId, reason: "invitation_resend" });
  } catch (error) {
    console.error("[members] resend decrypt failed:", error);
    return { ok: false, status: 503, errorKey: "databaseError" };
  }

  // A versioned row stores the token's digest; a legacy one, the token itself
  // (`findInvitationByToken` reads both).
  const token = createInvitationToken();
  const expiresAt = new Date(Date.now() + INVITATION_LIFETIME_MS).toISOString();
  const { data: updated, error } = await service
    .from("project_invitations")
    .update({
      token: row.encryption_version > 0 ? token.digest : token.raw,
      expires_at: expiresAt,
    })
    .eq("id", row.id)
    .eq("status", "pending")
    .gt("expires_at", now)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[members] resend failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!updated) return { ok: false, status: 404, errorKey: "invitationNotFound" };

  if (row.invited_user_id) pushInvitation(row.invited_user_id, actorId, projectId);
  const emailed = invitationEmailAvailable()
    ? await deliverInvitationEmail({ access, actorId, to: email, token: token.raw, locale, origin })
      .catch((sendError: unknown) => {
        console.error("[members] resend email failed:", sendError);
        return false;
      })
    : false;
  return { ok: true, expiresAt, emailed };
}

type PermissionChangeError =
  | "projectNotFound"
  | "ownerOnly"
  | "invalidRole"
  | "memberNotFound"
  | "cannotChangeOwner"
  | "invitationNotFound"
  | "transferTargetNotMember"
  | "transferKeyConflict"
  | "transferStorageQuota"
  | "databaseError";

type PermissionChangeResult<T> =
  | ({ ok: true } & T)
  | { ok: false; status: number; errorKey: PermissionChangeError };

/**
 * Change a member's role or a reader's comment option (owner only, MIN-693).
 * The RPC locks the project, audits the change and, on demotion to reader,
 * unassigns the person's open issues and objective leads in the same
 * transaction. `canComment` omitted keeps the current reader option.
 */
export async function updateMemberRole({
  projectId,
  actorId,
  userId,
  role,
  canComment,
}: {
  projectId: string;
  actorId: string;
  userId: string;
  role: unknown;
  canComment?: unknown;
}): Promise<
  PermissionChangeResult<{ role: MemberRole; canComment: boolean; unassigned: number }>
> {
  if (!isMemberRole(role) || (canComment !== undefined && typeof canComment !== "boolean")) {
    return { ok: false, status: 400, errorKey: "invalidRole" };
  }
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!access.isOwner) return { ok: false, status: 403, errorKey: "ownerOnly" };
  if (userId === access.project.owner_id) {
    return { ok: false, status: 400, errorKey: "cannotChangeOwner" };
  }

  const { data, error } = await getServiceClient().rpc(
    "update_project_member_role_guarded",
    {
      p_project_id: projectId,
      p_actor_id: actorId,
      p_user_id: userId,
      p_role: role,
      p_can_comment: canComment ?? null,
    }
  );
  if (error) return { ok: false, ...permissionRpcError(error) };
  if (role === "reader") await interruptGuestCodeSessions(projectId, { memberId: userId });
  const result = (data ?? {}) as { role?: unknown; can_comment?: unknown; unassigned?: unknown };
  return {
    ok: true,
    role: isMemberRole(result.role) ? result.role : role,
    canComment: result.can_comment === true,
    unassigned: typeof result.unassigned === "number" ? result.unassigned : 0,
  };
}

/** Change the role granted by a still-pending invitation (owner only). */
export async function updateInvitationRole({
  projectId,
  actorId,
  invitationId,
  role,
  canComment = false,
}: {
  projectId: string;
  actorId: string;
  invitationId: string;
  role: unknown;
  canComment?: unknown;
}): Promise<PermissionChangeResult<{ role: MemberRole; canComment: boolean }>> {
  if (!isMemberRole(role) || typeof canComment !== "boolean") {
    return { ok: false, status: 400, errorKey: "invalidRole" };
  }
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!access.isOwner) return { ok: false, status: 403, errorKey: "ownerOnly" };

  const { data, error } = await getServiceClient().rpc(
    "update_project_invitation_role_guarded",
    {
      p_project_id: projectId,
      p_actor_id: actorId,
      p_invitation_id: invitationId,
      p_role: role,
      p_can_comment: canComment,
    }
  );
  if (error) return { ok: false, ...permissionRpcError(error) };
  if (data !== true) return { ok: false, status: 404, errorKey: "invitationNotFound" };
  return { ok: true, role, canComment: role === "reader" && canComment };
}

/**
 * Hand the project to an existing member (owner only). The former owner
 * becomes a member and their routines in the project are disabled; plan
 * limits, storage and background AI follow the new owner. Subscriptions,
 * payment methods and personal credentials never move.
 */
export async function transferProjectOwnership({
  projectId,
  actorId,
  newOwnerId,
}: {
  projectId: string;
  actorId: string;
  newOwnerId: string;
}): Promise<PermissionChangeResult<{ disabledRoutines: number }>> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!access.isOwner) return { ok: false, status: 403, errorKey: "ownerOnly" };
  if (newOwnerId === actorId) {
    return { ok: false, status: 400, errorKey: "cannotChangeOwner" };
  }

  const { data, error } = await getServiceClient().rpc(
    "transfer_project_ownership_guarded",
    {
      p_project_id: projectId,
      p_actor_id: actorId,
      p_new_owner_id: newOwnerId,
    }
  );
  if (error) return { ok: false, ...permissionRpcError(error) };
  const result = (data ?? {}) as { disabled_routines?: unknown };
  return {
    ok: true,
    disabledRoutines:
      typeof result.disabled_routines === "number" ? result.disabled_routines : 0,
  };
}

function permissionRpcError(error: { message: string; code?: string }): {
  status: number;
  errorKey: PermissionChangeError;
} {
  const message = error.message;
  if (message.includes("tenant_guard_forbidden")) return { status: 403, errorKey: "ownerOnly" };
  if (message.includes("invalid_member_role") || message.includes("invalid_invitation_role")) {
    return { status: 400, errorKey: "invalidRole" };
  }
  if (message.includes("member_not_found")) return { status: 404, errorKey: "memberNotFound" };
  if (message.includes("member_is_owner") || message.includes("transfer_target_invalid")) {
    return { status: 400, errorKey: "cannotChangeOwner" };
  }
  if (message.includes("transfer_target_not_member")) {
    return { status: 409, errorKey: "transferTargetNotMember" };
  }
  if (message.includes("storage_quota_exceeded")) {
    return { status: 409, errorKey: "transferStorageQuota" };
  }
  // The new owner already owns a live project with the same key.
  if (error.code === "23505") return { status: 409, errorKey: "transferKeyConflict" };
  console.error("[members] permission change failed:", message);
  return { status: 500, errorKey: "databaseError" };
}

/** Pending invitations of a project (for the assistant's member reads). Expired
 are not part of this: `status = 'pending'` is not enough to say
 that an invitation is alive (MIN-197). */
export async function listPendingInvitations(
  projectId: string,
  actorId: string,
  { invitedBy }: { invitedBy?: string } = {},
): Promise<Array<{ id: string; email: string; created_at: string }>> {
  const service = getServiceClient();
  const query = (columns: string) => {
    const pending = service
      .from("project_invitations")
      .select(columns)
      .eq("project_id", projectId)
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString());
    return (invitedBy ? pending.eq("invited_by", invitedBy) : pending)
      .order("created_at", { ascending: false });
  };
  const loadCompatibleInvitations = async () => {
    const current = await query("id, project_id, invited_email, invited_email_ciphertext, invited_email_blind_index, encryption_version, created_at");
    if (!missingInvitationEncryptionSchema(current.error)) return current;
    const legacy = await query("id, project_id, invited_email, created_at");
    return { ...legacy, data: legacy.data?.map((row) =>
      legacyInvitationEmailColumns(row as unknown as { invited_email: string | null })) };
  };
  const { data, error } = await loadCompatibleInvitations();
  if (error) {
    console.error("[members] list invitations failed:", error.message);
    return [];
  }
  const rows = data as Array<InvitationEmailColumns & {
    id: string;
    project_id: string;
    created_at: string;
  }> | null;
  return Promise.all((rows ?? []).map(async (r) => ({
    id: r.id as string,
    email: await decryptInvitationEmail(r as InvitationEmailColumns & {
      id: string;
      project_id: string;
    }, { actorId, reason: "assistant_member_list" }),
    created_at: r.created_at as string,
  })));
}

/**
 * How many invitations to the project still wait for an answer: the
 * background guard (MIN-929) treats a project with one as shared. Reads no
 * address, only the count.
 */
export async function countPendingInvitations(service: SupabaseClient, projectId: string): Promise<number> {
  const { count, error } = await service.from("project_invitations")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId).eq("status", "pending");
  if (error) throw new Error("Unable to count the project's pending invitations");
  return count ?? 0;
}
