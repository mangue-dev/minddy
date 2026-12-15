"use client"

import * as React from "react"
import { AlertDialog as AlertDialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { Button } from "./button"
import { DialogFooter, DialogHeader } from "./dialog"
import { DIALOG_DESCRIPTION_CLASS, DIALOG_TITLE_CLASS } from "./dialog-text"
import type { DialogIconTone } from "./dialog-icon"
import type { AppIcon } from "@/components/icon"
import { Sheet, SheetClose, SheetDescription, SheetTitle, SheetTrigger } from "./sheet"
import { MobileSheetContent } from "./mobile-sheet"
import { useMobileLayout } from "@/lib/use-mobile-layout"
import { OverlayOpenProvider, useFrozenWhileClosed, useOverlayOpen } from "@/components/ui/overlay-freeze"

function ModalAlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  const tracked = useOverlayOpen({ open, defaultOpen, onOpenChange })
  return (
    <OverlayOpenProvider open={tracked.open} onOpenChange={tracked.onOpenChange}>
      <AlertDialogPrimitive.Root
        data-slot="alert-dialog"
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={tracked.onOpenChange}
        {...props}
      />
    </OverlayOpenProvider>
  )
}

function ModalAlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  )
}

function AlertDialogPortal({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  )
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        // The one modal scrim (`--overlay-scrim`, MIN-931), dialog and sheet
        // alike. No `backdrop-filter` — see the note on SidePanelOverlay.
        "fixed inset-0 z-50 bg-scrim duration-200 data-closed:duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function ModalAlertDialogContent({
  className,
  size = "default",
  overFloatingSurface = false,
  children,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  size?: "default" | "sm"
  /** Opened from a popover or menu, which floating surfaces lift to z-index
      1000 (app/globals.css): the scrim and the card rise above it. */
  overFloatingSurface?: boolean
}) {
  const layer = overFloatingSurface ? "over-floating" : undefined
  // A closing alert keeps its text (components/ui/overlay-freeze.tsx).
  const shown = useFrozenWhileClosed(children)
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay data-layer={layer} />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        data-layer={layer}
        data-size={size}
        className={cn(
          "group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full max-h-[calc(100dvh_-_2rem_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom))] overflow-y-auto -translate-x-1/2 -translate-y-1/2 gap-4 rounded-[2rem] bg-card p-6 ring-1 ring-border duration-200 ease-out outline-none data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-[0.98] data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-[0.98] data-closed:duration-150 data-closed:ease-in",
          className
        )}
        {...props}
      >
        {shown}
      </AlertDialogPrimitive.Content>
    </AlertDialogPortal>
  )
}

/* A confirmation is a dialog: its head, title, description and actions are
   the dialog's own (components/ui/dialog.tsx), with the same slots, so one
   set of rules lays out both, on a desktop and in a phone's sheet. Only the
   Radix primitives differ, for the alertdialog role and its focus. */

/** The dialog's head; a confirmation always has an icon. */
function AlertDialogHeader(props: Omit<React.ComponentProps<typeof DialogHeader>, "icon"> & {
  icon: AppIcon
  tone?: DialogIconTone
}) {
  return <DialogHeader {...props} />
}

/** The dialog's stacked actions. */
function AlertDialogFooter(props: React.ComponentProps<"div">) {
  return <DialogFooter {...props} />
}

function ModalAlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(DIALOG_TITLE_CLASS, className)}
      {...props}
    />
  )
}

function ModalAlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(DIALOG_DESCRIPTION_CLASS, className)}
      {...props}
    />
  )
}

function ModalAlertDialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Action
        data-slot="alert-dialog-action"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

function ModalAlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Cancel
        data-slot="alert-dialog-cancel"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

/* Exported alert dialog: the mobile layout hands it to the shared sheet, as
   `Dialog` does (components/ui/dialog.tsx). A confirmation on a phone is a
   sheet like any other: the grab handle, the close button, swipe to dismiss,
   the screen's corners and the side column of iPhone Duo. Its actions close
   it as Radix's do, unless their click handler prevents it (an action that
   waits for a request before closing). */

const MobileAlertDialog = React.createContext(false)

function AlertDialog(props: React.ComponentProps<typeof ModalAlertDialog>) {
  const mobile = useMobileLayout() === true
  const Root = mobile ? Sheet : ModalAlertDialog
  return <MobileAlertDialog.Provider value={mobile}><Root {...props} /></MobileAlertDialog.Provider>
}

function AlertDialogTrigger(props: React.ComponentProps<typeof ModalAlertDialogTrigger>) {
  const Trigger = React.useContext(MobileAlertDialog) ? SheetTrigger : ModalAlertDialogTrigger
  return <Trigger {...props} />
}

function AlertDialogContent({
  className,
  size = "default",
  overFloatingSurface = false,
  ...props
}: React.ComponentProps<typeof ModalAlertDialogContent>) {
  if (!React.useContext(MobileAlertDialog)) {
    return <ModalAlertDialogContent className={className} size={size} overFloatingSurface={overFloatingSurface} {...props} />
  }
  return (
    <MobileSheetContent
      side="bottom"
      role="alertdialog"
      data-mobile-dialog
      data-mobile-alert
      // What a confirmation is about to do has to be read: its sheet keeps
      // the description, centred under the title like a consent's.
      data-sheet-keeps-description
      data-size={size}
      data-layer={overFloatingSurface ? "over-floating" : undefined}
      className={cn("group/alert-dialog-content mobile-bottom-sheet gap-4 p-4", className)}
      {...props}
    />
  )
}

function AlertDialogTitle(props: React.ComponentProps<typeof ModalAlertDialogTitle>) {
  if (!React.useContext(MobileAlertDialog)) return <ModalAlertDialogTitle {...props} />
  return <SheetTitle {...props} />
}

function AlertDialogDescription(props: React.ComponentProps<typeof ModalAlertDialogDescription>) {
  if (!React.useContext(MobileAlertDialog)) return <ModalAlertDialogDescription {...props} />
  return <SheetDescription {...props} />
}

function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof ModalAlertDialogAction>) {
  if (!React.useContext(MobileAlertDialog)) {
    return <ModalAlertDialogAction className={className} variant={variant} size={size} {...props} />
  }
  return (
    <SheetClose asChild>
      <Button data-slot="alert-dialog-action" variant={variant} size={size} className={cn(className)} {...props} />
    </SheetClose>
  )
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof ModalAlertDialogCancel>) {
  if (!React.useContext(MobileAlertDialog)) {
    return <ModalAlertDialogCancel className={className} variant={variant} size={size} {...props} />
  }
  return (
    <SheetClose asChild>
      <Button data-slot="alert-dialog-cancel" variant={variant} size={size} className={cn(className)} {...props} />
    </SheetClose>
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
