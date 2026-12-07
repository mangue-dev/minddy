"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { LoadingRegion } from "@/components/loading-skeletons";
import { PageHeading, PAGE_SCROLL } from "@/components/page-heading";
import { PageScroll } from "@/components/page-scroll";
import { ProjectOrb } from "@/components/project-orb";
import { ProviderConnectButtons } from "@/components/git/provider-connect-buttons";
import { SearchSelect } from "@/components/search-select";
import { useAuth } from "@/lib/auth-context";
import type { MessageKey } from "@/lib/i18n-keys";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { useProjects } from "@/lib/projects-context";
import type { PullRequestSection } from "@/lib/pull-request-sections";
import { useGitRepoLinking } from "@/lib/use-git-repo-linking";
import { useProjectGitLinkQuery } from "@/lib/use-project-git-link-query";
import { cn } from "@/lib/utils";

/** The review queues the home counts: the sections that hold open pull requests. */
export const HOME_QUEUES = ["created", "review", "team"] as const satisfies readonly PullRequestSection[];
export type PullRequestQueue = typeof HOME_QUEUES[number];

const QUEUE_LABELS: Record<PullRequestQueue, MessageKey<"PullRequests">> = {
  created: "sectionCreatedByMe",
  review: "sectionMyReview",
  team: "sectionTeamReview",
};

/**
 * The code review home (MIN-1091): what the pane shows when no pull request
 * is open in it, whether no repository is linked yet, the linked ones have no
 * pull request, or the checked sections hold none.
 *
 * It says why the pane is empty, counts the open pull requests of each review
 * queue that has some (a count opens its queue), and links a repository to a project
 * without a detour through that project's settings.
 */
