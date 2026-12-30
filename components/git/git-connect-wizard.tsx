"use client";

import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Github, Gitlab } from "@/components/git/provider-icons";
import { LoadingRegion } from "@/components/loading-skeletons";
import { ProjectOrb } from "@/components/project-orb";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { WizardChoiceCard } from "@/components/wizard/wizard-choice-card";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";
import { projectPath } from "@/lib/app-urls";
import { useAuth } from "@/lib/auth-context";
import {
  bindGitRepoApi,
  fetchAccountGitCandidatesApi,
  fetchGitCandidatesApi,
  startAccountGitConnectApi,
  startDemoGitConnectApi,
  startGitConnectApi,
} from "@/lib/git-integration-api";
import type { DraftRepo } from "@/lib/project-draft";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { useProjects } from "@/lib/projects-context";
import { includesFolded } from "@/lib/search-fold";
import { cn } from "@/lib/utils";
import { ALL_PULL_REQUESTS_QUERY_KEY } from "@/lib/pull-request-list-cache";
import { ACTIVE_PROVIDERS, type RepoProviderId } from "@/lib/repo-providers";
import { GitRelayNote, GitUnavailableAction } from "@/components/git/git-availability";
import type { CandidateRepo } from "@/lib/types";
import { gitConnectionsQueryKey, useGitConnectionsQuery } from "@/lib/use-git-connections-query";
import { useRefreshGitAccountNames } from "@/lib/use-refresh-git-account-names";
import {
  GIT_LINKED_PROJECTS_KEY,
  projectGitLinkQueryKey,
  useProjectGitLinkQuery,
} from "@/lib/use-project-git-link-query";

/**
 * The GitHub mark is a disc with the cat cut out of it. The dot field only
 * clears what a shape covers, so dots showed through the cat: this unpainted
 * disc covers the whole mark.
 */
function GithubSceneIcon(props: ComponentProps<typeof Github>) {
  return (
    <Github {...props}>
      <circle cx="12" cy="12" r="12" fill="none" stroke="none" />
    </Github>
  );
}

const PROVIDER_SCENE = {
  github: { icon: GithubSceneIcon, tone: undefined },
  gitlab: { icon: Gitlab, tone: "gitlab" },
} as const;

/**
 * What the wizard links the repository to.
 *
 * - `project`: a known project (its Git settings).
 * - `pick`: one of the projects the user owns; the wizard asks which one
 *   first (the code review home).
 * - `draft`: a project that does not exist yet (the creation wizard). Nothing
 *   is linked: the chosen repository goes back to the caller, which links it
 *   once the project is created.
 */
export type GitConnectTarget =
  | { kind: "project"; projectId: string }
  | { kind: "pick" }
  | {
      kind: "draft";
      onPicked: (repo: DraftRepo) => void;
      /** A forge was chosen, whether or not it sends the user away. */
      onConnectStart?: (provider: RepoProviderId) => void;
      /** Runs before the browser leaves for the forge: save what must survive. */
      beforeLeave: () => Promise<void>;
    };

type StepId = "project" | "provider" | "repository";

/** The projects a `pick` target offers: those the user owns. */
export function useLinkableProjects() {
  const { user } = useAuth();
  const { projects } = useProjects();
  return useMemo(
    () => projects.filter((project) => project.owner_id === user?.id),
    [projects, user?.id],
  );
}

/**
 * The one wizard that links a GitHub or GitLab repository: which project
 * (when the caller does not know it), which forge, which repository.
 *
 * A forge account that is already connected is reused in place. A first
 * connection leaves the app for the forge: the callback comes back to the
 * project's Git settings (or to the creation wizard for a draft), which
 * reopen this wizard at the repository step with `resumeConnectionId`.
 */
