import type { ComponentProps, ReactNode } from "react";
import { MobileMenuButton } from "@/components/mobile-menu-button";
import { cn } from "@/lib/utils";

/**
 * Left inset for plain leading content — a title, an identifier, a project
 * icon. The right side holds ghost icon buttons whose 16px glyph sits 8px
 * inside a 32px button; text or a bare icon starting the strip would otherwise
 * look closer to the pane edge than those glyphs. Not for a leading button or
 * pill, which already carries that inset.
 */
export const APP_CONTENT_HEADER_LEADING_INSET = "ml-2";

type AppContentHeaderProps = ComponentProps<"div"> & {
  contentClassName?: string;
  /**
   * The page's name, shown on a phone only, for a header that names nothing
   * itself: there the sidebar that says where you are is out of sight.
   */
  mobileTitle?: ReactNode;
};

/**
 * Sticky, fixed-height toolbar for the top of an application content pane.
 *
 * Its height is shared by the primary and secondary sidebar headers through
 * --app-content-header-height, initialized from APP_CONTENT_HEADER_HEIGHT.
 * It stays above the pane's scrolling content with an opaque surface.
 * Desktop toolbars keep dense actions on one line. Mobile callers collapse
 * long destination lists into pickers so the header never scrolls.
 *
 * Its side padding is derived from the strip's own geometry (MIN-584):
 * --app-content-header-pad-x is half the strip minus the 16px radius of a
 * 32px pill — the pills' vertical centering margin — so the visible margin
 * from the pane edge is the same on the top and both sides. Never widen it
 * per page — the contract is app-wide.
 *
 * On a phone it always starts with the menu button that opens the sidebar
 * (MIN-1412), so every page has this header, empty and loading states
 * included. Inside a sheet the button hides (app/globals.css).
 */
export function AppContentHeader({
  className,
  contentClassName,
  mobileTitle,
  children,
  ...props
}: AppContentHeaderProps) {
  return (
    <div
      className={cn(
        "app-content-header sticky top-0 z-[35] h-[var(--app-content-header-height)] shrink-0 app-mobile:flex app-mobile:items-center app-mobile:overflow-hidden app-desktop:overflow-x-auto overflow-y-hidden bg-background overscroll-x-contain",
        "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
      {...props}
    >
      <MobileMenuButton />
      <div
        className={cn(
          "flex h-full min-w-0 app-desktop:min-w-full flex-nowrap items-center px-[var(--app-content-header-pad-x)]",
          contentClassName,
        )}
      >
        {mobileTitle ? <span className="mr-auto min-w-0 truncate pl-1 text-sm font-semibold app-desktop:hidden">{mobileTitle}</span> : null}
        {children}
      </div>
    </div>
  );
}
