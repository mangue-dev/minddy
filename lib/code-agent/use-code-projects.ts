"use client";

import { useMemo } from "react";

import { useAuthOptional } from "@/lib/auth-context";
import { useOptionalProjects } from "@/lib/projects-context";
import type { Project } from "@/lib/types";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";

/** The projects a code conversation can start in: those the viewer can write to. */
export function codeProjects(projects: readonly Project[], userId: string | null): Project[] {
  return projects.filter((project) => capabilitiesForProject(project, userId).canWrite);
}

/**
 * Whether the viewer has a project to code in (MIN-1214): the Code mode is
 * offered then, whether or not a computer can run the agent now, since its
 * composer says how to add one. Outside the app's projects (a shared page),
 * there is none.
 */
export function useHasCodeProjects(): boolean {
  const userId = useAuthOptional()?.user?.id ?? null;
  const projects = useOptionalProjects()?.projects;
  return useMemo(() => codeProjects(projects ?? [], userId).length > 0, [projects, userId]);
}
