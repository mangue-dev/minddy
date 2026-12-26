"use client";

import { useId, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Note01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { ConnectAgentDialog } from "@/components/first-run/connect-agent-dialog";
import { InvitePeopleDialog } from "@/components/first-run/invite-people-dialog";
import {
  AgentArt,
  BoardArt,
  IssueArt,
  NumoArt,
  PageArt,
  TeamArt,
} from "@/components/home/home-newcomer-art";
import { OnboardingJoinDialog } from "@/components/home/onboarding-join-dialog";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { NumoFace } from "@/components/numo-face";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuth } from "@/lib/auth-context";
import { useCreate } from "@/lib/create-context";
import { tourProjectId } from "@/lib/onboarding";
import { useProjects } from "@/lib/projects-context";
import { useNumoAvailable } from "@/lib/use-ai-availability";
import { useDocumentationHref } from "@/lib/use-documentation-href";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { useCanInvite } from "@/lib/use-public-reachability";
import { cn } from "@/lib/utils";

// The import wizard (CSV parsing, column mapping) loads on its first opening.
const OnboardingImportDialog = dynamic(
  () => import("@/components/home/onboarding-import-dialog").then((m) => m.OnboardingImportDialog),
  { ssr: false },
);

/**
 * Home for an account that has nothing to resume yet (MIN-1354): the one
 * thing to do next beside a picture of what it gives, then what else minddy
 * does. It offers what the getting-started tour offers, under the same
 * conditions, so a step skipped there is found again here.
 */
export function HomeNewcomer({ stage }: { stage: "no_project" | "first_issue" }) {
  return stage === "no_project" ? <FirstProject /> : <FirstIssue />;
}

function FirstProject() {
  const t = useTranslations("Home");
  const tOnboarding = useTranslations("Onboarding");
  const { openCreateProject } = useProjects();
  // Nobody else reaches a local instance: there is no project to join.
  const canJoin = useCanInvite();
  const [joinOpen, setJoinOpen] = useState(false);
  return (
    <>
      <Hero
        testId="home-no-project"
        title={t("firstProjectTitle")}
        body={t("firstProjectBody")}
        actions={(
          <>
            <Button onClick={openCreateProject}>{tOnboarding("projectCta")}</Button>
            {canJoin && <Button variant="outline" onClick={() => setJoinOpen(true)}>{tOnboarding("joinCta")}</Button>}
          </>
        )}
        art={<BoardArt />}
        cut
      />
      <Discover title={t("discoverTitle")} pages />
      {canJoin && <OnboardingJoinDialog open={joinOpen} onOpenChange={setJoinOpen} />}
    </>
  );
}

function FirstIssue() {
  const t = useTranslations("Home");
  const tOnboarding = useTranslations("Onboarding");
  const { user } = useAuth();
  const { projects } = useProjects();
  const { openCreateIssue } = useCreate();
  const hasAi = useNumoAvailable();
  const mobile = useMobileLayout() === true;
  const canInvite = useCanInvite();
  const [importOpen, setImportOpen] = useState(false);
  // Mounted on first opening, then kept so it can animate out.
  const [importMounted, setImportMounted] = useState(false);
  if (importOpen && !importMounted) setImportMounted(true);

  // The project the tour would be about, among those the reader may write to.
  const writable = projects.filter((project) => capabilitiesForProject(project, user?.id).canWrite);
  const projectId = tourProjectId(writable, null, user?.id);
  const project = writable.find((candidate) => candidate.id === projectId);
  if (!project) return null;
  // Importing writes into a project of one's own; a computer has the CSV.
  const canImport = !mobile && projects.some((candidate) => candidate.owner_id === user?.id);

  return (
    <>
      <Hero
        testId="home-first-issue"
        title={t("firstIssueTitle", { project: project.name })}
        body={t(hasAi ? "firstIssueBody" : "firstIssueBodyNoAi")}
        actions={(
          <>
            <Button onClick={() => openCreateIssue({ projectId: project.id, source: "home" })}>
              {tOnboarding("ticketsCreateCta")}
            </Button>
            {canImport && <Button variant="outline" onClick={() => setImportOpen(true)}>{tOnboarding("ticketsImportCta")}</Button>}
          </>
        )}
        art={<IssueArt />}
      />
      <Discover title={t("continueTitle")} inviteTo={canInvite ? project.id : null} />
      {importMounted && (
        <OnboardingImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={() => setImportOpen(false)} />
      )}
    </>
  );
}

