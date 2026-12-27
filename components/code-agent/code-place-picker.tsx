"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, ArrowDown01Icon, CircleDashedIcon, Folder01Icon, FolderOffIcon, FolderSearchIcon,
  GitBranchIcon,
} from "@hugeicons/core-free-icons";
import { ProjectOrb } from "@/components/project-orb";
import { SearchSelect } from "@/components/search-select";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import {
  Select, SelectButton, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { canRunCodeProject, isCodeMachineAvailable, type CodeDevice } from "@/lib/code-agent/remote";
import { useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { isProjectSwitchShortcut } from "@/lib/keyboard/project-switch-shortcut";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { Project } from "@/lib/types";
import { isVisibleOverlay } from "@/lib/visible-overlays";
import { HelpHint } from "@/components/settings/help-hint";
import { cn } from "@/lib/utils";
import { CodeFolderBrowser, useHereRepoFolderChooser } from "./code-folder-browser";
import { CodeMachineGlyph, CodeMachineStatusDot, useCodeMachineName } from "./code-machine";
import { CODE_COMPOSER_PILL_CLASS, CODE_INLINE_PICKER_CLASS, CODE_INLINE_PICKER_LABEL_CLASS, CODE_PILL_DETAIL_CLASS, CODE_PILL_ICON_CLASS, CodePickerRow, PICKER_SELECT_CLASS } from "./code-model-picker";

/** The computer list's last entry, which adds a computer rather than choosing one. */
const ADD_MACHINE = "__add_machine__";
/** The folder list's entries: the project's folder, none (MIN-1308), and the way to choose another. */
const PROJECT_FOLDER = "folder";
const NO_FOLDER = "none";
const CHOOSE_FOLDER = "__choose_folder__";

export interface CodePlaceProps {
  /** Null for a conversation without a project (MIN-1308); undefined when its project is not known here. */
  project: Project | null | undefined;
  /** The projects a new conversation can start in. */
  projects?: readonly Project[];
  onProjectChange?: (projectId: string | null) => void;
  machines: readonly CodeDevice[];
  chosenId: string | null;
  /** This computer's installation, named as such. */
  localId: string | null;
  /** The chosen machine is this computer: its folder is chosen through the app's dialog. */
  local: boolean;
  onMachineChange?: (deviceId: string) => void;
  onAddMachine?: () => void;
  /** The conversation works in a worktree rather than in the project's folder. */
  worktree?: boolean;
  /** Absent, no worktree is offered: the conversation started, or the folder is not in git (MIN-1291). */
  onWorktreeChange?: (worktree: boolean) => void;
  /** The conversation works without the project's folder (MIN-1308). */
  withoutFolder?: boolean;
  /** Absent, the folder cannot be left out: the conversation started, or the computer's minddy is too old. */
  onWithoutFolderChange?: (withoutFolder: boolean) => void;
  /** A routine's agent (MIN-1362): its project is set elsewhere, and its computer may be off for now. */
  forRoutine?: boolean;
  disabled?: boolean;
}

/**
 * Where a code conversation runs (MIN-1212), under its composer: the
 * project's icon, then the computer's icon and name. It opens a popover, as
 * the agent's pill does, to choose the computer, the project, and the
 * project's folder on that computer: through the folder dialog
 * on this computer, by browsing its folders on a runner, and on another
 * computer with the desktop app, there only. A conversation can also work
 * without that folder, or without a project at all (MIN-1308). Under the folder, a switch asks for
 * a worktree of it instead of the folder itself (MIN-1233). ⌘⇧P opens it while it shows,
 * as the creation dialogs open their project. Once the conversation started
 * (no `onProjectChange` nor `onMachineChange`) or while it starts (`disabled`),
 * the popover still opens, to read the same settings. An icon
 * after the name marks a conversation that works in a worktree, or without
 * the project's folder; one in that folder shows nothing.
 *
 * `inline`, it is the computer or the project written in the start screen's
 * sentence (MIN-1234), which opens the same popover.
 */
export function CodePlacePicker({ inline, ...place }: CodePlaceProps & {
  /** Within the start screen's sentence: what the trigger names. */
  inline?: "machine" | "project";
}) {
  const {
    project, machines, chosenId, localId, onProjectChange, onMachineChange, worktree = false, withoutFolder = false,
    disabled = false,
  } = place;
  const t = useTranslations("CodeMachines");
  const name = useCodeMachineName();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = machines.find((device) => device.id === chosenId) ?? null;
  const interactive = Boolean(onProjectChange || onMachineChange) && !disabled;
  // What the rows open lives outside the popover, which closes as it opens.
  const { rows, dialogs } = useCodePlaceRows(place, () => setOpen(false));

  useEffect(() => {
    // The composer's own picker answers the shortcut.
    if (!interactive || inline) return;
    const onKey = (event: KeyboardEvent) => {
      const button = trigger.current;
      if (event.defaultPrevented || !isProjectSwitchShortcut(event) || !button || !isVisibleOverlay(button)) return;
      const openDialogs = document.querySelectorAll('[role="dialog"][data-state="open"]');
      if ([...openDialogs].some((dialog) => !dialog.contains(button) && isVisibleOverlay(dialog))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen((wasOpen) => !wasOpen);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [interactive, inline]);

  if (project === undefined) return null;
  const machineText = chosen ? (chosen.id === localId ? t("thisComputer", { name: name(chosen) }) : name(chosen)) : t("noMachine");
  const inWorktree = Boolean(chosen) && worktree && !inline;
  const noFolder = Boolean(chosen) && project !== null && withoutFolder && !inline;
  const mark = inWorktree ? { icon: GitBranchIcon, label: t("inWorktree") }
    : noFolder ? { icon: FolderOffIcon, label: t("worksWithoutFolder") } : null;
  const projectText = project?.name ?? (inline ? t("withoutProjectInline") : t("noProject"));
  const pill = (
    <>
      {inline === "machine" ? null
        : <PlaceProjectGlyph project={project} className={inline ? undefined : CODE_PILL_ICON_CLASS} />}
      {chosen && inline !== "project" ? <CodeMachineGlyph device={chosen} className={inline ? "size-4" : cn("size-3.5", CODE_PILL_ICON_CLASS)} /> : null}
      <span className={cn("min-w-0 truncate", inline ? CODE_INLINE_PICKER_LABEL_CLASS
        // Without a computer yet, these words are all the pill has to say.
        : chosen && CODE_PILL_DETAIL_CLASS)}>{inline === "project" ? projectText : machineText}</span>
      {mark ? (
        <AppTooltip label={mark.label}>
          <span className={cn("flex shrink-0", CODE_PILL_DETAIL_CLASS)}>
            <HugeiconsIcon icon={mark.icon} aria-hidden className="size-3.5 text-muted-foreground" />
          </span>
        </AppTooltip>
      ) : null}
    </>
  );
  const placeText = t("placeAria", { project: project?.name ?? t("noProject"), machine: machineText });
  const ariaLabel = mark ? `${placeText}, ${mark.label}` : placeText;
  const triggerClass = inline ? cn(CODE_INLINE_PICKER_CLASS, "px-2.5 py-1 leading-5 font-medium") : CODE_COMPOSER_PILL_CLASS;

  return (
    <>
      <ResponsivePopover open={open} onOpenChange={setOpen}>
        <ResponsivePopoverTrigger asChild>
          <Button ref={trigger} type="button" variant={inline ? "outline" : "ghost"} role="combobox" aria-expanded={open}
            aria-label={ariaLabel} className={triggerClass}>
            {pill}
            <HugeiconsIcon icon={ArrowDown01Icon} className={cn("size-3.5 shrink-0 text-muted-foreground", !inline && CODE_PILL_DETAIL_CLASS)} />
          </Button>
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent
          mobileTitle={t("placeTitle")}
          align={inline ? "center" : "start"}
          sideOffset={8}
          className="w-[min(22rem,calc(100vw-2rem))] rounded-xl p-3"
        >
          {rows}
        </ResponsivePopoverContent>
      </ResponsivePopover>
      {dialogs}
    </>
  );
}

/**
 * The rows that say where a conversation runs, for the composer's popover and
 * the launch dialog, and apart from them the folder browsers they open:
 * `leave` first closes what holds the rows, when it must.
 */
export function useCodePlaceRows({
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
  withoutFolder = false,
  onWithoutFolderChange,
  forRoutine = false,
  disabled = false,
}: CodePlaceProps, leave?: () => void): { rows: ReactNode; dialogs: ReactNode } {
  const t = useTranslations("CodeMachines");
  const name = useCodeMachineName();
  const [browsing, setBrowsing] = useState(false);
  const worktreeId = useId();
  const chosen = machines.find((device) => device.id === chosenId) ?? null;
  const label = (device: CodeDevice) => (device.id === localId ? t("thisComputer", { name: name(device) }) : name(device));
  const interactive = Boolean(onProjectChange || onMachineChange) && !disabled;
  const here = useHereRepoFolderChooser(project?.id ?? null, () => onWithoutFolderChange?.(false));
  // What a started conversation runs in is fixed: the same rows, with nothing to change.
  const showsWorktree = interactive ? Boolean(onWorktreeChange) : !withoutFolder;

  return {
    rows: (
      <>
        <div className="flex flex-col gap-1">
          <CodePickerRow label={t("placeComputer")} hint={chosen?.owner && !local ? (
            // What working on a teammate's computer means, said once here rather than in the conversation (MIN-1215).
            <HelpHint label={t("sharedInfoLabel")}>{t("sharedInfo", { owner: chosen.owner.name })}</HelpHint>
          ) : null}>
            <CodeMachineSelect
              machines={machines}
              chosenId={chosenId}
              localId={localId}
              onChange={interactive ? onMachineChange : undefined}
              offlineToo={forRoutine}
              onAddMachine={interactive && onAddMachine ? () => {
                leave?.();
                onAddMachine();
              } : undefined}
            />
          </CodePickerRow>
          {forRoutine ? null : (
            <CodePickerRow label={t("placeProject")}>
              <CodeProjectSelect project={project ?? null} projects={projects} onChange={interactive ? onProjectChange : undefined} />
            </CodePickerRow>
          )}
        </div>
        {chosen && project ? (
          <div className={cn("flex flex-col gap-1", forRoutine ? "mt-1" : "mt-3 border-t border-border pt-3")}>
            <PlaceFolderRow
              device={chosen}
              machineName={label(chosen)}
              local={local}
              projectId={project.id}
              withoutFolder={withoutFolder}
              readOnly={!interactive}
              onWithoutFolderChange={onWithoutFolderChange}
              choosing={here.choosing}
              onBrowse={() => {
                leave?.();
                if (local) here.choose();
                else setBrowsing(true);
              }}
            />
            {showsWorktree ? (
              <CodePickerRow label={t("placeWorktree")} htmlFor={worktreeId}
                hint={<HelpHint label={t("placeWorktreeInfoLabel")}>{t("placeWorktreeInfo")}</HelpHint>}>
                <Switch id={worktreeId} checked={worktree} disabled={!interactive} onCheckedChange={onWorktreeChange} className="mr-1" />
              </CodePickerRow>
            ) : null}
          </div>
        ) : null}
      </>
    ),
    dialogs: (
      <>
        {here.browser}
        {browsing && chosen && project && !local ? (
          <CodeFolderBrowser
            open
            onOpenChange={setBrowsing}
            deviceId={chosen.id}
            machineName={label(chosen)}
            projectId={project.id}
            onLinked={() => onWithoutFolderChange?.(false)}
          />
        ) : null}
      </>
    ),
  };
}

/** The computer a conversation starts on: those of the account, then the way to add one. */
function CodeMachineSelect({ machines, chosenId, localId, offlineToo = false, onChange, onAddMachine }: {
  machines: readonly CodeDevice[];
  chosenId: string | null;
  /** This computer's installation, named as such. */
  localId: string | null;
  /** What starts later can wait for a computer that is off now. */
  offlineToo?: boolean;
  onChange?: (deviceId: string) => void;
  onAddMachine?: () => void;
}) {
  const t = useTranslations("CodeMachines");
  const name = useCodeMachineName();
  const now = Date.now();
  const chosen = machines.find((device) => device.id === chosenId);
  const label = (device: CodeDevice) => (
    <>
      <CodeMachineGlyph device={device} />
      <span className="min-w-0 truncate">
        {device.id === localId ? t("thisComputer", { name: name(device) }) : name(device)}
      </span>
    </>
  );
  return (
    <Select
      value={chosenId ?? undefined}
      disabled={!onChange}
      onValueChange={(next) => {
        if (next === ADD_MACHINE) onAddMachine?.();
        else onChange?.(next);
      }}
    >
      <SelectTrigger size="sm" aria-label={t("placeComputer")} className={PICKER_SELECT_CLASS}>
        {/* The computer alone: whether it is online belongs to the list. */}
        <SelectValue placeholder={t("noMachine")}>{chosen ? label(chosen) : null}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {machines.map((device) => (
          <SelectItem key={device.id} value={device.id}
            disabled={!offlineToo && device.id !== localId && !isCodeMachineAvailable(device, now)}>
            {label(device)}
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
  );
}

/** The project's icon, or the one that stands for none (MIN-1308). */
function PlaceProjectGlyph({ project, className }: { project: Project | null; className?: string }) {
  return project
    ? <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className={cn("size-4 shrink-0", className)} />
    : <HugeiconsIcon icon={CircleDashedIcon} aria-hidden className={cn("size-4 shrink-0 text-muted-foreground", className)} />;
}

/**
 * The project a conversation starts in, or none (MIN-1308): a pill like the
 * other selects, its list searchable.
 */
function CodeProjectSelect({ project, projects, onChange }: {
  project: Project | null;
  projects?: readonly Project[];
  onChange?: (projectId: string | null) => void;
}) {
  const t = useTranslations("CodeMachines");
  const tCreation = useTranslations("Creation");
  const fixed = !onChange || !projects || projects.length === 0;
  const button = (
    <SelectButton size="sm" aria-label={t("placeProject")} disabled={fixed}
      className={PICKER_SELECT_CLASS}>
      <span data-slot="select-value">
        <PlaceProjectGlyph project={project} />
        <span className="truncate">{project?.name ?? t("noProject")}</span>
      </span>
    </SelectButton>
  );
  if (fixed) return button;
  return (
    <SearchSelect
      value={project?.id ?? null}
      onChange={onChange}
      noneOption={{ label: t("noProject"), icon: <PlaceProjectGlyph project={null} /> }}
      options={projects.map((option) => ({
        value: option.id, label: option.name, keywords: [option.key], icon: <PlaceProjectGlyph project={option} />,
      }))}
      searchPlaceholder={tCreation("searchProject")}
      emptyText={tCreation("noProject")}
      align="end"
      trigger={button}
    />
  );
}

/**
 * Where the agent works on the chosen computer: the project's folder, with
 * its full path on hover, no folder (MIN-1308), or another folder chosen
 * there. This computer and a runner open minddy's folder browser; another
 * computer's desktop app links it on that computer. On a runner a teammate
 * shared (MIN-1215), the folder is theirs to choose.
 */
function PlaceFolderRow({ device, machineName, local, projectId, withoutFolder, readOnly, onWithoutFolderChange, choosing, onBrowse }: {
  device: CodeDevice;
  machineName: string;
  local: boolean;
  projectId: string;
  withoutFolder: boolean;
  readOnly: boolean;
  onWithoutFolderChange?: (withoutFolder: boolean) => void;
  choosing: boolean;
  onBrowse: () => void;
}) {
  const t = useTranslations("CodeMachines");
  const tSettings = useTranslations("Settings");
  const { repo } = useCodeRepo(projectId);

  const folder = local ? repo?.folderName ?? null : device.repoFolders[projectId] ?? null;
  const path = local ? repo?.path : device.repoPaths[projectId];
  // A machine that predates folder names says only that one is linked.
  const linked = local ? folder !== null : device.repoProjects.includes(projectId);
  const shared = Boolean(device.owner) && !local;
  // A computer that clones the repository has a folder as soon as it needs one.
  const available = local ? linked : canRunCodeProject(device, projectId);
  const name = shared && device.owner ? t("folderShared", { owner: device.owner.name })
    : folder ?? (linked ? t("folderLinkedState") : t("folderCloned"));
  const missing = local || device.kind === "runner" ? t("folderMissing") : t("folderThere", { machine: machineName });
  const canChoose = local || (device.kind === "runner" && !shared);
  const label = (icon: typeof Folder01Icon, text: string) => (
    <>
      <HugeiconsIcon icon={icon} aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{text}</span>
    </>
  );
  const current = withoutFolder ? label(FolderOffIcon, t("noFolder")) : available ? label(Folder01Icon, name) : null;

  const trigger = (
    <SelectTrigger size="sm" aria-label={t("placeFolder")} className={PICKER_SELECT_CLASS}>
      <SelectValue placeholder={missing}>{current}</SelectValue>
    </SelectTrigger>
  );
  return (
    <CodePickerRow label={t("placeFolder")}>
      <Select
        // Always controlled: an empty value shows that a folder is still to choose.
        value={withoutFolder ? NO_FOLDER : available ? PROJECT_FOLDER : ""}
        disabled={readOnly || choosing || (!canChoose && !onWithoutFolderChange)}
        onValueChange={(next) => {
          if (next === CHOOSE_FOLDER) onBrowse();
          else if (next) onWithoutFolderChange?.(next === NO_FOLDER);
        }}
      >
        {path && !withoutFolder ? (
          <Tooltip>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent className="max-w-sm font-mono wrap-anywhere">{path}</TooltipContent>
          </Tooltip>
        ) : trigger}
        <SelectContent align="end">
          {available ? <SelectItem value={PROJECT_FOLDER}>{label(Folder01Icon, name)}</SelectItem> : null}
          {onWithoutFolderChange ? <SelectItem value={NO_FOLDER}>{label(FolderOffIcon, t("noFolder"))}</SelectItem> : null}
          {canChoose ? (
            <>
              {available || onWithoutFolderChange ? <SelectSeparator /> : null}
              <SelectItem value={CHOOSE_FOLDER} disabled={!local && !isCodeMachineAvailable(device)}>
                {label(FolderSearchIcon, tSettings("codeRepoChoose"))}
              </SelectItem>
            </>
          ) : null}
        </SelectContent>
      </Select>
    </CodePickerRow>
  );
}
