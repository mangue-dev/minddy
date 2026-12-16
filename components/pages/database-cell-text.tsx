"use client";

import { lazy, Suspense } from "react";
import { hasDatabaseMention } from "@/lib/database-text-mentions";
import { splitMentionLinks } from "@/lib/mention-link";

// The pills and their label resolution load with the first cell that holds a
// mention: a database of plain text never downloads them (MIN-1187).
const DatabaseMentionText = lazy(() => import("./database-mention-text"));

/** A mention as text while its pill loads: `@…`, never its stored label. */
function pending(value: string): string {
  return splitMentionLinks(value).map((piece) => typeof piece === "string" ? piece : "@…").join("");
}

/**
 * The text of a database cell. Plain text renders as it always has; a text
 * with mentions renders them as pills (`plain`: as `@Label`, for a hover card).
 */
export function DatabaseCellText({
  value,
  plain = false,
  className = "min-w-0 truncate",
}: {
  value: string;
  plain?: boolean;
  className?: string;
}) {
  if (!hasDatabaseMention(value)) return <span className={className}>{value}</span>;
  return (
    <span className={className}>
      <Suspense fallback={pending(value)}>
        <DatabaseMentionText value={value} plain={plain} />
      </Suspense>
    </span>
  );
}
