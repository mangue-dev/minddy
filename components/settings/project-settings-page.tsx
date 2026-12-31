"use client";

import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import { Suspense, useState } from "react";
import { CodeSimpleIcon as Code2, GitBranchIcon as GitBranch, ImportIcon, Link01Icon, MessageMultiple01Icon as MessagesSquare, PlugIcon as Plug, RepeatIcon as Repeat, Settings02Icon as Settings2, TagsIcon as Tags, UserGroupIcon as Users } from "@hugeicons/core-free-icons";
import { useAppRouter } from "@/lib/use-app-router";
import { AppTabRouteBoundary, useAppTabRoute } from "@/lib/app-tab-route-context";
import { useTranslations } from "next-intl";
import { ProjectTrashDialog } from "@/components/projects/project-trash-dialog";
import { useAuth } from "@/lib/auth-context";
import { useProjectLookup } from "@/lib/use-project-lookup";
import { ProjectUnavailable } from "@/components/project-unavailable";
import { useMembersQuery } from "@/lib/use-members-query";
import { userIdsWithoutRule } from "@/lib/smart-assign-config";
import { ProjectMembers } from "@/components/project-members";
import { ProjectCategories } from "@/components/project-categories";
import { ProjectIntegrations } from "@/components/project-integrations";
import { ProjectFeedbackSettings } from "@/components/project-feedback-settings";
import { ProjectCodeRepoSection } from "@/components/settings/project-code-repo-section";
import { ProjectGeneralSection } from "@/components/settings/project-general-section";
import { ProjectGitSection } from "@/components/settings/project-git-section";
import { ProjectImportSection } from "@/components/settings/project-import-section";
import { ProjectSecretsSection } from "@/components/settings/project-secrets-section";
import { ProjectSharesSection } from "@/components/settings/project-shares-section";
import { ProjectRecurrencesSection } from "@/components/settings/project-recurrences-section";
import { SmartAssignSection } from "@/components/settings/smart-assign-section";
import {
  PROJECT_SETTINGS_DEFAULT_TAB,
  PROJECT_SETTINGS_TAB_ALIASES,
  canOpenProjectSettingsTab,
  isSettingsTabShown,
  type ProjectSettingsTab,
} from "@/lib/settings-sections";
import type { SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { SettingsShell, type SettingsTab } from "@/components/settings-shell";
import { SettingsPageSkeleton } from "@/components/route-skeletons";
import { useQuery } from "@tanstack/react-query";
import { projectSharesQueryOptions } from "@/lib/project-shares";
import { useCanShareLinks } from "@/lib/use-public-reachability";
import { useAssistantContext } from "@/lib/assistant-panel-context";
import { SECRET_ICON, SMART_FILL_ICON } from "@/components/feature-icons";
import { projectSettingsTabReads } from "@/components/settings/settings-tab-reads";
import { AiInstructionsSection } from "@/components/settings/ai-instructions-section";

export default function ProjectSettingsPage(props: { browse?: SidebarBrowseTarget; projectId?: string } = {}) {
  return (
    <AppTabRouteBoundary>
      <Suspense fallback={<SettingsPageSkeleton />}>
        <ProjectSettingsInner {...props} />
      </Suspense>
    </AppTabRouteBoundary>
  );
}

function ProjectSettingsInner({ browse, projectId }: { browse?: SidebarBrowseTarget; projectId?: string }) {
  const t = useTranslations("Settings");
  const tRecurrence = useTranslations("Recurrence");
  // The URL carries the project's short code (`/projects/min-3f2a9c81/settings`),
  // never its id: the tab route expands it, as on the board.
  const { projectId: routeProjectId } = useAppTabRoute();
  const id = projectId ?? routeProjectId ?? "";
  const router = useAppRouter();
  const { user } = useAuth();
  // "Project not found" only once a fresh list confirms it (MIN-937).
  const projectLookup = useProjectLookup(id);
  const { project } = projectLookup;
  useAssistantContext(
    !browse && project ? { projectId: project.id, settings: "project" } : null,
  );

  // Same cache key as the assignment card and the Members tab: the
  // list is read here only to know if a tab deserves its badge,
  // and only when Smart Fill assigns issues — otherwise nothing to report.
  // Smart Fill is an owner-only tab: nobody else needs the badge.
  const { members } = useMembersQuery(
    id,
    project?.smart_assign_enabled === true && project.owner_id === user?.id,
  );
  // Without AI (MIN-851) the tabs of AI features are left out.
  const hasAi = useAiRoleAvailable("llm");
  const smartAssignIncomplete =
    members.length > 1 &&
    userIdsWithoutRule(
      members.map((m) => m.user_id),
      project?.smart_assign_rules
    ).length > 0;

  // A local instance has nobody to share with (MIN-1297): its Sharing tab
  // exists only while something is shared, to turn it off.
  const canShare = useCanShareLinks();
  const { data: shared } = useQuery({
    ...projectSharesQueryOptions(id),
    enabled: !canShare && !!project && project.owner_id === user?.id,
  });
  const showShares = canShare || shared?.boardEnabled === true || (shared?.shares.length ?? 0) > 0;

  const [confirmDelete, setConfirmDelete] = useState(false);

  // The SAME template as `loading.tsx`: it mounts a secondary sidebar, therefore the
  // Primary bar stays at the rail and nothing moves when the screen arrives.
  if (!project && projectLookup.state === "loading") {
    return <SettingsPageSkeleton />;
  }

  if (!project) return <ProjectUnavailable lookup={projectLookup} />;

  const isOwner = project.owner_id === user?.id;


  // Settings belong to the owner (MIN-962): members and readers keep the
  // General tab, to hide or leave the project, the member list, the folders
  // of their own computers, and the secrets they were given access to.
  const allTabs: (SettingsTab & { value: ProjectSettingsTab })[] = [
    {
      value: "general",
      label: t("generalTab"),
      icon: Settings2,
      content: (
        <ProjectGeneralSection
          project={project}
          isOwner={isOwner}
          onRequestDelete={() => setConfirmDelete(true)}
        />
      ),
    },
    {
      value: "categories",
      label: t("categoriesTab"),
      icon: Tags,
      // The section renders its own card: "New category" lives on its
      // title line and opens a row inside the list.
      content: <ProjectCategories projectId={project.id} />,
    },
    {
      value: "members",
      label: t("membersTab"),
      icon: Users,
      // The section renders its own cards: invite, members, pending
      // invitations.
      content: <ProjectMembers projectId={project.id} enabled />,
    },
    {
      value: "recurrences",
      label: t("recurrencesTab"),
      icon: Repeat,
      content: (
        <ProjectRecurrencesSection
          projectId={project.id}
          projectKey={project.key}
          title={tRecurrence("title")}
          description={tRecurrence("description")}
        />
      ),
    },
    {
      value: "smart-fill",
      label: t("smartFillTab"),
      icon: SMART_FILL_ICON,
      indicator: smartAssignIncomplete
        ? t("smartAssignIncompleteTab")
        : undefined,
      // Two cards, each with its own form and Save: who gets the issues, then
      // how Smart Fill should work for this team.
      content: (
        <>
          <SmartAssignSection project={project} isOwner={isOwner} />
          <AiInstructionsSection project={project} isOwner={isOwner} />
        </>
      ),
    },
    {
      value: "feedback",
      label: t("feedbackTab"),
      icon: MessagesSquare,
      // No envelope: this tab ALREADY renders its own groups (one per
      // channel). Wrapping it would draw a map within a map.
      content: <ProjectFeedbackSettings projectId={project.id} isOwner={isOwner} />,
    },
    {
      value: "git",
      label: t("gitTab"),
      icon: GitBranch,
      content: <ProjectGitSection project={project} />,
    },
    {
      value: "code",
      label: t("codeTab"),
      icon: Code2,
      content: <ProjectCodeRepoSection projectId={project.id} />,
    },
    {
      value: "secrets",
      label: t("secretsTab"),
      icon: SECRET_ICON,
      content: <ProjectSecretsSection projectId={project.id} />,
    },
    {
      value: "import",
      label: t("importTab"),
      icon: ImportIcon,
      content: (
        <ProjectImportSection projectId={project.id} isOwner={isOwner} />
      ),
    },
    {
      value: "integrations",
      label: t("integrationsTab"),
      icon: Plug,
      // No envelope: the section returns its OWN card, because “New
      // integration" lives in the group header and that button state
      // depends on the list, which only the section knows.
      content: <ProjectIntegrations projectId={project.id} isOwner={isOwner} />,
    },
    {
      value: "shares",
      label: t("sharesTab"),
      icon: Link01Icon,
      // The section renders its own cards: the collaboration board, then
      // one row per link.
      content: <ProjectSharesSection projectId={project.id} isOwner={isOwner} />,
    },
  ];
  const tabs = allTabs.filter((tab) =>
    canOpenProjectSettingsTab(tab.value, isOwner) && isSettingsTabShown(tab.value, hasAi) &&
    (tab.value !== "shares" || showShares));

  return (
    <>
      <SettingsShell
        browse={browse}
        title={t("title")}
        defaultTab={PROJECT_SETTINGS_DEFAULT_TAB}
        tabs={tabs}
        tabAliases={PROJECT_SETTINGS_TAB_ALIASES}
        tabReads={(tab) => projectSettingsTabReads(tab, project.id)}
        filterPlaceholder={(count) => t("filterPlaceholder", { count })}
        // “Hotspot” and “Exit Project” share the General tab
        // and exclude each other: the research must only propose that which is rendered.
        audience={isOwner ? "owner" : "member"}
      />

      <ProjectTrashDialog
        project={project}
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        onTrashed={() => router.replace("/home")}
      />
    </>
  );
}
