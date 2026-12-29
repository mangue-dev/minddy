"use client";

// The guest's side of a shared board view (MIN-1060): the board and the
// ticket panel a member uses, without the project around them.

import { useEffect, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";

import { IssueSidePanel } from "@/components/issue-side-panel";
import { KanbanBoard } from "@/components/kanban-board";
import { PrUnlinkConfirmationProvider } from "@/components/pull-requests/pr-unlink-confirmation";
import { AssistantPanelProvider } from "@/lib/assistant-panel-context";
import { AuthProvider } from "@/lib/auth-context";
import { fetchClientRead } from "@/lib/client-read";
import { singleProjectBoard } from "@/lib/board-projects";
import { IssuePanelProvider } from "@/lib/issue-panel-context";
import { PagePanelProvider } from "@/lib/page-panel-context";
import type { ProjectsContextValue } from "@/lib/projects-context";
import {
  ProjectRolesContext,
  ProjectsContext,
  type ViewerProjectRole,
} from "@/lib/projects-context-store";
import { shareViewerRole } from "@/lib/share-access";
import { ShareContext, type ShareViewer } from "@/lib/share-context";
import type { Issue, Project, ViewConfig } from "@/lib/types";
import { useCategoriesQuery } from "@/lib/use-categories-query";
import { useIssueRelationsQuery } from "@/lib/use-issue-relations-query";
import { useIssuesQuery } from "@/lib/use-issues-query";
import { useMembersQuery } from "@/lib/use-members-query";
import { useObjectivesQuery } from "@/lib/use-objectives-query";
import { useShareRequestScope } from "@/lib/use-share-request-scope";
import { visibleStatuses } from "@/lib/view-filter";

/** What the server page hands the shell: the link, its project and its view. */
export interface SharedBoard {
  token: string;
  project: Pick<Project, "id" | "key" | "name" | "owner_id" | "icon_url" | "orb_seed">;
  viewId: string;
  /** The view's columns and order. The server applies its filters. */
  config: ViewConfig;
}

const refuse = () => Promise.reject(new Error("Not available on a shared link"));
const ignore = () => {};

/**
 * The interface of a shared view's guest.
 *
 * Nothing here is a second board: it mounts `KanbanBoard` and
 * `IssueSidePanel`, the surfaces the signed-in application shows, and gives
 * them what the application shell gives a member. The share named on every
 * request (lib/share-request.ts), so the routes answer with what the view
 * shows; the guest's capabilities in the one project (`ProjectRolesContext`,
 * what `useProjectCapabilities` reads): a reader who cannot comment; and
 * writers that do nothing, because the board never offers a reader the
 * gestures that would call them.
 *
 * What it leaves out is the project: no sidebar, no views bar, no filters,
 * no Numo, no command palette, no creation.
 */
export function ShareBoardShell({ board }: { board: SharedBoard }) {
  useShareRequestScope(board.token);

  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 } },
  }));

  const { project } = board;
  const share = useMemo<ShareViewer>(() => ({
    token: board.token,
    projectId: project.id,
    rootPageId: "",
    viewId: board.viewId,
    includeChildren: false,
    access: "read",
    guest: null,
    liveTopic: null,
  }), [board.token, board.viewId, project.id]);

  const roles = useMemo(() => {
    const { role, canComment } = shareViewerRole("read");
    return new Map<string, ViewerProjectRole>([[project.id, { role, canComment }]]);
  }, [project.id]);

  // The one project of the link, so the panel can write the ticket's
  // identifier. Its settings never leave the server.
  const projects = useMemo<ProjectsContextValue>(() => ({
    projects: [guestProject(project)],
    hasData: true,
    loading: false,
    fetching: false,
    error: null,
    createProject: refuse,
    updateProject: refuse,
    deleteProject: refuse,
    refetch: () => Promise.resolve(),
    openCreateProject: ignore,
    projectDrafts: [],
    saveProjectDraft: refuse,
    deleteProjectDraft: refuse,
    openProjectDraft: ignore,
    resumeProjectDraft: ignore,
  }), [project]);

  return (
    <AuthProvider discoverOAuthProviders={false}>
      <QueryClientProvider client={client}>
        <ProjectsContext.Provider value={projects}>
        <ProjectRolesContext.Provider value={roles}>
          <ShareContext.Provider value={share}>
          <AssistantPanelProvider>
          <IssuePanelProvider>
          <PagePanelProvider>
          {/* The ticket's menu reads it, and never opens it for a reader. */}
          <PrUnlinkConfirmationProvider>
            <GuestBoard projectId={project.id} projectKey={project.key} token={board.token} initialConfig={board.config} />
            <GuestBoardUpdates />
          </PrUnlinkConfirmationProvider>
          </PagePanelProvider>
          </IssuePanelProvider>
          </AssistantPanelProvider>
          </ShareContext.Provider>
        </ProjectRolesContext.Provider>
        </ProjectsContext.Provider>
      </QueryClientProvider>
    </AuthProvider>
  );
}

