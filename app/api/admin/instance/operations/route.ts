import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedAdmin, hasFreshAdminFactor } from "@/lib/server/admin";
import { requestInstanceOperation } from "@/lib/server/instance-ops/operations";
import { REAUTH_REQUIRED_CODE } from "@/lib/server/reauth";

/**
 * POST { operation, via? }: asks the host to back up, restart or check the
 * instance (MIN-1146). `operation` must be one of the closed list of
 * `lib/instance-ops.ts`; no parameter goes with it. `via: "desktop"` records
 * an operation the desktop app runs on its local instance.
 *
 * Like a sensitive instance variable, it needs the live admin check and a
 * second factor presented in the last minutes. Each request enters the
 * instance history.
 */

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = await request.json();
    body = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    body = null;
  }
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: PRIVATE_HEADERS });
  if (!hasFreshAdminFactor(auth.claims)) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("mfaReauthTooOld"), code: REAUTH_REQUIRED_CODE }, { status: 403, headers: PRIVATE_HEADERS });
  }
  const outcome = await requestInstanceOperation(body.operation, body.via, auth.user.id);
  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.reason, code: outcome.reason }, { status: outcome.status, headers: PRIVATE_HEADERS });
  }
  return NextResponse.json({ id: outcome.id, requestedAt: outcome.requestedAt }, { status: 202, headers: PRIVATE_HEADERS });
}
