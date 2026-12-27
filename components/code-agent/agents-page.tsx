"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { BubbleChatAddIcon, ListFilterIcon } from "@hugeicons/core-free-icons";
import { AgentsSessionList } from "@/components/code-agent/agents-session-list";
import { AgentsComposerSkeleton } from "@/components/code-agent/agents-loading-skeleton";
import { AgentsWorkflowsTab } from "@/components/code-agent/agents-workflows-tab";
import { CodePullRequestSlotContext } from "@/components/code-agent/code-create-pull-request";
import { useCodeSessionActions } from "@/components/code-agent/code-session-actions";
import { CodeSessionHeader } from "@/components/code-agent/code-session-header";
import CodeSessionsPane, { filterCodeSessions } from "@/components/code-agent/code-sessions-pane";
import { ShellComposerSlotContext, useShellComposers } from "@/components/assistant/shell-composer-slot";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { useAccountPreference } from "@/components/settings/use-account-preference";
import { WorkflowCollection } from "@/components/workflows/workflow-collection";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppTabRouteBoundary, useAppTabActive, useAppTabRoute } from "@/lib/app-tab-route-context";
import { agentSessionHref, isUuid, WORKFLOW_IMPORT_PARAM, WORKFLOWS_HREF } from "@/lib/app-urls";
import { useAssistantContext } from "@/lib/assistant-panel-context";
import {
  CODE_SESSION_ARRANGEMENT_META_KEY, CODE_SESSION_ARRANGEMENTS, resolveCodeSessionArrangement,
  type CodeSessionArrangement,
} from "@/lib/code-agent/session-groups";
import { withCodeProject } from "@/lib/code-agent/use-code-projects";
import { usePublishCurrentView } from "@/lib/current-view-context";
import { useTypeaheadTarget } from "@/lib/keyboard/typeahead";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";
import { expandParam } from "@/lib/ref-registry";
import { useSecondarySidebar } from "@/lib/secondary-sidebar-context";
import { SIDEBAR_HEADER_ACTION_CLASS } from "@/lib/sidebar-control-styles";
import { codeSessionQuery } from "@/lib/use-code-session";
import { useMyCodeSessions } from "@/lib/use-my-code-sessions";

/** `/agents?session=new`: the start screen, asked for from another page's menu. */
const NEW_SESSION = "new";

/** What `linked` is on `/agents?view=workflows`. A conversation's code is hexadecimal. */
const WORKFLOWS = "workflows";

/** The page holds code composers alone. */
const NO_NUMO_COMPOSER = { current: null };

/**
 * The Agents page (MIN-1234): the person's code conversations in the sidebar,
 * by state, date or project, and beside them the one being read or the start
 * screen of a new one, or the workflows (MIN-1284). It is the assistant's Code mode given a page of its
 * own, with its own open conversation and drafts.
 */
export function AgentsPage({ browse }: { browse?: SidebarBrowseTarget } = {}) {
  return <AppTabRouteBoundary><AgentsPageInner browse={browse} /></AppTabRouteBoundary>;
}

