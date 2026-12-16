"use client";

import { useShare } from "@/lib/share-context";
import { primeMobileKeyboard } from "@/lib/mobile-sheet-focus";
import { focusFieldIn } from "@/lib/focus-field";

import { OneLine } from "@/components/one-line";
import { MentionHover } from "@/components/mention-hover";
import { AgentHoverCard } from "@/components/agent-hover-card";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { ArrowRight01Icon, Delete02Icon, GlobeIcon, LockIcon, MessageMultiple01Icon, MoreHorizontalIcon, Edit04Icon, Plug01Icon } from "@hugeicons/core-free-icons";
import { memo, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { revealCaretClearOfFade, useScrollFade } from "@/lib/use-scroll-fade";
import { revealLatestComment, useCommentComposerFocus } from "@/lib/comment-focus";
import { useComposerFold } from "@/lib/use-composer-fold";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations, useFormatter } from "next-intl";
import { useLiveNow } from "@/lib/use-live-now";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Github, Gitlab } from "@/components/git/provider-icons";
import { QueryReadBoundary } from "@/components/query-read-boundary";
import { mcpActorLabel } from "@/lib/mcp-agents";
import {
  AutomationAvatar,
  McpAvatar,
  NumoAvatar,
  SmartAssignAvatar,
  SmartFillAvatar,
} from "@/components/actor-avatars";
import { isForgePrEvent, forgePrActor, type ForgeProvider } from "@/lib/pr-events";
import { getRepoProvider, parseForgeLogin } from "@/lib/repo-providers";
import { BotBadge } from "@/components/git/git-login";
import {
  describeEvent,
  describeFeedbackEvent,
  describeObjectiveEvent,
  describePageEvent,
  type EventContext,
  type EventTranslators,
} from "@/lib/describe-event";
import type { TimelineItem } from "@/lib/use-issue-timeline";
import { CommentEditor, extractMentions } from "@/components/editor/comment-editor";
import type { DocumentEditorMentions } from "@/components/editor/document-editor";
import { SendShortcutKeys, SendShortcutTooltip } from "@/components/send-shortcut";
import { SendButtonWithCost } from "@/components/ui/send-button-with-cost";
import { toolRunningLabel } from "@/components/assistant/tool-call-display";
import { DictateButton } from "@/components/ai-elements/dictate-button";
import {
  AttachButton,
  ResourcePills,
  ComposerResourcePills,
  DropOverlay,
  pasteFileHandler,
  useFileDrop,
} from "@/components/resources";
import { Markdown } from "@/components/markdown";
import { parseMirroredCodeComment, parseMirroredRemoteId } from "@/lib/pr-comment-mirror";
import { postForgeReplyApi } from "@/lib/agent-api";
import { commentsKey } from "@/lib/issue-timeline-queries";
import { ForgeThreadResolveButton, useForgeThread, type ForgeThread } from "@/components/forge-comment-thread";
import { displayName } from "@/lib/display-name";
import { UserAvatar } from "@/components/user-avatar";
import { githubAuthorAvatarUrl, isForgeBotLogin } from "@/lib/avatar-source";
import { collapseTextEdits } from "@/lib/activity-edit-collapse";
import { dueDateFormat, parseDueDate } from "@/lib/due-date";
import { recurrenceEventLabel } from "@/lib/recurrence-label";
import { landedResources, useAttachmentUploads } from "@/lib/use-attachment-uploads";
import { useCommentLive } from "@/lib/use-comment-live";
import type { CommentLiveTable } from "@/lib/comment-live-topic";
import { useDescriptionMentions } from "@/lib/use-mention-sources";
import { useResourceMentions } from "@/lib/use-resource-mentions";

/**
 * What the viewer may do in a thread (MIN-693). `canComment` covers writing,
 * replying, and editing or deleting one's own comments; `canModerate` (project
 * write access) covers public team replies and removing other people's public
 * comments. Both default to true so surfaces without roles keep their behavior.
 */
interface CommentPermissions {
  canComment: boolean;
  canModerate: boolean;
}
const CommentPermissionsContext = createContext<CommentPermissions>({
  canComment: true,
  canModerate: true,
});

/** Scopes the comment permissions for threads rendered outside `IssueActivity`. */
export function CommentPermissionsProvider({
  canComment,
  canModerate,
  children,
}: CommentPermissions & { children: React.ReactNode }) {
  const value = useMemo(() => ({ canComment, canModerate }), [canComment, canModerate]);
  return (
    <CommentPermissionsContext.Provider value={value}>{children}</CommentPermissionsContext.Provider>
  );
}
import type { Attachment, Comment, Member, ResourceInput } from "@/lib/types";
import type { CommentVisibility } from "@/lib/feedback/types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ExactTime } from "@/components/exact-time";
import { keepFieldFocusOnPress } from "@/lib/keep-field-focus";

/**
 * The code excerpt of a review comment mirrored from a pull request (MIN-802),
 * rendered as the PR view renders it. Loaded on demand: the diff renderer is
 * heavy, and most tickets never mirror a code comment.
 */
const PrHunk = dynamic(
  () => import("@/components/pull-requests/pr-hunk").then((m) => m.PrHunk),
  { ssr: false },
);

/**
 * What a message must carry to be rendered by `CommentBlock` — the
 * common denominator of the FOUR threads of the app (MIN-282).
 *
 * The first three (ticket, objective, return) are lines of `comments` and
 * fill it entirely. The fourth, the thread of a page, lives in its
 * own table (`page_comments`) and has neither attachments nor public visibility;
 * the remaining fields are optional because older page rows do not require them.
 * It is this interface, and not
 * `Comment`, which says what this component actually READS — expanding it is what
 * avoided a fourth copy of the thread.
 */
export interface ThreadMessage {
  optimisticEdit?: boolean;
  delivery?: Comment["delivery"];
  id: string;
  author_id: string | null;
  /** Written by a share guest (MIN-1065). */
  guest_id?: string | null;
  guest_name?: string;
  author_name?: string;
  body: string;
  created_at: string;
  updated_at: string;
  via_assistant?: boolean;
  via_mcp?: boolean;
  api_key_name?: string | null;
  api_key_agent?: string | null;
  github?: Comment["github"];
  assistant_status?: "working" | "done" | "error" | null;
  assistant_tool?: string | null;
  visibility?: CommentVisibility;
  feedback_users?: Comment["feedback_users"];
  attachments?: Attachment[];
}

/**
 * A line of activity thread: a GESTURE, or a message.
 *
 * `TimelineItem` (lib/use-issue-timeline.ts) is the special case of the three
 * surfaces built on the table `comments`; it also accepts
 * messages from another table — the thread of a page (MIN-282), which lives in
 * `page_comments`. A `Comment` fills `ThreadMessage`, so the old ones
 * appelants passent tels quels.
 */
export type ActivityItem =
  | { kind: "event"; at: string; event: Extract<TimelineItem, { kind: "event" }>["event"] }
  | {
      kind: "comment";
      at: string;
      comment: ThreadMessage;
      replies: ThreadMessage[];
    };

type EventItem = Extract<ActivityItem, { kind: "event" }>;
type CommentItem = Extract<ActivityItem, { kind: "comment" }>;
/** The `Timeline` namespace translator — the one the helpers receive
 * below. Naming the namespace is not cosmetic: without it, the type
 * covers all 2,600 keys in the catalog and TypeScript aborts on one
 *  « type instantiation is excessively deep » (TS2589). */
type TimelineT = ReturnType<typeof useTranslations<"Timeline">>;
/** Which entity's activity we render — picks the event describer + status set. */
export type ActivityEntity = "issue" | "objective" | "feedback" | "page";

/** Compact localized relative time, e.g. "Il y a 7min" / "7min ago". */
function timeAgo(iso: string, now: Date, t: TimelineT): string {
  const diff = now.getTime() - new Date(iso).getTime();
  const s = Math.max(0, Math.round(diff / 1000));
  if (s < 60) return t("now");
  const m = Math.round(s / 60);
  if (m < 60) return t("minutesAgo", { m });
  const h = Math.round(m / 60);
  if (h < 24) return t("hoursAgo", { h });
  const d = Math.round(h / 24);
  if (d < 7) return t("daysAgo", { d });
  const w = Math.round(d / 7);
  if (w < 5) return t("weeksAgo", { w });
  const mo = Math.round(d / 30);
  if (mo < 12) return t("monthsAgo", { mo });
  return t("yearsAgo", { y: Math.round(d / 365) });
}