export function PullRequestsHome({
  description,
  action,
  queueCounts,
  countsPartial = false,
  linkedProjectIds,
  onShowQueue,
}: {
  /** Why no pull request is open: no repository, none yet, none in the sections. */
  description: string;
  /** The gesture that answers `description`, when there is one. */
  action?: ReactNode;
  /** Open pull requests per queue, among the ones the list has loaded. */
  queueCounts: Record<PullRequestQueue, number>;
  /** The list holds more open pull requests than it loaded: counts are floors. */
  countsPartial?: boolean;
  /** Projects that already have a repository. */
  linkedProjectIds: readonly string[];
  onShowQueue: (queue: PullRequestQueue) => void;
}) {
  const t = useTranslations("PullRequests");
  // A queue with nothing open has nothing to show or to open.
  const openQueues = HOME_QUEUES.filter((queue) => queueCounts[queue] > 0);
  return (
    <PageScroll className={cn("min-w-0 flex-1", PAGE_SCROLL)} data-testid="pull-requests-home">
      <div className="mx-auto flex max-w-content min-w-0 flex-col gap-8">
        <div className="flex flex-col items-start gap-4">
          {/* The sidebar already holds the page's h1. */}
          <PageHeading as="h2" title={t("title")} description={description} />
          {action}
        </div>
        {openQueues.length > 0 ? (
          <ul aria-label={t("homeQueues")} className="-mx-3 flex flex-wrap gap-x-4 gap-y-2">
            {openQueues.map((queue) => (
              <li key={queue}>
                <button
                  type="button"
                  onClick={() => onShowQueue(queue)}
                  className="flex flex-col gap-1 rounded-lg px-3 py-2 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="text-2xl leading-tight font-semibold tabular-nums">
                    {queueCounts[queue]}{countsPartial ? "+" : ""}
                  </span>
                  <span className="text-sm text-muted-foreground">{t(QUEUE_LABELS[queue])}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <LinkRepository linkedProjectIds={linkedProjectIds} />
      </div>
    </PageScroll>
  );
}

/**
 * Links a repository to one of the user's projects, in place. Only a
 * project's owner can link its repository, and a project holds one: the
 * picker lists the owned projects that have none.
 */
function LinkRepository({ linkedProjectIds }: { linkedProjectIds: readonly string[] }) {
  const t = useTranslations("PullRequests");
  const tSettings = useTranslations("Settings");
  const tCreation = useTranslations("Creation");
  const tCommon = useTranslations("Common");
  const { user } = useAuth();
  const { projects } = useProjects();
  const linkable = useMemo(
    () => projects.filter((project) => project.owner_id === user?.id && !linkedProjectIds.includes(project.id)),
    [projects, user?.id, linkedProjectIds],
  );
  const [pickedId, setPickedId] = useState<string | null>(null);
  // With one candidate there is nothing to choose.
  const project = linkable.find((candidate) => candidate.id === pickedId)
    ?? (linkable.length === 1 ? linkable[0] : null);
  const { providers, loading } = useProjectGitLinkQuery(project?.id ?? null);
  const linking = useGitRepoLinking(project?.id ?? null, { onLinked: () => setPickedId(null) });

  // Every owned project has its repository: nothing left to link from here.
  if (linkable.length === 0) {
    if (linkedProjectIds.length > 0 || projects.length === 0) return null;
    return <p className="text-sm text-muted-foreground">{t("homeLinkOwnerOnly")}</p>;
  }

  const configured = providers.filter((provider) => provider.configured).map((provider) => provider.id);
  const repositories = (linking.candidates ?? []).map((candidate) => ({
    value: candidate.external_repo_id,
    label: candidate.full_name,
  }));

  return (
    <section aria-labelledby="pull-requests-home-link" className="flex flex-col gap-3">
      <h3 id="pull-requests-home-link" className="text-sm font-medium">{t("homeLinkTitle")}</h3>
      <div className="flex flex-wrap items-center gap-2">
        <SearchSelect
          value={project?.id ?? null}
          onChange={(value) => setPickedId(value)}
          options={linkable.map((candidate) => ({
            value: candidate.id,
            label: candidate.name,
            icon: <ProjectOrb seed={projectOrbSeed(candidate)} iconUrl={candidate.icon_url} className="size-4 shrink-0" />,
          }))}
          searchPlaceholder={tCreation("searchProject")}
          emptyText={tCreation("noProject")}
          align="start"
          trigger={
            <Button variant="outline" disabled={linking.binding || linkable.length === 1} className="max-w-full justify-start disabled:opacity-100">
              {project ? (
                <>
                  <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4 shrink-0" />
                  <span className="truncate">{project.name}</span>
                </>
              ) : t("homeLinkProject")}
              {linkable.length > 1 ? (
                <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
              ) : null}
            </Button>
          }
        />
        {!project ? null : linking.picking ? (
          <>
            {linking.candidatesLoading ? (
              <LoadingRegion label={tSettings("gitLoadingRepos")}>
                <Skeleton className="h-9 w-44" />
              </LoadingRegion>
            ) : repositories.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tSettings("gitNoRepos")}</p>
            ) : (
              <SearchSelect
                value={null}
                onChange={(value) => value && void linking.bind(value)}
                options={repositories}
                searchPlaceholder={tSettings("gitSearchRepo")}
                emptyText={tSettings("gitNoRepos")}
                align="start"
                trigger={
                  <Button disabled={linking.binding} className="justify-start">
                    {linking.binding ? <Spinner /> : null}
                    {tSettings("gitChooseRepo")}
                  </Button>
                }
              />
            )}
            <Button variant="ghost" size="sm" onClick={linking.cancel} disabled={linking.binding}>
              {tCommon("cancel")}
            </Button>
          </>
        ) : loading ? (
          <LoadingRegion label={tSettings("gitLoading")}>
            <Skeleton className="h-9 w-44" />
          </LoadingRegion>
        ) : configured.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tSettings("gitNotConfigured")}</p>
        ) : (
          <ProviderConnectButtons
            inline
            onConnect={(provider) => void linking.connect(provider)}
            connecting={linking.connecting}
            only={configured}
          />
        )}
      </div>
    </section>
  );
}
