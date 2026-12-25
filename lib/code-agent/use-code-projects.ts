"use client";

import { useAuthOptional } from "@/lib/auth-context";
import { useOptionalProjects } from "@/lib/projects-context";
import type { Project } from "@/lib/types";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";

/** The projects a code conversation can start in: those the viewer can write to. */
export function codeProjects(projects: readonly Project[], userId: string | null): Project[] {
  return projects.filter((project) => capabilitiesForProject(project, userId).canWrite);
}

/**
 * Whether the viewer may start code conversations (MIN-1214): anyone signed in,
 * with or without a project to code in (MIN-1308), whether or not a computer
 * can run the agent now, since the composer says how to add one. Outside the
 * app's projects (a shared page), it is not offered.
 */
export function useCodeOffered(): boolean {
  const userId = useAuthOptional()?.user?.id ?? null;
  return useOptionalProjects() !== null && userId !== null;
}
