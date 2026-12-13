import { NextResponse, type NextRequest } from "next/server";
import { getAuthedAdmin } from "@/lib/server/admin";
import { getFinanceSummary } from "@/lib/server/finance";

/**
 * The Costs tab (MIN-92, MIN-829): what the AI providers cost the instance. Gate identical to other admin endpoints
 * (`/api/admin/ai-usage`): JWT via getClaims + isAdminUser.
 *
 * GET /api/admin/finance
 * ?days=<n> window in days (default 30, bounded 1–365)
 * ?refresh=1 bypasses the server cache
 * ?plan=<id>|none only the accounts of one usage plan of a self-hosted
 *   instance, or those without one (MIN-864)
 *
 * The route keeps its historical name: renaming it would only break callers.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const daysRaw = Number(searchParams.get("days") ?? 30);
  const days = Number.isFinite(daysRaw)
    ? Math.min(365, Math.max(1, Math.floor(daysRaw)))
    : 30;
  const refresh = searchParams.get("refresh") === "1";
  const plan = searchParams.get("plan");
  if (plan !== null && plan !== "none" && !UUID_RE.test(plan)) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  try {
    const summary = await getFinanceSummary({ days, refresh, usagePlan: plan });
    return NextResponse.json(summary, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("[admin/finance] failed:", (err as Error).message);
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }
}
