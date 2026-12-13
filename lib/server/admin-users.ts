import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { displayName } from "@/lib/display-name";
import { getUserUsage, type UserUsage } from "@/lib/server/usage";
import { isManagedAiEnabled, sharedAiSource } from "@/lib/managed-services";
import { effectiveInstanceUsagePlan, instanceUsagePlansSupported } from "@/lib/server/instance-usage-plans";
import {
  activeAdminOverride,
  getBillingAccountForUser,
  getResolvedBilling,
  upsertBillingAccount,
} from "@/lib/server/billing-accounts";
import type { BillingPlanId } from "@/lib/billing-plans";
import { giftExpiresAt, isGiftExpired, type GiftDuration } from "@/lib/billing-gift";
import type { AdminAccountSummary, AdminRoleState, AdminUserRow } from "@/lib/types";
import { isBudgetExhausted } from "@/lib/usage-math";
import { hasAdminRole, isAdminEmail } from "@/lib/server/admin";

/**
 * Account support for instance administrators (MIN-90, MIN-829). The admin
 * routes and Numo's admin tools share these reads and writes; callers own the
 * admin check. Data minimisation (MIN-637): an account is reached only by its
 * exact address or id, and nothing here reads a profile, activity or project
 * content. The one metadata answer it returns besides the name is how the
 * account heard about minddy (MIN-1093).
 */

/**
 * How many accounts the instance has. GoTrue counts them for a one-row page
 * (`x-total-count`), so no account is listed to know it.
 */
export async function countAdminAccounts(): Promise<number> {
  const { data, error } = await getServiceClient().auth.admin.listUsers({ page: 1, perPage: 1 });
  if (error) throw new Error(error.message);
  return (data as { total?: number }).total ?? 0;
}

/** Exact lookup for support; an empty or partial search cannot enumerate accounts. */
export async function fetchAdminAccount(params: {
  email?: string;
  userId?: string;
}): Promise<AdminAccountSummary | null> {
  const { data, error } = await getServiceClient().rpc("get_admin_account", {
    p_email: params.email ?? null,
    p_user_id: params.userId ?? null,
  });
  if (error) throw new Error(error.message);
  const row = data?.[0] as {
    user_id: string;
    email: string | null;
    name: string | null;
    email_confirmed: boolean;
    acquisition_source?: string | null;
    acquisition_source_detail?: string | null;
  } | undefined;
  if (!row) return null;
  return {
    userId: row.user_id,
    name: displayName({ full_name: row.name, email: row.email }, "—"),
    email: row.email,
    emailConfirmed: row.email_confirmed,
    ...(row.acquisition_source
      ? { acquisition: { source: row.acquisition_source, detail: row.acquisition_source_detail ?? null } }
      : {}),
  };
}

/**
 * The billing and budget of ONE account, read only when support opens it.
 * Failures throw: a failed read must never fabricate a free plan or a zero
 * balance.
 */
export async function fetchAdminUserDetails(userId: string): Promise<AdminUserRow | null> {
  const account = await fetchAdminAccount({ userId });
  if (!account) return null;
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [usage, month, administrator] = await Promise.all([
    getUserUsage(userId),
    getServiceClient().rpc("get_user_usage_since", { p_user_id: userId, p_since: monthStart.toISOString() }),
    adminRoleStateOf(userId),
  ]);
  if (month.error) throw new Error("Monthly usage unavailable");
  const billingAccount = usage.billing.account;
  const override = activeAdminOverride(billingAccount);
  const budget = await accountBudget(userId, usage);
  return {
    ...account,
    administrator: administrator ?? { role: false, allowlisted: false },
    billing: {
      planId: usage.billing.planId,
      source: usage.billing.source,
      override,
      overrideNote: override ? billingAccount?.admin_override_note ?? null : null,
      overrideExpiresAt: override ? billingAccount?.admin_override_expires_at ?? null : null,
      stripePlanId: billingAccount?.stripe_plan_id ?? null,
      stripeStatus: billingAccount?.stripe_subscription_status ?? null,
    },
    ...(budget.usagePlanId !== undefined ? { usagePlanId: budget.usagePlanId } : {}),
    usage: {
      budgetUsd: budget.budgetUsd,
      spentUsd: usage.usedUsd,
      spentMonthUsd: Number(month.data?.total_cost) || 0,
      blocked: budget.blocked,
    },
  };
}

