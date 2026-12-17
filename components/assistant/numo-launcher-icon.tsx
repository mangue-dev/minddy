"use client";

import { cn } from "@/lib/utils";
import { NumoIcon } from "@/components/numo-icon";

/** Static launcher icon with the same blue unread dot as conversation history.
    A question Numo is waiting on turns the dot orange: a blue dot read as
    "done", when the turn is in fact blocked on the user. */
export function NumoLauncherIcon({
  unread,
  question = false,
  outlineWidth,
  className,
}: {
  unread: boolean;
  question?: boolean;
  /** See `NumoFace`: `3` beside icons of the icon set. */
  outlineWidth?: number;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <NumoIcon animated={false} outlineWidth={outlineWidth} className="size-full" />
      {unread && <LauncherUnreadDot question={question} />}
    </span>
  );
}

/** The launcher's unread dot, over the corner of an icon in a `relative` box (MIN-1132: also beside the assistant's mode tabs). */
export function LauncherUnreadDot({ question = false, className }: {
  question?: boolean;
  /** Overrides the corner placement, e.g. for a dot beside a label. */
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute -right-1 -top-1 size-2 rounded-full ring-2 ring-sidebar",
        question ? "bg-orange-500 dark:bg-orange-400" : "bg-blue-500 dark:bg-blue-400",
        className,
      )}
    />
  );
}
