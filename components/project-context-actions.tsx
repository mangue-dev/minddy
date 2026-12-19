"use client";

import { projectHref, projectPath } from "@/lib/app-urls";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Delete02Icon,
  File02Icon,
  Layout3ColumnIcon,
  LogOutIcon,
  Logout03Icon,
  MessageMultiple01Icon,
  Settings01Icon,
  Target01Icon,
  UserAdd01Icon,
  ViewIcon,
  ViewOffIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { toast } from "sonner";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { ProjectTrashDialog } from "@/components/projects/project-trash-dialog";
import { useAuth } from "@/lib/auth-context";
import { removeMemberApi } from "@/lib/members-api";
import { useProjects } from "@/lib/projects-context";
import { useCreate } from "@/lib/create-context";
import { pageHref, pagesHref, replacePagesHistory } from "@/lib/pages-navigation";
import { forgetDraftPage, markDraftPage } from "@/lib/pages-draft";
import { useAppRouter } from "@/lib/use-app-router";
import { useCreatePage } from "@/lib/use-pages-query";
import { useHiddenProjects } from "@/lib/use-hidden-projects";
import { openProjectSharePanel } from "@/lib/project-share-panel";
import type { Project } from "@/lib/types";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { useCanInvite } from "@/lib/use-public-reachability";
import { useRoutineSchedulingConfigured } from "@/lib/use-routines-query";
import { ROUTINE_ICON } from "@/components/feature-icons";

const icon = (data: Parameters<typeof HugeiconsIcon>[0]["icon"]) => (
  <HugeiconsIcon icon={data} className="size-4" />
);

/**
 * "New page" in an explicit project: the page is created, then OPENED, and
 * stays a draft until something is written in it (lib/pages-draft.ts). The
 * command palette and the sidebar share it; the sidebar passes the project
 * that was right-clicked, which need not be the one on screen.
 */
export function useCreateProjectPage(
  navigateToWikiPage: (projectId: string, pageId: string) => void,
): (projectId: string) => void {
  const tPages = useTranslations("Pages");
  const createPage = useCreatePage();
  return useCallback(
    (projectId: string) => {
      void (async () => {
        try {
          const page = await createPage(projectId, {});
          markDraftPage(page.id);
          navigateToWikiPage(projectId, page.id);
          void page.settled.catch((err: unknown) => {
            forgetDraftPage(page.id);
            if (window.location.pathname === pageHref(projectId, page.id)) {
              replacePagesHistory(pagesHref(projectId));
            }
            toast.error(err instanceof Error ? err.message : tPages("createFailed"));
          });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : tPages("createFailed"));
        }
      })();
    },
    [createPage, navigateToWikiPage, tPages],
  );
}

const ProjectActionsContext = createContext<((project: Project) => ContextMenuAction[]) | null>(null);

/**
 * Hands the shell's project actions to rows rendered deep inside the sidebar
 * (the project switcher row on desktop and mobile) without threading them
 * through every sidebar layer.
 */
export const ProjectContextActionsProvider = ProjectActionsContext.Provider;

export function useProjectRowActions(project: Project | null | undefined): ContextMenuAction[] {
  const build = useContext(ProjectActionsContext);
  return useMemo(() => (project && build ? build(project) : []), [build, project]);
}

/** The project tabs whose sidebar row offers a creation entry. */
export type ProjectTabKind = "tickets" | "objectives" | "pages" | "feedback" | "routines";

export interface ProjectContextActions {
  /**
   * A "New" submenu, settings, the personal Hide/Show project entry, then
   * Leave the project for a member, or Move to trash for the owner (last).
   */
  projectActions: (project: Project) => ContextMenuAction[];
  /** The creation entry of one project tab ("New objective" on Objectives…). */
  tabActions: (project: Project, tab: ProjectTabKind) => ContextMenuAction[];
  /** The trash confirmation; render it once next to the sidebar. */
  dialog: ReactNode;
}

/**
 * Right-click actions for project rows (MIN-685). Every action is bound to
 * the project passed in, never to the route: the home panel lists every
 * project, and acting on the one under the pointer is the whole point.
 */
