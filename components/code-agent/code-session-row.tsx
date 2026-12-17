"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { ProjectOrb } from "@/components/project-orb";
import { MetaList } from "@/components/ui/meta-list";
import { TruncatedText } from "@/components/ui/truncated-text";
import { UserAvatar } from "@/components/user-avatar";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import type { Project } from "@/lib/types";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";

/**
 * A conversation in a list of code agent sessions (MIN-1132). An issue's list
 * mixes members, so a row shows whose agent it is; the assistant's holds only
 * the viewer's own across projects, so it shows the `project` instead.
 */
export function CodeSessionRow({ session, project, onOpen }: {
  session: CodeSession;
  project?: Project | null;
  onOpen: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const timeAgo = useTimeAgo();
  const now = useLiveNow();
  const status = shownCodeStatus(session, now.getTime());
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full min-w-0 items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-foreground/5"
    >
      {project
        ? <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="mt-0.5 size-6 shrink-0" />
        : <UserAvatar seed={session.owner.avatarSeed} alt="" className="mt-0.5 size-6" />}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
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
        <MetaList
          className="text-xs text-muted-foreground"
          items={[
            project ? project.name : session.owner.name,
            cli,
            session.model ?? t("modelDefault"),
            session.effort ? codeEffortLabel(session.effort, tAgent) : null,
            session.pullRequestId ? (
              <span className="inline-flex items-baseline gap-1">
                <HugeiconsIcon icon={GitPullRequestIcon} className="size-3 shrink-0 self-center" aria-hidden />
                {t("pullRequest")}
              </span>
            ) : null,
          ]}
        />
      </span>
    </button>
  );
}
