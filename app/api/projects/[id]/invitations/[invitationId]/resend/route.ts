import { NextResponse, type NextRequest } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { resendInvitation } from "@/lib/server/members";
import type { Locale } from "@/i18n/config";

type RouteContext = { params: Promise<{ id: string; invitationId: string }> };

/**
 * POST /api/projects/[id]/invitations/[invitationId]/resend — send a pending
 * invitation again (MIN-1105): 30 more days and a new email link. The owner
 * resends any invitation, a member those they sent.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id, invitationId } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  // Each resend is an email to someone else's inbox: a handful an hour covers
  // a person chasing their invitations, not a mailing loop.
  const rl = checkSessionRateLimit(auth.user.id, "project-invitation-resend", {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }
  const t = await getTranslations("ApiErrors");
  const result = await resendInvitation({
    projectId: id,
    actorId: auth.user.id,
    invitationId,
    // The link returns to this deployment, read from the environment (MIN-351).
    origin: canonicalAppOrigin(),
    locale: (await getLocale()) as Locale,
  });
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  return NextResponse.json({ expires_at: result.expiresAt, emailed: result.emailed });
}
