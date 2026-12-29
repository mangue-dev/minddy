import { NextResponse, type NextRequest } from "next/server";

import { afterOrNow } from "@/lib/server/after-safe";
import { authorizePrRequest, forgeErrorResponse, MAX_PATH_LENGTH } from "@/lib/server/agent/pr-access";
import { broadcastPrChanged } from "@/lib/server/agent/pr-live";
import { startPullRequestSecurityScan } from "@/lib/server/agent/pr-security-scan";
import { setSecurityFindingDismissed } from "@/lib/server/agent/pr-security-store";
import { readPrSecurity } from "@/lib/server/agent/pr-security-view";
import { aiConsentRefusal } from "@/lib/server/ai-consent";

/**
 * The security scan of a pull request (MIN-1329): GET reads it, POST starts
 * the scan of a commit that has none, or dismisses the finding of one file or
 * brings it back.
 * Nothing here reaches the forge, so no connected Git account is asked for.
 */

type RouteContext = { params: Promise<{ prId: string }> };

/** The scan runs after the response, in the same invocation. */
export const maxDuration = 300;

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { prId } = await params;
  const auth = await authorizePrRequest(request, prId, "read");
  if (!auth.ok) return auth.response;
  return NextResponse.json({ security: await readPrSecurity(auth.scope, auth.userId) });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { prId } = await params;
  const auth = await authorizePrRequest(request, prId, "write");
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null) as { action?: unknown; path?: unknown } | null;

  if ((body?.action === "dismiss" || body?.action === "restore") && typeof body.path === "string" && body.path.length <= MAX_PATH_LENGTH) {
    const { canDismiss } = await readPrSecurity(auth.scope, auth.userId);
    if (!canDismiss || !(await setSecurityFindingDismissed(prId, body.path, body.action === "dismiss"))) {
      return NextResponse.json({ error: "Finding not found" }, { status: 404 });
    }
    broadcastPrChanged(prId, ["security"]);
  } else if (body?.action === "scan") {
    const refusal = await aiConsentRefusal();
    if (refusal) return refusal;
    const { canScan } = await readPrSecurity(auth.scope, auth.userId);
    try {
      const run = canScan ? await startPullRequestSecurityScan(auth.scope.pr) : null;
      if (run) afterOrNow(run);
    } catch (error) {
      return forgeErrorResponse(error);
    }
  } else {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }
  return NextResponse.json({ security: await readPrSecurity(auth.scope, auth.userId) });
}
