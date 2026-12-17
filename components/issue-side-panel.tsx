"use client";
import { projectPath, pullRequestHref } from "@/lib/app-urls";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { useAppTabDeparture } from "@/lib/app-tabs-context";
import { useIssuePanelTab, type IssuePanelTab } from "@/lib/use-issue-panel-tab";
import { useIssueCodeSessions } from "@/lib/use-issue-code-sessions";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStableCallback } from "@/lib/use-stable-callback";
import { useGitAvailable } from "@/lib/use-capability";
import { useQuery } from "@tanstack/react-query";
import { useAppRouter } from "@/lib/use-app-router";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRetainedWhileClosing } from "@/lib/use-retained-while-closing";
import { SidePanel, SidePanelBody, SidePanelClose, SidePanelContent, SidePanelFooter, SidePanelTitle } from "@/components/ui/side-panel";
import {
  AssigneeValue,
  CategoryValue,
  DueDateValue,
  EffortValue,
  ObjectiveValue,
  PriorityValue,
  PropertyRow,
  StatusValue,
} from "@/components/issue-property-fields";
import { TAB_LIST_DENSE, TAB_TRIGGER_DENSE } from "@/components/tab-bar";
import { SubIssuesSection } from "@/components/sub-issues-section";
import { IssueParentMenu } from "@/components/issue-parent-menu";
import { RelationsSection } from "@/components/relations-section";
import { IssuePrChip } from "@/components/issue-pr-chip";
import { useAgentMenuActions } from "@/components/agent/use-agent-menu-actions";
import { CustomPromptDialog } from "@/components/agent/custom-prompt-dialog";
import { IssueActionsMenu } from "@/components/issue-context-menu";
import { useIssueMenuActions } from "@/components/use-issue-menu-actions";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { RelationPalettePicker } from "@/components/palette-picker-rows";
import {
  HIERARCHY_RELATIONS,
  hierarchyAvailable,
  hierarchyCandidates,
  hierarchyPatches,
  isHierarchyRelation,
  type HierarchyRelation,
  type RelationMenuKind,
} from "@/lib/issue-hierarchy";
import { useCycleMenuActions } from "@/components/cycle/use-cycle-menu-actions";
import { useIssuePullRequestQuery } from "@/lib/use-pull-request-queries";
import { useIssuePrReadiness } from "@/components/issue-pr-context";
import { TRASH_RETENTION_DAYS } from "@/lib/trash-retention";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { buildShortIssuePrompt, issuePromptFor, suggestedBranchName, type IssuePromptInput } from "@/lib/issue-prompt";
import { usePromptAnnouncement, usePromptDelivery } from "@/lib/prompt-delivery-context";
import {
  loadOneIssuePromptContext,
  prefetchIssuePromptContext,
} from "@/lib/issue-prompt-context";
import { useMyCycleQuery } from "@/lib/use-my-cycle-query";
import { cycleMembershipPatch } from "@/lib/cycle";
import {
  resolvePromptCopyAutoStart,
  shouldAutoStartOnPromptCopy,
} from "@/lib/prompt-copy-auto-start";
import type { ChipRelation } from "@/components/relation-chips";
import { resolveDisplayRelationsByIssue, closedObjectivesLast } from "@/lib/relation-constants";
import {
  IssueShortcutMenu,
  RELATION_SHORTCUT_KEY,
  useIssueFieldShortcuts,
} from "@/components/issue-field-shortcuts";
import { IssueActivity, CommentComposer } from "@/components/issue-timeline";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { useContextMentions } from "@/lib/use-context-mentions";
import { CommentFollowUpButton } from "@/components/comment-follow-up-button";
import { commentFollowUp } from "@/lib/comment-follow-up";
import { IssueResourcesSection } from "@/components/issue-resources-section";
import { IssueCodeWorkSection } from "@/components/issue-code-work-section";
import { LinkCommitDialog } from "@/components/link-commit-dialog";
import { FeatureTutorial, type FeatureTutorialAction } from "@/components/tutorials/feature-tutorial";
import { useProjectGitLinkQuery } from "@/lib/use-project-git-link-query";
import { usePromptActionLabel } from "@/components/prompt-action";
import { IssuePlan } from "@/components/issue-plan";
// Deferred editor: keeps tiptap (~1.5 MB) out of the board routes that mount
// this panel — see components/editor/document-editor-lazy.tsx. Warmed from idle time below.
import {
  DeferredDocumentEditor,
  useIdleDocumentEditorPreload,
} from "@/components/editor/document-editor-lazy";
import { useDescriptionMentions } from "@/lib/use-mention-sources";
import { useResourceMentions } from "@/lib/use-resource-mentions";
import { useIssueResources } from "@/lib/use-issue-resources";
import { useRichDocument } from "@/lib/use-rich-document";
import { useDescriptionCollaboration } from "@/lib/use-description-collaboration";
import type { JSONContent } from "@tiptap/core";
import { useArrowField } from "@/lib/use-arrow-field";
import { useTitleBodyLink } from "@/lib/use-title-body-link";
import { DictateButton } from "@/components/ai-elements/dictate-button";
import { NumoIcon } from "@/components/numo-icon";
import { AgentBeamOverlay } from "@/components/agent-beam";
import { hasPlanTasks, planProgress, type PlanProgress } from "@/lib/plan";
import { AutoTextarea } from "@/components/auto-textarea";
import { useAuth } from "@/lib/auth-context";
import { useIssuePanelData, type IssuePanelBoardData } from "@/lib/use-issue-panel-data";
import { smartAssignFillsEmptyAssignee } from "@/lib/smart-assign-config";
import { useIssueTimeline } from "@/lib/use-issue-timeline";
import { useIssueDictation } from "@/lib/use-issue-dictation";
import { keepOverlayOpenForPopper } from "@/lib/overlay-dismiss";
import { issueIdentifier } from "@/lib/issue-constants";
import { DocumentTitle } from "@/components/document-title";
import { IntegrationIndicator } from "@/components/integration-indicator";
import { RemoteIssueIndicator } from "@/components/remote-issue-indicator";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { useIssuePanelActions } from "@/lib/issue-panel-context";
import { useShare } from "@/lib/share-context";
import { commentTarget, useCommentSurface } from "@/lib/comment-focus";
import type {
  Issue,
  IssueDraftPatch,
  IssueUpdateInput,
} from "@/lib/types";
import { MetaList } from "@/components/ui/meta-list";

// The chat and its event format load with the first conversation shown.
const IssueCodeSessions = dynamic(() => import("@/components/code-agent/issue-code-sessions"), {
  ssr: false,
  loading: () => <RowsSkeleton rows={2} leading="avatar-sm" secondLine className="gap-3 px-6" />,
});

