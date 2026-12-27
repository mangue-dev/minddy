"use client";

import { useOpenPullRequestWithNavigation } from "@/lib/pull-request-panel-context";
import { useCallback } from "react";
import { useAppRouter } from "@/lib/use-app-router";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { CodeSimpleIcon, Copy01Icon, Delete02Icon, GitBranchIcon, GitCommitIcon, LinkSquare01Icon, GitMergeIcon, GitPullRequestIcon, Link02Icon, Target01Icon, Unlink01Icon } from "@hugeicons/core-free-icons";
import { useQueryClient } from "@tanstack/react-query";
import { RelationIcon } from "@/components/issue-indicators";
import { KEY_FOR_FIELD, RELATION_SHORTCUT_HINT, type ShortcutField } from "@/components/issue-field-shortcuts";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { usePrUnlinkConfirmation } from "@/components/pull-requests/pr-unlink-confirmation";
import { issueIdentifier } from "@/lib/issue-constants";
import { RELATION_TYPES } from "@/lib/relation-constants";
import { maintainPullRequestApi, type IssuePr } from "@/lib/agent-api";
import type { IssuePrReadiness } from "@/lib/issue-pr-store";
import { prMenuCanMerge } from "@/lib/pr-context-menu";
import { requestPullRequestMerge } from "@/lib/pr-merge-intent";
import type { HierarchyRelation, RelationMenuKind } from "@/lib/issue-hierarchy";
import type { Issue } from "@/lib/types";
import { DATE_ICON } from "@/components/feature-icons";
import { selectionPromptSubmenu, useBuildDestinationLabels } from "@/components/agent/build-actions";
import type { AgentTarget } from "@/lib/prompt-delivery";
import { usePromptDelivery } from "@/lib/prompt-delivery-context";
import { suggestedBranchName, type MultiIssueAction } from "@/lib/issue-prompt";

/**
 * The right-clicked card belongs to a selection of several tickets (MIN-833):
 * the menu then acts on the whole selection.
 */
export interface IssueMenuSelection {
  count: number;
  /** How many selected tickets already have a plan — names the plan entry. */
  planned: number;
  /** Copies the selection's prompt, or opens it in `target`. */
  onCopyPrompt: (action: Exclude<MultiIssueAction, "custom">, target: AgentTarget | null) => void;
  /** Launches minddy's code agent on the selection; absent where none can run. */
  onLaunchAgent?: (action: MultiIssueAction) => void;
  /** Opens the custom request dialog, whose prompt covers the selection and goes to `target`. */
  onCustomPrompt: (target: AgentTarget | null) => void;
  onCopyIdentifiers: () => void;
  /** Live pull requests some selected tickets have and others could take. */
  pullRequests?: ReadonlyArray<{ prId: string; prNumber: number; onLink: () => void }>;
  /** Asks to move the whole selection to the trash, after confirmation. */
  onDelete?: () => void;
}

export interface IssueMenuOptions {
  issue: Issue;
  projectKey: string;
  /** The issue's Build destinations (`useIssueBuild`). */
  agentActions: ContextMenuAction[];
  pr: IssuePr | null;
  /** Readiness and auto-merge state of the live PR, for its merge entries. */
  prReadiness?: IssuePrReadiness | null;
  hasObjectives: boolean;
  onSelectRelation?: (type: RelationMenuKind) => void;
  /** The parent / sub-issue entries the ticket may take (MIN-804). */
  hierarchyRelations?: readonly HierarchyRelation[];
  onOpenField: (field: ShortcutField) => void;
  extraActions?: ContextMenuAction[];
  onDelete?: () => void;
  /** Opens the picker of open pull requests to link this issue to. */
  onLinkPullRequest?: () => void;
  /** Opens the dialog that links a commit pushed without a pull request (MIN-1069). */
  onLinkCommit?: () => void;
  /** Project readers (MIN-693): only navigation survives, never a mutation. */
  readOnly?: boolean;
  /** Present when the card is part of a multi-ticket selection (MIN-833). */
  selection?: IssueMenuSelection;
}

/** One action factory for card context menus and sidebar More menus. */
export function useIssueMenuActions() {
  const router = useAppRouter();
  return useIssueMenuActionsWithNavigation(router.push);
}

