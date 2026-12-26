"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuth } from "@/lib/auth-context";
import { issueCodeDraft } from "@/lib/code-agent/code-draft";
import { turnKindOf } from "@/lib/code-agent/turn-kind";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { useRequestCodeLaunch } from "@/lib/code-launch-context";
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

export interface NewIssueBuild {
  /** A computer of the person's can run the agent on this project. */
  available: boolean;
  kinds: { kind: NewIssueBuildKind; label: string; icon: ReactNode }[];
  /**
   * Opens the launch dialog over the form; `create` runs once it is
   * confirmed, with what launches the agent on the saved row: the agent reads
   * the issue through minddy, so Smart Fill must be done with it. That launch
   * is safe after the form closed or unmounted. Cancelled, the form is left
   * as it was and nothing is created.
   */
  ask: (kind: NewIssueBuildKind, title: string, create: (launch: (issue: Issue) => void) => void) => void;
}

/**
 * "Create and launch an agent" of the creation form (MIN-1249): the Agent
 * button (`useIssueBuild`) for an issue that does not exist yet. Only
 * minddy's own agent is offered: an app or the clipboard needs the click
 * itself, which is seconds old once Smart Fill has filled the issue. For the
 * same reason the agent's settings are asked before the issue is created.
 */
export function useNewIssueBuild({ project, enabled }: {
  project: Project | null;
  /** The form is open: the machines are read only then. */
  enabled: boolean;
}): NewIssueBuild {
  const t = useTranslations("IssueUI");
  const { user } = useAuth();
  const assistant = useOptionalAssistantPanelActions();
  const requestLaunch = useRequestCodeLaunch();
  const { updateIssue } = useIssueMutations("global");
  const offered = enabled && assistant !== null && requestLaunch !== null && project !== null
    && capabilitiesForProject(project, user?.id).canWrite;
  const { available } = useCodeAgentMachines({ enabled: offered, projectId: project?.id ?? null });

  const kinds = useMemo<NewIssueBuild["kinds"]>(() => [
    { kind: "plan", label: t("actionWritePlan"), icon: buildKindIcon("plan") },
    { kind: "implement", label: t("actionImplement"), icon: buildKindIcon("implement") },
  ], [t]);

  const launch = (issue: Issue, kind: NewIssueBuildKind, withoutFolder: boolean) => {
    if (!assistant || !project) return;
    const identifier = issueIdentifier(project.key, issue.number);
    assistant.open({
      codeDraft: {
        ...issueCodeDraft(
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
        withoutFolder,
      },
    });
    // Implementing starts the issue, as the Agent button does (MIN-20).
    if (kind === "implement" && resolvePromptCopyAutoStart(user?.user_metadata)
      && shouldAutoStartOnPromptCopy(issue.status)) {
      void updateIssue(issue.id, { status: "in_progress" });
    }
  };

  const ask: NewIssueBuild["ask"] = (kind, title, create) => {
    if (!project) return;
    const label = kinds.find((candidate) => candidate.kind === kind)?.label;
    requestLaunch?.({
      projectId: project.id,
      origin: "issue",
      action: label,
      subject: title.trim(),
      launch: ({ withoutFolder }) => create((issue) => launch(issue, kind, withoutFolder)),
    });
  };

  return { available: offered && available, kinds, ask };
}
