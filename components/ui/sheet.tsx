"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { escapeClosesMenusFirst } from "@/lib/escape-layers"
import { ignoreRepeatedPress, releasePoppersBelow } from "@/lib/overlay-dismiss"
import { CloseButton } from "./close-button"
import { OverlayOpenProvider, useFrozenWhileClosed, useOverlayOpen } from "@/components/ui/overlay-freeze"

function Sheet({ open, defaultOpen, onOpenChange, ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const tracked = useOverlayOpen({ open, defaultOpen, onOpenChange })
  return (
    <OverlayOpenProvider open={tracked.open} onOpenChange={tracked.onOpenChange}>
      <SheetPrimitive.Root
        data-slot="sheet"
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={tracked.onOpenChange}
        {...props}
      />
    </OverlayOpenProvider>
  )
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        // The one modal scrim (`--overlay-scrim`, MIN-931). No
        // `backdrop-filter` — see the note on SidePanelOverlay.
        "fixed inset-0 z-50 bg-scrim duration-200 data-closed:duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
      // The overlay is portaled, but React bubbles its events through the
      // component tree: a sheet opened from a card handed the tap that
      // closes it to that card, which opened. Stopped here, the tap only
      // closes the sheet (Radix still closes it from its capture listener).
      onClick={(event) => {
        props.onClick?.(event)
        event.stopPropagation()
      }}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  overlayClassName,
  autoFocusOnOpen = false,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  /** Override classes applied to the backdrop overlay. */
  overlayClassName?: string
  /**
   * Let Radix move focus into the sheet on open (its native behaviour). Off by
   * default so the sheet doesn't steal focus from the trigger and doesn't fire
   * focus-triggered tooltips on the first focusable element. Escape / click
   * outside still close, and the focus-trap engages as soon as you Tab in.
   */
  autoFocusOnOpen?: boolean
}) {
  // Suppress Radix's open-focus by default; still forward the consumer's handler.
  const handleOpenAutoFocus = (event: Event) => {
    if (!autoFocusOnOpen) event.preventDefault()
    onOpenAutoFocus?.(event)
    releasePoppersBelow(event)
  }
  // A closing sheet keeps what it showed (components/ui/overlay-freeze.tsx).
  const shown = useFrozenWhileClosed(children)

  return (
    <SheetPortal>
      <SheetOverlay className={overlayClassName} />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        onOpenAutoFocus={handleOpenAutoFocus}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-card bg-clip-padding text-sm shadow-lg transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-closed:duration-180 data-closed:ease-in data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-[side=bottom]:data-open:slide-in-from-bottom-full data-[side=left]:data-open:slide-in-from-left-full data-[side=right]:data-open:slide-in-from-right-full data-[side=top]:data-open:slide-in-from-top-full data-closed:animate-out data-closed:fade-out-0 data-[side=bottom]:data-closed:slide-out-to-bottom-full data-[side=left]:data-closed:slide-out-to-left-full data-[side=right]:data-closed:slide-out-to-right-full data-[side=top]:data-closed:slide-out-to-top-full",
          className
        )}
        {...props}
        onEscapeKeyDown={escapeClosesMenusFirst(props.onEscapeKeyDown)}
        onPointerDownOutside={ignoreRepeatedPress(props.onPointerDownOutside)}
      >
        {shown}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <CloseButton className="absolute top-3 right-3" />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-base font-medium text-foreground", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