/** What a row says about its author beyond the account id (MIN-1065). */
interface NamedAuthor {
  guest_name?: string;
  author_name?: string;
}

function actorName(
  members: Member[],
  id: string | null,
  t: TimelineT,
  row?: NamedAuthor,
  guestLabel?: (name: string) => string,
): string {
  // A share guest: the name they gave, marked as a guest's.
  if (row?.guest_name) return guestLabel ? guestLabel(row.guest_name) : row.guest_name;
  if (!id) return t("someone");
  const m = members.find((x) => x.user_id === id);
  // A share guest reads without the member list: the server named the account.
  return displayName(m, row?.author_name || t("someUser"));
}

/** Display name for an action performed through the MCP endpoint (shared with
    the inbox — see `mcpActorLabel`); only the fallback wording is local. */
const mcpActorName = (
  agent: string | null | undefined,
  keyName: string | null | undefined,
  t: TimelineT,
): string => mcpActorLabel(agent, keyName, t("mcpFallback"));

/** Bridge next-intl translators into the loose types describeEvent expects. */
function useEventTranslators(): EventTranslators {
  const tActivity = useTranslations("Activity");
  const tStatus = useTranslations("Status");
  const tPriority = useTranslations("Priority");
  const tObjectiveStatus = useTranslations("ObjectiveStatus");
  const tFeedback = useTranslations("PublicFeedback");
  const tRecurrence = useTranslations("Recurrence");
  const format = useFormatter();
  return {
    t: (key, values) =>
      tActivity(key as Parameters<typeof tActivity>[0], values as never),
    tStatus: (v) => tStatus(v as Parameters<typeof tStatus>[0]),
    tPriority: (v) => tPriority(v as Parameters<typeof tPriority>[0]),
    tObjectiveStatus: (v) =>
      tObjectiveStatus(v as Parameters<typeof tObjectiveStatus>[0]),
    tFeedbackStatus: (v) =>
      tFeedback(`status.${v}` as Parameters<typeof tFeedback>[0]),
    // `monthly`, or `monthly:3` for every 3 months (MIN-1088).
    tRecurrence: (v) => recurrenceEventLabel(v, tRecurrence) ?? v,
    formatDue: (value) => {
      const d = parseDueDate(value);
      return d ? format.dateTime(d, dueDateFormat(d)) : "—";
    },
  };
}

/** Actor avatar (real photo when available, else colored initials), resolved
    from the members list by id. */
function ActorAvatar({
  members,
  id,
  name,
  className,
}: {
  members: Member[];
  id: string | null;
  name: string;
  className?: string;
}) {
  // An actor outside the project (party account, system action) has no member
  // to borrow its seed: its name provides a stable fallback.
  const seed = (id ? members.find((m) => m.user_id === id)?.avatar_seed : null) ?? name;
  return <UserAvatar seed={seed} className={cn("size-5", className)} />;
}

/** The person whose key an MCP agent used, as its card names them. */
function agentOwner(members: Member[], id: string | null, name: string) {
  if (!id) return null;
  const member = members.find((m) => m.user_id === id);
  return { name, avatarSeed: member?.avatar_seed ?? id };
}

/**
 * Where an image pasted or dropped into a comment is stored (MIN-1030): it
 * lands in the text, like in a description. Files of any other kind stay
 * attachments of the comment.
 */
function inlineImageScope(projectId: string): string {
  return `projects/${projectId}`;
}

/** The project an activity is read in: a person's card gives their role there. */
const ActivityProject = createContext<string | null>(null);

/**
 * A person of the activity — their avatar or their name — showing their
 * hover card (MIN-879). The action beside them keeps its own tooltip, the
 * full sentence.
 */
function PersonHover({ id, children }: { id: string | null; children: React.ReactElement }) {
  const project = useContext(ActivityProject);
  if (!id) return children;
  return <MentionHover type="member" id={id} project={project}>{children}</MentionHover>;
}

/** Fallback avatar for a return from the board of which we do not know
    the author: the board acts as an actor. Known author → his own face,
    that of the author file (`authorAvatarSeed`). */
function BoardAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary",
        className,
      )}
    >
      <HugeiconsIcon icon={MessageMultiple01Icon} className="size-3" />
    </span>
  );
}

/** Avatar for PR/MR actions performed directly on the provider (accepted /
    rejected / approved / changes requested via the webhook) — the forge's mark,
    the actor being the GitHub/GitLab user rather than a minddy member. */
function ForgeAvatar({
  provider,
  className,
}: {
  provider: ForgeProvider;
  className?: string;
}) {
  const Icon = provider === "gitlab" ? Gitlab : Github;
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary",
        className,
      )}
    >
      <Icon className="size-3" />
    </span>
  );
}

/** Avatar for issues submitted through a project integration (Feedback API) —
    a plug instead of a user's initials, so external submissions stand out. */
function IntegrationAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary",
        className,
      )}
    >
      <HugeiconsIcon icon={Plug01Icon} className="size-3.5" />
    </span>
  );
}

