"use client";

import { useTranslations } from "next-intl";
import { Menu09Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { openMobileSidebar, useMobileSidebarOpen } from "@/lib/mobile-sidebar";

/**
 * The phone's menu button, first in every content header: it opens the
 * sidebar under the page (components/mobile-navigation.tsx).
 *
 * No focus style of its own: closing the sidebar hands the focus back here by
 * script, and after a swipe the browser counts that as visible focus. The
 * global keyboard ring still shows while Tab drives the focus.
 */
export function MobileMenuButton() {
  const t = useTranslations("Nav");
  const open = useMobileSidebarOpen();
  return (
    <button
      type="button"
      data-mobile-menu-trigger
      aria-label={t("openMenu")}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={openMobileSidebar}
      // The content's own padding starts where the button ends, less a small gap.
      className="mr-[calc(0.25rem-var(--app-content-header-pad-x))] ml-[calc(var(--app-content-header-pad-x)-0.25rem)] flex size-10 shrink-0 items-center justify-center rounded-full text-foreground outline-none active:bg-muted app-desktop:hidden"
    >
      <AppIcon icon={Menu09Icon} className="size-5" />
    </button>
  );
}
