"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { ignoreRepeatedPress } from "@/lib/overlay-dismiss"
import { haptic } from "@/lib/mobile/haptics"
import { COARSE_INSET_HIT_AREA, COARSE_ROW } from "./touch-target"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckIcon } from "@hugeicons/core-free-icons"
import { useOverlayCollisionPadding, useWindowControlsOverlayPage } from "@/components/ui/overlay-collision-padding"
import { useListScrollFade } from "@/components/ui/menu-scroll-fade"

function Select({
  onValueChange,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return (
    <SelectPrimitive.Root
      data-slot="select"
      onValueChange={(value) => {
        // A light tick in the mobile app (MIN-959); nothing elsewhere.
        haptic("selection")
        onValueChange?.(value)
      }}
      {...props}
    />
  )
}

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-0", className)}
      {...props}
    />
  )
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

const SELECT_TRIGGER_CLASS = `pointer-coarse:touch-manipulation ${COARSE_INSET_HIT_AREA} flex h-11 w-fit items-center justify-between gap-2 rounded-lg bg-control px-3.5 py-1.5 font-sans font-normal text-base app-desktop:text-sm whitespace-nowrap transition-colors outline-none select-none hover:bg-control-hover active:bg-control-hover data-pressed:bg-control-hover aria-expanded:bg-control-hover focus-visible:outline-none focus-visible:ring-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-11 data-[size=default]:app-desktop:h-9 data-[size=sm]:h-8 data-[size=sm]:app-desktop:h-8 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default"
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        SELECT_TRIGGER_CLASS,
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

/**
 * A button dressed as a select's trigger, for a picker that opens its own list
 * (a searchable one in a popover) and must sit among selects unnoticed. The
 * host puts the value in a `data-slot="select-value"` span.
 */
function SelectButton({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<"button"> & {
  size?: "sm" | "default"
}) {
  return (
    <button
      type="button"
      data-slot="select-trigger"
      data-size={size}
      className={cn(SELECT_TRIGGER_CLASS, className)}
      {...props}
    >
      {children}
      <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
    </button>
  )
}

function SelectContent({
  className,
  children,
  position: positionProp,
  align = "center",
  collisionPadding,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const windowControls = useWindowControlsOverlayPage()
  const defaultCollisionPadding = useOverlayCollisionPadding()
  // Radix places an item-aligned list with a fixed 10 px margin from the
  // window and ignores `collisionPadding`, so it can open under the window
  // controls of the desktop app. There the list hangs from its trigger.
  const position = positionProp ?? (windowControls ? "popper" : "item-aligned")
  // The viewport scrolls inside the surface: options past an edge fade there.
  const fade = useListScrollFade<HTMLDivElement>()
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        data-align-trigger={position === "item-aligned"}
        className={cn(
                                  "relative z-50 max-h-(--radix-select-content-available-height) w-max min-w-[max(var(--radix-select-trigger-width),12rem)] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-xl app-mobile:rounded-[26px] bg-popover p-2 text-popover-foreground shadow-md ring-1 ring-border duration-150 ease-out data-closed:duration-120 data-closed:ease-in data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
                                  position === "popper" &&
                                    "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
                                  className
                                )}
        position={position}
        align={align}
        collisionPadding={collisionPadding ?? defaultCollisionPadding}
        {...props}
        onPointerDownOutside={ignoreRepeatedPress(props.onPointerDownOutside)}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          ref={fade.ref}
          style={fade.scrollProps.style}
          onScroll={fade.scrollProps.onScroll}
          data-position={position}
          className={cn(
            "data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)",
            position === "popper" && ""
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-2 py-1 text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}

/**
 * `warning` marks an option that lifts a safeguard (a code agent's full
 * access): it stays orange when highlighted, rather than taking the accent.
 */
function SelectItem({
  className,
  children,
  variant,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item> & {
  variant?: "warning"
}) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      data-variant={variant}
      className={cn(
        `relative flex min-h-8 max-[1199px]:min-h-10 ${COARSE_ROW} w-full cursor-default items-center gap-1.5 rounded-sm app-mobile:rounded-[18px] py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent active:bg-accent data-pressed:bg-accent data-highlighted:text-accent-foreground not-data-variant:data-highlighted:**:text-accent-foreground data-[variant=warning]:data-highlighted:bg-surface-warning data-[variant=warning]:active:bg-surface-warning data-[variant=warning]:data-highlighted:text-warning-strong data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2`,
        className
      )}
      {...props}
    >
      <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <HugeiconsIcon icon={CheckIcon} className="pointer-events-none" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-2 my-1 h-px bg-menu-separator", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "z-10 flex min-h-8 cursor-default items-center justify-center bg-transparent py-1 transition-colors hover:text-accent-foreground [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon
      />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "z-10 flex min-h-8 cursor-default items-center justify-center bg-transparent py-1 transition-colors hover:text-accent-foreground [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon
      />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectButton,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
