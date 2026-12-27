"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import { OnboardingProvider } from "@/lib/use-onboarding";
import { AuthProvider } from "@/lib/auth-context";
import { AccountQueryProvider } from "@/lib/account-query-provider";
import { RealtimeProvider } from "@/lib/realtime-provider";
import { ProjectsProvider } from "@/lib/projects-context";
import { CreateProvider } from "@/lib/create-context";
import { AssistantPanelProvider } from "@/lib/assistant-panel-context";
import { AssistantChatProvider } from "@/lib/assistant-chat-context";
import { CodeLaunchProvider, usePendingCodeLaunch } from "@/lib/code-launch-context";
import { AssistantComposerProvider } from "@/lib/assistant-composer-context";
import { ScratchpadProvider } from "@/lib/scratchpad-context";
import {
  KeyboardProvider,
  useCheatsheet,
} from "@/lib/keyboard/keyboard-context";
import { SecondarySidebarProvider } from "@/lib/secondary-sidebar-context";
import { SidebarVisibilityProvider } from "@/lib/sidebar-visibility-context";
import { UndoProvider } from "@/lib/undo/undo-context";
import { BulkActionsProvider } from "@/lib/bulk-actions-context";
import { PromptDeliveryProvider } from "@/lib/prompt-delivery-context";
import { CurrentViewProvider } from "@/lib/current-view-context";
import { AppTabsProvider } from "@/lib/app-tabs-context";
import { IssuePanelProvider } from "@/lib/issue-panel-context";
import { PagePanelProvider } from "@/lib/page-panel-context";
import { PullRequestPanelProvider } from "@/lib/pull-request-panel-context";
import { ResourcePreviewHost } from "@/components/resource-preview-host";
import { PrCardMergeHost } from "@/components/pull-requests/pr-card-merge-host";
import { MentionHoverProvider } from "@/components/mention-hover";
import { MentionHoverCard } from "@/components/mention-hover-card";
import { PrUnlinkConfirmationProvider } from "@/components/pull-requests/pr-unlink-confirmation";
import { AppShellChrome } from "@/components/app-shell-chrome";
import { FirstRunGate } from "@/components/first-run/first-run-gate";
import { FirstRunCoverScript } from "@/components/first-run/first-run-cover-script";
import { SignInHandoff } from "@/components/auth/sign-in-handoff";
import { AssistantFab } from "@/components/assistant-fab";
import { AnalyticsProjectGroup } from "@/components/analytics-project-group";
import { DevicePresence } from "@/components/device-presence";
import { PushServiceWorker } from "@/components/push-service-worker";
import { DesktopNotifications } from "@/components/desktop-notifications";
import { DesktopCodeSessions } from "@/components/desktop-code-sessions";
import { DesktopAnalyticsPrompt } from "@/components/desktop-analytics-prompt";
import { PushNotificationDismiss } from "@/components/push-notification-dismiss";
import { ProjectDraftResume } from "@/components/project-draft-resume";
import { ThemeAccountSync } from "@/components/theme-account-sync";
import { HapticsAccountSync } from "@/components/mobile/haptics-account-sync";
import { AiConsentGate } from "@/components/mobile/ai-consent-gate";
import { CommentShortcut } from "@/components/comment-shortcut";
import { loadScratchpadModal } from "@/lib/lazy-app-surfaces";
import { RememberTimeZone } from "@/components/server-seed";
import { useQueryClient } from "@tanstack/react-query";
import { useAfterFirstContent, watchFirstContent } from "@/lib/first-content";
import { releaseLaunchCoverOnFirstContent } from "@/lib/mobile/launch-cover";
import { useAssistantPanel } from "@/lib/assistant-panel-context";
import { useScratchpad } from "@/lib/scratchpad-context";

// Deferred: keeps streamdown/shiki (markdown rendering) out of the initial bundle.
const AssistantPanel = dynamic(
  () => import("@/components/assistant-panel").then((m) => m.AssistantPanel),
  { ssr: false }
);

