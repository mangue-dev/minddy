"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { CodeDevice } from "@/lib/code-agent/remote";
import { isMachineBehind } from "@/lib/code-agent/runner-version";
import { requestRunnerUpdate, useMachineUpdateDismissal, useRunnerUpdate } from "@/lib/code-agent/use-runner-update";
import { useCodeMachineName } from "./code-machine";

/**
 * The computer chosen for a new conversation runs an older runner than
 * minddy (MIN-1352): says so where it is chosen, with the update the settings
 * offer. It prevents nothing and can be closed, until minddy's next version.
 * Only for a runner of the person's own: a shared one is its owner's to
 * update, and a desktop app updates itself.
 */
export function CodeMachineUpdate({ device }: { device: CodeDevice | null }) {
  if (!device || device.kind !== "runner" || device.owner || !isMachineBehind(device.version)) return null;
  return <RunnerUpdateBanner key={device.id} device={device} />;
}

function RunnerUpdateBanner({ device }: { device: CodeDevice }) {
  const t = useTranslations("CodeMachines");
  const client = useQueryClient();
  const name = useCodeMachineName()(device);
  const update = useRunnerUpdate(device.id);
  const { dismissed, dismiss } = useMachineUpdateDismissal(device.id);
  const [sending, setSending] = useState(false);

  // Installed: the runner restarts, then reports its new version.
  if (dismissed || update?.status === "done") return null;

  const failed = update?.status === "failed";
  const waiting = update !== null && !failed;
  const send = async () => {
    setSending(true);
    try {
      await requestRunnerUpdate(client, device.id);
    } catch {
      toast.error(t("updateFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-lg bg-surface-sunken py-1.5 pr-1.5 pl-3 text-sm">
      <p role="status" className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {waiting ? t("updateSent", { name })
          : !failed ? t("behind", { name })
          : update.reason === "device_offline" ? t("updateFailed") : t("updateNotInstalled", { name })}
      </p>
      {waiting ? null : (
        <Button type="button" variant="outline" size="sm" className="shrink-0" disabled={sending} onClick={() => void send()}>
          {sending ? <Spinner /> : null}
          {t("update")}
        </Button>
      )}
      <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label={t("updateDismiss")} onClick={dismiss}>
        <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" aria-hidden />
      </Button>
    </div>
  );
}
