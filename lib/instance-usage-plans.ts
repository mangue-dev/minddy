/**
 * Usage plans of a self-hosted instance (MIN-864), as the server and the
 * admin screens share them. `lib/server/instance-usage-plans.ts` stores and
 * applies them.
 */

export const INSTANCE_USAGE_PLAN_NAME_MAX = 60;
/** A cap above this is a typing mistake, not a budget. */
export const INSTANCE_USAGE_PLAN_CAP_MAX_USD = 100_000;

export interface InstanceUsagePlan {
  id: string;
  name: string;
  /** `false`: the account may not use the instance AI at all. */
  aiAccess: boolean;
  /** What the account may spend on the instance AI per calendar month; `null` without access. */
  monthlyCapUsd: number | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /api/admin/usage-plans`. */
export interface InstanceUsagePlansState {
  plans: Array<InstanceUsagePlan & { members: number }>;
  /** The plan given to accounts created from now on; `null`: unlimited. */
  newAccountPlanId: string | null;
}

/** The plan filter of the Costs tab: every account, a plan, or the accounts without one. */
export type CostsUsagePlanFilter = "all" | "none" | string;
