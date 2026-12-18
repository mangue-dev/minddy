"use client";

import { PageHeading } from "@/components/page-heading";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AppContentHeader } from "@/components/app-content-header";
import {
  BillingLimits,
  UsageSection,
} from "@/components/billing/usage-section";
import { CodeCliUsageSection, CodeMachinesUsageSection } from "@/components/billing/code-cli-usage";
import { PlanSection } from "@/components/billing/plan-section";
import { StorageSection } from "@/components/billing/storage-section";
import { UsageHistorySection } from "@/components/billing/usage-history-section";
import { CheckoutSuccessDialog } from "@/components/billing/checkout-success-dialog";
import { useBillingSummary } from "@/lib/use-billing-query";
import { createPortalApi } from "@/lib/billing-api";
import { usePurchasesHidden } from "@/lib/native-app";
import { PageScroll } from "@/components/page-scroll";
import {
  billingStatusQueryKey,
  billingUsageQueryKey,
  billingAnalyticsQueryKey,
  billingStorageQueryKey,
} from "@/lib/use-billing-query";

/**
 * Dedicated billing page (MIN-72, returns — like AutoKap /billing):
 * use of the current window, plan maps, typed history. CTAs for
 * Stripe checkout/portal return here (`?billing=success|cancelled`).
 */
export default function BillingPage() {
  const t = useTranslations("Billing");
  const { loading, status, usage } = useBillingSummary();
  const hasManagedService = status?.managedBilling || usage?.managedAi;
  const hasSubscription = !!status?.subscription;
  const [openingPortal, setOpeningPortal] = useState(false);

  const openPortal = useCallback(async () => {
    setOpeningPortal(true);
    try {
      window.location.href = await createPortalApi();
    } catch (error) {
      toast.error((error as Error).message);
      setOpeningPortal(false);
    }
  }, []);

  // The mobile apps sell nothing (MIN-907): this page has no place there, so
  // a link or a restored tab that lands on it continues to the settings.
  const purchasesHidden = usePurchasesHidden();
  const router = useRouter();
  useEffect(() => {
    if (purchasesHidden) router.replace("/settings");
  }, [purchasesHidden, router]);
  if (purchasesHidden) return null;

  if (!loading && status && usage && !hasManagedService) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <AppContentHeader />
        <PageScroll>
          <div className="mx-auto box-content max-w-content px-4 py-6 app-desktop:px-6">
            <div className="rounded-xl border border-border bg-card px-5 py-4">
              <h2 className="text-sm font-semibold">{t("selfHostedTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("selfHostedDescription")}
              </p>
            </div>
          </div>
        </PageScroll>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <Suspense fallback={null}>
        <CheckoutReturn />
      </Suspense>

      <AppContentHeader contentClassName="justify-end gap-2">
        {hasSubscription ? (
          <Button
            size="sm"
            variant="outline"
            disabled={openingPortal}
            onClick={() => void openPortal()}
          >
            {openingPortal ? t("loading") : t("manageSubscription")}
          </Button>
        ) : null}
      </AppContentHeader>

      <PageScroll>
        <div className="mx-auto box-content max-w-content px-4 py-6 app-desktop:px-6">
          <div className="min-w-0 space-y-6 sm:space-y-8">
            <PageHeading
              title={t("billingUsageTitle")}
              description={t("billingUsageSubtitle")}
            />
            <section aria-label={t("usageTitle")}>
              <UsageSection />
            </section>

            <CodeCliUsageSection />
            <CodeMachinesUsageSection />

            <section>
              <UsageHistorySection />
            </section>

            <StorageSection />

            {(loading || status?.managedBilling) && (
              <section className="space-y-4 border-t border-border pt-6">
                <div>
                  <h2 className="text-sm font-semibold">{t("plansTitle")}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {status?.adminOverride
                      ? t("adminOverrideSectionSubtitle")
                      : t("plansSubtitle")}
                  </p>
                </div>
                <PlanSection />
                <BillingLimits />
              </section>
            )}
          </div>
        </div>
      </PageScroll>
    </div>
  );
}

/**
 * Checkout return, once: the welcome dialog on success (MIN-1039) with a
 * refetch, a toast on cancel, then URL cleaning.
 */
function CheckoutReturn() {
  const t = useTranslations("Billing");
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const handled = useRef(false);
  const [celebrating, setCelebrating] = useState(false);

  const billingParam = searchParams.get("billing");
  useEffect(() => {
    if (!billingParam || handled.current) return;
    handled.current = true;
    if (billingParam === "success") {
      setCelebrating(true);
      void queryClient.invalidateQueries({ queryKey: billingStatusQueryKey });
      void queryClient.invalidateQueries({ queryKey: billingUsageQueryKey });
      void queryClient.invalidateQueries({
        queryKey: billingAnalyticsQueryKey,
      });
      // A new plan changes the storage included.
      void queryClient.invalidateQueries({ queryKey: billingStorageQueryKey });
    } else if (billingParam === "cancelled") {
      toast(t("checkoutCancelled"));
    }
    router.replace("/billing", { scroll: false });
  }, [billingParam, queryClient, router, t]);

  return (
    <CheckoutSuccessDialog open={celebrating} onOpenChange={setCelebrating} />
  );
}
