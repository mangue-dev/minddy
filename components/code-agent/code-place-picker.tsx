"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { ProjectOrb } from "@/components/project-orb";
import { SearchSelect } from "@/components/search-select";
import { Button } from "@/components/ui/button";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import {
  Select, SelectButton, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { isCodeMachineAvailable, type CodeDevice } from "@/lib/code-agent/remote";
import { useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { isProjectSwitchShortcut } from "@/lib/keyboard/project-switch-shortcut";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { Project } from "@/lib/types";
import { isVisibleOverlay } from "@/lib/visible-overlays";
import { HelpHint } from "@/components/settings/help-hint";
import { cn } from "@/lib/utils";
import { CodeFolderBrowser, useHereRepoFolderChooser } from "./code-folder-browser";
import { CodeMachineGlyph, CodeMachineStatusDot, useCodeMachineName } from "./code-machine";
import { CODE_COMPOSER_PILL_CLASS, CodePickerRow, PICKER_SELECT_CLASS } from "./code-model-picker";

/** The computer list's last entry, which adds a computer rather than choosing one. */
const ADD_MACHINE = "__add_machine__";

/**
 * Where a code conversation runs (MIN-1212), under its composer: the
 * project's icon, then the computer's icon and name. It opens a popover, as
 * the agent's pill does, to choose the computer, the project, and the
 * project's repository folder on that computer: through the folder dialog
 * on this computer, by browsing its folders on a runner, and on another
 * computer with the desktop app, there only. Under the folder, a switch asks for
 * a worktree of it instead of the folder itself (MIN-1233). ⌘⇧P opens it while it shows,
 * as the creation dialogs open their project. Once the conversation started
 * (no `onProjectChange` nor `onMachineChange`), it only names both.
 */
export function CodePlacePicker({
  project,
  projects,
  onProjectChange,
  machines,
  chosenId,
  localId,
  local,
  onMachineChange,
  onAddMachine,
  worktree = false,
  onWorktreeChange,
  disabled = false,
}: {
  project: Project | null | undefined;
  /** The projects a new conversation can start in. */
  projects?: readonly Project[];
  onProjectChange?: (projectId: string) => void;
  machines: readonly CodeDevice[];
  chosenId: string | null;
  /** This computer's installation, named as such. */
  localId: string | null;
  /** The chosen machine is this computer: its folder is chosen through the app's dialog. */
  local: boolean;
  onMachineChange?: (deviceId: string) => void;
  onAddMachine?: () => void;
  /** The conversation gets a worktree rather than the repository folder. */
  worktree?: boolean;
  onWorktreeChange?: (worktree: boolean) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("CodeMachines");
  const name = useCodeMachineName();
  const [open, setOpen] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const worktreeId = useId();
  const chosen = machines.find((device) => device.id === chosenId) ?? null;
  const label = (device: CodeDevice) => (device.id === localId ? t("thisComputer", { name: name(device) }) : name(device));
  const interactive = Boolean(onProjectChange || onMachineChange) && !disabled;
  // This computer's folder browser lives outside the popover, which closes as it opens.
  const here = useHereRepoFolderChooser(project?.id ?? "");

  useEffect(() => {
    if (!interactive) return;
    const onKey = (event: KeyboardEvent) => {
      const button = trigger.current;
      if (event.defaultPrevented || !isProjectSwitchShortcut(event) || !button || !isVisibleOverlay(button)) return;
      const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]');
      if ([...dialogs].some((dialog) => !dialog.contains(button) && isVisibleOverlay(dialog))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen((wasOpen) => !wasOpen);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [interactive]);

  if (!project) return null;
  const machineText = chosen ? label(chosen) : t("noMachine");
  const pill = (
    <>
      <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4 shrink-0" />
      {chosen ? <CodeMachineGlyph device={chosen} className="size-3.5" /> : null}
      <span className="min-w-0 truncate">{machineText}</span>
    </>
  );
  const ariaLabel = t("placeAria", { project: project.name, machine: machineText });

  if (!interactive) {
    return (
      <span className={cn(CODE_COMPOSER_PILL_CLASS, "inline-flex items-center hover:bg-transparent")} aria-label={ariaLabel}
        role="img">
        {pill}
      </span>
    );
  }

  const now = Date.now();
  return (
    <>
      <ResponsivePopover open={open} onOpenChange={setOpen}>
        <ResponsivePopoverTrigger asChild>
          <Button ref={trigger} type="button" variant="ghost" role="combobox" aria-expanded={open} aria-label={ariaLabel}
            className={CODE_COMPOSER_PILL_CLASS}>
            {pill}
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
          </Button>
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent
          mobileTitle={t("placeTitle")}
          align="start"
          sideOffset={8}
          className="w-[min(22rem,calc(100vw-2rem))] rounded-xl p-3"
        >
          <div className="flex flex-col gap-1">
            <CodePickerRow label={t("placeComputer")} hint={chosen?.owner && !local ? (
              // What working on a teammate's computer means, said once here rather than in the conversation (MIN-1215).
              <HelpHint label={t("sharedInfoLabel")}>{t("sharedInfo", { owner: chosen.owner.name })}</HelpHint>
            ) : null}>
              <Select
                value={chosenId ?? undefined}
                disabled={!onMachineChange}
                onValueChange={(next) => {
                  if (next !== ADD_MACHINE) {
                    onMachineChange?.(next);
                    return;
                  }
                  setOpen(false);
                  onAddMachine?.();
                }}
              >
                <SelectTrigger size="sm" aria-label={t("placeComputer")} className={PICKER_SELECT_CLASS}>
                  <SelectValue placeholder={t("noMachine")} />
                </SelectTrigger>
                <SelectContent align="end">
                  {machines.map((device) => (
                    <SelectItem key={device.id} value={device.id}
                      disabled={device.id !== localId && !isCodeMachineAvailable(device, now)}>
                      <CodeMachineGlyph device={device} />
                      <span className="min-w-0 truncate">{label(device)}</span>
                      <CodeMachineStatusDot device={device} now={now} />
                    </SelectItem>
                  ))}
                  {onAddMachine ? (
                    <>
                      {machines.length > 0 ? <SelectSeparator /> : null}
                      <SelectItem value={ADD_MACHINE}>
                        <HugeiconsIcon icon={Add01Icon} className="size-4 shrink-0" />
                        {t("addMachine")}
                      </SelectItem>
                    </>
                  ) : null}
                </SelectContent>
              </Select>
            </CodePickerRow>
            <CodePickerRow label={t("placeProject")}>
              <PlaceProjectSelect project={project} projects={projects} onChange={onProjectChange} />
            </CodePickerRow>
          </div>
          {chosen ? (
            <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
              <PlaceFolderRow
                device={chosen}
                machineName={label(chosen)}
                local={local}
                projectId={project.id}
                choosing={here.choosing}
                onBrowse={() => {
                  setOpen(false);
                  if (local) here.choose();
                  else setBrowsing(true);
                }}
              />
              {onWorktreeChange ? (
                <CodePickerRow label={t("placeWorktree")} htmlFor={worktreeId}
                  hint={<HelpHint label={t("placeWorktreeInfoLabel")}>{t("placeWorktreeInfo")}</HelpHint>}>
                  <Switch id={worktreeId} checked={worktree} onCheckedChange={onWorktreeChange} className="mr-1" />
                </CodePickerRow>
              ) : null}
            </div>
          ) : null}
        </ResponsivePopoverContent>
      </ResponsivePopover>
      {here.browser}
      {browsing && chosen && !local ? (
        <CodeFolderBrowser
          open
          onOpenChange={setBrowsing}
          deviceId={chosen.id}
          machineName={label(chosen)}
          projectId={project.id}
        />
      ) : null}
    </>
  );
}

/** The project select of the popover: a pill like the others, its list searchable. */
function PlaceProjectSelect({ project, projects, onChange }: {
  project: Project;
  projects?: readonly Project[];
  onChange?: (projectId: string) => void;
}) {
  const t = useTranslations("CodeMachines");
  const tCreation = useTranslations("Creation");
  const orb = (shown: Project) =>
    <ProjectOrb seed={projectOrbSeed(shown)} iconUrl={shown.icon_url} className="size-4 shrink-0" />;
  const button = (
    <SelectButton size="sm" aria-label={t("placeProject")} disabled={!onChange || !projects || projects.length < 2}
      className={PICKER_SELECT_CLASS}>
      <span data-slot="select-value">
        {orb(project)}
        <span className="truncate">{project.name}</span>
      </span>
    </SelectButton>
  );
  if (!onChange || !projects || projects.length < 2) return button;
  return (
    <SearchSelect
      value={project.id}
      onChange={(next) => {
        if (next) onChange(next);
      }}
      options={projects.map((option) => ({
        value: option.id, label: option.name, keywords: [option.key], icon: orb(option),
      }))}
      searchPlaceholder={tCreation("searchProject")}
      emptyText={tCreation("noProject")}
      align="end"
      trigger={button}
    />
  );
}

/**
 * The project's repository folder on the chosen computer: its name, and how
 * to choose it there. This computer and a runner open minddy's folder
 * browser; another computer's desktop app links it on that computer. On a
 * runner a teammate shared (MIN-1215), the folder is theirs to choose.
 */
function PlaceFolderRow({ device, machineName, local, projectId, choosing, onBrowse }: {
  device: CodeDevice;
  machineName: string;
  local: boolean;
  projectId: string;
  choosing: boolean;
  onBrowse: () => void;
}) {
  const t = useTranslations("CodeMachines");
  const tSettings = useTranslations("Settings");
  const { repo } = useCodeRepo(projectId);

  const folder = local ? repo?.folderName ?? null : device.repoFolders[projectId] ?? null;
  // A machine that predates folder names says only that one is linked.
  const linked = local ? folder !== null : device.repoProjects.includes(projectId);
  const text = device.owner && !local ? t("folderShared", { owner: device.owner.name })
    : folder ?? (linked ? t("folderLinkedState")
      : local || device.kind === "runner" ? t("folderNone") : t("folderThere", { machine: machineName }));
  const canChoose = local || (device.kind === "runner" && !device.owner);

  return (
    <CodePickerRow label={t("placeFolder")}>
      <span className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 truncate text-muted-foreground">{text}</span>
        {canChoose ? (
          <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 rounded-full px-3"
            disabled={choosing || (!local && !isCodeMachineAvailable(device))} onClick={onBrowse}>
            {linked ? tSettings("codeRepoChange") : tSettings("codeRepoChoose")}
          </Button>
        ) : null}
      </span>
    </CodePickerRow>
  );
}
