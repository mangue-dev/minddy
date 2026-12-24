"use client";

import type { SVGProps } from "react";
import { useTranslations } from "next-intl";
import { LauncherUnreadDot } from "@/components/assistant/numo-launcher-icon";
import { AGENTS_ICON as AgentsIcon } from "@/components/feature-icons";
import { useCodeActivitySignals } from "@/lib/code-agent/code-activity";
import { cn } from "@/lib/utils";

/**
 * What an entry of the Agents page says of the conversations behind it
 * (MIN-1300): its icon shimmers while an agent works, and Numo's launcher dot
 * marks one that ended unseen, orange when it waits on the person. Each part
 * subscribes by itself, so the navigation around it does not render again.
 */

/** An unread conversation's dot beside other content, with its reading. */
export function CodeUnreadDot({ question = false, className }: { question?: boolean; className?: string }) {
  const t = useTranslations("Assistant");
  return (
    <span role="img" aria-label={t(question ? "unreadQuestion" : "unreadConversation")} className={cn("flex shrink-0", className)}>
      <LauncherUnreadDot question={question} className="static ring-0" />
    </span>
  );
}

/** The Agents entry's icon in a menu. */
export function AgentsNavIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  const { busy } = useCodeActivitySignals();
  return <AgentsIcon className={cn(className, busy && "icon-shimmer")} {...props} />;
}

/** The Agents entry's dot in a menu; nothing when every conversation is read. */
export function AgentsNavDot() {
  const { unreadSessionId, awaitsAnswer } = useCodeActivitySignals();
  return unreadSessionId ? <CodeUnreadDot question={awaitsAnswer} /> : null;
}
