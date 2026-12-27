import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import type { WorkflowStep } from "@/lib/workflows/schema";

/** What happens, in order. */
export function WorkflowSteps({ steps }: { steps: readonly WorkflowStep[] }) {
  if (steps.length === 0) return null;
  return (
    <ol className="flex flex-col gap-4 text-sm">
      {steps.map((step, index) => (
        <li key={index} className="flex min-w-0 gap-3">
          <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-control text-xs font-semibold text-muted-foreground tabular-nums">
            {index + 1}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 pt-0.5">
            <span className="font-medium [overflow-wrap:anywhere]">{step.title}</span>
            {step.detail ? <span className="leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{step.detail}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** One fact per line, its name on the left; a fact without a value is left out. */
export function WorkflowFacts({ facts }: { facts: ReadonlyArray<{ label: string; value: ReactNode } | null> }) {
  return (
    <dl className="flex flex-col gap-2.5 text-sm">
      {facts.map((fact) => (fact?.value ? (
        <div key={fact.label} className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,5fr)] gap-3 app-mobile:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]">
          <dt className="text-muted-foreground">{fact.label}</dt>
          <dd className="min-w-0 [overflow-wrap:anywhere]">{fact.value}</dd>
        </div>
      ) : null))}
    </dl>
  );
}

/**
 * Everything the agent will be told, as written: rendered, the Markdown would
 * hide its comments and where its links lead. `full`: on a page, which scrolls.
 */
export function WorkflowInstructions({ instructions, full = false }: { instructions: string; full?: boolean }) {
  const t = useTranslations("Workflows");
  const box = "rounded-xl bg-control p-4 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]";
  const Heading = full ? "h2" : "h3";
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <Heading className="text-sm font-medium">{t("instructions")}</Heading>
      {full ? <div className={box}>{instructions}</div> : (
        <div tabIndex={0} role="region" aria-label={t("instructions")}
          className={`${box} max-h-80 overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
          {instructions}
        </div>
      )}
    </section>
  );
}
