"use client";

import { useMemo } from "react";
import { useAuthOptional } from "@/lib/auth-context";
import { applyProjectOrder, resolveProjectOrder } from "@/lib/project-order";
import { useOptionalProjects, useProjects } from "@/lib/projects-context";
import type { Project } from "@/lib/types";
import { useOfferedProjects } from "@/lib/use-offered-projects";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";

/** The projects a code conversation can start in: those the viewer can write to. */
export function codeProjects(projects: readonly Project[], userId: string | null): Project[] {
  return projects.filter((project) => capabilitiesForProject(project, userId).canWrite);
}

/**
 * The projects a picker offers for a new conversation, in the order of the
 * sidebar, as the person arranged it. `offered` leaves out those they hid,
 * unless nothing else is left to code in; `writable` has them all.
 */
export function useCodeProjectChoices(): { writable: Project[]; offered: Project[] } {
  const user = useAuthOptional()?.user ?? null;
  const userId = user?.id ?? null;
  const { projects } = useProjects();
  const writable = useMemo(
    () => applyProjectOrder(codeProjects(projects, userId), resolveProjectOrder(user?.user_metadata)),
    [projects, userId, user?.user_metadata],
  );
  const offered = useOfferedProjects(writable);
  return { writable, offered: offered.length > 0 ? offered : writable };
}

/** `projects` with the one in use, which a picker shows even when the person hid it. */
export function withCodeProject(projects: Project[], current: Project | null | undefined): Project[] {
  return !current || projects.includes(current) ? projects : [current, ...projects];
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
