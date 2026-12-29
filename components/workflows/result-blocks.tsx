"use client";

import { useTranslations } from "next-intl";
import {
  Add01Icon, ArrowRight01Icon, ArrowUpRight01Icon, Cancel01Icon, MinusSignIcon, PencilEdit01Icon, Tick02Icon,
} from "@hugeicons/core-free-icons";

import { AppIcon } from "@/components/icon";
import { INLINE_CODE_CLASS } from "@/components/inline-code";
import { Markdown } from "@/components/markdown";
import type {
  ArgumentSign, FindingLevel, FindingState, MeasureTrend, ResultBlock, ResultBlockOf,
} from "@/lib/workflows/result";
import { cn } from "@/lib/utils";

/** One block of a result, drawn by minddy from the agent's words. */
export function ResultBlockView({ block }: { block: ResultBlock }) {
  switch (block.type) {
    case "arguments": return <ArgumentsBlock block={block} />;
    case "findings": return <FindingsBlock block={block} />;
    case "options": return <OptionsBlock block={block} />;
    case "measures": return <MeasuresBlock block={block} />;
    case "text": return <TextBlock block={block} />;
  }
}

/** A row's words, with the `names` agents quote drawn as code; rows hold no other Markdown. */
export function ResultWords({ text }: { text: string }) {
  return text.split(/`([^`\n]+)`/).map((part, index) => (index % 2 === 1
    ? <code key={index} className={INLINE_CODE_CLASS}>{part}</code>
    : part));
}

const SIGNS: Record<ArgumentSign, { icon: AppIcon; tone: string }> = {
  for: { icon: Tick02Icon, tone: "text-muted-foreground" },
  against: { icon: Cancel01Icon, tone: "text-destructive" },
  proposal: { icon: ArrowUpRight01Icon, tone: "text-primary" },
  added: { icon: Add01Icon, tone: "text-success" },
  changed: { icon: PencilEdit01Icon, tone: "text-muted-foreground" },
  removed: { icon: MinusSignIcon, tone: "text-destructive" },
};

function Sign({ sign, className }: { sign: ArgumentSign; className?: string }) {
  const t = useTranslations("Workflows");
  const { icon, tone } = SIGNS[sign];
  return (
    <>
      <AppIcon icon={icon} aria-hidden className={cn("size-4 shrink-0", tone, className)} />
      <span className="sr-only">{t(`argument_${sign}`)}</span>
    </>
  );
}

function ArgumentsBlock({ block }: { block: ResultBlockOf<"arguments"> }) {
  return (
    <ul className="flex flex-col gap-3">
      {block.items.map((item, index) => (
        <li key={index} className="flex min-w-0 gap-3">
          <Sign sign={item.sign} className="mt-0.5" />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <p className={item.detail ? "font-medium" : undefined}><ResultWords text={item.title} /></p>
            {item.detail ? <p className="mt-0.5 text-muted-foreground"><ResultWords text={item.detail} /></p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

const LEVEL_TONES: Record<FindingLevel, string> = {
  high: "text-destructive", medium: "text-warning-strong", low: "text-muted-foreground",
};
const STATE_TONES: Record<FindingState, string> = {
  done: "text-success", todo: "text-warning-strong", undecided: "text-muted-foreground",
};

/** Columns shared by every row where the card is wide enough; one under the other in a narrow one. */
function FindingsBlock({ block }: { block: ResultBlockOf<"findings"> }) {
  return (
    <ul className="flex flex-col gap-4 @xl:grid @xl:grid-cols-[auto_minmax(0,1fr)_auto_auto] @xl:gap-x-5">
      {block.items.map((item, index) => (
        <li key={index} className="flex min-w-0 flex-col gap-0.5 @xl:col-span-full @xl:grid @xl:grid-cols-subgrid @xl:items-baseline @xl:gap-x-5">
          <span className={cn("text-md font-medium", LEVEL_TONES[item.level])}>{item.severity}</span>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <p><ResultWords text={item.title} /></p>
            {item.detail ? <p className="mt-0.5 text-muted-foreground"><ResultWords text={item.detail} /></p> : null}
          </div>
          <span className="text-md text-muted-foreground [overflow-wrap:anywhere] empty:hidden @xl:col-start-3 @xl:max-w-48 @xl:text-right">{item.location}</span>
          {item.status ? (
            <span className={cn("text-md font-medium @xl:col-start-4 @xl:text-right", STATE_TONES[item.status.state])}>{item.status.label}</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function OptionsBlock({ block }: { block: ResultBlockOf<"options"> }) {
  const t = useTranslations("Workflows");
  return (
    <ul className="grid gap-3 @xl:grid-flow-col @xl:auto-cols-fr">
      {block.items.map((item, index) => (
        <li key={index} className={cn(
          "flex min-w-0 flex-col gap-2 rounded-xl bg-background p-3.5 [overflow-wrap:anywhere]",
          item.recommended && "ring-2 ring-primary",
        )}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="font-medium"><ResultWords text={item.title} /></p>
            {item.recommended ? <span className="text-xs font-medium text-primary">{t("recommended")}</span> : null}
          </div>
          {item.summary ? <p className="text-md text-muted-foreground"><ResultWords text={item.summary} /></p> : null}
          <ul className="flex flex-col gap-1.5 text-md empty:hidden">
            {item.pros?.map((pro, rank) => (
              <li key={`pro-${rank}`} className="flex gap-2"><Sign sign="for" className="mt-0.5 size-3.5 text-success" /><span className="min-w-0"><ResultWords text={pro} /></span></li>
            ))}
            {item.cons?.map((con, rank) => (
              <li key={`con-${rank}`} className="flex gap-2"><Sign sign="against" className="mt-0.5 size-3.5" /><span className="min-w-0"><ResultWords text={con} /></span></li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

const TREND_TONES: Record<MeasureTrend, string> = {
  better: "text-success", worse: "text-destructive", same: "text-muted-foreground",
};

function MeasuresBlock({ block }: { block: ResultBlockOf<"measures"> }) {
  const t = useTranslations("Workflows");
  return (
    <ul className="flex flex-col gap-3">
      {block.items.map((item, index) => (
        <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-0.5">
          <span className="min-w-0 [overflow-wrap:anywhere]"><ResultWords text={item.label} /></span>
          <span className="ml-auto flex flex-wrap items-baseline justify-end gap-x-2 tabular-nums">
            {item.before ? (
              <>
                <span className="text-muted-foreground"><span className="sr-only">{t("measureFrom")} </span>{item.before}</span>
                <AppIcon icon={ArrowRight01Icon} aria-hidden className="size-3.5 self-center text-muted-foreground" />
              </>
            ) : null}
            <span className="font-medium">{item.before ? <span className="sr-only">{t("measureTo")} </span> : null}{item.after}</span>
            {item.change ? (
              <span className={cn("min-w-14 text-right text-md font-medium", TREND_TONES[item.trend ?? "same"])}>{item.change}</span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TextBlock({ block }: { block: ResultBlockOf<"text"> }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {block.title ? <p className="font-medium [overflow-wrap:anywhere]">{block.title}</p> : null}
      <Markdown>{block.markdown}</Markdown>
    </div>
  );
}
