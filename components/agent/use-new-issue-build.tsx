"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import { useCodeMachineName } from "@/components/code-agent/code-machine";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuth } from "@/lib/auth-context";
import { issueCodeDraft } from "@/lib/code-agent/code-draft";
import { turnKindOf } from "@/lib/code-agent/turn-kind";
import { chooseCodeMachine, useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { issueIdentifier } from "@/lib/issue-constants";
import { issuePromptFor, suggestedBranchName } from "@/lib/issue-prompt";
import { resolvePromptCopyAutoStart, shouldAutoStartOnPromptCopy } from "@/lib/prompt-copy-auto-start";
import type { Issue, Project } from "@/lib/types";
import { useIssueMutations } from "@/lib/use-issue-mutations";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { buildKindIcon } from "./build-actions";

/**
 * What the agent can do with an issue that was just written: there is no work
 * to verify yet, and its description already holds the instructions.
 */
export type NewIssueBuildKind = "plan" | "implement";

export interface NewIssueBuildEntry {
  id: string;
  label: string;
  /** The machine it runs on, when several are online. */
  deviceId: string | null;
  /** The one the shortcut launches: the machine last chosen for the project. */
  preferred: boolean;
}

export interface NewIssueBuild {
  /** One entry per machine online, or none where the agent cannot run. */
  entries: NewIssueBuildEntry[];
  kinds: { kind: NewIssueBuildKind; label: string; icon: ReactNode }[];
  /**
   * Launches the agent on the created issue. Call it with the saved row: the
   * agent reads the issue through minddy, so Smart Fill must be done with it.
   * Safe after the form closed or unmounted.
   */
  launch: (issue: Issue, kind: NewIssueBuildKind, deviceId: string | null) => void;
}

/**
 * "Create and launch the agent" of the creation form (MIN-1249): the Agent
 * button (`useIssueBuild`) for an issue that does not exist yet. Only
 * minddy's own agent is offered: an app or the clipboard needs the click
 * itself, which is seconds old once Smart Fill has filled the issue.
 */
export function useNewIssueBuild({ project, enabled }: {
  project: Project | null;
  /** The form is open: the machines are read only then. */
  enabled: boolean;
}): NewIssueBuild {
  const t = useTranslations("IssueUI");
  const tMachines = useTranslations("CodeMachines");
  const { user } = useAuth();
  const assistant = useOptionalAssistantPanelActions();
  const machineName = useCodeMachineName();
  const { updateIssue } = useIssueMutations("global");
  const offered = enabled && assistant !== null && project !== null
    && capabilitiesForProject(project, user?.id).canWrite;
  const { available, machines, localId, chosenId } = useCodeAgentMachines({ enabled: offered, projectId: project?.id ?? null });

  const entries: NewIssueBuildEntry[] = !offered || !available ? []
    : machines.length <= 1 ? [{
      id: "agent",
      label: t("createAndLaunchAgent"),
      deviceId: machines[0]?.id ?? null,
      preferred: true,
    }] : machines.map((machine) => ({
      id: `agent-${machine.id}`,
      label: t("createAndLaunchAgentOn", {
        machine: machine.id === localId
          ? tMachines("thisComputer", { name: machineName(machine) })
          : machineName(machine),
      }),
      deviceId: machine.id,
      preferred: machine.id === chosenId,
    }));

  const kinds = useMemo<NewIssueBuild["kinds"]>(() => [
    { kind: "plan", label: t("actionWritePlan"), icon: buildKindIcon("plan") },
    { kind: "implement", label: t("actionImplement"), icon: buildKindIcon("implement") },
  ], [t]);

  const launch: NewIssueBuild["launch"] = (issue, kind, deviceId) => {
    if (!assistant || !project) return;
    if (deviceId) chooseCodeMachine(project.id, deviceId);
    const identifier = issueIdentifier(project.key, issue.number);
    assistant.open({
      codeDraft: issueCodeDraft(
        {
          issueId: issue.id,
          projectId: project.id,
          branch: suggestedBranchName(identifier, issue.title),
          identifier,
          title: issue.title,
        },
        issuePromptFor({ issue, projectId: project.id, projectKey: project.key }, kind, { short: true }),
        turnKindOf(kind),
      ),
    });
    // Implementing starts the issue, as the Agent button does (MIN-20).
    if (kind === "implement" && resolvePromptCopyAutoStart(user?.user_metadata)
      && shouldAutoStartOnPromptCopy(issue.status)) {
      void updateIssue(issue.id, { status: "in_progress" });
    }
  };

  return { entries, kinds, launch };
}
