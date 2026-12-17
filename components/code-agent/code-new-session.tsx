"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { ChatInput, type ChatInputHandle } from "@/components/assistant/chat-input";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import {
  CODE_AGENT_CLI_LABELS, codePermissionModeForKind, codePermissionModeOf, type CodeAgentCli,
} from "@/lib/code-agent/capabilities";
import {
  defaultCodeCli, writeCodeCliPreference, writeCodeModelPreference, writeCodePermissionPreference,
} from "@/lib/code-agent/cli-preference";
import { codeDefaultEffort, codeModelOf, restoreCodeChoice } from "@/lib/code-agent/model-options";
import type { CodeStartFailure } from "@/lib/code-agent/desktop";
import { codePendingMessage, seedCodeSession, type CodePendingMessage } from "@/lib/code-agent/pending-message";
import type { CodeSession, CodeSessionOrigin } from "@/lib/code-agent/sessions";
import { codeMessageFiles } from "@/lib/code-agent/send-files";
import { startCodeSession } from "@/lib/code-agent/start-session";
import { useCodeCapabilities, useCodeClis, useCodePreferences, useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { useProjects } from "@/lib/projects-context";
import type { Project, ResourceInput } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CODE_COLUMN, CodeComposerBar, CodePendingThread, CodeProjectChip, useCodeAttachProps } from "./code-composer";
import { CodeModelPicker } from "./code-model-picker";
import { CODE_AGENTS_SETTINGS_HREF, CodeRepoMissing, CodeStartProblem } from "./code-start-problem";
import { MentionLinksProvider } from "@/components/mention-links";
import { useNumoMentionables } from "@/lib/use-numo-mentionables";

export interface CodeStartProblemState {
  reason: CodeStartFailure;
  message?: string;
}

/**
 * Starts a code agent conversation (MIN-1132), in the desktop app only. It
 * lays out like the chat it becomes: `children` above (the conversations
 * already there, or nothing), the composer at the bottom with the project on
 * the left and the agent on the right (the CLI last picked on this computer,
 * with the model and reasoning last used with it, or its default model at
 * the standard reasoning). The first message an entry point may prefill.
 *
 * Once sent, the message shows at once with the agent thinking under it, and
 * the project and the CLI are fixed. The CLI starts in the worktree of the
 * issue, of the pull request's branch or of the conversation alone; `branch`
 * names the branch that worktree gets the first time. Once the CLI took the
 * message, `onStarted` hands the session to the chat. A CLI missing or signed
 * out, or a project without its repository folder here, says so and offers
 * the fix.
 */
