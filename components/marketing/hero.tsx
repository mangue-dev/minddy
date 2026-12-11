import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import type { CSSProperties } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Github } from "@/components/git/provider-icons";
import { PlatformDownloadLink } from "./platform-download-link";
import { HeroApp } from "./figures/hero-app";
import { PROJECT_NAV_TABS } from "@/components/project-nav-model";
import { MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";

import { localizedHref } from "@/lib/locale-href";
import type { Locale } from "@/i18n/config";

/**
 * The title and the two calls to action, aligned left on the page's column,
 * then minddy itself, rebuilt from the app's components: Aurora's board, its
 * wiki and Home, one tab each.
 */
export async function Hero() {
  const t = await getTranslations("Landing");
  const tNav = await getTranslations("Nav");
  const tPlan = await getTranslations("Plan");
  const tResources = await getTranslations("Resources");
  const tTimeline = await getTranslations("Timeline");
  const tHome = await getTranslations("Home");
  // The chrome's labels cross as props: these namespaces are not sent to the
  // public pages (lib/landing-figure-messages.ts).
  const NAME_SLOT = "\u0000";
  const appLabels = {
    nav: Object.fromEntries(PROJECT_NAV_TABS.map((tab) => [tab.key, tNav(tab.labelKey)])),
    newIssue: tNav("newIssue"),
    pages: tNav("pages"),
    home: tNav("home"),
    allIssues: tNav("allIssues"),
    codeReview: tNav("pullRequests"),
    newProject: tNav("newProject"),
    // The figure's members live in a client module: the greeting comes in two
    // halves and the figure puts its member's name between them.
    greeting: tHome("greetMorning", { name: NAME_SLOT }).split(NAME_SLOT) as [string, string],
    descriptionTab: tPlan("tabDescription"),
    planTab: tPlan("tabPlan"),
    resources: tResources("sectionTitle"),
    comment: tTimeline("commentPlaceholder"),
  };
  const locale = await getLocale() as Locale;
  const title = t("heroTitle");
  const words = title.split(/\s+/).filter(Boolean);
  // The buttons start as the last word lands (0.06 s per word).
  const wordsDelay = Math.min(words.length, 8) * 0.06;

  return (
    <section className="px-4 pt-20 pb-0 sm:px-6 sm:pt-32 lg:px-10 lg:pt-40">
      {/* The column of the navigation bar, so the window spans the page's width. */}
      <div className="mx-auto w-full max-w-[1440px]">
        {/* The title comes in word by word, then the buttons and the stage
            follow (`hero-word`, `hero-reveal` in globals.css): played on load,
            above the fold, with no observer. The full sentence stays in
            aria-label, the words are hidden from screen readers. */}
        <h1
          aria-label={title}
          className="max-w-2xl text-[clamp(2rem,4vw,3.25rem)] leading-[1.08] font-medium tracking-[-0.04em] text-balance"
        >
          <span aria-hidden="true">
            {words.map((word, i) => (
              <span key={i}>
                {i > 0 ? " " : null}
                <span className="hero-word" style={{ "--hero-i": i } as CSSProperties}>
                  {word}
                </span>
              </span>
            ))}
          </span>
        </h1>
        <div
          className="hero-reveal mt-8 flex flex-wrap items-center gap-3"
          style={{ "--hero-d": wordsDelay } as CSSProperties}
        >
          <Button asChild size="lg" className="rounded-full shadow-lg shadow-primary/20">
            <PlatformDownloadLink href={localizedHref("/download", locale)} location="hero" />
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full">
            <a href={MINDDY_REPOSITORY_URL} target="_blank" rel="noreferrer">
              <Github className="size-4" aria-hidden />
              {t("heroCtaSecondary")}
              <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" aria-hidden />
            </a>
          </Button>
        </div>
        <div
          style={{ "--hero-d": wordsDelay + 0.12 } as CSSProperties}
          className="hero-reveal hero-reveal-media mt-12 sm:mt-16"
        >
          <HeroApp labels={appLabels} />
        </div>
      </div>
    </section>
  );
}
