"use client";

import { MobileContentHeader } from "@/components/mobile-content-header";
import { MobileHeaderActions } from "@/components/mobile-header-actions";
import { PAGE_HEADING_GAP, PAGE_SCROLL, PAGE_TITLE_FIELD } from "@/components/page-heading";
import { issueHref, projectPath, resolveIssueRef } from "@/lib/app-urls";
import { TruncatedText } from "@/components/ui/truncated-text";
import { CollectionFilterMenu } from "@/components/collection-filter-items";
import { matchesCollectionFilters } from "@/lib/collection-filters";
import { useCollectionFilters } from "@/lib/use-collection-filters";
import { useIntegrationsQuery } from "@/lib/use-integrations-query";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";

import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, CircleDotDashedIcon as CircleDotDashed, Copy01Icon, CheckIcon, Delete02Icon, CheckmarkCircle02Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { TRASH_RETENTION_DAYS } from "@/lib/trash-retention";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppTabRouteBoundary, useAppTabRoute } from "@/lib/app-tab-route-context";
import { useTranslations, useFormatter } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyScene } from "@/components/empty-scene";
import { AppContentHeader, APP_CONTENT_HEADER_LEADING_INSET } from "@/components/app-content-header";
import { ProjectShareButton } from "@/components/project-share-button";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { IntegrationIndicator } from "@/components/integration-indicator";
import { RemoteIssueIndicator } from "@/components/remote-issue-indicator";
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
import { IssueCardPriority } from "@/components/issue-card-face";
import { IssueActivity, CommentComposer } from "@/components/issue-timeline";
import { commentTarget, useCommentSurface } from "@/lib/comment-focus";
import { BulkIssueActions, BulkIssueActionsPresence } from "@/components/bulk-issue-actions";
import { AskNumoProvider, useAskNumoTarget } from "@/lib/ask-numo-context";
// Deferred editor: keeps tiptap (~1.5 MB) out of the triage route —
// see components/editor/document-editor-lazy.tsx. Loaded at mount by TriagePage.
import {
  LazyDocumentEditor,
  useDocumentEditorForFirstContent,
} from "@/components/editor/document-editor-lazy";
import { useDescriptionMentions } from "@/lib/use-mention-sources";
import { useResourceMentions } from "@/lib/use-resource-mentions";
import { useIssueResources } from "@/lib/use-issue-resources";
import { AutoTextarea } from "@/components/auto-textarea";
import { useTitleBodyLink } from "@/lib/use-title-body-link";
import { CommentEditor, extractMentions } from "@/components/editor/comment-editor";
import { keepOverlayOpenForPopper } from "@/lib/overlay-dismiss";
import { useRichDocument } from "@/lib/use-rich-document";
import { useDescriptionCollaboration } from "@/lib/use-description-collaboration";
// This page shows an editor on first paint (MIN-875): the description
// stream module ships with the route, as before, instead of downloading
// after hydration where it competes with the page's reads on a slow link.
// Routes that open no editor at load (/all, the board) load it on demand
// (lib/use-description-collaboration.ts).
import "@/lib/description-collaboration-stream";
import { IssuePalettePicker } from "@/components/issue-palette-picker";
import { useIssuePropertyMenuActions } from "@/components/issue-property-menu-actions";
import { addCommentApi } from "@/lib/comments-api";
import { useAuth } from "@/lib/auth-context";
import { useProjectLookup } from "@/lib/use-project-lookup";
import { ProjectUnavailable } from "@/components/project-unavailable";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { useIssuesQuery } from "@/lib/use-issues-query";
import { useMembersQuery } from "@/lib/use-members-query";
import { useCategoriesQuery } from "@/lib/use-categories-query";
import { useObjectivesQuery } from "@/lib/use-objectives-query";
import { useIssueTimeline } from "@/lib/use-issue-timeline";
import { useIssueRelationsQuery } from "@/lib/use-issue-relations-query";
import { resolveRelations } from "@/lib/relation-constants";
import { promptRelations } from "@/lib/issue-prompt";
import { useBulkSelectionActions } from "@/lib/use-bulk-selection-actions";
import { issueIdentifier } from "@/lib/issue-constants";
import {
  useAssistantContext,
  useAssistantPanelActions,
} from "@/lib/assistant-panel-context";
import { issuesPageContext } from "@/lib/assistant-issue-context";
import { PageScroll } from "@/components/page-scroll";
import { secondarySelectionId, triageSelectionItems } from "@/lib/secondary-view-selection";
import type { Issue, IssueUpdateInput } from "@/lib/types";

/** Linear-style triage: pending issues on the left, full issue view on the
 *  right where the fields get configured before the issue is accepted onto
 *  the board (→ backlog), declined (→ canceled) or marked as a duplicate. */
