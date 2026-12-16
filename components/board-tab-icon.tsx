import { HugeiconsIcon } from "@hugeicons/react";
import {
  DatabaseIcon,
  File02Icon,
  MessageMultiple01Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import type { PublicSiteTab } from "@/lib/feedback/types";
import { PageIconGlyph } from "@/components/page-icon";
import { pageIconValue } from "@/lib/page-icon";

const KIND_ICON = {
  feedback: MessageMultiple01Icon,
  view: ViewIcon,
  page: File02Icon,
  database: DatabaseIcon,
} as const;

/**
 * The icon of a collaboration board tab (MIN-1060), the same on the public
 * board and in the owner's tab order: a page's or a database's own icon when
 * it has one, otherwise the icon of its kind.
 */
export function BoardTabIcon({
  kind,
  icon,
  className,
}: {
  kind: PublicSiteTab["kind"];
  icon?: string | null;
  className?: string;
}) {
  if (pageIconValue(icon)) {
    return <span aria-hidden className={cn("shrink-0 text-sm leading-none", className)}><PageIconGlyph icon={icon} /></span>;
  }
  return <HugeiconsIcon aria-hidden icon={KIND_ICON[kind]} className={cn("size-3.5 shrink-0", className)} />;
}
