"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { integrationKeyEnvLine } from "@/lib/feedback/integration-contract";
import type { IntegrationKind } from "@/lib/types";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

/** A new integration key, as the `.env` line to paste. It is shown once: a copy
    that silently failed would lose it, so the button reports its outcome. */
export function IntegrationKeyLine({
  kind,
  apiKey,
}: {
  kind: IntegrationKind;
  apiKey: string;
}) {
  const t = useTranslations("Settings");
  const tCommon = useTranslations("Common");
  const { state, copied, copy } = useCopyFeedback();
  const envLine = integrationKeyEnvLine(kind, apiKey);

  return (
    <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-primary/25 bg-primary/5 p-4">
      <code className="min-w-0 flex-1 overflow-x-auto rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs whitespace-nowrap">
        {envLine}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("copyKey")}
        onClick={async () => {
          if (!(await copy(envLine))) toast.error(tCommon("copyFailed"));
        }}
      >
        <CopyStateIcon copied={copied} checkClassName="text-success" />
      </Button>
      {/* Inside the dialog: the modal hides the toaster from screen readers. */}
      <CopyStatus state={state} copiedLabel={t("keyCopied")} failedLabel={tCommon("copyFailed")} />
    </div>
  );
}
