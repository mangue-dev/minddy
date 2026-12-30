"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { ChangelogFigure, hasChangelogFigure } from "@/components/changelog/figures";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useAuth } from "@/lib/auth-context";
import type { ChangelogIllustration, ChangelogPageContent } from "@/lib/changelog-types";
import { useAnalytics } from "@/lib/use-analytics";
import { useLiveNow } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";
import {
  WHATS_NEW_DISMISSED_META_KEY,
  dismissedWhatsNew,
  whatsNewAnnouncement,
  type WhatsNewAnnouncement,
} from "@/lib/whats-new-announcement";

const WhatsNewDialog = dynamic(
  () => import("@/components/whats-new-dialog").then((m) => m.WhatsNewDialog),
  { ssr: false },
);

const drawable = (illustration: ChangelogIllustration): boolean =>
  illustration.kind === "image" || (illustration.kind === "code" && hasChangelogFigure(illustration.name));

export interface WhatsNewState {
  announcement: WhatsNewAnnouncement | null;
  loading: boolean;
  /** Closes the band for this version, on the whole account. */
  dismiss: () => void;
}

/** The release to announce to this account, if any. */
export function useWhatsNew(): WhatsNewState {
  const locale = useLocale();
  const { user, updateUserMetadata } = useAuth();
  const now = useLiveNow().getTime();
  // Gone at once, without waiting for the account to be written.
  const [closed, setClosed] = useState<string | null>(null);
  const { data, isPending } = useQuery({
    queryKey: ["whats-new", locale],
    queryFn: async (): Promise<ChangelogPageContent> => {
      const response = await fetch(`/api/changelog?${new URLSearchParams({ locale })}`);
      if (!response.ok) throw new Error("Changelog request failed");
      return response.json();
    },
    enabled: !!user,
    staleTime: 60 * 60_000,
    retry: false,
  });
  const stored = user?.user_metadata?.[WHATS_NEW_DISMISSED_META_KEY];
  const announcement = user && data
    ? whatsNewAnnouncement({ releases: data.releases, dismissed: stored, now, drawable }) : null;
  return {
    announcement: announcement?.version === closed ? null : announcement,
    loading: !!user && isPending,
    dismiss: () => {
      if (!announcement) return;
      setClosed(announcement.version);
      // A failed write brings the band back on the next load, never under the reader's eyes.
      void updateUserMetadata(dismissedWhatsNew(stored, announcement.version)).catch(() => {});
    },
  };
}

/**
 * A pastel band about the latest release, set apart from the reader's own
 * work by its colour. The same lavender for every release: only the title and
 * the illustrations change, which are the changelog's own figures. Opening the
 * changelog from it closes it, as its cross does.
 */
