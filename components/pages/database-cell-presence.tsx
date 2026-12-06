"use client";

import { useDatabaseCellPeer } from "@/lib/database-cell-presence";

/**
 * The collaborator editing a database cell (MIN-1065): a frame in their caret
 * color around the cell and their name on its corner, as a caret carries it in
 * a page's text. Drawn inside the cell, which must be positioned; it takes no
 * pointer events, so the cell under it stays editable.
 */
export function DatabaseCellPresence({ databaseId, entryId, propertyId }: {
  databaseId: string;
  entryId: string;
  propertyId: string;
}) {
  const peer = useDatabaseCellPeer(databaseId, entryId, propertyId);
  if (!peer) return null;
  return (
    <span
      data-cell-peer={peer.sessionId}
      className="pointer-events-none absolute inset-0 z-10 block"
      style={{ boxShadow: `inset 0 0 0 2px ${peer.color}` }}
    >
      {peer.name && (
        <span
          className="absolute top-0 right-0 max-w-full truncate rounded-bl-[3px] px-1 text-[10px] leading-[14px] font-medium text-white"
          style={{ backgroundColor: peer.color }}
        >
          {peer.name}
        </span>
      )}
    </span>
  );
}
