"use client";

import { DictateButton, type DictateButtonProps } from "@/components/ai-elements/dictate-button";
import { NumoIcon } from "@/components/numo-icon";

/** A single recorder is mounted: at the start of the desktop footer, or as a
    square icon button beside the mobile create button. */
export function CreationDictation({ mobile, busy, busyLabel, ...props }: DictateButtonProps & {
  mobile: boolean;
  busy: boolean;
  busyLabel: string;
}) {
  return <div className="creation-dictation">
    {busy ? <div role="status" className={mobile ? "flex size-11 items-center justify-center" : "flex min-h-11 items-center gap-3 text-sm"}>
      <NumoIcon state="thinking" className="size-6 shrink-0 text-primary" />
      <span className="sr-only">{busyLabel}</span>
    </div> : <DictateButton {...props}
      className={mobile ? "aspect-square size-11 bg-primary/10 text-primary [&_svg]:size-5" : "-ml-2"} />}
  </div>;
}
