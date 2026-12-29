import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { getInviteLink, peekInviteLink, resetInviteLink, updateInviteLinkRole } from "@/lib/server/invite-link";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * The project's invite link (MIN-1105), for the owner and members:
 *   GET    the link, created on this first read; with ?peek=1, null rather than created
 *   PATCH  { role, can_comment }  the role it grants to the next people
 *   POST   reset: a new link, the old one stops working
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");
  const peek = request.nextUrl.searchParams.has("peek");
  const result = await (peek ? peekInviteLink : getInviteLink)(id, auth.user.id);
  if (!result.ok) return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  return NextResponse.json(result.link, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const input = (body ?? {}) as { role?: unknown; can_comment?: unknown };
  const result = await updateInviteLinkRole(id, auth.user.id, input.role, input.can_comment);
  if (!result.ok) return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  return NextResponse.json(result.link);
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const rl = checkSessionRateLimit(auth.user.id, "project-invite-link-reset", { limit: 10 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }
  const t = await getTranslations("ApiErrors");
  const result = await resetInviteLink(id, auth.user.id);
  if (!result.ok) return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  return NextResponse.json(result.link);
}
