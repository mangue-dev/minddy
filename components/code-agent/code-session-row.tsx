"use client";

import { useLocale, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { CircleDashedIcon, PinIcon } from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { MentionHover } from "@/components/mention-hover";
import { ProjectOrb } from "@/components/project-orb";
import { MetaList } from "@/components/ui/meta-list";
import { TruncatedText } from "@/components/ui/truncated-text";
import { UserAvatar } from "@/components/user-avatar";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { codeModelFullName } from "@/lib/code-agent/model-options";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { useCodeCapabilities } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineCapabilities } from "@/lib/code-agent/use-code-machines";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { SIDEBAR_ROW_HOVER_CLASS, SIDEBAR_ROW_SELECTED_CLASS } from "@/lib/sidebar-control-styles";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import type { Project } from "@/lib/types";
import { compactAge } from "@/lib/compact-age";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";
import { CodeUnreadDot } from "./code-activity-signal";
import { CodeOtherPullRequestsCount } from "./code-other-pull-requests";
import { CodePullRequestRef } from "./code-pull-request-ref";

/**
 * A conversation in a list of code agent sessions (MIN-1132): its title and
 * state, the CLI with its logo, then the model by its full name and the
 * reasoning. An issue's list mixes members: a row leads with its owner's
 * avatar, whose card names them. The assistant's holds only the viewer's own
 * across projects, so it leads with the `project`'s orb instead, or with the
 * icon that stands for none (MIN-1308).
 *
 * With its `href`, it is a row of the Agents page's sidebar (MIN-1234): its
 * title runs over two lines, its state is said in a word under the group that
 * explains it, and it names its pull request, with how many more it has, or
 * its issue by reference alone.
 */
export function CodeSessionRow({ session, project, active = false, href, onOpen }: {
  session: CodeSession;
  project?: Project | null;
  /** The conversation on screen. */
  active?: boolean;
  /** The conversation's address, for the sidebar's right-click menu. */
  href?: string;
  onOpen: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const tAssistant = useTranslations("Assistant");
  const tMachines = useTranslations("CodeMachines");
  const locale = useLocale();
  const timeAgo = useTimeAgo();
  const now = useLiveNow();
  const ownCapabilities = useCodeCapabilities(session.cli, null);
  const deviceCapabilities = useCodeMachineCapabilities(session.deviceId, session.cli, ownCapabilities === null);
  const status = shownCodeStatus(session, now.getTime());
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  // A question says so in words: the dot marks an ending nobody saw.
  const unread = session.unread && status !== "running" && status !== "waiting_input";
  const otherPullRequests = session.pullRequests.filter(({ id }) => id !== session.pullRequestId).length;
  const model = codeModelFullName(ownCapabilities ?? deviceCapabilities, session.model);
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
      className={cn("flex w-full min-w-0 items-start gap-3 rounded-lg text-left outline-hidden transition-colors",
        href
          ? cn("px-2.5 py-2.5", active ? SIDEBAR_ROW_SELECTED_CLASS : SIDEBAR_ROW_HOVER_CLASS)
          : cn("cursor-pointer px-3 py-2.5 hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring",
            active && "bg-foreground/5"))}
    >
      {project ? (
        <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="mt-0.5 size-6 shrink-0" />
      ) : session.projectId === null ? (
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center text-muted-foreground">
          <HugeiconsIcon icon={CircleDashedIcon} aria-hidden className="size-5" />
          <span className="sr-only">{tMachines("noProject")}</span>
        </span>
      ) : (
        <MentionHover type="member" id={session.owner.id} project={session.projectId}>
          <span className="mt-0.5 shrink-0">
            <UserAvatar seed={session.owner.avatarSeed} alt={session.owner.name} className="size-6" />
          </span>
        </MentionHover>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-baseline gap-3">
          {/* In the assistant's list alone: the sidebar says it in the group's heading. */}
          {session.pinnedAt && (project || session.projectId === null) && !href ? (
            <span className="-mr-1.5 shrink-0 self-center text-muted-foreground">
              <HugeiconsIcon icon={PinIcon} aria-hidden className="size-3" />
              <span className="sr-only">{tAssistant("pinnedConversations")}</span>
            </span>
          ) : null}
          <TruncatedText text={session.title ?? cli} className={cn("min-w-0 flex-1 text-sm font-medium", href ? "line-clamp-2" : "truncate")} />
          {unread ? <CodeUnreadDot className="self-center" /> : null}
          <span
            className={cn("shrink-0 text-xs text-muted-foreground",
              status === "waiting_input" && "text-warning-strong", status === "error" && "text-destructive")}
          >
            {status === "running" ? <span className="text-shimmer">{t("statusWorking")}</span>
              : status === "waiting_input" ? (href ? t("statusWaitingShort") : t("statusWaiting"))
              : status === "error" ? t("statusFailed")
              : href ? (
                <>
                  <span aria-hidden>{compactAge(now.getTime() - Date.parse(session.updatedAt), locale)}</span>
                  <span className="sr-only">{timeAgo(session.updatedAt)}</span>
                </>
              ) : timeAgo(session.updatedAt)}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <McpAgentLogo agent={session.cli} size={12} />
          <MetaList
            className="min-w-0"
            items={[cli, session.pullRequestId && (!href || session.pullRequestRef) ? (
              <>
                {href ? session.pullRequestRef : <CodePullRequestRef reference={session.pullRequestRef} />}
                <CodeOtherPullRequestsCount count={otherPullRequests} />
              </>
            ) : href ? session.issueRef : null]}
          />
        </span>
        <MetaList
          className="min-w-0 text-xs text-muted-foreground"
          items={[model, session.effort ? codeEffortLabel(session.effort, tAgent) : null]}
        />
      </span>
    </div>
  );
}
