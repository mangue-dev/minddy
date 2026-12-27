"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, Refresh01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { RecoveryScreen } from "@/components/recovery-screen";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { captureClientException } from "@/lib/analytics";
import { APP_VERSION } from "@/lib/app-version";
import { crashDetail, crashPage, crashReportText } from "@/lib/crash-detail";
import { desktopBridgePlatform, getDesktopBridge } from "@/lib/desktop/bridge";
import { getMobileBridge } from "@/lib/mobile/bridge";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

const PLATFORM_NAMES: Partial<Record<string, string>> = {
  darwin: "Mac",
  win32: "Windows",
  linux: "Linux",
  ios: "iOS",
  android: "Android",
};

/** The native app the page runs in, or null in a browser. */
function nativePlatform(): string | null {
  const desktop = getDesktopBridge();
  const platform = desktop
    ? desktopBridgePlatform(desktop, navigator.platform)
    : getMobileBridge()?.platform;
  return (platform && PLATFORM_NAMES[platform]) ?? null;
}

/**
 * The crash screen (MIN-1369): reload first, then the report itself, so that
 * what gets copied or sent is what the reader sees. It translates from
 * `AppCrash` and `Common` only, which every page of the site receives: the
 * root error boundary renders it outside the app's catalog.
 */
export function CrashReport({
  error,
  placement,
  pathname,
  home,
  renderReport,
}: {
  error: unknown;
  placement: "pane" | "screen";
  /** The page that crashed; the address bar's by default. */
  pathname?: string;
  /** The way out of the page, left out where it would lead back to it. */
  home?: ReactNode;
  /** The button that sends the report, where the app can send one. */
  renderReport?: (report: string) => ReactNode;
}) {
  const t = useTranslations("AppCrash");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const [crash] = useState(() => ({
    at: new Date(),
    page: crashPage(pathname ?? window.location.pathname),
    platform: nativePlatform(),
  }));
  const { copied, failed, copy } = useCopyFeedback();

  useEffect(() => {
    console.error("[app] Unhandled render error:", error);
    // Error-boundary errors never reach the window-level exception
    // autocapture (React catches them), so report explicitly (MIN-542).
    captureClientException(error);
  }, [error]);

  const rows = [
    { label: t("page"), value: crash.page },
    {
      label: t("time"),
      value: format.dateTime(crash.at, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }),
    },
    {
      label: t("version"),
      value: crash.platform
        ? t("versionInApp", { version: APP_VERSION, platform: crash.platform })
        : APP_VERSION,
    },
    { label: t("error"), value: crashDetail(error) },
  ];
  const report = crashReportText(rows);

  return (
    <RecoveryScreen
      placement={placement}
      title={t("title")}
      description={t("description")}
      actions={
        <>
          <Button type="button" onClick={() => window.location.reload()}>
            <HugeiconsIcon icon={Refresh01Icon} data-icon="inline-start" aria-hidden />
            {t("reload")}
          </Button>
          {home}
        </>
      }
    >
      <div {...GROUP_SURFACE} className="w-full rounded-xl bg-control px-4.5 pt-2 pb-3.5">
        <dl className="text-md leading-normal">
          {rows.map(({ label, value }) => (
            <div key={label} className="flex gap-4 py-2.5">
              <dt className="w-18 shrink-0 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 flex-1 wrap-anywhere select-text">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-1.5 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void copy(report)}>
            <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} data-icon="inline-start" aria-hidden />
            {copied ? tCommon("copied") : tCommon("copy")}
          </Button>
          {renderReport?.(report)}
        </div>
        <p role="status" className={failed ? "pt-2 text-md text-destructive" : "sr-only"}>
          {failed ? tCommon("copyFailed") : copied ? tCommon("copied") : ""}
        </p>
      </div>
    </RecoveryScreen>
  );
}
