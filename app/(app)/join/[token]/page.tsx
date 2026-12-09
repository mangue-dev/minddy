import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { noteVerifiedSigningKey, verificationJwks } from "@/lib/server/auth-jwks";
import { previewInviteLink } from "@/lib/server/invite-link";
import { getProjectAccess } from "@/lib/server/project-access";
import { projectPath } from "@/lib/app-urls";
import { appPageMetadata } from "@/lib/app-metadata";
import { InviteLinkLanding } from "@/components/invite-link-landing";

export function generateMetadata() {
  return appPageMetadata("joinProject");
}

/**
 * A project's invite link (MIN-1105). The proxy sends a signed-out visitor
 * to sign-up first, which keeps the link through the email confirmation.
 *
 * Signed in, the page shows the project and the role the link grants, and
 * joining is a gesture: the link alone never adds anyone. Someone already in
 * the project goes straight to it.
 */
export default async function JoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const supabase = await createServerSupabase();
  const jwks = await verificationJwks().catch(() => undefined);
  const { data } = await supabase.auth.getClaims(undefined, jwks ? { jwks } : undefined);
  const userId = data?.claims?.sub;
  if (!userId) redirect(`/signup?join=${encodeURIComponent(token)}`);
  noteVerifiedSigningKey(data?.header);

  const preview = await previewInviteLink(token);
  if (!preview) return <InviteLinkLanding state="unavailable" />;
  if (await getProjectAccess(userId, preview.projectId)) redirect(projectPath(preview.projectId));

  return (
    <InviteLinkLanding
      state="ready"
      token={token}
      projectName={preview.projectName}
      role={preview.role}
      canComment={preview.canComment}
    />
  );
}
