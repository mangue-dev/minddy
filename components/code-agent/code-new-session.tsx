"use client";

import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AssistantContextBar } from "@/components/assistant/assistant-context-bar";
import { ChatInput, type ChatInputContextAttachments, type ChatInputHandle } from "@/components/assistant/chat-input";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { applyContextSelection, contextChips, SELECTION_CHIP_KEY } from "@/lib/assistant-context";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import type { AssistantPageContext } from "@/lib/assistant-types";
import {
  CODE_AGENT_CLI_LABELS, codePermissionModeForKind, codePermissionModeOf,
} from "@/lib/code-agent/capabilities";
import {
  defaultCodeCli, writeCodeCliPreference, writeCodeModelPreference, writeCodePermissionPreference,
  writeCodeWorktreePreference,
} from "@/lib/code-agent/cli-preference";
import { codeDefaultEffort, codeModelOf, needsCodeModel, restoreCodeChoice } from "@/lib/code-agent/model-options";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { canRunCodeProject, canRunCodeWithoutFolder, type CodeCommandFailure, type CodeDevice } from "@/lib/code-agent/remote";
import type { CodeStartingMemory } from "@/lib/code-agent/composer-memory";
import { newCodeContext } from "@/lib/code-agent/page-context";
import { codePendingMessage, seedCodeSession, type CodePendingMessage } from "@/lib/code-agent/pending-message";
import type { CodeSession, CodeSessionOrigin, CodeTurnKind } from "@/lib/code-agent/sessions";
import { codeMessageFiles } from "@/lib/code-agent/send-files";
import { startCodeSession, startCodeSessionOn } from "@/lib/code-agent/start-session";
import { useCodeCapabilities, useCodeClis, useCodePreferences, useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineChoice } from "@/lib/code-agent/use-code-machine-choice";
import { useProjects } from "@/lib/projects-context";
import type { Project, ResourceInput } from "@/lib/types";
import { writeClipboardText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { CODE_COLUMN } from "./code-column";
import { CodeComposerBar, CodePendingThread, useCodeAttachProps } from "./code-composer";
import { useComposerFocusOnOpen, useShellComposerSlot } from "@/components/assistant/shell-composer-slot";
import {
  useCodeComposerMemory, useIgnoredCodeContext, useKeptCodeDraft, useWithoutFolderChoice,
} from "./code-composer-memory";
import { AddMachineWizard } from "./add-machine-wizard";
import { useCodeMachineName } from "./code-machine";
import { CodeNoMachine } from "./code-no-machine";
import { CodePlacePicker } from "./code-place-picker";
import { CodeStartIntro } from "./code-start-intro";
import { CodeModelPicker } from "./code-model-picker";
import { CODE_AGENTS_SETTINGS_HREF, CodeRepoMissing, CodeStartProblem } from "./code-start-problem";
import { MentionLinksProvider } from "@/components/mention-links";
import { useNumoMentionables } from "@/lib/use-numo-mentionables";
import { useComposerCommands } from "./use-composer-commands";

export interface CodeStartProblemState {
  reason: CodeCommandFailure;
  message?: string;
}

/** What a machine elsewhere declared of its CLIs: only those ready are listed. */
function declaredStatuses(device: CodeDevice): CodeCliStatus[] {
  return device.clis.map((cli) => ({ cli, installed: true, version: null, signedIn: true }));
}

/**
 * Starts a code agent conversation (MIN-1132) on a machine of the account,
 * from any device (MIN-1212): this computer when it is the desktop app, or
 * another machine online, picked under the composer, which starts it by a
 * command. The model and options offered are those the chosen machine's CLI
 * declares. It lays out like the chat it becomes: `children` above (the conversations
 * already there, or nothing), the composer at the bottom with the project on
 * the left and the agent on the right (the CLI last picked on this computer,
 * with the model and reasoning last used with it, or its default model at
 * the standard reasoning). The first message an entry point may prefill.
 *
 * Once sent, the message shows at once with the agent thinking under it, and
 * the project and the CLI are fixed. A runner without the project's
 * repository clones it first, and the thread says so (MIN-1344). The CLI starts in the project's
 * folder, or with the Worktree switch (MIN-1233), as last left, in
 * the worktree of the issue, of the pull request's branch or of the
 * conversation alone; `branch` names the branch that worktree gets the first
 * time. Once the CLI took the
 * message, `onStarted` hands the session to the chat. A CLI missing or signed
 * out, or a project without its folder here, says so and offers
 * the fix. A conversation can do without a folder (MIN-1308): one without a
 * project always does, one of a project's own does when the computer has no
 * folder for it, and one on an issue or a pull request only when asked to,
 * since it is about that code. What minddy tells the agent about what the person has open shows
 * as pills in the composer, as in Numo's (MIN-1290): each can be turned off,
 * and those left go with the first message. With no computer of the account able to run it, the composer
 * gives way to what is missing and a way to add one (MIN-1214).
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
  initialTurnKind = null,
  autoSend = false,
  initialAttachments,
  pageContext = null,
  initialWithoutFolder = false,
  memoryKey = null,
  onSend,
  onStarted,
  onFailed,
  intro = false,
  focusOnOpen = false,
  children,
  className,
}: {
  /** Null for a conversation without a project (MIN-1308). */
  projectId: string | null;
  /** The projects to choose among, before the conversation starts. */
  projects?: readonly Project[];
  onProjectChange?: (projectId: string | null) => void;
  origin: CodeSessionOrigin;
  issueId?: string | null;
  pullRequestId?: string | null;
  /** The issue's suggested branch, or the pull request's head. */
  branch?: string | null;
  /** The pull request's head is in a fork. */
  fromFork?: boolean;
  initialMessage?: string;
  /** What Build's message asks of the agent (MIN-1216); a message of the person's own is work. */
  initialTurnKind?: CodeTurnKind | null;
  /** Sends `initialMessage` as soon as it can, instead of leaving it to send. */
  autoSend?: boolean;
  /** The files `autoSend` sends with it. */
  initialAttachments?: ResourceInput[];
  /** What the person has in front of them: the page's context, or the record the conversation is about. */
  pageContext?: AssistantPageContext | null;
  /** Opens without the project's folder, as chosen where its message was written (MIN-1308). */
  initialWithoutFolder?: boolean;
  /**
   * Takes the message instead of starting it here: the issue's Code tab
   * hands it to the assistant, where the conversation goes on.
   */
  onSend?: (text: string, resources: ResourceInput[], context: AssistantPageContext, withoutFolder: boolean) => void;
  /**
   * Where the surface keeps this composer's draft and start in flight while
   * it is hidden (`code-composer-memory.tsx`); null keeps nothing.
   */
  memoryKey?: string | null;
  onStarted: (session: CodeSession, pending: CodePendingMessage) => void;
  /**
   * The conversation could not start and is gone. True when the surface was
   * showing it and comes back to this composer, which then says why.
   */
  onFailed?: (sessionId: string) => boolean;
  /** Opens on the start screen's sentence, its model, computer and project picked in place (MIN-1234). */
  intro?: boolean;
  /** Opened to write in it: the composer takes the focus. */
  focusOnOpen?: boolean;
  /**
   * What shows above the composer until a message is sent; a function hears
   * whether the folder's empty state shows above it.
   */
  children?: ReactNode | ((repoMissing: boolean) => ReactNode);
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const tCommon = useTranslations("Common");
  const tAssistant = useTranslations("Assistant");
  const attachProps = useCodeAttachProps();
  const client = useQueryClient();
  const { projects: allProjects } = useProjects();
  const machine = useCodeMachineChoice(projectId);
  const [adding, setAdding] = useState(false);
  const { bridge, statuses: localStatuses } = useCodeClis();
  const local = machine.local;
  // Elsewhere, the machine's last report says what it has.
  const remoteDevice = local ? null : machine.device;
  const machineName = useCodeMachineName();
  const statuses = local ? localStatuses : remoteDevice ? declaredStatuses(remoteDevice) : null;
  const { repo, loaded: localRepoLoaded } = useCodeRepo(projectId);
  const repoLoaded = local ? localRepoLoaded : true;
  const repoReady = local ? repo !== null : remoteDevice !== null && canRunCodeProject(remoteDevice, projectId);
  const canLeaveFolder = local ? bridge?.withoutFolder === true
    : remoteDevice !== null && canRunCodeWithoutFolder(remoteDevice);
  const [folderLeft, leaveFolder] = useWithoutFolderChoice(memoryKey, projectId, initialWithoutFolder);
  const withoutFolder = projectId === null || folderLeft
    || (origin === "free" && canLeaveFolder && repoLoaded && !repoReady);
  const preferences = useCodePreferences();
  const [problem, setProblem] = useState<CodeStartProblemState | null>(null);
  // A failed start says nothing about the project picked after it.
  const [problemProject, setProblemProject] = useState(projectId);
  if (problemProject !== projectId) {
    setProblemProject(projectId);
    setProblem(null);
  }
  // A start in flight survives the composer: switching to Chat and back shows it again.
  const memory = useCodeComposerMemory();
  const kept = useKeptCodeDraft(memoryKey, initialMessage);
  const [pending, setShownPending] = useState<CodeStartingMemory | null>(
    () => (memoryKey === null ? null : memory?.starting.get(memoryKey) ?? null),
  );
  const setPending = (next: CodeStartingMemory | null) => {
    if (memory && memoryKey !== null) {
      if (next) memory.starting.set(memoryKey, next);
      else memory.starting.delete(memoryKey);
    }
    setShownPending(next);
  };
  // Mounted again while a start was in flight: its ending, reached by the composer that sent it.
  useEffect(() => {
    if (!memory || memoryKey === null) return;
    const sync = () => {
      setShownPending(memory.starting.get(memoryKey) ?? null);
      const failure = memory.failures.get(memoryKey);
      if (!failure) return;
      memory.failures.delete(memoryKey);
      setProblem(failure);
    };
    // It may have failed while no composer was there to hear it.
    sync();
    memory.listeners.add(sync);
    return () => {
      memory.listeners.delete(sync);
    };
  }, [memory, memoryKey]);
  const inputRef = useRef<ChatInputHandle>(null);
  // Typed anywhere in the assistant, a burst goes to this composer.
  useShellComposerSlot(inputRef);
  useComposerFocusOnOpen(inputRef, focusOnOpen);
  const project = projectId === null ? null : allProjects.find((candidate) => candidate.id === projectId);

  const context = useMemo(() => newCodeContext(pageContext, projectId), [pageContext, projectId]);
  const [ignoredContext, toggleContext] = useIgnoredCodeContext(memoryKey);
  const chips = useMemo(() => contextChips(context, {
    t: tAssistant, project: (id) => allProjects.find((candidate) => candidate.id === id),
  }), [context, tAssistant, allProjects]);
  // Empty rather than absent once every pill is off: the agent is then told of none.
  const sentContext = () => applyContextSelection(context, ignoredContext) ?? {};
  const clearSelection = useOptionalAssistantPanelActions()?.clearSelectionContext;

  const installed = (statuses ?? []).filter((status) => status.installed);
  // The CLI and model follow this computer's picks live, in every composer;
  // a conversation being started keeps the ones it was sent with.
  const cli = pending?.cli ?? (statuses ? defaultCodeCli(statuses, preferences.cli) : null);
  const selected = installed.find((status) => status.cli === cli) ?? null;
  const ownCapabilities = useCodeCapabilities(local ? cli : null, withoutFolder ? null : projectId);
  const capabilities = local ? ownCapabilities : cli ? remoteDevice?.capabilities[cli] ?? null : null;
  const commands = useComposerCommands(capabilities);
  // The model last used with this CLI here, while the CLI still offers it.
  const choice = pending?.choice ?? restoreCodeChoice(capabilities, cli ? preferences.models[cli] ?? null : null);
  // Fast mode as last chosen with this CLI here; it applies where the model offers it.
  const fast = pending ? pending.choice.fast === true : cli ? preferences.models[cli]?.fast === true : false;
  // The kind of mode last picked on this computer, in this CLI's words.
  const permissionMode = pending ? pending.permissionMode
    : preferences.permission ? codePermissionModeForKind(capabilities, preferences.permission)?.id ?? null : null;
  // A folder without git has no worktree (MIN-1291); another computer does not say, and works in the folder then.
  const worktreePossible = !withoutFolder && (!local || repo?.git !== false);
  const worktree = preferences.worktree === true && worktreePossible;
  // The same "@" as Numo's composer: the CLI reads each mention's id (cli-message.ts).
  const mentions = useNumoMentionables(projectId);

  const blocked = !cli ? null
    : selected?.signedIn === false ? "signed_out"
    : withoutFolder && !canLeaveFolder ? "folder_required"
    : !withoutFolder && repoLoaded && !repoReady ? "no_repo"
    // A fork's branch is not in this repository: only its folder can take the conversation.
    : fromFork && worktree ? "fork"
    : needsCodeModel(capabilities, choice.model) ? "no_model" : null;
  const shownProblem: { reason: CodeCommandFailure | "signed_out" | "folder_required"; message?: string } | null =
    // A model to choose is said by the picker itself.
    blocked && blocked !== "no_model" ? { reason: blocked } : problem;
  const starting = pending !== null;
  // Without its folder here, the project says so in the app's empty state, above what the view lists.
  const missingProjectId = local && !starting && shownProblem?.reason === "no_repo" ? projectId : null;
  const repoMissing = missingProjectId !== null;
  const doWithoutFolder = canLeaveFolder ? () => {
    leaveFolder(true);
    setProblem(null);
  } : undefined;

  const start = async (text: string, resources: ResourceInput[] = []) => {
    if (!cli || !text.trim() || starting) return;
    const files = codeMessageFiles(resources);
    const attached = sentContext();
    const sent = codePendingMessage(text, new Date(), files, attached);
    // Nothing chosen: the standard level, rather than the CLI's own default.
    const chosen = {
      model: choice.model, effort: choice.effort ?? codeDefaultEffort(codeModelOf(capabilities, choice.model)), fast,
    };
    const starts = { ...sent, cli, choice: chosen, permissionMode };
    setPending(starts);
    setProblem(null);
    const request = {
      projectId, origin, issueId, pullRequestId, branch, fromFork, worktree, withoutFolder, cli,
      cliVersion: selected?.version ?? null,
      model: chosen.model,
      effort: chosen.effort,
      fastMode: chosen.fast,
      permissionMode,
      turnKind: initialTurnKind ?? "work",
      message: sent.text,
      sentAt: sent.at,
      attachments: files,
      context: attached,
    };
    const result = local && bridge ? await startCodeSession(bridge, request)
      : machine.chosenId ? await startCodeSessionOn(machine.chosenId, request, (cloning) => {
        setPending({ ...starts, cloning });
        // Another composer may show this start by now.
        for (const listener of memory?.listeners ?? []) listener();
      })
      : { ok: false as const, reason: "device_offline" as const };
    if (result.ok) {
      setPending(null);
      // The next conversation starts from the page's context again, and a quoted passage goes once.
      if (memoryKey !== null) memory?.ignoredContext.delete(memoryKey);
      leaveFolder(false);
      if (attached.selection) clearSelection?.();
      seedCodeSession(client, result.session);
      onStarted(result.session, sent);
      return;
    }
    const failure = { reason: result.reason, ...(result.message ? { message: result.message } : {}) };
    setPending(null);
    setProblem(failure);
    inputRef.current?.fill(text);
    const heard = inputRef.current !== null || (memoryKey !== null && (memory?.listeners.size ?? 0) > 0);
    if (memory && memoryKey !== null) {
      // Hidden meanwhile, the composer finds the message in its draft and says why.
      memory.drafts.set(memoryKey, text);
      if (!inputRef.current) memory.failures.set(memoryKey, failure);
      for (const listener of memory.listeners) listener();
    }
    // The person went elsewhere while it started, for minutes when the repository was cloned
    // (MIN-1344): they hear of it where they are, and can keep the message.
    if (heard || (result.sessionId && onFailed?.(result.sessionId))) return;
    toast.error(failure.reason === "clone_failed" ? t("cloneFailedShort") : t("startFailed", { cli: CODE_AGENT_CLI_LABELS[cli] }), {
      duration: Infinity,
      // The toaster gives a toast half its width, too little for this one and its action.
      style: { width: "max-content" },
      action: {
        label: t("copyMessage"),
        onClick: () => void writeClipboardText(sent.text).then((copied) => {
          if (!copied) toast.error(tCommon("copyFailed"));
        }),
      },
    });
  };

  // Sent on its own (`autoSend`), once this composer could send it: the CLI
  // known, signed in, the project's folder there or done without. A blocked start keeps the
  // message written in, as without it.
  const autoReady = autoSend && !!initialMessage?.trim() && !!cli && statuses !== null && blocked === null
    && repoLoaded && (machine.chosenId !== null || bridge !== null) && !starting;
  const autoSent = useRef(false);
  useEffect(() => {
    if (!autoReady || autoSent.current || !initialMessage) return;
    autoSent.current = true;
    inputRef.current?.fill("");
    void start(initialMessage, initialAttachments);
  }, [autoReady, initialMessage, initialAttachments, start]);

  // No computer can run it (MIN-1214): what is missing, and how to add one, in place of the composer.
  if (!machine.chosenId && !bridge) {
    return (
      <div className={cn("flex h-full min-h-0 flex-col", className)}>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {typeof children === "function" ? children(false) : children}
          {machine.loaded ? (
            <CodeNoMachine
              machines={machine.machines}
              onAdd={() => setAdding(true)}
              className={children ? undefined : "h-full justify-center"}
            />
          ) : null}
        </div>
        {machine.loaded ? null : (
          <div className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4")}>
            <RowsSkeleton rows={2} className="gap-3 py-2" />
          </div>
        )}
        {adding ? <AddMachineWizard open onOpenChange={setAdding} /> : null}
      </div>
    );
  }

  const chooseMachine = (deviceId: string) => {
    machine.choose(deviceId);
    setProblem(null);
  };
  let dock: ReactNode;
  let startIntro: ReactNode = null;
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
    const agentPicker: ComponentProps<typeof CodeModelPicker> = {
      cli,
      clis: starting ? undefined : installed.map((status) => status.cli),
      onCliChange: starting ? undefined : (next) => {
        writeCodeCliPreference(next);
        setProblem(null);
      },
      capabilities,
      model: choice.model,
      effort: choice.effort,
      onChange: (model, effort) => writeCodeModelPreference(cli, { model, effort, fast }),
      fast,
      onFastChange: starting ? undefined : (next) =>
        writeCodeModelPreference(cli, { model: choice.model, effort: choice.effort, fast: next }),
      // Until one is picked, the mode the CLI starts in.
      permissionMode: permissionMode ?? capabilities?.defaultPermissionMode ?? null,
      onPermissionModeChange: starting ? undefined : (mode) => {
        const kind = codePermissionModeOf(capabilities, mode)?.kind;
        if (kind) writeCodePermissionPreference(kind);
      },
      disabled: starting,
    };
    const placePicker: ComponentProps<typeof CodePlacePicker> = {
      project,
      projects,
      onProjectChange,
      machines: machine.machines,
      chosenId: machine.chosenId,
      localId: machine.localId,
      local,
      onMachineChange: chooseMachine,
      onAddMachine: () => setAdding(true),
      worktree,
      onWorktreeChange: worktreePossible ? (next) => {
        writeCodeWorktreePreference(next);
        setProblem(null);
      } : undefined,
      withoutFolder,
      onWithoutFolderChange: canLeaveFolder && projectId !== null ? (next) => {
        leaveFolder(next);
        setProblem(null);
      } : undefined,
      disabled: starting,
    };
    // Without the project's folder here, its empty state takes the place of the sentence.
    if (intro && project !== undefined && !repoMissing) {
      startIntro = (
        <CodeStartIntro agent={agentPicker} place={placePicker} />
      );
    }
    dock = (
      <>
        {shownProblem && !starting && !repoMissing ? (
          <CodeStartProblem
            reason={shownProblem.reason}
            message={shownProblem.message}
            cli={cli}
            projectId={projectId}
            remote={!local}
            runner={remoteDevice?.kind === "runner"
              ? { deviceId: remoteDevice.id, machineName: machineName(remoteDevice) }
              : null}
            onFixed={() => setProblem(null)}
            onWithoutFolder={doWithoutFolder}
          />
        ) : null}
        <ChatInput
          ref={inputRef}
          className="px-0 py-0 pb-0"
          placeholder={t("composerPlaceholder", { cli: CODE_AGENT_CLI_LABELS[cli] })}
          {...kept}
          onSend={(text, resources) => (onSend ? onSend(text, resources, sentContext(), withoutFolder) : void start(text, resources))}
          {...attachProps}
          contextSlot={(attachments: ChatInputContextAttachments) => (
            <AssistantContextBar
              // Once sent, they show on the message.
              chips={starting ? [] : chips}
              resources={attachments.resources}
              pending={attachments.pending}
              disabledKeys={ignoredContext}
              onToggle={toggleContext}
              onRemove={(key) => {
                if (key === SELECTION_CHIP_KEY) clearSelection?.();
              }}
              onRemoveResource={attachments.onRemove}
              onRemovePending={attachments.onRemovePending}
              scopeProjectId={projectId}
              showAddButton={false}
            />
          )}
          mentionables={mentions.mentionables}
          onMentionQuery={mentions.onMentionQuery}
          commands={commands}
          disabled={starting}
          sendDisabled={blocked !== null}
          sendDisabledTooltip={blocked === "no_repo" ? (local ? t("repoMissing") : t("remoteRepoMissing"))
            : blocked === "folder_required" ? t("withoutFolderUnsupported")
            : blocked === "fork" ? t("worktreeFork")
            : blocked === "no_model" ? tAgent("modelChoose")
            : t("cliSignedOut", { cli: CODE_AGENT_CLI_LABELS[cli] })}
        />
        <CodeComposerBar
          project={(
            <CodePlacePicker {...placePicker} />
          )}
          agent={(
            <CodeModelPicker {...agentPicker} />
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
            {missingProjectId !== null ? (
              <CodeRepoMissing
                projectId={missingProjectId}
                onFixed={() => setProblem(null)}
                onWithoutFolder={doWithoutFolder}
                className={children ? undefined : "h-full justify-center"}
              />
            ) : null}
            {startIntro}
            {typeof children === "function" ? children(repoMissing) : children}
          </div>
        )}
        <div data-keyboard-dock className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4")}>
          {dock}
        </div>
        {adding ? <AddMachineWizard open onOpenChange={setAdding} /> : null}
      </div>
    </MentionLinksProvider>
  );
}
