import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { completeAuthArrival } from "@/lib/server/auth-arrival";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * POST /api/auth/arrival { channel } — the desktop and mobile apps open their
 * session inside the window (`exchangeCodeForSession` or `verifyOtp`), so
 * `/auth/callback` never sees it (MIN-291). The window calls this right
 * after, and the account gets the same arrival as on the web (MIN-1105): the
 * sign-up or sign-in event, its pending invitations attached on the verified
 * address, and its chosen avatar.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const rl = checkSessionRateLimit(auth.user.id, "auth-arrival", { limit: 10 });
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const body = (await request.json().catch(() => null)) as { channel?: unknown } | null;
  const channel = body?.channel === "email_confirmation" ? "email_confirmation" : "oauth";
  // The full account: the event decides sign-up or sign-in from its dates.
  const { data, error } = await getServiceClient().auth.admin.getUserById(auth.user.id);
  if (error || !data.user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await completeAuthArrival(data.user, channel);
  return NextResponse.json({ ok: true });
}
