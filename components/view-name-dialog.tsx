"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { LayoutGridIcon } from "@hugeicons/core-free-icons";
import { FormDialog } from "@/components/form-dialog";
import { NumoIcon } from "@/components/numo-icon";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { useSubmitShortcut } from "@/lib/keyboard/use-submit-shortcut";

/**
 * Names a view, new or renamed, on the issue board and in a page database.
 * With `descriptionPlaceholder`, a new view can also be described to Numo,
 * which then builds it (MIN-1255).
 */
export function ViewNameDialog({
  open,
  onOpenChange,
  title,
  initialName,
  onSubmit,
  descriptionPlaceholder,
  submitLabel,
  maxLength,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialName: string;
  onSubmit: (name: string, description?: string) => Promise<void>;
  /** Shows the "describe the view to Numo" field (create flow only). */
  descriptionPlaceholder?: string;
  submitLabel?: string;
  maxLength?: number;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const descriptionId = useId();
  const tc = useTranslations("Common");
  const t = useTranslations("Board");
  const withDescription = descriptionPlaceholder !== undefined;
  // ⌘/Ctrl + Enter submits from the name as well as from the description,
  // where Enter alone starts a new line.
  const submitShortcut = useSubmitShortcut();

  // `open` is controlled by the parent, so Radix does not call `onOpenChange`
  // on opening: the fields are seeded here.
  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setDescription("");
  }, [open, initialName]);

  return (
    <FormDialog icon={LayoutGridIcon}
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      className="sm:max-w-sm"
      formProps={submitShortcut}
      submitLabel={submitLabel ?? tc("save")}
      submitDisabled={!name.trim()}
      submitting={busy}
      onSubmit={async () => {
        const trimmed = name.trim();
        if (!trimmed) return;
        setBusy(true);
        try {
          await onSubmit(trimmed, withDescription ? description.trim() || undefined : undefined);
          onOpenChange(false);
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      dictation={withDescription ? {
        context: "agent_instruction",
        onTranscription: (text) => setDescription((value) => `${value}${value ? " " : ""}${text}`),
        disabled: busy,
      } : undefined}
    >
      <Input
        autoFocus={allowInputAutoFocus()}
        value={name}
        maxLength={maxLength}
        onChange={(e) => setName(e.target.value)}
        placeholder={t("viewNamePlaceholder")}
        aria-label={t("viewNamePlaceholder")}
      />
      {withDescription && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={descriptionId} className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <NumoIcon animated={false} className="size-3.5 text-primary" />
            {t("aiDescribeView")}
          </label>
          <Textarea
            id={descriptionId}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={descriptionPlaceholder}
            rows={3}
            className="resize-none"
          />
        </div>
      )}
    </FormDialog>
  );
}
