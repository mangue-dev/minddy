"use client";

// The guest's side of a share link (MIN-1065): the page surface a member
// uses, without the project around it.

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageView } from "@/components/pages/page-view";
import { AssistantPanelProvider } from "@/lib/assistant-panel-context";
import { AuthProvider } from "@/lib/auth-context";
import { IssuePanelProvider } from "@/lib/issue-panel-context";
import { PagePanelProvider, usePagePanelActions, usePagePanelTarget } from "@/lib/page-panel-context";
import { useRetainedWhileClosing } from "@/lib/use-retained-while-closing";
import { GlobalPagePanel } from "@/components/global-page-panel";
import type { ProjectsContextValue } from "@/lib/projects-context";
import {
  ProjectRolesContext,
  ProjectsContext,
  type ViewerProjectRole,
} from "@/lib/projects-context-store";
import { shareViewerRole } from "@/lib/share-access";
import { ShareContext, sharePageHref, type ShareViewer } from "@/lib/share-context";
import { onShareLocked, setShareRequestToken, shareRequestToken } from "@/lib/share-request";

const MAX_GUEST_NAME_LENGTH = 60;

/**
 * A guest has no project list: nothing to mention, nothing to move a page
 * to. Components that read the list find it empty, and its writers refuse.
 */
const refuse = () => Promise.reject(new Error("Not available on a shared link"));
const NO_PROJECTS: ProjectsContextValue = {
  projects: [],
  hasData: true,
  loading: false,
  fetching: false,
  error: null,
  createProject: refuse,
  updateProject: refuse,
  deleteProject: refuse,
  refetch: () => Promise.resolve(),
  openCreateProject: () => {},
  projectDrafts: [],
  saveProjectDraft: refuse,
  deleteProjectDraft: refuse,
  openProjectDraft: () => {},
  resumeProjectDraft: () => {},
};

/** The page a share address names: its root, or a page below it. */
function pageOfPath(share: Pick<ShareViewer, "token" | "rootPageId">, pathname: string): string {
  const prefix = `/p/${share.token}/`;
  const segment = pathname.startsWith(prefix) ? pathname.slice(prefix.length).split("/")[0] : "";
  return segment || share.rootPageId;
}

/**
 * The interface of a share's guest.
 *
 * Nothing here is a second page interface: it mounts `PageView`, the surface
 * the signed-in application shows, and gives it three things the application
 * shell gives a member. The share named on every request
 * (lib/share-request.ts), the guest's capabilities in the one project
 * (`ProjectRolesContext`, what `useProjectCapabilities` reads), and
 * navigation that stays inside the link's own addresses.
 *
 * What it leaves out is the project: no sidebar, no member list, no Numo, no
 * sharing. A guest who has not given a name yet reads; the bar above the page
 * asks for the name the link's access needs.
 */
