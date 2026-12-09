import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { joinByInviteLink } from "@/lib/server/invite-link";

/**
 * POST /api/invite-links/join { token } — join a project through its invite
 * link (MIN-1105). Signed in only, and always an explicit gesture: the page
 * at /join/<token> shows the project and its role before this call.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  // A link is a bearer token: a few tries a minute leave no room to guess one.
  const rl = checkSessionRateLimit(auth.user.id, "invite-link-join", { limit: 10 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }
  const t = await getTranslations("ApiErrors");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const token = (body as { token?: unknown } | null)?.token;
  if (typeof token !== "string" || !token) {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
  const result = await joinByInviteLink(auth.user.id, token);
  if (!result.ok) {
    if (result.error === "linkNotFound") {
      return NextResponse.json({ error: t("inviteLinkNotFound") }, { status: 404 });
    }
    if (result.error === "memberLimitReached") {
      return NextResponse.json({ error: t("inviteLinkProjectFull") }, { status: 403 });
    }
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  return NextResponse.json({ projectId: result.projectId, joined: result.joined });
}