/** How the sidebar arranges the conversations: a choice kept on the account. */
function ArrangementMenu({ value, onChange }: {
  value: CodeSessionArrangement;
  onChange: (next: CodeSessionArrangement) => void;
}) {
  const t = useTranslations("AgentsPage");
  const tField = useTranslations("Field");
  const labels: Record<CodeSessionArrangement, string> = {
    status: tField("status"), date: t("groupByDate"), project: tField("project"),
  };
  return (
    <DropdownMenu>
      <AppTooltip label={t("groupBy")}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" className={SIDEBAR_HEADER_ACTION_CLASS} aria-label={t("groupBy")}>
            <HugeiconsIcon icon={ListFilterIcon} className="size-4" />
          </Button>
        </DropdownMenuTrigger>
      </AppTooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("groupBy")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as CodeSessionArrangement)}>
          {CODE_SESSION_ARRANGEMENTS.map((arrangement) => (
            <DropdownMenuRadioItem key={arrangement} value={arrangement}>{labels[arrangement]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AgentsPageInner({ browse }: { browse?: SidebarBrowseTarget }) {
  const t = useTranslations("AgentsPage");
  const tAssistant = useTranslations("Assistant");
  const tc = useTranslations("Common");
  const tabActive = useAppTabActive();
  const { mobileHost } = useSecondarySidebar();
  const { searchParams } = useAppTabRoute();
  const linked = searchParams.get("view") === WORKFLOWS ? WORKFLOWS : searchParams.get("session");
  const state = useMyCodeSessions({
    open: true,
    initialSessionId: linked && linked !== NEW_SESSION && linked !== WORKFLOWS ? expandParam(linked) : null,
    initialView: linked === WORKFLOWS ? { kind: "workflows" } : null,
  });
  const { view, setView, sessions, canStart, failed } = state;
  const [query, setQuery] = useMobileCollectionState("/agents", "query", "");
  const [arrangement, setArrangement] = useAccountPreference(
    CODE_SESSION_ARRANGEMENT_META_KEY, resolveCodeSessionArrangement);

  /**
   * The address only carries the conversation a link asked for: once another
   * one is picked it is dropped, so the same link works again. What is on
   * screen is published to the app tab instead, as on the Code review page.
   */
  const dropLink = useCallback(() => {
    if (window.location.pathname === "/agents" && window.location.search) {
      window.history.replaceState(null, "", "/agents");
    }
  }, []);
  const followed = useRef(linked === NEW_SESSION ? null : linked);
  useEffect(() => {
    if (followed.current === linked) return;
    followed.current = linked;
    if (!linked) return;
    if (linked === WORKFLOWS) {
      setView({ kind: "workflows" });
      return;
    }
    if (linked !== NEW_SESSION) {
      const sessionId = expandParam(linked) ?? linked;
      // The tab's address follows a link to a side chat to its main conversation, already shown with its panel.
      setView((current) => (current?.kind === "chat" && current.sideChats && current.sessionId === sessionId
        ? current : { kind: "chat", sessionId }));
      return;
    }
    setView({ kind: "new" });
    if (tabActive) dropLink();
  }, [linked, setView, tabActive, dropLink]);

  // A link's short code names its conversation once anything read carries its id.
  const openId = view.kind === "chat" ? expandParam(view.sessionId) : null;
  const known = openId !== null && isUuid(openId);
  const client = useQueryClient();
  const detail = useQuery({
    ...codeSessionQuery(client, openId ?? ""),
    // The chat reads the conversation; the header only follows what it holds.
    enabled: false,
  });
  const open = known ? detail.data?.session ?? sessions?.find((session) => session.id === openId) ?? null : null;

  const openSession = (sessionId: string) => {
    if (browse) {
      browse.onSelect(agentSessionHref(sessionId));
      return;
    }
    dropLink();
    setView({ kind: "chat", sessionId });
  };
  const openWorkflows = () => {
    if (browse) {
      browse.onSelect(WORKFLOWS_HREF);
      return;
    }
    dropLink();
    setView({ kind: "workflows" });
  };
  const newSession = () => {
    if (browse) {
      browse.onSelect(`/agents?session=${NEW_SESSION}`);
      return;
    }
    dropLink();
    setView({ kind: "new" });
    mobileHost?.onNavigate();
  };
  const { actionsFor, dialogs } = useCodeSessionActions({
    onDeleted: (sessionId) => {
      if (sessionId !== openId) return;
      dropLink();
      setView({ kind: "new" });
    },
    onSideChats: browse ? undefined : (sessionId) => {
      dropLink();
      state.openSideChats(sessionId);
    },
  });
  // A link to a side chat opened it in its main conversation: the same link works again.
  const sideChatsOpen = view.kind === "chat" && view.sideChats !== undefined;
  useEffect(() => {
    if (sideChatsOpen && tabActive) dropLink();
  }, [sideChatsOpen, tabActive, dropLink]);

  // Numo sees the conversation being read (MIN-1253).
  useAssistantContext(!browse && open
    ? { projectId: open.projectId ?? undefined, codeSessionId: open.id, codeSessionTitle: open.title ?? undefined }
    : null);
  usePublishCurrentView(browse ? null : {
    href: openId ? agentSessionHref(openId) : view.kind === "workflows" ? WORKFLOWS_HREF : "/agents",
  });

  // Letters typed in a burst go to the composer on screen, as on Home; a
  // single key stays a shortcut (lib/keyboard/typeahead.ts). The assistant
  // panel takes the keys pressed inside it.
  const { register, shown: shownComposer } = useShellComposers(NO_NUMO_COMPOSER, true);
  useTypeaheadTarget(tabActive && !browse ? {
    accepts: (target) => shownComposer() !== null
      && !(target instanceof Element && target.closest('[data-slot="sheet-content"]')),
    type: (text) => shownComposer()?.append(text),
  } : null);

  const [pullRequestSlot, setPullRequestSlot] = useState<HTMLDivElement | null>(null);

  const shown = useMemo(() => sessions && filterCodeSessions(sessions, state.allProjects, query),
    [sessions, state.allProjects, query]);
  const sidebar = (
    <CollectionSidebar
      browse={browse}
      title={t("title")}
      hiddenOnMobile
      filter={{
        value: query,
        onChange: setQuery,
        placeholder: tAssistant("filterConversations", { count: sessions?.length ?? 0 }),
        clearLabel: tc("clearFilter"),
      }}
      itemContextActions={(target) => {
        const id = target.getAttribute("data-code-session");
        const session = sessions?.find((candidate) => candidate.id === id);
        return session ? actionsFor(session) : [];
      }}
      actions={<>
        <ArrangementMenu value={arrangement} onChange={setArrangement} />
        {canStart ? (
          <AppTooltip label={tAssistant("newConversation")}>
            <Button type="button" variant="ghost" size="icon-sm" className={SIDEBAR_HEADER_ACTION_CLASS}
              aria-label={tAssistant("newConversation")} onClick={newSession}>
              <HugeiconsIcon icon={BubbleChatAddIcon} className="size-4" />
            </Button>
          </AppTooltip>
        ) : null}
      </>}
    >
      <AgentsWorkflowsTab active={!browse && view.kind === "workflows"} onOpen={openWorkflows} />
      <AgentsSessionList
        sessions={shown}
        arrangement={arrangement}
        failed={failed}
        filtered={query.trim().length > 0}
        projects={state.allProjects}
        activeId={browse ? null : openId}
        onOpen={openSession}
      />
    </CollectionSidebar>
  );
  if (browse) return <>{sidebar}{dialogs}</>;

  // A project picked for a new conversation, even "none", still leaves its workflows to browse.
  const workflowProject = state.projectForNew(null) ?? state.projects[0] ?? null;
  let pane;
  if (view.kind === "workflows") {
    pane = (
      <WorkflowCollection
        project={workflowProject}
        projects={withCodeProject(state.projects, workflowProject)}
        onProjectChange={state.setNewProjectId}
        shareToken={linked === WORKFLOWS ? searchParams.get(WORKFLOW_IMPORT_PARAM) : null}
        onImportClosed={dropLink}
        onStart={(use) => {
          dropLink();
          state.startWorkflow(use, use.kind === "follow" ? workflowProject?.id ?? null : use.projectId);
        }}
      />
    );
  } else if (view.kind === "chat" || canStart) {
    pane = (
      <ShellComposerSlotContext.Provider value={register}>
        <CodePullRequestSlotContext.Provider value={pullRequestSlot}>
          <CodeSessionsPane state={state} projectId={null} intro />
        </CodePullRequestSlotContext.Provider>
      </ShellComposerSlotContext.Provider>
    );
  } else {
    pane = <div className="flex min-h-0 flex-1 flex-col justify-end"><AgentsComposerSkeleton /></div>;
  }

  return (
    <div className="flex h-full min-h-0">
      {sidebar}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* The collection of workflows brings its own bar. */}
        {view.kind === "workflows" ? null : (
          <CodeSessionHeader session={open} actions={open ? actionsFor(open) : []}
            pullRequestSlotRef={setPullRequestSlot} />
        )}
        {pane}
      </div>
      {dialogs}
    </div>
  );
}
