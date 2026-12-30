"use client";

import { memo, useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitBranchIcon, Unlink01Icon, Unlink04Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { PropertyRow } from "@/components/issue-property-fields";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { normalizeForgeInstant } from "@/lib/forge-time";
import { UserAvatar } from "@/components/user-avatar";
import { githubAuthorAvatarUrl, isForgeBotLogin } from "@/lib/avatar-source";
import { displayName } from "@/lib/display-name";
import {
  shortSha,
  type IssueBranch,
  type IssueCommit,
  type IssueCommitAuthor,
} from "@/lib/issue-code-work";
import { parseForgeLogin } from "@/lib/repo-providers";
import type { Member } from "@/lib/types";
import { cn } from "@/lib/utils";
import { unlinkIssueCommitApi } from "@/lib/agent-api";
import { issueCodeWorkQueryKey, useIssueCodeWorkQuery } from "@/lib/use-pull-request-queries";
import { useProjectGitLinkQuery } from "@/lib/use-project-git-link-query";
import { useLiveNow } from "@/lib/use-live-now";

/** Commits listed before "Show more". */
const COLLAPSED_COMMITS = 5;

/**
 * The code work an issue carries outside a pull request (MIN-1037): the
 * branches named after it and the commits that name it, each linked to its
 * forge. Rendered like the other rows of the property table, and absent when
 * the issue has none.
 *
 * Each commit names everyone who wrote it, its co-signers included, with
 * their avatars. Commits of a pull request are not listed here: the pull
 * request shows them. A member can unlink a commit (MIN-1069); the status
 * stays, as when a pull request is unlinked.
 */
export const IssueCodeWorkSection = memo(function IssueCodeWorkSection({
  issueId,
  projectId,
  members,
  readOnly = false,
}: {
  issueId: string;
  projectId: string;
  /** The people of the project: an author among them is shown as a member. */
  members: Member[];
  /** Project readers see the commits without the unlink control. */
  readOnly?: boolean;
}) {
  const t = useTranslations("IssueUI");
  const tCommon = useTranslations("Common");
  const queryClient = useQueryClient();
  const [unlinking, setUnlinking] = useState<IssueCommit | null>(null);
  // Commits and branches only reach an issue through a linked repository: a
  // project without one asks nothing. The link is read once per project.
  const { links } = useProjectGitLinkQuery(projectId);
  const { commits, commitCount, branches } = useIssueCodeWorkQuery(links.length > 0 ? issueId : null);
  const [expanded, setExpanded] = useState(false);
  const membersById = useMemo(
    () => new Map(members.map((member) => [member.user_id, member])),
    [members],
  );

  if (commits.length === 0 && branches.length === 0) return null;
  const shown = expanded ? commits : commits.slice(0, COLLAPSED_COMMITS);

  const unlink = async (commit: IssueCommit) => {
    try {
      await unlinkIssueCommitApi(issueId, commit.url ?? commit.sha);
      toast.success(t("commitUnlinkedToast", { sha: shortSha(commit.sha) }));
    } catch (cause) {
      toast.error((cause as Error).message);
    } finally {
      void queryClient.invalidateQueries({ queryKey: issueCodeWorkQueryKey(issueId) });
    }
  };

  return (
    <>
      {branches.length > 0 && (
        <div className="rounded-lg">
          <PropertyRow label={t("codeBranches")}>{null}</PropertyRow>
          <ul className="flex flex-col gap-1 pb-2">
            {branches.map((branch) => (
              <BranchRow key={`${branch.provider}:${branch.url ?? ""}:${branch.name}`} branch={branch} />
            ))}
          </ul>
        </div>
      )}
      {commits.length > 0 && (
        <div className="rounded-lg">
          <PropertyRow label={t("codeCommits")}>
            <span className="text-sm text-muted-foreground tabular-nums">{commitCount}</span>
          </PropertyRow>
          <ul className="flex flex-col gap-2 pb-2">
            {shown.map((commit) => (
              <CommitRow
                key={`${commit.provider}:${commit.url ?? ""}:${commit.sha}`}
                commit={commit}
                members={membersById}
                onUnlink={readOnly || commit.inPullRequest ? undefined : () => setUnlinking(commit)}
              />
            ))}
          </ul>
          {commits.length > COLLAPSED_COMMITS && !expanded && (
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 mb-2 text-muted-foreground"
              onClick={() => setExpanded(true)}
            >
              {tCommon("showMore")}
            </Button>
          )}
        </div>
      )}
      <ConfirmDeleteDialog icon={Unlink04Icon}
        open={unlinking !== null}
        onOpenChange={(open) => { if (!open) setUnlinking(null); }}
        title={t("unlinkCommitTitle", { sha: unlinking ? shortSha(unlinking.sha) : "" })}
        description={t("unlinkCommitDescription")}
        confirmLabel={t("unlinkCommit")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => (unlinking ? unlink(unlinking) : undefined)}
      />
    </>
  );
});

function BranchRow({ branch }: { branch: IssueBranch }) {
  const tPr = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(branch.name);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(tCommon("copyFailed"));
    }
  };

  const name = (
    <span className="min-w-0 truncate font-mono text-xs">{branch.name}</span>
  );
  return (
    <li className="flex min-w-0 items-center gap-2 text-sm">
      <HugeiconsIcon icon={GitBranchIcon} className="size-4 shrink-0 text-muted-foreground" />
      <Tooltip>
        <TooltipTrigger asChild>
          {branch.url ? (
            <a
              href={branch.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-w-0 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {name}
            </a>
          ) : (
            <span className="flex min-w-0">{name}</span>
          )}
        </TooltipTrigger>
        <TooltipContent side="top">{branch.name}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-6 shrink-0 text-muted-foreground"
            aria-label={tPr("copyBranch")}
            onClick={() => void copy()}
          >
            <CopyStateIcon copied={copied} className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">{tPr("copyBranch")}</TooltipContent>
      </Tooltip>
    </li>
  );
}