// Deferred for the same reason (the Notes modal renders markdown).
const ScratchpadModal = dynamic(
  () => loadScratchpadModal().then((m) => m.ScratchpadModal),
  { ssr: false }
);

const KeyboardCheatsheet = dynamic(
  () =>
    import("@/components/keyboard-cheatsheet").then(
      (m) => m.KeyboardCheatsheet,
    ),
  { ssr: false },
);

// Its pickers read the code agent's catalogs: loaded when an agent is first launched.
const CodeLaunchDialog = dynamic(
  () => import("@/components/code-agent/code-launch-dialog").then((m) => m.CodeLaunchDialog),
  { ssr: false }
);

/** Marks the page's first content: reads settled, no skeleton left (lib/first-content.ts). */
function FirstContentWatch() {
  const client = useQueryClient();
  useEffect(() => watchFirstContent({
    isFetching: () => client.isFetching(),
    subscribe: (notify) => client.getQueryCache().subscribe(notify),
  }), [client]);
  // The mobile app's launch screen lifts once that content is painted.
  useEffect(() => releaseLaunchCoverOnFirstContent(), []);
  return null;
}

/** True from the first render where `when` holds, then for good. */
function useMountedOnce(when: boolean): boolean {
  const [mounted, setMounted] = useState(when);
  if (when && !mounted) setMounted(true);
  return mounted || when;
}

// Numo and the notebook load their code after the first content (MIN-880),
// or at once when opened earlier. Once mounted they stay mounted.
function DeferredAssistantPanel() {
  const { isOpen } = useAssistantPanel();
  const ready = useAfterFirstContent();
  return useMountedOnce(ready || isOpen) ? <AssistantPanel /> : null;
}

function DeferredScratchpadModal() {
  const { isOpen } = useScratchpad();
  const ready = useAfterFirstContent();
  return useMountedOnce(ready || isOpen) ? <ScratchpadModal /> : null;
}

function DeferredCodeLaunchDialog() {
  const { request } = usePendingCodeLaunch();
  return useMountedOnce(request !== null) ? <CodeLaunchDialog /> : null;
}

