"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { UserAdd01Icon } from "@hugeicons/core-free-icons";
import { UserAvatar } from "@/components/user-avatar";
import { displayName } from "@/lib/display-name";
import type { Collaborator } from "@/lib/types";
import { haptic } from "@/lib/mobile/haptics";

/**
 * People from my other projects, proposed under an invite field (MIN-689):
 * avatar, name and address, one click to pick. Shared by the project wizard
 * and the members settings so both read the same.
 */
export function CollaboratorSuggestions({
  id,
  label,
  suggestions,
  onPick,
}: {
  /** Referenced by the field's `aria-controls`. */
  id: string;
  label: string;
  suggestions: readonly Collaborator[];
  onPick: (collaborator: Collaborator) => void;
}) {
  if (suggestions.length === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1 text-left">
      <p className="px-1 text-xs font-medium text-muted-foreground">{label}</p>
      <ul id={id} role="listbox" aria-label={label} className="flex min-w-0 flex-col">
        {suggestions.map((c) => (
          <li key={c.user_id} role="option" aria-selected={false} className="min-w-0">
            <button
              type="button"
              onClick={() => {
                // A chosen suggestion ticks in the mobile app (MIN-959).
                haptic("selection");
                onPick(c);
              }}
              // The name and address take every pixel the avatar and the
              // icon leave, and are cut only there; the icon keeps its
              // distance from the row's rounded edge.
              className="flex w-full min-w-0 items-center gap-3 rounded-xl py-1.5 pr-3.5 pl-2 text-left outline-none transition-colors hover:bg-accent focus-visible:bg-accent"
            >
              <UserAvatar seed={c.avatar_seed} className="size-7 shrink-0" />
              <CollaboratorName collaborator={c} />
              <HugeiconsIcon icon={UserAdd01Icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Name, with the address underneath when there is a name to show. */
export function CollaboratorName({
  collaborator,
}: {
  collaborator: Pick<Collaborator, "email" | "full_name">;
}) {
  return (
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-sm">{displayName(collaborator, collaborator.email)}</span>
      {collaborator.full_name?.trim() && (
        <span className="block truncate text-xs text-muted-foreground">{collaborator.email}</span>
      )}
    </span>
  );
}
