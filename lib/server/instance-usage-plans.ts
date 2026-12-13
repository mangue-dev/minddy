import "server-only";

import { randomUUID } from "node:crypto";

import { getDeploymentEdition } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase-service";
import { getAppConfigValue, setAppConfigValue } from "@/lib/server/app-config";
import {
  INSTANCE_USAGE_PLAN_NAME_MAX,
  INSTANCE_USAGE_PLAN_CAP_MAX_USD,
  type InstanceUsagePlan,
  type InstanceUsagePlansState,
} from "@/lib/instance-usage-plans";

export type { InstanceUsagePlan, InstanceUsagePlansState } from "@/lib/instance-usage-plans";

/**
 * Usage plans of a self-hosted instance (MIN-864). An administrator defines
 * plans (a name and a monthly cap in dollars, or no access) and gives one to
 * an account; the plan caps what the account spends on the instance AI.
 * minddy Cloud keeps its Stripe plans and has none of these.
 *
 * The plans and the plan given to new accounts are one `app_config` row
 * (`instance_usage_plans`), encrypted like the rest of the instance
 * configuration and cached a minute per process. Which plan an account has is
 * a row of `instance_usage_plan_members`:
 *
 * - a row with a plan: that plan;
 * - a row without one: unlimited, decided by an administrator;
 * - no row: unlimited, unless a plan for new accounts was set before the
 *   account was created. The first read then records that plan for it, so
 *   the decision is made once and later changes of the setting leave the
 *   account alone.
 *
 * By default there are no plans and every account is unlimited: nothing has
 * to be set up for the instance AI to work.
 */

const CONFIG_KEY = "instance_usage_plans";

interface StoredConfig {
  plans: InstanceUsagePlan[];
  /** The plan given to accounts created after `since`. */
  new_accounts: { plan_id: string; since: string } | null;
}

const EMPTY: StoredConfig = { plans: [], new_accounts: null };

export class InstanceUsagePlanError extends Error {
  constructor(readonly code: "not_found" | "invalid" | "cloud") {
    super(`Instance usage plan: ${code}`);
    this.name = "InstanceUsagePlanError";
  }
}

/** Usage plans exist only on a self-hosted instance. */
export function instanceUsagePlansSupported(): boolean {
  return getDeploymentEdition() !== "cloud";
}

function parsePlan(value: unknown): InstanceUsagePlan | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || typeof raw.name !== "string") return null;
  const aiAccess = raw.ai_access !== false;
  const cap = typeof raw.monthly_cap_usd === "number" && Number.isFinite(raw.monthly_cap_usd)
    ? raw.monthly_cap_usd
    : null;
  if (aiAccess && (cap === null || cap <= 0)) return null;
  return {
    id: raw.id,
    name: raw.name,
    aiAccess,
    monthlyCapUsd: aiAccess ? cap : null,
    createdAt: typeof raw.created_at === "string" ? raw.created_at : new Date(0).toISOString(),
    updatedAt: typeof raw.updated_at === "string" ? raw.updated_at : new Date(0).toISOString(),
  };
}

function parseConfig(raw: string | null): StoredConfig {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw) as { plans?: unknown; new_accounts?: unknown };
    const plans = Array.isArray(value.plans)
      ? value.plans.map(parsePlan).filter((plan): plan is InstanceUsagePlan => plan !== null)
      : [];
    const next = value.new_accounts as { plan_id?: unknown; since?: unknown } | null | undefined;
    const newAccounts = next && typeof next.plan_id === "string" && typeof next.since === "string"
      && plans.some((plan) => plan.id === next.plan_id)
      ? { plan_id: next.plan_id, since: next.since }
      : null;
    return { plans, new_accounts: newAccounts };
  } catch {
    console.error("[usage-plans] the stored plans are unreadable; treating every account as unlimited");
    return EMPTY;
  }
}

async function readConfig(): Promise<StoredConfig> {
  if (!instanceUsagePlansSupported()) return EMPTY;
  return parseConfig(await getAppConfigValue(CONFIG_KEY));
}

async function writeConfig(config: StoredConfig): Promise<void> {
  await setAppConfigValue(CONFIG_KEY, JSON.stringify({
    plans: config.plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      ai_access: plan.aiAccess,
      monthly_cap_usd: plan.monthlyCapUsd,
      created_at: plan.createdAt,
      updated_at: plan.updatedAt,
    })),
    new_accounts: config.new_accounts,
  }));
}

/** A plan as an administrator typed it, checked; `null` when it is not valid. */
export function normalizePlanInput(input: {
  name: unknown;
  aiAccess: unknown;
  monthlyCapUsd: unknown;
}): { name: string; aiAccess: boolean; monthlyCapUsd: number | null } | null {
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > INSTANCE_USAGE_PLAN_NAME_MAX) return null;
  if (typeof input.aiAccess !== "boolean") return null;
  if (!input.aiAccess) return { name, aiAccess: false, monthlyCapUsd: null };
  const cap = typeof input.monthlyCapUsd === "number" ? input.monthlyCapUsd : Number.NaN;
  if (!Number.isFinite(cap) || cap <= 0 || cap > INSTANCE_USAGE_PLAN_CAP_MAX_USD) return null;
  return { name, aiAccess: true, monthlyCapUsd: Math.round(cap * 100) / 100 };
}

function assertSupported(): void {
  if (!instanceUsagePlansSupported()) throw new InstanceUsagePlanError("cloud");
}

