"use client";

import { Fragment } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent,
  DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { KbdShortcut } from "@/components/ui/kbd";
import type { BuildActions } from "./build-actions";

/**
 * The Agent button (MIN-1206), the same on every record: it opens a menu of
 * every destination (minddy's code agent, each connected app, the
 * clipboard), each with the kinds of prompt the record offers. It runs
 * nothing by itself: the person always picks where the prompt goes. A record
 * with a single kind runs it from the destination, without a submenu.
 *
 * `actions` comes from `useBuildActions`, whose `dialog` the caller renders
 * once: a ⋯ menu beside the button shares it.
 */
export function BuildButton({ actions, variant = "outline", size = "sm", label, disabled, className }: {
  actions: BuildActions;
  variant?: "default" | "outline";
  size?: "sm" | "default";
  /** Replaces the button's own label. */
  label?: string;
  disabled?: boolean;
  className?: string;
}) {
  const { entries, kindEntries, primaryKind, label: ownLabel, run } = actions;
  const kinds = kindEntries && kindEntries.length > 1 ? kindEntries : null;
  return (
    <DropdownMenu>
      {/* It opens a menu: the popover that may hold it has to stay. */}
      <DropdownMenuTrigger asChild disabled={disabled}>
        <Button type="button" variant={variant} size={size} className={className} data-keep-popover-open>
          {label ?? ownLabel}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {entries.map((entry, index) => (
          <Fragment key={entry.id}>
            {/* minddy's own agent stands apart from the prompts that leave minddy. */}
            {index > 0 && entry.destination.kind !== "agent" && entries[index - 1].destination.kind === "agent"
              ? <DropdownMenuSeparator /> : null}
            {kinds ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  {entry.icon}
                  {entry.label}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {kinds.map((kind) => (
                    <DropdownMenuItem key={kind.kind} onSelect={() => run(entry.destination, kind.kind)}>
                      {kind.icon}
                      {kind.label}
                      {/* The keys run this kind at once: they belong to it, not to the destination. */}
                      <Shortcut keys={kind.kind === primaryKind ? entry.shortcut : undefined} />
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : (
              <DropdownMenuItem onSelect={() => run(entry.destination)}>
                {entry.icon}
                {entry.label}
                <Shortcut keys={entry.shortcut} />
              </DropdownMenuItem>
            )}
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Shortcut({ keys }: { keys: string | undefined }) {
  return keys ? <DropdownMenuShortcut><KbdShortcut shortcut={keys} /></DropdownMenuShortcut> : null;
}
