"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { SuggestionMenu } from "@/components/editor/suggestion-menu";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { MENU_ROW_ACTIVE_CLASS, MENU_ROW_CLASS } from "@/components/ui/menu-surface";
import { UserAvatar } from "@/components/user-avatar";
import { displayName } from "@/lib/display-name";
import { isImeComposing } from "@/lib/keyboard/ime";
import { haptic } from "@/lib/mobile/haptics";
import { stepSuggestion } from "@/lib/suggestion-menu";
import type { Collaborator } from "@/lib/types";
import { cn } from "@/lib/utils";

/** What the invite field needs to drive the list from the keyboard. */
export interface CollaboratorFieldProps {
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  role: "combobox";
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-autocomplete": "list";
  "aria-activedescendant": string | undefined;
}

/**
 * People from my other projects, proposed as the invite field is typed in
 * (MIN-689): a popover under the field drawn like the "@" mention menu, with
 * its arrows, Enter and "Close menu" row. Nothing shows before a search.
 * The field stays focused throughout; `children` renders it with the
 * keyboard and combobox props.
 */
export function CollaboratorSuggestions({
  id,
  label,
  suggestions,
  onPick,
  children,
}: {
  /** The list's id, referenced by the field's `aria-controls`. */
  id: string;
  label: string;
  suggestions: readonly Collaborator[];
  onPick: (collaborator: Collaborator) => void;
  children: (field: CollaboratorFieldProps) => ReactNode;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // Escape or "Close menu" hides the list until the search changes.
  const [dismissed, setDismissed] = useState(false);
  const key = suggestions.map((c) => c.user_id).join(",");
  useEffect(() => {
    setActiveIndex(0);
    setDismissed(false);
  }, [key]);

  const open = suggestions.length > 0 && !dismissed;
  const optionId = (index: number) => `${id}-option-${index}`;
  const close = () => setDismissed(true);
  const pick = (collaborator: Collaborator) => {
    // A chosen suggestion ticks in the mobile app (MIN-959).
    haptic("selection");
    onPick(collaborator);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => stepSuggestion(current, suggestions.length, event.key === "ArrowDown" ? "down" : "up"));
      return;
    }
    if (event.key === "Enter" && !isImeComposing(event)) {
      event.preventDefault();
      const collaborator = suggestions[activeIndex];
      if (collaborator) pick(collaborator);
      else close();
    }
  };

  return (
    <Popover open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <PopoverAnchor asChild>
        <div ref={anchorRef} className="min-w-0">
          {children({
            onKeyDown,
            role: "combobox",
            "aria-expanded": open,
            "aria-controls": id,
            "aria-autocomplete": "list",
            "aria-activedescendant": open && activeIndex < suggestions.length ? optionId(activeIndex) : undefined,
          })}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        // The field keeps the focus and the caret: the list is driven from it.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (anchorRef.current?.contains(event.target as Node)) event.preventDefault();
        }}
        className="w-(--radix-popover-trigger-width) min-w-64 gap-0 bg-transparent p-0 shadow-none ring-0"
      >
        <div id={id}>
          <SuggestionMenu
            sections={[{ id: "people", start: 0, items: [...suggestions] }]}
            sectionLabel={() => label}
            listClassName="max-h-64"
            closeActive={activeIndex === suggestions.length}
            onClose={close}
            onCloseHover={() => setActiveIndex(suggestions.length)}
            renderItem={(collaborator, index) => (
              <button
                key={collaborator.user_id}
                id={optionId(index)}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                // The field keeps the focus through the click.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(collaborator)}
                onMouseMove={(event) => {
                  if (event.movementX !== 0 || event.movementY !== 0) setActiveIndex(index);
                }}
                className={cn(MENU_ROW_CLASS, "gap-2.5 text-foreground", index === activeIndex && MENU_ROW_ACTIVE_CLASS)}
              >
                <UserAvatar seed={collaborator.avatar_seed} className="size-6 shrink-0" />
                <CollaboratorName collaborator={collaborator} />
              </button>
            )}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Name, with the address beside it when there is a name to show. */
function CollaboratorName({
  collaborator,
}: {
  collaborator: Pick<Collaborator, "email" | "full_name">;
}) {
  return (
    <span className="min-w-0 flex-1 truncate">
      {displayName(collaborator, collaborator.email)}
      {collaborator.full_name?.trim() && (
        <span className="ml-1.5 text-muted-foreground">{collaborator.email}</span>
      )}
    </span>
  );
}