export function useProjectContextActions({
  createProjectPage,
}: {
  createProjectPage: (projectId: string) => void;
}): ProjectContextActions {
  const t = useTranslations("Nav");
  const tc = useTranslations("Common");
  const tPages = useTranslations("Pages");
  const tFeedback = useTranslations("FeedbackBoard");
  const tRoutines = useTranslations("Routines");
  const tMembers = useTranslations("Members");
  const tSettings = useTranslations("Settings");
  const { user } = useAuth();
  const { refetch: refetchProjects } = useProjects();
  // A routine runs from the scheduler (MIN-863): none is offered without it.
  const routineSchedulingConfigured = useRoutineSchedulingConfigured();
  // Nobody else reaches a local instance (MIN-1166): no one to invite.
  const canInvite = useCanInvite();
  const { openCreateIssue, openCreateObjective } = useCreate();
  const router = useAppRouter();
  const pathname = usePathname();
  const { isHidden, setProjectHidden } = useHiddenProjects();
  const [trashTarget, setTrashTarget] = useState<Project | null>(null);
  const [hideTarget, setHideTarget] = useState<Project | null>(null);
  // The title keeps naming the project while the dialog animates out.
  const shownHideTarget = useRef(hideTarget);
  if (hideTarget) shownHideTarget.current = hideTarget;
  const [leaveTarget, setLeaveTarget] = useState<Project | null>(null);
  const shownLeaveTarget = useRef(leaveTarget);
  if (leaveTarget) shownLeaveTarget.current = leaveTarget;
  const [leaving, setLeaving] = useState(false);

  const createActions = useCallback(
    (project: Project): Record<ProjectTabKind, ContextMenuAction> => ({
      tickets: {
        id: "project-new-issue",
        label: t("newIssue"),
        icon: icon(Layout3ColumnIcon),
        transfersFocus: true,
        onSelect: () => openCreateIssue({ projectId: project.id }),
      },
      objectives: {
        id: "project-new-objective",
        label: t("newObjective"),
        icon: icon(Target01Icon),
        transfersFocus: true,
        onSelect: () => openCreateObjective({ projectId: project.id }),
      },
      pages: {
        id: "project-new-page",
        label: tPages("newPage"),
        icon: icon(File02Icon),
        onSelect: () => createProjectPage(project.id),
      },
      feedback: {
        id: "project-new-feedback",
        label: tFeedback("newFeedback"),
        icon: icon(MessageMultiple01Icon),
        // The composer lives on the feedback page, which owns its members
        // and board settings; `?new=1` asks that page to open it once.
        onSelect: () => router.push(`${projectPath(project.id)}/feedback?new=1`),
      },
      routines: {
        id: "project-new-routine",
        label: tRoutines("newRoutine"),
        icon: icon(ROUTINE_ICON),
        transfersFocus: true,
        // The routines screen opens its home once for `?new=1`.
        onSelect: () => router.push(projectHref(project.id, "routines", { new: 1 })),
      },
    }),
    [createProjectPage, openCreateIssue, openCreateObjective, router, t, tFeedback, tPages, tRoutines],
  );

  const projectActions = useCallback(
    (project: Project): ContextMenuAction[] => {
      const create = createActions(project);
      // Readers (MIN-693) have nothing to create in the project.
      const writable = capabilitiesForProject(project, user?.id).canWrite;
      const actions: ContextMenuAction[] = [
        ...(writable
          ? [{
            id: "project-new",
            label: t("new"),
            icon: icon(Add01Icon),
            children: [create.tickets, create.objectives, create.pages],
          }]
          : []),
        // The owner and members invite (MIN-1105); the share panel holds the
        // whole of member management (MIN-1089), for the project under the pointer.
        ...(writable && canInvite
          ? [{
            id: "project-invite",
            label: tMembers("inviteToProject"),
            icon: icon(UserAdd01Icon),
            transfersFocus: true,
            onSelect: () => openProjectSharePanel({ projectId: project.id }),
          }]
          : []),
        {
          id: "project-settings",
          label: t("projectSettings"),
          icon: icon(Settings01Icon),
          onSelect: () => router.push(projectPath(project.id, "settings")),
        },
        // A personal preference (MIN-692), open to every member. Hiding takes
        // the project out of my navigation, so it asks first and reads as
        // destructive, right above Move to trash; showing it again is
        // harmless and immediate.
        isHidden(project.id)
          ? {
            id: "project-show",
            label: t("showProject"),
            icon: icon(ViewIcon),
            onSelect: () => { void setProjectHidden(project, false); },
          }
          : {
            id: "project-hide",
            label: t("hideProject"),
            icon: icon(ViewOffIcon),
            variant: "destructive",
            transfersFocus: true,
            onSelect: () => setHideTarget(project),
          },
        // A member leaves from here as from the project's settings; the
        // owner cannot leave their own project, they trash or transfer it.
        ...(user && project.owner_id !== user.id
          ? [{
            id: "project-leave",
            label: tSettings("leaveProjectLabel"),
            icon: icon(LogOutIcon),
            variant: "destructive" as const,
            transfersFocus: true,
            onSelect: () => setLeaveTarget(project),
          }]
          : []),
      ];
      // Same rule as the settings' danger zone: only the owner may trash.
      if (user && project.owner_id === user.id) {
        actions.push({
          id: "project-trash",
          label: tc("moveToTrash"),
          icon: icon(Delete02Icon),
          variant: "destructive",
          transfersFocus: true,
          onSelect: () => setTrashTarget(project),
        });
      }
      return actions;
    },
    [canInvite, createActions, isHidden, router, setProjectHidden, t, tc, tMembers, tSettings, user],
  );

  const tabActions = useCallback(
    (project: Project, tab: ProjectTabKind) =>
      // A routine spends the owner's budget: only the owner schedules one.
      // The plan gate is the navigation's (components/app-shell-chrome.tsx).
      (tab === "routines"
        ? project.owner_id === user?.id && routineSchedulingConfigured
        : capabilitiesForProject(project, user?.id).canWrite)
        ? [createActions(project)[tab]] : [],
    [createActions, routineSchedulingConfigured, user?.id],
  );

  const onTrashed = useCallback(
    (projectId: string) => {
      // Leave only a screen that belongs to the trashed project.
      const base = projectPath(projectId);
      if (pathname === base || pathname.startsWith(`${base}/`)) router.replace("/home");
    },
    [pathname, router],
  );

  const leave = async () => {
    if (!user || !leaveTarget) return;
    const project = leaveTarget;
    setLeaving(true);
    try {
      await removeMemberApi(project.id, user.id);
      toast.success(tSettings("leftProject", { name: project.name }));
      refetchProjects();
      onTrashed(project.id);
      setLeaveTarget(null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLeaving(false);
    }
  };

  const dialog = (
    <>
      <ProjectTrashDialog
        project={trashTarget}
        open={trashTarget !== null}
        onOpenChange={(open) => { if (!open) setTrashTarget(null); }}
        onTrashed={onTrashed}
      />
      <ConfirmDeleteDialog icon={ViewOffSlashIcon}
        open={hideTarget !== null}
        onOpenChange={(open) => { if (!open) setHideTarget(null); }}
        title={t("hideProjectConfirmTitle", { name: shownHideTarget.current?.name ?? "" })}
        description={t("hideProjectConfirmDescription")}
        confirmLabel={t("hideProject")}
        cancelLabel={tc("cancel")}
        onConfirm={() => {
          if (hideTarget) void setProjectHidden(hideTarget, true);
        }}
      />
      <ConfirmDeleteDialog icon={Logout03Icon}
        open={leaveTarget !== null}
        onOpenChange={(open) => { if (!open && !leaving) setLeaveTarget(null); }}
        title={tSettings("leaveProjectTitle", { name: shownLeaveTarget.current?.name ?? "" })}
        description={tSettings("leaveProjectDescription")}
        confirmLabel={tSettings("leave")}
        cancelLabel={tc("cancel")}
        onConfirm={leave}
        isLoading={leaving}
      />
    </>
  );

  return useMemo(
    () => ({ projectActions, tabActions, dialog }),
    // `dialog` is a fresh element each render; it only depends on these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [projectActions, tabActions, trashTarget, hideTarget, leaveTarget, leaving, onTrashed],
  );
}