export function WhatsNewBand({ state }: { state: WhatsNewState }) {
  const t = useTranslations("Home");
  const { track } = useAnalytics();
  const { announcement, dismiss } = state;
  const [open, setOpen] = useState(false);
  // Mounted on first opening, then kept: the band itself is gone by then.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  return (
    <>
      {announcement && (
        <section
          aria-label={t("whatsNewVersion", { version: announcement.label })}
          data-testid="home-whats-new"
          className={cn(
            "relative h-74 shrink-0 overflow-hidden rounded-2xl p-4.5 @2xl/home:flex @2xl/home:h-39 @2xl/home:flex-col @2xl/home:justify-center @2xl/home:py-0 @2xl/home:pl-6",
            BAND_TONES.lavender,
          )}
        >
          <Windows illustrations={announcement.illustrations} />
          <div className={cn(
            "relative flex flex-col items-start gap-1 pr-8 @2xl/home:pr-0",
            announcement.illustrations.length === 1 ? "@2xl/home:w-[calc(100%-24rem)]" : "@2xl/home:w-[calc(100%-26rem)]",
            announcement.illustrations.length > 2 && "@3xl/home:w-[calc(100%-33rem)]",
          )}>
            <p className="text-xs font-medium">{t("whatsNewVersion", { version: announcement.label })}</p>
            <h2 className="text-base leading-[1.3] font-semibold text-balance">{announcement.title}</h2>
            <Button
              size="sm"
              className={cn("mt-2 hover:brightness-95 active:brightness-95", BAND_TONES.brand, "hover:bg-[#7059c4] active:bg-[#7059c4]")}
              onClick={() => {
                track("whats_new_band_opened", { version: announcement.version });
                setOpen(true);
                dismiss();
              }}
            >
              {t("whatsNewOpen")}
            </Button>
          </div>
          <AppTooltip label={t("whatsNewDismiss")}>
            <IconButton
              size="sm"
              aria-label={t("whatsNewDismiss")}
              className="absolute top-2.5 right-2.5 bg-transparent text-inherit hover:bg-black/8 hover:text-inherit active:bg-black/8 dark:hover:bg-white/10 dark:active:bg-white/10"
              onClick={() => {
                track("whats_new_band_dismissed", { version: announcement.version });
                dismiss();
              }}
            >
              <HugeiconsIcon icon={Cancel01Icon} />
            </IconButton>
          </AppTooltip>
        </section>
      )}
      {(mounted || open) && <WhatsNewDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}

/** The width the changelog's figures are drawn for. */
const FIGURE_WIDTH = 341;

/**
 * Where each window sits, from front to back, by how many there are: its
 * distance to the right edge, its top and its width, on a phone then beside
 * the text. Spelled out in full: Tailwind never generates an assembled class.
 */
const PLACES: Record<1 | 2 | 3, string[]> = {
  1: ["right-[35px] top-[146px] [--w:300] @2xl/home:right-[58px] @2xl/home:top-6"],
  2: [
    "right-6 top-[146px] [--w:208] @2xl/home:right-[58px] @2xl/home:top-6 @2xl/home:[--w:220]",
    "right-[180px] top-[160px] [--w:208] @2xl/home:right-[236px] @2xl/home:top-[38px] @2xl/home:[--w:220]",
  ],
  3: [
    "right-6 top-[146px] [--w:170] @2xl/home:right-[58px] @2xl/home:top-6 @2xl/home:[--w:186]",
    "right-[124px] top-[158px] [--w:170] @2xl/home:right-[180px] @2xl/home:top-[34px] @2xl/home:[--w:186]",
    "right-[228px] top-[170px] [--w:170] @2xl/home:hidden @3xl/home:right-[302px] @3xl/home:top-11 @3xl/home:block @3xl/home:[--w:186]",
  ],
};

/** The back window dissolves into the band. */
const FADE = "[mask-image:linear-gradient(to_right,transparent_24%,black_65%)] @2xl/home:[mask-image:linear-gradient(to_right,transparent_5%,black_65%)]";

/** The release's figures as overlapping windows, cut by the band's edge. Decoration. */
function Windows({ illustrations }: { illustrations: ChangelogIllustration[] }) {
  const places = PLACES[Math.min(illustrations.length, 3) as 1 | 2 | 3];
  return (
    <div aria-hidden inert className="pointer-events-none absolute inset-0 select-none">
      {illustrations.map((illustration, index) => (
        <div
          key={illustration.kind === "image" ? illustration.url : illustration.name}
          style={{ zIndex: illustrations.length - index }}
          className={cn(
            "absolute bottom-0 w-[calc(var(--w)*1px)]",
            places[index],
            illustrations.length > 1 && index === illustrations.length - 1 && FADE,
          )}
        >
          {/* A drop shadow, not a box shadow: some figures are two separate blocks. */}
          <div
            style={{ width: FIGURE_WIDTH, height: FIGURE_WIDTH }}
            className="@container/panel origin-top-left scale-[calc(var(--w)/341)] text-foreground drop-shadow-[0_5px_12px_rgb(76_63_112/0.2)] dark:drop-shadow-[0_5px_12px_rgb(0_0_0/0.4)]"
          >
            {illustration.kind === "image"
              // eslint-disable-next-line @next/next/no-img-element -- release art lives on external hosts the image optimizer does not know
              ? <img src={illustration.url} alt="" className="size-full rounded-t-3xl object-cover object-top" />
              : <ChangelogFigure name={illustration.name} />}
          </div>
        </div>
      ))}
    </div>
  );
}
