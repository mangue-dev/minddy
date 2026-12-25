"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CodeErrorMessage } from "@/components/code-agent/code-messages";
import { CodeSessionRow } from "@/components/code-agent/code-session-row";
import { AgentsListSkeleton } from "@/components/code-agent/agents-loading-skeleton";
import { agentSessionHref } from "@/lib/app-urls";
import {
  cappedCodeSessions, groupCodeSessions, groupCodeSessionsByDate, groupCodeSessionsByProject, NO_PROJECT_GROUP,
  splitPinnedCodeSessions,
  type CodeSessionArrangement, type CodeSessionGroupKey,
} from "@/lib/code-agent/session-groups";
import type { CodeSession } from "@/lib/code-agent/sessions";
import type { MessageKey } from "@/lib/i18n-keys";
import type { Project } from "@/lib/types";
import { SIDEBAR_SECTION_LABEL_CLASS } from "@/lib/sidebar-control-styles";
import { useLiveNow } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";

const GROUP_LABELS: Record<CodeSessionGroupKey, MessageKey<"AgentsPage">> = {
  waiting: "groupWaiting",
  running: "groupRunning",
  earlier: "groupInactive",
};

const PINNED_GROUP = "pinned";

/**
 * The conversations of the Agents page's sidebar (MIN-1234), latest first
 * under each heading: by state (those waiting for the person, those at work,
 * then the others), by date or by project. The pinned ones come before all of
 * these, whole. A long group stops at its first ones until "Show more"; a text
 * in the filter shows every match.
 */
export function AgentsSessionList({ sessions, arrangement, failed, filtered, projects, activeId, onOpen }: {
  /** The conversations the filter kept; undefined while they load. */
  sessions: readonly CodeSession[] | undefined;
  arrangement: CodeSessionArrangement;
  failed: boolean;
  /** A text narrows the list. */
  filtered: boolean;
  projects: readonly Project[];
  activeId: string | null;
  onOpen: (sessionId: string) => void;
}) {
  const t = useTranslations("AgentsPage");
  const tCode = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const tTabs = useTranslations("AppTabs");
  const tMachines = useTranslations("CodeMachines");
  const tc = useTranslations("Common");
  const now = useLiveNow();
  /** The groups shown whole, by arrangement and key. */
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  if (!sessions) {
    return failed ? <div className="p-2"><CodeErrorMessage text={tCode("listLoadFailed")} /></div> : <AgentsListSkeleton />;
  }
  if (sessions.length === 0) {
    return (
      <p className="px-3 py-6 text-center text-sm text-muted-foreground">
        {filtered ? tc("noFilterMatch") : tAssistant("noConversations")}
      </p>
    );
  }
  const { pinned, others } = splitPinnedCodeSessions(sessions);
  const arranged = arrangement === "date"
    ? groupCodeSessionsByDate(others, now.getTime()).map((group) => ({ ...group, label: tAssistant(`group.${group.key}`) }))
    : arrangement === "project"
      ? groupCodeSessionsByProject(others).map((group) => ({
        ...group, label: group.key === NO_PROJECT_GROUP ? tMachines("noProject")
          : projects.find((project) => project.id === group.key)?.name ?? tTabs("unavailableProject"),
      }))
      : groupCodeSessions(others, now.getTime()).map((group) => ({ ...group, label: t(GROUP_LABELS[group.key]) }));
  const groups = pinned.length > 0
    ? [{ key: PINNED_GROUP, sessions: pinned, label: tAssistant("pinnedConversations") }, ...arranged]
    : arranged;
  return (
    <div className="flex flex-col gap-4 pt-2 pb-4">
      {groups.map((group) => {
        const id = `${arrangement}:${group.key}`;
        const shown = filtered || group.key === PINNED_GROUP || expanded.has(id) ? group.sessions : cappedCodeSessions(group.sessions, activeId);
        return (
          <section key={group.key} aria-labelledby={`agents-group-${group.key}`}>
            <h2 id={`agents-group-${group.key}`} className={cn("pl-2.5", SIDEBAR_SECTION_LABEL_CLASS)}>
              {group.label}
            </h2>
            <ul className="flex flex-col gap-1.5">
              {shown.map((session) => (
                <li key={session.id}>
                  <CodeSessionRow
                    session={session}
                    project={projects.find((project) => project.id === session.projectId) ?? null}
                    active={session.id === activeId}
                    href={agentSessionHref(session.id)}
                    onOpen={() => onOpen(session.id)}
                  />
                </li>
              ))}
            </ul>
            {shown.length < group.sessions.length ? (
              <button type="button" onClick={() => setExpanded((current) => new Set(current).add(id))}
                className="w-full rounded-md px-2.5 py-1.5 text-left text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground">
                {tc("showMore")}
              </button>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
