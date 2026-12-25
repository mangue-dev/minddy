"use client";

import { GROUP_SURFACE } from "@/components/ui/card";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { CodeFolderName } from "./code-folder-name";
import { CodeFolderBrowser, type CodeFolderChoice } from "@/components/code-agent/code-folder-browser";
import { CodeMachineGlyph, useCodeMachineName } from "@/components/code-agent/code-machine";
import type { CodeDevice } from "@/lib/code-agent/remote";
import { useCodeAgentMachines } from "@/lib/code-agent/use-code-machine-choice";
import { canBrowseFoldersHere, useCodeBridge } from "@/lib/code-agent/use-code-desktop";

/** A folder chosen in the project creation wizard, linked once the project exists. */
export interface WizardCodeFolder extends CodeFolderChoice {
  /** The runner it is on; null for this computer. */
  deviceId: string | null;
  machineName: string;
}

/** Keyed by runner id, or `here` for this computer. */
export type WizardCodeFolders = Record<string, WizardCodeFolder>;

const HERE = "here";

/**
 * The project's folder on each of the person's computers, chosen while the
 * project is still a draft: this computer when the desktop app can browse its
 * folders, and every runner of theirs online now. A teammate's shared runner
 * is left out: its folders are its owner's. Nothing is linked here; the
 * wizard links each folder once the project exists. Renders nothing when no
 * computer can be browsed.
 */
export function WizardCodeFolderPicker({ projectName, folders, onChange }: {
  projectName: string;
  folders: WizardCodeFolders;
  onChange: (next: WizardCodeFolders) => void;
}) {
  const t = useTranslations("Projects");
  const tCode = useTranslations("CodeMachines");
  const tSettings = useTranslations("Settings");
  const tCommon = useTranslations("Common");
  const name = useCodeMachineName();
  const bridge = useCodeBridge();
  const { machines, localId } = useCodeAgentMachines();
  const [browsing, setBrowsing] = useState<{ key: string; deviceId: string | null; machineName: string } | null>(null);


  type Row = { key: string; deviceId: string | null; device: CodeDevice; machineName: string };
  const rows = machines.flatMap((device): Row[] => {
    if (device.id === localId) {
      return canBrowseFoldersHere(bridge)
        ? [{ key: HERE, deviceId: null, device, machineName: tCode("thisComputer", { name: name(device) }) }]
        : [];
    }
    return device.kind === "runner" && !device.owner
      ? [{ key: device.id, deviceId: device.id, device, machineName: name(device) }]
      : [];
  });
  if (rows.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 text-left">
      <div>
        <p className="text-sm font-medium">{t("wizardFoldersLabel")}</p>
        <p className="text-xs text-muted-foreground">{t("wizardFoldersHint")}</p>
      </div>
      <ul {...GROUP_SURFACE} className="flex flex-col divide-y divide-border rounded-2xl bg-control">
        {rows.map((row) => {
          const chosen = folders[row.key];
          return (
            <li key={row.key} className="flex min-w-0 items-center gap-2 px-3 py-2">
              <CodeMachineGlyph device={row.device} className="text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-sm">{row.machineName}</span>
              {chosen ? (
                <CodeFolderName name={chosen.folderName} path={chosen.path} className="max-w-[40%] text-sm text-muted-foreground" />
              ) : null}
              <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 rounded-full px-3"
                onClick={() => setBrowsing(row)}>
                {chosen ? tSettings("codeRepoChange") : tSettings("codeRepoChoose")}
              </Button>
              {chosen ? (
                <Button type="button" variant="ghost" size="icon-sm" aria-label={tCommon("remove")}
                  onClick={() => {
                    const next = { ...folders };
                    delete next[row.key];
                    onChange(next);
                  }}>
                  <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {browsing ? (
        <CodeFolderBrowser
          open
          onOpenChange={(open) => {
            if (!open) setBrowsing(null);
          }}
          deviceId={browsing.deviceId}
          machineName={browsing.machineName}
          projectId=""
          projectName={projectName}
          onPicked={(choice) => onChange({
            ...folders,
            [browsing.key]: { ...choice, deviceId: browsing.deviceId, machineName: browsing.machineName },
          })}
        />
      ) : null}
    </div>
  );
}