function EventRow({
  item,
  ctx,
  entity = "issue",
}: {
  item: EventItem;
  ctx: EventContext;
  entity?: ActivityEntity;
}) {
  const t = useTranslations("Timeline");
  const tCommon = useTranslations("Common");
  const tr = useEventTranslators();
  const now = useLiveNow();
  const viaSmartAssign = !!item.event.via_smart_assign;
  // Smart-fill (MIN-260): same rules as Smart Assign — functionality
  // takes the place of an actor. Tested BEFORE `via_assistant` and company for the same
  // reason: the writing bears the id of the author of the ticket, which has nothing
  // made of these four properties.
  const viaSmartFill = !viaSmartAssign && !!item.event.via_smart_fill;
  // Project automation (MIN-147): the run leaves under the account of the assignee
  // — it’s from him that the key, the quota and the language come — but NO ONE
  // didn't click. Without this flag the timeline wrote “<assignee> launched the agent
  // Numo”, a gesture that this person did not make. Actor apart and not
  // “Numo”: the sentence already names the agent launched, it is the RULE which launched it.
  const viaAutomation = !viaSmartAssign && !viaSmartFill && !!item.event.via_automation;
  const viaNumo =
    !viaSmartAssign && !viaSmartFill && !viaAutomation && !!item.event.via_assistant;
  const viaMcp =
    !viaSmartAssign && !viaSmartFill && !viaAutomation && !viaNumo && !!item.event.via_mcp;
  const viaIntegration =
    !viaSmartAssign &&
    !viaSmartFill &&
    !viaAutomation &&
    !viaNumo &&
    !viaMcp &&
    !!item.event.integration_id;
  // Synchronization of the outputs of the linked repository (MIN-97): the writing technically carries
  // the id of the owner, but it is the forge which acted — it acts as an actor.
  const forgeSync = item.event.forge_sync
    ? getRepoProvider(item.event.forge_sync)
    : null;
  // PR/MR action done directly on the provider (GitHub/GitLab webhook):
  // no user minddy, the login provider (from_value, prefixed `gitlab:`
  // where applicable) acts as an actor, with the provider's logo.
  const viaForge = isForgePrEvent(item.event);
  const forgeActor = viaForge ? forgePrActor(item.event.from_value) : null;
  // A forge App (`vercel[bot]`, and ours when Numo grows): the name
  // on one side, the bot brand on the other — never `[bot]` in full.
  const forgeLogin = forgeActor?.login ? parseForgeLogin(forgeActor.login) : null;
  // Submission board (feedback): the author is an end user without
  // team identity, but it is not anonymous - the board has its
  // email (we contact him through him). It is therefore HIM that the line
  // name, like the author of the panel; the board does not act as an actor
  // only for the rare posts without a known author.
  const viaBoard =
    entity === "feedback" &&
    item.event.type === "created" &&
    item.event.field === "board";
  const boardAuthor = viaBoard ? ctx.feedbackAuthor ?? null : null;
  // via_mcp: the actor displayed is the AGENT (canonical name + logo), not
  // the user — the action can come from an automated workflow.
  const actor = actorName(ctx.members, item.event.actor_id, t, item.event,
    (guest) => tCommon("guestName", { name: guest }));
  const name = forgeSync
    ? forgeSync.displayName
    : viaSmartAssign
    ? "Smart Assign"
    : viaSmartFill
    ? "Smart-fill"
    : viaAutomation
      ? t("automationActor")
      : viaNumo
      ? "Numo"
      : forgeActor
        ? (forgeLogin?.name ?? getRepoProvider(forgeActor.provider).displayName)
        : viaIntegration
          ? t("integrationActor", {
              name: item.event.integration_name ?? t("integrationFallback"),
            })
          : viaMcp
            ? mcpActorName(item.event.api_key_agent, item.event.api_key_name, t)
            : viaBoard
              ? boardAuthor?.label ?? t("boardActor")
              : actor;
  // A person did it, rather than an agent, a feature or the forge.
  const human = !forgeSync && !viaSmartAssign && !viaSmartFill && !viaAutomation && !viaNumo &&
    !forgeActor && !viaMcp && !viaIntegration && !viaBoard;
  const summary =
    entity === "feedback"
      ? describeFeedbackEvent(item.event, ctx, tr)
      : entity === "objective"
        ? describeObjectiveEvent(item.event, ctx, tr)
        : entity === "page"
          ? describePageEvent(item.event, ctx, tr)
          : describeEvent(item.event, ctx, tr);
  return (
    <li className="flex items-center gap-2.5">
      {forgeSync ? (
        <ForgeAvatar provider={forgeSync.id} />
      ) : viaSmartAssign ? (
        <SmartAssignAvatar />
      ) : viaSmartFill ? (
        <SmartFillAvatar />
      ) : viaAutomation ? (
        <AutomationAvatar />
      ) : viaNumo ? (
        <NumoAvatar />
      ) : forgeActor?.login ? (
        // The person or bot who acted on the forge, as on the PR's own page;
        // the forge's mark only stands in when the webhook named no one.
        <UserAvatar
          url={githubAuthorAvatarUrl(forgeActor.provider, forgeActor.login)}
          seed={forgeActor.login}
          shape={isForgeBotLogin(forgeActor.login) ? "rounded" : "circle"}
          className="size-5 shrink-0"
        />
      ) : forgeActor ? (
        <ForgeAvatar provider={forgeActor.provider} />
      ) : viaMcp ? (
        // The agent's card says whose key it used (MIN-879).
        <AgentHoverCard agent={item.event.api_key_agent} name={name}
          owner={agentOwner(ctx.members, item.event.actor_id, actor)}>
          <span className="flex shrink-0"><McpAvatar agent={item.event.api_key_agent} /></span>
        </AgentHoverCard>
      ) : viaIntegration ? (
        <IntegrationAvatar />
      ) : viaBoard ? (
        boardAuthor ? (
          <UserAvatar seed={boardAuthor.seed} className="size-5 shrink-0" />
        ) : (
          <BoardAvatar />
        )
      ) : (
        <PersonHover id={item.event.actor_id}>
          <span className="flex shrink-0">
            <ActorAvatar members={ctx.members} id={item.event.actor_id} name={actor} />
          </span>
        </PersonHover>
      )}
      <OneLine full={`${name} ${summary}`}>
        {viaMcp ? (
          <AgentHoverCard agent={item.event.api_key_agent} name={name}
            owner={agentOwner(ctx.members, item.event.actor_id, actor)}>
            <span data-one-line-lead="" className="font-medium text-foreground">{name}</span>
          </AgentHoverCard>
        ) : (
          <PersonHover id={human ? item.event.actor_id : null}>
            <span data-one-line-lead="" className="font-medium text-foreground">{name}</span>
          </PersonHover>
        )}
        {forgeLogin?.isBot ? <BotBadge className="ml-1" /> : null}{" "}
        <span className="text-muted-foreground">{summary}</span>
      </OneLine>
      <ExactTime date={item.event.created_at}>
        <span className="shrink-0 text-xs text-muted-foreground/80">
          {timeAgo(item.event.created_at, now, t)}
        </span>
      </ExactTime>
    </li>
  );
}

/** An action a surface adds to a comment's "⋯" menu. */
export interface CommentMenuAction {
  label: string;
  icon: IconSvgElement;
  onSelect: () => void;
}

/** One comment inside a card (root or reply): header, markdown body, and —
    for the author — a hover "⋯" menu with inline edit and delete.
    Exported from MIN-282: the thread of a page mounts it as is. */
