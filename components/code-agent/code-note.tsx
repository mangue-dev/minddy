"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { MailReceive01Icon, MailSend01Icon } from "@hugeicons/core-free-icons";
import { ClampedBubble } from "@/components/assistant/clamped-bubble";
import type { CodeNotePeer } from "@/lib/code-agent/side-chat";
import { useScrollFade } from "@/lib/use-scroll-fade";

const LABELS = {
  sent: { main: "noteToMain", side_chat: "noteToSideChat" },
  received: { main: "noteFromMain", side_chat: "noteFromSideChat" },
} as const;

/**
 * What one agent told the agent of the conversation beside it (MIN-1279), in
 * the thread of both. `peer` is that other conversation. The words are an
 * agent's, shown as plain text. A long note folds like a sent message, unless
 * the box around it already limits its height (`whole`).
 */
export function CodeNote({ direction, peer, text, whole = false }: {
  direction: keyof typeof LABELS;
  peer: CodeNotePeer;
  text: string;
  whole?: boolean;
}) {
  const t = useTranslations("CodeAgent");
  const words = <p className="content-selectable whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p>;
  return (
    <div data-code-note={direction} className="flex min-w-0 flex-col gap-1 border-l-2 border-border pl-3 text-sm">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <HugeiconsIcon icon={direction === "sent" ? MailSend01Icon : MailReceive01Icon} aria-hidden className="size-3.5 shrink-0" />
        {t(LABELS[direction][peer])}
      </span>
      {whole ? words : <div><ClampedBubble>{words}</ClampedBubble></div>}
    </div>
  );
}

/**
 * The notes that wait above the composer for the next message. They scroll in
 * a box of their own: the composer never moves with them, and the thread keeps
 * its room.
 */
export function WaitingCodeNotes({ notes }: { notes: readonly { peer: CodeNotePeer; text: string }[] }) {
  const t = useTranslations("CodeAgent");
  const { ref, scrollProps } = useScrollFade<HTMLDivElement>();
  return (
    <div className="flex flex-col gap-2">
      <div ref={ref} {...scrollProps} data-waiting-notes className="flex max-h-32 flex-col gap-2 overflow-y-auto overscroll-contain">
        {notes.map((note, index) => (
          <CodeNote key={index} direction="received" peer={note.peer} text={note.text} whole />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("notesWaiting", { count: notes.length })}</p>
    </div>
  );
}
