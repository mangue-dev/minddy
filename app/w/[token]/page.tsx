import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon } from "@hugeicons/core-free-icons";

import type { Locale } from "@/i18n/config";
import { PublicPageShell } from "@/components/public-page-shell";
import { Button } from "@/components/ui/button";
import { WorkflowGlyph } from "@/components/workflows/workflow-icon";
import { WorkflowFacts, WorkflowInstructions, WorkflowSteps } from "@/components/workflows/workflow-steps";
import { appPageMetadata } from "@/lib/app-metadata";
import { workflowImportHref } from "@/lib/app-urls";
import { publicTokenMetadata } from "@/lib/seo";
import { sharedWorkflowByToken } from "@/lib/server/workflow-shares";

/**
 * A shared workflow (MIN-1284), for someone who may not have an account: the
 * method in full, since whoever adds it lets an agent follow it. Nothing of
 * the project it comes from is on the page.
 */

// The link can be disabled at any time.
export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

/** Deduplicated between `generateMetadata` and the page. */
const sharedOf = cache(sharedWorkflowByToken);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const shared = await sharedOf((await params).token);
  if (!shared) return { ...(await appPageMetadata("notFound")), robots: { index: false, follow: false } };
  return publicTokenMetadata({
    title: shared.workflow.title,
    description: shared.workflow.summary,
    locale: (await getLocale()) as Locale,
  });
}

export default async function SharedWorkflowPage({ params }: PageProps) {
  const { token } = await params;
  const shared = await sharedOf(token);
  if (!shared) notFound();
  const t = await getTranslations("Workflows");
  const { workflow, sharedBy } = shared;
  return (
    <PublicPageShell>
      <main className="mx-auto flex w-full max-w-[37.5rem] flex-col gap-8 px-5 pt-8 pb-12 sm:pt-18">
        <div className="flex min-w-0 gap-3.5">
          <WorkflowGlyph icon={workflow.icon} className="mt-1 size-6" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="text-2xl leading-snug font-semibold [overflow-wrap:anywhere]">{workflow.title}</h1>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{workflow.summary}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild><a href={workflowImportHref(token)}>{t("addToMinddy")}</a></Button>
          <Button asChild variant="outline">
            <a href={`/w/${token}/SKILL.md`} download="SKILL.md">
              <HugeiconsIcon icon={Download01Icon} className="size-4" />
              {t("download")}
            </a>
          </Button>
        </div>
        <WorkflowSteps steps={workflow.steps} />
        <div className="border-t border-border pt-8">
          <WorkflowFacts facts={[
            { label: t("youGet"), value: workflow.result },
            { label: t("changesCode"), value: workflow.changesCode ? t("changesCodeYes") : t("changesCodeNo") },
            { label: t("origin"), value: sharedBy ? t("sharedBy", { name: sharedBy }) : null },
          ]} />
        </div>
        <WorkflowInstructions full instructions={workflow.instructions} />
      </main>
    </PublicPageShell>
  );
}
