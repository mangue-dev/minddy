"use client"

import { Collapsible as CollapsiblePrimitive } from "radix-ui"

import { toggleOncePerPress } from "@/lib/overlay-dismiss"
import { cn } from "@/lib/utils"

function Collapsible({
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.Root>) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />
}

function CollapsibleTrigger({
  onClick,
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleTrigger>) {
  return (
    <CollapsiblePrimitive.CollapsibleTrigger
      data-slot="collapsible-trigger"
      onClick={toggleOncePerPress(onClick)}
      {...props}
    />
  )
}

function CollapsibleContent({
  className,
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleContent>) {
  return (
    <CollapsiblePrimitive.CollapsibleContent
      data-slot="collapsible-content"
      // Quoted as a plain literal inside cn() on purpose: glued to a `${…}`
      // template hole, Tailwind's scanner never extracted the open-state class,
      // so the opening animation silently never played for consumers.
      // `forwards`: Radix removes the content after the animation ended. On a
      // busy page a frame came in between, with the content back at its full
      // height and everything under it thrown down (MIN-1386).
      className={cn(
        "overflow-hidden data-[state=closed]:animate-[collapsible-up_180ms_ease-out_forwards] data-[state=open]:animate-[collapsible-down_220ms_ease-out]",
        className
      )}
      {...props}
    />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
