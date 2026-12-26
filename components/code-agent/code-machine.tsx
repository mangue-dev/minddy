"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  CircuitBoardIcon, ComputerIcon, HddIcon, LaptopIcon, PcCaseIcon, ServerStack01Icon,
} from "@hugeicons/core-free-icons";
import {
  CODE_MACHINE_ICONS, defaultCodeMachineIcon, isCodeDeviceOnline, type CodeDevice, type CodeMachineIcon,
} from "@/lib/code-agent/remote";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** The glyph of each icon a machine's owner can pick (MIN-1212). */
export const CODE_MACHINE_ICON_GLYPHS: Record<CodeMachineIcon, IconSvgElement> = {
  laptop: LaptopIcon,
  desktop: ComputerIcon,
  mac_mini: HddIcon,
  server: ServerStack01Icon,
  tower: PcCaseIcon,
  raspberry: CircuitBoardIcon,
};

export function CodeMachineGlyph({ device, icon, className }: {
  device?: Pick<CodeDevice, "kind" | "platform" | "icon"> | null;
  icon?: CodeMachineIcon;
  className?: string;
}) {
  const shown = icon ?? device?.icon ?? (device ? defaultCodeMachineIcon(device) : "laptop");
  return <HugeiconsIcon icon={CODE_MACHINE_ICON_GLYPHS[shown]} className={cn("size-4 shrink-0", className)} />;
}

/**
 * A machine's name: what its owner called it, else one from its system. A
 * runner a teammate shared (MIN-1215) shows its system and its owner's name.
 */
export function useCodeMachineName(): (device: Pick<CodeDevice, "name" | "platform"> & { owner?: CodeDevice["owner"] }) => string {
  const t = useTranslations("CodeMachines");
  return (device) => {
    const name = device.name?.trim() || (
      device.platform === "darwin" ? t("defaultNameMac")
        : device.platform === "linux" ? t("defaultNameLinux")
        : device.platform === "win32" ? t("defaultNameWindows")
        : t("defaultName")
    );
    return device.owner ? t("sharedName", { name, owner: device.owner.name }) : name;
  };
}

/** Green while the machine reports itself, gray once it went quiet or left. */
export function CodeMachineStatusDot({ device, now, className }: {
  device: Pick<CodeDevice, "seenAt" | "offlineAt">;
  now?: number;
  className?: string;
}) {
  const t = useTranslations("CodeMachines");
  const online = isCodeDeviceOnline(device, now);
  return (
    <span
      role="img"
      aria-label={online ? t("online") : t("offline")}
      className={cn("size-2 shrink-0 rounded-full", online ? "bg-success" : "bg-muted-foreground/50", className)}
    />
  );
}

/** A machine at the start of a settings row: its icon, with whether it is online. */
export function CodeMachineAvatar({ device, now }: { device: CodeDevice; now?: number }) {
  return (
    <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
      <CodeMachineGlyph device={device} />
      <CodeMachineStatusDot device={device} now={now} className="absolute -right-0.5 -bottom-0.5 size-2.5 ring-2 ring-card" />
    </span>
  );
}

/**
 * A machine's icon, chosen next to its name: a button showing the icon, which
 * opens the icons to pick from. It only decorates the machine's name; the
 * system the machine runs is chosen apart.
 */
export function CodeMachineIconPicker({ value, onChange }: {
  value: CodeMachineIcon;
  onChange: (icon: CodeMachineIcon) => void;
}) {
  const t = useTranslations("CodeMachines");
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={t("iconLabel")} className="shrink-0">
          <HugeiconsIcon icon={CODE_MACHINE_ICON_GLYPHS[value]} className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-1.5">
        <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label={t("iconLabel")}>
          {CODE_MACHINE_ICONS.map((option) => (
            <Tooltip key={option}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  role="radio"
                  aria-checked={value === option}
                  aria-label={t(`icon_${option}`)}
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    value === option ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <HugeiconsIcon icon={CODE_MACHINE_ICON_GLYPHS[option]} className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{t(`icon_${option}`)}</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
