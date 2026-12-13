import { NextResponse, type NextRequest } from "next/server";

import { getAuthedAdmin } from "@/lib/server/admin";
import { fetchAdminAccount } from "@/lib/server/admin-users";
import {
  assignInstanceUsagePlan,
  InstanceUsagePlanError,
  instanceUsagePlansSupported,
} from "@/lib/server/instance-usage-plans";

/**
 * POST /api/admin/usage-plans/assignments { userId, planId } — gives a usage
 * plan to ONE account found in Administration → Accounts (MIN-864), or makes
 * it unlimited (`planId: null`). The change applies to the account's next
 * call of the instance AI; what it already spent this month still counts.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: PRIVATE_HEADERS });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  if (!instanceUsagePlansSupported()) return json({ error: "Not available on minddy Cloud" }, 404);

  let body: { userId?: unknown; planId?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (typeof body.userId !== "string" || !UUID_RE.test(body.userId)) return json({ error: "Invalid userId" }, 400);
  const planId = body.planId ?? null;
  if (planId !== null && (typeof planId !== "string" || !UUID_RE.test(planId))) {
    return json({ error: "Invalid planId" }, 400);
  }

  try {
    if (!(await fetchAdminAccount({ userId: body.userId }))) return json({ error: "Account not found" }, 404);
    const plan = await assignInstanceUsagePlan({ userId: body.userId, planId, actorId: auth.user.id });
    // Ids only: who changed whose plan.
    console.info(`[admin/usage-plans] admin ${auth.user.id} set the usage plan of ${body.userId} to ${plan?.id ?? "unlimited"}`);
    return json({ plan });
  } catch (error) {
    if (error instanceof InstanceUsagePlanError && error.code === "not_found") {
      return json({ error: "Plan not found", code: "not_found" }, 404);
    }
    console.error("[admin/usage-plans] assignment failed:", (error as Error).message);
    return json({ error: "Assignment failed" }, 500);
  }
}