export function ShareShell({ share, pageId }: { share: ShareViewer; pageId: string }) {
  // During render, before any child asks the page API: effects of children
  // run before this component's own.
  if (shareRequestToken() !== share.token) setShareRequestToken(share.token);
  const router = useRouter();
  const mounts = useRef(0);
  useEffect(() => {
    const token = share.token;
    const live = mounts;
    live.current += 1;
    setShareRequestToken(token);
    // The link changed under an open tab: back to the server, which shows
    // the password form or the page as it now stands.
    let reloading = false;
    const reload = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    onShareLocked(reload);
    return () => {
      live.current -= 1;
      // Not during the teardown itself: the children of a shell that is
      // mounted again at once (a remount) would ask without their share.
      window.setTimeout(() => {
        if (live.current > 0 || shareRequestToken() !== token) return;
        setShareRequestToken(null);
        onShareLocked(null);
      }, 0);
    };
  }, [share.token]);

  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 } },
  }));

  // What the link grants once the guest is named; reading until then.
  const granted = share.guest ? share.access : "read";
  const roles = useMemo(() => {
    const { role, canComment } = shareViewerRole(granted);
    return new Map<string, ViewerProjectRole>([[share.projectId, { role, canComment }]]);
  }, [share.projectId, granted]);

  const [current, setCurrent] = useState(pageId);
  const { token, rootPageId, includeChildren } = share;
  useEffect(() => {
    const onPop = () => setCurrent(pageOfPath({ token, rootPageId }, window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [token, rootPageId]);
  const navigate = useCallback((id: string) => {
    // A link that shares one page has nowhere else to go.
    if (!includeChildren && id !== rootPageId) return;
    window.history.pushState(null, "", sharePageHref({ token, rootPageId }, id));
    setCurrent(id);
  }, [token, rootPageId, includeChildren]);
  const hrefFor = useCallback(
    (id: string) => sharePageHref({ token, rootPageId }, id), [token, rootPageId]);

  return (
    <AuthProvider discoverOAuthProviders={false}>
      <QueryClientProvider client={client}>
        <ProjectsContext.Provider value={NO_PROJECTS}>
        <ProjectRolesContext.Provider value={roles}>
          <ShareContext.Provider value={share}>
          <AssistantPanelProvider>
          <IssuePanelProvider>
          <PagePanelProvider>
            <div className="flex min-h-0 flex-1 flex-col">
              {!share.guest && share.access !== "read" && (
                <GuestNameBar share={share} onJoined={() => router.refresh()} />
              )}
              <GuestPage
                key={current}
                projectId={share.projectId}
                pageId={current}
                canPreview={includeChildren}
                onNavigate={navigate}
              />
            </div>
            <GuestPagePanelHost hrefFor={hrefFor} onExpand={navigate} />
            <GuestLiveUpdates projectId={share.projectId} />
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

/**
 * The page on screen. An entry of a database opens beside its table first, in
 * the side panel, as in the application; anything else replaces the page.
 */
function GuestPage({ projectId, pageId, canPreview, onNavigate }: {
  projectId: string;
  pageId: string;
  /** The link includes the pages below the shared one, entries among them. */
  canPreview: boolean;
  onNavigate: (id: string) => void;
}) {
  const { openPage } = usePagePanelActions();
  return (
    <PageView
      projectId={projectId}
      pageId={pageId}
      onNavigate={(id, databaseId) => {
        if (databaseId && canPreview) openPage(projectId, id);
        else onNavigate(id);
      }}
    />
  );
}

/** How often a guest's tab asks for what the others changed around the page. */
const GUEST_REFRESH_MS = 2_000;

/**
 * What changes outside the page's text, for a guest: database cells and
 * columns, titles, new and removed entries, saved views.
 *
 * A member receives those through the project's private Realtime channel
 * (lib/realtime-provider.tsx), which takes an account. A guest has none, so
 * their tab asks again on the short timer the body's journal already uses
 * (lib/use-page-collaboration.ts), while it is visible. The queries merge the
 * answer with the guest's own pending writes, as they do after a broadcast.
 */
function GuestLiveUpdates({ projectId }: { projectId: string }) {
  const client = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      for (const queryKey of [["pages", projectId], ["page-database-views", projectId]]) {
        void client.invalidateQueries({ queryKey, refetchType: "active" }, { cancelRefetch: false });
      }
    };
    const timer = window.setInterval(refresh, GUEST_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [client, projectId]);
  return null;
}

/** The side panel of the guest shell: the application's, on the link's own addresses. */
function GuestPagePanelHost({ hrefFor, onExpand }: {
  hrefFor: (pageId: string) => string;
  onExpand: (pageId: string) => void;
}) {
  const liveTarget = usePagePanelTarget();
  const target = useRetainedWhileClosing(liveTarget);
  const { closePage } = usePagePanelActions();
  if (!target) return null;
  return (
    <GlobalPagePanel
      key={`${target.projectId}:${target.pageId}`}
      projectId={target.projectId}
      pageId={target.pageId}
      open={liveTarget != null}
      onClose={closePage}
      hrefFor={hrefFor}
      onExpand={onExpand}
    />
  );
}

/** Asks for the name that commenting or editing through this link takes. */
function GuestNameBar({ share, onJoined }: { share: ShareViewer; onJoined: () => void }) {
  const t = useTranslations("PublicPage");
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = name.trim();
    if (!value || pending) return;
    setPending(true);
    try {
      const response = await fetch(`/api/shares/${encodeURIComponent(share.token)}/guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: value }),
      });
      if (response.status === 401) {
        window.location.reload();
        return;
      }
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || t("guestJoinFailed"));
      }
      onJoined();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("guestJoinFailed"));
      setPending(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-4 py-2 print:hidden"
    >
      <label htmlFor="share-guest-name" className="text-sm text-muted-foreground">
        {share.access === "edit" ? t("guestNameToEdit") : t("guestNameToComment")}
      </label>
      <Input
        id="share-guest-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={MAX_GUEST_NAME_LENGTH}
        autoComplete="name"
        placeholder={t("guestNamePlaceholder")}
        className="h-8 w-56"
      />
      <Button type="submit" size="sm" disabled={!name.trim() || pending}>
        {t("guestJoin")}
      </Button>
    </form>
  );
}
