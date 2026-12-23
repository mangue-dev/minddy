"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface LegalTab {
  href: string;
  label: string;
  current: boolean;
}

/** The row of legal documents; on a phone it scrolls, starting on the current one. */
export function LegalTabs({ tabs, label }: { tabs: readonly LegalTab[]; label: string }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const active = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row.current || !active) return;
    row.current.scrollLeft = active.offsetLeft - (row.current.clientWidth - active.offsetWidth) / 2;
  }, []);

  return (
    <nav ref={row} aria-label={label} className="relative -mx-6 mb-9 overflow-x-auto px-6 [scrollbar-width:none] lg:mb-12 [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max gap-2 py-1">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.current ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center rounded-full px-3.5 text-[15px] font-medium tracking-[-0.005em] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:h-11 lg:h-[42px] lg:px-[18px] lg:text-base",
                tab.current ? "bg-foreground text-background" : "bg-muted hover:bg-control-hover",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
