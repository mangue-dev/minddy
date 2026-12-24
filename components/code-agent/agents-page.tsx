"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, BubbleChatAddIcon, ListFilterIcon } from "@hugeicons/core-free-icons";
import { AgentsSessionList } from "@/components/code-agent/agents-session-list";
import { AgentsComposerSkeleton } from "@/components/code-agent/agents-loading-skeleton";
import { useCodeSessionActions } from "@/components/code-agent/code-session-actions";
import { CodeSessionHeader } from "@/components/code-agent/code-session-header";
import CodeSessionsPane, { filterCodeSessions } from "@/components/code-agent/code-sessions-pane";
import { EmptyScene } from "@/components/empty-scene";
import { AGENTS_ICON } from "@/components/feature-icons";
import { PageScroll } from "@/components/page-scroll";
import { ShellComposerSlotContext, useShellComposers } from "@/components/assistant/shell-composer-slot";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { useAccountPreference } from "@/components/settings/use-account-preference";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppTabRouteBoundary, useAppTabActive, useAppTabRoute } from "@/lib/app-tab-route-context";
import { agentSessionHref, isUuid } from "@/lib/app-urls";
import { useAssistantContext } from "@/lib/assistant-panel-context";
import {
  CODE_SESSION_ARRANGEMENT_META_KEY, CODE_SESSION_ARRANGEMENTS, resolveCodeSessionArrangement,
  type CodeSessionArrangement,
} from "@/lib/code-agent/session-groups";
import type { CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, fetchCodeSessionSince } from "@/lib/code-sessions-api";
import { usePublishCurrentView } from "@/lib/current-view-context";
import { useTypeaheadTarget } from "@/lib/keyboard/typeahead";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";
import { useProjects } from "@/lib/projects-context";
import { expandParam } from "@/lib/ref-registry";
import { useSecondarySidebar } from "@/lib/secondary-sidebar-context";
import { SIDEBAR_HEADER_ACTION_CLASS } from "@/lib/sidebar-control-styles";
import { useMyCodeSessions } from "@/lib/use-my-code-sessions";

/** `/agents?session=new`: the start screen, asked for from another page's menu. */
const NEW_SESSION = "new";

/** The page holds code composers alone. */
const NO_NUMO_COMPOSER = { current: null };

/**
 * The Agents page (MIN-1234): the person's code conversations in the sidebar,
 * by state, date or project, and beside them the one being read or the start
 * screen of a new one. It is the assistant's Code mode given a page of its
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
  const tProjects = useTranslations("Projects");
  const tc = useTranslations("Common");
  const tabActive = useAppTabActive();
  const { projects, loading: projectsLoading, openCreateProject } = useProjects();
  const { mobileHost } = useSecondarySidebar();
  const { searchParams } = useAppTabRoute();
  const linked = searchParams.get("session");
  const state = useMyCodeSessions({
    open: true, initialSessionId: linked && linked !== NEW_SESSION ? expandParam(linked) : null,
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
    if (linked !== NEW_SESSION) {
      setView({ kind: "chat", sessionId: expandParam(linked) ?? linked });
      return;
    }
    setView({ kind: "new" });
    if (tabActive) dropLink();
  }, [linked, setView, tabActive, dropLink]);

  // A link's short code names its conversation once anything read carries its id.
  const openId = view.kind === "chat" ? expandParam(view.sessionId) : null;
  const known = openId !== null && isUuid(openId);
  const detail = useQuery<CodeSessionDetail>({
    queryKey: codeSessionQueryKey(openId ?? ""),
    queryFn: () => fetchCodeSessionSince(openId!, -1),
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
  });

  // Numo sees the conversation being read (MIN-1253).
  useAssistantContext(!browse && open
    ? { projectId: open.projectId, codeSessionId: open.id, codeSessionTitle: open.title ?? undefined }
    : null);
  usePublishCurrentView(browse ? null : { href: openId ? agentSessionHref(openId) : "/agents" });

  // Letters typed in a burst go to the composer on screen, as on Home; a
  // single key stays a shortcut (lib/keyboard/typeahead.ts). The assistant
  // panel takes the keys pressed inside it.
  const { register, shown: shownComposer } = useShellComposers(NO_NUMO_COMPOSER, true);
  useTypeaheadTarget(tabActive && !browse ? {
    accepts: (target) => shownComposer() !== null
      && !(target instanceof Element && target.closest('[data-slot="sheet-content"]')),
    type: (text) => shownComposer()?.append(text),
  } : null);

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

  let pane;
  if (view.kind === "chat" || canStart) {
    pane = (
      <ShellComposerSlotContext.Provider value={register}>
        <CodeSessionsPane state={state} projectId={null} intro />
      </ShellComposerSlotContext.Provider>
    );
  } else if (projectsLoading || (!sessions && !failed)) {
    pane = <div className="flex min-h-0 flex-1 flex-col justify-end"><AgentsComposerSkeleton /></div>;
  } else {
    // Nowhere to write to: a first project, or a role that allows it.
    pane = (
      <PageScroll className="min-w-0 px-6 py-8">
        <EmptyScene icon={AGENTS_ICON} title={projects.length === 0 ? t("emptyNoProject") : t("emptyReadOnly")}>
          {projects.length === 0 ? (
            <Button onClick={openCreateProject}>
              <HugeiconsIcon icon={Add01Icon} />
              {tProjects("firstProject")}
            </Button>
          ) : null}
        </EmptyScene>
      </PageScroll>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      {sidebar}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <CodeSessionHeader session={open} actions={open ? actionsFor(open) : []} />
        {pane}
      </div>
      {dialogs}
    </div>
  );
}
