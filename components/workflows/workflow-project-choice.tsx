"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";

import { ProjectOrb } from "@/components/project-orb";
import { SearchSelect } from "@/components/search-select";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A phrase that names a project, and changes it where there are several. */
export function WorkflowProjectChoice({ project, projects, onProjectChange, text, className }: {
  project: Project;
  projects: Project[];
  onProjectChange: (projectId: string) => void;
  text: string;
  className?: string;
}) {
  const t = useTranslations("Creation");
  if (projects.length < 2) return <span className={cn("min-w-0 [overflow-wrap:anywhere]", className)}>{text}</span>;
  return (
    <SearchSelect
      value={project.id}
      onChange={(next) => {
        if (next) onProjectChange(next);
      }}
      options={projects.map((candidate) => ({
        value: candidate.id,
        label: candidate.name,
        keywords: [candidate.key],
        icon: <ProjectOrb seed={projectOrbSeed(candidate)} iconUrl={candidate.icon_url} className="size-4 shrink-0" />,
      }))}
      searchPlaceholder={t("searchProject")}
      emptyText={t("noProject")}
      align="start"
      trigger={(
        <button type="button" className={cn("flex min-w-0 items-center gap-1 rounded-md text-left outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", className)}>
          <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden className="size-3.5 shrink-0" />
        </button>
      )}
    />
  );
}
