"use client";

// The "/" menu of the composer — the twin of the mention suggestions. It
// offers the repository skills of the active project in Numo, and the CLI's
// commands in a code conversation.

import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { AppIcon } from "@/components/icon";
import { CommandLineIcon, LayersIcon as Layers } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { MENU_ROW_CLASS, MENU_SCROLL_CLASS, MENU_SURFACE_CLASS } from "@/components/ui/menu-surface";
import type { RepositorySkillSummary } from "@/lib/repository-skills";
import type { ComposerCommand } from "@/lib/assistant-slash-options";
import { useMenuScrollFade } from "@/components/ui/menu-scroll-fade";

export { filterSlashOptions } from "@/lib/assistant-slash-options";

export interface SlashOption {
  id: string;
  label: string;
  description: string;
  icon: AppIcon;
  /** A repository skill, placed as a pill. */
  skill?: RepositorySkillSummary;
  /** A CLI command, written as `/name ` at the start of the message. */
  command?: string;
  /** What choosing it does, when it writes nothing. */
  onSelect?: () => void;
  /** What the command takes after its name. */
  hint?: string;
}

export type SlashSkillOption = SlashOption & { skill: RepositorySkillSummary };

/** The CLI commands of a code agent, as rows of the "/" menu. */
export function composerCommandOptions(commands: readonly ComposerCommand[]): SlashOption[] {
  return commands.map((command) => ({
    id: `command:${command.name}`,
    // An entry that writes nothing reads as a name, not as something to type.
    label: command.onSelect ? command.name : `/${command.name}`,
    description: command.description,
    icon: command.icon ?? CommandLineIcon,
    ...(command.onSelect ? { onSelect: command.onSelect } : { command: command.name }),
    ...(command.argumentHint ? { hint: command.argumentHint } : {}),
  }));
}

export function repositorySkillOptions(
  skills: readonly RepositorySkillSummary[],
): SlashSkillOption[] {
  return skills.map((skill) => ({
    id: skill.path,
    label: skill.name,
    description: skill.description,
    icon: Layers,
    skill,
  }));
}

/** Skills that match the query typed after the “/”. */
export function SlashMenu({
  options,
  activeIndex,
  onPick,
  onHover,
  className,
  style,
}: {
  options: SlashOption[];
  activeIndex: number;
  onPick: (option: SlashOption) => void;
  onHover: (index: number) => void;
  className?: string;
  style?: CSSProperties;
}) {
  // Rows hidden past an edge fade out there, under a chevron.
  const fade = useMenuScrollFade<HTMLDivElement>();
  const listRef = useRef<HTMLDivElement | null>(null);
  const { ref: fadeRef } = fade;
  const ref = useCallback((element: HTMLDivElement | null) => {
    listRef.current = element;
    fadeRef(element);
  }, [fadeRef]);
  // The arrows walk the rows: the active one stays in view, as in the mention list.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (activeIndex === 0) {
      list.scrollTop = 0;
      return;
    }
    list.querySelector<HTMLElement>("[data-active]")?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, options]);
  if (options.length === 0) return null;

  return (
    <div
      ref={ref}
      onScroll={fade.onScroll}
      style={style}
      data-floating-surface
      className={cn(
        "absolute bottom-full z-50 mb-1 max-h-56 w-72",
        MENU_SURFACE_CLASS,
        MENU_SCROLL_CLASS,
        className,
      )}
    >
      {fade.start}
      {options.map((option, index) => (
        <button
          key={option.id}
          type="button"
          data-active={index === activeIndex ? "" : undefined}
          // mousedown, not click: the composer must not lose focus (the
          // blur would close the list before the click arrives).
          onMouseDown={(e) => {
            e.preventDefault();
            onPick(option);
          }}
          // A real movement only: arrows scroll the list under a still
          // pointer, and the synthetic events that follow must not move the
          // selection.
          onMouseMove={(event) => {
            if (event.movementX !== 0 || event.movementY !== 0) onHover(index);
          }}
          className={cn(
            MENU_ROW_CLASS,
            index === activeIndex && (option.skill ? "bg-emerald-500/10" : "bg-accent"),
          )}
        >
          <AppIcon
            icon={option.icon}
            className={cn("size-4 shrink-0",
              option.skill ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}
          />
          <span className="min-w-0">
            <span className="block truncate">
              <span className={cn("font-medium", option.skill && "text-emerald-700 dark:text-emerald-400")}>
                {option.label}
              </span>
              {option.hint ? <span className="ml-1.5 text-xs text-muted-foreground">{option.hint}</span> : null}
            </span>
            {option.description ? (
              <span className="block truncate text-xs text-muted-foreground">
                {option.description}
              </span>
            ) : null}
          </span>
        </button>
      ))}
      {fade.end}
    </div>
  );
}
