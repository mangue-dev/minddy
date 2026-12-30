"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { codeDefaultEffort, codeModelOf } from "@/lib/code-agent/model-options";
import type { CodeCommandFailure } from "@/lib/code-agent/remote";
import type { CodeStartingMemory } from "@/lib/code-agent/composer-memory";
import { newCodeContext } from "@/lib/code-agent/page-context";
import { codePendingMessage, seedCodeSession, type CodePendingMessage } from "@/lib/code-agent/pending-message";
import type { CodeSession, CodeSessionOrigin, CodeTurnKind } from "@/lib/code-agent/sessions";
import { codeMessageFiles } from "@/lib/code-agent/send-files";
import { startCodeSession, startCodeSessionOn } from "@/lib/code-agent/start-session";
import { useProjects } from "@/lib/projects-context";
import { MY_CODE_SESSIONS_KEY, issueCodeSessionsQueryKey } from "@/lib/query-keys";
import type { Project, ResourceInput } from "@/lib/types";
import { writeClipboardText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { CODE_COLUMN } from "./code-column";
import { CodeComposerBar, CodePendingThread, useCodeAttachProps } from "./code-composer";
import { useComposerFocusOnOpen, useShellComposerSlot } from "@/components/assistant/shell-composer-slot";
import { workflowContextItems } from "@/components/workflows/workflow-pill";
import { WorkflowStartIntro } from "@/components/workflows/workflow-start";
import { trackEvent } from "@/lib/analytics";
import { openWorkflowMessage } from "@/lib/minddy-prompt";
import { buildWorkflowPrompt, type WorkflowUse } from "@/lib/workflow-prompt";
import { isBuiltinWorkflowId } from "@/lib/workflows/schema";
import {
  useAttachedWorkflow, useCodeComposerMemory, useIgnoredCodeContext, useKeptCodeDraft, useWithoutFolderChoice,
} from "./code-composer-memory";
import { AddMachineWizard } from "./add-machine-wizard";
import { useCodeMachineName } from "./code-machine";
import { CodeMachineUpdate } from "./code-machine-update";
import { CodeNoMachine } from "./code-no-machine";
import { CodePlacePicker } from "./code-place-picker";
import { CodeStartIntro } from "./code-start-intro";
import { CodeModelPicker } from "./code-model-picker";
import { CODE_AGENTS_SETTINGS_HREF, CodeRepoMissing, CodeStartProblem } from "./code-start-problem";
import { MentionLinksProvider } from "@/components/mention-links";
import { useNumoMentionables } from "@/lib/use-numo-mentionables";
import { useCodeStartSettings } from "./use-code-start-settings";
import { useComposerCommands } from "./use-composer-commands";

export interface CodeStartProblemState {
  reason: CodeCommandFailure;
  message?: string;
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
 * and those left go with the first message. Sent in the background (MIN-1333),
 * from the keyboard, the conversation starts without opening: the composer
 * stays, empty, for the next one. With no computer of the account able to run it, the composer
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
  /**
   * Sends `initialMessage` as soon as it can, instead of leaving it to send;
   * "checking" while the surface still reads whether it may. Until it leaves,
   * the composer stays empty rather than show a message it is about to lose.
   */
  autoSend?: boolean | "checking";
  /** The files `autoSend` sends with it. */
  initialAttachments?: ResourceInput[];
  /** What the person has in front of them: the page's context, or the record the conversation is about. */
  pageContext?: AssistantPageContext | null;
  /** Opens without the project's folder, as chosen where its message was written (MIN-1308). */
  initialWithoutFolder?: boolean;
  /**
   * Takes the message instead of starting it here: the issue's Code tab
   * hands it to the assistant, where the conversation goes on. A message sent
   * in the background starts here all the same.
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
  const tWorkflows = useTranslations("Workflows");
  const attachProps = useCodeAttachProps();
  const client = useQueryClient();
  const { projects: allProjects } = useProjects();
  const [adding, setAdding] = useState(false);
  const machineName = useCodeMachineName();
  const [folderLeft, leaveFolder] = useWithoutFolderChoice(memoryKey, projectId, initialWithoutFolder);
  const [problem, setProblem] = useState<CodeStartProblemState | null>(null);
  // A failed start says nothing about the project picked after it.
  const [problemProject, setProblemProject] = useState(projectId);
  if (problemProject !== projectId) {
    setProblemProject(projectId);
    setProblem(null);
  }
  // A start in flight survives the composer: switching to Chat and back shows it again.
  const memory = useCodeComposerMemory();
  // A message prepared elsewhere with its workflow opens as the pill and the person's words (MIN-1284).
  const [opened] = useState(() => openWorkflowMessage(initialMessage ?? ""));
  // About to leave on its own (`autoSend`): kept out of the composer, unless the person already wrote in it.
  const [held, setHeld] = useState(() => autoSend !== false && !!initialMessage?.trim()
    && (memoryKey === null || memory?.drafts.get(memoryKey) === undefined));
  const kept = useKeptCodeDraft(memoryKey, held ? undefined : opened.request || undefined);
  const [workflow, attachWorkflow] = useAttachedWorkflow(memoryKey, opened.use);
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
  // What the composer holds when a background start ends, long after the render that sent it.
  const composerEmpty = useRef(true);
  const startingNow = useRef(false);
  useEffect(() => {
    startingNow.current = pending !== null;
  }, [pending]);
  // Build's kind goes with the first message sent, not with those written after it.
  const firstTurnKind = useRef(initialTurnKind);
  // Typed anywhere in the assistant, a burst goes to this composer.
  useShellComposerSlot(inputRef);
  useComposerFocusOnOpen(inputRef, focusOnOpen);
  // What belongs to a project does not follow the person to another.
  const changeProject = onProjectChange && ((next: string | null) => {
    if (workflow?.kind === "create") attachWorkflow(next === null ? null : { kind: "create", projectId: next });
    else if (workflow && !(workflow.kind === "follow" && isBuiltinWorkflowId(workflow.id))) attachWorkflow(null);
    onProjectChange(next);
  });
  const settings = useCodeStartSettings({
    projectId, projects, onProjectChange: changeProject, origin, fromFork, folderLeft, leaveFolder, starting: pending,
    onChange: () => setProblem(null), onAddMachine: () => setAdding(true),
  });
  const {
    machine, bridge, local, remoteDevice, project, statuses, installed, cli, selected, accountId, capabilities, choice, fast,
    permissionMode, repoLoaded, canLeaveFolder, withoutFolder, worktree, blocked,
  } = settings;

  const context = useMemo(() => newCodeContext(pageContext, projectId), [pageContext, projectId]);
  const [ignoredContext, toggleContext] = useIgnoredCodeContext(memoryKey);
  const chips = useMemo(() => contextChips(context, {
    t: tAssistant, project: (id) => allProjects.find((candidate) => candidate.id === id),
  }), [context, tAssistant, allProjects]);
  // Empty rather than absent once every pill is off: the agent is then told of none.
  const sentContext = () => applyContextSelection(context, ignoredContext) ?? {};
  const clearSelection = useOptionalAssistantPanelActions()?.clearSelectionContext;

  const pickWorkflow = useCallback((use: WorkflowUse) => {
    attachWorkflow(use);
    inputRef.current?.focus();
  }, [attachWorkflow]);
  const commands = useComposerCommands(capabilities, projectId, pickWorkflow);
  // The same "@" as Numo's composer: the CLI reads each mention's id (cli-message.ts).
  const mentions = useNumoMentionables(projectId);

  const shownProblem: { reason: CodeCommandFailure | "signed_out" | "folder_required"; message?: string } | null =
    // A model to choose is said by the picker itself.
    blocked && blocked !== "no_model" ? { reason: blocked } : problem;
  const starting = pending !== null;
  // The composer looks the same from the moment the message is about to leave until it has.
  const leaving = starting || (held && blocked === null);
  // Without its folder here, the project says so in the app's empty state, above what the view lists.
  const missingProjectId = local && !starting && shownProblem?.reason === "no_repo" ? projectId : null;
  const repoMissing = missingProjectId !== null;
  const doWithoutFolder = canLeaveFolder ? () => {
    leaveFolder(true);
    setProblem(null);
  } : undefined;

  const start = async (text: string, resources: ResourceInput[] = [], background = false) => {
    if (!cli || (!text.trim() && !workflow) || starting) return;
    const files = codeMessageFiles(resources);
    const attached = sentContext();
    const sent = codePendingMessage(workflow ? buildWorkflowPrompt(workflow, text) : text, new Date(), files, attached);
    if (workflow?.kind === "follow") {
      const builtin = isBuiltinWorkflowId(workflow.id);
      // A project's own name is its team's, not ours to count.
      trackEvent("workflow_used", { origin: builtin ? "minddy" : "project", name: builtin ? workflow.id : null });
    }
    // Nothing chosen: the standard level, rather than the CLI's own default.
    const chosen = {
      model: choice.model, effort: choice.effort ?? codeDefaultEffort(codeModelOf(capabilities, choice.model)), fast,
    };
    const starts = { ...sent, cli, choice: chosen, permissionMode, accountId };
    const turnKind = firstTurnKind.current;
    const progress = background ? toast.loading(t("backgroundStarting")) : undefined;
    if (background) {
      firstTurnKind.current = null;
      attachWorkflow(null);
      // A quoted passage goes once, and the next message may leave before this one has started.
      if (attached.selection) clearSelection?.();
    } else {
      setPending(starts);
    }
    setProblem(null);
    const request = {
      projectId, origin, issueId, pullRequestId, branch, fromFork, worktree, withoutFolder, cli,
      cliVersion: selected?.version ?? null,
      model: chosen.model,
      effort: chosen.effort,
      fastMode: chosen.fast,
      permissionMode,
      accountId,
      turnKind: turnKind ?? "work",
      message: sent.text,
      sentAt: sent.at,
      attachments: files,
      context: attached,
    };
    const result = local && bridge ? await startCodeSession(bridge, request)
      : machine.chosenId ? await startCodeSessionOn(machine.chosenId, request, background ? undefined : (cloning) => {
        setPending({ ...starts, cloning });
        // Another composer may show this start by now.
        for (const listener of memory?.listeners ?? []) listener();
      })
      : { ok: false as const, reason: "device_offline" as const };
    if (result.ok && background) {
      seedCodeSession(client, result.session);
      void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
      if (issueId) void client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(issueId) });
      toast.success(t("backgroundStarted"), { id: progress });
      return;
    }
    if (result.ok) {
      setPending(null);
      // The next conversation starts from the page's context again, and a quoted passage goes once.
      if (memoryKey !== null) memory?.ignoredContext.delete(memoryKey);
      leaveFolder(false);
      attachWorkflow(null);
      if (attached.selection) clearSelection?.();
      seedCodeSession(client, result.session);
      onStarted(result.session, sent);
      return;
    }
    const failure = { reason: result.reason, ...(result.message ? { message: result.message } : {}) };
    const sayFailed = () => toast.error(failure.reason === "clone_failed" ? t("cloneFailedShort") : t("startFailed", { cli: CODE_AGENT_CLI_LABELS[cli] }), {
      id: progress,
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
    if (background) {
      // The composer went on to another message, or is gone: this one is offered where the person is.
      if (!inputRef.current || !composerEmpty.current || startingNow.current) {
        if (result.sessionId) onFailed?.(result.sessionId);
        sayFailed();
        return;
      }
      toast.dismiss(progress);
      firstTurnKind.current = turnKind;
      attachWorkflow(workflow);
    }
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
    sayFailed();
  };

  /** The surface that takes the message starts the conversation with it, workflow included. */
  const handOff = (text: string, resources: ResourceInput[]) => {
    onSend?.(workflow ? buildWorkflowPrompt(workflow, text) : text, resources, sentContext(), withoutFolder);
    attachWorkflow(null);
  };

  // Sent on its own (`autoSend`), once this composer could send it: the CLI
  // known, signed in, the project's folder there or done without. A blocked start has the
  // message written in, as without it: once lifted, it leaves as the person left it there.
  const autoReady = autoSend === true && !!initialMessage?.trim() && !!cli && statuses !== null && blocked === null
    && repoLoaded && (machine.chosenId !== null || bridge !== null) && !starting;
  const autoSent = useRef(false);
  // The prepared message's files, which the composer does not hold: they go with the first message it sends.
  const carried = useRef(autoSend === false ? undefined : initialAttachments);
  const sendWritten = (text: string, resources: ResourceInput[], background = false) => {
    const files = [...carried.current ?? [], ...resources];
    carried.current = undefined;
    void start(text, files, background);
  };
  useEffect(() => {
    if (!autoReady || autoSent.current || !initialMessage) return;
    autoSent.current = true;
    if (!held) {
      inputRef.current?.submit();
      return;
    }
    setHeld(false);
    // Kept as an empty draft: a composer mounted again while it starts does not write it back.
    inputRef.current?.fill("");
    carried.current = undefined;
    void start(opened.request, initialAttachments);
  }, [autoReady, initialMessage, held, opened, initialAttachments, start]);
  // Before the paint, so that a start blocked from the outset opens on its message.
  useLayoutEffect(() => {
    if (!held || blocked === null) return;
    setHeld(false);
    if (opened.request) inputRef.current?.fill(opened.request);
  }, [held, blocked, opened]);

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

  let dock: ReactNode;
  let startIntro: ReactNode = null;
  if (!statuses) {
    dock = <RowsSkeleton rows={2} className="gap-3 py-2" />;
  } else if (installed.length === 0 || !cli || !settings.agent) {
    dock = (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">{t("noCli")}</p>
        <Button asChild variant="outline" size="sm">
          <Link href={CODE_AGENTS_SETTINGS_HREF}>{t("openSettings")}</Link>
        </Button>
      </div>
    );
  } else {
    const agentPicker = settings.agent;
    const placePicker = settings.place;
    // Without the project's folder here, its empty state takes the place of the sentence.
    if (intro && project !== undefined && !repoMissing) {
      startIntro = workflow ? <WorkflowStartIntro use={workflow} projectId={projectId} />
        : <CodeStartIntro agent={agentPicker} place={placePicker} />;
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
        {starting ? null : <CodeMachineUpdate device={remoteDevice} />}
        <ChatInput
          ref={inputRef}
          className="px-0 py-0 pb-0"
          placeholder={workflow?.kind === "follow" ? tWorkflows("followPlaceholder") : t("composerPlaceholder", { cli: CODE_AGENT_CLI_LABELS[cli] })}
          // Its steps say what to do: a review of the recent changes needs no words.
          allowEmpty={workflow?.kind === "follow"}
          {...kept}
          onSend={(text, resources) => (onSend ? handOff(text, resources) : sendWritten(text, resources))}
          backgroundSend={{ label: t("backgroundSend"), onSend: (text, resources) => sendWritten(text, resources, true) }}
          onEmptyChange={(empty) => {
            composerEmpty.current = empty;
          }}
          {...attachProps}
          contextSlot={(attachments: ChatInputContextAttachments) => (
            <AssistantContextBar
              // Sent, they show on the message.
              lead={leaving ? [] : workflowContextItems(workflow, () => attachWorkflow(null))}
              chips={leaving ? [] : chips}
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
          disabled={leaving}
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
          <div data-above-dock className="min-h-0 flex-1 overflow-y-auto">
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
