import { cn } from "@/lib/utils";

/**
 * GitHub's five-block square: the proportion of additions and removals, read
 * at a glance. The numerical counters tell the volume, this bar says the
 * NATURE of the change — a rewritten file and an expanded file don't look
 * alike, even at +40/−40.
 *
 * Alone in its file because the landing shows it too: the other marks
 * translate, and would send the `PullRequests` catalog to every visitor.
 */
export function DiffStatBar({ additions, deletions }: { additions: number; deletions: number }) {
  const total = additions + deletions;
  // A non-zero side is always worth at least one block, and never all five when
  // the other exists: on +2/−300, rounding would otherwise erase the addition, and a
  // purely added file would no longer be distinguishable from a retouched file.
  const green =
    total === 0
      ? 0
      : deletions === 0
        ? 5
        : additions === 0
          ? 0
          : Math.min(4, Math.max(1, Math.round((additions / total) * 5)));
  const red = total === 0 ? 0 : 5 - green;

  return (
    <span className="flex shrink-0 gap-px" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={cn(
            "size-2 rounded-[1px]",
            i < green
              ? "bg-success"
              : i < green + red
                ? "bg-destructive"
                : "bg-border",
          )}
        />
      ))}
    </span>
  );
}
