"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { MailReceive01Icon, MailSend01Icon } from "@hugeicons/core-free-icons";
import type { CodeNotePeer } from "@/lib/code-agent/side-chat";

const LABELS = {
  sent: { main: "noteToMain", side_chat: "noteToSideChat" },
  received: { main: "noteFromMain", side_chat: "noteFromSideChat" },
} as const;

/**
 * What one agent told the agent of the conversation beside it (MIN-1279), in
 * the thread of both. `peer` is that other conversation. The words are an
 * agent's, shown as plain text.
 */
export function CodeNote({ direction, peer, text }: { direction: keyof typeof LABELS; peer: CodeNotePeer; text: string }) {
  const t = useTranslations("CodeAgent");
  return (
    <div data-code-note={direction} className="flex min-w-0 flex-col gap-1 border-l-2 border-border pl-3 text-sm">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <HugeiconsIcon icon={direction === "sent" ? MailSend01Icon : MailReceive01Icon} aria-hidden className="size-3.5 shrink-0" />
        {t(LABELS[direction][peer])}
      </span>
      <p className="content-selectable whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p>
    </div>
  );
}
