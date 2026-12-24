"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { readConsent, writeConsent, type CookieConsent } from "@/lib/cookie-consent";
import { isNativeApp } from "@/lib/native-app";
import { useAnalytics } from "@/lib/use-analytics";
import { localizedHref } from "@/lib/locale-href";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

/**
 * Show web consent after hydration, without blocking the page: the same bar
 * across the bottom of every page, on the public site, the sign-in screens and
 * in the app. The installed apps, desktop and mobile, ask the same question
 * once in a dialog after sign-in (`desktop-analytics-prompt.tsx`): a banner
 * pinned to the bottom of the page belongs to a site, not to an app.
 */
export function CookieBanner() {
  const t = useTranslations("CookieBanner");
  const locale = useLocale() as Locale;
  const { track } = useAnalytics();
  const { appUrl, capabilities } = useRuntimeConfig();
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

  return (
    <section
      aria-label={t("title")}
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none",
        // The answers sit on the right as long as the text keeps the
        // 27rem it needs to hold on two lines, and go under it below that.
        "flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-border-shaded bg-control/90 px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-foreground shadow-[0_-8px_32px_rgb(3_7_18/0.08)] backdrop-blur-2xl sm:px-6",
        // In the app on a phone the navigation bar (z-40) stays usable on top of it.
        "[html[data-app-shell][data-app-layout=mobile]_&]:z-30 [html[data-app-shell][data-app-layout=mobile]_&]:pb-[calc(var(--mobile-nav-clearance)+0.5rem)]",
      )}
    >
      <div className="min-w-0 flex-1 basis-[27rem]">
        <p className="text-base font-medium">{t("title")}</p>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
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
      <div className="flex shrink-0 gap-2 max-sm:w-full max-sm:flex-col">
        {(["declined", "accepted"] as const).map((consent) => (
          <Button
            key={consent}
            size="lg"
            variant="outline"
            className="bg-foreground/[0.06] px-5 hover:bg-foreground/10 active:bg-foreground/10 max-sm:h-11"
            onClick={() => choose(consent)}
          >
            {t(consent === "declined" ? "decline" : "accept")}
          </Button>
        ))}
      </div>
    </section>
  );
}
