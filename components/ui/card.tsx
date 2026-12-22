import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The surface of a card inside the app: the comment composer's gray, without
 * an outer edge. Spread it on the element that paints `bg-control`: the
 * controls inside take the next shade down, and a high-contrast palette gives
 * the card an edge back (app/globals.css, app/theme-presets.css).
 */
const GROUP_SURFACE = { "data-group-surface": "" } as const

/**
 * `outlined` is the standalone card of the sign-in and consent pages; `group`
 * is the card of an app screen.
 */
function Card({
  className,
  size = "default",
  surface = "outlined",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm"; surface?: "outlined" | "group" }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      {...(surface === "group" ? GROUP_SURFACE : undefined)}
      className={cn(
        "group/card flex flex-col gap-5 overflow-hidden rounded-xl py-6 text-sm text-card-foreground",
        surface === "group" ? "bg-control" : "bg-card ring-1 ring-border",
        "has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:gap-4 data-[size=sm]:py-4 data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-6 group-data-[size=sm]/card:px-4 has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-5 group-data-[size=sm]/card:[.border-b]:pb-4",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
        className
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-6 group-data-[size=sm]/card:px-4", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-xl border-t bg-muted/50 px-6 py-4 group-data-[size=sm]/card:px-4 group-data-[size=sm]/card:py-3",
        className
      )}
      {...props}
    />
  )
}

export {
  GROUP_SURFACE,
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
