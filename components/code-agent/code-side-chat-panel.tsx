"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { ChatInput, type ChatInputHandle } from "@/components/assistant/chat-input";
import { ShellComposerSlotContext, useComposerFocusOnOpen } from "@/components/assistant/shell-composer-slot";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SidePanel, SidePanelContent, SidePanelHeader, SidePanelTitle } from "@/components/ui/side-panel";
import { Spinner } from "@/components/ui/spinner";
import { TruncatedText } from "@/components/ui/truncated-text";
import { codeAccountsOf, codeAgentName, declaredCodeAccounts } from "@/lib/code-agent/accounts";
import { useSeenCodeSessions } from "@/lib/code-agent/code-activity";
import { codePendingMessage, seedCodeSession, type CodePendingMessage } from "@/lib/code-agent/pending-message";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import { codeMessageFiles } from "@/lib/code-agent/send-files";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { startCodeSession, startCodeSessionOn } from "@/lib/code-agent/start-session";
import { useCodeBridge, useCodeClis, useCodeDeviceId } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachines } from "@/lib/code-agent/use-code-machines";
import { useCodeSideChats } from "@/lib/code-agent/use-code-side-chats";
import { sideChatsQueryKey } from "@/lib/query-keys";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import type { ResourceInput } from "@/lib/types";
import { codeSessionQuery, type CodeStartProblem as StartProblem } from "@/lib/use-code-session";
import { cn } from "@/lib/utils";
import { CodeUnreadDot } from "./code-activity-signal";
import { CodeChat } from "./code-chat";
import { CODE_COLUMN } from "./code-column";
import { CodePendingThread, useCodeAttachProps } from "./code-composer";
import { useKeptCodeDraft } from "./code-composer-memory";
import { CodePullRequestSlotContext } from "./code-create-pull-request";
import { CodeErrorMessage } from "./code-messages";
import { useCodeSessionActions } from "./code-session-actions";
import { CodeStartProblem } from "./code-start-problem";

const SAFE_BOTTOM = "max-[479px]:pb-[max(1rem,var(--mobile-sheet-safe-bottom,env(safe-area-inset-bottom)))]";

/**
 * The side chats of a conversation (MIN-1279), in a panel over it and nowhere
 * else: their list over the composer that starts one, or the one being read.
 */
