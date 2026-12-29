"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import type { MentionOption } from "@/components/mention-suggest";
import type { AssistantMessage } from "@/lib/assistant-types";
import { agentCitations, citedMentions } from "@/lib/cited-mentions";
import type { CitingAgent } from "@/lib/suggestion-menu";

/**
 * The "@" menu of a conversation, led by what its agent cited: its latest
 * message first, then the earlier ones. The list keeps its identity while a
 * reply streams in without a new mention.
 */
export function useCitedMentions(
  catalog: MentionOption[],
  messages: readonly AssistantMessage[],
  citedBy: CitingAgent,
): MentionOption[] {
  const locale = useLocale();
  const citations = useMemo(() => agentCitations(
    messages.flatMap((message) => (message.role === "assistant" && message.content ? [message.content] : [])).reverse(),
  ), [messages]);
  return useMemo(() => citedMentions(catalog, citations, citedBy, locale), [catalog, citations, citedBy, locale]);
}
