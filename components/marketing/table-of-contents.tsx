"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon } from "@hugeicons/core-free-icons";

export interface ContentsSection {
  /** The id of the section or heading on the page. */
  id: string;
  title: string;
}

/** The last section whose top has passed the reading line, the first one above them all. */
function useCurrentSection(sections: readonly ContentsSection[]): string | undefined {
  const [current, setCurrent] = useState(sections[0]?.id);
  useEffect(() => {
    const targets = sections
      .map(({ id }) => document.getElementById(id))
      .filter((target): target is HTMLElement => target !== null);
    let frame = 0;
    const measure = () => {
      frame = 0;
      let reached = targets[0]?.id;
      for (const target of targets) {
        const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        if (target.getBoundingClientRect().top <= margin + 24) reached = target.id;
      }
      setCurrent(reached);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);
  return current;
}

/**
 * The contents of a long public page: beside the text and following it on a
 * wide screen, with the section being read marked; folded above the text on a
 * phone. Both are plain anchors, so they work before the page is interactive.
 */
export function TableOfContents({ sections, label }: { sections: readonly ContentsSection[]; label: string }) {
  const current = useCurrentSection(sections);
  const fold = useRef<HTMLDetailsElement>(null);
  if (sections.length === 0) return null;

  return (
    <>
      <details ref={fold} className="group border-y border-border lg:hidden">
        <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          {label}
          <HugeiconsIcon icon={Add01Icon} aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
        </summary>
        <nav aria-label={label} className="pb-4">
          <ul>
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  onClick={() => fold.current?.removeAttribute("open")}
                  className="flex min-h-11 items-center py-2 text-base leading-snug text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </details>

      <nav aria-label={label} className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain lg:-ml-4 lg:block">
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={section.id === current ? "location" : undefined}
                className="block rounded-[20px] px-4 py-[9px] text-base leading-[1.375] tracking-[-0.006em] text-pretty text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=location]:bg-control aria-[current=location]:font-medium aria-[current=location]:text-foreground"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
