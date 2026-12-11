import * as React from "react"

import { cn } from "@/lib/utils"

type MetaListProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The facts, in reading order. Empty values (null, false, "") are skipped. */
  items: readonly React.ReactNode[]
}

/**
 * A run of short facts about one thing ("3 projects", "Connected Jul 12",
 * "main") set apart by spacing alone. DESIGN.md forbids a glyph between
 * words; this is what a meta line uses instead.
 *
 * Items wrap as whole units. A plain space sits between them: a flex container
 * does not render it, but copying the text and screen readers keep the word
 * boundary.
 */
function MetaList({ items, className, ...props }: MetaListProps) {
  const shown = items.filter(
    (item) => item !== null && item !== undefined && item !== false && item !== ""
  )
  if (shown.length === 0) return null
  return (
    <span
      data-slot="meta-list"
      className={cn("inline-flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5", className)}
      {...props}
    >
      {shown.map((item, index) => (
        <React.Fragment key={index}>
          {index > 0 ? " " : null}
          <span className="min-w-0">{item}</span>
        </React.Fragment>
      ))}
    </span>
  )
}

export { MetaList }
