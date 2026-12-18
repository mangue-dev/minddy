"use client";

import { useMobileLayout } from "@/lib/use-mobile-layout";

import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { useMenuScrollFade } from "@/components/ui/menu-scroll-fade";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ChevronsLeftRightIcon, ChevronsRightLeftIcon, Cancel01Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  forwardRef,
  type ReactNode,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NumoIcon } from "@/components/numo-icon";
import { useTypeaheadTarget } from "@/lib/keyboard/typeahead";
import { switchAssistantMode } from "@/lib/assistant-mode-transition";
import { ShellComposerSlotContext, useShellComposers } from "./shell-composer-slot";
import { SecondarySidebar } from "@/components/secondary-sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  useAssistantBusy,
  useAssistantChatContext,
  useAssistantUnreadAwaitsAnswer,
  useAssistantUnreadResponseConversationId,
} from "@/lib/assistant-chat-context";
import { useCodeActivitySignals } from "@/lib/code-agent/code-activity";
import { AgentBeam } from "@/components/agent-beam";
import { LauncherUnreadDot } from "@/components/assistant/numo-launcher-icon";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import {
  type ChatInputContextAttachments,
  type ChatInputHandle,
} from "@/components/assistant/chat-input";
import { AssistantChatInput } from "@/components/assistant/assistant-chat-input";
import {
  ChatMessage,
  StreamingMessage,
} from "@/components/assistant/chat-message";
import { AskUserCard } from "@/components/assistant/ask-user-card";
import { WorkAccordion } from "@/components/assistant/work-accordion";
import {
  GeneratedFileCards,
  generatedFilesOf,
} from "@/components/assistant/generated-file-cards";
import { WorkEvents } from "@/components/assistant/work-events";
import { workEventsRevealKey, type WorkEvent } from "@/lib/work-event-groups";
import { liveSecretRevealKey } from "@/components/assistant/secret-callout";
import { toolCallItemsOf } from "@/lib/tool-call-view";
import { parseAskUserQuestions, type AskUserQuestion } from "@/lib/ask-user";
import {
  answersAskUser,
  buildAssistantBlocks,
  copyableMessageIds,
} from "@/lib/assistant-turns";
import { ConversationList } from "@/components/assistant/conversation-list";
import { AssistantContextBar } from "@/components/assistant/assistant-context-bar";
import {
  applyContextSelection,
  contextChips,
  SELECTION_CHIP_KEY,
  withPinnedContext,
} from "@/lib/assistant-context";
import { useNumoMentionables } from "@/lib/use-numo-mentionables";
import { numoCitations, numoCitedMentions } from "@/lib/numo-cited-mentions";
import { useRepositorySkills } from "@/lib/use-repository-skills";
import { MentionLinksProvider } from "@/components/mention-links";
import { useProjects } from "@/lib/projects-context";
import type {
  AssistantChatRequest,
  AssistantMention,
  AssistantMessage,
  AssistantPageContext,
  AssistantPinnedContext,
  AssistantSkillSelection,
} from "@/lib/assistant-types";
import type { ResourceInput } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Link from "@/components/app-link";
import { useAiSurfaceAvailability } from "@/lib/use-ai-surface-availability";
import { ReasoningBlock, ThinkingStep } from "@/components/agent/reasoning-block";
import { WatchProposalCard, watchProposalsOf } from "@/components/assistant/watch-proposal-card";
import { assistantMessageReasoning } from "@/lib/assistant-reasoning";
import { SidebarFilterField } from "@/components/sidebar-filter-field";
import { SIDEBAR_HEADER_ACTION_CLASS } from "@/lib/sidebar-control-styles";
import { assistantStarterPage } from "@/lib/assistant-starters";
import { AssistantStarterList } from "@/components/assistant/assistant-starter-list";
import { useScrollFade } from "@/lib/use-scroll-fade";

export type AssistantDisplayMode = "compact" | "expanded";

export interface AssistantShellHandle {
  /** Send a message. `projectId` null = global mode. The remaining options
   * apply only to this send: page context for contextual openings, plus the
   * mentions and attachments from a composer outside this shell
   * (such as home). An absent `pageContext` uses the shell context. */
  sendMessage: (
    projectId: string | null,
    message: string,
    options?: {
      pageContext?: AssistantPageContext | null;
      mentions?: AssistantMention[];
      attachments?: ResourceInput[];
      skills?: AssistantSkillSelection[];
      intent?: AssistantChatRequest["intent"];
    },
  ) => void;
  /** Pre-fill the composer without sending. */
  fill: (text: string) => void;
  /** Put the caret in the composer without changing its draft. */
  focus: () => void;
  /** Start a new conversation, as the header's new-conversation button does. */
  newConversation: () => void;
}

export interface AssistantShellProps {
  /** null = global assistant (no project context). */
  projectId: string | null;
  /** Optional mobile-only secondary label next to the sidebar toggle. */
  mobileSubtitle?: string;
  /** Tighten the layout for narrow surfaces like the global FAB panel. */
  compact?: boolean;
  /** Current panel display mode. The conversation column keeps the
   *  page content width (`max-w-content`) in both modes; in "expanded" the toolbar toggle shows the collapse icon. */
  displayMode?: AssistantDisplayMode;
  /** Toggles compact ⇄ expanded from the compact-header toolbar (desktop). */
  onToggleDisplayMode?: () => void;
  /** When provided, renders a close (X) button in the compact header. */
  onClose?: () => void;
  /** What the user is currently viewing — rides on every message sent from
   *  this shell so Numo can resolve "this ticket". */
  pageContext?: AssistantPageContext | null;
  /** Render one durable conversation inside another page without history chrome. */
  embeddedConversationId?: string | null;
  /** False while the panel closes or prepares another conversation. */
  visible?: boolean;
  /**
   * The shell is on screen, whichever mode it shows: what is typed in it
   * goes to the composer shown, Numo's or a code conversation's. Defaults
   * to `visible`, which the panel turns off in Code mode.
   */
  onScreen?: boolean;
  /**
   * A page that holds the shell as its main view (Home, MIN-930) gives it
   * its own controls: no history, expand, new-conversation or close header.
   */
  hideHeader?: boolean;
  /** Open on a new conversation instead of restoring the last one. */
  startFresh?: boolean;
  /** What an empty conversation shows (Home: the greeting and Numo's word). */
  intro?: ReactNode;
  /**
   * What stays on top of a conversation started under the intro, as it was
   * when the first message left (Home: Numo's word, as its first message).
   * Nothing stays when absent.
   */
  keptIntro?: ReactNode;
  /**
   * What stays above that conversation for as long as it is shown, even once
   * its stored opening replaces `keptIntro` (Home: the greeting, kept with
   * Numo's word). Nothing stays when absent.
   */
  keptHeader?: ReactNode;
  /**
   * Numo's Home summary shown under the intro (MIN-933): the first message
   * sent there carries it, and the server opens the conversation with it as
   * Numo's first message.
   */
  openingBriefId?: string | null;
  /**
   * Numo's text shown above the conversation without being one of its
   * messages (Home: its word). Its mentions lead the "@" menu with those of
   * Numo's replies (MIN-969).
   */
  citedByNumo?: string | null;
  /** Rows written for the user in place of the page's fixed suggestions; null keeps them. */
  starterItems?: ReadonlyArray<{ label: string; prompt: string }> | null;
  /** The written rows are still loading: show no row yet. */
  startersPending?: boolean;
  /**
   * On a phone, hide the suggestion rows while the composer has the focus
   * (Home): with the keyboard up they took the room right above it, between
   * the field and the conversation.
   */
  hideStartersWhileComposing?: boolean;
  /** Shown instead of the "no AI provider" screen (Home keeps its greeting). */
  unavailableFallback?: ReactNode;
  /**
   * Shown under the composer while the conversation is empty (Routines home,
   * MIN-983: the example routines). The composer then follows the intro
   * instead of sitting at the bottom, and the page scrolls as one.
   * The first message replaces both with the conversation.
   */
  afterComposer?: ReactNode;
  /** The composer's placeholder in place of Numo's default one. */
  composerPlaceholder?: string;
  /** `false`: the empty composer does not take the focus on mount. */
  autoFocusComposer?: boolean;
  /** The code agent's conversations beside Numo's, in the panel (MIN-1132). */
  code?: AssistantCodeMode | null;
}

