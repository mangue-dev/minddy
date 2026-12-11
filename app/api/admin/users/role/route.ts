import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedAdmin, hasFreshAdminFactor } from "@/lib/server/admin";
import { setAdminRole } from "@/lib/server/admin-users";
import { REAUTH_REQUIRED_CODE } from "@/lib/server/reauth";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

/**
 * POST /api/admin/users/role — gives (`admin: true`) or takes back the admin
 * role of one account (MIN-857). Taking back the last administrator is
 * refused with 409 `last_admin`.
 *
 * The role grants what an address in `ADMIN_EMAILS` grants, so it asks for
 * the same proof: a second factor presented in the last minutes, or a recent
 * sign-in where the local owner's waiver applies (403 `reauth_required`).
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;

  let body: { userId?: unknown; admin?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.userId !== "string" || !UUID_RE.test(body.userId)) {
    return NextResponse.json({ error: "Invalid userId" }, { status: 400 });
  }
  if (typeof body.admin !== "boolean") {
    return NextResponse.json({ error: "admin must be a boolean" }, { status: 400 });
  }

  if (!hasFreshAdminFactor(auth.claims)) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json(
      { error: t("mfaReauthTooOld"), code: REAUTH_REQUIRED_CODE },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }

  try {
    const result = await setAdminRole(body.userId, body.admin);
    if (!result.ok) {
      return result.reason === "not_found"
        ? NextResponse.json({ error: "Account not found" }, { status: 404, headers: PRIVATE_HEADERS })
        : NextResponse.json({ error: "last_admin", code: "last_admin" }, { status: 409, headers: PRIVATE_HEADERS });
    }
    // Ids only: who changed whose role, and which way.
    console.info(`[admin/users/role] admin ${auth.user.id} ${body.admin ? "granted" : "removed"} the admin role of ${body.userId}`);
    return NextResponse.json({ administrator: result.administrator }, { headers: PRIVATE_HEADERS });
  } catch (error) {
    console.error("[admin/users/role] role change failed:", (error as Error).message);
    return NextResponse.json({ error: "Role change failed" }, { status: 500, headers: PRIVATE_HEADERS });
  }
}
