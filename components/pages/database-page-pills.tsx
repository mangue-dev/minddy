"use client";

import { TypedMentionChip } from "@/components/typed-mention-chip";

/**
 * The pills of a linked-pages cell (MIN-1186): the same pill as a page
 * mention, with the page's current title for this reader. Loaded only once a
 * cell on screen links a page.
 */
export default function DatabasePagePills({ ids }: { ids: string[] }) {
  return (
    <>
      {ids.map((id) => (
        // The pill takes the clicks the cell's own button would take.
        <span key={id} className="pointer-events-auto">
          <TypedMentionChip type="page" id={id} />
        </span>
      ))}
    </>
  );
}
