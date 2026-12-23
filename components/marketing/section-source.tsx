import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { Github } from "@/components/git/provider-icons";
import { MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";
import { localizedHref } from "@/lib/locale-href";
import { TEXT } from "./landing-layout";

const PILL =
  "flex h-12 items-center justify-center gap-2.5 rounded-full bg-secondary px-5 text-base font-medium whitespace-nowrap transition-colors hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** One line for the two things that keep a team free to leave: the source and the data. */
export async function SectionSource() {
  const [t, tLanding, locale] = await Promise.all([getTranslations("LandingPage"), getTranslations("Landing"), getLocale()]);
  return (
    <section id="open-source" aria-labelledby="source-title" className={`${TEXT} scroll-mt-20 pt-16 lg:pt-18`}>
      <div className="flex flex-col gap-8 border-y border-border py-9 lg:flex-row lg:items-center lg:justify-between lg:py-11">
        <div>
          <h2 id="source-title" className="text-2xl leading-tight font-medium tracking-[-0.03em] text-balance lg:text-[28px]">{t("source_title")}</h2>
          <p className="mt-2 text-base leading-normal font-medium text-pretty text-muted-foreground lg:text-[17px]">{t("source_body")}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:gap-3">
          <a href={MINDDY_REPOSITORY_URL} target="_blank" rel="noreferrer" className={PILL}>
            <Github className="size-[18px]" aria-hidden />
            {t("source_code")}
          </a>
          <Link href={localizedHref("/self-hosting", locale as Locale)} className={PILL}>{tLanding("navMenu_selfHosting_title")}</Link>
        </div>
      </div>
    </section>
  );
}
