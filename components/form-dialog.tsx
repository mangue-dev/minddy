"use client";

import type { ComponentProps, FormEvent, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DictateButton } from "@/components/ai-elements/dictate-button";
import { SendShortcutTooltip } from "@/components/send-shortcut";
import type { DictationContext } from "@/lib/dictation-context";
import { useValueWhileOpen } from "@/lib/use-dialog-close-content";
import type { AppIcon } from "@/components/icon";
import { cn } from "@/lib/utils";

/**
 * The base of small modal forms: same closure (the Cancel action, Escape,
 * outside click), same action bar and, when relevant, same microphone
 * connected to the field controlled by the caller. The head always carries an
 * icon, which hides the close cross (DESIGN.md, "Dialog anatomy"), so the
 * action bar always offers Cancel.
 *
 * The big composers (ticket, objective, feedback) keep their fields rich
 * and their orchestration Numo; they can reuse `FormDialogActions` as soon as
 * that their actions no longer need additional commands.
 */
export function FormDialog({
  open,
  onOpenChange,
  icon,
  title: titleProp,
  description: descriptionProp,
  children,
  onSubmit,
  submitLabel,
  submitDisabled,
  cancelLabel,
  onCancel,
  submitting = false,
  submitIcon,
  className,
  contentProps,
  formClassName = "flex flex-col gap-3",
  formProps,
  dictation,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The icon centred at the head of the dialog (`DialogHeader`). */
  icon: AppIcon;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  onSubmit: () => void | Promise<void>;
  submitLabel: string;
  submitDisabled?: boolean;
  /** Renames the way out; it reads "Cancel" without it. */
  cancelLabel?: ReactNode;
  onCancel?: () => void;
  submitting?: boolean;
  submitIcon?: ReactNode;
  className?: string;
  contentProps?: Omit<ComponentProps<typeof DialogContent>, "children" | "className">
    & { [attribute: `data-${string}`]: string };
  formClassName?: string;
  formProps?: Omit<ComponentProps<"form">, "children" | "className" | "onSubmit">;
  /** Direct connection: the transcript is delivered to the state which controls the input. */
  dictation?: {
    onTranscription: (text: string) => void;
    context: DictationContext;
    feature?: "feedback_voice";
    disabled?: boolean;
    onProcessingChange?: (processing: boolean) => void;
    autoStart?: boolean;
  };
}) {
  // A title built from a target the caller clears on close stays as it was
  // while the dialog fades out.
  const title = useValueWhileOpen(open, titleProp);
  const description = useValueWhileOpen(open, descriptionProp);
  const cancel = () => {
    if (onCancel) onCancel();
    else onOpenChange(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // React bubbles through portals: a dialog opened from a field submits its own form.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!submitDisabled && !submitting) void onSubmit();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={className} {...contentProps}>
        <DialogHeader icon={icon}>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form {...formProps} onSubmit={handleSubmit} className={formClassName}>
          {children}
          <FormDialogActions
            submitLabel={submitLabel}
            submitDisabled={submitDisabled}
            submitting={submitting}
            submitIcon={submitIcon}
            cancelLabel={cancelLabel}
            onCancel={cancel}
            dictation={dictation}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Common bar, exported for composers who cannot use the shell. */
export function FormDialogActions({
  submitLabel,
  submitDisabled,
  submitting = false,
  submitIcon,
  cancelLabel,
  onCancel,
  dictation,
  className,
}: {
  submitLabel: string;
  submitDisabled?: boolean;
  submitting?: boolean;
  submitIcon?: ReactNode;
  cancelLabel?: ReactNode;
  onCancel?: () => void;
  dictation?: {
    onTranscription: (text: string) => void;
    context: DictationContext;
    feature?: "feedback_voice";
    disabled?: boolean;
    onProcessingChange?: (processing: boolean) => void;
    autoStart?: boolean;
  };
  className?: string;
}) {
  const tCommon = useTranslations("Common");
  return (
    <DialogFooter className={cn("mt-3", className)}>
      {dictation ? (
        // Stacked with the other actions, dictation is a button with its
        // label, under the way out (app/globals.css styles it in a sheet).
        <div data-sheet-auxiliary-action>
          <DictateButton
            onTranscription={dictation.onTranscription}
            context={dictation.context}
            feature={dictation.feature}
            disabled={dictation.disabled || submitting}
            onProcessingChange={dictation.onProcessingChange}
            autoStart={dictation.autoStart}
            showLabel
            className="min-h-9 w-full justify-center bg-control text-foreground hover:bg-control-hover"
          />
        </div>
      ) : null}
      {/* Always rendered: without the cross, it is the dialog's visible way out. */}
      <Button type="button" variant="ghost" disabled={submitting} onClick={onCancel}>
        {cancelLabel ?? tCommon("cancel")}
      </Button>
      <SendShortcutTooltip scope="form" label={submitLabel}>
        <Button type="submit" disabled={submitDisabled || submitting}>
          {submitIcon}
          {submitLabel}
        </Button>
      </SendShortcutTooltip>
    </DialogFooter>
  );
}
