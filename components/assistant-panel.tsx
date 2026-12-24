"use client";

import { MobileSheetContent } from "@/components/ui/mobile-sheet";


import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import type { OpenAssistantOptions } from "@/lib/assistant-panel-context";
import {
  AssistantShell,
  type AssistantShellHandle,
} from "@/components/assistant/assistant-shell";
import {
  panelSheetClassName,
  panelOverlayClassName,
  type PanelDisplayMode,
} from "@/components/assistant/panel-geometry";
import { useAssistantPanel } from "@/lib/assistant-panel-context";
import { useAiAvailability } from "@/lib/use-ai-availability";
import { useMyCodeSessions } from "@/lib/use-my-code-sessions";
import { useAssistantChatContext } from "@/lib/assistant-chat-context";
import { updateConversation } from "@/lib/assistant-api";
import { useProjects } from "@/lib/projects-context";
import { useHomeBriefQuery } from "@/lib/use-home-brief-query";
import { NumoIntro } from "@/components/assistant/numo-intro";
import { HomeNumoBrief } from "@/components/home/home-numo-brief";
import { useFirstRunOpen } from "@/lib/first-run-open";
import { RowsSkeleton } from "@/components/loading-skeletons";

type DisplayMode = PanelDisplayMode;

// Its chat reads the code agent's event format: loaded when Code mode shows.
const CodeSessionsPane = dynamic(() => import("@/components/code-agent/code-sessions-pane"), {
  loading: () => <RowsSkeleton rows={3} leading="avatar-sm" secondLine className="gap-3 px-4" />,
});
const CodeSessionList = dynamic(
  () => import("@/components/code-agent/code-sessions-pane").then((module) => module.CodeSessionList),
  { loading: () => <RowsSkeleton rows={3} leading="avatar-sm" secondLine className="gap-3 p-2" /> },
);

/**
 * Global panel hosting the AssistantShell. Opened from anywhere via
 * useAssistantPanel().open(...). On desktop the Sheet floats with insets and
 * rounded corners; on mobile it goes full-bleed for legibility.
 */
