import { cn } from "@/lib/utils"
import { AppIcon } from "@/components/icon"

export type DialogIconTone = "default" | "destructive"

/**
 * The round icon that heads every dialog and alert dialog (MIN-1155), centred
 * above the title, on a desktop as in a phone's sheet. It says at a glance
 * what the dialog is about: the accent for a question or a form, the
 * destructive tone for a deletion. `DialogHeader` and `AlertDialogHeader`
 * render it from their `icon` prop; callers never place it themselves.
 */
export function DialogIcon({
  icon,
  tone = "default",
  className,
}: {
  icon: AppIcon
  tone?: DialogIconTone
  className?: string
}) {
  return (
    <span
      aria-hidden
      data-slot="dialog-icon"
      data-tone={tone}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full",
        tone === "destructive" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
        className,
      )}
    >
      <AppIcon icon={icon} className="size-5" />
    </span>
  )
}
