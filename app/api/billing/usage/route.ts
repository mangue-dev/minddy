import { type NextRequest } from "next/server";
import { getAuthedUserAlongside } from "@/lib/server/api-auth";
import { getUserUsage, readUserUsageInputs, segmentizeUsage } from "@/lib/server/usage";
import { countAccessibleProjects } from "@/lib/server/entitlements";
import type { UsageSummaryResponse } from "@/lib/billing-types";
import { managedServices } from "@/lib/managed-services";
import { effectiveInstanceUsagePlan } from "@/lib/server/instance-usage-plans";
import { roundUsd } from "@/lib/usage-math";

/**
 * GET /api/billing/usage — usage summary of the current window (MIN-72):
 * plan budget, spent (gross cost USD), breakdown by display segment
 * and structural limits. Feeds the header bar and the page billing.
 *
 * On a self-hosted instance whose instance AI an administrator caps with a
 * usage plan (MIN-864), the budget is that plan's monthly cap, so the account
 * sees the same gauge as on minddy Cloud. Without a plan it sees none.
 */
export async function GET(request: NextRequest) {
  // The billing account, the latest quota reset and the project count are
  // independent side-effect-free reads: they overlap the live session check and
  // each other. The Stripe re-sync (a possible write) and the usage RPC follow.
  const auth = await getAuthedUserAlongside(request, ({ user }) =>
    Promise.all([readUserUsageInputs(user.id), countAccessibleProjects(user.id)]));
  if (!auth.ok) return auth.response;
  if ("error" in auth.alongside) throw auth.alongside.error;
  const [inputs, projectsUsed] = auth.alongside.value;

  const services = managedServices();
  const [usage, usagePlan] = await Promise.all([
    getUserUsage(auth.user.id, inputs),
    services.sharedAi === "instance" ? instancePlanOf(auth.user.id) : Promise.resolve(null),
  ]);
  const { plan } = usage.billing;
  // A plan without access caps nothing to show: the account has no instance AI.
  const instancePlan = usagePlan?.aiAccess && usagePlan.monthlyCapUsd ? usagePlan : null;
  const metered = services.ai || instancePlan !== null;
  const includedUsd = services.ai ? plan.includedUsageUsd : instancePlan?.monthlyCapUsd ?? 0;
  const usedUsd = metered ? usage.usedUsd : 0;

  const response: UsageSummaryResponse = {
    planId: usage.billing.planId,
    managedBilling: services.billing,
    managedAi: services.ai,
    instancePlan: instancePlan ? { name: instancePlan.name } : null,
    includedUsd,
    usedUsd,
    remainingUsd: Math.max(0, roundUsd(includedUsd - usedUsd)),
    periodStart: usage.period.start,
    nextResetAt: usage.period.end,
    segments: metered ? segmentizeUsage(usage.byFeature) : [],
    limits: {
      maxProjects: services.billing ? plan.maxProjects : null,
      projectsUsed,
      maxIssuesPerProject: services.billing ? plan.maxIssuesPerProject : null,
      allowAgents: services.billing ? plan.allowAgents : true,
      maxMembersPerProject: services.billing ? plan.maxMembersPerProject : null,
    },
  };
  return Response.json(response);
}

/** A plan that cannot be read shows no gauge, as the budget check lets the call through. */
async function instancePlanOf(userId: string) {
  try {
    return await effectiveInstanceUsagePlan(userId);
  } catch (error) {
    console.error("[billing/usage] usage plan unreadable:", (error as Error).message);
    return null;
  }
}
