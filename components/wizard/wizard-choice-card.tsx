"use client";

import { cn } from "@/lib/utils";
import { IsoIcon, type SceneIcon, type SceneTone } from "@/components/illustrations/iso-icon";

/**
 * A wizard's choice card: an illustrated icon (`IsoIcon`), a label, a
 * description when the option requires one.
 *
 * It is the drawing that makes the choice, the label confirms — hence the illustration
 * PLACED on the card instead only framed: no frame of its own, the gray fill of the
 * card runs from one end to the other and the dots fade into it.
 *
 * The alignment of the text follows what is to be read. A single label is centered
 * under its design; as soon as a description accompanies it, everything goes to the left —
 * two or three centered lines are poorly read, the eye loses the beginning of
 * each line.
 *
 * To place in a container `role="radiogroup"`: these cards are the options
 * of the same choice, not independent buttons.
 */
export function WizardChoiceCard({
  icon,
  tone,
  label,
  description,
  selected,
  compact = false,
  onSelect,
}: {
  icon: SceneIcon;
  /** Drawing tint, when the accent does not suit the icon (a brand mark). */
  tone?: SceneTone;
  label: string;
  /** What the option implies, when the wording is not enough. */
  description?: string;
  selected: boolean;
  /** A smaller card, for a choice that sits among other controls. */
  compact?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        // `active:scale`: the card is tapped as well as clicked, and
        // finger there is no hover to say that the gesture was carried out. It's a
        // <button> handwritten, so the global rule of globals.css — which
        // aims for `[data-slot="button"]` — doesn't hit it. 0.99 and not 0.97:
        // the depth is adjusted to the size, and this is large.
        "group flex flex-col overflow-hidden rounded-2xl border bg-control outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[0.99] motion-reduce:active:scale-100",
        selected ? "border-primary" : "border-transparent hover:bg-control-hover",
      )}
    >
      {/* A single column, two explicit gaps: as much air above the
 drawing as below the text, and a clear gap between the two. */}
      <span className={cn("flex flex-col", compact ? "gap-2 px-3 py-4" : "gap-4 px-5 py-6")}>
        <IsoIcon
          icon={icon}
          tone={tone}
          // 200 ms, not 500: beyond ~300 ms, interaction feedback ceases
          // to be a return and becomes an animation that we watch — and on
          // mobile, where the hover remains stuck after pressing, we looked at it
          // Really. It is the CHILD who moves and not the card: a parent
          // that grows under the cursor pulls out from underneath and flashes
          // its own hover state.
          className={cn("w-full self-center transition-transform", compact ? "max-w-20" : "max-w-36", "duration-200 ease-out group-hover:scale-[1.04]")}
        />
        <span
          className={cn(
            "flex flex-col gap-1",
            description ? "text-left" : "items-center text-center",
          )}
        >
          <span className={cn("font-medium", compact ? "text-sm" : "text-base")}>{label}</span>
          {description && (
            <span className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
