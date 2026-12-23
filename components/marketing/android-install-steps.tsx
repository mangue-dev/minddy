import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  Clock01Icon,
  MoreVerticalIcon,
  Search01Icon,
  Settings01Icon,
  SmartPhone01Icon,
  StarIcon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { BAND_TONES, type BandTone } from "./card-tones";
import { AndroidPhone } from "./figures/phone-apps";

/** Chrome's address bar, whose menu button is the first thing to press. */
function ChromeBar({ pressed }: { pressed?: boolean }) {
  return (
    <span className="flex h-11 shrink-0 items-center gap-1 px-2.5 text-[13px]">
      <span className="flex h-8 min-w-0 flex-1 items-center rounded-full bg-control px-3.5">minddy.app</span>
      <span className={cn("flex size-8 items-center justify-center rounded-full", pressed && BAND_TONES.lavender)}>
        <HugeiconsIcon icon={MoreVerticalIcon} className="size-4" />
      </span>
    </span>
  );
}

function OpenFigure() {
  const t = useTranslations("LandingPage");
  const tl = useTranslations("Landing");
  return (
    <AndroidPhone className="h-[330px]">
      <ChromeBar pressed />
      <div className="flex flex-col gap-4 border-t border-border px-5 pt-7">
        <span className="text-2xl leading-[1.12] font-medium tracking-[-0.04em]">{t("heroTitle")}</span>
        <span className="flex h-10 items-center justify-center rounded-full bg-foreground px-4 text-[13px] font-medium text-background">{tl("heroCtaPrimary")}</span>
      </div>
    </AndroidPhone>
  );
}

function MenuFigure() {
  const t = useTranslations("DownloadMobile");
  const rows: { icon: IconSvgElement; label: string; wanted?: boolean }[] = [
    { icon: Add01Icon, label: t("chromeNewTab") },
    { icon: Clock01Icon, label: t("chromeHistory") },
    { icon: StarIcon, label: t("chromeBookmarks") },
    { icon: SmartPhone01Icon, label: t("chromeAddToHome"), wanted: true },
    { icon: Search01Icon, label: t("chromeFind") },
    { icon: Settings01Icon, label: t("chromeSettings") },
  ];
  return (
    <AndroidPhone className="h-[330px]">
      <ChromeBar />
      <div className="mx-1.5 flex flex-1 flex-col gap-0.5 rounded-t-2xl bg-background px-1.5 pt-2 text-[13px] ring-1 ring-border">
        {rows.map(({ icon, label, wanted }) => (
          <span key={label} className={cn("flex min-h-9 items-center gap-3 rounded-lg px-3", wanted && cn(BAND_TONES.lavender, "font-medium"))}>
            <HugeiconsIcon icon={icon} className="size-4 shrink-0" />
            {label}
          </span>
        ))}
      </div>
    </AndroidPhone>
  );
}

function HomeScreenFigure() {
  return (
    <AndroidPhone className="h-[330px]">
      <div className="grid flex-1 grid-cols-4 content-start gap-x-3 gap-y-8 bg-foreground/5 px-5 pt-7">
        {Array.from({ length: 12 }, (_, index) =>
          index === 5 ? (
            <span key="minddy" className="relative">
              <img src="/web-app-manifest-192x192.png" alt="" width={46} height={46} className="w-full" />
              <span className="absolute inset-x-0 top-full mt-1 text-center text-[11px]">minddy</span>
            </span>
          ) : (
            <span key={index} className="aspect-square rounded-xl bg-foreground/8" />
          ),
        )}
      </div>
    </AndroidPhone>
  );
}

const STEPS: { key: "open" | "add" | "signIn"; tone: BandTone; figure: ReactNode }[] = [
  { key: "open", tone: "sage", figure: <OpenFigure /> },
  { key: "add", tone: "lavender", figure: <MenuFigure /> },
  { key: "signIn", tone: "sky", figure: <HomeScreenFigure /> },
];

/**
 * How to put minddy on an Android home screen: on the public guide, and in the
 * app's own install hint, where the steps stay in one column.
 */
export function AndroidInstallSteps({ stacked, className }: { stacked?: boolean; className?: string }) {
  const t = useTranslations("DownloadMobile");
  return (
    <ol className={cn("grid gap-10", !stacked && "md:grid-cols-3 md:gap-6", className)}>
      {STEPS.map(({ key, tone, figure }, index) => (
        <li key={key} className="min-w-0">
          <div aria-hidden className={cn("flex h-[310px] justify-center overflow-hidden rounded-[32px] pt-9 select-none", !stacked && "lg:h-[400px] lg:pt-11 lg:*:origin-top lg:*:scale-[1.1]", BAND_TONES[tone])}>
            {figure}
          </div>
          <h3 className="mt-5 text-xl font-medium tracking-[-0.03em] lg:text-[22px]">{index + 1}. {t(`step_${key}_title`)}</h3>
          <p className="mt-1.5 max-w-[25em] text-base leading-normal text-pretty text-muted-foreground">{t(`step_${key}_body`)}</p>
        </li>
      ))}
    </ol>
  );
}
