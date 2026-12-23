import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, LinkSquare01Icon } from "@hugeicons/core-free-icons";
import { getTranslations } from "next-intl/server";
import { NumoFace } from "@/components/numo-face";
import { signupHref } from "@/lib/env";
import type { ImportGuide, ImportGuideId } from "@/lib/import-guides";
import type { ImportField } from "@/lib/import/types";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "./card-tones";
import { CopyButton } from "./copy-button";
import { WIDE } from "./landing-layout";
import { TrackedCta } from "./tracked-cta";

/**
 * Columns each export really has, and the field minddy reads them into. Notion's
 * are those of its own task template, since a database names its own.
 */
const COLUMNS: Partial<Record<ImportGuideId, readonly (readonly [string, ImportField])[]>> = {
  linear: [["Title", "title"], ["Status", "status"], ["Priority", "priority"], ["Labels", "labels"], ["Due Date", "dueDate"]],
  jira: [["Summary", "title"], ["Status", "status"], ["Priority", "priority"], ["Labels", "labels"], ["Due date", "dueDate"]],
  notion: [["Task name", "title"], ["Status", "status"], ["Priority", "priority"], ["Assignee", "assignee"], ["Due date", "dueDate"]],
  github: [["title", "title"], ["description", "description"], ["status", "status"], ["labels", "labels"], ["id", "externalKey"]],
};

/** The import's column table as the app shows it, running off the bottom of the band. */
async function ColumnMapping({ columns }: { columns: readonly (readonly [string, ImportField])[] }) {
  const t = await getTranslations("Settings");
  return (
    <div aria-hidden className="mx-3 h-[330px] overflow-hidden rounded-t-[24px] bg-background px-6 pt-7 text-foreground select-none lg:mx-0 lg:h-full lg:rounded-t-[32px] lg:px-8 lg:pt-7">
      <p className="text-lg font-medium tracking-[-0.02em] lg:text-xl">{t("importMappingTitle")}</p>
      <p className="mt-2 flex items-center gap-2 text-[15px] font-medium text-muted-foreground">
        <NumoFace className="size-[22px] text-foreground" />
        {t("importMappingByNumo")}
      </p>
      <div className="mt-4 divide-y divide-border border-t border-border">
        {columns.map(([column, field]) => (
          <div key={column} className="flex h-[58px] items-center justify-between gap-4 text-[15px] font-medium">
            <span className="truncate text-muted-foreground">{column}</span>
            <span className="flex h-9 shrink-0 items-center gap-2 rounded-full bg-secondary px-4">
              {t(`importField_${field}`)}
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 text-muted-foreground" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * How to bring the issues of the compared tool along, on its comparison page
 * and on the lists of its alternatives (MIN-1136). The exact menus are in the
 * tool's own documentation, linked under the steps; a tool without a CSV export
 * gets the command that writes one.
 */
export async function ImportSection({ guide, className }: { guide: ImportGuide; className?: string }) {
  const [t, to, tCommon] = await Promise.all([
    getTranslations("Alternatives"),
    getTranslations("Onboarding"),
    getTranslations("Common"),
  ]);
  const steps = [
    t("importStepExport", { guide: guide.id, name: guide.label }),
    t("importStepFile", { guide: guide.id }),
    t("importStepCheck"),
  ];
  return (
    <section id="import" aria-labelledby="import-title" className={cn(WIDE, "scroll-mt-20", className)}>
      <div className={cn("grid overflow-hidden rounded-[28px] lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-14 lg:rounded-[36px] lg:pr-[60px]", BAND_TONES.peach)}>
        <div className="min-w-0 px-6 pt-9 pb-10 lg:py-[60px] lg:pr-0 lg:pl-[60px]">
          <h2 id="import-title" className="max-w-[10em] text-[32px] leading-[1.08] font-medium tracking-[-0.045em] text-balance text-foreground lg:text-[54px]">
            {t("importTitle", { name: guide.label })}
          </h2>
          <ol className="mt-6 flex flex-col gap-3 text-[17px] leading-normal font-medium text-foreground lg:mt-14 lg:gap-6 lg:text-lg">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-4 lg:gap-5">
                <span aria-hidden className="w-2.5 shrink-0 text-[#a0623a] tabular-nums dark:text-[#d9a27c]">{index + 1}</span>
                <span className="min-w-0 text-pretty">{step}</span>
              </li>
            ))}
          </ol>
          {guide.command && (
            <div className="mt-6 flex min-w-0 flex-col items-start gap-3">
              <pre tabIndex={0} role="region" aria-label={t("importCommandLabel", { name: guide.label })}
                className="w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-2xl bg-background/60 p-4 text-[13px] leading-relaxed text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <code>{guide.command}</code>
              </pre>
              <CopyButton text={guide.command} label={to("importCopyCommand")} copiedLabel={tCommon("copied")} failedLabel={tCommon("copyFailed")}
                className="min-h-11 rounded-full border-transparent bg-background/60 px-4 text-foreground hover:bg-background hover:text-foreground" />
            </div>
          )}
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5 lg:mt-9">
            <TrackedCta
              location="comparison"
              href={signupHref()}
              className="flex h-[52px] items-center justify-center rounded-full bg-foreground px-8 text-base font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("importCta")}
            </TrackedCta>
            {guide.docUrl && (
              <a href={guide.docUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-2 text-[15px] font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
                {to("importGuideDoc", { name: guide.label })}
                <HugeiconsIcon icon={LinkSquare01Icon} className="size-4" aria-hidden />
              </a>
            )}
          </div>
        </div>
        <div className="min-w-0 lg:relative lg:pt-[60px]">
          <div className="lg:absolute lg:inset-x-0 lg:top-[60px] lg:bottom-0">
            <ColumnMapping columns={COLUMNS[guide.id] ?? []} />
          </div>
        </div>
      </div>
    </section>
  );
}
