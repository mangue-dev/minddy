import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { revokeAccountAccess } from "@/lib/server/account-access";
import { getAuthedUser } from "@/lib/server/api-auth";

/**
 * DELETE /api/account/access — disconnects every runner, connected app and
 * project API key of the caller at once (MIN-1282), offered at the end of a
 * password reset. Browser sessions are not its concern. It asks for no fresh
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
