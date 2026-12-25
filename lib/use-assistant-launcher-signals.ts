"use client";

import { usePathname } from "next/navigation";
import {
  useAssistantBusy,
  useAssistantUnreadAwaitsAnswer,
  useAssistantUnreadResponseConversationId,
} from "./assistant-chat-context";
import { useAssistantPanel, useAssistantPanelActions } from "./assistant-panel-context";
import { useCodeActivitySignals } from "./code-agent/code-activity";

/**
 * What Numo's launchers signal while the person looks elsewhere, for Numo's
 * conversations and the code agent's alike (MIN-1132): a shimmer while one
 * works, then a dot until its ending is seen, orange when it waits on the
 * person. A click opens the conversation the dot is about.
 *
 * A Numo conversation is watched with the panel open or on a page that shows
 * it (Home); a code conversation only with the panel open. The Agents page
 * says itself which conversations work and which ended unseen, so neither
 * shows here there.
 */
export function useAssistantLauncherSignals() {
  const chatBusy = useAssistantBusy();
  const chatUnreadId = useAssistantUnreadResponseConversationId();
  const chatAwaitsAnswer = useAssistantUnreadAwaitsAnswer();
  const code = useCodeActivitySignals();
  const { isOpen, fabSuppressed } = useAssistantPanel();
  const { toggle, open } = useAssistantPanelActions();

  const chatWatched = isOpen || fabSuppressed;
  const onAgentsPage = usePathname() === "/agents";
  const busy = (chatBusy && !chatWatched) || (code.busy && !isOpen && !onAgentsPage);
  const chatUnread = !!chatUnreadId && !chatWatched;
  const codeUnread = !!code.unreadSessionId && !isOpen && !onAgentsPage;
  // The shimmer says more than the dot: one at a time.
  const unread = !busy && (chatUnread || codeUnread);
  const question = unread && (chatUnread ? chatAwaitsAnswer : code.awaitsAnswer);

  const activate = () => {
    if (unread && chatUnread && chatUnreadId) open({ conversationId: chatUnreadId });
    else if (unread && codeUnread && code.unreadSessionId) open({ codeSessionId: code.unreadSessionId });
    else toggle();
  };
  return { busy, unread, question, activate };
}