/**
 * The panel's Code mode. While it is active the header's history and
 * new-conversation buttons act on the code agent's conversations, and `pane`
 * takes the place of Numo's; the composer's draft waits in its provider.
 */
export interface AssistantCodeHistoryList {
  close: () => void;
  query: string;
  onVisibleCountChange: (count: number) => void;
}

export interface AssistantCodeMode {
  active: boolean;
  /** Null when only Code is available: the account has no AI for Numo. */
  onActiveChange: ((active: boolean) => void) | null;
  /**
   * The code conversations, in the header's conversations popover, under its
   * filter field: `close` closes it once one is opened, `query` is what the
   * field holds, and the list reports how many conversations it shows. Null
   * when this viewer has none to list.
   */
  history: ((list: AssistantCodeHistoryList) => ReactNode) | null;
  /** Null where no conversation can start: outside the desktop app. */
  onNew: (() => void) | null;
  pane: ReactNode;
}

export const AssistantShell = forwardRef<
  AssistantShellHandle,
  AssistantShellProps
>(function AssistantShell(
  {
    projectId,
    mobileSubtitle,
    compact = false,
    displayMode = "compact",
    onToggleDisplayMode,
    onClose,
    pageContext = null,
    embeddedConversationId = null,
    visible = true,
    onScreen = visible,
    hideHeader = false,
    startFresh = false,
    intro = null,
    keptIntro = null,
    keptHeader = null,
    openingBriefId = null,
    citedByNumo = null,
    starterItems = null,
    startersPending = false,
    hideStartersWhileComposing = false,
    unavailableFallback = null,
    afterComposer = null,
    composerPlaceholder,
    autoFocusComposer = true,
    code = null,
  },
  ref
) {
  const isExpanded = displayMode === "expanded";
  // The conversation column is the page content width in both modes (MIN-983):
  // Home and the Routines home are pages like the others.
  const mobile = useMobileLayout() === true;
  // Its gutters sit inside the column: each width adds them back, so the
  // text itself is the page content width (`--content-width`). Literal
  // strings, for Tailwind.
  const convoColumn = compact
    ? "max-w-[calc(var(--content-width)+2rem)] px-4"
    : "max-w-[calc(var(--content-width)+1rem)] px-2 app-desktop:max-w-content app-desktop:px-0";
  const t = useTranslations("Assistant");
  const tc = useTranslations("Common");
  const tToolCall = useTranslations("ToolCall");
  const tSeed = useTranslations("Seed");
  const codeActive = code?.active === true;
  const aiAvailability = useAiSurfaceAvailability("assistant");

  // The controller and composer state live above both projections. Unmounting
  // this shell therefore moves the conversation without resetting it.
  const {
    state,
    sendMessage,
    loadConversation,
    reset,
    retry,
    reconnect,
    resend,
    abort,
    restoring,
    requestRestore,
    markResponseRead,
    pinned,
    setPinned,
  } = useAssistantChatContext();
  // The error card's one action: retry a failed turn, re-read a request the
  // connection loss hid, or send again a message minddy never received.
  const errorActionHandler = state.connectionIssue === "undelivered"
    ? { label: t("resend"), run: resend }
    : state.connectionIssue === "lost"
      ? { label: t("retry"), run: () => void reconnect() }
      : state.turnStatus === "retryable" || state.turnStatus === "failed"
        ? { label: t("retry"), run: () => void retry() }
        : null;
  const errorAction = errorActionHandler ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="shrink-0"
      onClick={errorActionHandler.run}
    >
      {errorActionHandler.label}
    </Button>
  ) : null;
  const chatInputRef = useRef<ChatInputHandle>(null);
  const shellRootRef = useRef<HTMLDivElement>(null);
  // Numo's composer, or the code conversation's the pane registers (shell-composer-slot.tsx).
  const { register: registerCodeComposer, shown: shownComposer } = useShellComposers(chatInputRef, codeActive);
  // A burst typed in the shell goes to the composer it shows, Numo's or a
  // code conversation's; a single key stays a shortcut
  // (lib/keyboard/typeahead.ts). The expanded panel owns the screen; the
  // compact panel and an embedded conversation only take keys pressed while
  // the focus is inside them. With no composer shown (a code conversation
  // read by another member, a question waiting), keys stay shortcuts.
  useTypeaheadTarget(onScreen && (visible || codeActive) ? {
    accepts: (target) =>
      shownComposer() !== null && (
        (isExpanded && !embeddedConversationId) ||
        (target instanceof Node && !!shellRootRef.current?.contains(target))
      ),
    type: (text) => shownComposer()?.append(text),
  } : null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [visibleConversationCount, setVisibleConversationCount] = useState(0);
  // Code mode filters its own list: a query typed for one never hides the other's.
  const [codeHistoryQuery, setCodeHistoryQuery] = useState("");
  const [visibleCodeCount, setVisibleCodeCount] = useState(0);
  // The popover's list fades at an edge that hides conversations, with a chevron
  // there. Not on a phone: the list is a sheet there, with its own edge fade.
  const historyFade = useMenuScrollFade<HTMLDivElement>();

  useEffect(() => {
    if (embeddedConversationId) {
      if (state.conversationId !== embeddedConversationId) {
        void loadConversation(embeddedConversationId, null);
      }
      return;
    }
    // Also for a fresh start: the new conversation is a choice, which the
    // restore never replaces, and the restore marks the session restored.
    requestRestore();
  }, [embeddedConversationId, loadConversation, requestRestore, state.conversationId]);
  useEffect(() => {
    if (!visible || restoring || state.status !== "idle" || !state.conversationId) return;
    if (embeddedConversationId && embeddedConversationId !== state.conversationId) return;
    markResponseRead(state.conversationId);
  }, [visible, restoring, state.status, state.conversationId, embeddedConversationId, markResponseRead]);

  // Portal target for the history popover. When the shell lives inside a modal
  // Sheet/Dialog, Radix's `react-remove-scroll` blocks wheel/touch scrolling on
  // anything portaled to <body> (outside its allowed subtree). Resolving the
  // enclosing sheet-content node and portaling the popover into it keeps the
  // list scrollable. Falls back to <body> when there's no sheet ancestor.
  const [historyContainer, setHistoryContainer] = useState<HTMLElement | null>(
    null
  );
  const historyAnchorRef = useCallback((node: HTMLDivElement | null) => {
    setHistoryContainer(
      node
        ? (node.closest('[data-slot="sheet-content"]') as HTMLElement | null)
        : null
    );
  }, []);

  // ── Context: what Numo sees ────────────────────────────────────────────
  // The page's ambient context, plus the scope (the current project, itself
  // a context) and what the user pins from the @ button. A pill the user
  // turns off stays on screen and only leaves the sent context:
  // `applyContextSelection` sorts that out once, at send time.
  const { projects } = useProjects();
  const [disabledKeys, setDisabledKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const fullContext = useMemo(
    () => withPinnedContext(pageContext, { scopeProjectId: projectId, pinned }),
    [pageContext, projectId, pinned],
  );

  const resolveProject = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects],
  );

  const chips = useMemo(
    () => contextChips(fullContext, { t, project: resolveProject }),
    [fullContext, t, resolveProject],
  );

  // A new conversation starts from the page's context, without the previous
  // conversation's pins or turned-off pills.
  const resetContextSelection = useCallback(() => {
    setPinned([]);
    setDisabledKeys(new Set());
  }, [setPinned]);

  const toggleChip = useCallback((key: string) => {
    setDisabledKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  // The quoted selection lives in the panel's session context, not in the
  // pins: removing its pill drops it there.
  const panelActions = useOptionalAssistantPanelActions();
  const clearSelectionContext = panelActions?.clearSelectionContext;

  const removePinned = useCallback((key: string) => {
    if (key === SELECTION_CHIP_KEY) {
      clearSelectionContext?.();
      return;
    }
    setPinned((prev) =>
      prev.filter((item) => `pinned:${item.kind}:${item.id}` !== key),
    );
  }, [setPinned, clearSelectionContext]);

  const addPinned = useCallback((item: AssistantPinnedContext) => {
    setPinned((prev) =>
      prev.some((p) => p.kind === item.kind && p.id === item.id)
        ? prev
        : [...prev, item],
    );
  }, [setPinned]);

  // “@” mentions in the text: the list loads on the first “@” typed, then
  // stays cached.
  const messageReferences = useMemo(() => state.messages.flatMap((message) => [
    ...(Array.isArray(message.metadata?.mentions) ? message.metadata.mentions as AssistantMention[] : []),
    ...(message.context?.pinned ?? []).map(({ kind, ...item }) => ({ ...item, type: kind })),
  ]), [state.messages]);
  const { mentionables: catalog, links, onMentionQuery } = useNumoMentionables(projectId, messageReferences);
  // What Numo cited leads the "@" menu (MIN-969): its latest reply first,
  // then the earlier ones, then the word Home opens with.
  const locale = useLocale();
  const citations = useMemo(() => numoCitations([
    ...state.messages.flatMap((message) => (message.role === "assistant" && message.content ? [message.content] : [])).reverse(),
    citedByNumo,
  ]), [state.messages, citedByNumo]);
  const mentionables = useMemo(
    () => numoCitedMentions(catalog, citations, locale),
    [catalog, citations, locale],
  );

  // Read by the send handlers without stale closures. The host may set the
  // context the same tick it dispatches a one-shot send, so the imperative
  // sendMessage also takes an explicit override to avoid that race.
  // The effective context (scope + pins − turned-off pills) is what goes
  // with the message and stays on its bubble.
  const effectiveContext = useMemo(
    () => applyContextSelection(fullContext, disabledKeys),
    [fullContext, disabledKeys],
  );
  const effectiveContextRef = useRef(effectiveContext);
  useEffect(() => {
    effectiveContextRef.current = effectiveContext;
  }, [effectiveContext]);

  // Expose imperative controls to the host page (URL-param driven flows).
  useImperativeHandle(
    ref,
    () => ({
      sendMessage: (pid, msg, opts) =>
        !aiAvailability.loading && !aiAvailability.available
          ? undefined
          : sendMessage(pid, msg, {
              pageContext:
                opts?.pageContext !== undefined
                  ? opts.pageContext
                  : effectiveContextRef.current,
              ...(opts?.mentions?.length ? { mentions: opts.mentions } : {}),
              ...(opts?.attachments?.length
                ? { attachments: opts.attachments }
                : {}),
              ...(opts?.skills?.length ? { skills: opts.skills } : {}),
              ...(opts?.intent ? { intent: opts.intent } : {}),
            }),
      fill: (text) => chatInputRef.current?.fill(text),
      focus: () => chatInputRef.current?.focus(),
      newConversation: () => {
        reset();
        resetContextSelection();
        setRefreshKey((k) => k + 1);
        setKept(null);
      },
    }),
    [aiAvailability.available, aiAvailability.loading, sendMessage, reset, resetContextSelection]
  );

  // What stays on top of the conversation sent from under the intro (see
  // `keptIntro`); `null` once a new conversation starts.
  const [kept, setKept] = useState<{
    node: ReactNode;
    header: ReactNode;
    conversationId: string | null;
  } | null>(null);
  const keptIntroRef = useRef<ReactNode>(keptIntro);
  keptIntroRef.current = keptIntro;
  const keptHeaderRef = useRef<ReactNode>(keptHeader);
  keptHeaderRef.current = keptHeader;
  const openingBriefRef = useRef<string | null>(openingBriefId);
  openingBriefRef.current = openingBriefId;
  const blankRef = useRef(true);
  blankRef.current = !state.conversationId && state.messages.length === 0;

  const handleSend = useCallback(
    (
      message: string,
      attachments: ResourceInput[] = [],
      mentions: AssistantMention[] = [],
      skills: AssistantSkillSelection[] = [],
      intent?: AssistantChatRequest["intent"],
    ) => {
      if (!aiAvailability.loading && !aiAvailability.available) return;
      const opening = blankRef.current ? openingBriefRef.current : null;
      if (blankRef.current) {
        setKept(keptIntroRef.current || keptHeaderRef.current
          ? { node: keptIntroRef.current, header: keptHeaderRef.current, conversationId: null }
          : null);
      }
      const sentContext = effectiveContextRef.current;
      sendMessage(sentContext?.projectId ?? null, message, {
        pageContext: sentContext,
        attachments,
        mentions,
        skills,
        intent,
        ...(opening ? { homeBriefId: opening } : {}),
      });
      // A quoted selection is asked about once. Unlike the page context, which
      // keeps riding on follow-ups while the session stays on that page, and
      // the pins, which the user removes by hand, the selection belongs to
      // the message written about it: it stays on that message (its badge,
      // and Numo's history) but is not silently re-sent with unrelated
      // follow-ups. "Ask Numo" on a new selection attaches it again.
      if (sentContext?.selection) clearSelectionContext?.();
    },
    [aiAvailability.available, aiAvailability.loading, sendMessage, clearSelectionContext]
  );

  const repositorySkills = useRepositorySkills(
    projectId,
    state.conversationId,
  );

  // An answer from the ask_user question card (MIN-86) is sent as a plain
  // user message: the tool result “awaiting_user_response” is already in the
  // history, and the loop resumes on the answer.
  const handleAnswer = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      handleSend(text);
    },
    [handleSend]
  );

  const handleSelectConversation = useCallback(
    (conversationId: string, conversationProjectId: string | null) => {
      loadConversation(conversationId, conversationProjectId);
    },
    [loadConversation]
  );

  const handleNewConversation = useCallback(() => {
    reset();
    resetContextSelection();
    setRefreshKey((k) => k + 1);
    setKept(null);
  }, [reset, resetContextSelection]);

  const isStreaming =
    state.status === "streaming" || state.status === "executing_tool";
  const isGeneratingServer = state.status === "generating_server";
  const isBusy = isStreaming || isGeneratingServer;

  // Home opens on a new conversation when it mounts (MIN-930); the one before
  // stays in the history. Tabs keep Home mounted behind an <Activity>, which
  // re-runs its effects each time it is shown again: the conversation must
  // survive that, so it stays until the page reloads or "New conversation"
  // is pressed. The ref outlives the hidden phases, so the reset runs once
  // per mounted shell. A conversation with a turn still running is left as
  // it is: starting over would cut it off. The reset is silent: Home opening
  // is not the user asking for a new conversation.
  const freshStartRef = useRef({ startFresh, isBusy, reset, resetContextSelection });
  freshStartRef.current = { startFresh, isBusy, reset, resetContextSelection };
  const freshStarted = useRef(false);
  useEffect(() => {
    const current = freshStartRef.current;
    if (freshStarted.current) return;
    freshStarted.current = true;
    if (!current.startFresh || current.isBusy) return;
    current.reset({ silent: true });
    current.resetContextSelection();
    setRefreshKey((k) => k + 1);
    setKept(null);
  }, []);

  // The kept intro tops the conversation sent from under the intro, from the
  // moment the message leaves (its id comes later) and for as long as that
  // conversation is shown. It is captured then: a later version of what the
  // host passes does not rewrite the conversation's opening.
  useEffect(() => {
    if (kept && kept.conversationId === null && state.conversationId) {
      setKept({ ...kept, conversationId: state.conversationId });
    }
  }, [kept, state.conversationId]);
  // Once the stored messages load, the summary is among them (MIN-933): it
  // is not shown a second time on top.
  const storedOpening = state.messages.some((message) =>
    message.role === "assistant" && typeof message.metadata?.home_brief === "string");
  const keptShown = kept !== null &&
    (kept.conversationId === null || kept.conversationId === state.conversationId);
  const keptOnTop = keptShown && !storedOpening;
  // One announcement per reply, once it has ended (see the log below).
  const [replyStatus, setReplyStatus] = useState("");
  const wasBusy = useRef(isBusy);
  useEffect(() => {
    if (wasBusy.current && !isBusy) setReplyStatus(t("replyAnnouncement"));
    else if (isBusy) setReplyStatus("");
    wasBusy.current = isBusy;
  }, [isBusy, t]);
  const hasMessages = state.messages.length > 0 || isBusy;
  // With content under the composer, the empty page scrolls as one and fades
  // at the edge that still hides some of it, over the same size as
  // `PageScroll`. That component is not used here because this element is the
  // chat area itself, which only scrolls while it has no conversation.
  const pageScrolls = !!afterComposer && !hasMessages;
  const pageFade = useScrollFade<HTMLDivElement>("y", "var(--page-scroll-fade)");
  // The suggestions follow the page under the composer and step aside as soon
  // as the user starts writing their own message.
  const pathname = usePathname();
  const starterPage = assistantStarterPage(pathname, pageContext);
  const [composerEmpty, setComposerEmpty] = useState(true);
  // On a phone only in the Numo sheet: Home keeps its page clear.
  // Whether the composer holds the focus: with `hideStartersWhileComposing`,
  // a phone hides the rows as soon as the keyboard is up, before a letter.
  const [composing, setComposing] = useState(false);
  const hiddenWhileComposing = hideStartersWhileComposing && mobile && composing;
  const showStarters = !hasMessages && (!mobile || compact) && composerEmpty && !hiddenWhileComposing && !embeddedConversationId && !startersPending;

  // An open ask_user question: the last visible message is an assistant
  // message with an ask_user call, and Numo is idle, waiting for the answer.
  // Its card then replaces the composer and its line is hidden from the
  // thread. Questions from earlier turns stay in the thread, inert.
  const activeAskUser = useMemo((): {
    messageId: string;
    questions: AskUserQuestion[];
  } | null => {
    if (isBusy) return null;
    for (let i = state.messages.length - 1; i >= 0; i--) {
      const m = state.messages[i];
      if (m.role === "tool" || m.role === "system") continue;
      if (m.role !== "assistant" || !m.tool_calls?.length) return null;
      const call = m.tool_calls.find((c) => c.function.name === "ask_user");
      if (!call) return null;
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments);
      } catch {
        // Arguments the model got wrong: no card.
      }
      const questions = parseAskUserQuestions(args);
      return questions.length > 0 ? { messageId: m.id, questions } : null;
    }
    return null;
  }, [state.messages, isBusy]);

  // Skip questions: Numo receives an explicit user message and resumes.
  const handleSkipQuestions = useCallback(() => {
    handleSend(tToolCall("skippedQuestions"));
  }, [handleSend, tToolCall]);

  // Active seed proposal (MIN-173): use the same rule as an open question.
  // The last visible message contains `propose_backlog` while Numo is idle
  // because the tool yielded. Once another message follows, the proposal is
  // historical and the review card is no longer interactive.
  const activeSeedMessageId = useMemo((): string | null => {
    if (isBusy) return null;
    for (let i = state.messages.length - 1; i >= 0; i--) {
      const m = state.messages[i];
      if (m.role === "tool" || m.role === "system") continue;
      if (m.role !== "assistant" || !m.tool_calls?.length) return null;
      return m.tool_calls.some((c) => c.function.name === "propose_backlog")
        ? m.id
        : null;
    }
    return null;
  }, [state.messages, isBusy]);

  // The tickets were just created. Numo learns it from a user message, since
  // creating them was the user's action, and the conversation resumes there.
  // That message is also what retires the card, reloads included.
  const handleSeedCreated = useCallback(
    (created: number) => {
      handleSend(tSeed("createdReply", { count: created }));
    },
    [handleSend, tSeed]
  );

  // Answers to ask_user questions: the user message that follows a message
  // with an ask_user call is its answer. It has no bubble of its own; it shows
  // in the details of the ask_user line.
  const askUserReplies = useMemo(() => {
    const byMessageId = new Map<string, string>();
    const hiddenBubbleIds = new Set<string>();
    let prevVisible: (typeof state.messages)[number] | null = null;
    for (const m of state.messages) {
      if (m.role === "tool" || m.role === "system") continue;
      if (m.role === "user" && m.content && prevVisible && answersAskUser(prevVisible)) {
        byMessageId.set(prevVisible.id, m.content);
        hiddenBubbleIds.add(m.id);
      }
      prevVisible = m;
    }
    return { byMessageId, hiddenBubbleIds };
  }, [state.messages]);

  // The thread reads in turns: what Numo did before answering (narration,
  // tool calls) folds into a “Worked for X” accordion, and only the answer
  // stays visible below it.
  // A pending ask_user keeps the turn open: the pause is part of the same
  // turn (the question card replaces the composer below), so no second
  // accordion appears and the key stays stable across the answer.
  const blocks = useMemo(
    () =>
      buildAssistantBlocks(state.messages, {
        active: isBusy || Boolean(activeAskUser),
        pendingWork:
          state.activeToolCalls.length > 0 ||
          state.streamingContent.length > 0 ||
          Boolean(state.streamingReasoning),
      }),
    [
      state.messages,
      isBusy,
      activeAskUser,
      state.activeToolCalls.length,
      state.streamingContent.length,
      state.streamingReasoning,
    ]
  );

  // The thread only scrolls to the bottom on a user action: opening a
  // conversation or sending a message. While Numo writes it stays put, and
  // the scroll-to-bottom button of `<Conversation>` catches up on demand.
  const userMessageCount = useMemo(
    () => state.messages.filter((m) => m.role === "user").length,
    [state.messages],
  );
  const scrollAnchor = `${state.conversationId ?? "new"}:${userMessageCount}`;

  // The Copy button goes only on a turn's answer, the message left under the
  // folded “Worked for X” accordion. What is folded is intermediate work.
  const copyButtonIds = useMemo(() => copyableMessageIds(blocks), [blocks]);
  // Numo's latest answer keeps its Copy button visible without hovering. The
  // set is built in reading order, so its last id is that answer.
  const latestCopyId = useMemo(() => [...copyButtonIds].at(-1), [copyButtonIds]);

  // Inside a turn, a reminder's approval card is drawn under the answer by
  // the turn itself (`watchProposalsOutside`), not inside the folded work.
  const renderMessage = (
    msg: AssistantMessage,
    afterContent?: ReactNode,
    watchProposalsOutside = false,
  ) =>
    // Answer to an ask_user question: it is not displayed in a bubble, but in
    // the details of the question line (askUserReplies).
    askUserReplies.hiddenBubbleIds.has(msg.id) ? null : (
      <ChatMessage
        key={msg.id}
        message={msg}
        toolCallResults={state.toolCallResults}
        askUserHidden={msg.id === activeAskUser?.messageId}
        askUserAnswer={askUserReplies.byMessageId.get(msg.id)}
        seedLive={msg.id === activeSeedMessageId}
        onSeedCreated={handleSeedCreated}
        showCopyButton={copyButtonIds.has(msg.id)}
        pinCopyButton={msg.id === latestCopyId}
        afterContent={afterContent}
        watchProposalsOutside={watchProposalsOutside}
      />
    );

  const renderReasoning = (
    id: string,
    reasoning: ReturnType<typeof assistantMessageReasoning>,
  ) =>
    reasoning ? (
      <ReasoningBlock
        key={id}
        active={false}
        durationMs={reasoning.durationMs}
        text={reasoning.text}
      />
    ) : null;

  const sidebarFilter = {
    value: historyQuery,
    onChange: setHistoryQuery,
    placeholder: t("filterConversations", { count: visibleConversationCount }),
    clearLabel: tc("clearFilter"),
  };
  const newConversationButton = (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className={SIDEBAR_HEADER_ACTION_CLASS}
          aria-label={t("newConversation")}
          onClick={handleNewConversation}
        >
          <HugeiconsIcon icon={Add01Icon} className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t("newConversation")}</TooltipContent>
    </Tooltip>
  );
  const sidebarList = (
    <div className="p-2">
      <ConversationList
        activeConversationId={state.conversationId}
        onSelect={(id, convProjectId) => {
          handleSelectConversation(id, convProjectId);
          setMobileSidebarOpen(false);
        }}
        onNew={() => {
          handleNewConversation();
          setMobileSidebarOpen(false);
        }}
        refreshKey={refreshKey}
        query={historyQuery}
        onVisibleCountChange={setVisibleConversationCount}
      />
    </div>
  );

  // Compact-mode header: no permanent sidebar; conversations live in a
  // ResponsivePopover. The new-conversation and close buttons are grouped on the right.
  const compactHeader = compact && !embeddedConversationId && !hideHeader ? (
    <div
      ref={historyAnchorRef}
      data-mobile-sheet-header
      className="flex shrink-0 items-center gap-1 px-4 py-4"
    >
      <ResponsivePopover open={historyOpen} onOpenChange={setHistoryOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <ResponsivePopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("conversations")}
                data-mobile-sheet-lead
                disabled={codeActive && !code.history}
              >
                <HugeiconsIcon icon={Clock01Icon} className="h-4 w-4" />
              </Button>
            </ResponsivePopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {t("conversations")}
          </TooltipContent>
        </Tooltip>
        <ResponsivePopoverContent
          mobileTitle={t("conversations")}
          side="bottom"
          align="start"
          sideOffset={6}
          container={historyContainer}
          className={cn("flex max-h-[360px] flex-col gap-0 overflow-hidden p-0", codeActive ? "w-80" : "w-72")}
        >
          <div data-sheet-search className="flex h-11 shrink-0 items-center border-b border-border px-3">
            <SidebarFilterField
              {...(codeActive ? {
                ...sidebarFilter,
                value: codeHistoryQuery,
                onChange: setCodeHistoryQuery,
                placeholder: t("filterConversations", { count: visibleCodeCount }),
              } : sidebarFilter)}
            />
          </div>
          <div
            ref={historyFade.ref}
            onScroll={historyFade.onScroll}
            className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto p-1.5 app-mobile:p-0"
          >
            {!mobile && historyFade.start}
            {codeActive ? code.history?.({
              close: () => setHistoryOpen(false),
              query: codeHistoryQuery,
              onVisibleCountChange: setVisibleCodeCount,
            }) : (
              <ConversationList
                activeConversationId={state.conversationId}
                onSelect={(id, convProjectId) => {
                  handleSelectConversation(id, convProjectId);
                  setHistoryOpen(false);
                }}
                onNew={() => {
                  handleNewConversation();
                  setHistoryOpen(false);
                }}
                refreshKey={refreshKey}
                query={historyQuery}
                onVisibleCountChange={setVisibleConversationCount}
              />
            )}
            {!mobile && historyFade.end}
          </div>
        </ResponsivePopoverContent>
      </ResponsivePopover>

      {/* Compact ⇄ expanded toggle — desktop only (mobile is full-bleed).
          Both modes take the pane's full height, so the icon points sideways:
          expanding only widens the panel (MIN-1199). */}
      {onToggleDisplayMode && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden app-desktop:inline-flex"
              aria-label={isExpanded ? t("collapse") : t("expand")}
              // A click must not take the focus: the composer keeps it, and
              // its caret, while the panel changes size. Tab still reaches it.
              onMouseDown={(event) => event.preventDefault()}
              onClick={onToggleDisplayMode}
            >
              <HugeiconsIcon
                icon={isExpanded ? ChevronsRightLeftIcon : ChevronsLeftRightIcon}
                className="h-4 w-4"
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {isExpanded ? t("collapse") : t("expand")}
          </TooltipContent>
        </Tooltip>
      )}

      {/* No project name here: the current project is a context like a
 other, it is displayed (and turned off) as a pill in the composer. */}

      {code?.onActiveChange ? (
        <AssistantModeTabs codeActive={codeActive} onCodeActiveChange={code.onActiveChange} className="mx-auto min-w-0" />
      ) : null}

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className={code?.onActiveChange ? undefined : "ml-auto"}
            aria-label={t("newConversation")}
            disabled={codeActive && !code.onNew}
            onClick={() => (codeActive ? code.onNew?.() : handleNewConversation())}
          >
            <HugeiconsIcon icon={Add01Icon} className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {t("newConversation")}
        </TooltipContent>
      </Tooltip>

      {onClose && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              data-mobile-sheet-close
              aria-label={tc("close")}
              onClick={onClose}
            >
              <HugeiconsIcon icon={Cancel01Icon} className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6} align="end">
            {tc("close")}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  ) : null;

  // As in the page editor, the body is built first and wrapped in its
  // providers afterwards, rather than reindenting two hundred lines of JSX.
  const unavailable = !codeActive && !aiAvailability.loading && !aiAvailability.available;
  const embeddedConversationFailed = Boolean(
    embeddedConversationId &&
      state.conversationId !== embeddedConversationId &&
      state.status === "error",
  );
  const embeddedConversationLoading = Boolean(
    embeddedConversationId &&
      state.conversationId !== embeddedConversationId &&
      !embeddedConversationFailed,
  );
  const shell = unavailable && unavailableFallback ? (
    <>{unavailableFallback}</>
  ) : unavailable ? (
    <div className="relative flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      {onClose ? (
        <Button
          variant="ghost"
          size="icon-sm"
          className="absolute top-2 right-2"
          data-mobile-sheet-close
          aria-label={tc("close")}
          onClick={onClose}
        >
          <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
        </Button>
      ) : null}
      <NumoIcon state="idle" className="size-12 text-muted-foreground" />
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-medium text-foreground">
          {t("providerUnavailableTitle")}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("providerUnavailableDescription")}
        </p>
      </div>
      <Button asChild size="sm">
        <Link href="/settings?tab=ai">{t("providerUnavailableCta")}</Link>
      </Button>
    </div>
  ) : (
    <div ref={shellRootRef} className="flex h-full overflow-hidden" data-assistant-mode-scope="">
      {/* Permanent sidebar — only outside compact mode. */}
      {!compact && (
        <SecondarySidebar
          title={t("title")}
          filter={sidebarFilter}
          actions={newConversationButton}
          hiddenOnMobile
        >
          {sidebarList}
        </SecondarySidebar>
      )}

      {/* Mobile sidebar sheet — only outside compact mode (compact uses ResponsivePopover). */}
      {!compact && (
        <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
          <SheetContent side="left" className="w-[280px] p-0 app-desktop:hidden">
            <SheetTitle className="sr-only">{t("title")}</SheetTitle>
            <div className="flex h-full min-h-0 flex-col bg-sidebar">
              <div className="secondary-sidebar-header flex h-[var(--app-content-header-height)] shrink-0 items-center gap-2 border-b border-border pr-2.5 pl-[19px]">
                <SidebarFilterField {...sidebarFilter} />
                {newConversationButton}
              </div>
              <div className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto">
                {sidebarList}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}

      {/* Main chat area. With content under the composer, the empty page
          scrolls as one: intro, composer and that content, on a phone too. */}
      <div
        ref={pageScrolls ? pageFade.ref : undefined}
        onScroll={pageScrolls ? pageFade.scrollProps.onScroll : undefined}
        style={pageScrolls ? pageFade.scrollProps.style : undefined}
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col",
          pageScrolls && "overflow-y-auto",
        )}
      >
        {compactHeader}

        {/* Mobile conversations toggle — non-compact only. */}
        {!compact && (
          <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 app-desktop:hidden">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <HugeiconsIcon icon={Clock01Icon} className="h-4 w-4" />
              <span className="text-xs">{t("title")}</span>
            </Button>
            {mobileSubtitle && (
              <span className="truncate text-xs text-muted-foreground">
                {mobileSubtitle}
              </span>
            )}
          </div>
        )}

        {codeActive ? (
          <ShellComposerSlotContext.Provider value={registerCodeComposer}>{code.pane}</ShellComposerSlotContext.Provider>
        ) : embeddedConversationFailed ? (
          <div className="flex flex-1 items-center justify-center px-4">
            <div
              className="max-w-lg rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              role="alert"
            >
              {state.error}
            </div>
          </div>
        ) : embeddedConversationLoading || (!hasMessages && restoring && !startFresh) ? (
          /* Restoring the last conversation — quiet loader, no greeting flash. */
          <div className="flex flex-1 items-center justify-center">
            <NumoIcon
              state="thinking"
              className="size-8 text-muted-foreground"
            />
          </div>
        ) : (
          /* Welcome (greeting + suggestions) and conversation share THE SAME
 mounted composer: switching it from one branch to another at the first
 message would unmount it, the focus would go to <body> and the
 FocusScope of the Sheet would place it on the shell (focus halo). */
          <>
            <span role="status" className="sr-only">{replyStatus}</span>
            {hasMessages ? (
              <Conversation
                className="min-h-0 flex-1"
                anchor={scrollAnchor}
                // Silent while a reply streams: screen readers differ on
                // whether `aria-busy` holds a log's announcements, and none
                // should read each token. The status below says when the
                // reply has ended (4.1.3).
                aria-busy={isBusy}
                aria-live={isBusy ? "off" : "polite"}
              >
                <ConversationContent
                   className={
                     compact
                       ? "mx-auto w-full max-w-[calc(var(--content-width)+2rem)] gap-6 p-4"
                       : "mx-auto w-full max-w-[calc(var(--content-width)+2rem)] gap-6 p-4 app-desktop:max-w-[calc(var(--content-width)+3rem)] app-desktop:p-6"
                   }
                 >
                  {keptShown ? kept?.header : null}
                  {keptOnTop ? kept?.node : null}
                  {blocks.map((block) => {
                    if (block.kind === "message")
                      return renderMessage(block.message);
                    // A running turn that has a tool call is all work, its text
                    // included, and goes into the accordion. Otherwise its text
                    // is the answer being written, shown under the accordion
                    // where the final message will stay.
                    const streamingIsWork =
                      block.active && state.activeToolCalls.length > 0;
                    const summaryReasoning = assistantMessageReasoning(
                      block.summary,
                    );
                    const events: WorkEvent<ReactNode>[] = [];
                    const addReasoning = (
                      key: string,
                      reasoning: ReturnType<typeof assistantMessageReasoning>,
                    ) => {
                      if (reasoning) events.push({
                        key,
                        kind: "action",
                        content: renderReasoning(key, reasoning),
                      });
                    };
                    for (const msg of block.work) {
                      if (askUserReplies.hiddenBubbleIds.has(msg.id)) continue;
                      addReasoning(`${msg.id}-reasoning`, assistantMessageReasoning(msg));
                      if (msg.content?.trim()) {
                        events.push({
                          key: `${msg.id}-text`,
                          kind: "text",
                          content: renderMessage({ ...msg, tool_calls: [] }),
                        });
                      }
                      const calls = (msg.tool_calls ?? []).filter((call) =>
                        !(call.function.name === "ask_user" && msg.id === activeAskUser?.messageId),
                      );
                      if (calls.length > 0) {
                        const toolCalls = toolCallItemsOf(calls, state.toolCallResults);
                        events.push({
                          key: `${msg.id}-actions`,
                          kind: "action",
                          count: calls.length,
                          active: toolCalls.some((call) => call.status === "running"),
                          toolCalls,
                          revealKey: liveSecretRevealKey(toolCalls),
                          content: renderMessage({ ...msg, content: null, tool_calls: calls }, undefined, true),
                        });
                      }
                    }
                    addReasoning(`${block.summary?.id ?? block.key}-reasoning`, summaryReasoning);
                    if (block.active && state.streamingReasoning) {
                      events.push({
                        key: "streaming-reasoning",
                        kind: "action",
                        active: state.streamingReasoning.active,
                        content: (
                          <ReasoningBlock
                            active={state.streamingReasoning.active}
                            durationMs={state.streamingReasoning.durationMs}
                            text={state.streamingReasoning.text}
                          />
                        ),
                      });
                    }
                    if (streamingIsWork) {
                      if (state.streamingContent.trim()) {
                        events.push({
                          key: "streaming-text",
                          kind: "text",
                          content: <StreamingMessage content={state.streamingContent} activeToolCalls={[]} />,
                        });
                      }
                      const calls = state.activeToolCalls.filter(
                        (call) => call.name !== "ask_user",
                      );
                      if (calls.length > 0) {
                        events.push({
                          key: "streaming-actions",
                          kind: "action",
                          count: calls.length,
                          active: calls.some((call) => call.status === "running"),
                          toolCalls: calls,
                          revealKey: liveSecretRevealKey(calls),
                          content: <StreamingMessage content="" activeToolCalls={calls} />,
                        });
                      }
                    }
                    // A turn opens on its accordion at once, with a Thinking
                    // step until something streams: the first real step takes
                    // that step's place (same key as live reasoning), so the
                    // thread does not jump when the work starts. A reply that
                    // streams text with no work stays a plain answer.
                    if (
                      block.active &&
                      isStreaming &&
                      events.length === 0 &&
                      !block.summary &&
                      !state.streamingContent
                    ) {
                      events.push({
                        key: "streaming-reasoning",
                        kind: "action",
                        active: true,
                        content: <ThinkingStep />,
                      });
                    }
                    const hasWork = events.length > 0;
                    const turnCalls = toolCallItemsOf(
                      [...block.work, ...(block.summary ? [block.summary] : [])]
                        .flatMap((msg) => msg.tool_calls ?? []),
                      state.toolCallResults,
                    );
                    // The files Numo wrote close the turn, under its answer (MIN-793).
                    const files = block.active ? [] : generatedFilesOf(turnCalls);
                    const fileCards = files.length > 0
                      ? <GeneratedFileCards files={files} />
                      : null;
                    const summaryCarriesFiles = Boolean(block.summary?.content);
                    // A reminder waiting for the user's approval sits under the
                    // answer, where it is seen, not in the folded work.
                    const watchCards = watchProposalsOf(
                      block.active ? [...turnCalls, ...state.activeToolCalls] : turnCalls,
                    ).map((proposal) => (
                      <WatchProposalCard key={`watch-${proposal.id}`} proposal={proposal} />
                    ));
                    return (
                      <div key={block.key} className="flex flex-col gap-3">
                        {hasWork && (
                          <WorkAccordion
                            startedAt={block.startedAt}
                            endedAt={block.endedAt}
                            active={block.active}
                            revealKey={workEventsRevealKey(events)}
                          >
                            <WorkEvents events={events} />
                          </WorkAccordion>
                        )}
                        {block.summary
                          ? renderMessage(block.summary, summaryCarriesFiles ? fileCards : undefined, true)
                          : null}
                        {summaryCarriesFiles ? null : fileCards}
                        {block.active &&
                        !streamingIsWork &&
                        state.streamingContent ? (
                          <StreamingMessage
                            content={state.streamingContent}
                            activeToolCalls={[]}
                          />
                        ) : null}
                        {watchCards}
                      </div>
                    );
                  })}

                  {isGeneratingServer && (
                    <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                      <NumoIcon
                        state="thinking"
                        className="size-4 text-muted-foreground"
                      />
                      <span>{t("generatingServer")}</span>
                    </div>
                  )}

                  {state.error && (
                    <div
                      className="flex items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                      role="alert"
                    >
                      <span>{state.error}</span>
                      {errorAction}
                    </div>
                  )}
                </ConversationContent>
                <ConversationScrollButton />
              </Conversation>
            ) : (
              /* Empty state — the host's intro and the error; the suggestions
                 sit above the composer. */
              <div className={cn(
                "flex justify-center",
                afterComposer ? "shrink-0" : "flex-1",
                intro ? (afterComposer ? "" : "overflow-y-auto") : "items-center px-4",
              )}>
                {/* An intro takes the composer's own box (same width, same
                    gutter), so its text never runs wider than the input. */}
                <div className={cn(
                  "flex w-full min-w-0 flex-col gap-4",
                  intro ? cn("mx-auto py-6", convoColumn) : "max-w-2xl",
                )}>
                  {intro}
                  {state.error ? (
                    <div
                      className="flex items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                      role="alert"
                    >
                      <span>{state.error}</span>
                      {errorAction}
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {/* The composer never moves: sticky keeps it pinned to the
            visible bottom even when a host lets the column scroll, and the
            fixed bottom padding keeps it off the edge of the content zone. */}
            <div
              data-keyboard-dock
              // Only a field counts: a suggestion row is in this dock too.
              onFocus={(event) => setComposing(isTextEntry(event.target))}
              onBlur={(event) => {
                const next = event.relatedTarget;
                setComposing(next instanceof Node && event.currentTarget.contains(next) && isTextEntry(next));
              }}
              className={cn(
                "mx-auto w-full min-w-0 shrink-0",
                convoColumn,
                "sticky bottom-0 pb-4",
                // Mid-page above `afterComposer`, the composer does not clear
                // the phone's navigation bar: the end of the page does.
                afterComposer && !hasMessages && "mb-0!",
              )}
            >
              <AssistantStarterList
                page={starterPage}
                visible={showStarters}
                items={starterItems}
                // In the phone's sheet the rows span the composer's width; in
                // the desktop panel they keep their inset, in line with the
                // composer's + button.
                className={compact ? "mx-0 flex app-desktop:mx-2.5" : undefined}
                onPick={(prompt) => chatInputRef.current?.fill(prompt)}
              />
              {/* An open question: its card takes the composer's place. The
                  ChatInput stays mounted (hidden with CSS), so its draft and
                  focus scope come back intact after the answer. */}
              {activeAskUser && (
                <AskUserCard
                  key={activeAskUser.messageId}
                  questions={activeAskUser.questions}
                  onAnswer={handleAnswer}
                  onSkip={handleSkipQuestions}
                />
              )}
              <div className={cn(activeAskUser && "hidden")}>
                <AssistantChatInput
                  ref={chatInputRef}
                  // The composer carries its own legacy 12px click margin
                  // (MIN-167); the shell's concentric 16px gutter replaces it.
                  className="px-0 py-0 pb-0"
                  placeholder={composerPlaceholder}
                  autoFocus={autoFocusComposer}
                  onSend={handleSend}
                  onEmptyChange={setComposerEmpty}
                  onAbort={abort}
                  isStreaming={isBusy}
                  sendWhileStreaming={isGeneratingServer}
                  beam={isBusy}
                  noBorder={!hasMessages}
                  disabled={aiAvailability.loading}
                  mentionables={mentionables}
                  onMentionQuery={onMentionQuery}
                  onAddContext={addPinned}
                  skills={projectId ? repositorySkills.skills : undefined}
                  loadSkill={repositorySkills.load}
                  contextSlot={(attachments: ChatInputContextAttachments) => (
                    <AssistantContextBar
                      chips={chips}
                      resources={attachments.resources}
                      pending={attachments.pending}
                      disabledKeys={disabledKeys}
                      onToggle={toggleChip}
                      onRemove={removePinned}
                      onRemoveResource={attachments.onRemove}
                      onRemovePending={attachments.onRemovePending}
                      onAdd={addPinned}
                      scopeProjectId={projectId}
                      showAddButton={false}
                    />
                  )}
                />
              </div>
            </div>
            {afterComposer && !hasMessages ? (
              <div className="shrink-0">
                <div className={cn(
                  "mx-auto w-full min-w-0 pt-4 pb-10 app-mobile:pb-[calc(2.5rem+var(--mobile-nav-clearance))]",
                  convoColumn,
                )}>
                  {afterComposer}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );

  // The “@” pills of a sent message open what they cite: a ticket, an
  // objective, a page (components/mention-links). While composing they have
  // no link: a click places the cursor.
  return <MentionLinksProvider value={links}>{shell}</MentionLinksProvider>;
});

/** A field one writes in: the composer's editor, or any text input. */
function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement;
}

/**
 * The assistant's Chat and Code tabs (MIN-1132), in its header and in Home's.
 * The mode not shown signals its own conversations there.
 */
export function AssistantModeTabs({ codeActive, onCodeActiveChange, className }: {
  codeActive: boolean;
  onCodeActiveChange: (active: boolean) => void;
  className?: string;
}) {
  const tCode = useTranslations("CodeAgent");
  const chatBusy = useAssistantBusy();
  const chatUnreadId = useAssistantUnreadResponseConversationId();
  const chatAwaitsAnswer = useAssistantUnreadAwaitsAnswer();
  const codeSignals = useCodeActivitySignals();
  const tabsRef = useRef<HTMLDivElement>(null);
  return (
    <Tabs
      ref={tabsRef}
      value={codeActive ? "code" : "chat"}
      // The composer moves to where the other mode holds it (lib/assistant-mode-transition.ts).
      onValueChange={(mode) => switchAssistantMode(tabsRef.current, mode, () => onCodeActiveChange(mode === "code"))}
      className={className}
    >
      <TabsList variant="line" aria-label={tCode("modeLabel")}>
        {/* The other mode's conversations signal there: the beam while one
            works, a dot once one ended unseen. */}
        <ModeTab value="chat" label={tCode("modeChat")} watched={!codeActive}
          busy={chatBusy} unread={!!chatUnreadId} question={chatAwaitsAnswer} />
        <ModeTab value="code" label={tCode("tab")} watched={codeActive}
          busy={codeSignals.busy} unread={!!codeSignals.unreadSessionId} question={codeSignals.awaitsAnswer} />
      </TabsList>
    </Tabs>
  );
}

/**
 * A Chat or Code tab of the assistant's header (MIN-1132). On the tab not
 * shown, the beam says one of its conversations works, then a dot that one
 * ended unseen, orange when it waits on the person.
 */
function ModeTab({ value, label, watched, busy, unread, question }: {
  value: "chat" | "code";
  label: string;
  /** This mode is the one on screen. */
  watched: boolean;
  busy: boolean;
  unread: boolean;
  question: boolean;
}) {
  const t = useTranslations("Assistant");
  const beam = busy && !watched;
  const dot = unread && !beam && !watched;
  // The beam runs around the label, inside the tab: a box around the tab
  // itself would take its width and the measure of the active tab's line.
  return (
    <TabsTrigger value={value} className="px-2">
      <AgentBeam active={beam} size="sm" keepMounted className="flex items-center gap-1.5 rounded-md px-2 py-1">
        {label}
        {dot ? (
          <>
            <LauncherUnreadDot question={question} className="static size-1.5 ring-0" />
            <span className="sr-only">{t(question ? "unreadQuestion" : "unreadConversation")}</span>
          </>
        ) : null}
      </AgentBeam>
    </TabsTrigger>
  );
}
