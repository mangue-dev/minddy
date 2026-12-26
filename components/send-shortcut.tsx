"use client";

// The SEND shortcut, as the interface shows it.
//
// Which key sends depends on what is written and on the account (the rule is
// in lib/keyboard/send-shortcut.ts), so nobody can guess it: it is READ when
// hovering over the button that sends. Hence these components rather than a
// `title` copied ten times, whose key would stop being true.
//
// The key follows the platform (`useModKey`): “⌘” on a Mac, “Ctrl”
// elsewhere. Separate keys, like the search pill renders “⌘ K”: “⌘↵” in one
// would read as a single key.

import type { ReactElement } from "react";
import { Kbd } from "@/components/ui/kbd";
import type { SendScope } from "@/lib/keyboard/send-shortcut";
import { useModKey } from "@/lib/keyboard/use-mod-shortcut";
import { useSendMode } from "@/lib/keyboard/use-send-mode";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** True if the keyboard event is the send shortcut. Only one place decides
 what "send to keyboard" means, both on the key and legend sides —
 this place is [lib/keyboard/send-shortcut.ts], re-exported here so that the
 surfaces that render the legend only have to do one import. */
export { isSendShortcut } from "@/lib/keyboard/send-shortcut";

/** The send key(s), as carried by the platform keyboard, in the scope of the
    button they caption and as set by the account. */
export function SendShortcutKeys({
  size = "sm",
  scope = "composer",
}: {
  size?: "sm" | "default";
  scope?: SendScope;
}) {
  const mod = useModKey();
  const mode = useSendMode();
  // ⌘↵ sends too, but the shorter gesture is the one to teach.
  const keys = scope === "composer" && mode === "enter" ? ["↵"] : [mod, "↵"];
  return <Keys size={size} keys={keys} />;
}

/** The keys that send without opening what is started (`isBackgroundSendShortcut`). */
export function BackgroundSendShortcutKeys() {
  const mod = useModKey();
  const mode = useSendMode();
  const shift = mod === "⌘" ? "⇧" : "Shift";
  return <Keys size="sm" keys={mode === "enter" ? [mod, "↵"] : [mod, shift, "↵"]} />;
}

function Keys({ keys, size }: { keys: string[]; size: "sm" | "default" }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {keys.map((key) => <Kbd key={key} size={size}>{key}</Kbd>)}
    </span>
  );
}

/**
 * The send button and its caption: “Comment ⌘ ↵”.
 *
 * The wording is that of the button itself — the repetition is intended, it is this
 * which makes the tooltip readable alone and allows a button as an icon (the round
 * sending Numo) to use exactly the same component.
 *
 * A native `<button disabled>` no longer emits pointer events: on a
 * disabled button the tooltip does not open. This is the correct behavior — the
 * shortcut wouldn't send anything either.
 */
export function SendShortcutTooltip({
  label,
  side = "top",
  scope = "composer",
  children,
}: {
  label: string;
  side?: "top" | "bottom" | "left" | "right";
  scope?: SendScope;
  children: ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>
        <span className="inline-flex items-center gap-1.5">
          {label}
          <SendShortcutKeys scope={scope} />
        </span>
      </TooltipContent>
    </Tooltip>
  );
}
