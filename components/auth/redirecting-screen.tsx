import { MINDDY_LOGO_PATH, MINDDY_LOGO_VIEWBOX } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The brand mark as a CSS mask: the sheen's gradient shows through it. */
const LOGO_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MINDDY_LOGO_VIEWBOX}"><path fill-rule="evenodd" clip-rule="evenodd" d="${MINDDY_LOGO_PATH}"/></svg>`,
)}")`;

/**
 * The full-page hand-off after a sign-in (MIN-882): the session is settled and
 * the app is about to land. Nothing but the brand mark, centered, in the
 * text color of the theme (black on light, white on dark), easing in, with a
 * soft band of light crossing it instead of a spinner (MIN-868, the
 * `brand-logo-sheen` rules in app/globals.css); `prefers-reduced-motion`
 * keeps it still. The sentence is for screen
 * readers only.
 */
export function RedirectingScreen({
  label,
  continued = false,
  className,
}: {
  /** What the screen announces, e.g. "Redirecting…". */
  label: string;
  /**
   * The mark is already on screen, drawn by the page before this one (the
   * sign-in hand-off, lib/sign-in-handoff.ts): it shows at once instead of
   * easing in again.
   */
  continued?: boolean;
  /** Overrides the stacking layer when the screen covers another overlay. */
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("fixed inset-0 z-50 flex items-center justify-center bg-background", className)}
    >
      <span
        aria-hidden
        className={cn("brand-logo-sheen size-12 bg-current text-foreground [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]", continued && "brand-logo-sheen-continued")}
        style={{ maskImage: LOGO_MASK, WebkitMaskImage: LOGO_MASK }}
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
