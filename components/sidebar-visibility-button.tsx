"use client";

import { useTranslations } from "next-intl";
import { AppIcon } from "@/components/icon";
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { KbdSequence } from "@/components/ui/kbd";
import { RAIL_BUTTON_CLASS, SIDEBAR_TOOLTIP_DELAY_MS } from "@/lib/sidebar-control-styles";
import { useSidebarVisibility } from "@/lib/sidebar-visibility-context";
import { resolveKeyToken } from "@/lib/keyboard/shortcuts";

/**
 * The secondary sidebar's toggle, at the top of the rail (MIN-1207). Its
 * chevron points where the sidebar goes: left while it is open, right while
 * it is folded.
 */
export function SidebarVisibilityButton() {
  const t = useTranslations("Nav");
  const { disabled, hidden, toggle } = useSidebarVisibility();
  const label = t(hidden ? "showSidebar" : "hideSidebar");
  // Hugeicons names the glyphs the other way round: "Open" draws the chevron
  // pointing left, "Close" pointing right.
  const Icon = hidden ? PanelLeftCloseIcon : PanelLeftOpenIcon;
  return (
    <Tooltip delayDuration={SIDEBAR_TOOLTIP_DELAY_MS} disableHoverableContent>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-expanded={!hidden}
          disabled={disabled}
          onClick={oncePerPress(toggle)}
          className={cn(RAIL_BUTTON_CLASS, disabled && "cursor-not-allowed opacity-50 hover:bg-transparent")}
        >
          <AppIcon icon={Icon} className="size-[18px] shrink-0" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex items-center gap-2">
        <span>{label}</span>
        {/* The command twin of the gesture: ⌘ B as two chips side by side
            (⌘ / Ctrl per platform, client-only for the symbol). */}
        <KbdSequence keys={[[resolveKeyToken("mod"), "B"]]} />
      </TooltipContent>
    </Tooltip>
  );
}