export default function TriageRoute() {
  return <AppTabRouteBoundary><TriagePage /></AppTabRouteBoundary>;
}

export function TriagePage({ browse }: { browse?: SidebarBrowseTarget } = {}) {
  const t = useTranslations("Triage");
  const mobile = useMobileLayout() === true;
  const tField = useTranslations("Field");
  const tIssueUI = useTranslations("IssueUI");
  const tAction = useTranslations("CommandPaletteActions");
  const propertyActions = useIssuePropertyMenuActions();
  const tCommon = useTranslations("Common");
  const tIssue = useTranslations("Issue");
  const tPicker = useTranslations("Picker");
  const format = useFormatter();
  // The opened issue's description is first content: load the editor now.
  useDocumentEditorForFirstContent();
  const { projectId: routeProjectId, pathname, searchParams } = useAppTabRoute();
  const projectId = routeProjectId!;
  const router = useRouter();
  const rawIssueParam = searchParams.get("issue");
  const { user } = useAuth();

  // "Project not found" only once a fresh list confirms it (MIN-937).
  const projectLookup = useProjectLookup(projectId);
  const { project } = projectLookup;
  // Project readers (MIN-693) read the triage queue without deciding on it.
  const { canWrite, canComment } = useProjectCapabilities(projectId);
  const readOnly = !canWrite;

  const { issues, loading, updateIssue, deleteIssue, setCategories } =
    useIssuesQuery(projectId);
  // The route resolved its project under the viewer's RLS (projects/[id]/layout.tsx):
  // members are read with the issues, not after the project list (MIN-875).
  const { members } = useMembersQuery(projectId, true);
  const { categories } = useCategoriesQuery(projectId);
  const { objectives } = useObjectivesQuery(projectId);
  const { integrations } = useIntegrationsQuery(projectId);
  const [properties, setProperties] = useCollectionFilters(pathname, searchParams, !!browse);
  const { relations, addRelation } = useIssueRelationsQuery(projectId);
  const mentions = useDescriptionMentions(projectId, members);
  const { openIntent } = useAssistantPanelActions();

  const triageIssues = useMemo(() => triageSelectionItems(issues), [issues]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useMobileCollectionState(projectPath(projectId, "triage"), "query", "");

  /**
   * What the column DISPLAYS. The filter does not affect `triageIssues`, whose
   * selection is derived: otherwise tapping would scroll the open ticket to the right,
   * once per letter — and we filter precisely to SEARCH for one.
   */
  const visibleIssues = useMemo(() => {
    // A search looks through every triage ticket, whatever the property
    // filters: they narrow the resting list, the query finds anything.
    const searching = query.trim() !== "";
    return triageIssues.filter((i) =>
      (searching || matchesCollectionFilters(i, properties, user?.id ?? null)) && matchesFilter(query, [
        i.title,
        i.description,
        project ? issueIdentifier(project.key, i.number) : null,
      ])
    );
  }, [triageIssues, query, project, properties, user?.id]);
  const selected = triageIssues.find((i) => i.id === selectedId) ?? null;
  // ⇧C (MIN-803): the open issue's comment field.
  useCommentSurface(canComment && selected ? commentTarget("issue", selected.id) : null);
  // The description cites the selected ticket's own resources (MIN-742).
  const { resources: selectedResources } = useIssueResources(selected?.id ?? null);
  const descriptionMentions = useResourceMentions(mentions, selectedResources);
  // The selected issue's description document (MIN-728); `undefined` while it loads.
  // The selected issue's live description (MIN-728), as in the issue panel.
  const tPages = useTranslations("Pages");
  const liveDescription = useDescriptionCollaboration({
    kind: "issue",
    id: selected?.id ?? null,
    userId: user?.id ?? null,
    enabled: !!selected,
    members,
    onRefused: () => toast.error(tPages("liveEditRefused")),
    onFatal: () => toast.error(tPages("saveFailed")),
  });
  const liveReady = liveDescription.status === "ready" && !!liveDescription.collaboration;
  const { document: selectedDocument, remember: rememberSelectedDocument } =
    useRichDocument("issue", selected?.id, { enabled: liveDescription.status === "unavailable" });

  /**
   * Group selection (MIN-75), the same gesture as on the board: Shift+click on
   * one line adds or removes it, the floating pill carries the actions.
   * Two selections coexist here without confusing each other — `selectedId`, the ticket
   * OPEN on the right, and this one, the tickets TAKEN together.
   *
   * It is derived from `triageIssues` and not from `visibleIssues`: the filter of the
   * column is precisely used to fetch the next ticket to take, and the
   * binding to the selection would cause it to melt with each letter typed.
   */
  const [bulkIds, setBulkIds] = useState<Set<string>>(new Set());
  const toggleBulk = useCallback((issueId: string) => {
    setBulkIds((current) => {
      const next = new Set(current);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  }, []);
  const clearBulk = useCallback(() => setBulkIds(new Set()), []);
  // A ticket that leaves triage (accepted, refused, duplicate) leaves the
  // selection at the same time: it only retains what the column still shows.
  const bulkIssues = useMemo(
    () => triageIssues.filter((issue) => bulkIds.has(issue.id)),
    [triageIssues, bulkIds]
  );
  const updateBulk = useCallback(
    (updates: IssueUpdateInput) => {
      bulkIssues.forEach((issue) => {
        void updateIssue(issue.id, updates);
      });
    },
    [bulkIssues, updateIssue]
  );
  // A relation has exactly two ends, so the action needs exactly two issues
  // (same rule as the board; triage is single-project by construction).
  const bulkLink = useMemo(() => {
    if (bulkIssues.length !== 2) return undefined;
    const [first, second] = bulkIssues;
    return () => {
      void addRelation(first.id, "related", second.id);
      clearBulk();
    };
  }, [bulkIssues, addRelation, clearBulk]);

  // Resolution maps for the selection's combined prompt (⇧P, MIN-539):
  // relation ends, category names — all read from the whole project.
  const issuesById = useMemo(
    () => new Map(issues.map((i) => [i.id, i])),
    [issues]
  );
  const statusById = useMemo(
    () => new Map(issues.map((i) => [i.id, i.status] as const)),
    [issues]
  );
  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );
  // ⇧P on the selection: ONE combined prompt for the tickets taken
  // together — copied to the clipboard or handed to Numo.
  const bulkPromptActions = useBulkSelectionActions({
    selectedIssues: bulkIssues,
    buildInput: (issue) => ({
      issue,
      projectId,
      projectKey: project?.key ?? "",
      resourceCount: issue.resource_count,
      categories: issue.category_ids
        .map((cid) => categoryNameById.get(cid))
        .filter((name): name is string => !!name),
      relations: promptRelations(resolveRelations(issue.id, relations, statusById), {
        identifierOf: (otherId) => {
          const other = issuesById.get(otherId);
          return other && project ? issueIdentifier(project.key, other.number) : "";
        },
        titleOf: (otherId) =>
          objectives.find((o) => o.id === otherId)?.name ??
          issuesById.get(otherId)?.title ??
          "",
      }),
    }),
    onUpdateIssue: (issue, patch) => {
      void updateIssue(issue.id, patch);
    },
  });

  /**
   * “@” (MIN-105): the ticket under the pointer — or the selection when there is one
   * has a — share in Numo. Same context as the Numo button on the pill.
   */
  const handleAskNumo = useCallback(
    (targets: Issue[]) => {
      if (!project || targets.length === 0) return;
      openIntent({
        source: targets.length > 1 ? "bulk" : "issue",
        action: "discuss",
        projectId,
        pageContext: {
          projectId,
          ...issuesPageContext(targets, (issue) =>
            issueIdentifier(project.key, issue.number)
          ),
        },
      });
    },
    [openIntent, project, projectId]
  );

  // Publish the selected triage issue so Numo can resolve "accept this ticket".
  useAssistantContext(
    !browse && project
      ? selected
        ? {
            projectId,
            issueId: selected.id,
            issueIdentifier: issueIdentifier(project.key, selected.number),
            issueTitle: selected.title,
          }
        : { projectId }
      : null
  );

  const [title, setTitle] = useState("");
  // Title and description read as one text on the keyboard (MIN-756).
  const titleBody = useTitleBodyLink();
  // Accept/decline go through a confirmation dialog with an optional message
  // (posted as a comment on the issue, Linear-style).
  const [confirming, setConfirming] = useState<{
    action: "accept" | "decline";
    issue: Issue;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [messageUploading, setMessageUploading] = useState(false);
  // One confirmation run at a time: Enter in the editor bypasses the
  // disabled button.
  const confirmRunRef = useRef({ busy: false });

  const {
    items: timelineItems,
    addComment,
    updateComment,
    deleteComment,
    deleteAttachment,
    renameAttachment,
  } = useIssueTimeline(
    selected?.id ?? null,
    // Cf. issue-side-panel: the birth of the ticket comes from its own line
    // when the `created` event is missing from the log.
    selected
      ? {
          createdAt: selected.created_at,
          createdBy: selected.created_by,
          integrationId: selected.integration_id ?? null,
        }
      : null
  );

  // Keep a valid selection: default to the first pending issue, and when the
  // selected one leaves triage (accepted/declined/duplicate) move on to the next.
  useEffect(() => {
    const next = secondarySelectionId(triageIssues, null, selectedId);
    if (next !== selectedId) setSelectedId(next);
  }, [triageIssues, selectedId]);

  // Deep link from the “To be sorted” section of the home page (MIN-104):
  // ?issue=<id> selects THIS ticket rather than the first one in the list, then
  // purges the parameter so that a background refetch does not bring back the selection
  // here (same idiom as ?post= for feedback and ?open= for objectives).
  // The link names the issue `MIN-42` or by short code.
  const issueParam = rawIssueParam
    ? resolveIssueRef(rawIssueParam, triageIssues)?.id ?? rawIssueParam
    : null;
  useEffect(() => {
    if (!issueParam) return;
    // We wait until the ticket is really in the list: purge the parameter
    // before the tickets arrive would let the above effect fall on the
    // first in line, and the deep link would be lost cold.
    if (secondarySelectionId(triageIssues, issueParam) !== issueParam) return;
    setSelectedId(issueParam);
    const params = new URLSearchParams(searchParams);
    params.delete("issue");
    router.replace(pathname + (params.size ? `?${params}` : ""));
  }, [issueParam, triageIssues, pathname, router, searchParams]);

  useEffect(() => {
    if (selected) setTitle(selected.title);
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Candidate canonical issues: anything except the triaged issue itself and
  // issues that are themselves duplicates.
  // Memoized: the picker options used to be rebuilt for EVERY issue on EVERY
  // render (each title keystroke, each selection change), mapping the whole
  // project into JSX-bearing options with the picker closed.
  // "Mark as duplicate" picks the original in the ⌘K palette (MIN-844), for
  // the open issue or for a row's right-click menu.
  const [duplicateTarget, setDuplicateTarget] = useState<Issue | null>(null);
  const duplicateCandidates = useMemo(
    () => (duplicateTarget ? issues.filter((i) => i.id !== duplicateTarget.id && i.status !== "duplicate") : []),
    [duplicateTarget, issues],
  );
  // The issue a row's right-click menu moves to the trash, once confirmed.
  const [trashTarget, setTrashTarget] = useState<Issue | null>(null);

  if (!project) {
    if (projectLookup.state === "loading") {
      return <>
        <MobileContentHeader />
        <div className="px-6 py-10">
          <Skeleton className="h-8 w-64" />
        </div>
      </>;
    }
    return <ProjectUnavailable lookup={projectLookup} />;
  }

  // The writer shows its own error and resolves `null` on failure.
  const patch = (issue: Issue, updates: IssueUpdateInput) => updateIssue(issue.id, updates);

  const openConfirm = (action: "accept" | "decline", issue: Issue) => {
    if (confirmRunRef.current.busy) return;
    setMessage("");
    setConfirming({ action, issue });
  };

  const runConfirm = async () => {
    if (!confirming || confirmRunRef.current.busy || messageUploading) return;
    const run = confirmRunRef.current;
    const { action, issue } = confirming;
    run.busy = true;
    setConfirmBusy(true);
    try {
      // Post the message first so it lands while the issue is still selected;
      // then flip the status (the issue leaves the triage list).
      const body = message.trim();
      if (body) {
        await addCommentApi(issue.id, body, extractMentions(message, members));
        // The message is posted: the field empties, so a retry after a failed
        // status update does not post it twice, and nothing typed afterwards
        // is mistaken for the text already sent.
        setMessage("");
      }
      const updated = await updateIssue(issue.id, {
        status: action === "accept" ? "backlog" : "canceled",
      });
      if (!updated) return;
      toast.success(action === "accept" ? t("acceptedToast") : t("declinedToast"));
      setConfirming(null);
      setMessage("");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      run.busy = false;
      setConfirmBusy(false);
    }
  };

  const markDuplicate = async (issue: Issue, canonicalId: string) => {
    const canonical = issues.find((i) => i.id === canonicalId);
    if (!(await patch(issue, { status: "duplicate", duplicate_of_id: canonicalId }))) return;
    toast.success(
      t("duplicateToast", {
        id: canonical ? issueIdentifier(project.key, canonical.number) : "?",
      })
    );
  };

  const fmtDay = (at: string): string =>
    format.dateTime(new Date(at), { day: "numeric", month: "short" });

  const commitTitle = () => {
    if (!selected) return;
    const trimmed = title.trim();
    if (trimmed && trimmed !== selected.title) void patch(selected, { title: trimmed });
    else if (!trimmed) setTitle(selected.title);
  };

  // Empty yard handled INSIDE the layout: the sidebar keeps its search
  // input and carries a compact scene (the isometric block), the pane says
  // there is nothing to triage — the bar never reads as a dead strip
  // (MIN-548 review). No button: the sorting fills by itself, it's not a
  // place where you create.

  /**
   * The right-click menu of a triage row, built from the row under the
   * pointer: the triage decisions (accept, decline, duplicate), the
   * identifier, and the trash. Readers copy the identifier only.
   */
  const itemContextActions = (target: Element): ContextMenuAction[] => {
    const id = target.closest<HTMLElement>("[data-triage-issue-id]")?.dataset.triageIssueId;
    const issue = id ? triageIssues.find((i) => i.id === id) : undefined;
    if (!issue) return [];
    const identifier = issueIdentifier(project.key, issue.number);
    const copy: ContextMenuAction = {
      id: "triage-copy-identifier",
      label: tAction("copyIdentifier", { identifier }),
      icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
      onSelect: () => {
        void navigator.clipboard.writeText(identifier).then(
          () => toast.success(identifier),
          () => toast.error(tCommon("copyFailed")),
        );
      },
    };
    // A browsed list has no pane for the confirmations: identifier only.
    if (readOnly || browse) return [copy];
    return [
      {
        id: "triage-accept",
        label: t("accept"),
        icon: <HugeiconsIcon icon={CheckIcon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => openConfirm("accept", issue),
      },
      {
        id: "triage-decline",
        label: t("decline"),
        icon: <HugeiconsIcon icon={Cancel01Icon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => openConfirm("decline", issue),
      },
      {
        id: "triage-duplicate",
        label: t("markDuplicate"),
        icon: <HugeiconsIcon icon={Copy01Icon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => setDuplicateTarget(issue),
      },
      // The fields worth setting before the decision, written at once.
      ...propertyActions({
        issue,
        members,
        categories,
        objectives,
        onPatch: (updates) => void patch(issue, updates),
        onSetCategories: (ids) => void setCategories(issue.id, ids),
      }).map((action, index) => (index === 0 ? { ...action, separatorBefore: true } : action)),
      { ...copy, separatorBefore: true },
      {
        id: "triage-trash",
        label: tCommon("moveToTrash"),
        icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
        variant: "destructive",
        separatorBefore: true,
        transfersFocus: true,
        onSelect: () => setTrashTarget(issue),
      },
    ];
  };

  const sidebar = (
      <CollectionSidebar browse={browse}
        onBlankClick={clearBulk}
        itemContextActions={itemContextActions}
        title={t("title")}
        hiddenOnMobile
        filter={{
          value: query,
          onChange: setQuery,
          placeholder: t("filterPlaceholder", { count: triageIssues.length }),
          clearLabel: tCommon("clearFilter"),
        }}
        actions={<CollectionFilterMenu filters={properties} onChange={setProperties} members={members}
          categories={categories} objectives={objectives} integrations={integrations} />}
      >
        {loading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : triageIssues.length === 0 ? (
          // Nothing in the yard at all: the same compact scene as the
          // feedback column, so the bar fills its frame — and the search
          // input above stays where it is, even if it filters nothing.
          <EmptyScene
            size="compact"
            icon={CircleDotDashed}
            title={t("emptyTitle")}
            className="py-10"
          />
        ) : visibleIssues.length === 0 ? (
          // An empty sort is handled above, before rendering the column:
          // here, it must have been the filter that emptied it.
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            {tCommon("noFilterMatch")}
          </p>
        ) : (
          <div className="flex flex-col gap-1 pt-2 pb-4">
            {visibleIssues.map((issue) => (
              <TriageRow
                key={issue.id}
                issue={issue}
                identifier={issueIdentifier(project.key, issue.number)}
                createdLabel={fmtDay(issue.created_at)}
                open={issue.id === selectedId}
                picked={bulkIds.has(issue.id)}
                onOpen={() => setSelectedId(issue.id)}
                onToggleBulk={toggleBulk}
              />
            ))}
          </div>
        )}
      </CollectionSidebar>
  );

  if (browse) return <AskNumoProvider selectedIssues={bulkIssues} onAskNumo={handleAskNumo}>{sidebar}</AskNumoProvider>;

  return (
    /* “@” on hover over a line (or on selection) opens Numo — even
 arbitration only on the board: selection takes precedence over hovering (MIN-105).
 The context crosses the portal of the secondary bar, which is only offset
 in the DOM. */
    <AskNumoProvider selectedIssues={bulkIssues} onAskNumo={handleAskNumo}>
    <div className="flex h-full min-h-0">
      {/* ── Left: pending list ─────────────────────────────────────────── */}
      {sidebar}

      {/* ── Right: full issue view ─────────────────────────────────────── */}
      <div
        data-comment-surface
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {selected ? (
          <>
            {/* Header: identifier · triage actions */}
            {/* Header WITHOUT border: this is the fading of the content that says it
 continues above, and a separate bar would cut it off from the
 it caps (same part as the pull request and the
 agent conversation). */}
            <AppContentHeader contentClassName="gap-2">
              <span className={`min-w-0 truncate font-mono text-sm text-muted-foreground ${APP_CONTENT_HEADER_LEADING_INSET}`}>
                {issueIdentifier(project.key, selected.number)}
              </span>
              {/* Same order as the actions of a pull request (pr-detail):
 the neutral action, then the refusal, then the acceptance last
 — the gesture that advances the ticket is always on the right. */}
              {!readOnly && !mobile && (
              <div className="ml-auto flex shrink-0 items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setDuplicateTarget(selected)}>
                  <HugeiconsIcon icon={Copy01Icon} className="text-muted-foreground" />
                  {t("markDuplicate")}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => openConfirm("decline", selected)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                  {t("decline")}
                </Button>
                <Button size="sm" onClick={() => openConfirm("accept", selected)}>
                  <HugeiconsIcon icon={CheckIcon} />
                  {t("accept")}
                </Button>
              </div>
              )}
              <ProjectShareButton projectId={project.id} className={readOnly || mobile ? "ml-auto" : undefined} />
              {/* The rarest outcome. The two answers have their own line on a phone. */}
              {!readOnly && mobile && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={tCommon("moreActions")}>
                      <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setDuplicateTarget(selected)}>
                      <HugeiconsIcon icon={Copy01Icon} className="size-4" />
                      {t("markDuplicate")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </AppContentHeader>
            {!readOnly && mobile && (
              <MobileHeaderActions>
                <Button variant="destructive" size="sm" onClick={() => openConfirm("decline", selected)}>
                  <span className="truncate">{t("decline")}</span>
                </Button>
                <Button size="sm" onClick={() => openConfirm("accept", selected)}>
                  <HugeiconsIcon icon={CheckIcon} />
                  <span className="truncate">{t("accept")}</span>
                </Button>
              </MobileHeaderActions>
            )}

            <PageScroll data-above-dock={canComment || undefined} className={PAGE_SCROLL}>
              <div className="mx-auto flex max-w-content flex-col gap-6">
                {/* Title + description */}
                <div className={cn("flex flex-col", PAGE_HEADING_GAP)}>
                  <AutoTextarea
                    ref={titleBody.titleRef}
                    value={title}
                    readOnly={readOnly}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      titleBody.onTitleKeyDown(e);
                    }}
                    className={PAGE_TITLE_FIELD}
                    placeholder={tIssueUI("titlePlaceholder")}
                  />
                  <div ref={titleBody.bodyRef}>
                  {liveDescription.status === "loading" ||
                  (!liveReady && selectedDocument === undefined) ? (
                    // Formatted while the live session loads (see the issue panel).
                    <LazyDocumentEditor
                      key={`${selected.id}:preview`}
                      mentions={descriptionMentions}
                      value={selected.description ?? ""}
                      placeholder={tIssueUI("descriptionPlaceholder")}
                      readOnly
                    />
                  ) : liveReady ? (
                    <LazyDocumentEditor
                      key={`${selected.id}:live`}
                      mentions={descriptionMentions}
                      value={selected.description ?? ""}
                      uploadScope={`projects/${selected.project_id}`}
                      onLeaveTop={titleBody.leaveBody}
                      document={liveDescription.doc}
                      collaboration={liveDescription.collaboration}
                      placeholder={tIssueUI("descriptionPlaceholder")}
                      readOnly={readOnly}
                    />
                  ) : (
                  <LazyDocumentEditor
                    key={selected.id}
                    mentions={descriptionMentions}
                    value={selected.description ?? ""}
                    uploadScope={`projects/${selected.project_id}`}
                    onLeaveTop={titleBody.leaveBody}
                    document={selectedDocument}
                    onCommit={(markdown, content) => {
                      const next = markdown.trim() || null;
                      if (next !== (selected.description ?? null)) {
                        // With its document, the server derives the Markdown (MIN-728).
                        if (next) rememberSelectedDocument(content);
                        void patch(selected, next
                          ? { description: next, description_doc: content }
                          : { description: next });
                      }
                    }}
                    placeholder={tIssueUI("descriptionPlaceholder")}
                    readOnly={readOnly}
                  />
                  )}
                  </div>
                </div>

                {/* Key/value properties — same borderless rows as the side panel */}
                <fieldset disabled={readOnly} className="m-0 flex min-w-0 flex-col border-0 p-0">
                  <PropertyRow label={tField("status")}>
                    <StatusValue
                      value={selected.status}
                      onChange={(status) => void patch(selected, { status })}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("priority")}>
                    <PriorityValue
                      value={selected.priority}
                      onChange={(priority) => void patch(selected, { priority })}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("effort")}>
                    <EffortValue
                      value={selected.effort}
                      onChange={(effort) => void patch(selected, { effort })}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("assignee")}>
                    <AssigneeValue
                      value={selected.assignee_id}
                      members={members}
                      onChange={(assignee_id) => void patch(selected, { assignee_id })}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("categories")}>
                    <CategoryValue
                      categories={categories}
                      projectId={selected.project_id}
                      value={selected.category_ids}
                      onChange={(ids) => {
                        void setCategories(selected.id, ids);
                      }}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("objectiveLinked")}>
                    <ObjectiveValue
                      value={selected.objective_id}
                      objectives={objectives}
                      projectId={selected.project_id}
                      onChange={(objective_id) => void patch(selected, { objective_id })}
                    />
                  </PropertyRow>
                  <PropertyRow label={tField("dueDate")}>
                    <DueDateValue
                      value={selected.due_date}
                      onChange={(due_date) => void patch(selected, { due_date })}
                    />
                  </PropertyRow>
                </fieldset>

                <IssueActivity
                  items={timelineItems}
                  ctx={{
                    members,
                    objectives,
                    categories,
                    issues,
                    projectKey: project.key,
                  }}
                  currentUserId={user?.id ?? null}
                  projectId={projectId}
                  onReply={(parentId, body, mentions, attachments) =>
                    addComment(body, mentions, parentId, attachments)
                  }
                  onEditComment={updateComment}
                  onDeleteComment={deleteComment}
                  onDeleteAttachment={deleteAttachment}
                  onRenameAttachment={renameAttachment}
                  canComment={canComment}
                  canModerate={canWrite}
                />
              </div>
            </PageScroll>

            {canComment && (
            <div data-keyboard-dock className="dock-above-nav shrink-0 bg-background px-4 py-3 app-desktop:px-6">
              <div className="mx-auto max-w-content">
                <CommentComposer
                  members={members}
                  projectId={projectId}
                  commentTarget={commentTarget("issue", selected.id)}
                  onSubmit={(body, mentions, attachments) =>
                    addComment(body, mentions, null, attachments)
                  }
                />
              </div>
            </div>
            )}
          </>
        ) : triageIssues.length === 0 ? (
          /* Nothing in the yard: the same scene the whole page used to show,
             kept in the pane now that the sidebar stays up. */
          <div className="flex h-full flex-col">
            <MobileContentHeader title={t("title")} />
            <PageScroll className="px-6 py-8">
              <div className="mx-auto max-w-content">
                <EmptyScene icon={CircleDotDashed} title={t("emptyTitle")} />
              </div>
            </PageScroll>
          </div>
        ) : (
          <>
            <MobileContentHeader title={t("title")} />
            <div className="flex flex-1 items-center justify-center p-6">
              <p className="text-sm text-muted-foreground">{t("noSelection")}</p>
            </div>
          </>
        )}
      </div>

      {duplicateTarget && (
        <IssuePalettePicker
          scope={`triage-duplicate:${duplicateTarget.id}`}
          projectId={projectId}
          projectKey={project.key}
          issues={duplicateCandidates}
          placeholder={t("duplicatePickerPlaceholder")}
          category={tIssue("entityPlural")}
          emptyLabel={tPicker("noResults")}
          loadingLabel={tCommon("loading")}
          onPick={(id) => {
            const target = duplicateTarget;
            setDuplicateTarget(null);
            void markDuplicate(target, id);
          }}
          onClose={() => setDuplicateTarget(null)}
        />
      )}
      <ConfirmDeleteDialog
        repeatable="issue"
        open={trashTarget !== null}
        onOpenChange={(open) => {
          if (!open) setTrashTarget(null);
        }}
        title={tIssueUI("deleteDialogTitle", { title: trashTarget?.title ?? "" })}
        description={tIssueUI("deleteDialogDescription", { days: TRASH_RETENTION_DAYS })}
        confirmLabel={tCommon("moveToTrash")}
        cancelLabel={tCommon("cancel")}
        onConfirm={async () => {
          if (!trashTarget) return;
          if (await deleteIssue(trashTarget.id)) toast.success(tIssueUI("issueDeletedToast"));
        }}
      />

      {/* Accept / decline confirmation, with an optional message posted as a comment */}
      <Dialog
        open={!!confirming}
        onOpenChange={(next) => {
          if (!next && !confirmBusy) setConfirming(null);
        }}
      >
        <DialogContent
          className="sm:max-w-md"
          // The editor portals its “@” and “/” menus to <body>: a pick in them
          // must not read as a click outside the dialog.
          onInteractOutside={keepOverlayOpenForPopper}
        >
          <DialogHeader icon={confirming?.action === "decline" ? Cancel01Icon : CheckmarkCircle02Icon}>
            <DialogTitle>
              {confirming &&
                t(
                  confirming.action === "accept"
                    ? "acceptConfirmTitle"
                    : "declineConfirmTitle",
                  { id: issueIdentifier(project.key, confirming.issue.number) }
                )}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {confirming &&
              t(
                confirming.action === "accept"
                  ? "acceptConfirmDescription"
                  : "declineConfirmDescription"
              )}
          </p>
          <CommentEditor
            value={message}
            onChange={setMessage}
            members={members}
            mentions={mentions}
            placeholder={t("messagePlaceholder")}
            rows={3}
            autoFocus={allowInputAutoFocus()}
            includeNumo
            // A pasted image goes into the message itself (MIN-1030).
            uploadScope={`projects/${projectId}`}
            onUploadingChange={setMessageUploading}
            className="border-0 bg-control focus-within:bg-control-hover focus-within:ring-0"
            onSubmit={() => void runConfirm()}
            // The key also accepts or declines the issue: never plain Enter.
            sendScope="form"
          />
          <DialogFooter>
            <Button
              variant="outline"
              disabled={confirmBusy}
              onClick={() => setConfirming(null)}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              variant={confirming?.action === "decline" ? "destructive" : "default"}
              disabled={confirmBusy || messageUploading}
              onClick={() => void runConfirm()}
            >
              {confirmBusy && <Spinner />}
              {confirming?.action === "accept" ? t("accept") : t("decline")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BulkIssueActionsPresence>
        {canWrite && bulkIssues.length > 0 && (
          <BulkIssueActions
            key="bulk-actions"
            surface="triage"
            count={bulkIssues.length}
            issues={bulkIssues}
            members={members}
            onUpdate={updateBulk}
            onDelete={async () => {
              await Promise.all(bulkIssues.map((issue) => deleteIssue(issue.id)));
              clearBulk();
            }}
            onClear={clearBulk}
            onAskNumo={() => handleAskNumo(bulkIssues)}
            onCopyPrompt={() => void bulkPromptActions.copyPrompt()}
            onLaunchAgent={bulkPromptActions.launchAgent ? () => bulkPromptActions.launchAgent?.() : undefined}
            // Single-project screening: all of its objectives are possible. No
            // cycle line on the other hand — a triage ticket is not there
            // eligible (see CYCLE_INELIGIBLE_STATUSES).
            objectives={objectives}
            onLink={bulkLink}
          />
        )}
      </BulkIssueActionsPresence>
    </div>
    </AskNumoProvider>
  );
}

/**
 * A row of the sorting column. Separate component because it fits
 * as target of “@” (one hook per line, impossible in a `.map`).
 *
 * Click = open the ticket on the right; Shift+click = take it into the selection
 * grouped, exactly like a board map.
 */
function TriageRow({
  issue,
  identifier,
  createdLabel,
  open,
  picked,
  onOpen,
  onToggleBulk,
}: {
  issue: Issue;
  identifier: string;
  createdLabel: string;
  /** The ticket displayed in the detail pane. */
  open: boolean;
  /** Taken from the group selection. */
  picked: boolean;
  onOpen: () => void;
  onToggleBulk: (issueId: string) => void;
}) {
  const askNumoRef = useAskNumoTarget(issue);
  return (
    <button
      ref={askNumoRef}
      type="button"
      data-navigation-href={issueHref(issue.project_id, issue, "triage")}
      data-triage-issue-id={issue.id}
      data-comment-target={commentTarget("issue", issue.id)}
      data-sidebar-filter-result
      aria-current={open ? "true" : undefined}
      aria-pressed={picked}
      onClick={(e) => {
        if (e.shiftKey) {
          e.preventDefault();
          onToggleBulk(issue.id);
          return;
        }
        onOpen();
      }}
      className={cn(
        "flex flex-col gap-1 rounded-lg px-3 py-2.5 text-left outline-none transition-colors",
        // Taken from the selection: the same shade as the card taken from the
        // board, and only the background says it (MIN-873), the opened ticket
        // included.
        picked ? "bg-primary/10" : open ? "bg-muted" : "hover:bg-muted/60 focus-visible:bg-muted/60"
      )}
    >
      <div className="flex items-center gap-2">
        <span className="shrink-0 font-mono text-xs text-muted-foreground">
          {identifier}
        </span>
        <IntegrationIndicator issue={issue} />
        <RemoteIssueIndicator issue={issue} />

        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {issue.priority !== "none" && (
            <IssueCardPriority value={issue.priority} className="size-3.5" tooltip />
          )}
          <span className="text-xs text-muted-foreground">{createdLabel}</span>
        </span>
      </div>
      <TruncatedText text={issue.title} className="line-clamp-2 text-sm font-medium" />
    </button>
  );
}