export function CommentBlock({
  comment,
  ctx,
  mentions,
  currentUserId,
  onEdit,
  onDelete,
  onDeleteAttachment,
  onRenameAttachment,
  deletesReplies,
  liveTable = "comments",
  isReply = false,
  forgeThread = null,
  menuActions,
  contextMenu = false,
}: {
  comment: ThreadMessage;
  /** Members identify authors; the optional mention model expands body chips
      to projects and other entities without coupling this block to queries. */
  ctx: Pick<EventContext, "members">;
  mentions?: DocumentEditorMentions;
  currentUserId: string | null;
  onEdit: (commentId: string, body: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
  onDeleteAttachment: (attachmentId: string) => Promise<void>;
  /** Rename one of this comment's attachments (MIN-742). */
  onRenameAttachment?: (attachmentId: string, fileName: string) => Promise<void>;
  deletesReplies: boolean;
  /** Selects the private Realtime namespace for the backing comment table. */
  liveTable?: CommentLiveTable;
  /** Message from a thread, not its root: the “Public” badge is not repeated at
      each line — the root and the tint of the card already say it, and five
      badges for a single idea read like noise. */
  isReply?: boolean;
  /** Live forge state of the thread this root opens (MIN-802): its excerpt
      shows the Resolved / Outdated badges of the PR view. */
  forgeThread?: ForgeThread | null;
  /** Actions of the surface that shows this comment, listed first in its
      "⋯" menu (resolving a page thread, MIN-1002). */
  menuActions?: CommentMenuAction[];
  /** A right-click on the comment opens its "⋯" menu. */
  contextMenu?: boolean;
}) {
  const t = useTranslations("Timeline");
  const tCommon = useTranslations("Common");
  const tAssistant = useTranslations("Assistant");
  const now = useLiveNow();
  const tToolCall = useTranslations("ToolCall");
  const tConnection = useTranslations("ServerUnavailable");
  // A comment's text cites its own attachments, and only those (MIN-742).
  const scopedMentions = useResourceMentions(mentions, comment.attachments);
  const viaNumo = !!comment.via_assistant;
  const viaMcp = !viaNumo && !!comment.via_mcp;
  const github = comment.github ?? null;
  const author = actorName(ctx.members, comment.author_id, t, comment,
    (guest) => tCommon("guestName", { name: guest }));
  // A share guest's own comments are theirs to edit and delete (MIN-1065).
  const guestId = useShare()?.guest?.id ?? null;
  // Public thread of a return (MIN-196). Two new features in this block, and one
  // only rule: here, in the TEAM view, we NAME the visitor. It is
  // exactly the opposite of the board, where he is just an avatar — and that's why
  // asked to connect before writing: without identity, there is no
  // no one to moderate. The avatar remains sown on the pseudonym: the same
  // face on both sides, to recognize at a glance on the board the
  // comment we just read here.
  const visitor = comment.feedback_users ?? null;
  const isPublic = comment.visibility === "public";
  const name = viaNumo
    ? "Numo"
    : viaMcp
      ? mcpActorName(comment.api_key_agent, comment.api_key_name, t)
      : github?.author_login
        ? `${github.provider === "gitlab" ? "GitLab" : "GitHub"} @${github.author_login}`
      : visitor
        ? visitor.name?.trim() || visitor.email?.trim() || visitor.pseudonym
        : author;
  // Live @Numo reply: 'working' comments update in place (current tool, then
  // streaming text) until only the final message remains. A 'working' row older
  // than 5 minutes is an orphan (server died) → error; the timeline polls while
  // one is live, so this is re-evaluated instead of freezing on a spinner.
  const stale =
    comment.assistant_status === "working" &&
    Date.now() - new Date(comment.created_at).getTime() > 5 * 60_000;
  const working = comment.assistant_status === "working" && !stale;
  const failed = comment.assistant_status === "error" || stale;
  // Current servers persist encrypted snapshots and broadcast invalidations.
  // Keep live-topic compatibility while older servers drain during rollout.
  const live = useCommentLive(comment.id, working, liveTable);
  const liveTool = live ? live.tool : comment.assistant_tool;
  const liveBody = live ? live.text : comment.body;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  // The keyboard submit bypasses the disabled Save button, and `saving` only
  // updates on the next render: the ref blocks a second save while one runs.
  const savingRef = useRef(false);
  // An image pasted while editing goes into the text (MIN-1030), except in a
  // public comment: the board is read without a session.
  const editProject = useContext(ActivityProject);
  const [editUploading, setEditUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const mine = (!!currentUserId && comment.author_id === currentUserId) ||
    (!!guestId && comment.guest_id === guestId);
  // A mirrored GitHub comment is "edited" when GitHub says so: the local row is
  // rewritten by every sync, its own timestamps say nothing about the author.
  const edited = github
    ? !!github.created_at && !!github.updated_at && github.updated_at !== github.created_at
    : comment.updated_at !== comment.created_at;
  // A code comment mirrored from a PR opens on its excerpt (MIN-802); only
  // comments the mirror marked as code carry that header.
  const onCode = !!github?.remote_comment_id &&
    parseMirroredRemoteId(github.remote_comment_id)?.kind === "code";
  const codeExcerpt = useMemo(
    () => (onCode && comment.body ? parseMirroredCodeComment(comment.body) : null),
    [onCode, comment.body],
  );
  /**
   * What we can do to this comment, and the two rules do not overlap
   * not.
   *
   * DELETE a comment PUBLIC is open to the entire team, regardless of who they are
   * the author — the rule follows where the words are, not the hand that wrote them
   * typed. They are on a page that the team publishes in its name: reserve the
   * withdrawal to the author leaving an abusive comment online until his return,
   * made the response of a colleague who had left unrecoverable, and left the
   * team responses taken over by the migration — without author by construction —
   * supprimables par personne.
   *
   * EDIT remains with the author. Rewriting someone else's words under one's name is not
   * moderation; and those of a VISITOR are never rewritten. To correct
   * a typo in one's own published response, however, remains permitted.
   */
  const permissions = useContext(CommentPermissionsContext);
  const canDelete =
    (isPublic && permissions.canModerate) ||
    (mine && !viaNumo && !github && permissions.canComment);
  const canEdit = mine && !viaNumo && !visitor && !github && permissions.canComment;

  const saveEdit = async () => {
    const body = draft.trim();
    if (savingRef.current || editUploading) return;
    if (!body || body === comment.body) {
      setEditing(false);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      await onEdit(comment.id, body);
      setEditing(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const hasMenu =
    (canEdit || canDelete || !!menuActions?.length) && !editing && !working && !comment.delivery;

  return (
    <div
      className="group/comment flex flex-col gap-1.5"
      // The browser's own menu stays on a link, and on selected text to copy.
      onContextMenu={
        contextMenu && hasMenu
          ? (event) => {
              if (event.target instanceof Element && event.target.closest("a")) return;
              if (!window.getSelection()?.isCollapsed) return;
              event.preventDefault();
              // Where the menu opens on press (macOS), the button is still
              // down: its release over an item would choose that item. The
              // menu waits for the release.
              if (event.buttons & 2) {
                window.addEventListener("pointerup", () => setMenuOpen(true), { once: true });
              } else {
                setMenuOpen(true);
              }
            }
          : undefined
      }
      data-comment-id={comment.id} data-comment-state={comment.optimisticEdit ? "editing" : comment.delivery?.state ?? "confirmed"} aria-busy={comment.optimisticEdit || comment.delivery?.state === "sending"}>
      <div className="flex items-center gap-2">
        {viaNumo ? (
          <NumoAvatar />
        ) : viaMcp ? (
          <AgentHoverCard agent={comment.api_key_agent} name={name}
            owner={agentOwner(ctx.members, comment.author_id, author)}>
            <span className="flex shrink-0"><McpAvatar agent={comment.api_key_agent} /></span>
          </AgentHoverCard>
        ) : github ? (
          <UserAvatar
            url={githubAuthorAvatarUrl(github.provider, github.author_login)}
            seed={github.author_login ?? "GitHub"}
            shape={isForgeBotLogin(github.author_login) ? "rounded" : "circle"}
            className="size-5"
          />
        ) : visitor ? (
          <UserAvatar seed={visitor.pseudonym} className="size-5" />
        ) : (
          <PersonHover id={comment.author_id}>
            <span className="flex shrink-0">
              <ActorAvatar members={ctx.members} id={comment.author_id} name={author} />
            </span>
          </PersonHover>
        )}
        {viaMcp ? (
          <AgentHoverCard agent={comment.api_key_agent} name={name}
            owner={agentOwner(ctx.members, comment.author_id, author)}>
            <span className="min-w-0 truncate text-sm font-medium text-foreground">{name}</span>
          </AgentHoverCard>
        ) : (
          <PersonHover id={!viaNumo && !github && !visitor ? comment.author_id : null}>
            <span className="min-w-0 truncate text-sm font-medium text-foreground">{name}</span>
          </PersonHover>
        )}
        {/* What this comment commits, says before reading it: “Public” wants
            say that it is ON the board, readable by everyone. The absence of
            badge is the app-wide default — a team rating. */}
        {isPublic && !isReply && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[0.6875rem] font-medium text-primary">
                <HugeiconsIcon icon={GlobeIcon} className="size-3" />
                {t("publicComment")}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">{t("publicCommentHint")}</TooltipContent>
          </Tooltip>
        )}
        <ExactTime date={comment.created_at}>
          <span className="shrink-0 text-xs text-muted-foreground/80">
            {timeAgo(comment.created_at, now, t)}
          </span>
        </ExactTime>
        {(comment.optimisticEdit || comment.delivery?.state === "sending") && <Spinner className="size-3" aria-label={tCommon("loading")} />}
        {edited && !viaNumo && !visitor && (
          <span className="shrink-0 text-xs text-muted-foreground/60">{t("edited")}</span>
        )}
        <span className="min-w-0 flex-1" />
        {/* ONE menu, two rules. It appears as soon as a gesture is possible:
            delete (any public comments, or his own) or edit (his
            only). Numo's comments remain read-only until
            that they are internal; published, they withdraw like the rest — it
            Someone has to be able to unpublish what an agent has published. */}
        {hasMenu && (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("commentActions")}
                className="-my-1 size-6 rounded-full text-muted-foreground opacity-0 transition-opacity group-hover/comment:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 touch:opacity-100"
              >
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {menuActions?.map((action) => (
                <DropdownMenuItem key={action.label} onSelect={action.onSelect}>
                  <HugeiconsIcon icon={action.icon} />
                  {action.label}
                </DropdownMenuItem>
              ))}
              {canEdit && (
                <DropdownMenuItem
                  onSelect={() => {
                    setDraft(comment.body);
                    setEditing(true);
                  }}
                >
                  <HugeiconsIcon icon={Edit04Icon} />
                  {tCommon("edit")}
                </DropdownMenuItem>
              )}
              {canDelete && (
                <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                  <HugeiconsIcon icon={Delete02Icon} />
                  {tCommon("delete")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {working ? (
        // One live line at a time: the current tool, else the text being
        // written, else a plain "Working…" — each update replaces the previous.
        liveTool ? (
          <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="min-w-0 truncate italic text-shimmer">
              {toolRunningLabel(liveTool, tToolCall)}
            </span>
          </div>
        ) : liveBody ? (
          <div className="flex flex-col gap-1.5">
            <Markdown
              className="comment-selectable text-foreground"
              members={ctx.members}
              mentionScan={scopedMentions?.scan}
              mentionLinks={scopedMentions?.links}
            >
              {liveBody}
            </Markdown>
            <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="italic text-shimmer">{tAssistant("working")}</span>
            </div>
          </div>
        ) : (
          <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="italic text-shimmer">{tAssistant("working")}</span>
          </div>
        )
      ) : failed ? (
        <p className="text-sm italic text-muted-foreground">
          {tAssistant("commentError")}
        </p>
      ) : editing && !comment.optimisticEdit ? (
        <div className="flex flex-col gap-2">
          <CommentEditor
            value={draft}
            onChange={setDraft}
            members={ctx.members}
            mentions={scopedMentions}
            onSubmit={() => void saveEdit()}
            onEscape={() => setEditing(false)}
            uploadScope={editProject && !isPublic ? inlineImageScope(editProject) : null}
            onUploadingChange={setEditUploading}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setEditing(false)}
            >
              {tCommon("cancel")}
            </Button>
            <SendShortcutTooltip label={tCommon("save")}>
              <Button
                size="sm"
                className="rounded-full px-4"
                disabled={saving || editUploading || !draft.trim()}
                onClick={() => void saveEdit()}
              >
                {saving && <Spinner />}
                {tCommon("save")}
              </Button>
            </SendShortcutTooltip>
          </div>
        </div>
      ) : codeExcerpt ? (
        <div className="flex flex-col gap-2">
          <PrHunk
            path={codeExcerpt.path}
            line={codeExcerpt.line}
            startLine={codeExcerpt.startLine}
            side={codeExcerpt.side}
            diffHunk={codeExcerpt.diffHunk}
            maxLines={0}
            outdated={forgeThread?.outdated}
            resolved={forgeThread?.resolved}
            className="rounded-lg border border-border bg-muted/15"
          />
          {codeExcerpt.body && (
            <Markdown
              className="comment-selectable text-foreground"
              members={ctx.members}
              mentionScan={scopedMentions?.scan}
              mentionLinks={scopedMentions?.links}
            >
              {codeExcerpt.body}
            </Markdown>
          )}
        </div>
      ) : (
        comment.body && (
          <Markdown
            className="comment-selectable text-foreground"
            members={ctx.members}
            mentionScan={scopedMentions?.scan}
            mentionLinks={scopedMentions?.links}
          >
            {comment.body}
          </Markdown>
        )
      )}
      {!working && !failed && (comment.attachments?.length ?? 0) > 0 && (
        <ResourcePills
          resources={comment.attachments}
          onRemove={
            mine && !comment.delivery
              ? (a) => {
                  if (a.id) {
                    onDeleteAttachment(a.id).catch((e) =>
                      toast.error((e as Error).message)
                    );
                  }
                }
              : undefined
          }
          onRename={
            mine && !comment.delivery && onRenameAttachment
              ? async (a, fileName) => {
                  if (a.id) await onRenameAttachment(a.id, fileName);
                }
              : undefined
          }
        />
      )}
      {comment.delivery?.state === "error" && (
        <div className="flex items-center gap-2 text-xs text-destructive" role="alert">
          <span className="min-w-0 flex-1">{comment.delivery.error}</span>
          <Button variant="ghost" size="sm" onClick={comment.delivery.retry}>
            {tConnection("retry")}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
            {tCommon("delete")}
          </Button>
        </div>
      )}
      <ConfirmDeleteDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("deleteCommentTitle")}
        // Deleting a PUBLIC message does not confirm as a team note:
        // what disappears is a page that people have read, and sometimes the
        // response given to them. The sentence must say it before the click.
        description={
          isPublic
            ? deletesReplies
              ? t("deletePublicThreadDescription")
              : t("deletePublicCommentDescription")
            : deletesReplies
              ? t("deleteThreadDescription")
              : t("deleteCommentDescription")
        }
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        onConfirm={async () => {
          try {
            if (comment.delivery?.state === "error") await comment.delivery.discard();
            else await onDelete(comment.id);
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      />
    </div>
  );
}

/** Collapsed "Reply…" affordance at the bottom of a card, expanding into a
    mention-aware composer targeting the thread's root comment.
    Exported from MIN-282: the thread of a page responds with the same gesture. */
export function ReplyComposer({
  members,
  mentions,
  currentUserId,
  projectId,
  rootId,
  threadIsPublic = false,
  allowAttachments = true,
  placeholder,
  destinationHint,
  actions,
  onReply,
}: {
  members: Member[];
  mentions: DocumentEditorMentions;
  currentUserId: string | null;
  projectId: string;
  rootId: string;
  /**
   * The thread is PUBLIC (MIN-196): the response will go on the board, without
   * no one chose it here — a response inherits the visibility of its thread,
   * it's the server that decides and there is nothing to switch.
   *
   * Hence this flag, whose only role is to SAY it: without it, the gesture
   * more natural of the screen (reply to someone) would post on a page
   * indexable in the same suit as a team note.
   */
  threadIsPublic?: boolean;
  /**
   * The thread accepts ATTACHMENTS (MIN-282).
   *
   * False on a page, and this is not a simplification: a resource hangs
   * to a ticket, to an objective or to a return (`attachments_parent_ck`), therefore a
   * file dropped here would go to storage without ever finding a line where
   * hang on. The document already takes the images and files
   * (MIN-280) — this is where the gesture has meaning.
   */
  allowAttachments?: boolean;
  /** Overrides the default placeholder — a reply that leaves for a forge says so. */
  placeholder?: string;
  /** Where the reply goes, said beside the buttons while writing (like the public hint). */
  destinationHint?: string;
  /** Thread actions shown beside the collapsed affordance (Resolve, MIN-802). */
  actions?: React.ReactNode;
  onReply: (
    parentId: string,
    body: string,
    mentionedUserIds: string[],
    attachments: ResourceInput[]
  ) => Promise<void>;
}) {
  const t = useTranslations("Timeline");
  const tCommon = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const placeholderText = placeholder ??
    (threadIsPublic ? t("replyPublicPlaceholder") : t("replyPlaceholder"));
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  // Enter in the editor bypasses the disabled button: block a second post
  // while one is in flight (state updates land a render later).
  const postingRef = useRef(false);
  const uploads = useAttachmentUploads(() => `projects/${projectId}`);
  const drop = useFileDrop(uploads.addFiles);
  const [imagesUploading, setImagesUploading] = useState(false);
  const meName = useShare()?.guest?.name ?? actorName(members, currentUserId, t);
  // A reply cites the attachments added to it (MIN-742).
  const replyMentions = useResourceMentions(mentions, landedResources(uploads.pending));

  const close = () => {
    setDraft("");
    uploads.clear();
    setOpen(false);
  };

  const canPost = (draft.trim() || uploads.inputs.length > 0) && !uploads.uploading &&
    !imagesUploading;

  const submit = async () => {
    if (!canPost || postingRef.current) return;
    postingRef.current = true;
    setPosting(true);
    try {
      await onReply(rootId, draft.trim(), extractMentions(draft, members), uploads.inputs);
      close();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      postingRef.current = false;
      setPosting(false);
    }
  };

  if (!open) {
    const affordance = (
      <button
        type="button"
        onClick={(event) => {
          // The tap that opens the field brings the keyboard with it.
          primeMobileKeyboard(event.currentTarget);
          setOpen(true);
        }}
        className="flex w-full min-w-0 flex-1 items-center gap-2 rounded-b-lg px-3.5 py-2.5 text-left text-sm text-muted-foreground outline-none transition-colors hover:text-foreground"
      >
        <ActorAvatar members={members} id={currentUserId} name={meName} />
        <span className="truncate">{placeholderText}</span>
      </button>
    );
    return actions ? (
      <div className="flex items-center gap-1 pr-2">
        {affordance}
        {actions}
      </div>
    ) : affordance;
  }
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-b-lg",
        // The same tune as the composer in public mode: what is written here leaves
        // in the same place, it should look the same.
        threadIsPublic && "bg-primary/[0.03]"
      )}
      onClick={focusFieldIn}
      // The first tap on Send, Dictate or Attach is the button's (MIN-959).
      onMouseDown={keepFieldFocusOnPress}
      onPaste={allowAttachments ? pasteFileHandler(uploads.addFiles) : undefined}
      {...(allowAttachments ? drop.handlers : {})}
    >
      <DropOverlay show={allowAttachments && drop.dragging} />
      {/* Attachments are context — they sit ABOVE the text being written. */}
      {allowAttachments && (
        <ComposerResourcePills uploads={uploads} className="px-3.5 pt-2.5" />
      )}
      <CommentEditor
        value={draft}
        onChange={setDraft}
        members={members}
        mentions={replyMentions}
        onSubmit={() => void submit()}
        onEscape={() => {
          if (!draft.trim()) close();
        }}
        placeholder={placeholderText}
        // Opened by a tap on "Reply": the field is what that tap asked for.
        autoFocus="requested"
        // A public thread is read without a session: no image in its text.
        uploadScope={threadIsPublic ? null : inlineImageScope(projectId)}
        onUploadingChange={setImagesUploading}
        includeNumo
        className="rounded-none border-0 bg-transparent px-3.5 py-2.5 focus-within:border-0 focus-within:ring-0"
      />
      <div className="flex items-center justify-end gap-2 px-2.5 pb-2.5">
        {threadIsPublic && (
          <span className="mr-auto inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <HugeiconsIcon icon={GlobeIcon} className="size-3.5" />
            {t("replyGoesPublic")}
          </span>
        )}
        {destinationHint && !threadIsPublic && (
          <span className="mr-auto min-w-0 truncate text-xs text-muted-foreground">
            {destinationHint}
          </span>
        )}
        {allowAttachments && (
          <AttachButton onFiles={uploads.addFiles} disabled={posting} />
        )}
        {/* Dictation sits with the attachments: what goes into the text. */}
        <DictateButton
          context="comment"
          onTranscription={(text) =>
            setDraft((d) => (d.trim() ? `${d.trimEnd()} ${text}` : text))
          }
          disabled={posting}
        />
        <Button variant="ghost" size="sm" className="rounded-full" onClick={close}>
          {tCommon("cancel")}
        </Button>
        <SendShortcutTooltip label={t("reply")}>
          <Button
            size="sm"
            className="rounded-full px-4"
            disabled={posting || !canPost}
            onClick={() => void submit()}
          >
            {posting && <Spinner />}
            {t("reply")}
          </Button>
        </SendShortcutTooltip>
      </div>
    </div>
  );
}

/** A comment thread as an isolated card: root comment, divider-separated
    replies (flat, Linear-style), and the reply affordance. */
function CommentCard({
  item,
  ctx,
  currentUserId,
  projectId,
  mentions,
  header,
  allowAttachments = true,
  liveTable = "comments",
  onReply,
  onEditComment,
  onDeleteComment,
  onDeleteAttachment,
  onRenameAttachment,
}: {
  item: CommentItem;
  ctx: EventContext;
  currentUserId: string | null;
  projectId: string;
  mentions: DocumentEditorMentions;
  /** The headband, when the surface has one (see `commentHeader`). */
  header?: React.ReactNode;
  allowAttachments?: boolean;
  liveTable?: CommentLiveTable;
  onReply: (
    parentId: string,
    body: string,
    mentionedUserIds: string[],
    attachments: ResourceInput[]
  ) => Promise<void>;
  onEditComment: (commentId: string, body: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onDeleteAttachment: (attachmentId: string) => Promise<void>;
  onRenameAttachment?: (attachmentId: string, fileName: string) => Promise<void>;
}) {
  // Visibility is read on the ROOT: it is this from which any response inherits.
  const threadIsPublic = item.comment.visibility === "public";
  const permissions = useContext(CommentPermissionsContext);
  const t = useTranslations("Timeline");
  const queryClient = useQueryClient();
  // A thread mirrored from a pull request answers ON THE FORGE (MIN-802), so
  // the PR keeps the conversation and the webhook brings the answer back.
  const forgeThread = useForgeThread(item.comment);
  const issueId = "issue_id" in item.comment && typeof item.comment.issue_id === "string"
    ? item.comment.issue_id : null;
  const forgeName = forgeThread.provider === "gitlab" ? "GitLab" : "GitHub";
  const replyOnForge = forgeThread.prId && issueId
    ? async (parentId: string, body: string) => {
        await postForgeReplyApi(issueId, parentId, body);
        await queryClient.invalidateQueries({ queryKey: commentsKey(issueId) });
      }
    : null;
  // A reply in a public thread is a team reply on the public board.
  const canReply = threadIsPublic ? permissions.canModerate : permissions.canComment;
  return (
    <li
      data-comment-shade
      className={cn(
        // The comment field's gray: what was written sits on the surface it
        // was written in.
        "flex flex-col rounded-lg border bg-control",
        // A public thread can be seen at a glance in a list that mixes it
        // two kinds: this is what distinguishes a team note from one
        // conversation that people read on the board.
        threadIsPublic ? "border-primary/30" : "border-transparent"
      )}
    >
      {header ? (
        <div className="border-b border-border/60 px-3.5 py-2">{header}</div>
      ) : null}
      <div className="px-3.5 py-3">
        <CommentBlock
          comment={item.comment}
          ctx={ctx}
          mentions={mentions}
          currentUserId={currentUserId}
          onEdit={onEditComment}
          onDelete={onDeleteComment}
          onDeleteAttachment={onDeleteAttachment}
          onRenameAttachment={onRenameAttachment}
          deletesReplies={item.replies.length > 0}
          liveTable={liveTable}
          forgeThread={forgeThread}
        />
      </div>
      {item.replies.map((reply) => (
        <div key={reply.id} className="border-t border-border/60 px-3.5 py-3">
          <CommentBlock
            comment={reply}
            ctx={ctx}
            mentions={mentions}
            currentUserId={currentUserId}
            onEdit={onEditComment}
            onDelete={onDeleteComment}
            onDeleteAttachment={onDeleteAttachment}
            onRenameAttachment={onRenameAttachment}
            deletesReplies={false}
            liveTable={liveTable}
            isReply
          />
        </div>
      ))}
      {!item.comment.delivery && canReply && <div className="border-t border-border/60">
        <ReplyComposer
          members={ctx.members}
          mentions={mentions}
          currentUserId={currentUserId}
          projectId={projectId}
          rootId={item.comment.id}
          threadIsPublic={threadIsPublic}
          allowAttachments={allowAttachments && !replyOnForge}
          placeholder={replyOnForge ? t("replyOnForgePlaceholder", { forge: forgeName }) : undefined}
          destinationHint={replyOnForge ? t("replyGoesToForge", { forge: forgeName }) : undefined}
          actions={forgeThread.isCode ? <ForgeThreadResolveButton thread={forgeThread} /> : undefined}
          onReply={replyOnForge ?? onReply}
        />
      </div>}
    </li>
  );
}

/** A run of events between two comments — collapsed behind "N events" so
    the surrounding comments stand out. */
function EventsGroup({
  items,
  ctx,
  entity = "issue",
}: {
  items: EventItem[];
  ctx: EventContext;
  entity?: ActivityEntity;
}) {
  const t = useTranslations("Timeline");
  const [open, setOpen] = useState(false);
  return (
    <li className="flex flex-col">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 text-left outline-none"
      >
        <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
          <HugeiconsIcon icon={ArrowRight01Icon} className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </span>
        <span className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          {t("eventsCount", { count: items.length })}
        </span>
      </button>
      {open && (
        <ol className="mt-3 flex flex-col gap-3">
          {items.map((it) => (
            <EventRow key={`e-${it.event.id}`} item={it} ctx={ctx} entity={entity} />
          ))}
        </ol>
      )}
    </li>
  );
}

/** Groups consecutive events (delimited by comments) so comments stay isolated;
    a run of 3+ events collapses into a "N events" accordion. */
function groupRows(
  items: ActivityItem[]
): ({ type: "comment"; item: CommentItem } | { type: "events"; items: EventItem[] })[] {
  const rows: ({ type: "comment"; item: CommentItem } | { type: "events"; items: EventItem[] })[] = [];
  let buffer: EventItem[] = [];
  const flush = () => {
    if (buffer.length) {
      rows.push({ type: "events", items: buffer });
      buffer = [];
    }
  };
  for (const it of items) {
    if (it.kind === "comment") {
      flush();
      rows.push({ type: "comment", item: it });
    } else {
      buffer.push(it);
    }
  }
  flush();
  return rows;
}

/** Minimalist activity feed, always visible; only long runs of events collapse. */
// Memoized (MIN-875): the detail panels re-render for each query they read.
export const IssueActivity = memo(function IssueActivity({
  items,
  readState,
  onRetryRead,
  ctx,
  currentUserId,
  projectId,
  entity = "issue",
  commentHeader,
  allowAttachments = true,
  onReply,
  onEditComment,
  onDeleteComment,
  onDeleteAttachment,
  onRenameAttachment,
  canComment = true,
  canModerate = true,
}: {
  items: ActivityItem[];
  readState?: import("@/lib/timeline-read-state").TimelineReadState;
  onRetryRead?: () => void;
  ctx: EventContext;
  /**
   * A strip clean to the surface, at the head of the card of a wire (MIN-282).
   *
   * The thread of a page puts there what no other surface has: the quoted extract, the
   * makes the commented block disappear, and the button that resolves. Give back
   * `null` adds nothing — a ticket has no banner.
   */
  commentHeader?: (comment: ThreadMessage) => React.ReactNode;
  /** As in `ReplyComposer`, pages have no attachment target. */
  allowAttachments?: boolean;
  currentUserId: string | null;
  projectId: string;
  /** Renders objective activity (event describer + status set) when "objective". */
  entity?: ActivityEntity;
  onReply: (
    parentId: string,
    body: string,
    mentionedUserIds: string[],
    attachments: ResourceInput[]
  ) => Promise<void>;
  onEditComment: (commentId: string, body: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onDeleteAttachment: (attachmentId: string) => Promise<void>;
  /** Rename a comment's attachment (MIN-742); absent, attachments keep their name. */
  onRenameAttachment?: (attachmentId: string, fileName: string) => Promise<void>;
  /** The viewer may comment here (project role, MIN-693). */
  canComment?: boolean;
  /** The viewer has project write access: public replies and moderation. */
  canModerate?: boolean;
}) {
  const t = useTranslations("Timeline");
  const mentions = useDescriptionMentions(projectId, ctx.members);
  const permissions = useMemo(
    () => ({ canComment, canModerate }),
    [canComment, canModerate]
  );
  // Memoized: grouping walks the whole feed on every render, and an issue
  // with hundreds of comments re-renders on each timeline patch or poll.
  // A long feed used to regroup per render; the array identity only changes
  // with the items themselves.
  // A person's run of saves to one text field reads as one entry.
  const rows = useMemo(() => groupRows(collapseTextEdits(items)), [items]);
  const commentsOnly = !!useShare();

  return (
    <CommentPermissionsContext.Provider value={permissions}>
    <ActivityProject.Provider value={projectId}>
    <div className="flex flex-col">
      {/* A share guest reads comments only, under a panel already titled so. */}
      {!commentsOnly && <span className="py-1 text-sm font-medium">{t("activity")}</span>}

      <QueryReadBoundary phase={readState?.phase ?? "fresh"} keepContentWhileRefreshing className={readState && readState.phase !== "fresh" && readState.phase !== "refreshing" ? "min-h-24" : undefined} fallback={
        readState?.phase === "error" || readState?.phase === "paused" ? (
          <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground" role="alert">
            <span>{t(readState.phase === "error" ? "readError" : "readPaused")}</span>
            {onRetryRead && <Button size="sm" variant="ghost" onClick={onRetryRead}>{t("readRetry")}</Button>}
          </div>
        ) : <div className="mt-2 flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      }>
      {rows.length === 0 ? (
        (!readState || readState.phase === "fresh" || readState.phase === "refreshing") &&
        <p className="mt-2 text-xs text-muted-foreground">{t("noActivity")}</p>
      ) : (
        <ol data-comment-thread className="mt-2 flex flex-col gap-3">
          {rows.map((row, i) => {
            if (row.type === "comment") {
              return (
                <CommentCard
                  key={`c-${row.item.comment.id}`}
                  item={row.item}
                  ctx={ctx}
                  currentUserId={currentUserId}
                  projectId={projectId}
                  mentions={mentions}
                  header={commentHeader?.(row.item.comment)}
                  allowAttachments={allowAttachments}
                  liveTable={entity === "page" ? "page_comments" : "comments"}
                  onReply={onReply}
                  onEditComment={onEditComment}
                  onDeleteComment={onDeleteComment}
                  onDeleteAttachment={onDeleteAttachment}
                  onRenameAttachment={onRenameAttachment}
                />
              );
            }
            if (row.items.length > 2) {
              return (
                <EventsGroup key={`g-${i}`} items={row.items} ctx={ctx} entity={entity} />
              );
            }
            return row.items.map((it) => (
              <EventRow key={`e-${it.event.id}`} item={it} ctx={ctx} entity={entity} />
            ));
          })}
        </ol>
      )}
      </QueryReadBoundary>
    </div>
    </ActivityProject.Provider>
    </CommentPermissionsContext.Provider>
  );
});

/** Fixed comment composer (panel footer). */
/** Height of the fade at the comment field's scrolled edges, as in Numo's composer. */
const COMMENT_TEXT_FADE_PX = 20;

export const CommentComposer = memo(function CommentComposer({
  members,
  projectId,
  onSubmit,
  publicOption,
  allowAttachments = true,
  placeholder,
  submitLabel,
  autoFocus = false,
  commentTarget = null,
}: {
  members: Member[];
  projectId: string;
  /** Cf. `ReplyComposer`: false on a page, where a file has no line
      where to hang on (MIN-282). */
  allowAttachments?: boolean;
  /** The wording of the empty field, when “Write a comment…” does not say this
      that we are doing (commenting on a PASSAGE, for example). */
  placeholder?: string;
  /** The submit button wording, same reason. */
  submitLabel?: string;
  autoFocus?: boolean;
  /** The item this field comments on, for ⇧C (`commentTarget()` in
      lib/comment-focus): the shortcut focuses it and reveals the thread's
      latest message. */
  commentTarget?: string | null;
  onSubmit: (
    body: string,
    mentionedUserIds: string[],
    attachments: ResourceInput[],
    visibility: CommentVisibility
  ) => Promise<void>;
  /**
   * The feedback thread can be addressed to two audiences (MIN-196): we offer
   * then the seesaw. Absent elsewhere — a ticket or objective has no
   * public page, and a toggle that only has one position is a lie.
   *
   * `disabledReason` (unpublished board) keeps the toggle VISIBLE but off,
   * with its reason: making it disappear would suggest that the returns
   * do not respond to each other, while a setting two screens away from here is missing.
   */
  publicOption?: { disabledReason?: string };
}) {
  const t = useTranslations("Timeline");
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  // Enter in the editor bypasses the disabled button: block a second post
  // while one is in flight (state updates land a render later).
  const postingRef = useRef(false);
  const [visibility, setVisibility] = useState<CommentVisibility>("internal");
  const uploads = useAttachmentUploads(() => `projects/${projectId}`);
  // The comment cites the attachments added to it (MIN-742).
  const mentions = useResourceMentions(
    useDescriptionMentions(projectId, members),
    landedResources(uploads.pending),
  );
  const drop = useFileDrop(uploads.addFiles);
  const [imagesUploading, setImagesUploading] = useState(false);
  const isPublic = visibility === "public";
  const rootRef = useRef<HTMLDivElement>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  useCommentComposerFocus(commentTarget, () => {
    setFocusSignal((n) => n + 1);
    revealLatestComment(rootRef.current);
  });

  const canPost = (draft.trim() || uploads.inputs.length > 0) && !uploads.uploading &&
    !imagesUploading;
  const gridRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  // A long comment scrolls inside the field, its hidden lines fading at the
  // edge they are behind: the same scroller as Numo's composer.
  const { ref: textScrollRef, scrollProps: textScrollProps } = useScrollFade<HTMLDivElement>(
    "y",
    `${COMMENT_TEXT_FADE_PX}px`,
  );
  const setTextRef = useCallback(
    (el: HTMLDivElement | null) => {
      textRef.current = el;
      textScrollRef(el);
    },
    [textScrollRef],
  );
  // The line being typed must not sit under the bottom fade: once the field
  // has grown for this frame, bring the caret clear of it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (textRef.current) revealCaretClearOfFade(textRef.current, COMMENT_TEXT_FADE_PX);
    });
    return () => cancelAnimationFrame(frame);
  }, [draft]);
  const leadRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const expanded = useComposerFold({
    gridRef,
    textRef,
    controlRefs: [leadRef, trailRef],
    value: draft,
    // Pending attachments sit above the text: a card, not a pill.
    forceExpanded: allowAttachments && uploads.pending.length > 0,
  });

  const submit = async () => {
    if (!canPost || postingRef.current) return;
    postingRef.current = true;
    setPosting(true);
    try {
      await onSubmit(
        draft.trim(),
        // A public comment does not carry any mention: it is addressed to those who have
        // write the return, not to a colleague.
        isPublic ? [] : extractMentions(draft, members),
        uploads.inputs,
        visibility
      );
      setDraft("");
      uploads.clear();
      // Return to “internal” after each sending. The two possible errors
      // are not equal: a team note written internally by mistake is not
      // costs nothing and can be repaired, a word published inadvertently has already been read.
      setVisibility("internal");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      postingRef.current = false;
      setPosting(false);
    }
  };

  return (
    <div
      ref={rootRef}
      data-composer-layout={expanded ? "expanded" : "compact"}
      className={cn(
        // Numo's silhouette: a pill on one line, a card once the text needs
        // its own row (lib/use-composer-fold).
        "relative w-full bg-control transition-colors",
        expanded ? "rounded-[1.625rem]" : "rounded-full",
        allowAttachments && drop.dragging && "ring-2 ring-primary/20",
        // The composer CHANGES AIR when what we write goes onto the board.
        // A discreet pellet is missed; the surface tint, no — and it is
        // the only thing someone is looking at while typing.
        isPublic && "bg-primary/[0.06]"
      )}
      onClick={focusFieldIn}
      // The first tap on Send, Dictate or Attach is the button's (MIN-959).
      onMouseDown={keepFieldFocusOnPress}
      onPaste={allowAttachments ? pasteFileHandler(uploads.addFiles) : undefined}
      {...(allowAttachments ? drop.handlers : {})}
    >
      <DropOverlay show={allowAttachments && drop.dragging} />
      {/* Attachments are context — they sit ABOVE the text being written. */}
      {allowAttachments && (
        <ComposerResourcePills uploads={uploads} className="px-3.5 pt-2.5" />
      )}
      <div
        ref={gridRef}
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)_auto] items-end",
          expanded
            ? "[grid-template-areas:'text_text_text'_'lead_._trail']"
            : "items-center [grid-template-areas:'lead_text_trail']"
        )}
      >
        <div
          ref={setTextRef}
          {...textScrollProps}
          className={cn(
            "relative max-h-48 min-w-0 self-stretch overflow-y-auto [grid-area:text]",
            expanded
              ? "px-4 pt-3 pb-1"
              : cn(
                  // One pixel below the row's centre on a desktop, as in
                  // Numo's composer: the font's ascent is taller than its
                  // descent, and an exactly centred line reads high. A touch
                  // screen's 16px text already sits low: even paddings there.
                  "flex flex-col justify-center-safe pt-[9px] pb-[7px] pointer-coarse:py-2",
                  publicOption ? "pl-1.5" : "pl-4"
                )
          )}
        >
          <CommentEditor
            value={draft}
            onChange={setDraft}
            members={members}
            mentions={mentions}
            onSubmit={() => void submit()}
            placeholder={
              placeholder ??
              (isPublic ? t("publicCommentPlaceholder") : t("commentPlaceholder"))
            }
            autoFocus={autoFocus}
            focusSignal={focusSignal}
            // A feedback thread can post to the public board, read without a
            // session: its images stay attachments.
            uploadScope={publicOption ? null : inlineImageScope(projectId)}
            onUploadingChange={setImagesUploading}
            includeNumo
            // The cell around it scrolls, so the fade spans its paddings.
            className="max-h-none overflow-visible rounded-none border-0 bg-transparent p-0 focus-within:border-0 focus-within:ring-0"
            // In the row the line box itself is centred: the one-row minimum
            // height is taller than the line and left it pinned to its top.
            contentClassName={expanded ? undefined : "min-h-0"}
          />
        </div>
        {publicOption && (
          <div
            ref={leadRef}
            className={cn("flex items-center [grid-area:lead]", expanded ? "pb-2.5 pl-2.5 pt-1" : "py-2.5 pl-2.5")}
          >
            <VisibilityToggle
              visibility={visibility}
              onChange={setVisibility}
              disabledReason={publicOption.disabledReason}
              disabled={posting}
            />
          </div>
        )}
        {/* Dictate sits where the Comment button lives while the composer is
            empty, and slides to its left once there is text to post. */}
        <div
          ref={trailRef}
          className={cn(
            "flex items-center justify-end gap-1.5 [grid-area:trail]",
            // Same side paddings in both layouts: folding back weighs the
            // controls as they are now against the room the text wrapped in.
            "pl-1 pr-2.5",
            expanded ? "pb-2.5 pt-1" : "py-2.5"
          )}
        >
          {allowAttachments && (
            <AttachButton onFiles={uploads.addFiles} disabled={posting} />
          )}
          <DictateButton
            context="comment"
            onTranscription={(text) =>
              setDraft((d) => (d.trim() ? `${d.trimEnd()} ${text}` : text))
            }
            disabled={posting}
          />
          {/* Numo's round send button: a text button left a phone's
              single row too little room for the text. */}
          {(canPost || posting) && (
            <SendButtonWithCost
              cost={null}
              isLoading={posting}
              disabled={posting || !canPost}
              onClick={() => void submit()}
              ariaLabel={submitLabel ?? t("comment")}
              tooltipLabel={
                <span className="inline-flex items-center gap-1.5">
                  {submitLabel ?? t("comment")}
                  <SendShortcutKeys />
                </span>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
});

/**
 * Who we write to: the team, or the board (MIN-196).
 *
 * One toggle button, not two tabs — there are only two positions,
 * and the one that counts is the one we LEAVE. When turned off, it says “Internal” to
 * gray of everything else on the screen; lit, it carries the globe and the color
 * branded, exactly the same as the thread's public comments badge
 * just above: the button and its result look similar.
 */
function VisibilityToggle({
  visibility,
  onChange,
  disabledReason,
  disabled,
}: {
  visibility: CommentVisibility;
  onChange: (next: CommentVisibility) => void;
  /** Unpublished board: the gesture has nowhere to end, we say why. */
  disabledReason?: string;
  disabled?: boolean;
}) {
  const t = useTranslations("Timeline");
  const isPublic = visibility === "public";
  const locked = !!disabledReason;
  const button = (
    <button
      type="button"
      disabled={disabled || locked}
      aria-pressed={isPublic}
      onClick={() => onChange(isPublic ? "internal" : "public")}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        isPublic
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-transparent text-muted-foreground hover:bg-control hover:text-foreground",
        (disabled || locked) && "cursor-not-allowed opacity-50"
      )}
    >
      {isPublic ? <HugeiconsIcon icon={GlobeIcon} className="size-3.5" /> : <HugeiconsIcon icon={LockIcon} className="size-3.5" />}
      {isPublic ? t("visibilityPublic") : t("visibilityInternal")}
    </button>
  );
  return (
    <Tooltip>
      {/* `span` carrier: a disabled button does not emit the events of
          hover that the tooltip needs — and it’s precisely disabled
          that she has the most to say. */}
      <TooltipTrigger asChild>
        <span className="flex">{button}</span>
      </TooltipTrigger>
      <TooltipContent side="top">
        {disabledReason ?? (isPublic ? t("visibilityPublicHint") : t("visibilityInternalHint"))}
      </TooltipContent>
    </Tooltip>
  );
}
