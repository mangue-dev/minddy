"use client";

import { useTranslations } from "next-intl";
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
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import type { Project } from "@/lib/types";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";
import { CodePullRequestRef } from "./code-pull-request-ref";

/**
 * A conversation in a list of code agent sessions (MIN-1132): its title and
 * state, the CLI with its logo, then the model by its full name and the
 * reasoning. An issue's list mixes members: a row leads with its owner's
 * avatar, whose card names them. The assistant's holds only the viewer's own
 * across projects, so it leads with the `project`'s orb instead.
 */
export function CodeSessionRow({ session, project, active = false, onOpen }: {
  session: CodeSession;
  project?: Project | null;
  /** The conversation on screen. */
  active?: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const timeAgo = useTimeAgo();
  const now = useLiveNow();
  const capabilities = useCodeCapabilities(session.cli, null);
  const status = shownCodeStatus(session, now.getTime());
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  const model = codeModelFullName(capabilities, session.model) ?? t("modelDefault");
  return (
    <div
      role="button"
      tabIndex={0}
      data-sidebar-filter-result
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
      className={cn("flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-left outline-hidden",
        "transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring",
        active && "bg-foreground/5")}
    >
      {project ? (
        <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="mt-0.5 size-6 shrink-0" />
      ) : (
        <MentionHover type="member" id={session.owner.id} project={session.projectId}>
          <span className="mt-0.5 shrink-0">
            <UserAvatar seed={session.owner.avatarSeed} alt={session.owner.name} className="size-6" />
          </span>
        </MentionHover>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-baseline gap-3">
          <TruncatedText text={session.title ?? cli} className="min-w-0 flex-1 truncate text-sm font-medium" />
          <span
            className={cn("shrink-0 text-xs text-muted-foreground",
              status === "waiting_input" && "text-warning-strong", status === "error" && "text-destructive")}
          >
            {status === "running" ? <span className="text-shimmer">{t("statusWorking")}</span>
              : status === "waiting_input" ? t("statusWaiting")
              : status === "error" ? t("statusFailed")
              : timeAgo(session.updatedAt)}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <McpAgentLogo agent={session.cli} size={12} />
          <MetaList
            className="min-w-0"
            items={[cli, session.pullRequestId ? <CodePullRequestRef reference={session.pullRequestRef} /> : null]}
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