/** An author as the row shows it: one name, one avatar. */
interface ShownAuthor {
  key: string;
  name: string;
  /** Image of a forge account; a member's portrait comes from `seed`. */
  avatarUrl: string | null;
  seed: string;
  bot: boolean;
}

/**
 * Who to show for an author. Someone of the project appears as in the rest of
 * minddy, under their own name and avatar; anyone else under their forge
 * account, or the name written in the commit when the forge names no account.
 */
function shownAuthor(
  author: IssueCommitAuthor,
  members: ReadonlyMap<string, Member>,
  fallback: string,
  provider: IssueCommit["provider"],
): ShownAuthor {
  const member = author.userId ? members.get(author.userId) : undefined;
  if (member) {
    return {
      key: `member:${member.user_id}`,
      name: displayName(member, fallback),
      avatarUrl: null,
      seed: member.avatar_seed,
      bot: false,
    };
  }
  const forge = author.login ? parseForgeLogin(author.login) : null;
  const name = forge?.name ?? author.name ?? fallback;
  return {
    key: `forge:${author.login ?? author.name ?? ""}`,
    name,
    // A co-signer comes with its account but no image: the forge serves the
    // account's own (Claude's for `claude`), as on the pull request page.
    avatarUrl: author.avatarUrl ?? githubAuthorAvatarUrl(provider, author.login),
    seed: author.login ?? name,
    bot: (forge?.isBot ?? false) || isForgeBotLogin(author.login),
  };
}

/** The authors' avatars, stacked like those of a pull request commit. */
function AuthorAvatars({ authors }: { authors: ShownAuthor[] }) {
  return (
    <span className="flex shrink-0 items-center">
      {authors.map((author, index) => (
        <Tooltip key={author.key}>
          <TooltipTrigger asChild>
            <span
              className={cn(
                "shrink-0",
                index > 0 && "-ml-1.5 ring-2 ring-card",
                author.bot ? "rounded-[6px]" : "rounded-full",
              )}
              // The main author sits in front.
              style={{ zIndex: authors.length - index }}
            >
              <UserAvatar
                url={author.avatarUrl}
                seed={author.seed}
                shape={author.bot ? "rounded" : "circle"}
                // The names are written beside the stack.
                alt=""
                className="size-4"
              />
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom">{author.name}</TooltipContent>
        </Tooltip>
      ))}
    </span>
  );
}

function CommitRow({
  commit,
  members,
  onUnlink,
}: {
  commit: IssueCommit;
  members: ReadonlyMap<string, Member>;
  /** Asks to unlink the commit; absent for readers. */
  onUnlink?: () => void;
}) {
  const t = useTranslations("IssueUI");
  const tPr = useTranslations("PullRequests");
  const tTimeline = useTranslations("Timeline");
  const format = useFormatter();
  const now = useLiveNow();
  const at = normalizeForgeInstant(commit.committedAt, now);
  // One person can sign twice (a member whose trailer repeats their account).
  const authors = [...new Map(
    commit.authors.map((author) => shownAuthor(author, members, tTimeline("someUser"), commit.provider))
      .map((author) => [author.key, author]),
  ).values()];
  const [first, second] = authors;
  const names = authors.length === 0
    ? null
    : authors.length === 1
      ? first.name
      : authors.length === 2
        ? tPr("authorsPair", { first: first.name, second: second.name })
        : tPr("authorsMore", { first: first.name, count: authors.length - 1 });
  const title = commit.title || tPr("commitNoMessage");
  const sha = <span className="font-mono text-xs text-muted-foreground">{shortSha(commit.sha)}</span>;

  return (
    <li className="flex min-w-0 gap-1 text-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="min-w-0 truncate">{title}</span>
          </TooltipTrigger>
          <TooltipContent side="top">{title}</TooltipContent>
        </Tooltip>
        {/* The avatars sit on the second line: a stack of any width leaves
            the titles aligned from one commit to the next. */}
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <AuthorAvatars authors={authors} />
          {names && <span className="min-w-0 truncate font-medium text-foreground/80">{names}</span>}
          {at && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="shrink-0">
                  {tPr("committedAt", { authors: Math.max(1, authors.length), time: format.relativeTime(at, now) })}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {format.dateTime(at, { dateStyle: "long", timeStyle: "short" })}
              </TooltipContent>
            </Tooltip>
          )}
          {commit.url ? (
            <a
              href={commit.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto shrink-0 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {sha}
            </a>
          ) : (
            <span className="ml-auto shrink-0">{sha}</span>
          )}
        </p>
      </div>
      {onUnlink && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-6 shrink-0 self-center text-muted-foreground"
              aria-label={t("unlinkCommit")}
              onClick={onUnlink}
            >
              <HugeiconsIcon icon={Unlink01Icon} className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">{t("unlinkCommit")}</TooltipContent>
        </Tooltip>
      )}
    </li>
  );
}
