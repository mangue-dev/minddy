"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon, ArrowUpRight01Icon, Download01Icon } from "@hugeicons/core-free-icons";
import { PlatformLogo, type PlatformLogoName } from "@/components/platform-logo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Locale } from "@/i18n/config";
import { APP_STORE_URL, WINDOWS_STORE_DEEP_LINK } from "@/lib/desktop/install-prompt";
import { cn } from "@/lib/utils";
import { AppStoreBadge } from "./app-store-badge";
import { PLATFORM_NAMES, useInstallPlatform } from "./platform-download-link";
import { TrackedDownloadLink } from "./tracked-download-link";
import { usePwaInstall } from "./use-pwa-install";

export interface DownloadPlatformsProps {
  copy: {
    computer: string;
    computerBody: string;
    mobile: string;
    mobileBody: string;
    download: string;
    inAppUpdates: string;
    storeUpdates: string;
    linuxPackages: string;
    choosePackage: string;
    iosTitle: string;
    iosRequirement: string;
    appStoreBadge: string;
    androidBody: string;
    androidSteps: string;
    androidInstall: string;
  };
  mobileGuideHref: string;
  locale: Locale;
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const PILL = cn("inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-control px-4 text-[15px] font-medium whitespace-nowrap transition-colors hover:bg-foreground/10 lg:h-10", FOCUS);
const LINUX_ARCHS = ["x64", "arm64"] as const;
const LINUX_FORMATS = ["AppImage", "deb", "rpm"] as const;

function PillIcon({ icon }: { icon: typeof Download01Icon }) {
  return <HugeiconsIcon icon={icon} className="size-4" aria-hidden />;
}

function Group({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <section className="grid gap-5 lg:grid-cols-3 lg:gap-6">
      <div className="lg:pt-6">
        <h2 className="text-[26px] leading-tight font-medium tracking-[-0.04em] lg:text-[28px]">{title}</h2>
        <p className="mt-2 max-w-[18em] text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{body}</p>
      </div>
      <ul className="divide-y divide-border border-y border-border lg:col-span-2">{children}</ul>
    </section>
  );
}

function Row({ platform, title, body, children }: { platform: PlatformLogoName; title: string; body: string; children: ReactNode }) {
  return (
    // The landing's platform links open the page on their row (`/download#ios`).
    <li id={platform} data-platform={platform} className="flex scroll-mt-24 flex-wrap items-center gap-x-4 gap-y-4 py-5 lg:min-h-[92px] lg:flex-nowrap">
      <span className="size-6 shrink-0"><PlatformLogo platform={platform} /></span>
      <div className="min-w-0 flex-1 lg:flex lg:items-baseline lg:gap-4">
        <h3 className="text-xl font-medium tracking-[-0.03em] whitespace-nowrap">{title}</h3>
        <p className="mt-0.5 text-base text-muted-foreground lg:mt-0">{body}</p>
      </div>
      <div className="flex w-full flex-wrap gap-2 pl-10 lg:w-auto lg:justify-end lg:pl-0">{children}</div>
    </li>
  );
}

/** Every platform, always on the page, with its own way to install. */
export function DownloadPlatforms({ copy, mobileGuideHref, locale }: DownloadPlatformsProps) {
  const platform = useInstallPlatform();
  const { canPrompt, promptInstall } = usePwaInstall();
  return (
    <div className="flex flex-col gap-16 lg:gap-24">
      <Group title={copy.computer} body={copy.computerBody}>
        <Row platform="macos" title="macOS" body={copy.inAppUpdates}>
          <TrackedDownloadLink platform="macos" format="dmg" arch="arm64" href="/api/desktop/download" aria-label={`${copy.download}: macOS, Apple silicon`} className={PILL}>
            Apple silicon<PillIcon icon={Download01Icon} />
          </TrackedDownloadLink>
          <TrackedDownloadLink platform="macos" format="dmg" arch="x64" href="/api/desktop/download?arch=x64" aria-label={`${copy.download}: macOS, Intel`} className={PILL}>
            Intel<PillIcon icon={Download01Icon} />
          </TrackedDownloadLink>
        </Row>
        <Row platform="windows" title="Windows" body={copy.storeUpdates}>
          <a href={WINDOWS_STORE_DEEP_LINK} className={PILL}>Microsoft Store<PillIcon icon={ArrowUpRight01Icon} /></a>
        </Row>
        <Row platform="linux" title="Linux" body={copy.linuxPackages}>
          <DropdownMenu>
            <DropdownMenuTrigger className={PILL}>{copy.choosePackage}<PillIcon icon={ArrowDown01Icon} /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {LINUX_ARCHS.map((arch) => (
                <div key={arch}>
                  <DropdownMenuLabel>{arch === "x64" ? "x64" : "ARM64"}</DropdownMenuLabel>
                  {LINUX_FORMATS.map((format) => (
                    <DropdownMenuItem key={format} asChild>
                      <TrackedDownloadLink platform="linux" format={format} arch={arch} href={`/api/desktop/download?platform=linux&format=${format}&arch=${arch}`}>
                        <span className="flex-1">{format === "AppImage" ? format : `.${format}`}</span>
                        <PillIcon icon={Download01Icon} />
                      </TrackedDownloadLink>
                    </DropdownMenuItem>
                  ))}
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </Row>
      </Group>
      <Group title={copy.mobile} body={copy.mobileBody}>
        <Row platform="ios" title={copy.iosTitle} body={copy.iosRequirement}>
          <AppStoreBadge locale={locale} alt={copy.appStoreBadge} />
        </Row>
        <Row platform="android" title="Android" body={copy.androidBody}>
          {platform === "android" && canPrompt && (
            <button type="button" className={PILL} onClick={() => void promptInstall()}>{copy.androidInstall}<PillIcon icon={Download01Icon} /></button>
          )}
          <Link href={`${mobileGuideHref}#android-install`} className={PILL}>{copy.androidSteps}<PillIcon icon={ArrowRight01Icon} /></Link>
        </Row>
      </Group>
    </div>
  );
}

/**
 * The page's main button, for the visitor's own platform. It starts the
 * download where one file is the usual one, and leads to the row otherwise.
 * Before the platform is known it leads to the list.
 */
export function DownloadHereButton({ mobileGuideHref }: { mobileGuideHref: string }) {
  const t = useTranslations("Landing");
  const platform = useInstallPlatform();
  const className = cn("flex h-[54px] w-fit items-center justify-center gap-2.5 rounded-full bg-foreground px-6 text-[17px] font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85", FOCUS);
  if (platform === "unsupported") return <a href="#macos" className={className}>{t("downloadMinddy")}</a>;
  const content = (
    <>
      <span className="size-5" aria-hidden><PlatformLogo platform={platform} /></span>
      {t("downloadFor", { platform: PLATFORM_NAMES[platform] })}
    </>
  );
  if (platform === "macos") return <TrackedDownloadLink platform="macos" format="dmg" arch="arm64" href="/api/desktop/download" className={className}>{content}</TrackedDownloadLink>;
  const href = { windows: WINDOWS_STORE_DEEP_LINK, linux: "#linux", ios: APP_STORE_URL, android: `${mobileGuideHref}#android-install` }[platform];
  return <a href={href} className={className}>{content}</a>;
}
