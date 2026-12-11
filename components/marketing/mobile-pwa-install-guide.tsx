"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Menu01Icon, MoreHorizontalIcon, Upload06Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { resolveInstallPlatform } from "@/lib/desktop/install-prompt";
import { SHOW_MOBILE_INSTALL_GUIDE_EVENT } from "@/lib/mobile-install-guide";
import { CARD_TONES } from "./card-tones";
import type { Locale } from "@/i18n/config";
import { SCREENSHOT_SLOTS, screenshotSrc } from "@/components/marketing/screenshot-slots";

type NavigatorWithUserAgentData = Navigator & {
  userAgentData?: { platform?: string };
};

export interface MobileInstallGuideCopy {
  androidTitle: string;
  androidBody: string;
  androidStepPromptTitle: string;
  androidStepPromptBody: string;
  androidStepMenuTitle: string;
  androidStepMenuBody: string;
  uiShare: string;
  uiInstallApp: string;
  uiInstall: string;
  uiNotNow: string;
  uiSettings: string;
}

function GuideCard({
  number,
  title,
  body,
  children,
  compact = false,
}: {
  number: number;
  title: string;
  body: string;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <li className={`flex min-w-0 flex-col rounded-2xl ${compact ? "p-4" : "p-5 sm:p-6"} ${[CARD_TONES.sky, CARD_TONES.lavender, CARD_TONES.peach][number - 1]}`}>
      <div className={`${compact ? "mb-3" : "mb-4"} flex items-start gap-3`}>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
          {number}
        </span>
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
        </div>
      </div>
      <div className="mt-auto overflow-hidden rounded-[1.35rem] border border-black/10 bg-[#f2f2f7] text-[#1c1c1e] shadow-inner dark:border-white/10">
        {children}
      </div>
    </li>
  );
}

function AndroidPromptVisual({ copy, locale }: { copy: MobileInstallGuideCopy; locale: Locale }) {
  const background = screenshotSrc(SCREENSHOT_SLOTS.heroBoard, {
    lang: locale,
    theme: "light",
  });

  return (
    <div aria-hidden className="relative h-64 overflow-hidden bg-[#e8eaed]">
      {background ? (
        <Image
          src={background}
          alt=""
          fill
          sizes="360px"
          className="object-cover opacity-45"
        />
      ) : null}
      <div className="absolute inset-x-2 bottom-2 rounded-[1.5rem] bg-white p-4 shadow-xl">
        <div className="flex items-center gap-3">
          <Image
            src="/web-app-manifest-192x192.png"
            alt=""
            width={44}
            height={44}
            className="rounded-xl"
          />
          <div>
            <p className="text-sm font-semibold">{copy.uiInstallApp}</p>
            <p className="text-xs text-[#5f6368]">minddy.app</p>
          </div>
        </div>
        <p className="mt-3 text-[0.6875rem] leading-relaxed text-[#5f6368]">minddy</p>
        <div className="mt-4 flex justify-end gap-2 text-xs font-semibold">
          <span className="rounded-full px-3 py-2 text-[#1a73e8]">{copy.uiNotNow}</span>
          <span className="rounded-full bg-[#1a73e8] px-4 py-2 text-white">{copy.uiInstall}</span>
        </div>
      </div>
    </div>
  );
}

function AndroidMenuVisual({ copy }: { copy: MobileInstallGuideCopy }) {
  return (
    <div aria-hidden className="relative h-64 bg-white p-3">
      <div className="flex items-center gap-2 rounded-full bg-[#f1f3f4] px-3 py-2 text-[0.625rem] text-[#5f6368]">
        <span className="size-3 rounded-full border border-[#5f6368]" />
        <span className="flex-1">minddy.app</span>
        <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
      </div>
      <div className="absolute top-12 right-3 w-48 overflow-hidden rounded-xl bg-white py-1 shadow-2xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 px-4 py-3 text-xs text-[#3c4043]">
          <HugeiconsIcon icon={Upload06Icon} className="size-4" />
          <span>{copy.uiShare}</span>
        </div>
        <div className="flex items-center gap-3 bg-[#1a73e8]/8 px-4 py-3 text-xs font-semibold text-[#1a73e8] ring-2 ring-inset ring-[#1a73e8]/15">
          <HugeiconsIcon icon={SmartPhone01Icon} className="size-4" />
          <span>{copy.uiInstallApp}</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-3 text-xs text-[#3c4043]">
          <HugeiconsIcon icon={Menu01Icon} className="size-4" />
          <span>{copy.uiSettings}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * The Android web-app guide on the download page: shown to Android visitors,
 * or after a visitor picks Android by hand. iPhone and iPad get the App Store
 * app, so they have no guide here.
 */
export function MobilePwaInstallGuide({
  copy,
  locale,
}: {
  copy: MobileInstallGuideCopy;
  locale: Locale;
}) {
  const [android, setAndroid] = useState(false);

  useEffect(() => {
    const resolved = resolveInstallPlatform({
      uaDataPlatform: (navigator as NavigatorWithUserAgentData).userAgentData?.platform,
      platform: navigator.platform,
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
    });
    setAndroid(resolved === "android");

    const showGuide = () => {
      setAndroid(true);
      window.setTimeout(() => {
        document
          .getElementById("mobile-install-guide")
          ?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      }, 0);
    };
    window.addEventListener(SHOW_MOBILE_INSTALL_GUIDE_EVENT, showGuide);

    if (resolved === "android" && location.hash === "#mobile-install-guide") {
      requestAnimationFrame(() => {
        document.getElementById("mobile-install-guide")?.scrollIntoView({ behavior: "smooth" });
      });
    }

    return () => {
      window.removeEventListener(SHOW_MOBILE_INSTALL_GUIDE_EVENT, showGuide);
    };
  }, []);

  if (!android) return <div id="mobile-install-guide" className="scroll-mt-24" />;

  return <MobilePwaGuideSteps copy={copy} locale={locale} />;
}

/** The Android steps, rendered on the server for the standalone guide. */
export function MobilePwaGuideSteps({
  copy, locale, id = "mobile-install-guide", manualAndroid = false, compact = false,
}: {
  copy: MobileInstallGuideCopy;
  locale: Locale;
  id?: string;
  manualAndroid?: boolean;
  compact?: boolean;
}) {
  return (
    <section id={id} className={compact ? "min-w-0" : "scroll-mt-24 py-12 sm:py-16"}>
      <div className={compact ? "w-full min-w-0" : "mx-auto w-full max-w-6xl px-4 sm:px-6"}>
        {!compact && <header className="mb-10 max-w-3xl">
          <h2 className="text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl">{copy.androidTitle}</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-pretty text-muted-foreground">{copy.androidBody}</p>
        </header>}

        <ol className={compact ? "grid gap-3" : "grid gap-4 md:grid-cols-2"}>
          <GuideCard compact={compact} number={1} title={manualAndroid ? copy.androidStepMenuTitle : copy.androidStepPromptTitle} body={manualAndroid ? copy.androidStepMenuBody : copy.androidStepPromptBody}>
            {manualAndroid ? <AndroidMenuVisual copy={copy} /> : <AndroidPromptVisual copy={copy} locale={locale} />}
          </GuideCard>
          <GuideCard compact={compact} number={2} title={manualAndroid ? copy.androidStepPromptTitle : copy.androidStepMenuTitle} body={manualAndroid ? copy.androidStepPromptBody : copy.androidStepMenuBody}>
            {manualAndroid ? <AndroidPromptVisual copy={copy} locale={locale} /> : <AndroidMenuVisual copy={copy} />}
          </GuideCard>
        </ol>
      </div>
    </section>
  );
}