/** Build card actions without subscribing every card to Next route changes. */
export function useIssueMenuActionsWithNavigation(navigate: (href: string) => void) {
  const t = useTranslations("IssueUI");
  const tAgent = useTranslations("Agent");
  const tRel = useTranslations("Relations");
  const tCommon = useTranslations("Common");
  const tAction = useTranslations("CommandPaletteActions");
  const tPr = useTranslations("PullRequests");
  const tBulk = useTranslations("BulkActions");
  const tDelivery = useTranslations("PromptDelivery");
  const destinationLabel = useBuildDestinationLabels();
  const { targets: promptTargets } = usePromptDelivery();
  const queryClient = useQueryClient();
  const { isPending, requestUnlink } = usePrUnlinkConfirmation();

  const openPullRequest = useOpenPullRequestWithNavigation(navigate);

  // The Code review page's toggle (pr-detail), run from the card: the server
  // checks the viewer's rights and the repository's settings again.
  const setAutoMerge = useCallback(async (prId: string, enable: boolean) => {
    try {
      await maintainPullRequestApi(prId, enable ? "enable_auto_merge" : "disable_auto_merge");
      toast.success(enable ? tPr("autoMergeEnabledToast") : tPr("autoMergeDisabledToast"));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      void queryClient.invalidateQueries({ queryKey: ["pull-request-readiness"] });
      void queryClient.invalidateQueries({ queryKey: ["pull-request", prId] });
    }
  }, [queryClient, tPr]);

  return useCallback(({
    issue, projectKey, agentActions, pr, prReadiness = null, hasObjectives, onSelectRelation, hierarchyRelations = [],
    onOpenField, extraActions = [], onDelete, onLinkPullRequest, onLinkCommit, readOnly = false, selection,
  }: IssueMenuOptions): ContextMenuAction[] => {
    const identifier = issueIdentifier(projectKey, issue.number);
    const trashAction = (run: (() => void) | undefined): ContextMenuAction[] => run ? [{
      id: "delete",
      label: tCommon("moveToTrash"),
      keywords: ["corbeille", "trash", "supprimer", "delete", "remove", "archiver"],
      icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
      separatorBefore: true,
      variant: "destructive",
      transfersFocus: true,
      onSelect: run,
    }] : [];
    const relationsAction = (): ContextMenuAction[] => onSelectRelation
      ? [
          {
            id: "relations",
            label: tRel("relations"),
            keywords: ["relation", "link", "lier", "bloc", "block"],
            icon: <HugeiconsIcon icon={Link02Icon} className="size-4" />,
            shortcut: RELATION_SHORTCUT_HINT,
            children: [...RELATION_TYPES, ...hierarchyRelations].map((type) => ({
              id: `relation-${type}`,
              label: tRel(`action_${type}`),
              keywords: [tRel(type), "relation", "link", "lier"],
              icon: <RelationIcon relation={type} className="size-4" />,
              transfersFocus: true,
              onSelect: () => onSelectRelation(type),
            })),
          },
        ]
      : [];
    const objectiveAction: ContextMenuAction = {
      id: "set-objective",
      label: t("actionLinkObjective"),
      keywords: ["objectif", "objective", "goal", "lier", "link"],
      icon: <HugeiconsIcon icon={Target01Icon} className="size-4" />,
      shortcut: KEY_FOR_FIELD.objective,
      transfersFocus: true,
      onSelect: () => onOpenField("objective"),
    };
    const dueDateAction: ContextMenuAction = {
      id: "set-due-date",
      label: t("actionSetDueDate"),
      keywords: [
        "échéance",
        "echeance",
        "date",
        "due",
        "deadline",
        "calendrier",
        "calendar",
      ],
      icon: <HugeiconsIcon icon={DATE_ICON} className="size-4" />,
      shortcut: KEY_FOR_FIELD.dueDate,
      transfersFocus: true,
      onSelect: () => onOpenField("dueDate"),
    };
    // A selection (MIN-833): the combined prompts, the identifier list, and
    // the fields its pickers write to every selected ticket (MIN-795). The
    // objective and due date stay offered whatever the anchor card holds,
    // since the other tickets may lack them. Single-ticket entries (pull
    // request, comment prompt, cycle) are left to the card alone and to the
    // selection's ⌘K actions; the trash entry acts on the whole selection.
    if (selection) {
      const { count, planned } = selection;
      const copyIdentifiers: ContextMenuAction = {
        id: "copy-identifiers",
        label: tBulk("copyIdentifiers", { count }),
        keywords: ["copy", "copier", "identifier", "identifiant", "id", "list", "liste"],
        icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
        onSelect: selection.onCopyIdentifiers,
      };
      const labels = {
        plan: planned === 0
          ? tBulk("actionWritePlans")
          : planned === count ? tBulk("actionReviewPlans") : tBulk("actionWriteOrReviewPlans"),
        implement: tBulk("actionImplement"),
        verify: tBulk("actionVerifyImplementations"),
        custom: t("actionCustomPrompt"),
      };
      // minddy's agent, each connected app, then the clipboard, each with the kinds (MIN-1206).
      const agent = selection.onLaunchAgent ? [selectionPromptSubmenu({
        id: "selection-agent",
        label: tDelivery("launchAgent"),
        icon: <HugeiconsIcon icon={CodeSimpleIcon} className="size-4" />,
        labels,
        shortcuts: { implement: "⇧A" },
        transfersFocus: true,
        onSelect: selection.onLaunchAgent,
      })] : [];
      const prompts = [...promptTargets, null].map((target) => selectionPromptSubmenu({
        id: `selection-prompt-${target ?? "copy"}`,
        ...destinationLabel(target),
        labels,
        // ⇧P copies the selection's prompt, as on one ticket.
        ...(target === null ? { shortcuts: { implement: "⇧P" } } : {}),
        onSelect: (kind) => {
          if (kind === "custom") selection.onCustomPrompt(target);
          else selection.onCopyPrompt(kind, target);
        },
      }));
      // A reader copies identifiers, never prompts — as on one ticket.
      if (readOnly) return [copyIdentifiers];
      // The selection's ⌘K row, here too: extends a pull request some
      // selected tickets have to the others of its project.
      const linkOthers = (selection.pullRequests ?? []).map((target): ContextMenuAction => ({
        id: `link-others-pr-${target.prId}`,
        label: tPr("linkOthersToPullRequest", { number: target.prNumber }),
        keywords: ["pull request", "pr", "lier", "link", `#${target.prNumber}`],
        icon: <HugeiconsIcon icon={GitPullRequestIcon} className="size-4" />,
        onSelect: target.onLink,
      }));
      return [
        ...agent,
        ...prompts,
        // The prompt destinations, copy included, form one group above it.
        { ...copyIdentifiers, separatorBefore: true },
        ...linkOthers,
        ...relationsAction(),
        ...(hasObjectives ? [objectiveAction] : []),
        dueDateAction,
        ...trashAction(selection.onDelete),
      ];
    }
    // An issue can have several pull requests (MIN-1227): linking stays offered
    // beside the one shown, and the caller withholds it when none is left.
    const linkPr: ContextMenuAction[] = onLinkPullRequest ? [{
      id: "link-pr",
      label: tPr("linkToPullRequest"),
      keywords: ["link", "lier", "pull request", "pr", "merge request"],
      icon: <HugeiconsIcon icon={GitPullRequestIcon} className="size-4" />,
      transfersFocus: true,
      onSelect: onLinkPullRequest,
    }] : [];
    // Everything about the linked pull request in one submenu: open it, the
    // merge gestures of the Code review page, then unlinking, set apart.
    const prMenu = (): ContextMenuAction[] => {
      if (!pr) return linkPr;
      const readiness = prReadiness?.readiness ?? null;
      const flow = prReadiness?.flow ?? null;
      const live = pr.state === "open";
      // Same rule as the page's toggle: offered while the merge must wait,
      // or to cancel it once it is set.
      const autoMerge: ContextMenuAction[] = !readOnly && live && flow?.canWrite && readiness &&
        (flow.active || (flow.autoMergeAllowed !== false && !readiness.mergeAllowed)) ? [{
        id: flow.active ? "disable-auto-merge" : "enable-auto-merge",
        label: flow.active ? tPr("disableAutoMerge") : tPr("enableAutoMerge"),
        keywords: ["auto-merge", "automatic", "automatique", "merge", "fusion"],
        icon: <HugeiconsIcon icon={GitMergeIcon} className="size-4" />,
        onSelect: () => void setAutoMerge(pr.prId, !flow.active),
      }] : [];
      // The merge itself opens the page's dialog (method, commit message,
      // Numo merge) on a fresh read, over the current page.
      const merge: ContextMenuAction[] = !readOnly && live && flow?.canWrite && prMenuCanMerge(pr.state, false, readiness) ? [{
        id: "merge-pr",
        label: tPr("merge"),
        keywords: ["merge", "fusionner", "pull request", "pr"],
        icon: <HugeiconsIcon icon={GitMergeIcon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => requestPullRequestMerge(pr.prId),
      }] : [];
      return [{
        id: "pull-request",
        label: tPr("pullRequestMenu"),
        keywords: ["pull request", "pr", "review", "github", "gitlab", "merge"],
        icon: <HugeiconsIcon icon={GitPullRequestIcon} className="size-4" />,
        children: [
          {
            id: "open-pr",
            label: tAgent("viewPullRequest"),
            keywords: ["open", "ouvrir", "view", "voir"],
            icon: <HugeiconsIcon icon={LinkSquare01Icon} className="size-4" />,
            onSelect: () => openPullRequest(pr.prId),
          },
          ...merge,
          ...autoMerge,
          ...(readOnly ? [] : linkPr),
          ...(readOnly ? [] : [{
            id: "unlink-pr",
            label: tPr("unlinkIssue"),
            keywords: ["unlink", "délier", "detach", "pull request", "pr"],
            icon: <HugeiconsIcon icon={Unlink01Icon} className="size-4" />,
            separatorBefore: true,
            variant: "destructive" as const,
            disabled: isPending,
            transfersFocus: true,
            onSelect: () => requestUnlink({ prId: pr.prId, issueId: issue.id, identifier }),
          }]),
        ],
      }];
    };
    // Right under the Build destinations; a reader may copy it too, since it
    // changes nothing. Same gesture and toast as the command palette's.
    const copyId: ContextMenuAction = {
      id: "copy-identifier",
      label: tAction("copyIdentifier", { identifier }),
      keywords: ["copy", "copier", "identifier", "identifiant", "id", identifier],
      icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
      onSelect: () => {
        void navigator.clipboard.writeText(identifier).then(
          () => toast.success(identifier),
          () => toast.error(tCommon("copyFailed")),
        );
      },
    };
    // The branch name that links future work to this issue by convention
    // (MIN-1037): a pushed branch named this way starts the issue, and a pull
    // request opened from it attaches itself.
    const copyBranch: ContextMenuAction = {
      id: "copy-branch-name",
      label: tPr("copyBranch"),
      keywords: ["copy", "copier", "branch", "branche", "git", "checkout"],
      icon: <HugeiconsIcon icon={GitBranchIcon} className="size-4" />,
      onSelect: () => {
        const branchName = suggestedBranchName(identifier, issue.title);
        void navigator.clipboard.writeText(branchName).then(
          () => toast.success(branchName),
          () => toast.error(tCommon("copyFailed")),
        );
      },
    };
    // Next to the pull request: work pushed without one is linked as its commit.
    const linkCommit: ContextMenuAction[] = onLinkCommit ? [{
      id: "link-commit",
      label: tPr("linkCommit"),
      keywords: ["link", "lier", "commit", "sha", "push"],
      icon: <HugeiconsIcon icon={GitCommitIcon} className="size-4" />,
      transfersFocus: true,
      onSelect: onLinkCommit,
    }] : [];
    if (readOnly) return [copyId, copyBranch, ...(pr ? prMenu() : [])];
    return [
      ...agentActions,
      // The Build destinations, copy included, form one group above it.
      { ...copyId, separatorBefore: agentActions.length > 0 },
      copyBranch,
      ...prMenu(),
      ...linkCommit,
      ...relationsAction(),
      ...(!issue.objective_id && hasObjectives ? [objectiveAction] : []),
      ...(!issue.due_date ? [dueDateAction] : []),
      ...extraActions,
      ...trashAction(onDelete),
    ];
  }, [t, tAgent, tRel, tCommon, tAction, tPr, tBulk, tDelivery, destinationLabel, promptTargets, isPending, requestUnlink,
    openPullRequest, setAutoMerge]);
}
