"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ComputerIcon } from "@hugeicons/core-free-icons";
import { EmptyScene } from "@/components/empty-scene";
import { Button } from "@/components/ui/button";
import { isCodeDeviceOnline, type CodeDevice } from "@/lib/code-agent/remote";
import { CodeMachineStatusDot, useCodeMachineName } from "./code-machine";

/**
 * Why a new code conversation cannot start, in place of its composer
 * (MIN-1214): no computer connected to the account, none of them online, or
 * none online with a CLI ready. Each machine shows with its state, and the
 * one action is adding a computer. The composer takes its place once a
 * machine comes online, from the machines' own reads.
 */
export function CodeNoMachine({ machines, onAdd, className }: {
  /** Every machine of the account, online first. */
  machines: readonly CodeDevice[];
  onAdd: () => void;
  className?: string;
}) {
  const t = useTranslations("CodeMachines");
  const format = useFormatter();
  const name = useCodeMachineName();
  const now = Date.now();
  const online = machines.filter((device) => isCodeDeviceOnline(device, now));
  const title = machines.length === 0 ? t("noneConnected")
    : online.length === 0 ? t("noneOnline", { count: machines.length })
    : t("noneReady", { count: online.length });

  return (
    <EmptyScene size="compact" icon={ComputerIcon} title={title} className={className}>
      <div className="flex w-full flex-col items-center gap-4">
        {machines.length > 0 ? (
          <ul className="flex flex-col gap-1.5 text-sm">
            {machines.map((device) => (
              <li key={device.id} className="flex min-w-0 items-center gap-2">
                <CodeMachineStatusDot device={device} now={now} />
                <span className="truncate">{name(device)}</span>
                <span className="shrink-0 text-muted-foreground">
                  {isCodeDeviceOnline(device, now)
                    ? t("noCliReady")
                    : t("seen", { when: format.relativeTime(new Date(device.seenAt), now) })}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <Button type="button" size="sm" onClick={onAdd}>{t("addMachine")}</Button>
      </div>
    </EmptyScene>
  );
}
