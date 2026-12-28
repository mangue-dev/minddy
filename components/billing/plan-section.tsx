"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { GiftIcon, CheckIcon, CreditCardIcon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { GROUP_SURFACE } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SettingsListRow } from "@/components/settings/settings-ui";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  BILLING_PLANS,
  annualFreeMonths,
  annualMonthlyEquivalentEur,
  defaultPlanPrices,
  type BillingInterval,
  type BillingPlanId,
} from "@/lib/billing-plans";
import { planFeatureLabels } from "@/lib/plan-features";
import { CARD_TONES } from "@/components/marketing/card-tones";
import { usePurchasesHidden } from "@/lib/native-app";
import { billingStatusQueryKey, useBillingSummary } from "@/lib/use-billing-query";
import {
  createCheckoutApi,
  createPortalApi,
  setCancelAtPeriodEndApi,
} from "@/lib/billing-api";

/**
 * The billing page plan cards share the marketing palette and layout, with
 * an inline “Current plan” badge and subscription-specific actions.
 * Usage is stated as a multiple of Free
 * (“10× more usage”), never as a monetary amount.
 *
 * Monthly/annual switch: only affects CHECKOUT (new
 * subscription). An active subscriber changes plan or billing cadence through
 * the Customer Portal.
 *
 * Cancellation no longer goes through the portal (MIN-296): “click-to-cancel”
 * requires no more gestures than subscribing. It is handled here with a button
 * and confirmation for the end of the period, and the same card offers to
 * resume while that date has not passed.
 */

const PLAN_LABEL_KEYS: Record<BillingPlanId, "planFree" | "planCloud"> = {
  free: "planFree",
  cloud: "planCloud",
};

const PLAN_DESC_KEYS: Record<BillingPlanId, "planDescFree" | "planDescCloud"> = {
  free: "planDescFree",
  cloud: "planDescCloud",
};

const PLAN_TONES: Record<BillingPlanId, string> = {
  free: CARD_TONES.sky,
  cloud: CARD_TONES.lavender,
};

