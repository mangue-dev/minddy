import { NextResponse, type NextRequest } from "next/server";
import { getAuthedAdmin } from "@/lib/server/admin";
import { capability } from "@/lib/server/capabilities";
import { getRuntimeConfig } from "@/lib/runtime-config";
import { getServiceClient } from "@/lib/supabase-service";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

/**
 * A one-time link to choose a new password, for an administrator to hand to
 * the person (MIN-855). Only on an instance whose Auth sends no mail: there,
 * "Forgot password" sends people to an administrator, and this is what the
 * administrator gives them. With Auth mail, the person asks for it themself.
 *
 * Auth's `generateLink` sends nothing; the link has the shape of the recovery
 * email's (supabase/email-templates/reset-password.html) and opens the same
 * `/reset-password` screen.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  if (capability("authEmail").configured) {
    return NextResponse.json({ error: "Auth mail is on" }, { status: 409, headers: PRIVATE_HEADERS });
  }

  let userId: unknown;
  try {
    userId = ((await request.json()) as { userId?: unknown }).userId;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof userId !== "string" || !UUID_RE.test(userId)) {
    return NextResponse.json({ error: "Invalid userId" }, { status: 400 });
  }

  const service = getServiceClient();
  const { data: found, error: readError } = await service.auth.admin.getUserById(userId);
  const email = found?.user?.email;
  if (readError || !email) {
    return NextResponse.json({ error: "Account not found" }, { status: 404, headers: PRIVATE_HEADERS });
  }

  const { data, error } = await service.auth.admin.generateLink({ type: "recovery", email });
  const tokenHash = data?.properties?.hashed_token;
  if (error || !tokenHash) {
    console.error("[admin/recovery-link] link generation failed:", error?.code ?? error?.status ?? "no token");
    return NextResponse.json({ error: "Link generation failed" }, { status: 500, headers: PRIVATE_HEADERS });
  }

  const url = new URL("/auth/callback", getRuntimeConfig().public.appUrl);
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", "recovery");
  url.searchParams.set("next", "/reset-password");
  // Ids only: who handed a sign-in link to whom, never the link itself.
  console.info(`[admin/recovery-link] admin ${auth.user.id} created a reset link for ${userId}`);
  return NextResponse.json({ url: url.toString() }, { headers: PRIVATE_HEADERS });
}
