"use client";

import { useMemo } from "react";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { freeCodeDraft } from "@/lib/code-agent/code-draft";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { useBuildActions, type BuildAgent, type BuildDestination } from "./build-actions";

/**
 * The Build actions of a prompt about a project's code rather than one of
 * its records (MIN-1206): the feedback board's and an integration's setup.
 * minddy's code agent opens a conversation on that project, which the launch
 * dialog shows without letting it change: the prompt is about its code.
 */
export function useProjectBuild({ projectId, prompt, copiedMessage, onDelivered }: {
  projectId: string;
  /** The prompt, once it is written; null until then. */
  prompt: string | null;
  copiedMessage: string;
  onDelivered?: (destination: BuildDestination) => void;
}) {
  const machines = useCodeAgentMachines({ projectId });
  const assistant = useOptionalAssistantPanelActions();
  const agent = useMemo<BuildAgent | null>(() => (
    machines.available && assistant ? {
      target: { projectId, origin: "free" },
      start: (message, _kind, { withoutFolder }) => assistant.open({
        codeDraft: { ...freeCodeDraft(projectId, message), withoutFolder },
      }),
    } : null
  ), [machines.available, assistant, projectId]);
  return useBuildActions({
    prompt: () => prompt,
    agent,
    copiedMessage: () => copiedMessage,
    onDelivered: (_kind, destination) => onDelivered?.(destination),
  });
}