export function GitConnectWizard({
  open,
  onOpenChange,
  target,
  resumeConnectionId = null,
  onLinked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: GitConnectTarget;
  /** Connection the forge just created: opens at the repository step. */
  resumeConnectionId?: string | null;
  onLinked?: () => void;
}) {
  const t = useTranslations("Settings");
  const tCreation = useTranslations("Creation");
  const queryClient = useQueryClient();
  const { connections, providers, loading: providersLoading } = useGitConnectionsQuery(open);
  useRefreshGitAccountNames(open);
  const linkable = useLinkableProjects();

  const [pickedProjectId, setPickedProjectId] = useState<string | null>(null);
  const [stepId, setStepId] = useState<StepId | null>(null);
  const [connecting, setConnecting] = useState<RepoProviderId | null>(null);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CandidateRepo[] | null>(null);
  const [repoId, setRepoId] = useState<string | null>(null);
  const [binding, setBinding] = useState(false);

  // With a single candidate there is nothing to ask.
  const asksProject = target.kind === "pick" && linkable.length > 1;
  const projectId = target.kind === "project"
    ? target.projectId
    : target.kind === "pick"
      ? (linkable.find((project) => project.id === pickedProjectId) ?? (linkable.length === 1 ? linkable[0] : null))?.id ?? null
      : null;
  // A project links each repository once: those it has are shown, not offered.
  const { links } = useProjectGitLinkQuery(open ? projectId : null);
  const provider = connections.find((connection) => connection.id === connectionId)?.provider;
  const isLinked = (repo: CandidateRepo) => links.some((link) =>
    link.external_repo_id === repo.external_repo_id && (!provider || link.provider === provider));

  const reset = () => {
    setPickedProjectId(null);
    setStepId(null);
    setConnecting(null);
    setConnectionId(null);
    setCandidates(null);
    setRepoId(null);
    setBinding(false);
  };
  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  // Back from the forge: straight to the repositories of the new connection.
  useEffect(() => {
    if (!open || !resumeConnectionId) return;
    setConnectionId(resumeConnectionId);
    setStepId("repository");
  }, [open, resumeConnectionId]);

  const isDraft = target.kind === "draft";
  useEffect(() => {
    if (!connectionId || (!isDraft && !projectId)) {
      setCandidates(null);
      return;
    }
    let cancelled = false;
    setCandidates(null);
    setRepoId(null);
    (isDraft
      ? fetchAccountGitCandidatesApi(connectionId)
      : fetchGitCandidatesApi(projectId as string, connectionId))
      .then((res) => {
        if (!cancelled) setCandidates(res.candidates ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error((err as Error).message);
        setConnectionId(null);
        setStepId("provider");
      });
    return () => {
      cancelled = true;
    };
  }, [connectionId, isDraft, projectId]);

  /** `demo`: the demo connection (MIN-1094), which never leaves the app. */
  const connect = async (provider: RepoProviderId, demo = false) => {
    if (connecting || (!isDraft && !projectId)) return;
    setConnecting(provider);
    try {
      if (target.kind === "draft") target.onConnectStart?.(provider);
      if (demo) {
        const res = await startDemoGitConnectApi(provider, isDraft ? null : projectId);
        if (res.mode !== "reuse") return;
        // The repository step reads the provider from the connection list.
        await queryClient.invalidateQueries({ queryKey: gitConnectionsQueryKey });
        setConnectionId(res.connectionId);
        setStepId("repository");
        return;
      }
      const res = target.kind === "draft"
        ? await startAccountGitConnectApi(provider, "wizard")
        : await startGitConnectApi(projectId as string, provider);
      if (res.mode === "reuse") {
        setConnectionId(res.connectionId);
        setStepId("repository");
        return;
      }
      if (target.kind === "draft") await target.beforeLeave();
      if (res.mode === "claim") {
        // Relay-only instance: the official App is claimed through the relay.
        // The interstitial polls until the claim resolves; it gets the claim
        // URL from its own poll, never from the query string.
        const params = new URLSearchParams({
          code: res.code,
          return: target.kind === "draft"
            ? "/home?setup=git"
            : `${projectPath(projectId as string)}/settings?tab=git`,
        });
        window.location.href = `/connect/github?${params.toString()}`;
      } else {
        window.location.href = res.url; // The forge's own page.
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setConnecting(null);
    }
  };

  const finish = async () => {
    const candidate = (candidates ?? []).find((repo) => repo.external_repo_id === repoId);
    if (!candidate || !connectionId || binding) return;
    if (target.kind === "draft") {
      if (!provider) return;
      // Chosen, not linked: the link waits for the project to exist.
      target.onPicked({
        connectionId,
        provider,
        externalRepoId: candidate.external_repo_id,
        fullName: candidate.full_name,
      });
      handleOpenChange(false);
      return;
    }
    if (!projectId) return;
    setBinding(true);
    try {
      await bindGitRepoApi(projectId, connectionId, candidate.external_repo_id);
      toast.success(t("gitRepoLinkedToast"));
      void queryClient.invalidateQueries({ queryKey: projectGitLinkQueryKey(projectId) });
      // The projects where the agent can work, and the pull requests the code
      // review page lists, both follow this link.
      void queryClient.invalidateQueries({ queryKey: GIT_LINKED_PROJECTS_KEY });
      void queryClient.invalidateQueries({ queryKey: ALL_PULL_REQUESTS_QUERY_KEY });
      onLinked?.();
      handleOpenChange(false);
    } catch (err) {
      toast.error((err as Error).message);
      setBinding(false);
    }
  };

  // A forge is offered when it is configured, or when this deployment has a
  // demo connection for it (local development and preview only).
  const configured = ACTIVE_PROVIDERS.filter((provider) =>
    providers.some((info) => info.id === provider.id && (info.configured || info.demo)));
  const infoOf = (id: RepoProviderId) => providers.find((info) => info.id === id);

  const projectStep: WizardStep<StepId> = {
    id: "project",
    title: t("gitWizardProjectTitle"),
    subtitle: t("gitWizardProjectDesc"),
    // Picking a project is the gesture: no second click to confirm it.
    hideSubmit: true,
    content: (
      <ProjectRows
        label={t("gitWizardProjectTitle")}
        searchPlaceholder={tCreation("searchProject")}
        emptyText={tCreation("noProject")}
        projects={linkable}
        value={projectId}
        onSelect={(id) => {
          setPickedProjectId(id);
          setStepId("provider");
        }}
      />
    ),
  };

  const providerStep: WizardStep<StepId> = {
    id: "provider",
    title: t("gitWizardProviderTitle"),
    subtitle: t("gitWizardProviderDesc"),
    wide: configured.length > 1,
    // A forge card starts the connection itself.
    hideSubmit: true,
    content: providersLoading ? (
      <LoadingRegion label={t("gitLoading")}>
        <Skeleton className="h-44 w-full rounded-2xl" />
      </LoadingRegion>
    ) : configured.length === 0 ? (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">{t("gitNotConfigured")}</p>
        <GitUnavailableAction />
      </div>
    ) : (
      <div className="flex flex-col gap-4">
        <div
          role="radiogroup"
          aria-label={t("gitWizardProviderTitle")}
          aria-busy={connecting !== null}
          className={configured.length > 1 ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "grid grid-cols-1"}
        >
          {configured.map((provider) => {
            const info = infoOf(provider.id);
            // Only the forge's demo is available here: the card starts it.
            const demoOnly = !info?.configured;
            const login = connections.find((connection) =>
              connection.provider === provider.id && !connection.demo)?.account_login;
            return (
              <div key={provider.id} className="flex flex-col gap-2">
                <WizardChoiceCard
                  icon={PROVIDER_SCENE[provider.id].icon}
                  tone={PROVIDER_SCENE[provider.id].tone}
                  label={provider.displayName}
                  description={demoOnly
                    ? t("gitWizardProviderDemoOnly")
                    : login
                      ? t("gitWizardProviderConnected", { login })
                      : t("gitWizardProviderNew", { provider: provider.displayName })}
                  selected={connecting === provider.id}
                  onSelect={() => void connect(provider.id, demoOnly)}
                />
                {info?.demo && !demoOnly ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-center"
                    disabled={connecting !== null}
                    aria-label={t("gitWizardDemoConnectFor", { provider: provider.displayName })}
                    onClick={() => void connect(provider.id, true)}
                  >
                    {t("gitWizardDemoConnect")}
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
        {/* Said before the click that starts the connection (MIN-854). */}
        {configured.some((provider) => infoOf(provider.id)?.relay && infoOf(provider.id)?.configured)
          ? <GitRelayNote />
          : null}
      </div>
    ),
  };

  const repositoryStep: WizardStep<StepId> = {
    id: "repository",
    title: t("gitChooseRepo"),
    submitLabel: isDraft ? undefined : t("gitWizardLinkSubmit"),
    submitDisabled: !repoId,
    content: candidates === null ? (
      <LoadingRegion label={t("gitLoadingRepos")}>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </LoadingRegion>
    ) : candidates.length === 0 ? (
      <p className="text-sm text-muted-foreground">{t("gitNoRepos")}</p>
    ) : (
      <OptionList
        label={t("gitChooseRepo")}
        searchPlaceholder={t("gitSearchRepo")}
        emptyText={t("gitNoRepos")}
        value={repoId}
        onSelect={setRepoId}
        options={candidates.map((candidate) => ({
          value: candidate.external_repo_id,
          label: candidate.full_name,
          unavailable: isLinked(candidate) ? t("gitRepoAlreadyLinked") : undefined,
        }))}
      />
    ),
  };

  const steps = [...(asksProject ? [projectStep] : []), providerStep, repositoryStep];
  const current = stepId ?? steps[0].id;
  const stepIndex = Math.max(0, steps.findIndex((step) => step.id === current));

  return (
    <WizardDialog
      open={open}
      onOpenChange={handleOpenChange}
      label={t("gitLinkRepository")}
      steps={steps}
      stepIndex={stepIndex}
      onStepIndexChange={(index) => {
        const next = steps[index]?.id;
        if (!next) return;
        // Leaving the repositories closes the connection they came from.
        if (next !== "repository") setConnectionId(null);
        setStepId(next);
      }}
      onSubmit={(id) => {
        if (id === "repository") void finish();
      }}
      submitting={binding}
    />
  );
}

/** Past this many projects, the rows get a search field. */
const PROJECT_SEARCH_FROM = 7;

/**
 * The projects to choose from, one row each: its icon, its name and its key.
 * A row is the gesture, like a choice card: clicking it moves on.
 */
function ProjectRows({
  label,
  searchPlaceholder,
  emptyText,
  projects,
  value,
  onSelect,
}: {
  label: string;
  searchPlaceholder: string;
  emptyText: string;
  projects: ReturnType<typeof useLinkableProjects>;
  value: string | null;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const shown = projects.filter((project) =>
    includesFolded(project.name, query) || includesFolded(project.key, query));
  return (
    <div className="flex flex-col gap-3">
      {projects.length >= PROJECT_SEARCH_FROM ? (
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
      ) : null}
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        // The padding keeps the rows' focus ring inside the scroll box.
        <div role="radiogroup" aria-label={label} className="-m-1 flex max-h-80 flex-col gap-2 overflow-y-auto p-1">
          {shown.map((project) => {
            const selected = project.id === value;
            return (
              <button
                key={project.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelect(project.id)}
                className={cn(
                  "group flex w-full shrink-0 items-center gap-3 rounded-2xl border bg-control px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                  selected ? "border-primary" : "border-transparent hover:bg-control-hover",
                )}
              >
                <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-8 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{project.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{project.key}</span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A searchable list of options inside a step; the chosen one shows a check. */
function OptionList({
  label,
  searchPlaceholder,
  emptyText,
  options,
  value,
  onSelect,
}: {
  label: string;
  searchPlaceholder: string;
  emptyText: string;
  /** `unavailable`: why the option cannot be chosen. */
  options: Array<{ value: string; label: string; unavailable?: string }>;
  value: string | null;
  onSelect: (value: string) => void;
}) {
  return (
    <Command label={label} className="h-auto bg-control">
      <CommandInput placeholder={searchPlaceholder} />
      <CommandList className="max-h-64 p-1">
        <CommandEmpty>{emptyText}</CommandEmpty>
        {options.map((option) => (
          <CommandItem
            key={option.value}
            // The id keeps two options with the same name apart.
            value={`${option.label} ${option.value}`}
            data-checked={option.value === value}
            disabled={option.unavailable !== undefined}
            onSelect={() => onSelect(option.value)}
          >
            <span className="truncate">{option.label}</span>
            {option.unavailable !== undefined ? (
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">{option.unavailable}</span>
            ) : null}
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}