/** The plans, how many accounts each has, and the plan given to new accounts. */
export async function getInstanceUsagePlansState(): Promise<InstanceUsagePlansState> {
  const config = await readConfig();
  const counts = new Map<string, number>();
  if (config.plans.length > 0) {
    const { data, error } = await getServiceClient().rpc("count_instance_usage_plan_members");
    if (error) throw new Error(error.message);
    for (const row of (data ?? []) as Array<{ plan_id: string; members: number | string }>) {
      counts.set(row.plan_id, Number(row.members) || 0);
    }
  }
  return {
    plans: config.plans.map((plan) => ({ ...plan, members: counts.get(plan.id) ?? 0 })),
    newAccountPlanId: config.new_accounts?.plan_id ?? null,
  };
}

/** The plans alone, without counting their accounts. */
export async function listInstanceUsagePlans(): Promise<InstanceUsagePlan[]> {
  return (await readConfig()).plans;
}

export async function createInstanceUsagePlan(input: {
  name: string;
  aiAccess: boolean;
  monthlyCapUsd: number | null;
}): Promise<InstanceUsagePlan> {
  assertSupported();
  const fields = normalizePlanInput(input);
  if (!fields) throw new InstanceUsagePlanError("invalid");
  const config = await readConfig();
  const now = new Date().toISOString();
  const plan: InstanceUsagePlan = { id: randomUUID(), ...fields, createdAt: now, updatedAt: now };
  await writeConfig({ ...config, plans: [...config.plans, plan] });
  return plan;
}

export async function updateInstanceUsagePlan(
  id: string,
  input: { name: string; aiAccess: boolean; monthlyCapUsd: number | null },
): Promise<InstanceUsagePlan> {
  assertSupported();
  const fields = normalizePlanInput(input);
  if (!fields) throw new InstanceUsagePlanError("invalid");
  const config = await readConfig();
  const current = config.plans.find((plan) => plan.id === id);
  if (!current) throw new InstanceUsagePlanError("not_found");
  const plan: InstanceUsagePlan = { ...current, ...fields, updatedAt: new Date().toISOString() };
  await writeConfig({ ...config, plans: config.plans.map((entry) => (entry.id === id ? plan : entry)) });
  return plan;
}

/**
 * Deletes a plan. Its accounts become unlimited, recorded as such so the plan
 * for new accounts does not reach them; if it was that plan, new accounts are
 * unlimited from now on too.
 */
export async function deleteInstanceUsagePlan(id: string): Promise<{ released: number }> {
  assertSupported();
  const config = await readConfig();
  if (!config.plans.some((plan) => plan.id === id)) throw new InstanceUsagePlanError("not_found");
  const { data, error } = await getServiceClient()
    .from("instance_usage_plan_members")
    .update({ plan_id: null, assigned_at: new Date().toISOString() })
    .eq("plan_id", id)
    .select("user_id");
  if (error) throw new Error(error.message);
  await writeConfig({
    plans: config.plans.filter((plan) => plan.id !== id),
    new_accounts: config.new_accounts?.plan_id === id ? null : config.new_accounts,
  });
  return { released: (data ?? []).length };
}

/**
 * Sets the plan given to accounts created from now on (`null`: unlimited).
 * Existing accounts keep what they have.
 */
export async function setNewAccountUsagePlan(planId: string | null): Promise<void> {
  assertSupported();
  const config = await readConfig();
  if (planId !== null && !config.plans.some((plan) => plan.id === planId)) {
    throw new InstanceUsagePlanError("not_found");
  }
  if ((config.new_accounts?.plan_id ?? null) === planId) return;
  await writeConfig({
    ...config,
    new_accounts: planId ? { plan_id: planId, since: new Date().toISOString() } : null,
  });
}

/** Gives a plan to an account, or makes it unlimited (`null`). */
export async function assignInstanceUsagePlan(input: {
  userId: string;
  planId: string | null;
  actorId: string | null;
}): Promise<InstanceUsagePlan | null> {
  assertSupported();
  const config = await readConfig();
  const plan = input.planId ? config.plans.find((entry) => entry.id === input.planId) : null;
  if (input.planId && !plan) throw new InstanceUsagePlanError("not_found");
  const { error } = await getServiceClient().from("instance_usage_plan_members").upsert(
    {
      user_id: input.userId,
      plan_id: plan?.id ?? null,
      assigned_at: new Date().toISOString(),
      assigned_by: input.actorId,
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(error.message);
  return plan ?? null;
}

async function accountCreatedAt(userId: string): Promise<string | null> {
  const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
  if (error || !data?.user) return null;
  return data.user.created_at ?? null;
}

/**
 * The plan that caps an account's instance AI, or `null` when it is
 * unlimited. Failures throw; budget checks decide how to answer them.
 */
export async function effectiveInstanceUsagePlan(userId: string): Promise<InstanceUsagePlan | null> {
  const config = await readConfig();
  // No plan defined: every account is unlimited, and nothing more is read.
  if (config.plans.length === 0) return null;
  const service = getServiceClient();
  const { data, error } = await service
    .from("instance_usage_plan_members")
    .select("plan_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) {
    const planId = (data as { plan_id: string | null }).plan_id;
    return planId ? config.plans.find((plan) => plan.id === planId) ?? null : null;
  }
  const next = config.new_accounts;
  if (!next) return null;
  const createdAt = await accountCreatedAt(userId);
  if (!createdAt) return null;
  // Compared as instants: Auth writes microseconds, the setting milliseconds.
  const createdAfter = Date.parse(createdAt) >= Date.parse(next.since);
  const plan = createdAfter ? config.plans.find((entry) => entry.id === next.plan_id) ?? null : null;
  // Recorded once, either way; a concurrent read that recorded it first wins.
  const { error: insertError } = await service.from("instance_usage_plan_members").upsert(
    { user_id: userId, plan_id: plan?.id ?? null, assigned_by: null },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (insertError) console.error("[usage-plans] could not record the plan of a new account:", insertError.message);
  return plan;
}

