"use client";

import { useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, PencilEdit02Icon, PlusSignIcon, CreditCardIcon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import {
  INSTANCE_USAGE_PLAN_CAP_MAX_USD,
  INSTANCE_USAGE_PLAN_NAME_MAX,
  type InstanceUsagePlan,
  type InstanceUsagePlansState,
} from "@/lib/instance-usage-plans";
import { INSTANCE_USAGE_PLANS_QUERY_KEY, useInstanceUsagePlans } from "@/lib/use-instance-usage-plans";

/**
 * Administration → Costs → “Usage plans” (MIN-864), on a self-hosted
 * instance with an instance AI. An administrator defines plans (a monthly
 * cap in dollars, or no access) and, optionally, the plan new accounts get.
 * A plan is given to an account from its sheet in the Accounts tab. Without
 * any plan every account uses the instance AI without a cap.
 *
 * Dollars are shown here, to the administrator only; an account sees its
 * usage as a percentage of its plan.
 */

const UNLIMITED = "unlimited";

async function send(input: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(input, {
    ...init,
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error((data as { error?: string } | null)?.error ?? `HTTP ${response.status}`);
  return data;
}

type Draft = { id: string | null; name: string; aiAccess: boolean; cap: string };

const EMPTY_DRAFT: Draft = { id: null, name: "", aiAccess: true, cap: "" };

function draftOf(plan: InstanceUsagePlan): Draft {
  return { id: plan.id, name: plan.name, aiAccess: plan.aiAccess, cap: plan.monthlyCapUsd?.toString() ?? "" };
}

function parseCap(value: string): number | null {
  const cap = Number(value.replace(",", "."));
  return Number.isFinite(cap) && cap > 0 && cap <= INSTANCE_USAGE_PLAN_CAP_MAX_USD ? cap : null;
}

export function AdminUsagePlans() {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const query = useInstanceUsagePlans(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<(InstanceUsagePlan & { members: number }) | null>(null);
  const [savingDefault, setSavingDefault] = useState(false);

  const usd = (value: number) => format.number(value, { style: "currency", currency: "USD" });
  const describe = (plan: InstanceUsagePlan) =>
    plan.aiAccess && plan.monthlyCapUsd !== null
      ? t("usagePlans.capPerMonth", { amount: usd(plan.monthlyCapUsd) })
      : t("usagePlans.noAccess");

  const refresh = async (state?: InstanceUsagePlansState) => {
    if (state) queryClient.setQueryData(INSTANCE_USAGE_PLANS_QUERY_KEY, state);
    await queryClient.invalidateQueries({ queryKey: INSTANCE_USAGE_PLANS_QUERY_KEY });
    // An account sheet shows its plan's cap; the Costs filter lists the plans.
    await queryClient.invalidateQueries({ queryKey: ["admin", "costs"] });
  };

  const cap = draft?.aiAccess ? parseCap(draft.cap) : null;
  const draftValid = !!draft && draft.name.trim().length > 0 && (!draft.aiAccess || cap !== null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft || !draftValid || saving) return;
    setSaving(true);
    try {
      await send("/api/admin/usage-plans", {
        method: draft.id ? "PATCH" : "POST",
        body: JSON.stringify({
          ...(draft.id ? { id: draft.id } : {}),
          name: draft.name.trim(),
          aiAccess: draft.aiAccess,
          monthlyCapUsd: draft.aiAccess ? cap : null,
        }),
      });
      await refresh();
      toast.success(draft.id ? t("usagePlans.updated") : t("usagePlans.created", { name: draft.name.trim() }));
      setDraft(null);
    } catch {
      toast.error(t("usagePlans.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await send(`/api/admin/usage-plans?id=${encodeURIComponent(deleting.id)}`, { method: "DELETE" });
      await refresh();
      toast.success(t("usagePlans.deleted", { name: deleting.name }));
    } catch {
      toast.error(t("usagePlans.deleteFailed"));
    }
  };

  const setNewAccountPlan = async (value: string) => {
    setSavingDefault(true);
    try {
      const state = (await send("/api/admin/usage-plans", {
        method: "PATCH",
        body: JSON.stringify({ newAccountPlanId: value === UNLIMITED ? null : value }),
      })) as InstanceUsagePlansState;
      await refresh(state);
    } catch {
      toast.error(t("usagePlans.saveFailed"));
    } finally {
      setSavingDefault(false);
    }
  };

  const plans = query.data?.plans ?? [];

  return (
    <SettingsGroup
      id={adminSectionAnchor(ADMIN_SECTIONS.costsUsagePlans)}
      title={t("usagePlans.title")}
      help={t("usagePlans.help")}
      action={
        <Button size="sm" variant="outline" onClick={() => setDraft(EMPTY_DRAFT)} disabled={!query.data}>
          <HugeiconsIcon icon={PlusSignIcon} className="size-3.5" />
          {t("usagePlans.create")}
        </Button>
      }
    >
      {query.isPending ? (
        <div className="py-3"><Skeleton className="h-10 w-full" /></div>
      ) : query.error ? (
        <p role="alert" className="py-3 text-sm text-destructive">{t("loadError")}</p>
      ) : plans.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">{t("usagePlans.empty")}</p>
      ) : (
        <>
          {plans.map((plan) => (
            <SettingsRow
              key={plan.id}
              label={plan.name}
              hint={`${describe(plan)}. ${t("usagePlans.members", { count: plan.members })}`}
              control={
                <div className="flex items-center gap-0.5">
                  <AppTooltip label={tCommon("edit")}>
                    <IconButton size="sm" aria-label={tCommon("edit")} onClick={() => setDraft(draftOf(plan))}>
                      <HugeiconsIcon icon={PencilEdit02Icon} />
                    </IconButton>
                  </AppTooltip>
                  <AppTooltip label={tCommon("delete")}>
                    <IconButton size="sm" aria-label={tCommon("delete")} onClick={() => setDeleting(plan)}>
                      <HugeiconsIcon icon={Delete02Icon} />
                    </IconButton>
                  </AppTooltip>
                </div>
              }
            />
          ))}
          <SettingsRow
            htmlFor="admin-usage-plan-new-accounts"
            label={t("usagePlans.newAccountsLabel")}
            hint={t("usagePlans.newAccountsHint")}
            control={
              <Select
                value={query.data?.newAccountPlanId ?? UNLIMITED}
                onValueChange={(value) => void setNewAccountPlan(value)}
                disabled={savingDefault}
              >
                <SelectTrigger id="admin-usage-plan-new-accounts" size="sm" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value={UNLIMITED}>{t("usagePlans.unlimited")}</SelectItem>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        </>
      )}

      <Dialog open={draft !== null} onOpenChange={(open) => !open && !saving && setDraft(null)}>
        <DialogContent>
          <DialogHeader icon={CreditCardIcon}>
            <DialogTitle>{draft?.id ? t("usagePlans.editTitle") : t("usagePlans.createTitle")}</DialogTitle>
            <DialogDescription>{t("usagePlans.dialogDescription")}</DialogDescription>
          </DialogHeader>
          <form id="admin-usage-plan-form" onSubmit={(event) => void submit(event)} className="space-y-4">
            <Field>
              <FieldLabel htmlFor="admin-usage-plan-name">{t("usagePlans.nameLabel")}</FieldLabel>
              <Input
                id="admin-usage-plan-name"
                autoFocus
                required
                maxLength={INSTANCE_USAGE_PLAN_NAME_MAX}
                value={draft?.name ?? ""}
                onChange={(event) => setDraft((current) => current && { ...current, name: event.target.value })}
              />
            </Field>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="admin-usage-plan-access">{t("usagePlans.accessLabel")}</FieldLabel>
              <Switch
                id="admin-usage-plan-access"
                checked={draft?.aiAccess ?? true}
                onCheckedChange={(checked) => setDraft((current) => current && { ...current, aiAccess: checked })}
              />
            </Field>
            {draft?.aiAccess ? (
              <Field>
                <FieldLabel htmlFor="admin-usage-plan-cap">{t("usagePlans.capLabel")}</FieldLabel>
                <Input
                  id="admin-usage-plan-cap"
                  inputMode="decimal"
                  required
                  value={draft.cap}
                  aria-describedby="admin-usage-plan-cap-hint"
                  onChange={(event) => setDraft((current) => current && { ...current, cap: event.target.value })}
                />
                <p id="admin-usage-plan-cap-hint" className="text-xs text-muted-foreground">
                  {t("usagePlans.capHint")}
                </p>
              </Field>
            ) : (
              <p className="text-sm text-muted-foreground">{t("usagePlans.noAccessHint")}</p>
            )}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)} disabled={saving}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" form="admin-usage-plan-form" disabled={saving || !draftValid}>
              {saving ? <Spinner /> : null}
              {draft?.id ? tCommon("save") : tCommon("create")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("usagePlans.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("usagePlans.deleteDescription", { count: deleting?.members ?? 0 })}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        onConfirm={remove}
      />
    </SettingsGroup>
  );
}

/**
 * The usage plan row of an account's sheet in Administration → Accounts
 * (MIN-864): which plan caps its instance AI, changed in place. The sheet
 * re-reads the account afterwards, so its budget follows the new plan.
 */
export function AdminAccountUsagePlan({
  userId,
  name,
  planId,
  onChanged,
}: {
  userId: string;
  name: string;
  planId: string | null;
  onChanged: () => void;
}) {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const query = useInstanceUsagePlans(true);
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const plans = query.data?.plans ?? [];

  const change = async (value: string) => {
    setSaving(true);
    try {
      await send("/api/admin/usage-plans/assignments", {
        method: "POST",
        body: JSON.stringify({ userId, planId: value === UNLIMITED ? null : value }),
      });
      await queryClient.invalidateQueries({ queryKey: INSTANCE_USAGE_PLANS_QUERY_KEY });
      toast.success(t("usagePlans.assigned", { name }));
      onChanged();
    } catch {
      toast.error(t("usagePlans.assignFailed"));
    } finally {
      setSaving(false);
    }
  };

  const current = plans.find((plan) => plan.id === planId) ?? null;
  // An unlimited account needs no hint: the selector already says so.
  const hint = !current
    ? undefined
    : current.aiAccess && current.monthlyCapUsd !== null
      ? t("usagePlans.capPerMonth", {
        amount: format.number(current.monthlyCapUsd, { style: "currency", currency: "USD" }),
      })
      : t("usagePlans.noAccess");
  return (
    <SettingsRow
      htmlFor="admin-account-usage-plan"
      label={t("usagePlans.accountLabel")}
      hint={hint}
      control={
        <Select
          value={planId ?? UNLIMITED}
          onValueChange={(value) => void change(value)}
          disabled={saving || query.isPending}
        >
          <SelectTrigger id="admin-account-usage-plan" size="sm" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value={UNLIMITED}>{t("usagePlans.unlimited")}</SelectItem>
            {plans.map((plan) => (
              <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}
