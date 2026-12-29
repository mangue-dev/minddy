import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { countAccountAccess, revokeAccountAccess } from "@/lib/server/account-access";
import { getAuthedUser } from "@/lib/server/api-auth";

/** GET /api/account/access — how many runners, connected apps and project API keys reach the caller's account. */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  try {
    const access = await countAccountAccess(auth.user.id);
    return NextResponse.json({ access }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[account-access] count failed:", (error as Error).message);
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}

/**
 * DELETE /api/account/access — disconnects every runner, connected app and
 * project API key of the caller at once (MIN-1282), offered at the end of a
 * password reset and in Settings → Security. Browser sessions are not its concern. It asks for no fresh
 * sign-in: the settings already let any session cut each of them.
 */
export async function DELETE(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  try {
    await revokeAccountAccess(auth.user.id);
  } catch (error) {
    console.error("[account-access] revoke failed:",
      error instanceof AggregateError ? error.errors.map((cause) => (cause as Error).message).join("; ") : "unknown");
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
