"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, File02Icon } from "@hugeicons/core-free-icons";
import Link from "@/components/app-link";
import { NumoIcon } from "@/components/numo-icon";
import { Button } from "@/components/ui/button";
import { projectPath } from "@/lib/app-urls";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useNumoAvailable } from "@/lib/use-ai-availability";
import { useAuth } from "@/lib/auth-context";
import { displayName } from "@/lib/display-name";
import {
  shouldWelcome,
  WELCOMED_PROJECTS_META_KEY,
  withWelcomedProject,
} from "@/lib/project-welcome";
import { useMembersQuery } from "@/lib/use-members-query";
import type { Project } from "@/lib/types";

/**
 * The welcome a person gets in a project they just joined (MIN-1105): who
 * invited them, what their role lets them do, and two ways in. Closing it is
 * remembered on the account, so it never comes back for this project.
 */
export function ProjectWelcomeCard({ project }: { project: Pick<Project, "id" | "key" | "name"> }) {
  const t = useTranslations("Projects");
  const { user, updateUserMetadata } = useAuth();
  const { open: openAssistant } = useAssistantPanelActions();
  const numoAvailable = useNumoAvailable();
  const { members, joined, isOwner, myRole, canComment, loading } = useMembersQuery(project.id, true);
  const [closed, setClosed] = useState(false);
  const meta = user?.user_metadata as Record<string, unknown> | undefined;

  if (loading || closed || !shouldWelcome({ projectId: project.id, joinedAt: joined?.at, isOwner, meta })) {
    return null;
  }

  const inviter = joined?.invitedBy && joined.invitedBy !== user?.id
    ? members.find((member) => member.user_id === joined.invitedBy)
    : undefined;
  const roleSentence = myRole === "member"
    ? t("welcomeRoleMember")
    : canComment
      ? t("welcomeRoleReaderComment")
      : t("welcomeRoleReader");

  const close = () => {
    setClosed(true);
    void updateUserMetadata({
      [WELCOMED_PROJECTS_META_KEY]: withWelcomedProject(meta, project.id),
    }).catch(() => setClosed(false));
  };

  return (
    <section
      aria-labelledby="project-welcome-title"
      className="relative mx-6 mt-4 rounded-xl border bg-card px-4 py-3 pr-12"
    >
      <h2 id="project-welcome-title" className="text-sm font-medium">
        {inviter
          ? t("welcomeTitleInvited", { project: project.name, inviter: displayName(inviter) })
          : t("welcomeTitle", { project: project.name })}
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{roleSentence}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link href={projectPath(project, "pages")}>
            <HugeiconsIcon icon={File02Icon} />
            {t("welcomePages")}
          </Link>
        </Button>
        {numoAvailable ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openAssistant({ projectId: project.id, prompt: t("welcomeNumoPrompt", { project: project.name }) })}
          >
            <NumoIcon state="idle" className="size-4" />
            {t("welcomeNumo")}
          </Button>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute right-2 top-2"
        aria-label={t("welcomeClose")}
        onClick={close}
      >
        <HugeiconsIcon icon={Cancel01Icon} />
      </Button>
    </section>
  );
}
