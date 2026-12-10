import { issueStore } from "@/lib/server/issue-store";
import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { repositoryStorageName } from "@/lib/server/git/repository-name-content";
import { mentionsNumo } from "@/lib/server/assistant/comment-agent";
import type { RepoProviderId } from "@/lib/repo-providers";
import { findPullRequestByNumber, type PullRequestRow } from "./pull-requests";
import { startNumoPrReview } from "./pr-numo-review";
import { resolvePrScope, type PrScope } from "./pr-scope";
import {
  claimDenialNotice,
  claimMemberMention,
  forgeAuthorMember,
  MENTION_LIMIT_PER_AUTHOR,
} from "./forge-mention-guard";

/**
 * `@numo` written FROM the forge (MIN-162).
 *
 * From minddy, the comment route sees the message and triggers the
 * pass itself. From github.com, the only signal is the event
 * `issue_comment` — which the receiver was already processing, but only to trace
 * "commented the PR".
 *
 * Two things are missing from the hook that the route has on hand, and they decide to
 * all:
 *
 * 1. **Who pays.** A model ride is counted on a minddy
 * account (`ai_usage.user_id`), and the author of the comment does not necessarily have one.
 * It is therefore the OWNER of a project who bears the expense — the same rule that
 * everywhere else for background work, and the only account whose existence
 * is guaranteed. It is also what is used to resolve the
 * forge token, as for any reading.
 *
 * This project was found by the linked TICKET, and a PR without a ticket therefore saw
 * its mention ignored. This was a shortcut, corrected by MIN-168: a pull
 * request does not belong to a ticket, it belongs to a REPOSITORY, which
 * projects link to (`project_git_links`) — exactly the resolution that serves the
 * "have Numo check" button. The ticket remains the best path
 * when it exists (it is HIS project which is concerned); without it, we take a
 * project which links the repository. Without either of these, there's really no one:
 * we don't do anything.
 *
 * 2. **Who has the right to charge for it.** The body of the comment comes from the
 * forge, where a public repository lets anyone write. The author must therefore
 * be linked to a member of a project which links this repository, and its
 * triggering remains limited in time — the two guards live in
 * `forge-mention-guard.ts`, which also carries the reason for refusal by default.
 *
 * 3. **If this message comes from us.** A comment posted from minddy comes back
 * by webhook a few seconds later: without guarding, the pass would leave
 * twice. Three nets, from the safest to the widest — the author is the bot of
 * the App (dismissed by the caller), the echo recognized on the event that the route
 * has just written (`isPrActionEcho`, also at the caller), and the session
 * already opened on this PR, verified at the time of start.
 *
 * What DOES NOT change depending on the source: what `@numo` triggers. A
 * reread, never a code run — cf. `startNumoPrReview`.
 */

/** The projects that have a say in this PR, in the order of the payer. */
interface MentionScope {
  /** The owner of the first project, who answers a refusal. */
  userId: string;
  /** All live projects concerned: we look for the author among THEIR members. */
  projectIds: string[];
  /** Each project's owner: the review is billed to the author's project. */
  owners: Map<string, string>;
}

/**
 * The minddy account which will carry out the proofreading, and the projects where to look for the author
 * of the comment. Two paths for the payer, in this order: the owner of the
 * project of the linked TICKET when there is one (it is his project which is concerned),
 * otherwise the owner of a project which LINKS THE DEPOSIT. Null only when no longer
 * no one knows this repository.
 *
 * Membership is judged on ALL these projects and not just that of the
 * payer: two projects can link the same repository, and a member of one like
 * of the other is at home on this pull request.
 */
async function scopeForPr(pr: PullRequestRow): Promise<MentionScope | null> {
  const service = getServiceClient();
  const ordered: Array<{ id: string; owner: string | null }> = [];
  // A project in the trash has no say: neither its owner pays nor its members
  // qualify (MIN-1106).
  const live = (projects: { owner_id?: string; deleted_at?: string | null } | null | undefined) =>
    projects && !projects.deleted_at ? projects.owner_id ?? null : null;

  if (pr.issue_id) {
    const { data } = await issueStore(service).select("project_id, projects(owner_id, deleted_at)")
      .eq("id", pr.issue_id)
      .maybeSingle();
    const row = data as {
      project_id?: string | null;
      projects?: { owner_id?: string; deleted_at?: string | null } | null;
    } | null;
    if (row?.project_id && live(row.projects)) {
      ordered.push({ id: row.project_id, owner: live(row.projects) });
    }
  }

  // PR without ticket: the repository remains attached to projects, and one of them has a
  // owner. Ordered by date of connection so that the choice is STABLE of one
  // mention to the other — two projects which link the same repository must not be
  // resend the invoice randomly.
  const { data } = await service
    .from("project_git_links")
    .select("project_id, created_at, projects(owner_id, deleted_at)")
    .eq("provider", pr.provider)
    .eq("repo_full_name", await repositoryStorageName(pr.provider,
      pr.repo_full_name,false,service))
    .order("created_at", { ascending: true });
  for (const row of (data ?? []) as Array<{
    project_id?: string | null;
    projects?: { owner_id?: string; deleted_at?: string | null } | null;
  }>) {
    if (!row.project_id || ordered.some((p) => p.id === row.project_id)) continue;
    if (!live(row.projects)) continue;
    ordered.push({ id: row.project_id, owner: live(row.projects) });
  }

  const owned = ordered.filter((p): p is { id: string; owner: string } => !!p.owner);
  if (owned.length === 0) return null;
  return {
    userId: owned[0].owner,
    projectIds: owned.map((p) => p.id),
    owners: new Map(owned.map((p) => [p.id, p.owner])),
  };
}

