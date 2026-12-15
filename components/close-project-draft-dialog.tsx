"use client";

import { useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FloppyDiskIcon } from "@hugeicons/core-free-icons";

/**
 * What we ask when the project creation wizard closes en route.
 *
 * Three exits, because there are three intentions and none should cost
 * two gestures: return to the wizard, save the entry for later, or give up.
 * Without “Aborting”, abandoning would mean saving a draft and then
 * go and delete it in the sidebar — the simplest exit would be
 * plus longue.
 *
 * The issue and objective creation dialogs no longer ask: since MIN-776 they
 * keep their content across a close and save it as a draft on their own. The
 * wizard still asks because its draft is a database row shared with the
 * sidebar, which a silent save would add without the person knowing.
 */
export function CloseProjectDraftDialog({
  open,
  onOpenChange,
  onSave,
  onDiscard,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const t = useTranslations("Projects");
  const tCommon = useTranslations("Common");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader icon={FloppyDiskIcon}>
          <AlertDialogTitle>{t("draftCloseTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("draftCloseDescription")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {/* Stacked from the last child: Save on top, then Discard, then the
            way back to the draft. */}
        <AlertDialogFooter>
          <AlertDialogCancel>{t("draftCloseCancel")}</AlertDialogCancel>
          {/* `variant`, not a colored `className`: `AlertDialogAction`
 places the button classes on a parent Slot, so a color
 written here does not pass through tailwind-merge and loses against that of the
 variant — the button remained blue. */}
          <AlertDialogAction
            variant="destructive"
            onClick={onDiscard}
          >
            {t("draftCloseDiscard")}
          </AlertDialogAction>
          <AlertDialogAction onClick={onSave}>
            {tCommon("save")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
