"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCodeThread } from "./code-thread-context";

/** Stops a command left in the background, by the call that started it; nothing for who cannot. */
export function CommandStopButton({ callId }: { callId: string }) {
  const t = useTranslations("CodeAgent");
  const { stopCommand } = useCodeThread();
  const [stopping, setStopping] = useState(false);
  if (!stopCommand) return null;
  const stop = async () => {
    setStopping(true);
    // Once stopped, the button goes with the end the CLI reports.
    if (await stopCommand(callId)) return;
    setStopping(false);
    toast.error(t("backgroundCommandStopError"));
  };
  return (
    <Button type="button" variant="outline" size="sm" disabled={stopping} onClick={() => void stop()}>
      {t("backgroundCommandStop")}
    </Button>
  );
}
