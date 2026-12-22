"use client";

import { projectPath, routineHref } from "@/lib/app-urls";
import { projectSegmentFromPath } from "@/lib/project-id-from-path";
import { useCallback, useMemo, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { AppTabRouteProvider } from "@/lib/app-tab-route-context";
import { useAppNavigation } from "@/lib/use-app-router";
import { AgentsPlanGate } from "@/components/billing/agents-plan-gate";
import type { SidebarBrowseTarget } from "@/components/secondary-sidebar";
import type { MobileMenuNavigation } from "@/components/mobile-navigation";

const loading = () => <div className="flex flex-col gap-2 pt-2" aria-busy="true">
  {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-14 rounded-lg" />)}
</div>;
const PullRequests = dynamic(() => import("./pull-requests/pull-requests-page").then((module) => module.PullRequestsPage), { loading, ssr: false });
const Agents = dynamic(() => import("./code-agent/agents-page").then((module) => module.AgentsPage), { loading, ssr: false });
const Routines = dynamic(() => import("./routines/routines-panel").then((module) => module.RoutinesPanel), { loading, ssr: false });
const Objectives = dynamic(() => import("./objectives/objectives-page").then((module) => module.ObjectivesCollection), { loading, ssr: false });
const Triage = dynamic(() => import("./triage/triage-page").then((module) => module.TriagePage), { loading, ssr: false });
const Feedback = dynamic(() => import("./feedback/feedback-team-page").then((module) => module.FeedbackTeamPage), { loading, ssr: false });
const AccountSettings = dynamic(() => import("./settings/account-settings-page"), { loading, ssr: false });
const ProjectSettings = dynamic(() => import("./settings/project-settings-page"), { loading, ssr: false });
const Pages = dynamic(() => import("./pages/pages-shell").then((module) => module.PagesShell), { loading, ssr: false });

/** The real collection owns its navigation state while the current page stays put. */
function BrowseCollection({ href, navigation, children }: {
  href: string;
  navigation: MobileMenuNavigation;
  children: (browse: SidebarBrowseTarget) => ReactNode;
}) {
  const router = useRouter();
  const open = useAppNavigation();
  const { onNavigate, headerHost } = navigation;
  const select = useCallback((destination: string) => {
    // The sheet closes now, outside the navigation's transition: closed from
    // inside it, the sheet stayed up until the destination had loaded and hid
    // its skeleton. A link in the menu closes it the same way (AppLink).
    onNavigate();
    open(destination, () => router.push(destination));
  }, [open, onNavigate, router]);
  const browse = useMemo(() => ({ headerHost, onSelect: select }), [headerHost, select]);
  const route = useMemo(() => ({ pathname: href, search: "", projectSegment: projectSegmentFromPath(href) }), [href]);
  return <AppTabRouteProvider route={route} active={false}>{children(browse)}</AppTabRouteProvider>;
}

export function MobilePullRequestsMenu(navigation: MobileMenuNavigation) {
  return <BrowseCollection href="/pull-requests" navigation={navigation}>{(browse) => <AgentsPlanGate><PullRequests browse={browse} /></AgentsPlanGate>}</BrowseCollection>;
}

export function MobileAgentsMenu(navigation: MobileMenuNavigation) {
  return <BrowseCollection href="/agents" navigation={navigation}>{(browse) => <Agents browse={browse} />}</BrowseCollection>;
}

export function MobileProjectMenu({ projectId, kind, ...navigation }: {
  projectId: string;
  kind: "objectives" | "pages" | "triage" | "feedback" | "routines";
} & MobileMenuNavigation) {
  return <BrowseCollection href={`${projectPath(projectId)}/${kind}`} navigation={navigation}>{(browse) =>
    kind === "objectives" ? <Objectives projectId={projectId} browse={browse} /> :
    kind === "routines" ? <AgentsPlanGate><Routines projectId={projectId} browse={browse} selectedId={null}
      onSelect={(id) => browse.onSelect(id ? routineHref(id, projectId) : projectPath(projectId, "routines"))} /></AgentsPlanGate> :
    kind === "pages" ? <Pages browse={browse} /> :
    kind === "triage" ? <Triage browse={browse} /> : <Feedback browse={browse} />
  }</BrowseCollection>;
}

export function MobileSettingsMenu({ projectId, ...navigation }: { projectId?: string } & MobileMenuNavigation) {
  return <BrowseCollection href={projectId ? projectPath(projectId, "settings") : "/settings"} navigation={navigation}>{(browse) =>
    projectId ? <ProjectSettings projectId={projectId} browse={browse} /> : <AccountSettings browse={browse} />
  }</BrowseCollection>;
}
