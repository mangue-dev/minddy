"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { RowsSkeleton, TextLinesSkeleton } from "@/components/loading-skeletons";
import { ProjectOrb } from "@/components/project-orb";
import { SearchSelect } from "@/components/search-select";
import { Button } from "@/components/ui/button";
import { isUuid } from "@/lib/app-urls";
import type { CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, fetchCodeSessionSince } from "@/lib/code-sessions-api";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { Project } from "@/lib/types";
import type { MyCodeSessionsState } from "@/lib/use-my-code-sessions";
import { CodeChat } from "./code-chat";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";
import { CodePullRequestRef } from "./code-pull-request-ref";
import { CodeSessionRow } from "./code-session-row";

/**
 * The assistant in Code mode (MIN-1132): the viewer's own conversations on
 * pull requests or on a project's code alone, the one being read, or the
 * composer of a new one. The assistant's header leads to the list and to a
 * new conversation, as it does for Numo's.
 */
export default function CodeSessionsPane({ state, projectId }: {
  state: MyCodeSessionsState;
  /** The project on screen, offered first for a new conversation. */
  projectId: string | null;
}) {
  const t = useTranslations("CodeAgent");
  const { view, setView, sessions, allProjects, canStart } = state;

  if (view.kind === "chat") {
    return isUuid(view.sessionId)
      ? <CodeChat key={view.sessionId} sessionId={view.sessionId} className="min-h-0 flex-1" />
      : <LinkedCodeChat key={view.sessionId} code={view.sessionId} />;
  }
  if (view.kind === "starting") {
    return (
      <p role="status" className="mx-auto w-full max-w-[calc(var(--content-width)+2rem)] px-4 text-sm">
        <span className="text-shimmer">{t("agentStarting")}</span>
      </p>
    );
  }
  if (view.kind === "new" && view.pullRequest) {
    const { target, message, problem } = view.pullRequest;
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-[calc(var(--content-width)+2rem)] flex-1 flex-col overflow-y-auto px-4 pb-4">
        <div className="mt-auto flex flex-col gap-3">
          <p className="text-sm font-medium"><CodePullRequestRef reference={target.reference} /></p>
          <CodeNewSession
            key={target.id}
            projectId={target.projectId}
            origin="pull_request"
            pullRequestId={target.id}
            issueId={target.issue?.id ?? null}
            branch={target.branch}
            fromFork={target.fromFork}
            initialMessage={message}
            initialProblem={problem}
            onStarted={state.started}
          />
        </div>
      </div>
    );
  }
  if (view.kind === "new" && canStart) return <NewFreeSession state={state} projectId={projectId} />;

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[calc(var(--content-width)+2rem)] flex-1 flex-col overflow-y-auto px-4 pb-4">
      {sessions ? (
        sessions.length > 0 ? (
          <ul className="-mx-3 flex flex-col">
            {sessions.map((session) => (
              <li key={session.id}>
                <CodeSessionRow
                  session={session}
                  project={allProjects.find((project) => project.id === session.projectId) ?? null}
                  onOpen={() => setView({ kind: "chat", sessionId: session.id })}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("mineEmpty")}</p>
        )
      ) : state.failed ? (
        <CodeErrorMessage text={t("listLoadFailed")} />
      ) : (
        <RowsSkeleton rows={3} leading="avatar-sm" secondLine className="gap-3" />
      )}
    </div>
  );
}

/** A conversation on a project's code alone, in a worktree of its own. */
function NewFreeSession({ state, projectId }: { state: MyCodeSessionsState; projectId: string | null }) {
  const t = useTranslations("CodeAgent");
  const { projects, sessions, started } = state;
  const [picked, setPicked] = useState<string | null>(null);
  // The project picked here, else the one on screen, else the latest conversation's.
  const project = [picked, projectId, sessions?.[0]?.projectId]
    .flatMap((id) => projects.find((candidate) => candidate.id === id) ?? [])[0] ?? projects[0];
  if (!project) return null;
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[calc(var(--content-width)+2rem)] flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
      {sessions?.length === 0 ? <p className="text-sm text-muted-foreground">{t("mineEmpty")}</p> : null}
      {/* At the bottom, where the composer stays once the conversation starts. */}
      <div className="mt-auto flex flex-col gap-3">
        <ProjectField projects={projects} project={project} onChange={setPicked} />
        <CodeNewSession projectId={project.id} origin="free" onStarted={started} />
      </div>
    </div>
  );
}

function ProjectField({ projects, project, onChange }: {
  projects: Project[];
  project: Project;
  onChange: (projectId: string) => void;
}) {
  const t = useTranslations("CodeAgent");
  const tCreation = useTranslations("Creation");
  const orb = (shown: Project) =>
    <ProjectOrb seed={projectOrbSeed(shown)} iconUrl={shown.icon_url} className="size-4 shrink-0" />;
  if (projects.length === 1) {
    return (
      <p className="flex min-w-0 items-center gap-2 text-sm">
        {orb(project)}
        <span className="truncate">{project.name}</span>
      </p>
    );
  }
  return (
    <SearchSelect
      value={project.id}
      onChange={(next) => {
        if (next) onChange(next);
      }}
      options={projects.map((option) => ({
        value: option.id, label: option.name, keywords: [option.key], icon: orb(option),
      }))}
      searchPlaceholder={tCreation("searchProject")}
      emptyText={tCreation("noProject")}
      align="start"
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t("projectPickerAria", { project: project.name })}
          className="-ml-2.5 max-w-full gap-1.5 self-start rounded-full px-2.5 font-normal"
        >
          {orb(project)}
          <span className="min-w-0 truncate">{project.name}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      }
    />
  );
}

/** The conversation a link names by its short code: the chat needs its id. */
function LinkedCodeChat({ code }: { code: string }) {
  const t = useTranslations("CodeAgent");
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["code-session", "link", code],
    queryFn: async () => {
      const detail = await fetchCodeSessionSince(code, -1);
      // The chat starts from what was just read.
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(detail.session.id), (held) => held ?? detail);
      return detail.session.id;
    },
    staleTime: Infinity,
  });
  if (query.data) return <CodeChat sessionId={query.data} className="min-h-0 flex-1" />;
  return (
    <div className="p-4">
      {query.isError ? <CodeErrorMessage text={t("loadFailed")} /> : <TextLinesSkeleton lines={5} />}
    </div>
  );
}
