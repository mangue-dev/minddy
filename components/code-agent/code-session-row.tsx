"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { CircleDashedIcon, PinIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { MentionHover } from "@/components/mention-hover";
import { ProjectOrb } from "@/components/project-orb";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { TruncatedText } from "@/components/ui/truncated-text";
import { UserAvatar } from "@/components/user-avatar";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import { watchesPullRequest, type CodeSession } from "@/lib/code-agent/sessions";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { SIDEBAR_ROW_HOVER_CLASS, SIDEBAR_ROW_SELECTED_CLASS } from "@/lib/sidebar-control-styles";
import type { Project } from "@/lib/types";
import { useLiveNow } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";
import { CodeUnreadDot } from "./code-activity-signal";

/**
 * A conversation in a list of code agent sessions (MIN-1132), on one line: its
 * project, its title, and at the end its pull requests and what it expects of
 * the reader. The title shimmers while the agent works; an orange dot marks an
 * agent that waits for an answer, a blue one an ending nobody saw. The CLI, the
 * model and the date are the conversation's to say, once opened.
 *
 * On a pull request's page (`pullRequestId`), it says under the title whether it
 * watches that one (MIN-1318), and leaves out its pull requests' state.
 *
 * An issue's list and a pull request's mix members: a row leads with its owner's avatar, whose
 * card names them. Every other list holds only the viewer's own across
 * projects, so it leads with the `project`'s icon instead, or with the one
 * that stands for none (MIN-1308).
 */
export function CodeSessionRow({ session, project, pullRequestId, active = false, href, onOpen }: {
  session: CodeSession;
  project?: Project | null;
  /** The pull request whose page lists it. */
  pullRequestId?: string;
  /** The conversation on screen. */
  active?: boolean;
  /** The conversation's address, in the Agents page's sidebar (MIN-1234), for its right-click menu. */
  href?: string;
  onOpen: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const tMachines = useTranslations("CodeMachines");
  const now = useLiveNow();
  const status = shownCodeStatus(session, now.getTime());
  const title = session.title ?? CODE_AGENT_CLI_LABELS[session.cli];
  const working = status === "running";
  const waiting = status === "waiting_input";
  const count = session.pullRequests.length;
  // The one it leads with: an open one before the merged and closed ones.
  const pullRequestState = pullRequestId ? undefined : session.pullRequests[0]?.state;
  return (
    <div
      role="button"
      tabIndex={0}
      data-sidebar-filter-result
      data-navigation-href={href}
      data-code-session={session.id}
      onClick={(event) => {
        // The owner's card renders in a portal: a click in it is not a click on the row.
        if (event.currentTarget.contains(event.target as Node)) onOpen();
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        onOpen();
      }}
      aria-current={active ? "true" : undefined}
      className={cn("flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left outline-hidden transition-colors touch:min-h-11",
        href
          ? active ? SIDEBAR_ROW_SELECTED_CLASS : SIDEBAR_ROW_HOVER_CLASS
          : cn("hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring", active && "bg-foreground/5"))}
    >
      {project ? (
        <AppTooltip label={project.name}>
          <span className="flex shrink-0">
            <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-5" />
            <span className="sr-only">{project.name}</span>
          </span>
        </AppTooltip>
      ) : session.projectId === null ? (
        <AppTooltip label={tMachines("noProject")}>
          <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
            <HugeiconsIcon icon={CircleDashedIcon} aria-hidden className="size-4" />
            <span className="sr-only">{tMachines("noProject")}</span>
          </span>
        </AppTooltip>
      ) : (
        <MentionHover type="member" id={session.owner.id} project={session.projectId}>
          <span className="shrink-0">
            <UserAvatar seed={session.owner.avatarSeed} alt={session.owner.name} className="size-5" />
          </span>
        </MentionHover>
      )}
      {/* In the assistant's list alone: the sidebar says it in the group's heading. */}
      {session.pinnedAt && (project || session.projectId === null) && !href ? (
        <span className="-mr-1 shrink-0 text-muted-foreground">
          <HugeiconsIcon icon={PinIcon} aria-hidden className="size-3" />
          <span className="sr-only">{tAssistant("pinnedConversations")}</span>
        </span>
      ) : null}
      <span className="min-w-0 flex-1 text-sm font-medium">
        {/* As wide as its text, so the band crosses the title and not the row. */}
        <TruncatedText text={title} className={cn("w-fit max-w-full truncate", working && "text-shimmer")} />
        {working ? <span className="sr-only">{t("statusWorking")}</span> : null}
        {pullRequestId && watchesPullRequest(session, pullRequestId) ? (
          <span className="block truncate text-xs font-normal text-muted-foreground">{t("watchesPullRequest")}</span>
        ) : null}
      </span>
      {pullRequestState ? (
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
          <AppIcon icon={PR_STATE_ICONS[pullRequestState]} aria-hidden
            className={cn("size-3.5", PR_STATE_STYLES[pullRequestState], "bg-transparent dark:bg-transparent")} />
          {count > 1 ? <span aria-hidden>{count}</span> : null}
          <span className="sr-only">{t("pullRequests", { count })}</span>
        </span>
      ) : null}
      {waiting || (session.unread && !working) ? <CodeUnreadDot question={waiting} /> : null}
    </div>
  );
}
