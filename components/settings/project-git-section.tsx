"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { GitBranchIcon, LinkOffIcon as Link2Off, Unlink04Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DEMO_TEMPLATE_IDS, type DemoTemplateId } from "@/lib/demo-forge-templates";
import { toast } from "sonner";
import { Github, Gitlab } from "@/components/git/provider-icons";
import { GitConnectWizard } from "@/components/git/git-connect-wizard";
import { GitUnavailableAction } from "@/components/git/git-availability";
import {
  addDemoPullRequestApi,
  setGitIssueSyncApi,
  unlinkGitRepoApi,
  type ProjectGitWarnings,
} from "@/lib/git-integration-api";
import {
  GIT_LINKED_PROJECTS_KEY,
  projectGitLinkQueryKey,
  useProjectGitLinkQuery,
  useProjectGitWarningsQuery,
} from "@/lib/use-project-git-link-query";
import { getRepoProvider } from "@/lib/repo-providers";
import {
  SettingsEmpty,
  SettingsGroup,
  SettingsListRow,
  SettingsRow,
} from "@/components/settings/settings-ui";
import { EmptyScene } from "@/components/empty-scene";
import { PrSecuritySetting } from "@/components/settings/pr-security-setting";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import type { Project, ProjectGitLink } from "@/lib/types";
import { MetaList } from "@/components/ui/meta-list";

const GitBranchSceneIcon = ({
  className,
  style,
  strokeWidth,
  ref,
}: SVGProps<SVGSVGElement>) => (
  <HugeiconsIcon
    icon={GitBranchIcon}
    ref={ref}
    className={className}
    style={style}
    strokeWidth={strokeWidth as number | undefined}
  />
);

const PROVIDER_ICON = { github: Github, gitlab: Gitlab } as const;

/**
 * “Git” section of project settings (MIN-47): the GitHub and GitLab
 * repositories the project links (MIN-1337), each with its own issue sync,
 * and the wizard that adds one through an account connected at account level.
 * Only the owner changes them; members see the status.
 */
export function ProjectGitSection({ project }: { project: Project }) {
  const projectId = project.id;
  const t = useTranslations("Settings");
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { links, isOwner, providers, loading } = useProjectGitLinkQuery(projectId);
  // Asked of GitHub, apart from the links: the section shows without waiting.
  const warningsOf = useProjectGitWarningsQuery(
    projectId, isOwner && links.some((link) => link.provider === "github"));

  // The one wizard that links a repository; `resumeConnectionId` is the
  // connection the forge just created, when the user comes back from it.
  const [wizardOpen, setWizardOpen] = useState(false);
  const [resumeConnectionId, setResumeConnectionId] = useState<string | null>(null);

  // Back from the OAuth callback: ?git=connected&connection=<id>, or git=error.
  const handledCallback = useRef(false);
  useEffect(() => {
    if (handledCallback.current) return;
    const status = searchParams.get("git");
    if (!status) return;
    handledCallback.current = true;
    if (status === "connected") {
      const connection = searchParams.get("connection");
      if (connection) {
        setResumeConnectionId(connection);
        setWizardOpen(true);
      }
      toast.success(t("gitConnectedToast"));
    } else if (status === "error") {
      toast.error(t("gitConnectError"));
    }
    // Remove callback params while keeping the tab.
    const next = new URLSearchParams(searchParams);
    next.delete("git");
    next.delete("connection");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, pathname, router, t]);

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: projectGitLinkQueryKey(projectId),
    });
    // The list of projects where the agent can work changes with these links: the
    // Agents page only offers these, and without this invalidation the project that we
    // just linked would only appear after the cache expires.
    void queryClient.invalidateQueries({ queryKey: GIT_LINKED_PROJECTS_KEY });
  }, [queryClient, projectId]);

  // A forge can be reached when it is configured, or through its demo
  // connection (local development and preview only).
  const canLink = isOwner && providers.some((provider) => provider.configured || provider.demo);

  /** One frame for every state: only the body changes. */
  const group = (variant: "rows" | "block", children: ReactNode, action?: ReactNode) => (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.projectGit}
      title={t("gitTab")}
      variant={variant}
      action={action}
    >
      {children}
    </SettingsGroup>
  );

  if (loading) {
    return group("block", <SettingsEmpty className="py-0">{t("gitLoading")}</SettingsEmpty>);
  }

  const wizard = canLink ? (
    <GitConnectWizard
      open={wizardOpen}
      onOpenChange={(open) => {
        setWizardOpen(open);
        if (!open) setResumeConnectionId(null);
      }}
      target={{ kind: "project", projectId }}
      resumeConnectionId={resumeConnectionId}
    />
  ) : null;

  if (links.length > 0) {
    return (
      <>
        {group(
          "rows",
          <>
            {links.map((link) => (
              <LinkedRepository
                key={link.id}
                projectId={projectId}
                link={link}
                isOwner={isOwner}
                warnings={warningsOf(link.id)}
                onChanged={invalidate}
              />
            ))}
            <PrSecuritySetting project={project} isOwner={isOwner} />
          </>,
          canLink ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setWizardOpen(true)}>
              {t("gitLinkRepository")}
            </Button>
          ) : null,
        )}
        {wizard}
      </>
    );
  }

  // ── No linked repository ────────────────────────────────────────────────
  if (!isOwner) {
    return group(
      "block",
      <SettingsEmpty className="py-0">{t("gitEmptyMember")}</SettingsEmpty>,
    );
  }

  if (!canLink) {
    return group(
      "block",
      <div className="flex flex-col items-start gap-3">
        <SettingsEmpty className="py-0">{t("gitNotConfigured")}</SettingsEmpty>
        <GitUnavailableAction />
      </div>,
    );
  }

  return (
    <>
      {group(
        "block",
        <EmptyScene size="compact" icon={GitBranchSceneIcon} title={t("gitEmptyOwner")}>
          <Button type="button" size="sm" onClick={() => setWizardOpen(true)}>
            {t("gitLinkRepository")}
          </Button>
        </EmptyScene>,
      )}
      {wizard}
    </>
  );
}

