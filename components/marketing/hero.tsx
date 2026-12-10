import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Github } from "@/components/git/provider-icons";
import { PlatformDownloadLink } from "./platform-download-link";
import { HeroStory } from "./figures/hero-story";
import { MotionPauseButton } from "./figures/motion-pause";
import { MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";

import { localizedHref } from "@/lib/locale-href";
import type { Locale } from "@/i18n/config";

/** Lead with what minddy does for you, then one issue going from a typed problem to a merged pull request. */
export async function Hero() {
  const t = await getTranslations("Landing");
  const locale = await getLocale() as Locale;

  return (
    <section className="relative flex flex-col overflow-hidden px-4 pt-16 pb-10 sm:px-6 sm:pt-20 sm:pb-12">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <h1 className="text-[clamp(2.25rem,4.8vw,4rem)] leading-[1.05] font-medium tracking-[-0.05em] text-balance">
          {t("heroTitle")}
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-pretty text-muted-foreground sm:text-[1.0625rem]">
          {t("heroLede")}
        </p>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg" className="rounded-full shadow-lg shadow-primary/20">
          <PlatformDownloadLink href={localizedHref("/download", locale)} location="hero" />
        </Button>
        <a
          href={MINDDY_REPOSITORY_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-background/80 px-4 text-sm font-medium shadow-sm ring-1 ring-border backdrop-blur transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Github className="size-4" aria-hidden />
          {t("heroCtaSecondary")}
          <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" aria-hidden />
        </a>
      </div>
      <div className="mx-auto mt-10 w-full max-w-2xl sm:mt-14">
        <HeroStory />
        <p className="sr-only">{t("heroFlow_alt")}</p>
      </div>
      {/* The story loops on its own (WCAG 2.2.2). */}
      <MotionPauseButton className="absolute right-4 bottom-4 sm:right-6" />
    </section>
  );
}
