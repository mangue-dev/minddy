import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getAdminAccess } from "@/lib/server/admin";

/**
 * GET /api/me/admin — where the current user stands with the admin dashboard.
 * The client can't evaluate the `ADMIN_EMAILS` allowlist itself, so the
 * sidebar reads this to decide whether to show the "Admin dashboard" entry.
 * `needsTwoFactor` shows the entry too: the dashboard then explains how to
 * enable two-factor authentication (MIN-857). The route + layout enforce
 * access server-side regardless of what the client believes.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const access = await getAdminAccess(auth.user, auth.claims);
  return NextResponse.json({
    isAdmin: access === "admin",
    needsTwoFactor: access === "needsTwoFactor",
  });
}
