"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { GitMergeIcon } from "@hugeicons/core-free-icons";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { MessageResponse } from "@/components/ai-elements/message";
import type {
  PublicComment,
  PublicIdentity,
  PublicPost,
  PublicProject,
} from "@/lib/feedback/types";
import { togglePostVoteAction } from "./actions";
import { FeedbackAuthDialog } from "./feedback-auth";
import { PublicComments } from "./public-comments";
import {
  AuthorAvatar,
  BackToBoardLink,
  FeedbackPostedAt,
  FeedbackStatusBadge,
  VoteButton,
} from "./feedback-bits";

/**
 * Public page of a post (MIN-37): votable need rendered in markdown, then the
 * public thread where the team responds and where you can specify your request (MIN-196).
 * Any action requiring an identity goes through the OTP gate and then replays
 * automatically — both voting and commenting.
 */

export function FeedbackPostClient({
  token,
  basePath,
  project,
  post,
  mergedFromTitles,
  comments,
  commentsEarlierCursor,
  allowComments,
  mergedIntoUnreadable = false,
  identity,
}: {
  token: string;
  /** Public link prefix: /f/<token>. */
  basePath: string;
  project: PublicProject;
  post: PublicPost;
  mergedFromTitles: string[];
  comments: PublicComment[];
  /** Set when the thread has comments older than `comments`. */
  commentsEarlierCursor: string | null;
  /** Board setting: false = read-only wire. */
  allowComments: boolean;
  /** My post, merged into feedback I cannot read: shown read-only. */
  mergedIntoUnreadable?: boolean;
  identity: PublicIdentity | null;
}) {
  const t = useTranslations("PublicFeedback");
  const format = useFormatter();
  const router = useRouter();
  const [authOpen, setAuthOpen] = useState(false);
  const pendingAfterAuth = useRef<(() => void) | null>(null);

  const requireAuth = (run: () => void) => {
    if (identity) {
      run();
    } else {
      pendingAfterAuth.current = run;
      setAuthOpen(true);
    }
  };

  // The optimistic vote shadows the server props only while a toggle is in
  // flight: it is cleared in the same transition as the refresh, so the fresh
  // props take over as soon as they arrive.
  const [optimistic, setOptimistic] = useState<{ voted: boolean; count: number } | null>(null);
  const voteInFlight = useRef(false);
  const [, startRefresh] = useTransition();
  const voted = optimistic?.voted ?? post.votedByMe;
  const count = optimistic?.count ?? post.voteCount;

  const toggleVote = () => {
    if (voteInFlight.current) return;
    voteInFlight.current = true;
    const next = { voted: !voted, count: count + (voted ? -1 : 1) };
    setOptimistic(next);
    void togglePostVoteAction(token, post.id, next.voted)
      .then((result) => {
        voteInFlight.current = false;
        if (!result.ok) {
          setOptimistic(null);
          if (result.notAuthenticated) requireAuth(toggleVote);
          return;
        }
        startRefresh(() => {
          router.refresh();
          setOptimistic(null);
        });
      })
      .catch(() => {
        voteInFlight.current = false;
        setOptimistic(null);
      });
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-16 pt-5 desktop:px-0">
      <BackToBoardLink basePath={basePath} />

      {/* Who, in what state, since when — BEFORE the title. Below, the
 line read like a footer signature whereas it is
 the reading frame of the title: knowing that a need is “Planned”
 changes what we read next, and learning it afterwards requires re-reading it. This is also the order of the board line — the same card,
 unfolded. */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <AuthorAvatar pseudonym={post.authorPseudonym} />
          <FeedbackStatusBadge status={post.status} projectName={project.name} />
          <FeedbackPostedAt post={post} />
        </div>
        <div className="flex items-start justify-between gap-4">
          <h2 className="content-selectable min-w-0 text-xl font-semibold leading-snug">{post.title}</h2>
          {/* Its votes moved to the destination with the merge: there is
              nothing left to vote on here. */}
          {!mergedIntoUnreadable && (
            <VoteButton count={count} voted={voted} onToggle={toggleVote} />
          )}
        </div>
      </div>

      {post.body && (
        <MessageResponse className="content-selectable text-sm leading-relaxed text-foreground/90">
          {post.body}
        </MessageResponse>
      )}

      {mergedIntoUnreadable && (
        <div className="flex items-start gap-2 rounded-md border border-border-subtle bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <HugeiconsIcon icon={GitMergeIcon} className="mt-0.5 size-3.5 shrink-0" />
          <span>{t("mergedIntoPrivate")}</span>
        </div>
      )}

      {mergedFromTitles.length > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-border-subtle bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <HugeiconsIcon icon={GitMergeIcon} className="mt-0.5 size-3.5 shrink-0" />
          <span>{t("mergedFrom", { titles: format.list(mergedFromTitles, { type: "conjunction" }) })}</span>
        </div>
      )}

      {/* The team's response is no longer an insert: it is the first message
 in the public thread (MIN-196). The box made it a property of the return -
 a banner that the product displays on its own page, in the same way as
 as a status - when it is someone who responds to someone. It
 now reads where it can be answered. */}
      <PublicComments
        token={token}
        project={project}
        postId={post.id}
        comments={comments}
        totalCount={post.commentCount}
        earlierCursor={commentsEarlierCursor}
        // A read-only merged post: the board's setting is not why nobody can
        // comment, so the "comments are closed" line would be wrong.
        showClosedNotice={!mergedIntoUnreadable}
        allowComments={allowComments}
        identity={identity}
        onNeedAuth={requireAuth}
      />

      <FeedbackAuthDialog
        token={token}
        open={authOpen}
        onOpenChange={setAuthOpen}
        onAuthed={() => {
          const run = pendingAfterAuth.current;
          pendingAfterAuth.current = null;
          run?.();
        }}
      />
    </div>
  );
}
