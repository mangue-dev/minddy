"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { readConsent, writeConsent, type CookieConsent } from "@/lib/cookie-consent";
import { isNativeApp } from "@/lib/native-app";
import { useAnalytics } from "@/lib/use-analytics";
import { localizedHref } from "@/lib/locale-href";
import { localeForPublicPath } from "@/lib/public-routes";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

/**
 * Show web consent after hydration, without blocking the page: a bar across
 * the bottom of the public site, a small card in the corner of the app, where
 * a bar would cover the composer and the lists. The installed apps, desktop and mobile,
 * ask the same question once in a dialog after sign-in
 * (`desktop-analytics-prompt.tsx`): a banner pinned to the bottom of the page
 * belongs to a site, not to an app.
 */
export function CookieBanner() {
  const t = useTranslations("CookieBanner");
  const locale = useLocale() as Locale;
  const { track } = useAnalytics();
  const { appUrl, capabilities } = useRuntimeConfig();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readConsent() === null && !isNativeApp());
  }, []);

  const choose = (consent: CookieConsent) => {
    // Record the anonymous choice before writeConsent applies the analytics preference.
    track("cookie_consent_choice", { choice: consent });
    writeConsent(consent);
    setVisible(false);
  };

  if (!visible || !capabilities.analytics?.configured) return null;

  // The blog has one language, so it has no entry among the localized routes.
  const onPublicSite = localeForPublicPath(pathname) !== null || /^\/blog(\/|$)/.test(pathname);
  return (
    <section
      aria-label={t("title")}
      data-floating-surface={onPublicSite ? undefined : ""}
      className={cn(
        "fixed z-50 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none",
        onPublicSite
          // The answers sit on the right as long as the text keeps the
          // 27rem it needs to hold on two lines, and go under it below that.
          ? "inset-x-0 bottom-0 flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-border-shaded bg-control/90 px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-foreground shadow-[0_-8px_32px_rgb(3_7_18/0.08)] backdrop-blur-2xl sm:px-6"
          : cn(
              "inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg",
              "sm:inset-x-auto sm:left-4 sm:bottom-4 sm:w-[22rem]",
              // In the app on a phone it sits above the navigation bar.
              "[html[data-app-shell][data-app-layout=mobile]_&]:bottom-[var(--mobile-nav-clearance)]",
            ),
      )}
    >
      <div className={onPublicSite ? "min-w-0 flex-1 basis-[27rem]" : undefined}>
        <p className={cn("font-medium", onPublicSite ? "text-base" : "text-sm")}>{t("title")}</p>
        <p
          className={cn(
            "mt-1 leading-relaxed text-muted-foreground",
            onPublicSite ? "max-w-3xl text-sm" : "text-[0.8125rem]",
          )}
        >
          {t("description")}{" "}
          {/* An absolute URL keeps the policy accessible from custom feedback domains. */}
          <a
            href={`${appUrl}${localizedHref("/cookies", locale)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-sm text-foreground underline underline-offset-4 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {t("learnMore")}
          </a>
        </p>
      </div>
      {/* Both answers weigh the same: declining is as easy as accepting. */}
      <div className={cn("flex gap-2", onPublicSite ? "shrink-0 max-sm:w-full max-sm:flex-col" : "mt-3")}>
        {(["declined", "accepted"] as const).map((consent) => (
          <Button
            key={consent}
            size={onPublicSite ? "lg" : "sm"}
            variant="outline"
            className={onPublicSite
              ? "bg-foreground/[0.06] px-5 hover:bg-foreground/10 active:bg-foreground/10 max-sm:h-11"
              : "flex-1 max-sm:h-10"}
            onClick={() => choose(consent)}
          >
            {t(consent === "declined" ? "decline" : "accept")}
          </Button>
        ))}
      </div>
    </section>
  );
}