export function CodeNewSession({
  projectId,
  projects,
  onProjectChange,
  origin,
  issueId = null,
  pullRequestId = null,
  branch = null,
  fromFork = false,
  initialMessage,
  initialProblem = null,
  onStarted,
  children,
  className,
}: {
  projectId: string;
  /** The projects to choose among, before the conversation starts. */
  projects?: readonly Project[];
  onProjectChange?: (projectId: string) => void;
  origin: CodeSessionOrigin;
  issueId?: string | null;
  pullRequestId?: string | null;
  /** The issue's suggested branch, or the pull request's head. */
  branch?: string | null;
  /** The pull request's head is in a fork. */
  fromFork?: boolean;
  initialMessage?: string;
  /** Why a start the entry point tried on its own did not work. */
  initialProblem?: CodeStartProblemState | null;
  onStarted: (session: CodeSession, pending: CodePendingMessage) => void;
  /**
   * What shows above the composer until a message is sent; a function hears
   * whether the folder's empty state shows above it.
   */
  children?: ReactNode | ((repoMissing: boolean) => ReactNode);
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const attachProps = useCodeAttachProps();
  const client = useQueryClient();
  const { projects: allProjects } = useProjects();
  const { bridge, statuses } = useCodeClis();
  const { repo, loaded: repoLoaded } = useCodeRepo(projectId);
  const preferences = useCodePreferences();
  const [problem, setProblem] = useState<CodeStartProblemState | null>(initialProblem);
  // A failed start says nothing about the project picked after it.
  const [problemProject, setProblemProject] = useState(projectId);
  if (problemProject !== projectId) {
    setProblemProject(projectId);
    setProblem(null);
  }
  const [pending, setPending] = useState<(CodePendingMessage & {
    cli: CodeAgentCli; choice: { model: string | null; effort: string | null }; permissionMode: string | null;
  }) | null>(null);
  const inputRef = useRef<ChatInputHandle>(null);
  const project = allProjects.find((candidate) => candidate.id === projectId) ?? null;

  const installed = (statuses ?? []).filter((status) => status.installed);
  // The CLI and model follow this computer's picks live, in every composer;
  // a conversation being started keeps the ones it was sent with.
  const cli = pending?.cli ?? (statuses ? defaultCodeCli(statuses, preferences.cli) : null);
  const selected = installed.find((status) => status.cli === cli) ?? null;
  const capabilities = useCodeCapabilities(cli, projectId);
  // The model last used with this CLI here, while the CLI still offers it.
  const choice = pending?.choice ?? restoreCodeChoice(capabilities, cli ? preferences.models[cli] ?? null : null);
  // The kind of mode last picked on this computer, in this CLI's words.
  const permissionMode = pending ? pending.permissionMode
    : preferences.permission ? codePermissionModeForKind(capabilities, preferences.permission)?.id ?? null : null;
  // The same "@" as Numo's composer: the CLI reads each mention's id (cli-message.ts).
  const mentions = useNumoMentionables(projectId);

  if (!bridge) return null;

  const blocked = !cli ? null
    : selected?.signedIn === false ? "signed_out" : repoLoaded && !repo ? "no_repo" : null;
  const shownProblem: { reason: CodeStartFailure | "signed_out"; message?: string } | null =
    blocked ? { reason: blocked } : problem;
  const starting = pending !== null;
  // Without its folder, the project says so in the app's empty state, above what the view lists.
  const repoMissing = !starting && shownProblem?.reason === "no_repo";

  const start = async (text: string, resources: ResourceInput[] = []) => {
    if (!cli || !text.trim() || starting) return;
    const files = codeMessageFiles(resources);
    const sent = codePendingMessage(text, new Date(), files);
    // Nothing chosen: the standard level, rather than the CLI's own default.
    const chosen = { model: choice.model, effort: choice.effort ?? codeDefaultEffort(codeModelOf(capabilities, choice.model)) };
    setPending({ ...sent, cli, choice: chosen, permissionMode });
    setProblem(null);
    const result = await startCodeSession(bridge, {
      projectId, origin, issueId, pullRequestId, branch, fromFork, cli,
      cliVersion: selected?.version ?? null,
      ...chosen,
      permissionMode,
      message: sent.text,
      attachments: files,
    });
    if (result.ok) {
      seedCodeSession(client, result.session);
      onStarted(result.session, sent);
      return;
    }
    setPending(null);
    setProblem({ reason: result.reason, ...(result.message ? { message: result.message } : {}) });
    inputRef.current?.fill(text);
  };

  let dock: ReactNode;
  if (!statuses) {
    dock = <RowsSkeleton rows={2} className="gap-3 py-2" />;
  } else if (installed.length === 0 || !cli) {
    dock = (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">{t("noCli")}</p>
        <Button asChild variant="outline" size="sm">
          <Link href={CODE_AGENTS_SETTINGS_HREF}>{t("openSettings")}</Link>
        </Button>
      </div>
    );
  } else {
    dock = (
      <>
        {shownProblem && !starting && !repoMissing ? (
          <CodeStartProblem
            reason={shownProblem.reason}
            message={shownProblem.message}
            cli={cli}
            projectId={projectId}
            onFixed={() => setProblem(null)}
          />
        ) : null}
        <ChatInput
          ref={inputRef}
          className="px-0 py-0 pb-0"
          placeholder={t("composerPlaceholder", { cli: CODE_AGENT_CLI_LABELS[cli] })}
          initialValue={initialMessage}
          onSend={(text, resources) => void start(text, resources)}
          {...attachProps}
          mentionables={mentions.mentionables}
          onMentionQuery={mentions.onMentionQuery}
          disabled={starting}
          sendDisabled={blocked !== null}
          sendDisabledTooltip={blocked === "no_repo" ? t("repoMissing") : t("cliSignedOut", { cli: CODE_AGENT_CLI_LABELS[cli] })}
          beam={starting}
        />
        <CodeComposerBar
          project={(
            <CodeProjectChip
              project={project}
              projects={starting ? undefined : projects}
              onChange={starting ? undefined : onProjectChange}
            />
          )}
          agent={(
            <CodeModelPicker
              cli={cli}
              clis={starting ? undefined : installed.map((status) => status.cli)}
              onCliChange={starting ? undefined : (next) => {
                writeCodeCliPreference(next);
                setProblem(null);
              }}
              capabilities={capabilities}
              model={choice.model}
              effort={choice.effort}
              onChange={(model, effort) => writeCodeModelPreference(cli, { model, effort })}
              // Until one is picked, the mode the CLI starts in.
              permissionMode={permissionMode ?? capabilities?.defaultPermissionMode ?? null}
              onPermissionModeChange={starting ? undefined : (mode) => {
                const kind = codePermissionModeOf(capabilities, mode)?.kind;
                if (kind) writeCodePermissionPreference(kind);
              }}
              disabled={starting}
            />
          )}
        />
      </>
    );
  }

  return (
    <MentionLinksProvider value={mentions.links}>
      <div className={cn("flex h-full min-h-0 flex-col", className)}>
        {pending ? <CodePendingThread pending={pending} /> : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {repoMissing ? (
              <CodeRepoMissing
                projectId={projectId}
                onFixed={() => setProblem(null)}
                className={children ? undefined : "h-full justify-center"}
              />
            ) : null}
            {typeof children === "function" ? children(repoMissing) : children}
          </div>
        )}
        <div data-keyboard-dock className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4")}>
          {dock}
        </div>
      </div>
    </MentionLinksProvider>
  );
}

/** Before the CLIs are read: a blank field, rather than Numo's own placeholder. */
const NO_PLACEHOLDER = "";

/**
 * A conversation an entry point is starting on its own (Build, a pull
 * request): its message and the agent thinking, over a composer that waits.
 */
export function CodeStartingSession({ pending, projectId, className }: {
  pending: CodePendingMessage;
  projectId: string;
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const { projects } = useProjects();
  const { statuses } = useCodeClis();
  const preferences = useCodePreferences();
  const project = projects.find((candidate) => candidate.id === projectId) ?? null;
  // The CLI the entry point started it with: the one this computer picks.
  const cli = statuses ? defaultCodeCli(statuses, preferences.cli) : null;
  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <CodePendingThread pending={pending} />
      <div data-keyboard-dock className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4")}>
        <ChatInput className="px-0 py-0 pb-0"
          placeholder={cli ? t("composerPlaceholder", { cli: CODE_AGENT_CLI_LABELS[cli] }) : NO_PLACEHOLDER}
          onSend={() => {}} disabled beam hideAttach />
        <CodeComposerBar project={<CodeProjectChip project={project} />} agent={null} />
      </div>
    </div>
  );
}
