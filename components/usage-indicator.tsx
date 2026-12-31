"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  DashboardSpeedIcon,
  LoaderCircleIcon,
} from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/app-link";
import { useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { MobileSheetScrollArea } from "@/components/ui/mobile-sheet";
import { nextBillingPlanId, type BillingPlanId } from "@/lib/billing-plans";
import {
  roundRemainingPercent,
  useBillingSummary,
} from "@/lib/use-billing-query";
import { createCheckoutApi, createPortalApi } from "@/lib/billing-api";
import { usePurchasesHidden } from "@/lib/native-app";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { SIDEBAR_COMPACT_CONTROL_CLASS } from "@/lib/sidebar-control-styles";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";
import { afterFirstContentIdle } from "@/lib/first-content";
import { loadCodeCliUsage } from "@/lib/lazy-app-surfaces";
import { lazySurface } from "@/lib/lazy-surface";

import {
  UsageBudgetSummary,
  UsageSegmentBreakdown,
} from "@/components/billing/usage-budget";

// The coding agents' plans show to those who have some: their logos and bars
// stay out of every page's first load. The reader brings their code once the
// page is idle, so the popover opens with them.
const CodeCliUsagePopoverList = lazySurface(loadCodeCliUsage, (module) => module.CodeCliUsagePopoverList);
const CodeCliUsageReader = lazySurface(loadCodeCliUsage, (module) => module.CodeCliUsageReader);

/** Reads the coding agents' plans in the background, from the page's first idle moment. */
function CodeCliUsageBackground() {
  const [idle, setIdle] = useState(false);
  useEffect(() => afterFirstContentIdle(() => setIdle(true), 5_000, 2_500), []);
  return idle ? <CodeCliUsageReader /> : null;
}

const PLAN_LABEL_KEYS: Record<
  BillingPlanId,
  "planFree" | "planCloud"
> = {
  free: "planFree",
  cloud: "planCloud",
};

export function UsageIndicator({
  variant = "header",
  collapsed = false,
  onOpenChange,
}: {
  /** `rail`: a progress ring in the primary rail (MIN-1207). */
  variant?: "header" | "sidebar" | "rail";
  collapsed?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useTranslations("Billing");
  const tIssueUI = useTranslations("IssueUI");
  const {
    usageLoading: loading,
    usageError,
    remainingPercent,
    state,
    usage,
  } = useBillingSummary();
  const [open, setOpen] = useState(false);
  const mobile = useMobileLayout() === true;
  // The desktop app reads this computer's plans, every other device those of
  // the account's computers; a shell too old to read its own shows none.
  const codeBridge = useCodeBridge();
  const readsCodeAgents = codeBridge === null || Boolean(codeBridge.usage);
  const sidebar = variant === "sidebar";
  const rail = variant === "rail";
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  // minddy Cloud's plan AI, or a self-hosted instance's usage plan that caps
  // this account (MIN-864). An unlimited account sees no indicator.
  if (usage && !usage.managedAi && !usage.instancePlan) return null;

  const stateClass =
    state === "exhausted" || state === "low"
      ? "text-destructive hover:text-destructive"
      : state === "warning"
        ? "text-warning-strong hover:text-warning-strong"
        : "text-muted-foreground hover:text-foreground";

  const percentLabel = usage
    ? t("usagePercent", { percent: roundRemainingPercent(remainingPercent) })
    : null;
  // The ring has no visible number: its tooltip carries the value.
  const tooltip = rail && percentLabel
    ? tIssueUI("fieldValueAria", { field: t("usageTooltip"), value: percentLabel })
    : t("usageTooltip");

  return (
    <ResponsivePopover open={open} onOpenChange={handleOpenChange}>
      {readsCodeAgents ? <CodeCliUsageBackground /> : null}
      <AppTooltip label={tooltip} side={rail ? "right" : undefined}>
        <ResponsivePopoverTrigger asChild>
          {rail ? (
            <button
              type="button"
              aria-label={
                percentLabel
                  ? tIssueUI("fieldValueAria", { field: t("usageAria"), value: percentLabel })
                  : t("usageAria")
              }
              // One color whatever the budget left: the ring's length says
              // how much remains, and the popover says when it runs low.
              className="relative flex size-9 shrink-0 items-center justify-center rounded-lg text-foreground outline-none transition-colors hover:bg-sidebar-accent focus-visible:bg-sidebar-accent"
            >
              <UsageRing percent={loading || !usage ? null : remainingPercent} />
            </button>
          ) : (
          <Button
            variant="ghost"
            size="sm"
            // The name keeps the visible value (WCAG 2.5.3).
            aria-label={
              usage
                ? tIssueUI("fieldValueAria", {
                    field: t("usageAria"),
                    value: t("usagePercent", { percent: roundRemainingPercent(remainingPercent) }),
                  })
                : t("usageAria")
            }
            className={cn(
              "gap-1.5 text-xs font-medium tabular-nums shadow-none",
              sidebar
                ? cn(
                    SIDEBAR_COMPACT_CONTROL_CLASS,
                    "text-sidebar-foreground/70 hover:text-sidebar-foreground",
                  )
                : "h-8 rounded-full border border-border bg-card px-2.5 hover:bg-card",
              stateClass,
            )}
          >
            {(!sidebar || collapsed) && (
              <HugeiconsIcon
                icon={DashboardSpeedIcon}
                className="size-[15px]"
                strokeWidth={2}
              />
            )}
            {!collapsed
              ? loading
                ? "…"
                : usageError && !usage
                  ? "—"
                  : t("usagePercent", {
                      percent: roundRemainingPercent(remainingPercent),
                    })
              : null}
          </Button>
          )}
        </ResponsivePopoverTrigger>
      </AppTooltip>
      <ResponsivePopoverContent
        // From the rail's foot, the popover opens beside it, its bottom on
        // the ring's.
        side={rail ? "right" : undefined}
        align="end"
        sideOffset={8}
        mobileTitle={t("usageAria")}
        // Concentric with what sits in its corners (26px): the footer's
        // pill buttons (16px radius, 10px from the edge) and the plan badge
        // (14px radius, 12px from the top and right, usage-budget.tsx).
        className="w-80 max-w-[calc(100vw-1.25rem)] p-0 app-desktop:rounded-[26px]"
      >
        <MobileSheetScrollArea>
          <UsageBreakdownBody compact touch={mobile} />
          {readsCodeAgents ? <CodeCliUsagePopoverList /> : null}
        </MobileSheetScrollArea>
        <UsageFooter onNavigate={() => handleOpenChange(false)} />
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}

/** 20 px ring: 2.5 px stroke, round caps. */
const RING_SIZE = 20;
const RING_STROKE = 2.5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * The remaining budget as a progress ring, drawn clockwise from the top in
 * the current text color over a muted track. Without a value yet (loading,
 * an error) only the track shows.
 */
export function UsageRing({ percent }: { percent: number | null }) {
  const shown = percent == null ? 0 : Math.min(100, Math.max(0, percent));
  return (
    <svg
      aria-hidden
      width={RING_SIZE}
      height={RING_SIZE}
      viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
      className="-rotate-90"
    >
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        strokeWidth={RING_STROKE}
        className="stroke-muted"
      />
      {shown > 0 ? (
        <circle
          data-usage-ring-value=""
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * (1 - shown / 100)}
        />
      ) : null}
    </svg>
  );
}

/** Shared usage content with a compact layout for the real account popover. */
export function UsageBreakdownBody({ compact = false, touch = false }: { compact?: boolean; touch?: boolean }) {
  return (
    <>
      <UsageBudgetSummary compact={compact} />
      <div className={cn("space-y-3 border-t border-border px-3", touch ? "py-1" : "py-3")}>
        <UsageSegmentBreakdown compact={compact} touch={touch} />
      </div>
    </>
  );
}

/**
 * CTA upgrade + link to the billing tab, under the body of the popover.
 * `onNavigate` lets the caller close their popover on click.
 */
function UsageFooter({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Billing");
  const tAssistant = useTranslations("Assistant");
  const { status, planId, usage } = useBillingSummary();
  const [redirecting, setRedirecting] = useState(false);
  const purchasesHidden = usePurchasesHidden();

  const nextPlanId = nextBillingPlanId(planId);
  const canUpgrade = nextPlanId !== null && (status?.stripeConfigured ?? false);

  const handleUpgrade = useCallback(async () => {
    if (!nextPlanId || redirecting) return;
    setRedirecting(true);
    try {
      const hasSubscription = !!status?.subscription;
      const url = hasSubscription
        ? await createPortalApi()
        : await createCheckoutApi(nextPlanId);
      window.location.href = url;
    } catch (error) {
      console.error("[usage-indicator] upgrade failed:", error);
      setRedirecting(false);
    }
  }, [nextPlanId, redirecting, status?.subscription]);

  // A usage plan has nothing to buy (MIN-864): past it, the account's own
  // key keeps its AI going.
  if (usage?.instancePlan) {
    return (
      <div className="shrink-0 p-2.5">
        <Button asChild size="sm" variant="outline" className="w-full gap-1.5">
          <Link href="/settings?tab=ai" onClick={onNavigate}>
            {tAssistant("usageUseOwnKey")}
          </Link>
        </Button>
      </div>
    );
  }

  // The mobile apps keep the usage figures and drop the way to a purchase
  // (MIN-907).
  if (purchasesHidden) return null;

  return (
    <div className="shrink-0 space-y-1 p-2.5">
      {canUpgrade && nextPlanId && (
        <Button
          type="button"
          size="sm"
          className="w-full gap-1.5"
          onClick={() => void handleUpgrade()}
          disabled={redirecting}
        >
          {redirecting && (
            <HugeiconsIcon
              icon={LoaderCircleIcon}
              className="size-3.5 animate-spin"
            />
          )}
          {t("upgradeTo", { plan: t(PLAN_LABEL_KEYS[nextPlanId]) })}
        </Button>
      )}
      <Button
        asChild
        size="sm"
        variant={canUpgrade ? "ghost" : "outline"}
        className="w-full gap-1.5"
      >
        <Link href="/billing" onClick={onNavigate}>
          {t("viewBilling")}
        </Link>
      </Button>
    </div>
  );
}
