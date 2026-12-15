/**
 * The type of a dialog's title and description, shared by `Dialog`
 * (components/ui/dialog.tsx) and `AlertDialog` (components/ui/alert-dialog.tsx)
 * so that a confirmation reads like any dialog. A centred title can wrap: it
 * keeps a line height rather than `leading-none`.
 */
export const DIALOG_TITLE_CLASS = "text-base leading-snug font-medium";
export const DIALOG_DESCRIPTION_CLASS =
  "text-sm text-balance text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground";
