"use client";

import Link from "@/components/app-link";
import { AppIcon } from "@/components/icon";
import { GaugeIcon as CircleGauge } from "@hugeicons/core-free-icons";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { coerceBillingPlanId, getBillingPlan, type BillingPlanId } from "@/lib/billing-plans";
import { usePurchasesHidden } from "@/lib/native-app";
import { routineHref } from "@/lib/app-urls";

export interface NumoUsageExhaustedDetails {
  // Turns no longer hold a budget of their own (MIN-869); the
  // "operation_allocation" cause only survives in earlier messages.
  cause: "account" | "routine_cap" | "operation_allocation";
  percent: number;
  resetsAt: string | null;
  nextPlanId: BillingPlanId | null;
  byok: boolean;
  routineId: string | null;
}

export function parseNumoUsageExhausted(
  metadata: Record<string, unknown>,
): NumoUsageExhaustedDetails | null {
  const raw = metadata.usage_exhausted;
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (value.cause !== "account" && value.cause !== "routine_cap"
    && value.cause !== "operation_allocation") return null;
  const percent = Number(value.percent);
  if (!Number.isFinite(percent) || percent < 0) return null;
  return {
    cause: value.cause,
    percent,
    resetsAt: typeof value.resetsAt === "string" ? value.resetsAt : null,
    // A message stored before MIN-1040 may name Go or Pro: both read as Cloud.
    nextPlanId: coerceBillingPlanId(value.nextPlanId),
    byok: value.byok === true,
    routineId: typeof value.routineId === "string" ? value.routineId : null,
  };
}

export function NumoUsageExhaustedCard({
  details,
}: {
  details: NumoUsageExhaustedDetails;
}) {
  const t = useTranslations("Assistant");
  const format = useFormatter();
  // The mobile apps do not lead to a purchase (MIN-907).
  const purchasesHidden = usePurchasesHidden();
  if (details.cause === "operation_allocation") {
    return (
      <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
        <p className="font-medium">{t("usageAllocationTitle")}</p>
        <p className="mt-2 text-muted-foreground">{t("usageAllocationBody")}</p>
      </div>
    );
  }
  const reset = details.resetsAt ? new Date(details.resetsAt) : null;
  const resetLabel =
    reset && !Number.isNaN(reset.getTime())
      ? format.dateTime(reset, { day: "numeric", month: "long" })
      : null;

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
      <div className="flex items-center gap-2 font-medium">
        <AppIcon icon={CircleGauge} className="size-4 shrink-0 text-muted-foreground" />
        {details.cause === "routine_cap"
          ? t("usageRoutineTitle", { percent: details.percent })
          : t("usageAccountTitle", { percent: details.percent })}
      </div>
      <p className="mt-2 text-muted-foreground">
        {details.cause === "routine_cap"
          ? t("usageRoutineBody")
          : resetLabel
            ? t("usageAccountResetsOn", { date: resetLabel })
            : t("usageAccountResetsSoon")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {details.cause === "routine_cap" ? (
          details.routineId ? (
            <Button asChild size="sm" variant="ghost">
              <Link href={routineHref(details.routineId)}>{t("usageManageRoutine")}</Link>
            </Button>
          ) : null
        ) : (
          <>
            {details.nextPlanId && !purchasesHidden ? (
              <Button asChild size="sm">
                <Link href="/billing">
                  {t("usageUpgrade", {
                    plan: getBillingPlan(details.nextPlanId).id.replace(
                      /^./,
                      (c) => c.toUpperCase(),
                    ),
                  })}
                </Link>
              </Button>
            ) : null}
            {!details.byok ? (
              <Button asChild size="sm" variant="ghost">
                <Link href="/settings?tab=ai">{t("usageUseOwnKey")}</Link>
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
