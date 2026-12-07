"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { AppTooltip } from "@/components/ui/app-tooltip";

import { BoardTabIcon } from "@/components/board-tab-icon";
import { APP_TAB_CONTENT_GAP, APP_TAB_SHAPE, appTabTone } from "@/lib/app-tab-style";
import { cn } from "@/lib/utils";
import { setPendingBoardTab } from "@/lib/public-board-pending";
import { useScrollFade } from "@/lib/use-scroll-fade";
import type { PublicSiteTab } from "@/lib/feedback/types";

/**
 * The tabs of a collaboration board (MIN-1060), in the header of every
 * surface the board gathers.
 *
 * Each tab is a page of its own (`/f/…`, `/share/…`, `/p/…`), so choosing one
 * is a navigation. The selection moves at the click, before the next page
 * answers: the header stays as it is, and the content follows when it is
 * ready. The next page mounts the same header with the same tab selected, so
 * nothing jumps. They look like the tabs of the application's top bar.
 */
export function PublicBoardTabs({
  tabs,
  label,
  protectedLabel,
  className,
}: {
  tabs: PublicSiteTab[];
  /** Accessible name of the navigation. */
  label: string;
  /** Said before the name of a tab that asks for a password. */
  protectedLabel: string;
  className?: string;
}) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement | null>(null);
  // On a narrow screen the tabs scroll: each edge that hides some fades.
  const { ref: fadeRef, scrollProps } = useScrollFade<HTMLElement>("x", "1.5rem");
  // The tab the visitor just chose, until its page replaces this one.
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = chosen ?? tabs.find((tab) => tab.active)?.href ?? null;

  // A selected tab scrolled out of a narrow header comes back into it.
  useLayoutEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>("[data-selected=true]");
    if (!nav || !tab) return;
    const overflowLeft = tab.offsetLeft - nav.scrollLeft;
    const overflowRight = tab.offsetLeft + tab.offsetWidth - (nav.scrollLeft + nav.clientWidth);
    if (overflowLeft < 0) nav.scrollLeft += overflowLeft;
    else if (overflowRight > 0) nav.scrollLeft += overflowRight;
  }, [selected]);

  return (
    <nav
      ref={(node) => {
        navRef.current = node;
        fadeRef(node);
      }}
      {...scrollProps}
      aria-label={label}
      className={cn(
        "flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]",
        className,
      )}
    >
      {tabs.map((tab) => {
        const isSelected = tab.href === selected;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            data-selected={isSelected}
            onNavigate={() => {
              setChosen(tab.href);
              if (tab.href !== pathname) setPendingBoardTab({ from: pathname, href: tab.href, kind: tab.kind });
            }}
            className={cn(
              APP_TAB_SHAPE, APP_TAB_CONTENT_GAP, appTabTone(isSelected),
              "max-w-[200px] px-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <BoardTabIcon kind={tab.kind} icon={tab.icon} />
            {tab.protected && (
              <AppTooltip label={protectedLabel}>
                <span role="img" aria-label={protectedLabel} className="inline-flex shrink-0">
                  <Lock aria-hidden className="size-3 shrink-0" />
                </span>
              </AppTooltip>
            )}
            <span className="truncate">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
