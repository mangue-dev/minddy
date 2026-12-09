import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getServiceClient } from "@/lib/supabase-service";
import { noteVerifiedSigningKey, verificationJwks } from "@/lib/server/auth-jwks";
import { fetchAuthUsersById } from "@/lib/server/auth-users";
import { acceptedInvitationProject, findInvitationByToken } from "@/lib/server/invitation-token";
import { getProjectAccess } from "@/lib/server/project-access";
import { respondToInvitation } from "@/lib/server/invitation-response";
import { claimPendingInvitationsLate } from "@/lib/server/members";
import { projectPath } from "@/lib/app-urls";
import { appPageMetadata } from "@/lib/app-metadata";
import { InvitationLanding } from "@/components/invitation-landing";

export function generateMetadata() {
  return appPageMetadata("joinProject");
}

/**
 * The invitation email's link, opened by someone already signed in. The
 * proxy sends `/login?invite=<token>` and `/signup?invite=<token>` here when
 * a session exists, instead of `/home` where the token was lost.
 *
 * Same address as the invitation: the invitation is accepted and the project
 * opens. Another address: the page says which one it was sent to. The token
 * still opens nothing on its own: accepting goes through the same checks as
 * the inbox (`respondToInvitation`), on the session's verified address.
 */
export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const signInHref = `/login?invite=${encodeURIComponent(token)}`;

  const supabase = await createServerSupabase();
  const jwks = await verificationJwks().catch(() => undefined);
  const { data } = await supabase.auth.getClaims(undefined, jwks ? { jwks } : undefined);
  const userId = data?.claims?.sub;
  if (!userId) redirect(signInHref);
  noteVerifiedSigningKey(data?.header);

  const account = (await fetchAuthUsersById(getServiceClient(), [userId])).get(userId);
  const invitation = await findInvitationByToken(token);
  if (!invitation) {
    // Already accepted by this account: the link keeps opening the project.
    const joined = await acceptedInvitationProject(token, userId);
    if (joined && await getProjectAccess(userId, joined)) redirect(projectPath(joined));
  }
  if (!account || !invitation) return <InvitationLanding state="unavailable" />;

  const currentEmail = account.email?.trim().toLowerCase() ?? "";
  if (currentEmail !== invitation.invitedEmail.trim().toLowerCase()) {
    return (
      <InvitationLanding
        state="otherAccount"
        invitedEmail={invitation.invitedEmail}
        currentEmail={account.email ?? ""}
        projectName={invitation.projectName}
        signInHref={signInHref}
      />
    );
  }

  // An invitation sent before the account existed is attached to it on the
  // verified address; the inbox does the same catch-up when it lists them.
  await claimPendingInvitationsLate(account);
  const result = await respondToInvitation(account, invitation.invitationId, "accept");
  if (!result.ok) return <InvitationLanding state="unavailable" />;
  redirect(projectPath(result.projectId));
}
