"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { Delete02Icon } from "@hugeicons/core-free-icons"
import { Checkbox } from "./checkbox"
import { Spinner } from "./spinner"
import type { AppIcon } from "@/components/icon"
import { useValueWhileOpen } from "@/lib/use-dialog-close-content"
import {
  allowRepeatDeletions,
  REPEAT_DELETION_MINUTES,
  repeatDeletionsAllowed,
  type RepeatableDeletion,
} from "@/lib/repeat-deletions"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog"

/**
 * A confirmation dialog for a destructive action.
 *
 * Both button labels are REQUIRED and have no defaults. They used to default to
 * "Delete" / "Cancel", which was a trap in a localized app: a caller naturally
 * passes `confirmLabel` (the dangerous button is the one you think about) and
 * forgets `cancelLabel`, so the cancel button silently kept the English default
 * while the rest of the dialog was translated. Nothing failed — not the build,
 * not the type-check — and the bug shipped. Requiring both moves that omission
 * to compile time, where it belongs.
 */
export interface ConfirmDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  confirmLabel: React.ReactNode
  cancelLabel: React.ReactNode
  onConfirm: () => void | Promise<void>
  isLoading?: boolean
  closeOnConfirm?: boolean
  /** Forwarded to the dialog content as `data-testid`. */
  testId?: string
  /** Opened from a popover or menu: see `AlertDialogContent`. */
  overFloatingSurface?: boolean
  /** The icon at the head of the dialog: a bin by default. A removal that
      deletes nothing (a member, a link) names its own. */
  icon?: AppIcon
  /**
   * Offers not to ask again for a few minutes when the same kind of item is
   * deleted again (MIN-1266). Only for a single item that the trash or undo
   * gives back; see "Destructive actions ask first" in DESIGN.md.
   */
  repeatable?: RepeatableDeletion
}

function SkipConfirmation({ checked, disabled, onChange }: {
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  const t = useTranslations("Common")
  return (
    <label className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={(next) => onChange(next === true)} />
      {t("skipConfirmation", { minutes: REPEAT_DELETION_MINUTES })}
    </label>
  )
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title: titleProp,
  description: descriptionProp,
  confirmLabel: confirmLabelProp,
  cancelLabel,
  onConfirm,
  isLoading: isLoadingProp,
  closeOnConfirm = true,
  testId,
  overFloatingSurface,
  icon = Delete02Icon,
  repeatable,
}: ConfirmDeleteDialogProps) {
  const [isPending, setIsPending] = React.useState(false)
  const isLoading = isLoadingProp ?? isPending
  // Callers often open this on a target they clear on close: the copy built
  // from it stays as it was while the dialog fades out.
  const title = useValueWhileOpen(open, titleProp)
  const description = useValueWhileOpen(open, descriptionProp)
  const confirmLabel = useValueWhileOpen(open, confirmLabelProp)

  const offersSkip = useValueWhileOpen(open, repeatable !== undefined)
  const [skipNext, setSkipNext] = React.useState(false)
  // Whether this opening shows the dialog, decided once it opens: a repeatable
  // deletion the person asked not to confirm again runs straight away. One
  // that fails and leaves `open` set shows the dialog after all. `handled`
  // keeps a target that changes while the dialog is up from deciding again.
  const [asking, setAsking] = React.useState(false)
  const handled = React.useRef(false)

  async function confirm() {
    try {
      setIsPending(true)
      await onConfirm()
      if (closeOnConfirm) onOpenChange(false)
    } finally {
      setIsPending(false)
    }
  }

  const latestConfirm = React.useRef(confirm)
  React.useLayoutEffect(() => {
    latestConfirm.current = confirm
  })
  React.useLayoutEffect(() => {
    if (!open) {
      handled.current = false
      setAsking(false)
      return
    }
    if (handled.current) return
    handled.current = true
    setSkipNext(false)
    if (!repeatable || !repeatDeletionsAllowed(repeatable)) {
      setAsking(true)
      return
    }
    void latestConfirm.current().finally(() => {
      if (handled.current) setAsking(true)
    })
  }, [open, repeatable])

  async function handleConfirm(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (repeatable && skipNext) allowRepeatDeletions(repeatable)
    await confirm()
  }

  return (
    <AlertDialog open={open && (!repeatable || asking)} onOpenChange={onOpenChange}>
      <AlertDialogContent data-testid={testId} overFloatingSurface={overFloatingSurface}>
        <AlertDialogHeader icon={icon} tone="destructive">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        {offersSkip && (
          <SkipConfirmation checked={skipNext} disabled={isLoading} onChange={setSkipNext} />
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading && <Spinner className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