/** The next step, with its picture beside it, or under it on a narrow column. */
function Hero({ title, body, actions, art, cut = false, testId }: {
  title: string;
  body: string;
  actions: ReactNode;
  art: ReactNode;
  /** The picture runs past the bottom edge. */
  cut?: boolean;
  testId: string;
}) {
  const headingId = useId();
  return (
    <section
      {...GROUP_SURFACE}
      aria-labelledby={headingId}
      data-testid={testId}
      className={cn(
        "flex flex-col gap-8 overflow-hidden rounded-xl bg-control px-4.5 pt-5 @3xl/home:h-62 @3xl/home:flex-row @3xl/home:items-center @3xl/home:gap-11 @3xl/home:px-7 @3xl/home:py-0",
        cut ? "h-100" : "pb-4.5",
      )}
    >
      <div className="flex min-w-0 flex-col gap-2 @3xl/home:flex-1">
        <h2 id={headingId} className="text-lg leading-[1.3] font-semibold text-balance wrap-break-word">{title}</h2>
        <p className="text-sm leading-[1.45] text-pretty text-muted-foreground">{body}</p>
        <div className="flex flex-wrap gap-2 pt-2.5">{actions}</div>
      </div>
      <div aria-hidden inert className={cn("min-w-0 select-none @3xl/home:w-96", cut && "@3xl/home:self-start @3xl/home:pt-7")}>
        {art}
      </div>
    </section>
  );
}

/** What else minddy does, one card each: only what this account can use. */
function Discover({ title, pages = false, inviteTo = null }: { title: string; pages?: boolean; inviteTo?: string | null }) {
  const t = useTranslations("Home");
  const tOnboarding = useTranslations("Onboarding");
  const headingId = useId();
  const pagesGuide = useDocumentationHref("pages");
  const hasNumo = useNumoAvailable();
  const { open: openAssistant } = useAssistantPanelActions();
  const [agentOpen, setAgentOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5">
      <h2 id={headingId} className="text-sm font-medium text-muted-foreground">{title}</h2>
      <div className="grid gap-2 @2xl/home:auto-cols-fr @2xl/home:grid-flow-col @2xl/home:gap-3">
        {pages && (
          <DiscoverCard
            href={pagesGuide}
            icon={<HugeiconsIcon icon={Note01Icon} className="size-4.5 text-muted-foreground" />}
            art={<PageArt />}
            title={t("pagesTitle")}
            body={t("pagesBody")}
            action={t("pagesCta")}
          />
        )}
        {inviteTo && (
          <DiscoverCard
            onClick={() => setInviteOpen(true)}
            icon={<HugeiconsIcon icon={UserAdd01Icon} className="size-4.5 text-muted-foreground" />}
            art={<TeamArt />}
            title={t("teamTitle")}
            body={t("teamBody")}
            action={tOnboarding("inviteCta")}
          />
        )}
        <DiscoverCard
          onClick={() => setAgentOpen(true)}
          icon={<McpAgentLogo agent="claude" size={18} />}
          art={<AgentArt />}
          title={t("agentsTitle")}
          body={t("agentsBody")}
          action={tOnboarding("mcpCta")}
        />
        {hasNumo && (
          <DiscoverCard
            onClick={() => openAssistant({ projectId: null })}
            icon={<NumoFace className="w-4.5 text-primary" outlineWidth={3} />}
            art={<NumoArt />}
            title="Numo"
            body={t("numoBody")}
            action={tOnboarding("numoCta")}
          />
        )}
      </div>
      <ConnectAgentDialog source="home" open={agentOpen} onOpenChange={setAgentOpen} onConnected={() => setAgentOpen(false)} />
      {inviteTo && <InvitePeopleDialog projectId={inviteTo} open={inviteOpen} onOpenChange={setInviteOpen} />}
    </section>
  );
}

const DISCOVER_CARD =
  "group flex min-w-0 items-start gap-3 rounded-lg bg-control px-4 py-3.5 text-left outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover active:bg-control-hover @2xl/home:flex-col @2xl/home:items-stretch @2xl/home:rounded-xl @2xl/home:px-2.5 @2xl/home:pt-2.5";

/** A picture and a sentence; a row with an icon on a narrow column. The whole card acts. */
function DiscoverCard({ href, onClick, icon, art, title, body, action }: {
  /** A guide, in a new tab. */
  href?: string;
  onClick?: () => void;
  icon: ReactNode;
  art: ReactNode;
  title: string;
  body: string;
  action: string;
}) {
  const content = (
    <>
      <span aria-hidden className="flex size-4.5 shrink-0 items-center justify-center pt-0.5 @2xl/home:hidden">{icon}</span>
      <span aria-hidden inert className="hidden h-27 shrink-0 overflow-hidden rounded-md bg-background p-3.5 text-foreground select-none @2xl/home:block">
        {art}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 @2xl/home:gap-1 @2xl/home:px-1.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-md leading-[1.4] text-pretty text-muted-foreground">{body}</span>
        <span className="mt-auto hidden pt-1 text-md font-medium text-primary underline-offset-4 group-hover:underline group-focus-visible:underline @2xl/home:block">
          {action}
        </span>
      </span>
    </>
  );
  return href
    ? <a {...GROUP_SURFACE} href={href} target="_blank" rel="noopener noreferrer" className={DISCOVER_CARD}>{content}</a>
    : <button {...GROUP_SURFACE} type="button" onClick={onClick} className={DISCOVER_CARD}>{content}</button>;
}
