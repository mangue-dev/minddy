"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { ArrowUpRight01Icon, Download01Icon as ArrowDownToLine } from "@hugeicons/core-free-icons";
import { useEffect, useState, type ReactNode } from "react";
import { resolveInstallPlatform, WINDOWS_STORE_DEEP_LINK, type InstallPlatform } from "@/lib/desktop/install-prompt";
import type { Locale } from "@/i18n/config";
import { AppStoreBadge } from "./app-store-badge";
import { showMobileInstallGuide } from "@/lib/mobile-install-guide";
import { TrackedDownloadLink } from "./tracked-download-link";
import { usePwaInstall } from "./use-pwa-install";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CARD_TONES } from "./card-tones";
import { MetaList } from "@/components/ui/meta-list";
import { PlatformLogo } from "@/components/platform-logo";

type SupportedInstallPlatform = Exclude<InstallPlatform, "unsupported">;
type Arch = "arm64" | "x64";
type NavigatorWithUserAgentData = Navigator & { userAgentData?: { platform?: string } };

export interface DownloadPlatformCardsProps {
  copy: {
    download: string;
    guide: string;
    architecture: string;
    macBody: string;
    windowsBody: string;
    windowsUpdates: string;
    linuxBody: string;
    iosBody: string;
    iosRequirement: string;
    appStoreBadge: string;
    androidBody: string;
    iosTitle: string;
    androidInstall: string;
  };
  /** The facts under each button: the version, then the download size. */
  macRelease: Record<Arch, string[]>;
  linuxRelease: Record<Arch, string[]>;
  mobileGuideHref: string;
  locale: Locale;
}

const ACTION = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-foreground px-4 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";
const TEXT_LINK = "inline-flex min-h-10 items-center gap-2 text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";

