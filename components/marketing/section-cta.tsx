import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { GitPullRequestIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { SMART_FILL_ICON } from "@/components/feature-icons";
import { EffortIndicator, PriorityIndicator, StatusIndicator } from "@/components/issue-indicators";
import { NumoFace } from "@/components/numo-face";
import { Dot } from "@/components/ui/color-dot";
import { demoPortraitSource } from "@/lib/avatar-source";
import { UserAvatar } from "@/components/user-avatar";
import { DEFAULT_CATEGORIES } from "@/lib/default-categories";
import { signupHref } from "@/lib/env";
import { cn } from "@/lib/utils";
import { BAND_TONES, type BandTone } from "./card-tones";
import { TrackedCta } from "./tracked-cta";

const TITLE_ID = "cta-title";
const DESIGN_COLOR = DEFAULT_CATEGORIES.find(({ key }) => key === "design")?.color;

/** One cell of the mosaic. Its content stays centered, and is cut by the outer edge when the cell is narrow. */
function Cell({ tone, className, children }: { tone: BandTone; className?: string; children: ReactNode }) {
  return <div className={cn("flex items-center justify-center overflow-hidden", BAND_TONES[tone], className)}>{children}</div>;
}

/** A column of cells beside the call: it runs off the window on its outer side. */
function SideColumn({ side, children }: { side: "left" | "right"; children: ReactNode }) {
  return (
    <div
      aria-hidden
      className={cn(
        "hidden min-w-0 flex-col gap-4 select-none lg:flex",
        side === "left" ? "*:justify-end *:rounded-r-[36px]" : "*:justify-start *:rounded-l-[36px]",
      )}
    >
      {children}
    </div>
  );
}

/** Keeps a side cell's drawing whole on its inner edge, centered once there is room. */
const DRAWING = "flex w-full min-w-[284px] shrink-0 items-center justify-center";

/**
 * How the public pages end (MIN-73, redrawn in MIN-1246): one sentence, one
 * button, and around them what minddy does with an issue.
 *
 * The cells are decoration: real app elements, hidden from assistive tech.
 */
export async function SectionCta() {
  const [t, tAgent, tCategories] = await Promise.all([
    getTranslations("Landing"),
    getTranslations("Agent"),
    getTranslations("Categories"),
  ]);

  const numo = <NumoFace className="h-14 w-[70px] text-[#111111] lg:h-[122px] lg:w-[150px] dark:text-[#f1e1ce]" />;
  const smartFill = <HugeiconsIcon icon={SMART_FILL_ICON} className="size-[54px] lg:size-[116px]" strokeWidth={1.4} />;
  const pullRequest = (state?: string) => (
    <span className="flex h-[42px] items-center gap-2.5 rounded-full bg-background px-5 text-base font-medium text-foreground lg:h-[52px] lg:gap-3 lg:px-6 lg:text-[19px]">
      <HugeiconsIcon icon={GitPullRequestIcon} className="size-[18px] text-[#00853f] lg:size-5 dark:text-[#4cc282]" />
      #128
      {state && <span className="text-[#00853f] dark:text-[#4cc282]">{state}</span>}
    </span>
  );
  const team = (
    <span className="flex">
      {(["camille", "noah", "tom", "alice"] as const).map((name) => (
        <UserAvatar key={name} seed={demoPortraitSource(name)} alt="" className="-ml-3 size-[46px] ring-3 ring-[#fbe3b0] first:ml-0 lg:-ml-[22px] lg:size-[76px] lg:ring-5 dark:ring-[#302e22]" />
      ))}
    </span>
  );
  const done = (label: string) => (
    <span className="flex items-center gap-2.5 text-lg font-medium lg:gap-3.5 lg:text-[21px]">
      <HugeiconsIcon icon={Tick02Icon} className="size-5 text-[#00853f] lg:size-[26px] dark:text-[#4cc282]" />
      {label}
    </span>
  );

  return (
    <section aria-labelledby={TITLE_ID} className="overflow-hidden pt-12 lg:pt-20">
      <div aria-hidden className="mb-3 flex gap-3 select-none *:h-32 lg:hidden">
        <Cell tone="peach" className="flex-110 rounded-r-[28px]">{numo}</Cell>
        <Cell tone="sage" className="flex-146 rounded-[28px]">{pullRequest()}</Cell>
        <Cell tone="brand" className="flex-110 rounded-l-[28px]">{smartFill}</Cell>
      </div>

      <div className="lg:grid lg:min-h-[640px] lg:grid-cols-[minmax(140px,1fr)_minmax(0,840px)_minmax(140px,1fr)] lg:gap-4">
        <SideColumn side="left">
          <Cell tone="butter" className="flex-240">
            <div className={DRAWING}>
              {/* The board's card (components/issue-card-face.tsx), without its catalog. */}
              <div className="flex w-[236px] flex-col gap-2 rounded-2xl bg-background px-[18px] py-3 text-foreground">
                <div className="flex h-6 items-center justify-between">
                  <span className="font-mono text-[0.6875rem] text-muted-foreground">AUR-51</span>
                  <UserAvatar seed={demoPortraitSource("alice")} alt="" className="-mr-1.5 size-6" />
                </div>
                <span className="-mt-1 text-sm leading-snug font-semibold">{t("heroFlow_still_export")}</span>
                <div className="flex items-center justify-between pt-0.5 pb-1">
                  <StatusIndicator status="todo" />
                  <PriorityIndicator priority="medium" />
                  <EffortIndicator effort="s" />
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Dot color={DESIGN_COLOR} className="size-2" />
                    {tCategories("defaults.design")}
                  </span>
                </div>
              </div>
            </div>
          </Cell>
          <Cell tone="peach" className="flex-300"><div className={DRAWING}>{numo}</div></Cell>
          <Cell tone="sky" className="flex-188">
            <div className={DRAWING}>
              <span className="flex flex-col gap-3.5">{done(t("ctaIssueCreated"))}{done(t("ctaAgentStarted"))}</span>
            </div>
          </Cell>
        </SideColumn>

        <div className={cn("mx-3 flex flex-col items-center rounded-[28px] px-4 py-16 text-center lg:mx-0 lg:justify-center lg:rounded-[36px] lg:px-[60px] lg:py-16", BAND_TONES.lavender)}>
          <h2
            id={TITLE_ID}
            className="mb-8 max-w-[10em] text-[clamp(2.5rem,5.83vw,5.25rem)] leading-[1.04] font-medium tracking-[-0.05em] text-balance text-foreground lg:mb-12 lg:leading-none"
          >
            {t("ctaTitle")}
          </h2>
          <TrackedCta
            location="cta_section"
            href={signupHref()}
            className="flex h-[54px] items-center rounded-full bg-foreground px-8 text-[17px] font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:h-[60px] lg:px-10 lg:text-lg"
          >
            {t("heroCtaPrimary")}
          </TrackedCta>
        </div>

        <SideColumn side="right">
          <Cell tone="sage" className="flex-188"><div className={DRAWING}>{pullRequest(tAgent("prStateOpen"))}</div></Cell>
          <Cell tone="brand" className="flex-300"><div className={DRAWING}>{smartFill}</div></Cell>
          <Cell tone="butter" className="flex-240"><div className={DRAWING}>{team}</div></Cell>
        </SideColumn>
      </div>

      <div aria-hidden className="mt-3 flex gap-3 select-none *:h-32 lg:hidden">
        <Cell tone="butter" className="flex-172 rounded-r-[28px]">{team}</Cell>
        <Cell tone="sky" className="flex-206 rounded-l-[28px]">{done(t("ctaIssueCreated"))}</Cell>
      </div>
    </section>
  );
}
