import type { ReactNode } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { BAND_TONES, type BandTone } from "@/components/marketing/card-tones";
import { DownloadHereButton, DownloadPlatforms } from "@/components/marketing/download-platforms";
import { FigureScope } from "@/components/marketing/figure-scope";
import { DockBadge, InstanceChoice, NotificationStack } from "@/components/marketing/figures/desktop-extras";
import { DevicesFigure } from "@/components/marketing/figures/devices";
import { SECTION_TITLE, TEXT, WIDE } from "@/components/marketing/landing-layout";
import { PageHeader } from "@/components/marketing/page-header";
import { PageStructuredData } from "@/components/marketing/structured-data";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { publicPageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "download", locale: (await getLocale()) as Locale });
}

const EXTRAS: { key: "notifications" | "badge" | "instance"; tone: BandTone; figure: ReactNode }[] = [
  { key: "notifications", tone: "sky", figure: <NotificationStack /> },
  { key: "badge", tone: "butter", figure: <DockBadge /> },
  { key: "instance", tone: "peach", figure: <InstanceChoice /> },
];

export default async function DownloadPage() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("Download");
  const mobileGuideHref = publicPathForLocale(routeByKey("downloadMobile"), locale);

  return (
    <>
      <PageStructuredData routeKey="download" breadcrumbName={t("heroTitle")} />
      <section className={cn(TEXT, "grid gap-8 pt-28 lg:grid-cols-3 lg:items-end lg:gap-6 lg:pt-40")}>
        <PageHeader className="lg:col-span-2" title={t("heroTitle")} description={t("heroSubtitle")} />
        <DownloadHereButton mobileGuideHref={mobileGuideHref} />
      </section>

      <div className={cn(WIDE, "pt-12 lg:pt-20")}>
        <div role="img" aria-label={t("figureAlt")} className={cn("overflow-hidden rounded-[28px] lg:rounded-[40px]", BAND_TONES.lavender)}>
          <FigureScope><DevicesFigure /></FigureScope>
        </div>
      </div>

      <div className={cn(TEXT, "pt-20 lg:pt-32")}>
        <DownloadPlatforms
          copy={{
            computer: t("computerTitle"), computerBody: t("computerBody"), mobile: t("mobileTitle"), mobileBody: t("mobileBody"),
            download: t("cardDownload"), inAppUpdates: t("macUpdates"), storeUpdates: t("windowsUpdates"),
            linuxPackages: t("linuxPackages"), choosePackage: t("choosePackage"),
            iosTitle: t("iosGuideEyebrow"), iosRequirement: t("iosRequirement"), appStoreBadge: t("appStoreBadge"),
            androidBody: t("androidWebApp"), androidSteps: t("androidSteps"), androidInstall: t("downloadButtonAndroid"),
          }}
          mobileGuideHref={mobileGuideHref}
          locale={locale}
        />
      </div>

      <section aria-labelledby="download-extras" className="py-24 lg:pt-44 lg:pb-40">
        <h2 id="download-extras" className={SECTION_TITLE}><span className="block max-w-[10em]">{t("extrasTitle")}</span></h2>
        <ul className={cn(TEXT, "mt-9 grid gap-11 md:grid-cols-3 md:gap-6 lg:mt-12")}>
          {EXTRAS.map(({ key, tone, figure }) => (
            <li key={key} className="min-w-0">
              <div aria-hidden className={cn("h-[330px] overflow-hidden rounded-[32px] select-none lg:h-[400px]", BAND_TONES[tone])}>{figure}</div>
              <h3 className="mt-5 text-xl font-medium tracking-[-0.03em] lg:text-[22px]">{t(`extra_${key}_title`)}</h3>
              <p className="mt-1.5 max-w-[24em] text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{t(`extra_${key}_body`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
