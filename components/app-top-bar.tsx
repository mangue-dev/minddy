"use client";
import { memo, useLayoutEffect } from "react";
import { useWindowButtonsSlot, useWideLayout } from "@/lib/use-window-buttons";
import { APP_RAIL_WIDTH } from "@/lib/app-chrome-layout";
import { SidebarVisibilityButton } from "./sidebar-visibility-button";
import { AppTabStrip } from "./app-tab-strip";
import { AppUpdateAction } from "./app-update-action";
import { WINDOW_BUTTONS_WIDTH } from "./desktop-window-buttons";

type AppTopBarProps = {
  onNewTab: () => void;
  onNewTabWarm: () => void;
};

/**
 * Memoized: the shell re-renders on every query it reads (notifications,
 * counts, drafts…), and the tab strip under this bar is one of the largest
 * subtrees of the chrome (MIN-875). Its own hooks still update it.
 */
export const AppTopBar = memo(function AppTopBar({ ready, ...props }: AppTopBarProps & { ready: boolean }) {
  // Reserve the desktop height before authentication and tab restoration finish.
  return <div className="app-top-bar relative z-40 hidden h-11 shrink-0 items-center bg-sidebar text-sidebar-foreground app-desktop:flex">
    {ready && <AppTopBarContents {...props} />}
  </div>;
});

function AppTopBarContents({ onNewTab, onNewTabWarm }: AppTopBarProps) {
  // Track bar presence once rather than matching a root :has() on every mutation.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("data-app-top-bar");
    root.setAttribute("data-app-top-bar", "");
    return () => {
      if (previous === null) root.removeAttribute("data-app-top-bar");
      else root.setAttribute("data-app-top-bar", previous);
    };
  }, []);
  const native = useWindowButtonsSlot(useWideLayout());
  return <div className="app-titlebar-safe-area flex min-w-0 flex-1 items-center">
    {/* The rail's top cell (MIN-1207): the secondary sidebar's toggle, right
        above the rail's buttons and in their column. The tab strip starts
        where the rail ends; native window buttons, where the window has
        them, come first and push the toggle after them. */}
    <div className="flex h-11 shrink-0 items-center px-[10px]" style={{ minWidth: APP_RAIL_WIDTH }}>
      {native.reserved && <div aria-hidden className="shrink-0" style={{ width: WINDOW_BUTTONS_WIDTH - 10 }} />}
      <SidebarVisibilityButton />
    </div>
    <AppTabStrip onNewTab={onNewTab} onNewTabWarm={onNewTabWarm} />
    <div className="app-update-slot mr-2 w-fit shrink-0"><AppUpdateAction collapsed={false} compact /></div>
  </div>;
}