function PlatformCard({ platform, title, body, tone, children, featured }: {
  platform: SupportedInstallPlatform;
  title: string;
  body: string;
  tone: string;
  children: ReactNode;
  featured: boolean;
}) {
  return (
    // `id`: the landing's platform links land on their card (`/download#ios`).
    <article id={platform} data-platform={platform} data-featured={featured || undefined}
      className={`min-w-0 scroll-mt-24 rounded-2xl p-6 sm:p-8 ${featured ? "flex min-h-[420px] flex-col gap-8 md:col-span-2 md:min-h-[380px] md:flex-row md:items-center md:justify-between md:p-10" : "flex min-h-[340px] flex-col"} ${tone}`}>
      <div className={featured ? "min-w-0 md:max-w-lg" : ""}>
        <span className={`mb-7 block shrink-0 ${featured ? "size-16" : "size-10"}`}><PlatformLogo platform={platform} /></span>
        <h2 className={`font-medium tracking-[-0.035em] ${featured ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>{title}</h2>
        <p className={`mt-3 max-w-sm leading-relaxed opacity-80 ${featured ? "text-base" : "text-sm"}`}>{body}</p>
      </div>
      <div className={featured ? "mt-auto w-full md:my-auto md:max-w-sm md:shrink-0" : "mt-auto pt-8"}>{children}</div>
    </article>
  );
}

function Architecture({ platform, label, value, onChange }: {
  platform: "macos" | "linux";
  label: string;
  value: Arch;
  onChange: (value: Arch) => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="opacity-80">{label}</span>
      <Select value={value} onValueChange={value => onChange(value as Arch)}>
        <SelectTrigger aria-label={`${label} — ${platform === "macos" ? "macOS" : "Linux"}`}
          className="min-h-10 w-auto min-w-28 border-current/20 bg-white/30 text-inherit dark:bg-black/15">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="arm64">{platform === "macos" ? "Apple silicon" : "ARM64"}</SelectItem>
          <SelectItem value="x64">{platform === "macos" ? "Intel" : "x64"}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

/** Every platform stays visible; choosing an architecture only changes its package links. */
export function DownloadPlatformCards({ copy, macRelease, linuxRelease, mobileGuideHref, locale }: DownloadPlatformCardsProps) {
  const [macArch, setMacArch] = useState<Arch>("arm64");
  const [linuxArch, setLinuxArch] = useState<Arch>("x64");
  const [platform, setPlatform] = useState<InstallPlatform>("unsupported");
  const { canPrompt, promptInstall } = usePwaInstall();
  useEffect(() => {
    setPlatform(resolveInstallPlatform({
      uaDataPlatform: (navigator as NavigatorWithUserAgentData).userAgentData?.platform,
      platform: navigator.platform,
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
    }));
  }, []);

  const cards = [
    { platform: "macos", title: "macOS", body: copy.macBody, tone: CARD_TONES.sky },
    { platform: "windows", title: "Windows", body: copy.windowsBody, tone: CARD_TONES.lavender },
    { platform: "linux", title: "Linux", body: copy.linuxBody, tone: CARD_TONES.sage },
    { platform: "ios", title: copy.iosTitle, body: copy.iosBody, tone: CARD_TONES.rose },
    { platform: "android", title: "Android", body: copy.androidBody, tone: CARD_TONES.peach },
  ] as const;
  const ordered = [...cards.filter(card => card.platform === platform), ...cards.filter(card => card.platform !== platform)];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {ordered.map(card => (
        <PlatformCard key={card.platform} {...card} featured={card.platform === platform}>
          {card.platform === "macos" ? <>
          <Architecture platform="macos" label={copy.architecture} value={macArch} onChange={setMacArch} />
          <TrackedDownloadLink platform="macos" format="dmg" arch={macArch}
            href={macArch === "arm64" ? "/api/desktop/download" : "/api/desktop/download?arch=x64"} className={`${ACTION} w-full`}>
            <AppIcon icon={ArrowDownToLine} className="size-4" aria-hidden />{copy.download} <span className="opacity-60">.dmg</span>
          </TrackedDownloadLink>
          <MetaList className="mt-3 flex text-xs opacity-70" items={macRelease[macArch]} />
          </> : card.platform === "windows" ? <>
          <a href={WINDOWS_STORE_DEEP_LINK} className={`${ACTION} w-full`}>Microsoft Store<HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" aria-hidden /></a>
          <p className="mt-3 text-xs opacity-70">{copy.windowsUpdates}</p>
          </> : card.platform === "linux" ? <>
          <Architecture platform="linux" label={copy.architecture} value={linuxArch} onChange={setLinuxArch} />
          <TrackedDownloadLink platform="linux" format="AppImage" arch={linuxArch}
            href={`/api/desktop/download?platform=linux&format=AppImage&arch=${linuxArch}`} className={`${ACTION} w-full`}>
            <AppIcon icon={ArrowDownToLine} className="size-4" aria-hidden />{copy.download} <span className="opacity-60">AppImage</span>
          </TrackedDownloadLink>
          <MetaList className="mt-3 flex text-xs opacity-70" items={linuxRelease[linuxArch]} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3">
            <span className="flex gap-3">
              {(["deb", "rpm"] as const).map(format => (
                <TrackedDownloadLink key={format} platform="linux" format={format} arch={linuxArch}
                  href={`/api/desktop/download?platform=linux&format=${format}&arch=${linuxArch}`} aria-label={`${copy.download} .${format} (${linuxArch})`} className={TEXT_LINK}>.{format}</TrackedDownloadLink>
              ))}
            </span>
          </div>
          </> : card.platform === "ios" ? <>
          <AppStoreBadge locale={locale} alt={copy.appStoreBadge} />
          <p className="mt-3 text-xs opacity-70">{copy.iosRequirement}</p>
          </> : platform === "android" && canPrompt ? (
            <button type="button" className={ACTION} onClick={() => void promptInstall()}>{copy.androidInstall}<AppIcon icon={ArrowDownToLine} className="size-4" aria-hidden /></button>
          ) : (
            <a href={mobileGuideHref} className={TEXT_LINK} onClick={event => { event.preventDefault(); showMobileInstallGuide(); }}>
              {copy.guide}<HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" aria-hidden />
            </a>
          )}
        </PlatformCard>
      ))}
    </div>
  );
}