// Loaded on first open, then kept mounted so the panel can animate out.
function DeferredKeyboardCheatsheet() {
  const { open } = useCheatsheet();
  return useMountedOnce(open) ? <KeyboardCheatsheet /> : null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    // `prefers-reduced-motion` stops CSS animations in app/tokens.css, but
    // framer-motion animates from script: "user" drops its transform and layout
    // animations for the whole signed-in app when the system asks (MIN-783).
    <MotionConfig reducedMotion="user">
    {/* Before the first paint: a new account never sees the app before its
        first-run screens (MIN-964). */}
    <FirstRunCoverScript />
    {/* After a sign-in, the sign-in screen's mark stays until the page shows
        its content (lib/sign-in-handoff.ts). */}
    <SignInHandoff />
    {/* Provider buttons only appear on the auth screens, which mount their own
        AuthProvider. */}
    <AuthProvider discoverOAuthProviders={false}>
      {/* Adopts the ACCOUNT theme at sign-in (and migrates legacy accounts):
          renders nothing, sits here to see both Auth and Theme providers. */}
      <ThemeAccountSync />
      {/* The account's vibration switch, for the mobile app (MIN-959). */}
      <HapticsAccountSync />
      <RememberTimeZone />
      <AccountQueryProvider>
        {/* The mobile app asks before AI features send content to a model
            provider (MIN-907), where the account has AI: it reads the AI
            keys through this provider (MIN-1165). */}
        <AiConsentGate />
        {/* Mentions show their hover card in the signed-in app only (MIN-879). */}
        <MentionHoverProvider card={MentionHoverCard}>
        <FirstContentWatch />
        <RealtimeProvider>
          <ProjectsProvider>
            <PromptDeliveryProvider>
            {/* Around the other two: opening an issue or a page closes it. */}
            <PullRequestPanelProvider>
            <IssuePanelProvider>
            <PagePanelProvider>
            {/* Reopens the creation wizard after a git redirect (?setup=git):
                the project does not exist yet, so no project layout can. */}
            <Suspense fallback={null}>
              <ProjectDraftResume />
            </Suspense>
            {/* Navigation providers also scope keyboard chords and assistant links. */}
            <CurrentViewProvider>
            <AppTabsProvider>
            <AssistantPanelProvider>
              {/* The Numo conversation lives above both projections. Closing
                  the panel or leaving the page dismantles a shell, not the
                  current turn. */}
              <AssistantChatProvider>
                {/* Draft text, mentions, skills, and uploads outlive either
                    projection of the shared composer. */}
                <AssistantComposerProvider>
                  <ScratchpadProvider>
                  <SidebarVisibilityProvider>
                    <SecondarySidebarProvider>
                      {/* Below the providers its chords read: the assistant
                          panel, the tabs, the notebook and both sidebars. */}
                      <KeyboardProvider>
                        <UndoProvider>
                          {/* Above creation, the assistant and the notebook:
                              each of them can launch an agent (MIN-1331). */}
                          <CodeLaunchProvider>
                          {/* Below UndoProvider: creation writes through
                              useIssueMutations, which records undo steps. */}
                          <CreateProvider>
                            <BulkActionsProvider>
                              <PrUnlinkConfirmationProvider>
                                <OnboardingProvider>
                                  <AppShellChrome>{children}</AppShellChrome>
                                  {/* A page of its own over the app for a new
                                      account: profile, then the phone tour. */}
                                  <FirstRunGate />
                                  <ResourcePreviewHost />
                                  {/* A board card's Merge, over the page. */}
                                  <PrCardMergeHost />
                                </OnboardingProvider>
                              </PrUnlinkConfirmationProvider>
                            </BulkActionsProvider>
                            {/* Inside creation: its drafts tray reopens a
                                draft in the creation dialogs (MIN-753). */}
                            <AssistantFab />
                          </CreateProvider>
                          <DeferredAssistantPanel />
                          <DeferredScratchpadModal />
                          <DeferredCodeLaunchDialog />
                          </CodeLaunchProvider>
                          <DeferredKeyboardCheatsheet />
                          {/* ⇧C: an item's comment field (MIN-803). */}
                          <CommentShortcut />
                          <AnalyticsProjectGroup />
                          <PushServiceWorker />
                          {/* Says when this device is used: a notification
                              goes to one device only (MIN-1341). */}
                          <DevicePresence />
                          {/* The desktop app's native banners (MIN-291), fed by
                              the realtime bridge (MIN-89). */}
                          <DesktopNotifications />
                          {/* The code agent conversations this computer runs,
                              saved whether or not one is open (MIN-1132). */}
                          <DesktopCodeSessions />
                          {/* The desktop app asks once about analytics: the
                              site's banner does not reach it (MIN-291). */}
                          <DesktopAnalyticsPrompt />
                          {/* Suspense: it reads `useSearchParams`, where a
                              notification's target lives (`?issue=…`). */}
                          <Suspense fallback={null}>
                            <PushNotificationDismiss />
                          </Suspense>
                        </UndoProvider>
                      </KeyboardProvider>
                    </SecondarySidebarProvider>
                  </SidebarVisibilityProvider>
                  </ScratchpadProvider>
                </AssistantComposerProvider>
              </AssistantChatProvider>
            </AssistantPanelProvider>
            </AppTabsProvider>
            </CurrentViewProvider>
            </PagePanelProvider>
            </IssuePanelProvider>
            </PullRequestPanelProvider>
            </PromptDeliveryProvider>
          </ProjectsProvider>
        </RealtimeProvider>
        </MentionHoverProvider>
      </AccountQueryProvider>
    </AuthProvider>
    </MotionConfig>
  );
}
