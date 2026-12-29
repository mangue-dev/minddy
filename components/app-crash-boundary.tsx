"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { catchError, type ErrorInfo } from "next/error";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon } from "@hugeicons/core-free-icons";
import Link from "@/components/app-link";
import { CrashReport } from "@/components/crash-report";
import { MobileContentHeader } from "@/components/mobile-content-header";
import { LazyToaster } from "@/components/lazy-toaster";
import { Button } from "@/components/ui/button";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

const ProductFeedbackDialog = dynamic(
  () => import("@/components/product-feedback-dialog").then((m) => m.ProductFeedbackDialog),
  { ssr: false },
);

const HOME = "/home";

/**
 * Opens “Share feedback” with the report filled in, where the reader adds what
 * they were doing. An instance without the feedback integration opens its
 * feedback address instead, and one without either offers the copy alone.
 */
function ReportCrashButton({ report }: { report: string }) {
  const t = useTranslations("AppCrash");
  const config = useOptionalRuntimeConfig();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const content = (
    <>
      <HugeiconsIcon icon={Comment01Icon} data-icon="inline-start" aria-hidden />
      {t("report")}
    </>
  );

  if (config?.productFeedbackIntegrationEnabled) {
    return (
      <>
        <Button type="button" variant="outline" size="sm" onClick={() => { setMounted(true); setOpen(true); }}>
          {content}
        </Button>
        {mounted && (
          <ProductFeedbackDialog open={open} onOpenChange={setOpen} initialTitle={t("title")} initialDescription={report} />
        )}
      </>
    );
  }
  if (!config?.productFeedbackUrl) return null;
  return (
    <Button asChild variant="outline" size="sm">
      <a href={config.productFeedbackUrl} target="_blank" rel="noopener noreferrer">{content}</a>
    </Button>
  );
}

function ViewCrash({ pathname }: { pathname: string }, { error }: ErrorInfo) {
  return <CrashedView error={error} pathname={pathname} />;
}

function CrashedView({ error, pathname }: { error: unknown; pathname: string }) {
  const tCommon = useTranslations("Common");
  return (
    <div className="flex h-full min-h-0 flex-col">
    <MobileContentHeader />
    <CrashReport
      error={error}
      placement="pane"
      pathname={pathname}
      home={pathname === HOME ? null : (
        <Button asChild variant="outline"><Link href={HOME}>{tCommon("notFoundCta")}</Link></Button>
      )}
      renderReport={(report) => <ReportCrashButton report={report} />}
    />
    </div>
  );
}

/**
 * Around one view of the content pane: its crash stays in the pane, so the
 * tabs, the sidebar and the views of the other tabs keep working. Next clears
 * it on the next navigation.
 */
export const ViewCrashBoundary = catchError(ViewCrash);

/** The app boundary takes nothing but its children. */
type AppCrashProps = Record<never, never>;

function AppCrash(_props: AppCrashProps, { error }: ErrorInfo) {
  return <CrashedApp error={error} />;
}

function CrashedApp({ error }: { error: unknown }) {
  const tCommon = useTranslations("Common");
  return (
    <>
      <CrashReport
        error={error}
        placement="screen"
        // A document load: the providers that crashed start over.
        home={window.location.pathname === HOME ? null : (
          <Button asChild variant="outline"><a href={HOME}>{tCommon("notFoundCta")}</a></Button>
        )}
        renderReport={(report) => <ReportCrashButton report={report} />}
      />
      {/* The shell's toaster went down with it. */}
      <LazyToaster />
    </>
  );
}

/** Around the whole signed-in app, for a crash of its shell or its providers. */
export const AppCrashBoundary = catchError(AppCrash);