/**
 * What caps an account's AI, as the Accounts tab shows it: the included usage
 * of its plan on minddy Cloud, or the usage plan an administrator gave it on a
 * self-hosted instance (MIN-864), where an account without one has no cap.
 * `blocked` holds only where the budget is enforced: managed AI on minddy
 * Cloud, an instance AI on a self-hosted instance.
 */
export async function accountBudget(userId: string, usage: UserUsage): Promise<{
  budgetUsd: number | null;
  blocked: boolean;
  usagePlanId?: string | null;
}> {
  if (!instanceUsagePlansSupported()) {
    const budgetUsd = usage.billing.plan.includedUsageUsd;
    return { budgetUsd, blocked: isManagedAiEnabled() && isBudgetExhausted(usage.usedUsd, budgetUsd) };
  }
  let plan: Awaited<ReturnType<typeof effectiveInstanceUsagePlan>>;
  try {
    plan = await effectiveInstanceUsagePlan(userId);
  } catch (error) {
    // The account sheet still opens; without a known plan it offers no selector.
    console.error("[admin-users] usage plan unreadable:", (error as Error).message);
    return { budgetUsd: null, blocked: false };
  }
  const budgetUsd = !plan ? null : plan.aiAccess ? plan.monthlyCapUsd : 0;
  const enforced = sharedAiSource() === "instance";
  return {
    budgetUsd,
    blocked: enforced && budgetUsd !== null && (budgetUsd === 0 || isBudgetExhausted(usage.usedUsd, budgetUsd)),
    usagePlanId: plan?.id ?? null,
  };
}

export interface AdminPlanState {
  userId: string;
  planId: BillingPlanId;
  source: AdminUserRow["billing"]["source"];
  stripePlanId: string | null;
  override: BillingPlanId | null;
  note: string | null;
  expiresAt: string | null;
}

async function planStateOf(userId: string): Promise<AdminPlanState> {
  const [billing, account] = await Promise.all([
    getResolvedBilling(userId),
    getBillingAccountForUser(userId),
  ]);
  // An expired override is not shown: it already gives nothing, and showing
  // it would make it look like a gift in progress.
  const override = activeAdminOverride(account);
  return {
    userId,
    planId: billing.planId,
    source: billing.source,
    stripePlanId: account?.stripe_plan_id ?? null,
    override,
    note: override ? (account?.admin_override_note ?? null) : null,
    expiresAt: override ? (account?.admin_override_expires_at ?? null) : null,
  };
}

/**
 * Gives (`planId`) or takes back (`null`) a plan. Only the override fields
 * change; the subscription state remains intact. A `null` duration keeps the
 * current deadline — but only while it is still ahead: a deadline left by a
 * finished gift would make the new one expire the second it is set.
 */
export async function setAdminPlanOverride(input: {
  userId: string;
  planId: BillingPlanId | null;
  duration: GiftDuration | null;
  note: string | null;
}): Promise<AdminPlanState> {
  const current = await getBillingAccountForUser(input.userId);
  const kept = isGiftExpired(current?.admin_override_expires_at)
    ? null
    : (current?.admin_override_expires_at ?? null);
  const expiresAt = !input.planId
    ? null
    : input.duration
      ? giftExpiresAt(input.duration)
      : kept;
  const note = input.note?.trim() ? input.note.trim().slice(0, 500) : null;

  await upsertBillingAccount(input.userId, {
    admin_override_plan_id: input.planId,
    admin_override_note: input.planId ? note : null,
    admin_override_expires_at: expiresAt,
  });
  return planStateOf(input.userId);
}