function guestProject(project: SharedBoard["project"]): Project {
  return {
    id: project.id,
    owner_id: project.owner_id,
    name: project.name,
    key: project.key,
    color: null,
    icon_url: project.icon_url,
    orb_seed: project.orb_seed,
    smart_assign_enabled: false,
    auto_assign_enabled: false,
    pr_security_scan_enabled: false,
    smart_assign_rules: {},
  } as Project;
}

const boardConfigKey = (token: string) => ["share-board-config", token] as const;

async function fetchBoardConfig(token: string): Promise<ViewConfig> {
  const response = await fetchClientRead(`/api/shares/${encodeURIComponent(token)}/board`);
  const data = (await response.json().catch(() => null)) as { config?: ViewConfig } | null;
  if (!response.ok || !data?.config) throw new Error("Request failed");
  return data.config;
}

function GuestBoard({ projectId, projectKey, token, initialConfig }: {
  projectId: string;
  projectKey: string;
  token: string;
  /** The view as the page rendered it; the tab then follows its changes. */
  initialConfig: ViewConfig;
}) {
  const { data: config = initialConfig } = useQuery({
    queryKey: boardConfigKey(token),
    queryFn: () => fetchBoardConfig(token),
    initialData: initialConfig,
  });
  const { issues } = useIssuesQuery(projectId);
  const { relations } = useIssueRelationsQuery(projectId);
  const { members } = useMembersQuery(projectId, true);
  const { categories } = useCategoriesQuery(projectId);
  const { objectives } = useObjectivesQuery(projectId);

  const boardProjects = useMemo(
    () => singleProjectBoard({ id: projectId, key: projectKey }, members, categories, objectives),
    [projectId, projectKey, members, categories, objectives]
  );
  const statuses = useMemo(() => visibleStatuses(config), [config]);
  // The server sends each column in the view's order, computed against the
  // whole project (lib/server/view-share-board.ts): the board keeps it rather
  // than sorting again with the part of the project a guest receives.
  const servedOrder = useMemo(() => {
    const rank = new Map(issues.map((issue, index) => [issue.id, index]));
    return (a: Issue, b: Issue) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0);
  }, [issues]);

  // The ticket open in the panel. It closes by itself when the view stops
  // showing the ticket: the list no longer carries it.
  const [openId, setOpenId] = useState<string | null>(null);
  const openIssue = openId ? issues.find((issue) => issue.id === openId) ?? null : null;
  const open = (issue: Issue) => setOpenId(issue.id);

  return (
    <>
      <KanbanBoard
        issues={issues}
        allIssues={issues}
        relations={relations}
        statuses={statuses}
        sort={config.sort}
        sortDirection={config.display.sortDirection}
        comparator={servedOrder}
        projects={boardProjects}
        onOpenIssue={open}
        onOpenIssueById={setOpenId}
        onOpenPlan={open}
        onUpdateIssue={ignore}
        onAskNumo={ignore}
        onSetCategories={ignore}
        onMove={ignore}
        readOnly
      />
      <IssueSidePanel
        issue={openIssue}
        open={openIssue != null}
        onOpenChange={(next) => {
          if (!next) setOpenId(null);
        }}
        onOpenIssue={setOpenId}
      />
    </>
  );
}

/** How often a guest's tab asks for what the team changed on the board. */
const GUEST_BOARD_REFRESH_MS = 15_000;

/**
 * What the team changes while a guest looks at the board.
 *
 * A member receives it through the project's private Realtime channel
 * (lib/realtime-provider.tsx), which takes an account. A guest has none, so
 * their tab asks again on a timer while it is visible, like the guest of a
 * shared page (components/pages/share-shell.tsx): the issues, the view's
 * columns and order, and the ticket open in the panel with its activity.
 * Every query of this tab is the guest's, so all the mounted ones are asked.
 */
function GuestBoardUpdates() {
  const client = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void client.invalidateQueries({ refetchType: "active" }, { cancelRefetch: false });
    };
    const timer = window.setInterval(refresh, GUEST_BOARD_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [client]);
  return null;
}
