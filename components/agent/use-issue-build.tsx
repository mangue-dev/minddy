"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuth } from "@/lib/auth-context";
import { issueCodeDraft } from "@/lib/code-agent/code-draft";
import { resolveCodeAutoOpenPr } from "@/lib/code-agent/pull-request-preferences";
import { turnKindOf } from "@/lib/code-agent/turn-kind";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import type { CommentFollowUp } from "@/lib/comment-follow-up";
import { issueIdentifier } from "@/lib/issue-constants";
import { issuePromptFor, suggestedBranchName, type IssuePromptInput } from "@/lib/issue-prompt";
import { resolvePromptCopyAutoStart, shouldAutoStartOnPromptCopy } from "@/lib/prompt-copy-auto-start";
import type { Issue } from "@/lib/types";
import { useBuildActions, type BuildAgent, type BuildKind } from "./build-actions";

const ISSUE_KINDS: readonly BuildKind[] = ["plan", "implement", "verify", "custom"];
const FOLLOW_UP_KINDS: readonly BuildKind[] = ["comments", ...ISSUE_KINDS];

/**
 * The Build actions of one issue (MIN-1206), for its panel and its card:
 * plan, implement, verify, custom, and the new comments while its MCP agent
 * has some to answer (MIN-801). minddy's code agent opens on the issue in the
 * assistant's Code mode, once its launch dialog is confirmed.
 *
 * Implementing starts the issue, as copying its prompt always did (MIN-20):
 * a pre-work status moves to “In progress”, and the copied prompt already
 * describes it so.
 */
export function useIssueBuild({
  issue,
  input,
  projectKey,
  hasPlan,
  followUp,
  canWrite,
  onStart,
  primaryKind = "implement",
  single = false,
  label,
}: {
  issue: Issue | null;
  /** The fields a prompt of `issue` is built from; `short` names it only, so it skips the forge read. */
  input: (issue: Issue, short: boolean) => Promise<IssuePromptInput | null>;
  projectKey: string;
  hasPlan: boolean;
  followUp: CommentFollowUp | null;
  canWrite: boolean;
  /** Moves the issue to “In progress”. */
  onStart: () => void;
  primaryKind?: BuildKind;
  /** `primaryKind` alone: the destinations run it, with no kind to pick. */
  single?: boolean;
  /** The button's label when it launches the agent. */
  label?: string;
}) {
  const t = useTranslations("IssueUI");
  const tPlan = useTranslations("Plan");
  const { user } = useAuth();
  // Any computer of the person's online runs the agent (MIN-1212).
  const machines = useCodeAgentMachines({ enabled: canWrite && issue !== null, projectId: issue?.project_id ?? null });
  const assistant = useOptionalAssistantPanelActions();
  const meta = user?.user_metadata;
  const autoStarts = useCallback((kind: BuildKind) => (
    kind === "implement" && issue !== null && canWrite
    && resolvePromptCopyAutoStart(meta) && shouldAutoStartOnPromptCopy(issue.status)
  ), [issue, canWrite, meta]);

  const prompt = useCallback(async (kind: BuildKind, options: { short: boolean; request?: string }) => {
    // These are a pull request's kinds.
    if (!issue || kind === "fix" || kind === "review" || kind === "security") return null;
    // The prompt describes the issue as it will be once started.
    const promptIssue = autoStarts(kind) ? { ...issue, status: "in_progress" as const } : issue;
    const fields = await input(promptIssue, options.short);
    if (!fields) return null;
    return issuePromptFor({ ...fields, openPullRequest: resolveCodeAutoOpenPr(meta) }, kind, {
      short: options.short,
      ...(options.request !== undefined ? { request: options.request } : {}),
      ...(kind === "comments" && followUp ? { followUp } : {}),
    });
  }, [issue, input, followUp, autoStarts, meta]);

  const issueId = issue?.id ?? null;
  const projectId = issue?.project_id ?? null;
  // The branch a worktree of the issue gets the first time.
  const title = issue?.title ?? "";
  const identifier = issue ? issueIdentifier(projectKey, issue.number) : "";
  const branch = issue ? suggestedBranchName(identifier, title) : "";
  const agent = useMemo<BuildAgent | null>(() => (
    machines.available && assistant && canWrite && issueId && projectId ? {
      target: { projectId, origin: "issue", subject: `${identifier} ${title}` },
      start: (message, kind, { withoutFolder }) => assistant.open({
        codeDraft: {
          ...issueCodeDraft({ issueId, projectId, branch, identifier, title }, message, turnKindOf(kind, { hasPlan })),
          withoutFolder,
        },
      }),
    } : null
  ), [machines.available, assistant, canWrite, issueId, projectId, branch, identifier, title, hasPlan]);

  return useBuildActions({
    prompt,
    kinds: single ? undefined : followUp ? FOLLOW_UP_KINDS : ISSUE_KINDS,
    primaryKind,
    hasPlan,
    agent,
    agentLabel: label,
    onDelivered: (kind) => {
      if (autoStarts(kind)) onStart();
    },
    copiedMessage: (kind) => (
      kind === "implement" ? t(autoStarts(kind) ? "promptCopiedMoved" : "promptCopied")
        : kind === "plan" ? tPlan(hasPlan ? "reviewPromptCopied" : "planPromptCopied")
          : kind === "verify" ? t("verifyPromptCopied")
            : kind === "comments" ? t("commentsPromptCopied")
              : t("promptCopied")
    ),
    movedCount: (kind) => (autoStarts(kind) ? 1 : 0),
    // ⇧A and ⇧P implement the issue, wherever it is shown.
    shortcuts: canWrite && primaryKind === "implement",
  });
}
