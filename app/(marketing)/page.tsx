import type { ReactNode } from "react";
import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import { getLocale } from "next-intl/server";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { Hero } from "@/components/marketing/hero";
import { SectionSteps } from "@/components/marketing/section-steps";
import { SectionPricingTeaser } from "@/components/marketing/section-pricing-teaser";
import { SectionMaker } from "@/components/marketing/section-maker";
import { SectionNumo } from "@/components/marketing/section-numo";
import { SectionProject } from "@/components/marketing/section-project";
import { SectionSource } from "@/components/marketing/section-source";
import { SectionUpkeep } from "@/components/marketing/section-upkeep";
import { SectionFaq } from "@/components/marketing/section-faq";
import { SectionCta } from "@/components/marketing/section-cta";
import { StructuredData } from "@/components/marketing/structured-data";
import { LandingViewed } from "@/components/marketing/landing-viewed";
import { FigureScope } from "@/components/marketing/figure-scope";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "home", locale: (await getLocale()) as Locale });
}

/**
 * The bounce "already logged in → /home" has moved to `proxy.ts` (MIN-88).
 * Here, it cost one `auth.getUser()`: a NETWORK round trip to GoTrue
 * before the first byte of the landing, and a page that the CDN could not
 * cache (measured in prod: `cache-control: private, no-store`,
 * `x-vercel-cache: MISS` on each call). Middleware does the same thing by
 * reading the session from the cookies, and it executes BEFORE the cache: the
 * connected are redirected, others receive the cached page. This
 * reading does not constitute authorization; the handlers then check
 * the JWTs before accessing the data.
 */
export default async function LandingPage() {
  return (
    <>
      <StructuredData />
      <LandingViewed />
      {/* The board's cards are the app's own client components: they need the scope. */}
      <FigureScope>
        <Hero />
        <SectionUpkeep />
        <SectionSteps />
      </FigureScope>
      <Deferred size={SIZE.project}><SectionProject /></Deferred>
      <Deferred size={SIZE.ai}><SectionNumo /></Deferred>
      <Deferred size={SIZE.pricing}><SectionPricingTeaser /></Deferred>
      <Deferred size={SIZE.maker}><SectionMaker /></Deferred>
      <SectionSource />
      <Deferred size={SIZE.faq}><SectionFaq /></Deferred>
      <Deferred size={SIZE.cta}><SectionCta /></Deferred>
    </>
  );
}

/**
 * Each section's height estimate, phone then wide screens, measured on the
 * rendered landing (390 and 1440 px wide). The browser reserves it while the section is far from the
 * viewport, then remembers the real height (`auto`) once it has been laid
 * out; a close estimate keeps the scrollbar and `#anchor` jumps steady.
 * Tailwind reads class names literally, so they are written out in full.
 */
const SIZE = {
  ai: "[contain-intrinsic-size:auto_none_auto_2134px] lg:[contain-intrinsic-size:auto_none_auto_1000px]",
  project: "[contain-intrinsic-size:auto_none_auto_2683px] lg:[contain-intrinsic-size:auto_none_auto_2765px]",
  pricing: "[contain-intrinsic-size:auto_none_auto_1730px] lg:[contain-intrinsic-size:auto_none_auto_1111px]",
  maker: "[contain-intrinsic-size:auto_none_auto_809px] lg:[contain-intrinsic-size:auto_none_auto_728px]",
  faq: "[contain-intrinsic-size:auto_none_auto_919px] lg:[contain-intrinsic-size:auto_none_auto_782px]",
  cta: "[contain-intrinsic-size:auto_none_auto_625px] lg:[contain-intrinsic-size:auto_none_auto_720px]",
} as const;

/**
 * A landing section below the hero, rendered only as it nears the viewport
 * (`content-visibility: auto`): the figures are real app components, and
 * laying them out up front delays the first interaction. The content stays
 * in the HTML, so find-in-page, `#anchor` links and focus still reach it; the
 * hero is never wrapped, being what the first paint shows.
 */
function Deferred({ size, children }: { size: string; children: ReactNode }) {
  return <div className={cn("[content-visibility:auto]", size)}>{children}</div>;
}