export function AssistantPanel() {
  const t = useTranslations("Assistant");
  const mobile = useMobileLayout() === true;
  const {
    isOpen,
    close,
    pendingOptions,
    activePageContext,
    ambientContext,
    clearPendingOptions,
    routeProjectId,
    setCodeShown,
  } = useAssistantPanel();
  // An explicit context from open() (e.g. a specific issue) wins; otherwise
  // fall back to the ambient context of the page the user is on.
  const effectivePageContext = activePageContext ?? ambientContext;
  // The provider resolves the next message context and preserves the live response.
  const { state, scopeProjectId, isBusy, restoring, loadConversation } =
    useAssistantChatContext();
  const { projects } = useProjects();

  // Display mode: session-local, defaults to compact. (No persisted user
  // setting yet — comes with account preferences later.)
  const [chosenMode, setDisplayMode] = useState<DisplayMode>("compact");
  const toggleDisplayMode = useCallback(() => {
    setDisplayMode((prev) => (prev === "compact" ? "expanded" : "compact"));
  }, []);
  // Over the getting-started tour the panel stays compact, without its
  // expand button: the expanded panel mirrors a content pane the tour
  // covers (MIN-964).
  const firstRunOpen = useFirstRunOpen();
  const displayMode: DisplayMode = firstRunOpen ? "compact" : chosenMode;

  // An empty panel opens on Numo's word, as Home does, and Numo introduces
  // itself until it has one (MIN-907); the query is the one Home already
  // keeps warm.
  const { brief, loading: briefLoading } = useHomeBriefQuery(isOpen);
  const intro = brief ? <HomeNumoBrief brief={brief} /> : briefLoading ? null : <NumoIntro />;
  const shellRef = useRef<AssistantShellHandle | null>(null);
  // An opening that asked to leave the composer alone (`focusComposer: false`).
  const skipComposerFocus = useRef(false);
  useLayoutEffect(() => {
    if (pendingOptions?.focusComposer === false) skipComposerFocus.current = true;
  }, [pendingOptions]);
  // Code mode (MIN-1132) keeps its conversation and the panel its mode until
  // an opening asks for another. Without AI for Numo, Code is all there is.
  const code = useMyCodeSessions({ open: isOpen });
  const { setView: setCodeView, openDraft } = code;
  const [codeChosen, setCodeChosen] = useState(false);
  const ai = useAiAvailability();
  const numoAvailable = ai.loading || ai.runs("llm");
  const codeActive = !numoAvailable || (codeChosen && code.visible);
  useEffect(() => {
    setCodeShown(isOpen && codeActive);
  }, [isOpen, codeActive, setCodeShown]);
  useLayoutEffect(() => {
    if (!pendingOptions) return;
    const { codeSessionId, codePending, codeDraft, code: codeMode } = pendingOptions;
    setCodeChosen(!!(codeSessionId || codeDraft || codeMode));
    if (codeDraft) void openDraft(codeDraft);
    else if (codeSessionId) {
      setCodeView({ kind: "chat", sessionId: codeSessionId, ...(codePending ? { pending: codePending } : {}) });
    }
    // G then J: Code mode on what it showed last.
    else if (!codeMode) return;
    if (pendingOptions.displayMode) setDisplayMode(pendingOptions.displayMode);
    clearPendingOptions();
  }, [pendingOptions, setCodeView, openDraft, clearPendingOptions]);
  // Tracks whether AssistantShell is actually mounted and its imperative
  // handle is attached. Radix Sheet defers content mount via animation, so
  // a naive setTimeout would race against an unattached ref.
  const [shellReady, setShellReady] = useState(false);
  const handleShellRef = useCallback(
    (handle: AssistantShellHandle | null) => {
      shellRef.current = handle;
      setShellReady(handle !== null);
    },
    [],
  );
  // Guarantees pendingOptions are dispatched at most once per open, even if
  // dependencies (route project id) flip mid-dispatch.
  const dispatchedOptionsRef = useRef<OpenAssistantOptions | null>(null);
  // Consuming opening options must not expose the old thread while loading.
  const [loadingConversationId, setLoadingConversationId] = useState<string | null>(null);
  const requestedConversationId = pendingOptions?.conversationId ?? loadingConversationId;

  useEffect(() => {
    if (loadingConversationId && (!isOpen || state.conversationId === loadingConversationId)) {
      setLoadingConversationId(null);
    }
  }, [isOpen, state.conversationId, loadingConversationId]);

  const activeProject = useMemo(() => {
    if (!scopeProjectId) return null;
    return projects.find((p) => p.id === scopeProjectId) ?? null;
  }, [scopeProjectId, projects]);

  // Reset the dispatch guard when the panel closes so the next open is a
  // fresh one-shot. (activePageContext is cleared by the context's close().)
  useEffect(() => {
    if (!isOpen) {
      dispatchedOptionsRef.current = null;
    }
  }, [isOpen]);

  // Consume pendingOptions exactly once per open, but only after the
  // AssistantShell has mounted and its imperative handle is attached.
  // Re-running on `shellReady` flips ensures we don't fire against a null ref.
  useEffect(() => {
    if (!isOpen || !pendingOptions || pendingOptions.codeSessionId || pendingOptions.codeDraft || !shellReady) return;
    if (isBusy || restoring) return;
    const handle = shellRef.current;
    if (!handle) return;
    if (dispatchedOptionsRef.current === pendingOptions) return;
    dispatchedOptionsRef.current = pendingOptions;

    const {
      prompt,
      draft,
      projectId,
      conversationId,
      pageContext,
      mentions,
      attachments,
      intent,
      displayMode,
      focusComposer,
    } = pendingOptions;
    const targetProjectId =
      projectId === undefined ? scopeProjectId : projectId;

    // The opener decides how the session presents itself (home sends open
    // fullscreen). Absent = the toolbar toggle stays authoritative.
    if (displayMode) setDisplayMode(displayMode);

    if (conversationId) {
      // Loading first marks the choice, so the panel's restore can never
      // override it with the stale pointer it reads in flight; marking read
      // keeps the unread dot of the history honest.
      setLoadingConversationId(conversationId);
      void loadConversation(conversationId, projectId ?? null);
      void updateConversation(conversationId, { read: true }).catch(() => {});
    }

    if (prompt) {
      // Pass the context explicitly: the state set above only reaches the shell
      // on the next render, after this synchronous one-shot send. Mentions
      // and attachments come from the composer who wrote the message
      // (the home) and travel with him: the panel only relays them.
      handle.sendMessage(targetProjectId ?? null, prompt, {
        pageContext: pageContext ?? null,
        mentions,
        attachments,
        intent,
      });
    }

    if (draft) {
      handle.fill(draft);
    } else if (focusComposer) {
      handle.focus();
    }

    clearPendingOptions();
  }, [
    isOpen,
    pendingOptions,
    shellReady,
    scopeProjectId,
    isBusy,
    restoring,
    clearPendingOptions,
    loadConversation,
  ]);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && close()}>
      <MobileSheetContent
        side={mobile ? "bottom" : "right"}
        showCloseButton={mobile}
        // On a phone the sheet opens on its composer, keyboard up: it is
        // opened to write to Numo.
        onOpenAutoFocus={mobile ? (event) => {
          event.preventDefault();
          if (codeActive || skipComposerFocus.current) {
            skipComposerFocus.current = false;
            return;
          }
          // The composer mounts a few frames after the sheet: try until it
          // has the focus, for at most half a second.
          const until = performance.now() + 500;
          const focusComposer = () => {
            shellRef.current?.focus();
            const active = document.activeElement;
            const typing = active instanceof HTMLElement && active.isContentEditable;
            if (!typing && performance.now() < until) requestAnimationFrame(focusComposer);
          };
          requestAnimationFrame(focusComposer);
        } : undefined}
        onCloseAutoFocus={mobile ? (event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>("[data-mobile-numo-launcher]")?.focus();
        } : undefined}
        // Compact reads as a widget popover (no tint). Expanded keeps a faint
        // tint of its own, lighter than the modal scrim dialogs share
        // (MIN-931). The transition fades it in/out as the panel morphs
        // between modes. On a phone the panel is a bottom sheet among the
        // others (navigation, creation…): it dims the app with their scrim.
        overlayClassName={mobile ? undefined : panelOverlayClassName(displayMode)}
        // Don't close when the user interacts with a nested popover or
        // alert dialog (e.g. the conversation history popover). Radix portals
        // those at the body level so they'd otherwise count as "outside".
        // The actual clicked element is `e.detail.originalEvent.target`;
        // `e.target` on a Radix dismissable-layer event is the Dialog content.
        onInteractOutside={(e) => {
          const originalTarget =
            (e as unknown as CustomEvent<{ originalEvent: Event }>).detail
              ?.originalEvent?.target;
          const target =
            originalTarget instanceof HTMLElement ? originalTarget : null;
          if (!target) return;
          if (
            target.closest('[data-slot="popover-content"]') ||
            target.closest('[data-slot="dropdown-menu-content"]') ||
            target.closest('[role="alertdialog"]')
          ) {
            e.preventDefault();
          }
        }}
        data-mode={displayMode}
        className={panelSheetClassName(displayMode)}
      >
        <SheetTitle className="sr-only">{t("title")}</SheetTitle>
        <div className="h-full overflow-hidden">
          {/* Context changes must preserve the composer, including drafts filled
              by an opening whose pending options have just been consumed. */}
          <AssistantShell
            ref={handleShellRef}
            projectId={scopeProjectId}
            mobileSubtitle={activeProject?.name}
            compact
            visible={isOpen && !codeActive && (!requestedConversationId || requestedConversationId === state.conversationId)}
            onScreen={isOpen}
            displayMode={displayMode}
            onToggleDisplayMode={mobile || firstRunOpen ? undefined : toggleDisplayMode}
            onClose={close}
            pageContext={effectivePageContext}
            intro={intro}
            // Once you write, the word stays as the conversation's opening
            // message and Numo receives it too, as on Home (MIN-933).
            keptIntro={brief ? <HomeNumoBrief brief={brief} /> : null}
            openingBriefId={brief?.id ?? null}
            citedByNumo={brief?.content ?? null}
            code={codeActive || code.visible ? {
              active: codeActive,
              onActiveChange: numoAvailable ? setCodeChosen : null,
              history: code.listed
                ? (list) => <CodeSessionList state={code} onOpen={list.close} query={list.query}
                    onVisibleCountChange={list.onVisibleCountChange} />
                : null,
              onNew: code.canStart && (code.view.kind !== "new" || code.view.draft) ? () => setCodeView({ kind: "new" }) : null,
              pane: codeActive
                ? <CodeSessionsPane state={code} projectId={activePageContext?.projectId ?? routeProjectId}
                    pageContext={effectivePageContext} />
                : null,
            } : null}
          />
        </div>
      </MobileSheetContent>
    </Sheet>
  );
}