/**
 * The two refusals, as written under the comment. In English like
 * the rest of what Numo says at the forge (his prompt, his tool errors): this
 * thread is read by forge accounts, not by a minddy session whose language on
 * would know.
 */
const DENIAL_BODIES = {
  notMember: (login: string | null) =>
    `${login ? `@${login} — ` : ""}I only take requests from members of the minddy ` +
    `project this repository is linked to (Readers excluded), with their git ` +
    `account connected in minddy. Nothing was started.\n\n` +
    `If you are on the team, connect your git account in minddy (Settings → ` +
    `Git accounts) and mention me again.`,
  throttled: `That's a lot of \`@numo\` on this repository in the last hour, so I ` +
    `stopped there (${MENTION_LIMIT_PER_AUTHOR} reviews per person per hour). ` +
    `Mention me again later, or start the review from minddy.`,
} as const;

/** Post the refusal under the pull request. Best-effort: never lifts. */
async function replyOnPr(scope: PrScope, body: string): Promise<void> {
  try {
    await scope.forge.createPullRequestComment({ ...scope.call, body });
  } catch {
    // The refusal itself does not have to cause the webhook to fail: the mention is already
    // rejected, this comment is just politeness explaining it.
    console.warn("[pr-mention] denial_comment_post_failed");
  }
}

/**
 * Triggers replay if this forge comment mentions Numo. Never raise
 *: the webhook must never fail for this — the forge would re-deliver, and
 * the mention would loop again.
 */
export async function handleForgeNumoMention(opts: {
  provider: RepoProviderId;
  repoFullName: string;
  prNumber: number;
  body: string | null | undefined;
  authorLogin: string | null;
  /** The forge's stable id of the comment author: who it is (MIN-1106). */
  authorAccountId: string | null;
  sourceEventId: string;
}): Promise<void> {
  const body = opts.body ?? "";
  if (!mentionsNumo(body)) return;

  try {
    const pr = await findPullRequestByNumber({
      provider: opts.provider,
      repoFullName: opts.repoFullName,
      number: opts.prNumber,
    });
    if (!pr) return;

    const target = await scopeForPr(pr);
    if (!target) {
      // NO more projects link this repository (link since removed): no one to
      // which to charge the expense, and no right to read. We say it, rather than
      // guess an account.
      console.warn(
        `[pr-mention] ignored @numo on ${opts.repoFullName}#${opts.prNumber}: no project links this repository`,
      );
      return;
    }
    const { projectIds } = target;

    // MIN-330 — authorization BEFORE debit: a stranger must not consume
    // the counter of a deposit (this would be a denial of service to members), it
    // has his own, which only serves to answer him once.
    const member = await forgeAuthorMember({
      provider: opts.provider,
      projectIds,
      authorAccountId: opts.authorAccountId,
    });
    const actorId = member?.actorId ?? null;
    // The review runs in the author's own project, billed to its owner
    // (MIN-1106); a refusal is answered by the first project's owner.
    const userId = (member && target.owners.get(member.projectId)) ?? target.userId;
    const throttle = actorId
      ? await claimMemberMention({
          provider: opts.provider,
          repoFullName: opts.repoFullName,
          authorLogin: opts.authorLogin,
        })
      : { allowed: false, notify: false };

    if (!actorId || !throttle.allowed) {
      const notify = actorId
        ? throttle.notify
        : await claimDenialNotice({
            provider: opts.provider,
            repoFullName: opts.repoFullName,
            authorLogin: opts.authorLogin,
          });
      console.warn(
        `[pr-mention] denied @numo on ${opts.repoFullName}#${opts.prNumber} ` +
          `(${opts.authorLogin ?? "unknown author"}): ${actorId ? "rate limit" : "not a member"}`,
      );
      if (!notify) return;
      // Resolving the range COSTS a forge token: we only do it for the
      // only refusal that we comment on, not for each of them.
      const scope = await resolvePrScope(userId, pr);
      if (scope) {
        await replyOnPr(
          scope,
          actorId ? DENIAL_BODIES.throttled : DENIAL_BODIES.notMember(opts.authorLogin),
        );
      }
      return;
    }

    const scope = await resolvePrScope(userId, pr);
    if (!scope) return;

    await startNumoPrReview({
      scope,
      userId,
      actorId,
      supabase: getServiceClient(),
      projectId: member?.projectId ?? null,
      readOnlyProject: true,
      sourceEventId: opts.sourceEventId,
      question: { author: opts.authorLogin, body },
    });
  } catch {
    console.error("[pr-mention] forge_numo_request_failed");
  }
}