export function CodeSideChatPanel({ mainId, shown, onShow, onClose }: {
  mainId: string;
  /** Null while the panel is closed; `sessionId` null for the list. */
  shown: { sessionId: string | null } | null;
  onShow: (mainId: string, sideChatId: string | null) => void;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const main = useQuery({
    ...codeSessionQuery(client, mainId),
    // The chat under the panel reads it.
    enabled: false,
  }).data?.session;
  return (
    <SidePanel open={shown !== null && main !== undefined} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SidePanelContent className="w-(--assistant-panel-width) max-w-[calc(100vw-2rem)]" aria-describedby={undefined}>
        {shown && main ? (
          // The header's pull request and the page's typing belong to the main conversation.
          <CodePullRequestSlotContext.Provider value={null}>
            <ShellComposerSlotContext.Provider value={null}>
              <SideChats main={main} openId={shown.sessionId} onShow={(sideChatId) => onShow(mainId, sideChatId)} />
            </ShellComposerSlotContext.Provider>
          </CodePullRequestSlotContext.Provider>
        ) : null}
      </SidePanelContent>
    </SidePanel>
  );
}

function SideChats({ main, openId, onShow }: {
  main: CodeSession;
  openId: string | null;
  onShow: (sideChatId: string | null) => void;
}) {
  const t = useTranslations("CodeAgent");
  const tc = useTranslations("Common");
  const tAssistant = useTranslations("Assistant");
  const query = useCodeSideChats(main.id);
  const sideChats = useSeenCodeSessions(query.data);
  // The message one was just started with, until its thread shows it.
  const [started, setStarted] = useState<{ sessionId: string; pending: CodePendingMessage } | null>(null);
  // Where the person went in the panel, which the view follows; null as the panel opens, since it slides in itself.
  const [moved, setMoved] = useState<"in" | "back" | null>(null);
  const enters = moved && cn("animate-in fade-in-0 duration-200 ease-out", moved === "in" ? "slide-in-from-right-6" : "slide-in-from-left-6");
  const show = (sideChatId: string | null) => {
    setMoved(sideChatId === null ? "back" : "in");
    onShow(sideChatId);
  };
  const open = openId === null ? undefined : sideChats?.find((session) => session.id === openId);
  const { actionsFor, dialogs } = useCodeSessionActions({ onDeleted: () => show(null) });
  const actions = open ? actionsFor(open).filter(({ id }) => id === "code-session-rename" || id === "code-session-delete") : [];

  return (
    <>
      <SidePanelHeader className="items-center border-b-0 pt-4 pb-2" actions={actions.length > 0 ? (
        <DropdownMenu>
          <AppTooltip label={tAssistant("conversationActions")}>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="-mt-1 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={tAssistant("conversationActions")}>
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
              </Button>
            </DropdownMenuTrigger>
          </AppTooltip>
          <DropdownMenuContent align="end">
            {actions.map((action) => (
              <DropdownMenuItem key={action.id} variant={action.variant} disabled={action.disabled} onSelect={() => action.onSelect?.()}>
                {action.icon}
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}>
        {/* As tall with the back button as without it: the title stays on its line. */}
        <div key={openId} className={cn("flex min-h-8 min-w-0 items-center gap-2 max-[479px]:min-h-11", enters)}>
          {openId !== null ? (
            <Button type="button" variant="ghost" size="icon-sm" className="-ml-2 shrink-0" aria-label={tc("back")} onClick={() => show(null)}>
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            </Button>
          ) : null}
          <SidePanelTitle className="min-w-0">
            <TruncatedText text={openId === null ? t("sideChats") : open?.title ?? t("sideChat")} className="block truncate" />
          </SidePanelTitle>
        </div>
      </SidePanelHeader>
      <div key={openId} className={cn("flex min-h-0 flex-1 flex-col", enters)}>
        {openId !== null ? (
          <CodeChat sessionId={openId} main={main} focusOnOpen className="min-h-0 flex-1"
            pendingMessage={started?.sessionId === openId ? started.pending : null} />
        ) : (
          <SideChatStart main={main} sideChats={sideChats} failed={query.isError} onOpen={show}
            onStarted={(session, pending) => {
              setStarted({ sessionId: session.id, pending });
              // Its first message is already on screen: nothing moves.
              setMoved(null);
              onShow(session.id);
            }} />
        )}
      </div>
      {dialogs}
    </>
  );
}

/** The list, and the composer whose first message starts another side chat, with the main conversation's settings. */
function SideChatStart({ main, sideChats, failed, onOpen, onStarted }: {
  main: CodeSession;
  sideChats: readonly CodeSession[] | undefined;
  failed: boolean;
  onOpen: (sideChatId: string) => void;
  onStarted: (session: CodeSession, pending: CodePendingMessage) => void;
}) {
  const t = useTranslations("CodeAgent");
  const client = useQueryClient();
  const bridge = useCodeBridge();
  const remote = useCodeDeviceId() !== main.deviceId;
  // As in the main conversation: nothing starts on a computer that is not there.
  const machines = useCodeMachines({ enabled: remote, precise: true });
  const checking = remote && !machines.loaded;
  const { statuses } = useCodeClis();
  const accounts = remote ? declaredCodeAccounts(machines.online(main.deviceId)?.accounts, main.cli)
    : codeAccountsOf(statuses?.find((status) => status.cli === main.cli));
  const offline = remote && machines.loaded && machines.online(main.deviceId) === null;
  const attachProps = useCodeAttachProps();
  const input = useRef<ChatInputHandle>(null);
  const keptDraft = useKeptCodeDraft(`side-chat:${main.id}`);
  const [pending, setPending] = useState<CodePendingMessage | null>(null);
  const [problem, setProblem] = useState<StartProblem | null>(null);

  useComposerFocusOnOpen(input, true);

  const start = async (text: string, resources: ResourceInput[]) => {
    if (!text.trim() || pending) return;
    const files = codeMessageFiles(resources);
    const sent = codePendingMessage(text, new Date(), files);
    setPending(sent);
    setProblem(null);
    const request = {
      // The server gives it the main conversation's project, place and work, whatever is said here.
      sideChatOf: main.id, projectId: main.projectId, withoutFolder: main.withoutFolder, origin: main.origin,
      issueId: main.issueId, pullRequestId: main.pullRequestId, cli: main.cli, cliVersion: main.cliVersion,
      sentAt: sent.at, branch: main.branch, model: main.model, effort: main.effort, fastMode: main.fastMode, permissionMode: main.permissionMode,
      turnKind: "work" as const, message: sent.text, attachments: files,
    };
    const result = remote ? await startCodeSessionOn(main.deviceId, request, (cloning) => setPending({ ...sent, cloning }))
      : bridge ? await startCodeSession(bridge, request)
      : { ok: false as const, reason: "device_offline" as const };
    setPending(null);
    if (!result.ok) {
      setProblem({ reason: result.reason, ...(result.message ? { message: result.message } : {}) });
      input.current?.fill(text);
      return;
    }
    seedCodeSession(client, result.session);
    client.setQueryData<CodeSession[]>(sideChatsQueryKey(main.id), (held) => [result.session,
      ...(held ?? []).filter((session) => session.id !== result.session.id)]);
    void client.invalidateQueries({ queryKey: sideChatsQueryKey(main.id) });
    onStarted(result.session, sent);
  };

  return (
    <>
      {pending ? <CodePendingThread pending={pending} /> : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {failed && !sideChats ? <div className={CODE_COLUMN}><CodeErrorMessage text={t("listLoadFailed")} /></div>
            : !sideChats ? <RowsSkeleton rows={3} className="gap-3 p-4" />
            : (
              <ul className="flex flex-col gap-1 px-3 py-1 max-[479px]:px-2">
                {sideChats.map((session) => <li key={session.id}><SideChatRow session={session} onOpen={() => onOpen(session.id)} /></li>)}
              </ul>
            )}
        </div>
      )}
      <div data-keyboard-dock className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4", SAFE_BOTTOM)}>
        {problem ? (
          <div className="animate-in fade-in-0 slide-in-from-bottom-2 duration-200 ease-out">
            <CodeStartProblem reason={problem.reason === "unsupported" ? "side_chat_unsupported" : problem.reason} message={problem.message}
              cli={main.cli} agentName={codeAgentName(main.cli, accounts, main.accountId)} opened projectId={main.projectId} remote={remote} onFixed={() => setProblem(null)} />
          </div>
        ) : null}
        {/* A message on its way keeps its composer, which takes its text back if it fails. */}
        {pending === null && checking ? null : pending === null && offline ? (
          <ChatInput key="offline" className="px-0 py-0 pb-0" placeholder={t("readOnlyDeviceOffline")} disabled autoFocus={false}
            onSend={() => false} {...attachProps} />
        ) : (
          <ChatInput key="start" ref={input} className="px-0 py-0 pb-0" {...keptDraft} disabled={pending !== null}
            placeholder={t("newSideChat")} onSend={(text, resources) => void start(text, resources)} {...attachProps} />
        )}
      </div>
    </>
  );
}

function SideChatRow({ session, onOpen }: { session: CodeSession; onOpen: () => void }) {
  const t = useTranslations("CodeAgent");
  const timeAgo = useTimeAgo();
  const status = shownCodeStatus(session, useLiveNow().getTime());
  return (
    <button type="button" onClick={onOpen}
      className="flex w-full min-w-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
      <TruncatedText text={session.title ?? t("sideChat")} className="min-w-0 flex-1 truncate" />
      {status === "running" ? <Spinner className="size-3.5 shrink-0" />
        : session.unread || status === "waiting_input" ? <CodeUnreadDot question={status === "waiting_input"} className="shrink-0" /> : null}
      <time dateTime={session.updatedAt} className="shrink-0 text-xs text-muted-foreground">
        {timeAgo(session.updatedAt)}
      </time>
    </button>
  );
}