/**
 * One linked repository: what it is, unlinking it, and its issue sync. Every
 * control says which repository it acts on, since a project can list several.
 */
function LinkedRepository({
  projectId,
  link,
  isOwner,
  warnings,
  onChanged,
}: {
  projectId: string;
  link: ProjectGitLink;
  isOwner: boolean;
  warnings: ProjectGitWarnings;
  onChanged: () => void;
}) {
  const t = useTranslations("Settings");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  // Local mirror of the sync toggle: it switches immediately, then
  // reconcile on the refetched link (pattern smart-assign-section).
  const [issueSync, setIssueSync] = useState(link.issue_sync_enabled);
  const [savingIssueSync, setSavingIssueSync] = useState(false);
  /** GitHub install only granted `Issues (Read)`: returning status to the
   *  forge needs `write`. Null = nothing to report. The activation response
   *  sets it at once, and the next reading settles it. */
  const [writeMissingUrl, setWriteMissingUrl] = useState<string | null>(null);
  useEffect(() => {
    setIssueSync(link.issue_sync_enabled);
  }, [link.issue_sync_enabled]);
  useEffect(() => {
    setWriteMissingUrl(warnings.writeMissingUrl);
  }, [warnings.writeMissingUrl]);

  const handleIssueSync = async (next: boolean) => {
    if (!isOwner || savingIssueSync) return;
    setIssueSync(next); // optimistic — canceled on failure
    setSavingIssueSync(true);
    try {
      const response = await setGitIssueSyncApi(projectId, link, next);
      toast.success(
        t(next ? "gitIssueSyncEnabledToast" : "gitIssueSyncDisabledToast"),
      );
      setWriteMissingUrl(response.writeMissingUrl ?? null);
      // The backfill runs on the server side after the response: we read a little more
      // late to display its date, in addition to immediate refetch.
      onChanged();
      if (next) setTimeout(onChanged, 4000);
    } catch (err) {
      setIssueSync(!next);
      toast.error((err as Error).message);
    } finally {
      setSavingIssueSync(false);
    }
  };

  const handleUnlink = async () => {
    try {
      await unlinkGitRepoApi(projectId, link);
      toast.success(t("gitRepoUnlinkedToast"));
      onChanged();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const Icon = PROVIDER_ICON[link.provider];
  const providerName = getRepoProvider(link.provider).displayName;
  const name = link.repo_full_name ?? link.external_repo_id;
  const syncLabel = t("gitIssueSyncLabel", { provider: providerName });
  const syncId = `git-issue-sync-${link.id}`;

  return (
    <>
      <SettingsListRow
        avatar={
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon className="size-4" />
          </span>
        }
        title={name}
        subtitle={
          <>
            <MetaList
              items={[
                providerName,
                // A demo repository (MIN-1094): its pull requests are samples.
                link.demo && t("gitDemoLabel"),
                link.account_login,
                link.default_branch,
                // Under what account Numo acts on the forge (MIN-146). GitHub has a
                // bot identity (the App installation token): nothing to say.
                // GitLab has none: the agent acts through the link's OAuth
                // connection, so as the account that linked the repository.
                link.provider === "gitlab" &&
                  !link.demo &&
                  (link.account_login
                    ? t("gitAgentActsAs", { login: link.account_login })
                    : t("gitAgentActsAsUnknown")),
              ]}
            />
            {/* The installation does not send `push` (MIN-1067): commits
                pushed without a pull request wait for the scheduled
                catch-up, and branch pushes are not seen at all. */}
            {warnings.pushMissingUrl && (
              <a
                href={warnings.pushMissingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block text-warning-strong underline underline-offset-2"
              >
                {t("gitPushEventMissing")}
              </a>
            )}
          </>
        }
        truncateSubtitle={false}
        action={
          isOwner && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`${t("gitUnlink")}: ${name}`}
              onClick={() => setConfirmUnlink(true)}
            >
              <AppIcon icon={Link2Off} className="size-4" />
              {t("gitUnlink")}
            </Button>
          )
        }
      />

      {link.demo && isOwner ? (
        <SettingsRow
          label={t("gitDemoPullsLabel")}
          hint={t("gitDemoPullsHint")}
          control={<AddDemoPullMenu projectId={projectId} link={link} />}
        />
      ) : null}
      {/* Synchronization of repository issues ↔ minddy (MIN-97). The row says
          what the switch does in one line; what is taken and what goes back
          lives in the ⓘ. A demo repository has no issues to sync. */}
      {link.demo ? null : (
        <SettingsRow
          htmlFor={syncId}
          label={syncLabel}
          hint={isOwner ? t("gitIssueSyncHint") : t("gitIssueSyncOwnerOnlyHint")}
          help={t("gitIssueSyncHelp")}
          control={
            <Switch
              id={syncId}
              aria-label={`${syncLabel}: ${name}`}
              checked={issueSync}
              onCheckedChange={(v) => void handleIssueSync(v)}
              disabled={savingIssueSync || !isOwner}
            />
          }
        >
          {issueSync && writeMissingUrl && (
            <p className="text-xs text-warning-strong">
              <a
                href={writeMissingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                {t("gitIssueSyncWriteMissing")}
              </a>
            </p>
          )}
          {issueSync && link.issue_sync_backfilled_at && (
            <p className="text-xs text-muted-foreground">
              {t("gitIssueSyncBackfilled", {
                date: format.dateTime(new Date(link.issue_sync_backfilled_at), {
                  dateStyle: "medium",
                  timeStyle: "short",
                }),
              })}
            </p>
          )}
        </SettingsRow>
      )}

      <ConfirmDeleteDialog
        icon={Unlink04Icon}
        open={confirmUnlink}
        onOpenChange={setConfirmUnlink}
        title={t("gitUnlinkTitle", { repository: name })}
        description={link.demo ? t("gitUnlinkDemoDescription") : t("gitUnlinkDescription")}
        confirmLabel={t("gitUnlink")}
        cancelLabel={tc("cancel")}
        onConfirm={handleUnlink}
      />
    </>
  );
}

const DEMO_TEMPLATE_LABEL = {
  ready: "gitDemoTemplateReady",
  draft: "gitDemoTemplateDraft",
  failing_checks: "gitDemoTemplateFailingChecks",
  conflict: "gitDemoTemplateConflict",
  review_requested: "gitDemoTemplateReviewRequested",
  threads: "gitDemoTemplateThreads",
  merged: "gitDemoTemplateMerged",
  large_diff: "gitDemoTemplateLargeDiff",
} as const satisfies Record<DemoTemplateId, string>;

/**
 * Adds a sample pull request to a linked demo repository (MIN-1094),
 * in the state picked from the menu.
 */
function AddDemoPullMenu({ projectId, link }: { projectId: string; link: ProjectGitLink }) {
  const t = useTranslations("Settings");
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);

  const add = async (template: DemoTemplateId) => {
    setAdding(true);
    try {
      const { number } = await addDemoPullRequestApi(projectId, link.id, template);
      toast.success(t("gitDemoPullAddedToast", { number }));
      void queryClient.invalidateQueries({ queryKey: ["pull-requests"] });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={adding}
          aria-label={`${t("gitDemoPullAdd")}: ${link.repo_full_name ?? link.external_repo_id}`}
        >
          {t("gitDemoPullAdd")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {DEMO_TEMPLATE_IDS.map((template) => (
          <DropdownMenuItem key={template} onSelect={() => void add(template)}>
            {t(DEMO_TEMPLATE_LABEL[template])}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
