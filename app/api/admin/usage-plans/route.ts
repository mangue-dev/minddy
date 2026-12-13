import { NextResponse, type NextRequest } from "next/server";

import { getAuthedAdmin } from "@/lib/server/admin";
import {
  createInstanceUsagePlan,
  deleteInstanceUsagePlan,
  getInstanceUsagePlansState,
  InstanceUsagePlanError,
  instanceUsagePlansSupported,
  setNewAccountUsagePlan,
  updateInstanceUsagePlan,
} from "@/lib/server/instance-usage-plans";

/**
 * The usage plans of a self-hosted instance (MIN-864), managed from
 * Administration → Costs.
 *
 * GET                                          the plans, how many accounts
 *                                              each has, and the plan given
 *                                              to new accounts.
 * POST   { name, aiAccess, monthlyCapUsd }     creates a plan.
 * PATCH  { id, name, aiAccess, monthlyCapUsd } changes a plan.
 * PATCH  { newAccountPlanId }                  sets the plan of accounts
 *                                              created from now on (`null`:
 *                                              unlimited).
 * DELETE ?id=                                  deletes a plan; its accounts
 *                                              become unlimited.
 *
 * Every call re-runs the live admin check. A plan only caps the instance AI,
 * so minddy Cloud, whose Stripe plans cap its own AI, has none.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: PRIVATE_HEADERS });
}

async function guard(request: NextRequest): Promise<NextResponse | null> {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  if (!instanceUsagePlansSupported()) return json({ error: "Not available on minddy Cloud" }, 404);
  return null;
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function failure(error: unknown, action: string): NextResponse {
  if (error instanceof InstanceUsagePlanError) {
    if (error.code === "not_found") return json({ error: "Plan not found", code: "not_found" }, 404);
    if (error.code === "invalid") return json({ error: "Invalid plan", code: "invalid" }, 400);
    return json({ error: "Not available on minddy Cloud" }, 404);
  }
  console.error(`[admin/usage-plans] ${action} failed:`, (error as Error).message);
  return json({ error: "Usage plans unavailable" }, 500);
}

export async function GET(request: NextRequest) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    return json(await getInstanceUsagePlansState());
  } catch (error) {
    return failure(error, "read");
  }
}

export async function POST(request: NextRequest) {
  const denied = await guard(request);
  if (denied) return denied;
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid JSON" }, 400);
  try {
    const plan = await createInstanceUsagePlan({
      name: body.name as string,
      aiAccess: body.aiAccess as boolean,
      monthlyCapUsd: body.monthlyCapUsd as number | null,
    });
    return json({ plan }, 201);
  } catch (error) {
    return failure(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const denied = await guard(request);
  if (denied) return denied;
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid JSON" }, 400);
  try {
    if ("newAccountPlanId" in body) {
      const planId = body.newAccountPlanId;
      if (planId !== null && (typeof planId !== "string" || !UUID_RE.test(planId))) {
        return json({ error: "Invalid newAccountPlanId" }, 400);
      }
      await setNewAccountUsagePlan(planId);
      return json(await getInstanceUsagePlansState());
    }
    if (typeof body.id !== "string" || !UUID_RE.test(body.id)) return json({ error: "Invalid id" }, 400);
    const plan = await updateInstanceUsagePlan(body.id, {
      name: body.name as string,
      aiAccess: body.aiAccess as boolean,
      monthlyCapUsd: body.monthlyCapUsd as number | null,
    });
    return json({ plan });
  } catch (error) {
    return failure(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await guard(request);
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!UUID_RE.test(id)) return json({ error: "Invalid id" }, 400);
  try {
    return json(await deleteInstanceUsagePlan(id));
  } catch (error) {
    return failure(error, "delete");
  }
}
