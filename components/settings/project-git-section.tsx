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
import { addDemoPullRequestApi, setGitIssueSyncApi, unlinkGitRepoApi } from "@/lib/git-integration-api";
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
import type { Project } from "@/lib/types";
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
 * “Git” section of project settings (MIN-47): connect a account
 * GitHub/GitLab (at account level, reusable) and link a repository to the project.
 * The link powers the code agent (MIN-46/MIN-69) and, when the toggle is
 * activated, the unidirectional synchronization of depot exits (MIN-97). Owner
 * only to mutate; members see read-only status.
 */
export function ProjectGitSection({ project }: { project: Project }) {
  const projectId = project.id;
  const t = useTranslations("Settings");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    link,
    isOwner,
    providers,
    loading,
  } = useProjectGitLinkQuery(projectId);
  // Asked of GitHub, apart from the link: the section shows without waiting.
  const { writeMissingUrl: fetchedWriteMissingUrl, pushMissingUrl } =
    useProjectGitWarningsQuery(projectId, isOwner && link?.provider === "github");

  // The one wizard that links a repository; `resumeConnectionId` is the
  // connection the forge just created, when the user comes back from it.
  const [wizardOpen, setWizardOpen] = useState(false);
  const [resumeConnectionId, setResumeConnectionId] = useState<string | null>(null);
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  // Local mirror of the sync toggle: it switches immediately, then
  // reconcile on the refetched link (pattern smart-assign-section).
  const [issueSync, setIssueSync] = useState(false);
  const [savingIssueSync, setSavingIssueSync] = useState(false);
  /** GitHub install only granted `Issues (Read)`: returning
 status to the forge needs `write`. Null = nothing to report.
 Same mirror as the toggle — the activation response immediately sets it to
, the following reading takes effect (and makes it DISAPPEAR as soon as the
 permission is granted on GitHub). */
  const [writeMissingUrl, setWriteMissingUrl] = useState<string | null>(null);
  useEffect(() => {
    setIssueSync(link?.issue_sync_enabled === true);
  }, [link?.issue_sync_enabled]);
  useEffect(() => {
    setWriteMissingUrl(fetchedWriteMissingUrl);
  }, [fetchedWriteMissingUrl]);

  // Retour de callback OAuth : ?git=connected&connection=<id> (ou git=error).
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
    // The list of projects where the agent can work changes with this link: the
    // Agents page only offers these, and without this invalidation the project that we
    // just linked would only appear after the cache expires.
    void queryClient.invalidateQueries({ queryKey: GIT_LINKED_PROJECTS_KEY });
  }, [queryClient, projectId]);

  const handleIssueSync = async (next: boolean) => {
    if (!link || !isOwner || savingIssueSync) return;
    setIssueSync(next); // optimistic — canceled on failure
    setSavingIssueSync(true);
    try {
      const response = await setGitIssueSyncApi(projectId, next, link.provider);
      toast.success(
        t(next ? "gitIssueSyncEnabledToast" : "gitIssueSyncDisabledToast"),
      );
      // The installation only granted READING of the outputs: the import works,
      // but closing an issue from minddy requests `write`. Asked everything
      // continuation so as not to wait for the refetch — which will confirm it.
      setWriteMissingUrl(response.writeMissingUrl ?? null);
      // The backfill runs on the server side after the response: we read a little more
      // late to display its date, in addition to immediate refetch.
      invalidate();
      if (next) setTimeout(invalidate, 4000);
    } catch (err) {
      setIssueSync(!next);
      toast.error((err as Error).message);
    } finally {
      setSavingIssueSync(false);
    }
  };

  const handleUnlink = async () => {
    try {
      await unlinkGitRepoApi(projectId);
      toast.success(t("gitRepoUnlinkedToast"));
      invalidate();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  /** A single frame for the six states: the group is always the same, only
 its body changes. Before, each branch rendered its own layout. */
  const group = (variant: "rows" | "block", children: ReactNode) => (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.projectGit}
      title={t("gitTab")}
      variant={variant}
    >
      {children}
    </SettingsGroup>
  );

  if (loading) {
    return group("block", <SettingsEmpty className="py-0">{t("gitLoading")}</SettingsEmpty>);
  }

  // ── Repository already linked ──────────────────────────── ────────────────────────────
  if (link) {
    const Icon = PROVIDER_ICON[link.provider];
    const providerName = getRepoProvider(link.provider).displayName;
    return (
      <>
        {group(
          "rows",
          <>
            <SettingsListRow
              avatar={
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </span>
              }
              title={link.repo_full_name ?? link.external_repo_id}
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
                    // GitLab doesn't have one — the agent starts from the LINK's OAuth connection,
                    // therefore from the account of who linked the deposit. As long as an identity of
                    // service does not exist, we SAY it rather than leaving it
                    // discover in the repository history.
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
                {pushMissingUrl && (
                  <a
                    href={pushMissingUrl}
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
                    onClick={() => setConfirmUnlink(true)}
                  >
                    <AppIcon icon={Link2Off} className="size-4" />
                    {t("gitUnlink")}
                  </Button>
                )
              }
            />

            {/* Synchronization of repository issues ↔ minddy (MIN-97). The row says what
 the switch does in one line; the detail — what is taken, what goes back, what does not go back — lives in the ⓘ,
 so that the page remains readable at a glance. */}
            {link.demo && isOwner ? (
              <SettingsRow
                label={t("gitDemoPullsLabel")}
                hint={t("gitDemoPullsHint")}
                control={<AddDemoPullMenu projectId={projectId} />}
              />
            ) : null}
            {/* A demo repository has no issues to sync. */}
            {link.demo ? null : <SettingsRow
              htmlFor="git-issue-sync"
              label={t("gitIssueSyncLabel", { provider: providerName })}
              hint={isOwner ? t("gitIssueSyncHint") : t("gitIssueSyncOwnerOnlyHint")}
              help={t("gitIssueSyncHelp")}
              control={
                <Switch
                  id="git-issue-sync"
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
            </SettingsRow>}
            <PrSecuritySetting project={project} isOwner={isOwner} />
          </>,
        )}

        <ConfirmDeleteDialog icon={Unlink04Icon}
          open={confirmUnlink}
          onOpenChange={setConfirmUnlink}
          title={t("gitUnlinkTitle")}
          description={link.demo ? t("gitUnlinkDemoDescription") : t("gitUnlinkDescription")}
          confirmLabel={t("gitUnlink")}
          cancelLabel={tc("cancel")}
          onConfirm={handleUnlink}
        />
      </>
    );
  }

  // ── No linked repository ─────────────────────────── ────────────────────────────
  if (!isOwner) {
    return group(
      "block",
      <SettingsEmpty className="py-0">{t("gitEmptyMember")}</SettingsEmpty>,
    );
  }

  const configuredIds = providers
    .filter((p) => p.configured)
    .map((p) => p.id);

  if (configuredIds.length === 0) {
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
      <GitConnectWizard
        open={wizardOpen}
        onOpenChange={(open) => {
          setWizardOpen(open);
          if (!open) setResumeConnectionId(null);
        }}
        target={{ kind: "project", projectId }}
        resumeConnectionId={resumeConnectionId}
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
 * Adds a sample pull request to the project's demo repository (MIN-1094),
 * in the state picked from the menu.
 */
function AddDemoPullMenu({ projectId }: { projectId: string }) {
  const t = useTranslations("Settings");
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);

  const add = async (template: DemoTemplateId) => {
    setAdding(true);
    try {
      const { number } = await addDemoPullRequestApi(projectId, template);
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
        <Button type="button" variant="outline" size="sm" disabled={adding}>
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
