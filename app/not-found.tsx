import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { DeferredMarketingFooter, DeferredMarketingNav } from "@/components/marketing/deferred-chrome";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { NumoFace } from "@/components/numo-face";
import { appPageMetadata } from "@/lib/app-metadata";
import { localizedHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

/**
 * The real 404 page (MIN-88).
 *
 * minddy had none, and didn't need one: the proxy protected
 * “anything but a whitelist”, so `/blog`, `/docs` or a typo
 * went back to `307 → /login?redirect=…`. A redirect is not a
 * absence: it tells the crawler “this page exists, elsewhere”, and the space
 * non-existent URLs being infinite, the “Page with redirection” report of
 * Search Console was too. The proxy now protects a blacklist —
 * what is not there arrives here, with a real 404 status.
 *
 * Marketing chrome rather than a bare screen: we have come across this page since
 * the outside, and a nav is what catches up with the visitor.
 *
 * It opens like the landing (`components/marketing/hero.tsx`): a band of color
 * behind the navigation, one window tall, that fades into the footer. Numo
 * stands in for the zero and looks around for the page (`numo-search` in
 * globals.css). `NumoFace` is plain SVG: this file is loaded on every route,
 * so it must not bring in an animation library.
 */
export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await appPageMetadata("notFound")),
    robots: { index: false, follow: true },
  };
}

export default async function NotFound() {
  const [t, locale] = await Promise.all([getTranslations("Common"), getLocale()]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <DeferredMarketingNav />
      <main
        className={cn(
          "relative -mt-[76px] flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 pt-[100px] pb-[150px] text-center",
          BAND_TONES.butter,
        )}
      >
        <p className="flex items-center justify-center text-[clamp(5rem,min(38vw,34svh),20rem)] leading-none font-medium tracking-[-0.05em] text-foreground">
          <span className="sr-only">404</span>
          <span aria-hidden>4</span>
          <NumoFace mouth="flat" className="numo-search -mr-[0.023em] ml-[0.04em] h-[0.71em] w-[0.874em]" />
          <span aria-hidden>4</span>
        </p>
        <h1 className="mt-2 max-w-[11em] text-[clamp(2.75rem,5vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.055em] text-balance text-foreground md:max-w-none">
          {t("notFoundTitle")}
        </h1>
        <p className="mt-4 text-[17px] leading-normal text-pretty md:mt-5 md:text-[21px]">{t("notFoundBody")}</p>
        <Link
          href={localizedHref("/", locale as Locale)}
          className="relative z-10 mt-7 flex h-[54px] items-center justify-center rounded-full bg-foreground px-6 text-[17px] font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:mt-9"
        >
          {t("notFoundCta")}
        </Link>
        {/* As on the landing, the band has no lower edge. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px] bg-linear-to-t from-background from-10% to-transparent" />
      </main>
      <DeferredMarketingFooter />
    </div>
  );
}