export function PlanSection() {
  const t = useTranslations("Billing");
  const purchasesHidden = usePurchasesHidden();
  const locale = useLocale();
  const { loading, status, planId } = useBillingSummary();
  const queryClient = useQueryClient();
  const [submittingPlanId, setSubmittingPlanId] = useState<string | null>(null);
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const hasSubscription = !!status?.subscription;
  const cancelPending = status?.subscription?.cancelAtPeriodEnd ?? false;
  const periodEnd = status?.subscription?.currentPeriodEnd ?? null;
  const stripeConfigured = status?.stripeConfigured ?? false;
  // Prices come from Stripe with the billing status; the defaults only fill
  // the cards until that first response arrives.
  const prices = useMemo(() => status?.planPrices ?? defaultPlanPrices(), [status?.planPrices]);
  const freeMonths = annualFreeMonths(prices);

  const formatEur = useCallback(
    (value: number) =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(value),
    [locale]
  );

  const openPortal = useCallback(async (asPlanId: string) => {
    setSubmittingPlanId(asPlanId);
    try {
      window.location.href = await createPortalApi();
    } catch (error) {
      toast.error((error as Error).message);
      setSubmittingPlanId(null);
    }
  }, []);

  /** Cancel / resume, without leaving the app. */
  const setCancel = useCallback(
    async (cancel: boolean) => {
      setSubmittingPlanId("free");
      try {
        await setCancelAtPeriodEndApi(cancel);
        await queryClient.invalidateQueries({ queryKey: billingStatusQueryKey });
        toast.success(cancel ? t("cancelDone") : t("resumeDone"));
      } catch (error) {
        toast.error((error as Error).message);
      } finally {
        setSubmittingPlanId(null);
        setConfirmCancelOpen(false);
      }
    },
    [queryClient, t]
  );

  const startCheckout = useCallback(
    async (target: BillingPlanId, chosenInterval: BillingInterval) => {
      setSubmittingPlanId(target);
      try {
        window.location.href = await createCheckoutApi(target, chosenInterval);
      } catch (error) {
        toast.error((error as Error).message);
        setSubmittingPlanId(null);
      }
    },
    []
  );

  // The self-hosted edition does not have any Stripe products to offer. Do not return
  // deactivated cards: they would make it appear as if a purchase was required for the
  // core while only cloud capabilities are optional.
  if (!loading && !status?.managedBilling) return null;
  // Nothing is sold in the mobile apps (MIN-907).
  if (purchasesHidden) return null;

  const adminOverride = status?.adminOverride ?? null;
  if (adminOverride) {
    const basePlanLabel = t(PLAN_LABEL_KEYS[adminOverride.basePlanId]);
    const overridePlanLabel = t(PLAN_LABEL_KEYS[planId]);
    const expiresAt = adminOverride.expiresAt;

    // A plain inventory row (DESIGN.md): a neutral card and icon, the state
    // below the title, the gesture on the right. The accent stays for the
    // actions; a gift is information, not a call to act.
    const description = expiresAt
      ? t("adminOverrideTemporaryDescription", {
          date: new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
            new Date(expiresAt)
          ),
          plan: basePlanLabel,
        })
      : t("adminOverrideUnlimitedDescription", { plan: basePlanLabel });

    return (
      <div {...GROUP_SURFACE} className="rounded-xl bg-control px-4">
        <SettingsListRow
          icon={GiftIcon}
          title={t("adminOverrideTitle", { plan: overridePlanLabel })}
          subtitle={
            cancelPending && periodEnd ? (
              <>
                <p>{description}</p>
                <p className="mt-1">
                  {t("cancelScheduled", {
                    date: new Intl.DateTimeFormat(locale, {
                      dateStyle: "long",
                    }).format(new Date(periodEnd)),
                  })}
                </p>
              </>
            ) : (
              description
            )
          }
          truncateSubtitle={false}
          stackOnPhone
          className="py-3.5"
          action={
            hasSubscription ? (
              <Button
                size="sm"
                variant="outline"
                disabled={submittingPlanId !== null}
                onClick={() => void openPortal("admin-override")}
              >
                {submittingPlanId === "admin-override"
                  ? t("loading")
                  : t("manageSubscription")}
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Monthly/yearly switch — yearly billing includes two free months. */}
      <div className="flex">
        <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[#f3f1ed] p-1.5 text-sm font-medium dark:bg-[#252525]">
          <button
            type="button"
            aria-pressed={interval === "month"}
            onClick={() => setInterval("month")}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              interval === "month"
                ? "bg-white text-foreground dark:bg-[#414141]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t("billingMonthly")}
          </button>
          <button
            type="button"
            aria-pressed={interval === "year"}
            onClick={() => setInterval("year")}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              interval === "year"
                ? "bg-white text-foreground dark:bg-[#414141]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t("billingYearly")}
            {freeMonths !== null && (
              <span className="text-xs font-normal opacity-70">
                {t("yearlySavings", { count: freeMonths })}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* The date makes a pending cancellation concrete: what remains and for how long. */}
      {cancelPending && periodEnd && (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-center text-xs text-muted-foreground">
          {t("cancelScheduled", {
            date: new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
              new Date(periodEnd)
            ),
          })}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-y-0">
        {BILLING_PLANS.map((plan) => {
          const isCurrent = plan.id === planId;
          const isFreeCard = plan.id === "free";
          const showYearly = interval === "year" && !isFreeCard;
          const displayPriceEur = showYearly
            ? annualMonthlyEquivalentEur(prices[plan.id])
            : prices[plan.id].month;

          let ctaLabel: string;
          let onAction: (() => void) | undefined;
          if (isCurrent) {
            ctaLabel = isFreeCard ? t("currentPlanBadge") : t("manageSubscription");
            if (!isFreeCard && hasSubscription) onAction = () => void openPortal(plan.id);
          } else if (isFreeCard) {
            // Return to Free = cancel. Two gestures, here, without going through
            // Stripe (MIN-296); and if it's already done, undo the button.
            ctaLabel = cancelPending ? t("resumeSubscription") : t("cancelSubscription");
            if (hasSubscription) {
              onAction = cancelPending
                ? () => void setCancel(false)
                : () => setConfirmCancelOpen(true);
            }
          } else {
            ctaLabel = t("switchToPlan", { plan: t(PLAN_LABEL_KEYS[plan.id]) });
            if (hasSubscription) onAction = () => void openPortal(plan.id);
            else if (stripeConfigured)
              onAction = () => void startCheckout(plan.id, interval);
          }

          const disabled = loading || submittingPlanId !== null || !onAction;

          return (
            <article
              key={plan.id}
              className={cn(
                "flex min-w-0 flex-col rounded-2xl p-6 md:row-span-5 md:grid md:grid-rows-subgrid md:gap-y-0 lg:p-8",
                PLAN_TONES[plan.id]
              )}
            >
              <div className="mb-5 flex min-h-7 flex-wrap items-center justify-between gap-2">
                <h3 className="text-2xl font-medium tracking-tight">
                  {t(PLAN_LABEL_KEYS[plan.id])}
                </h3>
                {isCurrent && (
                  <span className="rounded-md bg-white/45 px-2.5 py-1 text-xs font-medium dark:bg-white/10">
                    {t("currentPlanBadge")}
                  </span>
                )}
              </div>
              <p className="min-h-12 text-sm leading-relaxed opacity-80">
                {t(PLAN_DESC_KEYS[plan.id])}
              </p>

              <div className="my-8">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-5xl font-medium tracking-[-0.05em]">
                    {formatEur(displayPriceEur)} €
                  </span>
                  <span className="text-sm opacity-75">
                    {isFreeCard ? t("forever") : t("perMonth")}
                  </span>
                </div>
                <p className="mt-3 min-h-10 text-xs leading-relaxed opacity-75">
                  {showYearly
                    ? t("billedYearly", { total: formatEur(prices[plan.id].year) })
                    : isFreeCard
                      ? " "
                      : t("priceTaxIncluded")}
                </p>
              </div>

              <ul className="mb-9 flex-1 space-y-3.5">
                {planFeatureLabels(plan, t, locale).map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm leading-relaxed">
                    <HugeiconsIcon icon={CheckIcon} className="mt-1 size-4 shrink-0" strokeWidth={1.5} aria-hidden />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={disabled}
                onClick={onAction}
                className="inline-flex min-h-12 items-center justify-between gap-3 rounded-lg border border-current/20 px-4 py-3 text-left text-sm font-medium transition-colors enabled:hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current disabled:cursor-default disabled:opacity-50 dark:enabled:hover:bg-white/10"
              >
                <span>{submittingPlanId === plan.id ? t("loading") : ctaLabel}</span>
              </button>
            </article>
          );
        })}
      </div>

      <AlertDialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader icon={CreditCardIcon} tone="destructive">
            <AlertDialogTitle>{t("cancelConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {periodEnd
                ? t("cancelConfirmDescription", {
                    date: new Intl.DateTimeFormat(locale, {
                      dateStyle: "long",
                    }).format(new Date(periodEnd)),
                  })
                : t("cancelConfirmDescriptionNoDate")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancelConfirmKeep")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                event.preventDefault();
                void setCancel(true);
              }}
            >
              {t("cancelConfirmAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
