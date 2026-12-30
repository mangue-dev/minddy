"use client";

import { Alert01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTranslations } from "next-intl";
import Link from "@/components/app-link";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { projectPath } from "@/lib/app-urls";
import { useProjects } from "@/lib/projects-context";
import { useSmartAssignWarningsQuery } from "@/lib/use-smart-assign-warnings-query";

/**
 * The projects where Smart Fill assigns issues while a member has no
 * assignment rule (MIN-1370): what the amber mark on the "Home" entry stands
 * for, with the way to the settings that clear it. Only the owner of a project
 * can write its rules, so only the owner is told.
 */
export function HomeAssignmentRulesNotice() {
  const t = useTranslations("Home");
  const { projects } = useProjects();
  const { warnings } = useSmartAssignWarningsQuery();

  if (warnings.length === 0) return null;

  return (
    <ul className="flex flex-col gap-3" data-testid="home-assignment-rules">
      {warnings.map((warning) => (
        <li
          key={warning.projectId}
          {...GROUP_SURFACE}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-control px-5 py-4 text-sm @2xl/home:flex-nowrap"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <HugeiconsIcon icon={Alert01Icon} className="mt-0.5 size-4 shrink-0 text-warning-strong" aria-hidden />
            <p className="min-w-0 text-pretty wrap-break-word">
              {t.rich("assignmentRulesMissing", {
                count: warning.missingCount,
                total: warning.memberCount,
                project: projects.find((project) => project.id === warning.projectId)?.name ?? warning.projectName,
                b: (chunks) => <span className="font-medium">{chunks}</span>,
              })}
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0">
            <Link href={`${projectPath(warning.projectId)}/settings?tab=smart-fill`}>{t("assignmentRulesCta")}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}
