import type { CSSProperties } from "react";

import { categoryDotStyle } from "@/lib/category-colors";
import { cn } from "@/lib/utils";

/** Shared color marker for categories and database options. In light mode
 the palette's pale colors take a darker shade, to hold 3:1 on white. */
export function Dot({ color, className }: { color: string | null | undefined; className?: string }) {
  return (
    <span
      className={cn("size-2.5 shrink-0 rounded-full bg-(--dot-light) dark:bg-(--dot-dark)", className)}
      style={categoryDotStyle(color) as CSSProperties}
      aria-hidden
    />
  );
}
