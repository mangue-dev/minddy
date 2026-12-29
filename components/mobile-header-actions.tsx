import type { ReactNode } from "react";

/**
 * The worded actions of a phone's page, on a line of their own under
 * `AppContentHeader`, sharing the width. The header's line keeps the menu
 * button, the page's name and icon buttons: next to those, the length of a
 * label, which changes with the language, pushed the last button off screen.
 * One or two actions; the others belong in the header's More menu.
 */
export function MobileHeaderActions({ children }: { children: ReactNode }) {
  return (
    <div data-mobile-header-actions className="flex shrink-0 gap-2 px-4 pb-2 app-desktop:hidden [&>*]:min-w-0 [&>*]:flex-auto">
      {children}
    </div>
  );
}