/**
 * Whether an account administers the instance by role (`app_metadata.role`,
 * which only the service key writes) or by address (`ADMIN_EMAILS`, which
 * the environment file or the instance variables set). Null when the account
 * does not exist. Two-factor authentication is still required to use either.
 */
export async function adminRoleStateOf(userId: string): Promise<AdminRoleState | null> {
  const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
  if (error || !data?.user) return null;
  return { role: hasAdminRole(data.user), allowlisted: isAdminEmail(data.user.email) };
}

/**
 * Whether `ADMIN_EMAILS` names a confirmed account other than `userId`. An
 * address nobody signed up with administers nothing, so it does not keep the
 * instance administered.
 */
async function anotherAllowlistedAccount(userId: string, targetEmail: string | undefined): Promise<boolean> {
  const own = targetEmail?.trim().toLowerCase() ?? "";
  const addresses = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email && email !== own);
  if (addresses.length === 0) return false;
  const service = getServiceClient();
  const accounts = await Promise.all(addresses.map((email) =>
    service.rpc("get_admin_account", { p_email: email, p_user_id: null })));
  return accounts.some(({ data, error }) => {
    if (error) throw new Error(error.message);
    const row = (data as Array<{ user_id: string; email_confirmed: boolean }> | null)?.[0];
    return Boolean(row?.email_confirmed && row.user_id !== userId);
  });
}

export type AdminRoleChange =
  | { ok: true; administrator: AdminRoleState }
  | { ok: false; reason: "not_found" | "last_admin" };

/** Whether someone other than `userId` administers the instance, by role or by a confirmed `ADMIN_EMAILS` account. */
async function anotherAdministrator(userId: string, targetEmail: string | undefined): Promise<boolean> {
  const { data: roleAdmins, error } = await getServiceClient().rpc("get_role_admin_accounts");
  if (error) throw new Error(error.message);
  if (((roleAdmins ?? []) as { user_id: string }[]).some((row) => row.user_id !== userId)) return true;
  return anotherAllowlistedAccount(userId, targetEmail);
}

/**
 * Gives (MIN-857) or takes back the admin role. Taking it back is refused
 * when nobody else would administer the instance: no other account holds
 * the role and `ADMIN_EMAILS` names no other confirmed account. An address in
 * `ADMIN_EMAILS` stays an administrator whatever its role.
 *
 * Two administrators taking each other's role at the same moment would both
 * pass the check before either write lands. So the check runs again after
 * the write, and an account that finds itself the last one gets its role
 * back: whatever the order, the later of the two writes sees the other gone
 * and is undone, and one administrator always remains (MIN-1148).
 */
export async function setAdminRole(userId: string, grant: boolean): Promise<AdminRoleChange> {
  const service = getServiceClient();
  const { data, error } = await service.auth.admin.getUserById(userId);
  if (error || !data?.user) return { ok: false, reason: "not_found" };
  const target = data.user;
  if (hasAdminRole(target) !== grant) {
    if (!grant && !(await anotherAdministrator(userId, target.email))) return { ok: false, reason: "last_admin" };
    // GoTrue merges `app_metadata` key by key: the other keys stay.
    const { error: updateError } = await service.auth.admin.updateUserById(userId, {
      app_metadata: { role: grant ? "admin" : null },
    });
    if (updateError) throw new Error(updateError.message);
    if (!grant && !(await anotherAdministrator(userId, target.email))) {
      const { error: restoreError } = await service.auth.admin.updateUserById(userId, {
        app_metadata: { role: "admin" },
      });
      if (restoreError) throw new Error(restoreError.message);
      return { ok: false, reason: "last_admin" };
    }
  }
  return { ok: true, administrator: { role: grant, allowlisted: isAdminEmail(target.email) } };
}
