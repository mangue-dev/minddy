"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BorderBeam, type BorderBeamSize } from "border-beam";
import { useTheme } from "@/components/theme-provider";

/** The border's settings. */
const BEAM_TUNING = { duration: 4, colorVariant: "colorful" } as const;

/**
 * Animated border of a surface an agent is working on (MIN-46), painted over
 * its container: `absolute inset-0`, no children, `pointer-events: none`. The
 * assistant's launcher and tabs shimmer instead, and no composer wears it.
 * Render it as the LAST child of a positioned container, so it passes above
 * the content; both components/ui surfaces (modal, side panel) are `fixed`.
 *
 * The theme comes from the app (the ThemeProvider's useTheme), not from
 * border-beam's `theme="auto"`, which reads `matchMedia` while its state
 * initializes and so causes a hydration mismatch.
 *
 * The positioning goes through `style` and not through classes: the
 * style that `border-beam` generates (`[data-beam] { position: relative }`) is OFF
 * cascade layer, and therefore beats Tailwind utilities regardless of their order.
 *
 * The radius is MEASURED on the container rather than passed through the call site:
 * autodetection of `border-beam` reads first child, and there is none
 * here. Measuring it also follows the real container — the primitive does not expose its
 * rays (`rounded-[2rem]` of the modal, `rounded-2xl` of the panel) nor the toggle
 * in the bottom sheet, where they change.
 */
export function AgentBeamOverlay({
  active,
  size = "pulse-inner",
  onDeactivate,
}: {
  active: boolean;
  size?: BorderBeamSize;
  onDeactivate?: () => void;
}) {
  const [visible, setVisible] = useState(active);
  const finished = useRef(!active);
  const finish = useCallback(() => {
    if (active || finished.current) return;
    finished.current = true;
    setVisible(false);
    onDeactivate?.();
  }, [active, onDeactivate]);
  useEffect(() => {
    if (active) {
      finished.current = false;
      setVisible(true);
      return;
    }
    if (!visible) return;
    // The library fades out over 500 ms. Animation events are not guaranteed
    // under reduced motion or when the surface is hidden, so release it too.
    const timeout = setTimeout(finish, 700);
    return () => clearTimeout(timeout);
  }, [active, visible, finish]);

  // Keep inactive panels free of generated styles and native observers. The
  // surface's own content remains mounted independently of this decoration.
  if (!active && !visible) return null;
  return <MountedAgentBeamOverlay active={active} size={size} onDeactivate={finish} />;
}

function MountedAgentBeamOverlay({
  active,
  size,
  onDeactivate,
}: {
  active: boolean;
  size: BorderBeamSize;
  onDeactivate: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const [radius, setRadius] = useState<number>();
  // Callback ref rather than a layout effect: it only executes on commit
  // client, and therefore never in server rendering.
  const measureParent = useCallback((node: HTMLDivElement | null) => {
    // `offsetParent`, not `parentElement`: this is the element on which
    // `inset: 0` is really set, so the one whose radius must be copied. THE
    // two coincide on the side panel, but not on the bottom modal
    // sheet, where the primitive slides a scrolling div without radius or position.
    const box = node?.offsetParent ?? node?.parentElement;
    if (!box) return;
    const r = Number.parseFloat(getComputedStyle(box).borderTopLeftRadius);
    setRadius(Number.isFinite(r) ? r : undefined);
  }, []);
  // The outer component retains this instance until its exit fade completes.
  return (
    <BorderBeam
      {...BEAM_TUNING}
      ref={measureParent}
      active={active}
      size={size}
      theme={resolvedTheme}
      borderRadius={radius}
      onDeactivate={onDeactivate}
      aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {null}
    </BorderBeam>
  );
}
