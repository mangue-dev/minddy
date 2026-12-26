"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuthOptional } from "@/lib/auth-context";
import { freeCodeDraft } from "@/lib/code-agent/code-draft";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { codeProjects } from "@/lib/code-agent/use-code-projects";
import { projectIdFromPath } from "@/lib/project-id-from-path";
import { useProjects } from "@/lib/projects-context";
import type { BuildAgent } from "./build-actions";

/**
 * The project a note of the notebook hands to minddy's code agent: the
 * notebook spans projects, so the launch dialog opens on the project on screen
 * when the person can code in it, else on the first one they can, and lets
 * them pick another.
 */
export function useNotebookCodeProject(): string | null {
  const userId = useAuthOptional()?.user?.id ?? null;
  const pathname = usePathname();
  const { projects } = useProjects();
  return useMemo(() => {
    // Read with the project list: a short code expands once it is loaded.
    const routeProjectId = projectIdFromPath(pathname ?? "");
    const mine = codeProjects(projects, userId);
    return mine.find((project) => project.id === routeProjectId)?.id ?? mine[0]?.id ?? null;
  }, [projects, userId, pathname]);
}

/** Whether the person can run the code agent in this project. */
export function useCanCodeIn(projectId: string | null): boolean {
  const userId = useAuthOptional()?.user?.id ?? null;
  const { projects } = useProjects();
  return useMemo(
    () => projectId !== null && codeProjects(projects, userId).some((project) => project.id === projectId),
    [projects, userId, projectId],
  );
}

/**
 * The `agent` destination of `useBuildActions` for a note: it opens the
 * assistant on a new code session in `projectId`, or in the project picked in
 * the launch dialog with `chooseProject`, and sends the prompt. Null where no
 * computer can run the agent there, so the menus offer only the apps and the
 * copy.
 *
 * `leave` runs first, once the launch is confirmed: the notebook closes, which
 * flushes its autosave; a page writes what is pending and resolves false when
 * it could not, which stops the launch.
 */
export function useCodeAgentLauncher(
  projectId: string | null,
  leave: () => void | Promise<boolean>,
  { chooseProject = false }: { chooseProject?: boolean } = {},
): BuildAgent | null {
  const openAssistant = useOptionalAssistantPanelActions()?.open ?? null;
  const machines = useCodeAgentMachines({ enabled: projectId !== null && openAssistant !== null, projectId });
  return useMemo(() => (
    machines.available && projectId && openAssistant ? {
      target: { projectId, chooseProject, origin: "free" },
      start: (message, _kind, choice) => {
        void Promise.resolve(leave()).then((left) => {
          if (left === false) return;
          openAssistant({
            codeDraft: { ...freeCodeDraft(choice.projectId, message), withoutFolder: choice.withoutFolder },
          });
        });
      },
    } : null
  ), [machines.available, projectId, openAssistant, leave, chooseProject]);
}
