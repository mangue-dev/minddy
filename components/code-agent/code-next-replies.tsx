"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/**
 * The replies the agent offers once its turn ended (MIN-1302), over the
 * composer: in the thread, a long answer would leave them out of view. A
 * click sends the text as it reads: nothing is cut nor hidden, so the person
 * knows what they say.
 */
export function CodeNextReplies({ replies, onPick }: {
  replies: readonly string[];
  onPick: (reply: string) => void;
}) {
  const t = useTranslations("CodeAgent");
  return (
    <ul aria-label={t("nextReplies")} className="flex flex-wrap gap-2">
      {replies.map((reply) => (
        <li key={reply} className="max-w-full">
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-9 max-w-full rounded-2xl py-2 text-left font-normal whitespace-normal [overflow-wrap:anywhere]"
            onClick={() => onPick(reply)}
          >
            {reply}
          </Button>
        </li>
      ))}
    </ul>
  );
}
