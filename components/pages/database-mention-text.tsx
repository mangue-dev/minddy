"use client";

import { TypedMentionChip, TypedMentionText } from "@/components/typed-mention-chip";
import { splitMentionLinks } from "@/lib/mention-link";

/**
 * A database text cell that holds mentions (MIN-1187): its text, and each
 * mention as the pill a page body shows, with the target's current label for
 * this reader. Loaded only once a cell on screen holds a mention.
 */
export default function DatabaseMentionText({ value, plain = false }: { value: string; plain?: boolean }) {
  return (
    <>
      {splitMentionLinks(value).map((piece, index) =>
        typeof piece === "string" ? piece
          // A hover card shows `@Label`: no pill opens a card inside a card.
          : plain ? <TypedMentionText key={index} type={piece.type} id={piece.id} meta={piece.meta} />
          // The pill takes the clicks the cell's own button would take.
          : (
            <span key={index} className="pointer-events-auto">
              <TypedMentionChip type={piece.type} id={piece.id} meta={piece.meta} />
            </span>
          ))}
    </>
  );
}
