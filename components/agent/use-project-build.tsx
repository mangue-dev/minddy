"use client";

import { useMemo } from "react";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { freeCodeDraft } from "@/lib/code-agent/code-draft";
import { chooseCodeMachine, useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { useBuildActions, type BuildDestination } from "./build-actions";

/**
 * The Build actions of a prompt about a project's code rather than one of
 * its records (MIN-1206): the feedback board's and an integration's setup.
 * minddy's code agent opens a conversation on the project, with the prompt
 * written in its composer, on the computer picked in the menu.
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
  const agent = useMemo(() => (
    machines.available && assistant
      ? (message: string, _kind: unknown, deviceId?: string) => {
        if (deviceId) chooseCodeMachine(projectId, deviceId);
        assistant.open({ codeDraft: freeCodeDraft(projectId, message) });
      }
      : null
  ), [machines.available, assistant, projectId]);
  return useBuildActions({
    prompt: () => prompt,
    agent,
    copiedMessage: () => copiedMessage,
    onDelivered: (_kind, destination) => onDelivered?.(destination),
  });
}
