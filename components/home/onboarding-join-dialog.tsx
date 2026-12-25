"use client";

import { GROUP_SURFACE } from "@/components/ui/card";
import { HugeiconsIcon } from "@hugeicons/react";
import { Upload06Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { useAnalytics } from "@/lib/use-analytics";

/**
 * “Join a project”, from the onboarding tour and from the project creation
 * wizard, where the person may realize they were about to duplicate what
 * their team already has.
 *
 * Nobody joins a project on their own: a member invites them by email. The
 * dialog says two things, in this order: the address to send, which is the
 * only thing to do here, then what the other person does with it, so it can
 * be passed on to them.
 */
export function OnboardingJoinDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Onboarding");
  const tc = useTranslations("Common");
  const { user } = useAuth();
  const email = user?.email ?? "";
  const { track } = useAnalytics();
  useEffect(() => {
    if (open) track("onboarding_join_opened", {});
  }, [open, track]);

  // `navigator.share` does not exist on most desktop browsers:
  // the button only appears where a share sheet will actually open.
  // Resolved after mounting — the server has no `navigator`, and a rendering that
  // would depend on it would not be able to hydrate.
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const emailCopy = useCopyFeedback();
  const copy = async () => {
    // The confirmation is the button's icon and the dialog's own live region:
    // the modal hides the toaster from screen readers.
    if (!(await emailCopy.copy(email))) toast.error(tc("copyFailed"));
  };

  const share = async () => {
    try {
      await navigator.share({ title: t("joinShareTitle"), text: email });
    } catch {
      // Sharing canceled from the native sheet: this is not an error.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader icon={UserAdd01Icon}>
          <DialogTitle>{t("joinTitle")}</DialogTitle>
          <DialogDescription>{t("joinDesc")}</DialogDescription>
        </DialogHeader>

        <div {...GROUP_SURFACE} className="flex flex-col gap-3 rounded-2xl bg-control p-3">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-muted-foreground">
              {t("joinEmailLabel")}
            </p>
            <AppTooltip label={email}>
              <p className="truncate font-mono text-sm text-foreground">{email}</p>
            </AppTooltip>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={() => void copy()} disabled={!email}>
              <CopyStateIcon copied={emailCopy.copied} />
              {tc("copy")}
            </Button>
            <CopyStatus state={emailCopy.state} copiedLabel={tc("copied")} failedLabel={tc("copyFailed")} />
            {canShare && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void share()}
                disabled={!email}
              >
                <HugeiconsIcon icon={Upload06Icon} />
                {tc("share")}
              </Button>
            )}
          </div>
        </div>

        <ol className="ml-4 flex list-decimal flex-col gap-1.5 text-sm text-muted-foreground marker:text-muted-foreground/70">
          <li>{t("joinStep1")}</li>
          <li>{t("joinStep2")}</li>
        </ol>

        <p className="text-xs text-muted-foreground">
          {t("joinOutroInbox")}
        </p>
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