export function IssueSidePanel({
  issue: liveIssue,
  open: requestedOpen,
  onOpenChange,
  onOpenIssue,
  onDeleted,
  boardData,
  initialTab = "description",
  initialSession = null,
}: {
  issue: Issue | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opens another issue of the same project in this panel. */
  onOpenIssue: (id: string) => void;
  /** After the issue was deleted (the panel then closes itself). */
  onDeleted?: (issueId: string) => void;
  /** The project data a board already holds; the panel reads it otherwise. */
  boardData?: IssuePanelBoardData;
  /** Tab to show when the panel (re)opens on a new issue. */
  initialTab?: IssuePanelTab;
  /** The code agent conversation a link opens on the Code tab, by id or short code. */
  initialSession?: string | null;
}) {
  // Callers close the panel by clearing the issue: keep showing it while the
  // panel slides out, closed (MIN-774).
  const issue = useRetainedWhileClosing(liveIssue);
  const open = requestedOpen && liveIssue != null;
  const { siteName } = useRuntimeConfig();
  const { user } = useAuth();
  const promptDelivery = usePromptDelivery();
  const announcePrompt = usePromptAnnouncement();
  const router = useAppRouter();
  const t = useTranslations("IssueUI");
  const tField = useTranslations("Field");
  const tCommon = useTranslations("Common");
  const tPlan = useTranslations("Plan");
  const tCode = useTranslations("CodeAgent");
  const tPr = useTranslations("PullRequests");
  const tTutorials = useTranslations("Tutorials");
  const promptLabel = usePromptActionLabel();
  // The guest of a shared view (MIN-1060) reads the ticket as the view shows
  // it. What only the project's members read is not asked for: the git link,
  // the pull request, the resources, the live editing session.
  const guest = !!useShare();
  const memberIssueId = guest ? null : issue?.id ?? null;
  const gitLink = useProjectGitLinkQuery(guest ? null : issue?.project_id ?? null);
  const { openIssue: openGlobalIssue } = useIssuePanelActions();
  // Project readers (MIN-693) see the ticket without editing controls; the
  // server rejects their writes regardless.
  const { canWrite, canComment } = useProjectCapabilities(issue?.project_id ?? null);
  const {
    project: issueProject,
    projectKey,
    members,
    categories,
    objectives,
    allIssues,
    relations,
    updateIssue: onUpdate,
    deleteIssue,
    setCategories: onSetCategories,
    addRelation: onAddRelation,
    removeRelation: onRemoveRelation,
  } = useIssuePanelData(issue?.project_id ?? null, boardData);
  const onDelete = useCallback(async (issueId: string) => {
    const deleted = await deleteIssue(issueId);
    if (deleted) onDeleted?.(issueId);
    return deleted;
  }, [deleteIssue, onDeleted]);
  const readOnly = !canWrite;
  // The panel mounts with its board: warm the editor chunk once the page has
  // painted, so opening a ticket never shows the loading fallback.
  useIdleDocumentEditorPreload();
  const [title, setTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [linkCommitOpen, setLinkCommitOpen] = useState(false);
  const buildIssueMenuActions = useIssueMenuActions();
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const menuPointerRef = useRef<{ x: number; y: number } | null>(null);
  const [relationType, setRelationType] = useState<RelationMenuKind | null>(null);
  useEffect(() => setRelationType(null), [issue?.id, open]);
  // The Relations row's add popover, opened by its button or by R.
  const [relationsOpen, setRelationsOpen] = useState(false);
  useEffect(() => setRelationsOpen(false), [issue?.id, open]);
  const [requestedTab, setTab] = useIssuePanelTab(issue?.id ?? null, initialTab);
  // The issue's code agent conversations (MIN-1132): the project's own, like
  // the plan. Without a tab to show, a link to one falls back to the text.
  const codeSessions = useIssueCodeSessions({
    issueId: memberIssueId, open, canWrite, requested: initialSession,
  });
  const tab = requestedTab === "code" && !codeSessions.visible ? "description" : requestedTab;
  // Remount the description editor when the description is rewritten under it
  // (dictation, or a remote write): while editing it only reads `value` and
  // commits on blur.
  const [editorKey, setEditorKey] = useState(0);
  // The description's editor document (MIN-728): what Markdown cannot carry —
  // block identities, colors, pills. `undefined` while it loads.
  // The live description (MIN-728): every editor of this issue shares one
  // document, and typing travels as steps instead of Markdown commits.
  const tPages = useTranslations("Pages");
  const liveReadyRef = useRef(false);
  const liveDescription = useDescriptionCollaboration({
    kind: "issue",
    id: issue?.id ?? null,
    userId: user?.id ?? null,
    enabled: open && !!issue && !guest,
    members,
    onRefused: () => toast.error(tPages("liveEditRefused")),
    onFatal: () => toast.error(tPages("saveFailed")),
  });
  const liveReady = liveDescription.status === "ready" && !!liveDescription.collaboration;
  // The plan is a live document of its own, opened while its tab shows.
  const livePlan = useDescriptionCollaboration({
    kind: "plan",
    id: issue?.id ?? null,
    userId: user?.id ?? null,
    enabled: open && !!issue && !guest && tab === "plan",
    members,
    onRefused: () => toast.error(tPages("liveEditRefused")),
    onFatal: () => toast.error(tPages("saveFailed")),
  });
  liveReadyRef.current = liveReady;
  // Without a live session (an older server, a failed read), the editor
  // saves Markdown with its document, as before.
  const {
    document: descriptionDocument,
    remember: rememberDescriptionDocument,
  } = useRichDocument("issue", issue?.id, {
    enabled: open && !guest && liveDescription.status === "unavailable",
  });
  const { data: githubIssueData } = useQuery<{ github_metadata?: Record<string, unknown> | null }>({
    queryKey: ["github-issue-metadata", issue?.id ?? ""],
    queryFn: async () => {
      const response = await fetch(`/api/issues/${issue?.id}`);
      if (!response.ok) throw new Error("Failed to load GitHub issue metadata");
      return response.json();
    },
    enabled: !!issue && !guest && issue.remote_provider === "github",
  });
  const githubMetadata = githubIssueData?.github_metadata ?? null;

  /**
   * Follow the REMOTE writings while the panel remains open (MIN-89).
   *
   * The rest of the panel reads `issue` directly: status, priority, plan, links
   * therefore follow the cache as soon as the real-time bridge invalidates it. The title and
   * description, they are LOCAL copies — a state for one, a value
   * read during editing by the editor for the other — sown when opening the ticket
   * and never repeated afterwards. An agent (Numo, MCP, teammate) could therefore
   * rewrite both without the screen moving, until reload.
   *
   * The rule: adopt the remote version, NEVER over a keystroke. A
   * field which has the focus, or retouched without being committed yet, keeps control.
   */
  const titleRef = useRef<HTMLTextAreaElement>(null);
  // “->” becomes “→” while typing, like in the body editor.
  const arrowTitle = useArrowField(titleRef);
  const descriptionRef = useRef<HTMLDivElement>(null);
  // Title and description read as one text on the keyboard (MIN-756).
  const titleBody = useTitleBodyLink(titleRef, descriptionRef);
  /** Ticket whose local copies below carry the version. */
  const shownFor = useRef<string | null>(null);
  /** Latest SERVER version already reflected on the screen: distinguishes a writing
      distant (to be adopted) from the echo of our own edition (already displayed). */
  const shownTitle = useRef("");
  const shownDescription = useRef("");
  /** Retouched by hand since the last sync. Without these two flags, one
      a simple round trip of the focus would recommit the outdated reflection of the field —
      i.e. would undo the edit the agent just wrote. */
  const titleEdited = useRef(false);
  const descriptionEdited = useRef(false);
  /** Live markdown of the description editor, kept current on every edit (and
      re-seeded on each mount/remount of the surface). Lets a close, a tab
      switch or a window blur commit what is on screen even though the
      editor's own blur never ran. */
  const latestDescription = useRef("");
  /** The editor document of `latestDescription`, sent with it. */
  const latestDescriptionDocument = useRef<JSONContent | null>(null);
  /** Raised when a description commit just went out: the container's blur —
      which always follows the editor's in the same event — must not remount
      the surface with the stale reflection the prop still carries. One-shot:
      consumed by the very next container blur. */
  const justCommitted = useRef(false);
  // “Custom”: the free instructions dialog that copies the prompt.
  const [customPromptOpen, setCustomPromptOpen] = useState(false);

  const { items, readState, retryRead, addComment, updateComment, deleteComment, deleteAttachment, renameAttachment } =
    useIssueTimeline(
      issue?.id ?? null,
      // The ticket bears its own birth: enough to open its timeline itself
      // when the `created` event is missing (see lib/use-issue-timeline.ts).
      issue
        ? {
            createdAt: issue.created_at,
            createdBy: issue.created_by,
            integrationId: issue.integration_id ?? null,
          }
        : null,
      issue?.project_id ?? null,
      open,
    );

  // The PR of this ticket, served on its own route: the panel also opens where
  // the board's PR provider does not exist (Pull requests page, feedback
  // board). A ticket can carry one opened by anyone.
  const pullRequest = useIssuePullRequestQuery(memberIssueId);
  // Over a board, the readiness it already read; elsewhere the card reads it.
  const prReadiness = useIssuePrReadiness(issue?.id ?? "");

  // Cycle (MIN-32): the panel reads the current cycle itself rather than
  // receiving it from each caller — the hook is gated by the user's
  // preferences, so it costs nothing when cycles are off.
  const { currentCycle, nextCycle } = useMyCycleQuery();
  const onSetIssueCycle = useCallback(
    (target: Issue, cycleId: string | null) =>
      void onUpdate(target.id, cycleMembershipPatch(cycleId, user?.id)),
    [onUpdate, user?.id]
  );
  const buildCycleActions = useCycleMenuActions(
    currentCycle?.id ?? null,
    nextCycle?.id ?? null,
    onSetIssueCycle
  );

  // Title and description: sown when the ticket is opened, then kept up to date on
  // remote writes (see refs above).
  useEffect(() => {
    if (!issue) return;
    const description = issue.description ?? "";

    // Different ticket: everything starts from him. The publisher is already going back on his side
    // (its `key` carries `issue.id`), there is only the state of the title to sow.
    if (shownFor.current !== issue.id) {
      shownFor.current = issue.id;
      shownTitle.current = issue.title;
      shownDescription.current = description;
      latestDescription.current = description;
      latestDescriptionDocument.current = null;
      justCommitted.current = false;
      titleEdited.current = false;
      descriptionEdited.current = false;
      setTitle(issue.title);
      return;
    }

    // A version that we refuse to adopt is NOT noted: it remains “in
    // waiting", and the field takes it as soon as it returns control (commitTitle for
    // the title, the blur of the container for the description).
    if (
      issue.title !== shownTitle.current &&
      !titleEdited.current &&
      document.activeElement !== titleRef.current
    ) {
      shownTitle.current = issue.title;
      setTitle(issue.title);
    }

    // The editor does not reread `value`: to adopt it is to reassemble it — the same
    // lever than dictation. So never while writing there. A live description
    // receives remote writes as steps and is never remounted for them.
    if (
      !liveReadyRef.current &&
      description !== shownDescription.current &&
      !descriptionEdited.current &&
      !descriptionRef.current?.contains(document.activeElement)
    ) {
      shownDescription.current = description;
      latestDescription.current = description;
      latestDescriptionDocument.current = null;
      setEditorKey((k) => k + 1);
    }
  }, [issue?.id, issue?.title, issue?.description]); // eslint-disable-line react-hooks/exhaustive-deps

  // The plan tab reports what its editor shows, so a ticked task moves the
  // counter at once instead of after the plan's round trip to the server.
  const [shownPlanProgress, setShownPlanProgress] = useState<PlanProgress | null>(null);
  const savedProgress = useMemo(() => planProgress(issue?.plan), [issue?.plan]);
  const progress = shownPlanProgress ?? savedProgress;
  // A plan already exists → the “plan” entries (menu ⋯, Plan tab, prompt
  // copied, Numo agent) toggle from “generate” to “verify”.
  const issueHasPlan = hasPlanTasks(issue?.plan);

  // This issue's relations, resolved to the display shape (with the other
  // issue's number) and priority-sorted. Numbers come from allIssues so a
  // filtered-out target still resolves; OBJECTIVE ends (MIN-513) carry their
  // name instead — they have no ticket number.
  const resolvedRelations = useMemo<ChipRelation[]>(() => {
    if (!issue) return [];
    const byId = new Map(allIssues.map((i) => [i.id, i]));
    const objectiveById = new Map(objectives.map((o) => [o.id, o]));
    return resolveDisplayRelationsByIssue(relations, byId, objectiveById).get(issue.id) ?? [];
  }, [issue, relations, allIssues, objectives]); // eslint-disable-line react-hooks/exhaustive-deps

  // `?pr=`: the link works for any PR, including a hand-attached one (MIN-163).
  const openPr = useCallback(() => {
    if (pullRequest) router.push(pullRequestHref(pullRequest.prId));
  }, [pullRequest, router]);

  // Context shared by the two copyable prompts (work on the ticket,
  // write your plan): resolved relationships and category names.
  const promptContext = useMemo(() => {
    if (!issue) return null;
    const titleById = new Map(allIssues.map((i) => [i.id, i.title]));
    return {
      relations: resolvedRelations.map((r) =>
        r.otherType === "objective"
          ? {
              type: r.relation,
              objective: true,
              identifier: "",
              title: r.otherName ?? "",
            }
          : {
              type: r.relation,
              objective: false,
              identifier: issueIdentifier(projectKey, r.otherNumber ?? 0),
              title: titleById.get(r.otherId) ?? "",
            }
      ),
      // Category names (IDs live on the issue, names in `categories`).
      categories: issue.category_ids
        .map((cid) => categories.find((c) => c.id === cid)?.name)
        .filter((name): name is string => !!name),
    };
  }, [issue, allIssues, resolvedRelations, categories, projectKey]);

  // An open panel offers every copy action: warm their forge context so a
  // copy never waits on it (MIN-723).
  const promptIssueId = issue?.id;
  useEffect(() => {
    if (promptIssueId) prefetchIssuePromptContext([promptIssueId]);
  }, [promptIssueId]);

  // The fields every prompt of this ticket is built from. A short prompt only
  // names the ticket, so it skips the forge read.
  const promptInput = useCallback(
    async (promptIssue: Issue): Promise<IssuePromptInput | null> => {
      if (!promptContext) return null;
      return {
        issue: promptIssue,
        projectId: promptIssue.project_id,
        projectKey,
        categories: promptContext.categories,
        relations: promptContext.relations,
        resourceCount: promptIssue.resource_count,
        ...(promptDelivery.short ? {} : await loadOneIssuePromptContext(promptIssue.id)),
      };
    },
    [promptContext, projectKey, promptDelivery.short],
  );

  // Handing the issue to an agent starts it, as copying its prompt does.
  const startIssue = useCallback(() => {
    if (issue && resolvePromptCopyAutoStart(user?.user_metadata) && shouldAutoStartOnPromptCopy(issue.status)) {
      void onUpdate(issue.id, { status: "in_progress" });
    }
  }, [issue, user?.user_metadata, onUpdate]);

  const copyPrompt = useCallback(async () => {
    if (!issue) return;
    // MIN-20: copy the prompt starts the ticket (option enabled by default,
    // can be deactivated in Account → Preferences). We only advance the statutes
    // pre-work, and the toast only signals the trip if it has taken place.
    const autoStart =
      resolvePromptCopyAutoStart(user?.user_metadata) &&
      shouldAutoStartOnPromptCopy(issue.status);
    // The copied XML must reflect the REAL state after movement: if we pass the
    // “In progress” ticket, the prompt already describes it `in_progress`, not the old one.
    const input = await promptInput(
      autoStart ? { ...issue, status: "in_progress" as const } : issue,
    );
    if (!input) return;
    const outcome = await promptDelivery.deliver(
      issuePromptFor(input, "implement", promptDelivery),
    );
    if (autoStart) void onUpdate(issue.id, { status: "in_progress" });
    announcePrompt(outcome, t(autoStart ? "promptCopiedMoved" : "promptCopied"), autoStart ? 1 : 0);
  }, [issue, promptInput, promptDelivery, user?.user_metadata, onUpdate, announcePrompt, t]);

  // “Copy prompt” from the Plan tab: the same ticket, but instructions
  // FRAMING (write the plan when it is missing, check it point by point
  // when it exists — the plan prompt toggles alone) for an agent
  // external, which will record it on the ticket via the MCP. No start
  // automatic here: planning is not starting the work.
  const copyPlanPrompt = useCallback(async () => {
    const input = issue && await promptInput(issue);
    if (!input) return;
    const outcome = await promptDelivery.deliver(issuePromptFor(input, "plan", promptDelivery));
    announcePrompt(outcome, tPlan(issueHasPlan ? "reviewPromptCopied" : "planPromptCopied"));
  }, [issue, promptInput, promptDelivery, issueHasPlan, announcePrompt, tPlan]);

  // “Check the implementation” on the copied prompt side: the CONTROL instruction
  // (reread the work against the plan and the comments, correct the real ones
  // bugs) for an external agent. No automatic start: we reread some
  // work already done, we are not starting it.
  const copyVerifyPrompt = useCallback(async () => {
    const input = issue && await promptInput(issue);
    if (!input) return;
    const outcome = await promptDelivery.deliver(issuePromptFor(input, "verify", promptDelivery));
    announcePrompt(outcome, t("verifyPromptCopied"));
  }, [issue, promptInput, promptDelivery, announcePrompt, t]);

  // New comments since the ticket's MCP agent last commented (MIN-801):
  // replies count too, since they are written to it as well.
  const followUp = useMemo(
    () => commentFollowUp(items.flatMap((item) =>
      item.kind === "comment" ? [item.comment, ...item.replies] : [])),
    [items],
  );

  // “Copy prompt for new comments”: the agent reads them through the MCP, the
  // prompt only says how many and since when. No automatic start: the ticket
  // is already under way.
  const copyCommentsPrompt = useCallback(async () => {
    const input = issue && followUp && await promptInput(issue);
    if (!input || !followUp) return;
    const outcome = await promptDelivery.deliver(
      issuePromptFor(input, "comments", { ...promptDelivery, followUp }),
    );
    announcePrompt(outcome, t("commentsPromptCopied"));
  }, [issue, promptInput, promptDelivery, followUp, announcePrompt, t]);

  // “Custom”: the instruction entered in the dialog replaces the instruction
  // ready made — the context of the ticket remains provided by minddy (block
  // <issue> of the copied prompt, or the MCP for a short one). No automatic
  // start: we do not know if this instruction is work.
  const runCustomPrompt = useCallback(
    async (instructions: string) => {
      const input = issue && await promptInput(issue);
      if (!input) return;
      const outcome = await promptDelivery.deliver(
        issuePromptFor(input, "custom", { ...promptDelivery, request: instructions }),
      );
      announcePrompt(outcome, t("promptCopied"));
    },
    [issue, promptInput, promptDelivery, announcePrompt, t]
  );

  // “Copy as prompt”: one submenu with the “plan” leaf (generate or verify,
  // depending on the ticket) and “Implement the ticket” (hook shared with the
  // board cards).
  const agentActions = useAgentMenuActions({
    hasPlan: issueHasPlan,
    onCopyPrompt: () => void copyPrompt(),
    onCopyPlanPrompt: () => void copyPlanPrompt(),
    onCopyVerifyPrompt: () => void copyVerifyPrompt(),
    onCopyCustomPrompt: () => setCustomPromptOpen(true),
    onCopyCommentsPrompt: followUp ? () => void copyCommentsPrompt() : undefined,
  });

  // Field shortcuts (S/P/E/A/L/D/O) — active while the pointer hovers the panel
  // body; the picker opens at the cursor, in the key/value section. `d` maps to
  // the due-date picker here just like on board cards (voice dictation lives on
  // `v`, so nothing needs to be freed). ⇧P doubles the menu “⋯”, as on
  // cards; the hook never triggers them during an entry (title,
  // description, comment).
  // The “Custom” dialog suspends them: it covers the panel, and a key
  // hit in there should not open a picker on the ticket below.
  const { containerProps, menuState, openField, closeMenu } = useIssueFieldShortcuts(
    open && !customPromptOpen && canWrite,
    {
      "shift+p": () => void copyPrompt(),
      // R opens the Relations row's own popover, not a menu at the cursor:
      // the panel already shows where relations are added (MIN-749).
      [RELATION_SHORTCUT_KEY]: () => setRelationsOpen(true),
    }
  );
  // The body fades out under the top bar and above the comment composer
  // whenever content scrolls past them, instead of being cut off sharply.
  const { ref: fadeRef, scrollProps: fadeScrollProps } = useScrollFade<HTMLDivElement>();
  const { ref: shortcutsRef, ...shortcutHandlers } = containerProps;
  const bodyRef = useCallback(
    (node: HTMLDivElement | null) => {
      shortcutsRef(node);
      fadeRef(node);
    },
    [shortcutsRef, fadeRef]
  );

  // ⇧C (MIN-803), on the panel or on the issue's card: the comment field.
  useCommentSurface(open && canComment && issue && tab !== "code" ? commentTarget("issue", issue.id) : null);

  // Apply a dictated patch: categories go through their own join-table
  // endpoint, everything else is one immediate issue update. Also sync the
  // local title state and remount the description editor so the new text shows.
  const applyDictated = (patch: IssueDraftPatch) => {
    if (!issue) return;
    const { category_ids, ...fields } = patch;
    const updates: IssueUpdateInput = {
      ...fields,
      ...(fields.description !== undefined
        ? { description: fields.description.trim() || null }
        : {}),
    };
    if (Object.keys(updates).length > 0) void onUpdate(issue.id, updates);
    // The dictation writes WHAT the panel displays: we note the version in passing,
    // otherwise the echo of our own patch would come back as a distant write
    // and would go up the editor a second time.
    if (fields.title !== undefined) {
      shownTitle.current = fields.title;
      titleEdited.current = false;
      setTitle(fields.title);
    }
    if (fields.description !== undefined) {
      shownDescription.current = fields.description.trim();
      latestDescription.current = fields.description.trim();
      descriptionEdited.current = false;
      setEditorKey((k) => k + 1);
    }
    if (category_ids) void onSetCategories(issue.id, category_ids);
  };

  const openMentionedIssue = useCallback(
    (projectId: string, issueId: string) => {
      if (projectId === issue?.project_id) {
        onOpenIssue(issueId);
      } else {
        openGlobalIssue(projectId, issueId);
      }
    },
    [issue?.project_id, onOpenIssue, openGlobalIssue],
  );
  // The description and the plan can cite the ticket's own resources, and
  // only those (MIN-742). Comments cite their own (components/issue-timeline).
  const { resources: issueResources } = useIssueResources(memberIssueId);
  const baseMentions = useResourceMentions(
    useDescriptionMentions(
      issue?.project_id ?? null,
      members,
      openMentionedIssue,
    ),
    issueResources,
  );
  // What this issue is tied to comes first in its "@" menu: its parent,
  // sub-issues and relations, and its due date. Its description can also
  // cite its own plan, which a click on the pill opens here.
  const mentionRelated = useMemo(() => {
    if (!issue) return [];
    const related: Array<{ type: "issue" | "objective"; id: string }> = [];
    if (issue.parent_id) related.push({ type: "issue", id: issue.parent_id });
    for (const child of allIssues) {
      if (child.parent_id === issue.id) related.push({ type: "issue", id: child.id });
    }
    for (const relation of resolvedRelations) {
      related.push({ type: relation.otherType === "objective" ? "objective" : "issue", id: relation.otherId });
    }
    return related;
  }, [issue, allIssues, resolvedRelations]);
  const mentionContext = issue
    ? { subject: "issue" as const, related: mentionRelated, dueDate: issue.due_date }
    : null;
  const mentions = useContextMentions(baseMentions, mentionContext && {
    ...mentionContext,
    plan: { issueId: issue!.id, onOpen: () => setTab("plan") },
  });
  const planMentions = useContextMentions(baseMentions, mentionContext);

  // Voice editing (Numo): dictated commands become immediate field updates.
  // The draft fallbacks are for type-safety only — the mic lives inside the
  // panel, so dictation never runs without an open issue.
  const {
    busy: numoBusy,
    onTranscript,
    reset: resetDictation,
  } = useIssueDictation({
    projectId: issue?.project_id ?? "",
    mode: "edit",
    getDraft: () => ({
      title: issue?.title ?? "",
      description: issue?.description ?? "",
      status: issue?.status ?? "backlog",
      priority: issue?.priority ?? "none",
      effort: issue?.effort ?? null,
      assignee_id: issue?.assignee_id ?? null,
      objective_id: issue?.objective_id ?? null,
      due_date: issue?.due_date ?? null,
      category_ids: issue?.category_ids ?? [],
    }),
    applyPatch: applyDictated,
  });

  // A different ticket (or a closed panel) = a fresh dictation session: drop
  // the history and abort any in-flight request.
  useEffect(() => {
    resetDictation();
  }, [issue?.id, resetDictation]); // eslint-disable-line react-hooks/exhaustive-deps

  // A take being transcribed (the audio is gone, the text is not
  // income): with the Numo suite, this is the window where closing loses dictation.
  const [transcribing, setTranscribing] = useState(false);
  const pendingWrites = useRef(new Set<Promise<boolean>>());
  useAppTabDeparture(async () => {
    if (!open) return true;
    if (transcribing || numoBusy) {
      toast.info(t("dictationInFlight"), { id: "dictation-in-flight" });
      return false;
    }
    // A field that has not blurred yet still holds uncommitted text: flush it
    // rather than refuse the departure — the text is the user's, committing
    // it is what they intend (refusing used to wedge the tab switch instead).
    commitPendingEditsRef.current();
    // A live description's typing must have reached the server (MIN-728).
    const [saved, liveSaved] = await Promise.all([
      Promise.all(pendingWrites.current),
      liveDescription.flush(),
      livePlan.flush(),
    ]).then(([written, description, plan]) => [written, description && plan] as const);
    return saved.every(Boolean) && liveSaved && !titleEdited.current && !descriptionEdited.current;
  });
  const handleOpenChange = (next: boolean) => {
    // Dictation edits THIS ticket: the transcript, then the Numo patch, goes there
    // land. Closing them now would throw them away — we refuse, saying so (a
    // Escape without effect would pass for a failure).
    if (!next && (transcribing || numoBusy)) {
      toast.info(t("dictationInFlight"), { id: "dictation-in-flight" });
      return;
    }
    // Closing must not discard what is on screen: Escape, ✕ and Radix's
    // outside dismissal can all run without the editor's blur ever firing.
    // Commit first — the flags clear, so remote adoption resumes cleanly.
    if (!next) commitPendingEditsRef.current();
    onOpenChange(next);
  };

  // ── Editable fields: write + commit ─────────────────────────────────────
  // Defined unconditionally (before the panel's early return) so the close
  // handler and the window-blur listener below can always reach them; every
  // one of them no-ops without an open ticket.

  const patch = async (updates: IssueUpdateInput) => {
    if (!issue) return false;
    const write = onUpdate(issue.id, updates).then((saved) => {
      if (saved) return true;
      // Keep failed text edits recoverable instead of accepting a tab departure.
      if (updates.title !== undefined) titleEdited.current = true;
      if (updates.description !== undefined) descriptionEdited.current = true;
      return false;
    });
    pendingWrites.current.add(write);
    try { return await write; }
    finally { pendingWrites.current.delete(write); }
  };

  // Parent / sub-issue links from the relation menus (MIN-804): the write
  // lands on whichever end becomes the sub-issue.
  const setParentLink = (kind: HierarchyRelation, targetId: string) => {
    if (!issue) return;
    for (const { issueId, parent_id } of hierarchyPatches(kind, [issue], targetId, allIssues)) {
      if (issueId === issue.id) void patch({ parent_id });
      else void onUpdate(issueId, { parent_id });
    }
  };

  const commitTitle = () => {
    if (!issue) return;
    const trimmed = title.trim();
    // The field only lost focus, without a strike. If an agent has
    // renamed the ticket in the meantime, it is HIS title that is valid: ours is not
    // only a reflection, and recommitting it would undo its modification.
    if (!titleEdited.current) {
      if (trimmed !== issue.title) setTitle(issue.title);
      return;
    }
    titleEdited.current = false;
    if (trimmed && trimmed !== issue.title) {
      shownTitle.current = trimmed;
      void patch({ title: trimmed });
    } else if (!trimmed) setTitle(issue.title);
  };

  const commitDescription = (markdown: string, content?: JSONContent | null) => {
    // Same caveat as for the title: a blur without typing does not rewrite anything.
    if (!issue || !descriptionEdited.current) return;
    descriptionEdited.current = false;
    const next = markdown.trim() || null;
    if (next === (issue.description ?? null)) return;
    shownDescription.current = next ?? "";
    justCommitted.current = true;
    // With its document, the server derives the Markdown from it (MIN-728).
    if (next && content) {
      rememberDescriptionDocument(content);
      void patch({ description: next, description_doc: content });
    } else {
      void patch({ description: next });
    }
  };

  /** Commit the description that is on screen, whether or not the editor ever
      blurred (Escape, ✕, tab switch, window blur all skip its blur). */
  const commitDescriptionNow = () => {
    commitDescription(latestDescription.current, latestDescriptionDocument.current);
  };

  /** Flush both editable fields. Clears the edited flags, so remote adoption
      (MIN-89) resumes immediately after. */
  const commitPendingEdits = () => {
    commitTitle();
    commitDescriptionNow();
  };
  const commitPendingEditsRef = useRef(commitPendingEdits);
  commitPendingEditsRef.current = commitPendingEdits;

  // Leaving the window (⌘-tab, another application, a native menu) blurs
  // nothing inside the page: an in-progress edit would linger uncommitted, and
  // worse, keep the edited flags raised — which suppresses remote adoption
  // (MIN-89), so Numo's or a teammate's rewrite stayed invisible until the
  // panel was reopened. Commit on the way out; real time then flows again.
  const dictationInFlightRef = useRef(false);
  dictationInFlightRef.current = transcribing || numoBusy;
  useEffect(() => {
    const commitOnWindowBlur = () => {
      if (dictationInFlightRef.current) return;
      commitPendingEditsRef.current();
    };
    window.addEventListener("blur", commitOnWindowBlur);
    return () => window.removeEventListener("blur", commitOnWindowBlur);
  }, []);

  // Match the card's relation targets: exclude self and direct links of the
  // selected type; closed tickets stay eligible (sorted last), and inherited
  // objective links remain eligible.
  const relationCandidates = useMemo(() => {
    if (!issue || !relationType) return [];
    if (isHierarchyRelation(relationType)) return hierarchyCandidates(relationType, [issue], allIssues);
    const linked = new Set(resolvedRelations
      .filter((r) => !r.inheritedObjectiveId && r.relation === relationType && r.otherType !== "objective")
      .map((r) => r.otherId));
    return allIssues.filter((target) => target.project_id === issue.project_id &&
      target.id !== issue.id && !linked.has(target.id));
  }, [issue, relationType, resolvedRelations, allIssues]);
  const relationObjectiveCandidates = useMemo(() => {
    if (!issue || !relationType || isHierarchyRelation(relationType)) return [];
    const linked = new Set(resolvedRelations
      .filter((r) => !r.inheritedObjectiveId && r.relation === relationType && r.otherType === "objective")
      .map((r) => r.otherId));
    return closedObjectivesLast(objectives.filter((target) => target.project_id === issue.project_id &&
      !linked.has(target.id)));
  }, [issue, relationType, resolvedRelations, objectives]);

  // Stable handlers and context for the memoized sections below (property
  // pickers, relations, activity, composer): the panel re-renders for each of
  // its queries, and those sections then keep their render (MIN-875).
  const setStatus = useStableCallback((status: IssueUpdateInput["status"]) => void patch({ status }));
  const setPriority = useStableCallback((priority: IssueUpdateInput["priority"]) => void patch({ priority }));
  const setEffort = useStableCallback((effort: IssueUpdateInput["effort"]) => void patch({ effort }));
  const setAssignee = useStableCallback((assignee_id: IssueUpdateInput["assignee_id"]) => void patch({ assignee_id }));
  const setObjective = useStableCallback((objective_id: IssueUpdateInput["objective_id"]) => void patch({ objective_id }));
  const setDueDate = useStableCallback((due_date: IssueUpdateInput["due_date"]) => void patch({ due_date }));
  const setRecurrence = useStableCallback((next: IssueUpdateInput) => void patch(next));
  const setCategories = useStableCallback((ids: string[]) => {
    if (!issue) return;
    void onSetCategories(issue.id, ids);
  });
  const setParentLinkStable = useStableCallback(setParentLink);
  // The sub-issues menu's "Add an existing sub-issue": the panel's relation
  // picker on the `parent_of` step, which lists only the tickets the one-level
  // nesting accepts (lib/issue-hierarchy.ts).
  const openAddExistingSubIssue = useStableCallback(() => setRelationType("parent_of"));
  const reply = useStableCallback((parentId: string, body: string, mentions: Parameters<typeof addComment>[1], attachments: Parameters<typeof addComment>[3]) =>
    addComment(body, mentions, parentId, attachments));
  const compose = useStableCallback((body: string, mentions: Parameters<typeof addComment>[1], attachments: Parameters<typeof addComment>[3]) =>
    addComment(body, mentions, null, attachments));
  const activityContext = useMemo(() => ({
    members,
    objectives,
    categories,
    issues: allIssues,
    projectKey,
  }), [members, objectives, categories, allIssues, projectKey]);
  const gitAvailable = useGitAvailable();

  if (!issue) return null;

  const isChild = !!issue.parent_id;
  const parent = issue.parent_id
    ? allIssues.find((i) => i.id === issue.parent_id) ?? null
    : null;

  const handleDelete = async () => {
    if (!(await onDelete(issue.id))) return;
    toast.success(t("issueDeletedToast"));
    onOpenChange(false);
  };

  const menuActions = buildIssueMenuActions({
    issue,
    projectKey,
    agentActions,
    pr: pullRequest,
    hasObjectives: objectives.length > 0,
    onSelectRelation: setRelationType,
    hierarchyRelations: readOnly
      ? undefined
      : HIERARCHY_RELATIONS.filter((kind) => hierarchyAvailable(kind, [issue], allIssues)),
    onOpenField: (field) => {
      if (menuPointerRef.current) openField(field, menuPointerRef.current);
    },
    extraActions: buildCycleActions(issue),
    onDelete: () => setConfirmDelete(true),
    // Commits only reach an issue through a linked repository.
    onLinkCommit: !readOnly && gitLink.link ? () => setLinkCommitOpen(true) : undefined,
    readOnly,
  });

  const identifier = issueIdentifier(projectKey, issue.number);
  const codeBranch = suggestedBranchName(identifier, issue.title);
  const buildIssue = () => {
    commitDescriptionNow();
    setTab("code");
    void codeSessions.build({
      issueId: issue.id,
      projectId: issue.project_id,
      branch: codeBranch,
      prompt: buildShortIssuePrompt({ identifier }, "implement"),
      onStarted: startIssue,
    });
  };
  // An open conversation takes the tab's height and scrolls by itself.
  const codeFillsPanel = tab === "code" && codeSessions.view.kind !== "list";

  // The git tutorial does the next step from where the project stands: with a
  // repository linked, the branch name that ties work to this issue; without
  // one, the owner goes and links it, when this instance offers GitHub or
  // GitLab (MIN-863). A member of a project without a repository can do
  // neither, so the tutorial waits for the link.
  const copyBranchAction = gitLink.link
    ? menuActions.find((action) => action.id === "copy-branch-name")
    : undefined;
  const gitTutorialAction: FeatureTutorialAction | undefined = copyBranchAction?.onSelect
    ? { label: tPr("copyBranch"), run: copyBranchAction.onSelect }
    : !gitLink.link && gitLink.isOwner && gitAvailable
      ? {
          label: tTutorials("gitLinkRepository"),
          run: () => router.push(`${projectPath(issue.project_id)}/settings?tab=git`),
        }
      : undefined;

  return (
    <>
      {/* The open ticket names the tab — “MIN-42 · Fix Redirect”.
          Neither the page nor a layout can do this: the ticket lives in a
          search parameter, not in a route. */}
      {open && (
        <DocumentTitle
          title={`${issueIdentifier(projectKey, issue.number)} · ${issue.title} · ${siteName}`}
        />
      )}
      <SidePanel open={open} onOpenChange={handleOpenChange}>
        <SidePanelContent
          data-comment-surface
          onInteractOutside={keepOverlayOpenForPopper}
          // Radix moves focus to the first tabbable element when the panel
          // opens; here that's the Dictate button, whose tooltip then pops up.
          // Suppress the open-autofocus so nothing is focused on open.
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {/* Header: parent → identifier · agent state · dictate · more · close */}
          <div data-mobile-sheet-header className="flex shrink-0 items-center justify-between gap-4 px-6 pt-5 pb-3">
            <div className="flex min-w-0 items-center gap-1">
              <IssueParentMenu
                key={issue.id}
                parentId={parent?.id ?? null}
                projectId={issue.project_id}
                parentIdentifier={parent ? issueIdentifier(projectKey, parent.number) : null}
                onOpenParent={() => parent && onOpenIssue(parent.id)}
                onUnlink={readOnly ? undefined : () => patch({ parent_id: null })}
              />
              <SidePanelTitle asChild>
                <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-lg font-semibold tracking-tight">
                  <IntegrationIndicator issue={issue} iconClassName="size-4" />
                  <RemoteIssueIndicator issue={issue} iconClassName="size-4" />
                  {issueIdentifier(projectKey, issue.number)}
                </span>
              </SidePanelTitle>
              {/* A PR to reread: the only state that deserves the header —
                  the rest is in the “⋯” menu. */}
              <IssuePrChip pr={pullRequest} readiness={prReadiness} onOpenPr={openPr} />
              {/* Voice editing — Numo turns dictated commands into field updates */}
              {readOnly ? null : numoBusy ? (
                <>
                  <span
                    className="inline-flex size-8 shrink-0 items-center justify-center"
                    aria-hidden
                  >
                    <NumoIcon
                      state="thinking"
                      className="size-5 text-primary animate-in fade-in duration-300"
                    />
                  </span>
                  <span className="sr-only" role="status">
                    {t("numoUpdating")}
                  </span>
                </>
              ) : (
                <DictateButton
                  context="issue_form"
                  onTranscription={onTranscript}
                  tooltipLabel={t("dictateEditTooltip")}
                  shortcutKey="mod+shift+d"
                  onProcessingChange={setTranscribing}
                />
              )}
            </div>
            <div data-mobile-sheet-header-actions className="-mr-1.5 flex items-center gap-0.5">
              {/* The Code tab carries its own. */}
              {codeSessions.canStart && tab !== "code" && (
                <Button type="button" variant="outline" size="sm" className="mr-1" onClick={buildIssue}>
                  {tCode("build")}
                </Button>
              )}
              {menuActions.length > 0 && !guest && (
              <FeatureTutorial
                id="git-link"
                enabled={open && canWrite && gitTutorialAction !== undefined}
                // The Plan tab's tutorial is on this panel too, under the same
                // condition: this one opens right behind it.
                after="issue-plan"
                align="end"
                action={gitTutorialAction}
              >
              <IssueActionsMenu
                key={issue.id}
                actions={menuActions}
                searchable
                onOpenChange={(nextOpen) => {
                  if (!nextOpen) return;
                  const rect = moreButtonRef.current?.getBoundingClientRect();
                  if (rect) menuPointerRef.current = { x: rect.left, y: rect.bottom };
                }}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("moreActionsAriaLabel")}
                    ref={moreButtonRef}
                    className="rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <HugeiconsIcon icon={MoreHorizontalIcon} />
                  </Button>
                }
              />
              </FeatureTutorial>
              )}
              <SidePanelClose asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={tCommon("close")}
                  shortcut={["Esc"]}
                  className="rounded-full text-muted-foreground hover:text-foreground"
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                </Button>
              </SidePanelClose>
            </div>
          </div>

          <SidePanelBody
            ref={bodyRef}
            className={cn("flex flex-col gap-4 pt-0", codeFillsPanel && "min-h-0 overflow-hidden pb-0")}
            {...shortcutHandlers}
            {...fadeScrollProps}
          >
            <AutoTextarea
              ref={arrowTitle.ref}
              value={title}
              readOnly={readOnly}
              onChange={(e) => {
                titleEdited.current = true;
                setTitle(arrowTitle.read(e));
              }}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                titleBody.onTitleKeyDown(e);
              }}
              className="w-full shrink-0 title-field bg-transparent text-2xl leading-tight font-semibold outline-none placeholder:text-muted-foreground/50"
              placeholder={t("titlePlaceholder")}
            />

            {/* The automation chain, when there is one (MIN-147). Under the
                title and not in the header: it is not a one-line report,
                it’s a work in progress with two gestures to offer. She
                hides by itself when the chain is finished.
                NOT behind `agentsEnabled`: a string that EXISTS is a fact,
                and the case which most deserves to be shown is precisely that
                of a chain stopped FOR FAULT of linked deposit. */}


            <Tabs
              className={cn(codeFillsPanel && "min-h-0 flex-1")}
              value={tab}
              onValueChange={(v) => {
                // Radix activates a tab on mousedown — BEFORE the browser moves
                // focus, so the description editor unmounts without its blur
                // ever firing. Commit what is on screen first.
                if (v !== tab) commitDescriptionNow();
                setTab(v as IssuePanelTab);
              }}
            >
              <TabsList variant="line" className={cn(TAB_LIST_DENSE, "-translate-x-3")}>
                <TabsTrigger value="description" className={TAB_TRIGGER_DENSE}>
                  {tPlan("tabDescription")}
                </TabsTrigger>
                {/* The plan stays inside the project (MIN-1060). */}
                {!guest && (
                <FeatureTutorial
                  id="issue-plan"
                  enabled={open && canWrite}
                  action={{
                    label: promptLabel(tPlan("copyPlanPrompt")),
                    run: () => {
                      setTab("plan");
                      void copyPlanPrompt();
                    },
                  }}
                >
                  <TabsTrigger value="plan" className={cn(TAB_TRIGGER_DENSE, "gap-1.5")}>
                    {tPlan("tabPlan")}
                    {progress.total > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {progress.done}/{progress.total}
                      </span>
                    )}
                  </TabsTrigger>
                </FeatureTutorial>
                )}
                {codeSessions.visible && (
                  <TabsTrigger value="code" className={TAB_TRIGGER_DENSE}>
                    {tCode("tab")}
                  </TabsTrigger>
                )}
              </TabsList>

              {codeSessions.visible && (
                <TabsContent
                  value="code"
                  className={cn("-mx-6", codeFillsPanel ? "mt-2 flex min-h-0 flex-1 flex-col" : "mt-4")}
                >
                  <IssueCodeSessions
                    state={codeSessions}
                    projectId={issue.project_id}
                    issueId={issue.id}
                    branch={codeBranch}
                    onBuild={buildIssue}
                    onBuildStarted={startIssue}
                  />
                </TabsContent>
              )}

              <TabsContent value="plan" className="mt-4">
                <IssuePlan
                  key={issue.id}
                  issueId={issue.id}
                  projectId={issue.project_id}
                  plan={issue.plan}
                  live={livePlan}
                  mentions={planMentions}
                  readOnly={readOnly}
                  onCommit={(plan) => void patch({ plan })}
                  // Copyable prompts serve the user's own coding agent.
                  onCopyPrompt={() => void copyPlanPrompt()}
                  onCopyImplementPrompt={() => void copyPrompt()}
                  onCopyVerifyPrompt={() => void copyVerifyPrompt()}
                  onProgressChange={setShownPlanProgress}
                />
              </TabsContent>

              <TabsContent value="description" className="mt-4 flex flex-col gap-6">
                {/* The container serves as a focus marker: as long as the cursor is
                    IN the editor, distant writing does not bring it up — and
                    when it comes out, the publisher takes the version in
                    waiting (the blur doesn't change anything else: without typing, nothing
                    is not committed, so nothing would retrigger the effect). */}
                <div
                  ref={descriptionRef}
                  onBlur={() => {
                    // A commit just went out in this same event (the editor's
                    // blur fires before this container's): the prop still
                    // carries the pre-edit reflection, and remounting with it
                    // would wipe what the user just wrote. Skip exactly one
                    // adoption — the next blur re-arms it.
                    if (justCommitted.current) {
                      justCommitted.current = false;
                      return;
                    }
                    const description = issue.description ?? "";
                    if (
                      descriptionEdited.current ||
                      description === shownDescription.current
                    ) {
                      return;
                    }
                    shownDescription.current = description;
                    latestDescription.current = description;
                    setEditorKey((k) => k + 1);
                  }}
                >
                  {liveDescription.status === "loading" ||
                  (!liveReady && descriptionDocument === undefined) ? (
                    // The description, formatted, while its live session
                    // loads: the live editor then takes its place in the same
                    // frame, never the raw Markdown first.
                    <DeferredDocumentEditor
                      key={`${issue.id}:preview`}
                      mentions={mentions}
                      value={issue.description ?? ""}
                      placeholder={t("descriptionPlaceholder")}
                      readOnly
                    />
                  ) : liveReady ? (
                    <DeferredDocumentEditor
                      key={`${issue.id}:live`}
                      mentions={mentions}
                      value={issue.description ?? ""}
                      uploadScope={`projects/${issue.project_id}`}
                      onLeaveTop={titleBody.leaveBody}
                      document={liveDescription.doc}
                      collaboration={liveDescription.collaboration}
                      placeholder={
                        readOnly ? t("descriptionEmptyReadOnly") : t("descriptionPlaceholder")
                      }
                      readOnly={readOnly}
                    />
                  ) : (
                  <DeferredDocumentEditor
                    key={`${issue.id}:${editorKey}`}
                    mentions={mentions}
                    value={issue.description ?? ""}
                    uploadScope={`projects/${issue.project_id}`}
                    onLeaveTop={titleBody.leaveBody}
                    document={descriptionDocument}
                    onCommit={commitDescription}
                    // Live markdown on every edit: a close (Escape, ✕, outside
                    // click), a tab switch or a window blur can all skip the
                    // editor's blur — the flush reads this instead.
                    onChange={(markdown, content) => {
                      latestDescription.current = markdown;
                      latestDescriptionDocument.current = content;
                    }}
                    onEdit={() => {
                      descriptionEdited.current = true;
                    }}
                    placeholder={
                      readOnly ? t("descriptionEmptyReadOnly") : t("descriptionPlaceholder")
                    }
                    readOnly={readOnly}
                  />
                  )}
                </div>

                {/* Key/value properties — borderless, like the issue cards.
                    Attachments and relations are rows of this table too: each
                    puts its control on the value side and lists its content
                    right under the row, so they read as properties of the
                    ticket rather than sections of their own. */}
                <div className="flex flex-col">
                  {/* A disabled fieldset disables every value picker at once
                      for readers, while the rows keep showing their values. */}
                  <fieldset disabled={readOnly} className="m-0 flex min-w-0 flex-col border-0 p-0">
                  <PropertyRow label={tField("status")}>
                    <StatusValue
                      value={issue.status}
                      onChange={setStatus}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("priority")}>
                    <PriorityValue
                      value={issue.priority}
                      onChange={setPriority}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("effort")}>
                    <EffortValue
                      value={issue.effort}
                      onChange={setEffort}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("assignee")}>
                    <AssigneeValue
                      value={issue.assignee_id}
                      members={members}
                      smartAssign={smartAssignFillsEmptyAssignee(
                        issueProject,
                        {
                          status: issue.status,
                          assigneeId: issue.assignee_id,
                          createdAt: issue.created_at,
                        },
                      )}
                      onChange={setAssignee}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("categories")}>
                    <CategoryValue
                      categories={categories}
                      projectId={issue.project_id}
                      value={issue.category_ids}
                      onChange={setCategories}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("objectiveLinked")}>
                    <ObjectiveValue
                      value={issue.objective_id}
                      objectives={objectives}
                      projectId={issue.project_id}
                      onChange={setObjective}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("dueDate")}>
                    <DueDateValue
                      value={issue.due_date}
                      onChange={setDueDate}
                      recurrence={issue.recurrence}
                      recurrenceInterval={issue.recurrence_interval}
                      onRecurrenceChange={setRecurrence}
                    />
                  </PropertyRow>
                  </fieldset>

                  <RelationsSection
                    issue={issue}
                    relations={resolvedRelations}
                    allIssues={allIssues}
                    objectives={objectives}
                    projectKey={projectKey}
                    onOpenIssue={onOpenIssue}
                    onAddRelation={onAddRelation}
                    onRemoveRelation={onRemoveRelation}
                    onSetParent={setParentLinkStable}
                    readOnly={readOnly}
                    addOpen={relationsOpen}
                    onAddOpenChange={setRelationsOpen}
                  />

                  {/* Resources and code work are the project's own: the guest
                      of a shared view (MIN-1060) is shown neither. */}
                  {!guest && (
                  <IssueResourcesSection
                    issueId={issue.id}
                    projectId={issue.project_id}
                    readOnly={readOnly}
                  />
                  )}

                  {!guest && (
                  <IssueCodeWorkSection
                    issueId={issue.id}
                    projectId={issue.project_id}
                    members={members}
                    readOnly={readOnly}
                  />
                  )}

                  {githubMetadata && (
                    <div className="border-t border-border/60 px-3 py-3 text-sm">
                      <p className="font-medium">{t("githubMetadataTitle")}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("githubMetadataHint")}
                      </p>
                      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
                        {typeof githubMetadata.author_login === "string" && (
                          <>
                            <dt>{t("githubAuthor")}</dt>
                            <dd className="text-foreground">@{githubMetadata.author_login}</dd>
                          </>
                        )}
                        {typeof githubMetadata.state_reason === "string" && (
                          <>
                            <dt>{t("githubStateReason")}</dt>
                            <dd className="text-foreground">{githubMetadata.state_reason}</dd>
                          </>
                        )}
                        {typeof githubMetadata.locked === "boolean" && (
                          <>
                            <dt>{t("githubLocked")}</dt>
                            <dd className="text-foreground">
                              {githubMetadata.locked ? t("githubYes") : t("githubNo")}
                            </dd>
                          </>
                        )}
                        {isGithubMetadataObject(githubMetadata.milestone) && (
                          <>
                            <dt>{t("githubMilestone")}</dt>
                            <dd className="text-foreground">
                              {githubMilestoneValue(githubMetadata.milestone)}
                            </dd>
                          </>
                        )}
                      </dl>
                      <details className="mt-3">
                        <summary className="text-xs text-muted-foreground">
                          {t("githubRawMetadata")}
                        </summary>
                        <pre
                          tabIndex={0}
                          role="region"
                          aria-label={t("githubRawMetadata")}
                          className="mt-2 max-h-48 overflow-auto rounded bg-muted p-2 text-xs focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          {JSON.stringify(githubMetadata, null, 2)}
                        </pre>
                      </details>
                    </div>
                  )}
                </div>

                {!isChild && (
                  <SubIssuesSection
                    issue={issue}
                    allIssues={allIssues}
                    projectKey={projectKey}
                    onOpenIssue={onOpenIssue}
                    onAddExisting={openAddExistingSubIssue}
                    readOnly={readOnly}
                  />
                )}

                <IssueActivity
                  readState={readState}
                  onRetryRead={retryRead}
                  items={items}
                  ctx={activityContext}
                  currentUserId={user?.id ?? null}
                  projectId={issue.project_id}
                  onReply={reply}
                  onEditComment={updateComment}
                  onDeleteComment={deleteComment}
                  onDeleteAttachment={deleteAttachment}
                  onRenameAttachment={renameAttachment}
                  canComment={canComment}
                  canModerate={canWrite}
                />
              </TabsContent>
            </Tabs>
          </SidePanelBody>

          {/* The panel menu's Relations entry: the ⌘K palette on the
              targets of the chosen type (MIN-844). */}
          {open && relationType ? (
            <RelationPalettePicker
              scope={`panel-menu-relations:${issue.id}`}
              step={relationType}
              issues={relationCandidates}
              objectives={relationObjectiveCandidates}
              projectKey={projectKey}
              projectId={issue.project_id}
              onPickIssue={(type, targetId) => {
                if (isHierarchyRelation(type)) setParentLink(type, targetId);
                else onAddRelation(issue.id, type, targetId, { targetType: "issue" });
                setRelationType(null);
              }}
              onPickObjective={(type, objectiveId) => {
                if (!isHierarchyRelation(type)) onAddRelation(issue.id, type, objectiveId, { targetType: "objective" });
                setRelationType(null);
              }}
              onClose={() => setRelationType(null)}
            />
          ) : null}

          <IssueShortcutMenu
            state={menuState}
            onClose={closeMenu}
            issue={issue}
            members={members}
            categories={categories}
            objectives={objectives}
            onUpdate={(updates) => void patch(updates)}
            onSetCategories={(ids) => void onSetCategories(issue.id, ids)}
          />

          {/* The Code tab has its own composer. */}
          {canComment && tab !== "code" && (
            <SidePanelFooter data-keyboard-dock className="border-t-0 pt-3">
              {/* One column of its own: on the mobile layout the sheet stacks a
                footer's direct children as actions (reversed, full-width pills),
                which put the follow-up button under or beside the composer. */}
              <div className="flex w-full flex-col gap-2">
                <CommentFollowUpButton followUp={followUp} onCopy={copyCommentsPrompt} />
                {/* Mentions are worth a word once someone else is in the project. */}
                <FeatureTutorial id="mentions" enabled={open && members.length >= 2} side="top">
                  <CommentComposer
                    members={members}
                    projectId={issue.project_id}
                    commentTarget={commentTarget("issue", issue.id)}
                    onSubmit={compose}
                  />
                </FeatureTutorial>
              </div>
            </SidePanelFooter>
          )}

          {/* Numo takes over the dictation: the border highlights the edge of the panel
            while working — same signal as the Numo “thinking” icon
            which replaces the mic in the header. */}
          <AgentBeamOverlay active={numoBusy} />
        </SidePanelContent>
      </SidePanel>

      <CustomPromptDialog
        open={customPromptOpen}
        onOpenChange={setCustomPromptOpen}
        onSubmit={(instructions) => {
          void runCustomPrompt(instructions);
        }}
      />

      {issue && (
        <LinkCommitDialog issueId={issue.id} open={linkCommitOpen} onOpenChange={setLinkCommitOpen} />
      )}
      <ConfirmDeleteDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("deleteDialogTitle", { title: issue.title })}
        description={t("deleteDialogDescription", { days: TRASH_RETENTION_DAYS })}
        confirmLabel={tCommon("moveToTrash")}
        cancelLabel={tCommon("cancel")}
        onConfirm={handleDelete}
      />
    </>
  );
}

function isGithubMetadataObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function githubMilestoneValue(milestone: Record<string, unknown>): ReactNode {
  const title = typeof milestone.title === "string" ? milestone.title : null;
  const dueOn = typeof milestone.due_on === "string" ? milestone.due_on : null;
  return title || dueOn ? <MetaList items={[title, dueOn]} /> : "—";
}
