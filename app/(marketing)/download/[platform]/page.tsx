import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { AndroidInstallSteps } from "@/components/marketing/android-install-steps";
import { AppStoreBadge } from "@/components/marketing/app-store-badge";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { PhoneConversation, PhoneNumo } from "@/components/marketing/figures/phone-apps";
import { QUIET_PILL, SECTION_TITLE, TEXT, WIDE } from "@/components/marketing/landing-layout";
import { PageHeader } from "@/components/marketing/page-header";
import { DownloadPlatformStructuredData } from "@/components/marketing/structured-data";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { publicPageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return [{ platform: "mobile-pwa" }];
}

export async function generateMetadata({ params }: { params: Promise<{ platform: string }> }): Promise<Metadata> {
  if ((await params).platform !== "mobile-pwa") return {};
  return publicPageMetadata({ routeKey: "downloadMobile", locale: (await getLocale()) as Locale });
}

export default async function DownloadPlatformPage({ params }: { params: Promise<{ platform: string }> }) {
  if ((await params).platform !== "mobile-pwa") notFound();
  const locale = (await getLocale()) as Locale;
  const [t, td, tl] = await Promise.all([getTranslations("DownloadMobile"), getTranslations("Download"), getTranslations("Landing")]);

  return (
    <>
      <DownloadPlatformStructuredData routeKey="downloadMobile" />
      <section className={cn(TEXT, "pt-24 lg:pt-32")}>
        <PageHeader back={{ href: publicPathForLocale(routeByKey("download"), locale), label: t("allDownloads") }} title={t("heroTitle")} description={t("heroSubtitle")} />
      </section>

      <section id="ios-install" aria-labelledby="ios-title" className={cn(WIDE, "scroll-mt-20 pt-12 lg:pt-16")}>
        <div className={cn("relative overflow-hidden rounded-[28px] lg:h-[600px] lg:rounded-[40px]", BAND_TONES.peach)}>
          <div className="flex flex-col items-start px-6 pt-8 lg:h-full lg:px-[60px] lg:pt-[60px] lg:pb-[68px]">
            <h2 id="ios-title" className="text-[2.5rem] leading-[1.06] font-medium tracking-[-0.05em] text-foreground lg:text-[52px]">{td("iosGuideEyebrow")}</h2>
            <p className="mt-4 max-w-[19em] text-lg leading-normal text-pretty lg:text-xl">{t("iosBody")}</p>
            <AppStoreBadge locale={locale} alt={td("appStoreBadge")} className="mt-7 lg:mt-auto" />
          </div>
          <div aria-hidden className="relative h-[430px] select-none lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[760px]">
            <PhoneConversation className="absolute top-[190px] left-0 h-[724px] max-lg:hidden" />
            <PhoneNumo className="mx-auto mt-10 h-[724px] max-lg:origin-top max-lg:scale-[0.92] lg:absolute lg:top-[76px] lg:right-[60px] lg:mt-0" />
          </div>
        </div>
      </section>

      <section id="android-install" aria-labelledby="android-title" className="scroll-mt-20 pt-24 lg:pt-40">
        <h2 id="android-title" className={SECTION_TITLE}><span className="block max-w-[8em]">{t("androidTitle")}</span></h2>
        <div className={cn(TEXT, "mt-9 lg:mt-12")}><AndroidInstallSteps /></div>
      </section>

      <section aria-labelledby="self-host-title" className={cn(TEXT, "py-24 lg:py-36")}>
        <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between lg:border-y lg:border-border lg:py-10">
          <div>
            <h2 id="self-host-title" className="text-[26px] leading-tight font-medium tracking-[-0.04em] text-balance lg:text-[28px]">{t("selfHostTitle")}</h2>
            <p className="mt-2 text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{t("selfHostBody")}</p>
          </div>
          <Link href={publicPathForLocale(routeByKey("selfHosting"), locale)} className={cn(QUIET_PILL, "max-lg:w-full")}>{tl("navMenu_selfHosting_title")}</Link>
        </div>
      </section>
    </>
  );
}
