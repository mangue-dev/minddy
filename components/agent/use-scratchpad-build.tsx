"use client";

import { useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAssistantPanel } from "@/lib/assistant-panel-context";
import { useAuthOptional } from "@/lib/auth-context";
import { freeCodeDraft } from "@/lib/code-agent/code-draft";
import { chooseCodeMachine, useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { codeProjects } from "@/lib/code-agent/use-code-projects";
import { useProjects } from "@/lib/projects-context";
import { buildScratchpadPrompt } from "@/lib/scratchpad-prompt";
import { useBuildActions } from "./build-actions";

/**
 * The notebook's Agent button (MIN-1206): its whole prompt, sent to
 * minddy's code agent, opened in a connected app, or copied. The notebook
 * spans projects; the agent starts in the project on screen, else in the
 * first one the person can code in, and the composer's picker changes it
 * before anything runs.
 *
 * `markdown` reads the live note. `startAll` moves what is left to do to
 * "in progress" when the account starts work on copy (MIN-20), before the
 * prompt is read, so it carries the new markers. `close` closes the notebook
 * before the assistant opens: that flushes its autosave (scratchpad-task.tsx).
 */
export function useScratchpadBuild({ markdown, startAll, close }: {
  markdown: () => string;
  /** Returns how many tasks moved; null when nothing moves on copy. */
  startAll: (() => number) | null;
  close: () => void;
}) {
  const t = useTranslations("Scratchpad");
  const { open: openAssistant, routeProjectId } = useAssistantPanel();
  const userId = useAuthOptional()?.user?.id ?? null;
  const { projects } = useProjects();
  const projectId = useMemo(() => {
    const mine = codeProjects(projects, userId);
    return mine.find((project) => project.id === routeProjectId)?.id ?? mine[0]?.id ?? null;
  }, [projects, userId, routeProjectId]);
  const machines = useCodeAgentMachines({ enabled: projectId !== null, projectId });
  const moved = useRef(0);

  const agent = useMemo(() => (
    machines.available && projectId
      ? (message: string, _kind: unknown, deviceId?: string) => {
        if (deviceId) chooseCodeMachine(projectId, deviceId);
        close();
        openAssistant({ codeDraft: freeCodeDraft(projectId, message) });
      }
      : null
  ), [machines.available, projectId, close, openAssistant]);

  return useBuildActions({
    prompt: () => {
      if (!markdown()) {
        toast(t("emptyCopyToast"));
        return null;
      }
      moved.current = startAll?.() ?? 0;
      // Read again after the move: the prompt carries the new markers.
      return buildScratchpadPrompt(markdown());
    },
    agent,
    copiedMessage: () => (moved.current > 0 ? t("copiedMovedToast", { count: moved.current }) : t("copiedToast")),
    movedCount: () => moved.current,
  });
}
